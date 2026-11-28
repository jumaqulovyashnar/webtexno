from rest_framework import serializers


class RecentTaskSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    title = serializers.CharField()
    status = serializers.CharField()
    priority = serializers.CharField()
    client_name = serializers.CharField()
    assigned_to_name = serializers.CharField(allow_null=True)
    due_date = serializers.DateTimeField(allow_null=True)
    is_overdue = serializers.BooleanField()
    created_at = serializers.DateTimeField()


class DashboardSummarySerializer(serializers.Serializer):
    role = serializers.CharField()
    total_clients = serializers.IntegerField()
    total_tasks = serializers.IntegerField()
    tasks_by_status = serializers.DictField(child=serializers.IntegerField())
    tasks_by_priority = serializers.DictField(child=serializers.IntegerField())
    overdue_tasks_count = serializers.IntegerField()
    completed_tasks_count = serializers.IntegerField()
    active_users_count = serializers.IntegerField(required=False, allow_null=True)


class DashboardTasksSerializer(serializers.Serializer):
    recent_tasks = RecentTaskSerializer(many=True)
    overdue_tasks = RecentTaskSerializer(many=True)
