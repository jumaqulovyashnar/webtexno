from rest_framework import serializers

from apps.tasks.serializers import TaskSerializer


class DailyCountSerializer(serializers.Serializer):
    date = serializers.DateField()
    created = serializers.IntegerField()
    completed = serializers.IntegerField()


class DashboardSummarySerializer(serializers.Serializer):
    role = serializers.CharField()
    total_clients = serializers.IntegerField()
    new_clients_this_month = serializers.IntegerField()
    total_tasks = serializers.IntegerField()
    tasks_by_status = serializers.DictField(child=serializers.IntegerField())
    tasks_by_priority = serializers.DictField(child=serializers.IntegerField())
    overdue_tasks_count = serializers.IntegerField()
    completed_tasks_count = serializers.IntegerField()
    completion_rate = serializers.IntegerField(help_text="Bajarilgan topshiriqlar foizi (0–100)")
    tasks_last_7_days = DailyCountSerializer(many=True)
    active_users_count = serializers.IntegerField(allow_null=True, help_text="Faqat Admin uchun")


class DashboardTasksSerializer(serializers.Serializer):
    recent_tasks = TaskSerializer(many=True)
    overdue_tasks = TaskSerializer(many=True)
