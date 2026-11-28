"""
Rolga asoslangan ruxsatlar (RBAC).

TZ qoidalari:
- Admin: hamma narsa.
- Manager: o'z mijozlari, o'zi yaratgan va o'ziga biriktirilgan topshiriqlar.
- Employee: faqat o'ziga biriktirilgan topshiriqlar (ko'rish, status, izoh).

"Kim nimani KO'RA oladi" -> common/selectors.py (querysetlar).
"Kim nima QILA oladi" -> shu fayl.
"""
from rest_framework import permissions

from apps.users.models import UserRole


def is_admin(user) -> bool:
    return bool(user and user.is_authenticated and (user.role == UserRole.ADMIN or user.is_superuser))


def is_manager(user) -> bool:
    return bool(user and user.is_authenticated and not is_admin(user) and user.role == UserRole.MANAGER)


def is_employee(user) -> bool:
    return bool(user and user.is_authenticated and not is_admin(user) and user.role == UserRole.EMPLOYEE)


def can_edit_task(user, task) -> bool:
    """Tahrirlash, o'chirish va qayta biriktirish: Admin yoki topshiriqni yaratgan Manager."""
    return is_admin(user) or (is_manager(user) and task.created_by_id == user.id)


def can_change_task_status(user, task) -> bool:
    """Status: tahrirlay oladiganlar + topshiriq biriktirilgan foydalanuvchi."""
    return can_edit_task(user, task) or task.assigned_to_id == user.id


class IsAdminRole(permissions.BasePermission):
    message = "Ushbu amal faqat Administrator uchun ruxsat etilgan."

    def has_permission(self, request, view):
        return is_admin(request.user)


class IsAdminOrManager(permissions.BasePermission):
    message = "Ushbu amalni faqat Admin yoki Menejer bajarishi mumkin."

    def has_permission(self, request, view):
        return is_admin(request.user) or is_manager(request.user)


class ClientPermission(permissions.BasePermission):
    """O'qish: hamma (queryset cheklangan). Yozish: Admin yoki mijozni yaratgan Manager."""
    message = "Mijozlarni faqat Admin yoki uni yaratgan Menejer boshqara oladi."

    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        if request.method in permissions.SAFE_METHODS:
            return True
        return is_admin(request.user) or is_manager(request.user)

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return is_admin(request.user) or obj.created_by_id == request.user.id


class TaskPermission(permissions.BasePermission):
    message = "Topshiriq ustida bu amalni bajarishga ruxsatingiz yo‘q."
    edit_actions = {'update', 'partial_update', 'destroy', 'assign'}

    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        if view.action in ('create', 'assign'):
            return is_admin(request.user) or is_manager(request.user)
        return True

    def has_object_permission(self, request, view, obj):
        if view.action in self.edit_actions:
            return can_edit_task(request.user, obj)
        if view.action == 'status':
            return can_change_task_status(request.user, obj)
        return True


class IsCommentAuthor(permissions.BasePermission):
    """TZ: izohni PATCH / DELETE qilish faqat muallifga ruxsat."""
    message = "Izohni faqat uning muallifi tahrirlashi yoki o‘chirishi mumkin."

    def has_object_permission(self, request, view, obj):
        return obj.user_id == request.user.id
