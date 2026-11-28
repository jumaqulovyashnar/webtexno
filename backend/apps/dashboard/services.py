"""
Dashboard statistikasi. Barcha sonlar common.selectors dagi rolga mos
querysetlardan olinadi, shuning uchun ro'yxat sahifalari bilan doim mos keladi.
Kesh ishlatilmaydi: sonlar har doim yangi (bir nechta yengil COUNT so'rovi).
"""
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db.models import Count
from django.db.models.functions import TruncDate
from django.utils import timezone

from apps.tasks.models import TaskPriority, TaskStatus
from common.permissions import is_admin
from common.selectors import clients_for_user, overdue, tasks_for_user, visible_tasks

DASHBOARD_LIST_SIZE = 8


def _counts_by(qs, field: str, choices) -> dict:
    result = {value: 0 for value, _ in choices}
    for row in qs.order_by().values(field).annotate(n=Count('id')):
        result[row[field]] = row['n']
    return result


def _last_7_days(qs) -> list[dict]:
    today = timezone.localdate()
    start = today - timedelta(days=6)
    created = {
        row['day']: row['n']
        for row in qs.filter(created_at__date__gte=start)
        .annotate(day=TruncDate('created_at')).order_by().values('day').annotate(n=Count('id'))
    }
    completed = {
        row['day']: row['n']
        for row in qs.filter(status=TaskStatus.COMPLETED, updated_at__date__gte=start)
        .annotate(day=TruncDate('updated_at')).order_by().values('day').annotate(n=Count('id'))
    }
    days = [start + timedelta(days=i) for i in range(7)]
    return [{'date': d, 'created': created.get(d, 0), 'completed': completed.get(d, 0)} for d in days]


def get_summary(user) -> dict:
    tasks = visible_tasks(user)
    clients = clients_for_user(user)
    month_start = timezone.localdate().replace(day=1)

    by_status = _counts_by(tasks, 'status', TaskStatus.choices)
    total_tasks = sum(by_status.values())
    completed = by_status[TaskStatus.COMPLETED]

    return {
        'role': user.role,
        'total_clients': clients.count(),
        'new_clients_this_month': clients.filter(created_at__date__gte=month_start).count(),
        'total_tasks': total_tasks,
        'tasks_by_status': by_status,
        'tasks_by_priority': _counts_by(tasks, 'priority', TaskPriority.choices),
        'overdue_tasks_count': overdue(tasks).count(),
        'completed_tasks_count': completed,
        'completion_rate': round(completed * 100 / total_tasks) if total_tasks else 0,
        'tasks_last_7_days': _last_7_days(tasks),
        'active_users_count': (
            get_user_model().objects.filter(is_active=True).count() if is_admin(user) else None
        ),
    }


def get_dashboard_tasks(user) -> dict:
    tasks = tasks_for_user(user)
    return {
        'recent_tasks': list(tasks.order_by('-created_at')[:DASHBOARD_LIST_SIZE]),
        'overdue_tasks': list(overdue(tasks).order_by('due_date')[:DASHBOARD_LIST_SIZE]),
    }
