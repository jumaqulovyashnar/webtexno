from django.contrib.auth import get_user_model
from rest_framework import serializers

from apps.tasks.models import Task, TaskComment, TaskPriority, TaskStatus
from common.selectors import assignable_users, clients_for_user
from common.serializers import display_name

User = get_user_model()


# ---------- Comments ----------

class TaskCommentSerializer(serializers.ModelSerializer):
    task_id = serializers.UUIDField(read_only=True)
    user_id = serializers.UUIDField(read_only=True)
    user_name = serializers.SerializerMethodField()
    user_role = serializers.CharField(source='user.role', read_only=True)

    class Meta:
        model = TaskComment
        fields = ['id', 'task_id', 'user_id', 'user_name', 'user_role', 'comment', 'created_at', 'updated_at']
        read_only_fields = ['id', 'task_id', 'user_id', 'user_name', 'user_role', 'created_at', 'updated_at']

    def get_user_name(self, obj) -> str:
        return display_name(obj.user)

    def validate_comment(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Izoh matni bo‘sh bo‘lishi mumkin emas.")
        return value


# ---------- Tasks ----------

class TaskSerializer(serializers.ModelSerializer):
    """Javob (read) formati — frontend kontrakti."""
    client_id = serializers.UUIDField(read_only=True)
    client_name = serializers.CharField(source='client.full_name', read_only=True)
    client_company = serializers.CharField(source='client.company_name', read_only=True)
    assigned_to_id = serializers.UUIDField(read_only=True, allow_null=True)
    assigned_to_name = serializers.SerializerMethodField()
    created_by_id = serializers.UUIDField(read_only=True)
    created_by_name = serializers.SerializerMethodField()
    is_overdue = serializers.BooleanField(read_only=True)
    comments_count = serializers.SerializerMethodField()

    class Meta:
        model = Task
        fields = [
            'id', 'title', 'description', 'status', 'priority', 'due_date',
            'client_id', 'client_name', 'client_company',
            'assigned_to_id', 'assigned_to_name',
            'created_by_id', 'created_by_name',
            'is_overdue', 'comments_count', 'created_at', 'updated_at',
        ]
        read_only_fields = fields

    def get_assigned_to_name(self, obj) -> str | None:
        return display_name(obj.assigned_to)

    def get_created_by_name(self, obj) -> str | None:
        return display_name(obj.created_by)

    def get_comments_count(self, obj) -> int:
        annotated = getattr(obj, 'comments_count', None)
        return annotated if annotated is not None else obj.comments.count()


class UUIDRelatedField(serializers.PrimaryKeyRelatedField):
    """UUID formatini oldindan tekshiradi (noto'g'ri qiymat 500 emas, 400 qaytaradi)."""

    def __init__(self, **kwargs):
        kwargs.setdefault('pk_field', serializers.UUIDField())
        super().__init__(**kwargs)


class AssigneeField(UUIDRelatedField):
    """Faqat joriy foydalanuvchi biriktira oladigan faol xodimlarni qabul qiladi."""

    def get_queryset(self):
        return assignable_users(self.context['request'].user)


class ClientField(UUIDRelatedField):
    """Faqat o'chirilmagan va foydalanuvchiga ko'rinadigan mijozlar (TZ: o'chirilgan mijozga topshiriq yo'q)."""
    default_error_messages = {
        'does_not_exist': "Mijoz topilmadi yoki o‘chirilgan.",
        'incorrect_type': "Mijoz ID noto‘g‘ri formatda.",
    }

    def get_queryset(self):
        return clients_for_user(self.context['request'].user)


class TaskWriteSerializer(serializers.ModelSerializer):
    """Yaratish va tahrirlash uchun yagona serializer (DRY)."""
    client_id = ClientField(source='client')
    assigned_to_id = AssigneeField(
        source='assigned_to', required=False, allow_null=True,
        error_messages={'does_not_exist': "Bu foydalanuvchiga topshiriq biriktirib bo‘lmaydi (nofaol yoki ruxsat yo‘q)."},
    )
    status = serializers.ChoiceField(choices=TaskStatus.choices, required=False)
    priority = serializers.ChoiceField(choices=TaskPriority.choices, required=False)

    class Meta:
        model = Task
        fields = ['title', 'description', 'client_id', 'assigned_to_id', 'status', 'priority', 'due_date']
        extra_kwargs = {'title': {'min_length': 2}}

    def validate_title(self, value):
        return value.strip()

    def to_representation(self, instance):
        return TaskSerializer(instance, context=self.context).data


class TaskStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=TaskStatus.choices)


class TaskAssignSerializer(serializers.Serializer):
    assigned_to_id = AssigneeField(allow_null=True)
