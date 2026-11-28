from rest_framework import viewsets, status
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema, extend_schema_view

from apps.clients.models import Client
from apps.clients.serializers import ClientSerializer, ClientCreateUpdateSerializer
from common.permissions import CanManageClient


@extend_schema_view(
    list=extend_schema(summary="Mijozlar ro‘yxati (qidiruv, saralash va sahifalash bilan)"),
    create=extend_schema(summary="Yangi mijoz yaratish (Admin va Menejer)"),
    retrieve=extend_schema(summary="Mijoz tafsilotlarini olish"),
    update=extend_schema(summary="Mijoz ma‘lumotlarini to‘liq yangilash"),
    partial_update=extend_schema(summary="Mijoz ma‘lumotlarini qisman yangilash"),
    destroy=extend_schema(summary="Mijozni xavfsiz o‘chirish (soft delete)")
)
class ClientViewSet(viewsets.ModelViewSet):
    queryset = Client.objects.filter(is_deleted=False).select_related('created_by')
    permission_classes = [CanManageClient]
    search_fields = ['full_name', 'company_name', 'phone', 'email']
    ordering_fields = ['created_at', 'full_name', 'company_name']
    ordering = ['-created_at']

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return ClientCreateUpdateSerializer
        return ClientSerializer

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        return Response(ClientSerializer(serializer.instance).data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        return Response(ClientSerializer(serializer.instance).data, status=status.HTTP_200_OK)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.soft_delete()
        return Response(
            {'success': True, 'message': 'Mijoz muvaffaqiyatli o‘chirildi.'},
            status=status.HTTP_200_OK
        )
