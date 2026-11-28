from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import generics, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.tasks.filters import PRIORITY_RANK, TaskFilter
from apps.tasks.models import Task, TaskComment
from apps.tasks.serializers import (
    TaskAssignSerializer,
    TaskCommentSerializer,
    TaskSerializer,
    TaskStatusSerializer,
    TaskWriteSerializer,
)
from common.permissions import IsCommentAuthor, TaskPermission
from common.selectors import tasks_for_user, visible_tasks
from common.serializers import MessageSerializer


@extend_schema_view(
    list=extend_schema(summary="Topshiriqlar (rolga mos, filtr, qidiruv, saralash, pagination)"),
    create=extend_schema(summary="Topshiriq yaratish (Admin, Manager)", request=TaskWriteSerializer,
                         responses={201: TaskSerializer}),
    retrieve=extend_schema(summary="Topshiriq tafsiloti"),
    update=extend_schema(summary="Topshiriqni tahrirlash (Admin yoki yaratgan Manager)",
                         request=TaskWriteSerializer, responses={200: TaskSerializer}),
    partial_update=extend_schema(summary="Topshiriqni qisman tahrirlash (Admin yoki yaratgan Manager)",
                                 request=TaskWriteSerializer, responses={200: TaskSerializer}),
    destroy=extend_schema(summary="Topshiriqni o‘chirish (Admin yoki yaratgan Manager)",
                          responses={200: MessageSerializer}),
)
class TaskViewSet(viewsets.ModelViewSet):
    permission_classes = [TaskPermission]
    filterset_class = TaskFilter
    search_fields = ['title', 'description', 'client__full_name', 'client__company_name']
    ordering_fields = ['created_at', 'updated_at', 'due_date', 'priority_rank', 'status', 'title']
    ordering = ['-created_at']

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):  # Swagger sxema generatsiyasi
            return Task.objects.none()
        return tasks_for_user(self.request.user).annotate(priority_rank=PRIORITY_RANK)

    def get_serializer_class(self):
        if self.action in ('create', 'update', 'partial_update'):
            return TaskWriteSerializer
        return TaskSerializer

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def _fresh(self, task):
        """Annotatsiyalar (comments_count) bilan qayta o'qish — bitta so'rov, N+1 yo'q."""
        return TaskSerializer(self.get_queryset().get(pk=task.pk), context=self.get_serializer_context()).data

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        return Response(self._fresh(serializer.instance), status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        serializer = self.get_serializer(self.get_object(), data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(self._fresh(serializer.instance))

    def destroy(self, request, *args, **kwargs):
        self.get_object().delete()
        return Response({'success': True, 'message': "Topshiriq muvaffaqiyatli o‘chirildi."})

    @extend_schema(request=TaskStatusSerializer, responses={200: TaskSerializer},
                   summary="Statusni o‘zgartirish (Admin, yaratgan Manager yoki biriktirilgan xodim)")
    @action(detail=True, methods=['patch'], url_path='status')
    def status(self, request, pk=None):
        task = self.get_object()
        serializer = TaskStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        task.status = serializer.validated_data['status']
        task.save(update_fields=['status', 'updated_at'])
        return Response(self._fresh(task))

    @extend_schema(request=TaskAssignSerializer, responses={200: TaskSerializer},
                   summary="Xodimga biriktirish (Admin yoki yaratgan Manager)")
    @action(detail=True, methods=['patch'], url_path='assign')
    def assign(self, request, pk=None):
        task = self.get_object()
        serializer = TaskAssignSerializer(data=request.data, context=self.get_serializer_context())
        serializer.is_valid(raise_exception=True)
        task.assigned_to = serializer.validated_data['assigned_to_id']
        task.save(update_fields=['assigned_to', 'updated_at'])
        return Response(self._fresh(task))

    @extend_schema(methods=['GET'], responses={200: TaskCommentSerializer(many=True)},
                   summary="Topshiriq izohlari")
    @extend_schema(methods=['POST'], request=TaskCommentSerializer, responses={201: TaskCommentSerializer},
                   summary="Izoh qo‘shish (topshiriqqa kirish huquqi bor har qanday rol)")
    @action(detail=True, methods=['get', 'post'], url_path='comments', pagination_class=None)
    def comments(self, request, pk=None):
        task = self.get_object()
        if request.method == 'GET':
            qs = task.comments.select_related('user').order_by('created_at')
            return Response(TaskCommentSerializer(qs, many=True).data)
        serializer = TaskCommentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(task=task, user=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


@extend_schema_view(
    patch=extend_schema(summary="Izohni tahrirlash (faqat muallif)"),
    put=extend_schema(summary="Izohni tahrirlash (faqat muallif)"),
    delete=extend_schema(summary="Izohni o‘chirish (faqat muallif)", responses={200: MessageSerializer}),
)
class TaskCommentDetailView(generics.UpdateAPIView, generics.DestroyAPIView):
    serializer_class = TaskCommentSerializer
    permission_classes = [IsAuthenticated, IsCommentAuthor]

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return TaskComment.objects.none()
        # Faqat foydalanuvchi ko'ra oladigan topshiriqlarning izohlari
        return TaskComment.objects.select_related('user').filter(task__in=visible_tasks(self.request.user))

    def destroy(self, request, *args, **kwargs):
        self.get_object().delete()
        return Response({'success': True, 'message': "Izoh muvaffaqiyatli o‘chirildi."})
