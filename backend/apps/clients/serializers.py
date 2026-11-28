from rest_framework import serializers

from apps.clients.models import Client
from common.serializers import display_name


class ClientSerializer(serializers.ModelSerializer):
    created_by_id = serializers.UUIDField(read_only=True, allow_null=True)
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Client
        fields = [
            'id', 'full_name', 'company_name', 'phone', 'email', 'address', 'description',
            'created_by_id', 'created_by_name', 'is_deleted', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_by_id', 'is_deleted', 'created_at', 'updated_at']
        extra_kwargs = {'full_name': {'min_length': 2}}

    def get_created_by_name(self, obj) -> str | None:
        return display_name(obj.created_by)

    def validate_full_name(self, value):
        return value.strip()

    def validate_email(self, value):
        return value.strip().lower()
