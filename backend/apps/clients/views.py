from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import viewsets
from rest_framework.response import Response

from apps.clients.filters import ClientFilter
from apps.clients.models import Client
from apps.clients.serializers import ClientSerializer
from common.permissions import ClientPermission
from common.selectors import clients_for_user
from common.serializers import MessageSerializer


@extend_schema_view(
    list=extend_schema(summary="Mijozlar ro‘yxati (qidiruv, filtr, saralash, pagination)"),
    create=extend_schema(summary="Mijoz yaratish (Admin, Manager)"),
    retrieve=extend_schema(summary="Mijoz tafsiloti"),
    update=extend_schema(summary="Mijozni tahrirlash (Admin yoki yaratgan Manager)"),
    partial_update=extend_schema(summary="Mijozni qisman tahrirlash (Admin yoki yaratgan Manager)"),
    destroy=extend_schema(summary="Mijozni o‘chirish — soft delete", responses={200: MessageSerializer}),
)
class ClientViewSet(viewsets.ModelViewSet):
    """
    Ko'rinish: Admin — hammasi, Manager — o'zi yaratganlar,
    Employee — o'ziga biriktirilgan topshiriqlarning mijozlari (faqat o'qish).
    """
    serializer_class = ClientSerializer
    permission_classes = [ClientPermission]
    filterset_class = ClientFilter
    search_fields = ['full_name', 'phone', 'email', 'company_name']
    ordering_fields = ['created_at', 'full_name', 'company_name']
    ordering = ['-created_at']

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):  # Swagger sxema generatsiyasi
            return Client.objects.none()
        return clients_for_user(self.request.user)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def destroy(self, request, *args, **kwargs):
        self.get_object().soft_delete()
        return Response({'success': True, 'message': "Mijoz muvaffaqiyatli o‘chirildi."})
