from django.db import models
from rest_framework import viewsets, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from drf_spectacular.utils import extend_schema, extend_schema_view, OpenApiResponse

from apps.tasks.models import Task, TaskComment
from apps.tasks.serializers import (
    TaskSerializer,
    TaskCreateSerializer,
    TaskUpdateSerializer,
    TaskStatusUpdateSerializer,
    TaskAssignUpdateSerializer,
    TaskCommentSerializer,
    TaskCommentCreateUpdateSerializer,
)
from common.permissions import CanManageTask, IsCommentAuthorOrReadOnly, IsAdminOrManager, IsAuthenticatedOrSwagger


@extend_schema_view(
    list=extend_schema(summary="Topshiriqlar ro‘yxati (RBAC filtrlash, qidiruv va sahifalash bilan)"),
    create=extend_schema(summary="Yangi topshiriq yaratish (Admin va Menejer)"),
    retrieve=extend_schema(summary="Topshiriq tafsilotlarini olish"),
    update=extend_schema(summary="Topshiriqni to‘liq yangilash"),
    partial_update=extend_schema(summary="Topshiriqni qisman yangilash"),
    destroy=extend_schema(summary="Topshiriqni o‘chirish")
)
class TaskViewSet(viewsets.ModelViewSet):
    permission_classes = [CanManageTask]
    filterset_fields = ['status', 'priority', 'assigned_to', 'client']
    search_fields = ['title', 'description', 'client__full_name', 'client__company_name']
    ordering_fields = ['created_at', 'due_date', 'priority', 'status', 'title']
    ordering = ['-created_at']

    def get_permissions(self):
        if hasattr(self, 'action') and self.action:
            action_func = getattr(self, self.action, None)
            if action_func and hasattr(action_func, 'permission_classes') and action_func.permission_classes is not None:
                return [p() for p in action_func.permission_classes]
        return [p() for p in self.permission_classes]

    def get_queryset(self):
        user = self.request.user
        if not user or not user.is_authenticated:
            return Task.objects.none()

        qs = Task.objects.select_related('client', 'assigned_to', 'created_by').annotate(
            comments_count_annotated=models.Count('comments')
        )

        # RBAC:
        # Admin: barcha topshiriqlar
        # Manager: o'zi yaratgan yoki o'ziga biriktirilgan topshiriqlar
        # Employee: faqat o'ziga biriktirilgan topshiriqlar
        if user.role == 'admin' or user.is_superuser:
            return qs
        elif user.role == 'manager':
            return qs.filter(models.Q(created_by=user) | models.Q(assigned_to=user))
        else:
            return qs.filter(assigned_to=user)

    def get_serializer_class(self):
        if self.action == 'create':
            return TaskCreateSerializer
        elif self.action in ['update', 'partial_update']:
            return TaskUpdateSerializer
        return TaskSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        task = serializer.save()
        return Response(TaskSerializer(task).data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        task = serializer.save()
        return Response(TaskSerializer(task).data, status=status.HTTP_200_OK)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        if request.user.role == 'employee':
            return Response(
                {'detail': "Topshiriqni o‘chirish huquqiga ega emassiz."},
                status=status.HTTP_403_FORBIDDEN
            )
        instance.delete()
        return Response(
            {'success': True, 'message': 'Topshiriq muvaffaqiyatli o‘chirildi.'},
            status=status.HTTP_200_OK
        )

    @extend_schema(
        request=TaskStatusUpdateSerializer,
        responses={200: TaskSerializer},
        summary="Topshiriq statusini o‘zgartirish (Admin, Manager yoki biriktirilgan Xodim)"
    )
    @action(detail=True, methods=['patch'], url_path='status')
    def status(self, request, pk=None):
        task = self.get_object()
        user = request.user

        # Ruxsat tekshiruvi: Xodim faqat o'ziga biriktirilgan topshiriq statusini o'zgartira oladi
        if user.role == 'employee' and task.assigned_to_id != user.id:
            return Response(
                {'detail': "Faqat o‘zingizga biriktirilgan topshiriq statusini o‘zgartirishingiz mumkin."},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = TaskStatusUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        task.status = serializer.validated_data['status']
        task.save(update_fields=['status', 'updated_at'])
        return Response(TaskSerializer(task).data, status=status.HTTP_200_OK)

    @extend_schema(
        request=TaskAssignUpdateSerializer,
        responses={200: TaskSerializer},
        summary="Topshiriqni xodimga biriktirish / o‘zgartirish (Faqat Admin va Menejer)"
    )
    @action(detail=True, methods=['patch'], url_path='assign', permission_classes=[IsAdminOrManager])
    def assign(self, request, pk=None):
        task = self.get_object()
        serializer = TaskAssignUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        task.assigned_to = serializer.validated_data.get('assigned_to_id')
        task.save(update_fields=['assigned_to', 'updated_at'])
        return Response(TaskSerializer(task).data, status=status.HTTP_200_OK)

    @extend_schema(
        request=TaskCommentCreateUpdateSerializer,
        responses={200: TaskCommentSerializer(many=True), 201: TaskCommentSerializer},
        summary="Topshiriq izohlarini ko‘rish va yangi izoh qo‘shish"
    )
    @action(detail=True, methods=['get', 'post'], url_path='comments')
    def comments(self, request, pk=None):
        task = self.get_object()
        if request.method == 'GET':
            comments = task.comments.select_related('user').order_by('created_at')
            return Response(TaskCommentSerializer(comments, many=True).data, status=status.HTTP_200_OK)
        else:
            serializer = TaskCommentCreateUpdateSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            comment = TaskComment.objects.create(
                task=task,
                user=request.user,
                comment=serializer.validated_data['comment']
            )
            return Response(TaskCommentSerializer(comment).data, status=status.HTTP_201_CREATED)


class TaskCommentDetailView(APIView):
    permission_classes = [IsAuthenticatedOrSwagger, IsCommentAuthorOrReadOnly]

    def get_object(self, pk):
        try:
            comment = TaskComment.objects.select_related('user').get(id=pk)
            self.check_object_permissions(self.request, comment)
            return comment
        except TaskComment.DoesNotExist:
            return None

    @extend_schema(
        request=TaskCommentCreateUpdateSerializer,
        responses={200: TaskCommentSerializer},
        summary="Izohni tahrirlash (Faqat muallif)"
    )
    def patch(self, request, pk):
        comment = self.get_object(pk)
        if not comment:
            return Response({'detail': "Izoh topilmadi."}, status=status.HTTP_404_NOT_FOUND)
        serializer = TaskCommentCreateUpdateSerializer(comment, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(TaskCommentSerializer(comment).data, status=status.HTTP_200_OK)

    @extend_schema(
        responses={200: OpenApiResponse(description="Izoh o'chirildi")},
        summary="Izohni o‘chirish (Faqat muallif yoki Admin)"
    )
    def delete(self, request, pk):
        comment = self.get_object(pk)
        if not comment:
            return Response({'detail': "Izoh topilmadi."}, status=status.HTTP_404_NOT_FOUND)
        comment.delete()
        return Response({'success': True, 'message': "Izoh muvaffaqiyatli o‘chirildi."}, status=status.HTTP_200_OK)
