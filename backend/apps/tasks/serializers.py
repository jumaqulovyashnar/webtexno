from rest_framework import serializers
from drf_spectacular.utils import extend_schema_field
from django.contrib.auth import get_user_model
from apps.tasks.models import Task, TaskComment, TaskStatus, TaskPriority
from apps.clients.models import Client

User = get_user_model()


class TaskCommentSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()

    class Meta:
        model = TaskComment
        fields = [
            'id',
            'task',
            'user',
            'user_name',
            'comment',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'task', 'user', 'created_at', 'updated_at']

    @extend_schema_field(serializers.CharField())
    def get_user_name(self, obj):
        if obj.user:
            full_name = f"{obj.user.first_name} {obj.user.last_name}".strip()
            return full_name if full_name else obj.user.email
        return "Noma'lum"


class TaskCommentCreateUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = TaskComment
        fields = ['comment']


class TaskSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source='client.full_name', read_only=True)
    client_company = serializers.CharField(source='client.company_name', read_only=True)
    assigned_to_name = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()
    is_overdue = serializers.BooleanField(read_only=True)
    comments_count = serializers.SerializerMethodField()

    class Meta:
        model = Task
        fields = [
            'id',
            'title',
            'description',
            'client',
            'client_name',
            'client_company',
            'assigned_to',
            'assigned_to_name',
            'created_by',
            'created_by_name',
            'status',
            'priority',
            'due_date',
            'is_overdue',
            'comments_count',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'created_by',
            'is_overdue',
            'comments_count',
            'created_at',
            'updated_at',
        ]

    @extend_schema_field(serializers.CharField(allow_null=True))
    def get_assigned_to_name(self, obj):
        if obj.assigned_to:
            full_name = f"{obj.assigned_to.first_name} {obj.assigned_to.last_name}".strip()
            return full_name if full_name else obj.assigned_to.email
        return "Biriktirilmagan"

    @extend_schema_field(serializers.CharField())
    def get_created_by_name(self, obj):
        if obj.created_by:
            full_name = f"{obj.created_by.first_name} {obj.created_by.last_name}".strip()
            return full_name if full_name else obj.created_by.email
        return "Tizim"

    @extend_schema_field(serializers.IntegerField())
    def get_comments_count(self, obj):
        return getattr(obj, 'comments_count_annotated', obj.comments.count())


class TaskCreateSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=255)
    description = serializers.CharField(required=False, allow_blank=True, default='')
    client_id = serializers.UUIDField()
    assigned_to_id = serializers.UUIDField(required=False, allow_null=True, default=None)
    priority = serializers.ChoiceField(choices=TaskPriority.choices, default=TaskPriority.MEDIUM)
    due_date = serializers.DateTimeField(required=False, allow_null=True, default=None)

    def validate_client_id(self, value):
        try:
            client = Client.objects.get(id=value, is_deleted=False)
            return client
        except Client.DoesNotExist:
            raise serializers.ValidationError("Mavjud bo‘lmagan yoki o‘chirilgan mijoz.")

    def validate_assigned_to_id(self, value):
        if value:
            try:
                user = User.objects.get(id=value, is_active=True)
                return user
            except User.DoesNotExist:
                raise serializers.ValidationError("Mavjud bo‘lmagan yoki nofaol foydalanuvchi.")
        return None

    def create(self, validated_data):
        client = validated_data.pop('client_id')
        assigned_to = validated_data.pop('assigned_to_id', None)
        user = self.context['request'].user

        task = Task.objects.create(
            client=client,
            assigned_to=assigned_to,
            created_by=user,
            **validated_data
        )
        return task


class TaskUpdateSerializer(serializers.ModelSerializer):
    client_id = serializers.UUIDField(required=False, write_only=True)
    assigned_to_id = serializers.UUIDField(required=False, allow_null=True, write_only=True)

    class Meta:
        model = Task
        fields = [
            'title',
            'description',
            'client_id',
            'assigned_to_id',
            'status',
            'priority',
            'due_date',
        ]

    def validate_client_id(self, value):
        if value:
            try:
                return Client.objects.get(id=value, is_deleted=False)
            except Client.DoesNotExist:
                raise serializers.ValidationError("Mavjud bo‘lmagan yoki o‘chirilgan mijoz.")
        return None

    def validate_assigned_to_id(self, value):
        if value:
            try:
                return User.objects.get(id=value, is_active=True)
            except User.DoesNotExist:
                raise serializers.ValidationError("Mavjud bo‘lmagan yoki nofaol foydalanuvchi.")
        return None

    def update(self, instance, validated_data):
        if 'client_id' in validated_data:
            instance.client = validated_data.pop('client_id')
        if 'assigned_to_id' in validated_data:
            instance.assigned_to = validated_data.pop('assigned_to_id')
        return super().update(instance, validated_data)


class TaskStatusUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=TaskStatus.choices)


class TaskAssignUpdateSerializer(serializers.Serializer):
    assigned_to_id = serializers.UUIDField(required=False, allow_null=True)

    def validate_assigned_to_id(self, value):
        if value:
            try:
                return User.objects.get(id=value, is_active=True)
            except User.DoesNotExist:
                raise serializers.ValidationError("Mavjud bo‘lmagan yoki nofaol foydalanuvchi.")
        return None
