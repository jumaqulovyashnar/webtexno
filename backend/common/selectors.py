"""
Rolga mos querysetlar. Tasks, Clients va Dashboard bir xil manbadan
foydalanadi (DRY) — shu sabab statistika va ro'yxatlar doim mos keladi.
"""
from django.db.models import Count, Q, QuerySet
from django.utils import timezone

from django.contrib.auth import get_user_model

from apps.clients.models import Client
from apps.tasks.models import Task, TaskStatus
from apps.users.models import UserRole
from common.permissions import is_admin, is_manager

FINISHED_STATUSES = (TaskStatus.COMPLETED, TaskStatus.CANCELLED)


def visible_tasks(user) -> QuerySet:
    """Foydalanuvchi ko'ra oladigan topshiriqlar (annotatsiyasiz — hisob-kitob va subquery uchun)."""
    qs = Task.objects.all()
    if is_admin(user):
        return qs
    if is_manager(user):
        return qs.filter(Q(created_by=user) | Q(assigned_to=user))
    return qs.filter(assigned_to=user)


def tasks_for_user(user) -> QuerySet:
    """API ro'yxatlari uchun: bog'liq obyektlar bitta JOIN bilan, izohlar soni annotatsiya bilan (N+1 yo'q)."""
    return visible_tasks(user).select_related('client', 'assigned_to', 'created_by').annotate(
        comments_count=Count('comments', distinct=True)
    )


def clients_for_user(user) -> QuerySet:
    qs = Client.objects.select_related('created_by')
    if is_admin(user):
        return qs
    if is_manager(user):
        return qs.filter(created_by=user)
    # Employee: faqat o'ziga biriktirilgan topshiriqlarning mijozlari (faqat o'qish)
    return qs.filter(tasks__assigned_to=user).distinct()


def overdue_q() -> Q:
    """Overdue — alohida status emas: due_date o'tgan va yakunlanmagan."""
    return Q(due_date__lt=timezone.now()) & ~Q(status__in=FINISHED_STATUSES)


def overdue(qs: QuerySet) -> QuerySet:
    return qs.filter(overdue_q())


def not_overdue(qs: QuerySet) -> QuerySet:
    return qs.exclude(overdue_q())


def assignable_users(user) -> QuerySet:
    """
    Topshiriq kimga biriktirilishi mumkin:
    - Admin: faol Manager va Employee'lar;
    - Manager: faol Employee'lar va o'zi.
    """
    User = get_user_model()
    qs = User.objects.filter(is_active=True)
    if is_admin(user):
        qs = qs.filter(role__in=[UserRole.MANAGER, UserRole.EMPLOYEE])
    else:
        qs = qs.filter(Q(role=UserRole.EMPLOYEE) | Q(pk=user.pk))
    return qs.order_by('first_name', 'last_name', 'email')
