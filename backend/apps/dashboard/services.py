from typing import Dict, Any, List
from django.utils import timezone
from django.db.models import Count, Q
from django.contrib.auth import get_user_model
from apps.tasks.models import Task, TaskStatus, TaskPriority
from apps.clients.models import Client
from apps.users.models import UserRole
from common.cache import CacheService

User = get_user_model()


class DashboardService:
    @staticmethod
    def get_summary(user) -> Dict[str, Any]:
        cache_key = f"dashboard_summary_{user.id}_{user.role}"

        def calculate():
            now = timezone.now()
            
            # Asosiy QuerySetlar rol bo'yicha
            clients_qs = Client.objects.all()
            tasks_qs = Task.objects.all()

            if user.role == UserRole.EMPLOYEE and not user.is_admin:
                clients_qs = Client.objects.none()
                tasks_qs = tasks_qs.filter(assigned_to=user)
            elif user.role == UserRole.MANAGER and not user.is_admin:
                clients_qs = clients_qs.filter(created_by=user)
                tasks_qs = tasks_qs.filter(Q(created_by=user) | Q(assigned_to=user))

            total_clients = clients_qs.count()
            total_tasks = tasks_qs.count()

            # Statuslar bo'yicha
            status_counts = tasks_qs.values('status').annotate(count=Count('id'))
            status_map = {status[0]: 0 for status in TaskStatus.choices}
            for item in status_counts:
                status_map[item['status']] = item['count']

            # Priority bo'yicha
            priority_counts = tasks_qs.values('priority').annotate(count=Count('id'))
            priority_map = {priority[0]: 0 for priority in TaskPriority.choices}
            for item in priority_counts:
                priority_map[item['priority']] = item['count']

            # Overdue topshiriqlar
            overdue_count = tasks_qs.filter(
                due_date__lt=now
            ).exclude(
                status__in=[TaskStatus.COMPLETED, TaskStatus.CANCELLED]
            ).count()

            completed_count = status_map.get(TaskStatus.COMPLETED, 0)

            active_users_count = None
            if user.is_admin:
                active_users_count = User.objects.filter(is_active=True).count()

            return {
                "role": user.role,
                "total_clients": total_clients,
                "total_tasks": total_tasks,
                "tasks_by_status": status_map,
                "tasks_by_priority": priority_map,
                "overdue_tasks_count": overdue_count,
                "completed_tasks_count": completed_count,
                "active_users_count": active_users_count
            }

        return CacheService.get_or_set(cache_key, calculate, timeout=120)

    @staticmethod
    def get_dashboard_tasks(user) -> Dict[str, Any]:
        now = timezone.now()
        tasks_qs = Task.objects.select_related('client', 'assigned_to').all()

        if user.role == UserRole.EMPLOYEE and not user.is_admin:
            tasks_qs = tasks_qs.filter(assigned_to=user)
        elif user.role == UserRole.MANAGER and not user.is_admin:
            tasks_qs = tasks_qs.filter(Q(created_by=user) | Q(assigned_to=user))

        recent_tasks = tasks_qs.order_by('-created_at')[:8]
        overdue_tasks = tasks_qs.filter(
            due_date__lt=now
        ).exclude(
            status__in=[TaskStatus.COMPLETED, TaskStatus.CANCELLED]
        ).order_by('due_date')[:8]

        def serialize(task_obj):
            assigned_name = None
            if task_obj.assigned_to:
                name = f"{task_obj.assigned_to.first_name} {task_obj.assigned_to.last_name}".strip()
                assigned_name = name or task_obj.assigned_to.email

            return {
                "id": task_obj.id,
                "title": task_obj.title,
                "status": task_obj.status,
                "priority": task_obj.priority,
                "client_name": task_obj.client.full_name if task_obj.client else "",
                "assigned_to_name": assigned_name,
                "due_date": task_obj.due_date,
                "is_overdue": task_obj.is_overdue,
                "created_at": task_obj.created_at
            }

        return {
            "recent_tasks": [serialize(t) for t in recent_tasks],
            "overdue_tasks": [serialize(t) for t in overdue_tasks]
        }
