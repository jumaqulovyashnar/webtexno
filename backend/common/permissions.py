from rest_framework import permissions


class IsAuthenticatedOrSwagger(permissions.IsAuthenticated):
    """drf-spectacular sxema generatorida soxta ko'rinish paytida ruxsat beruvchi klass"""
    def has_permission(self, request, view):
        if getattr(view, 'swagger_fake_view', False):
            return True
        return super().has_permission(request, view)


class IsAdminRole(permissions.BasePermission):
    """Faqat Administrator uchun to'liq huquq beruvchi permission"""
    message = "Ushbu amalni bajarish faqat Administrator uchun ruxsat etilgan."

    def has_permission(self, request, view):
        if getattr(view, 'swagger_fake_view', False):
            return True
        return bool(
            request.user and
            request.user.is_authenticated and
            (request.user.role == 'admin' or request.user.is_superuser)
        )


class IsManagerRole(permissions.BasePermission):
    """Faqat Menejer uchun permission"""
    message = "Ushbu amalni bajarish faqat Menejer uchun ruxsat etilgan."

    def has_permission(self, request, view):
        if getattr(view, 'swagger_fake_view', False):
            return True
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.role == 'manager'
        )


class IsEmployeeRole(permissions.BasePermission):
    """Faqat Xodim (Employee) uchun permission"""
    message = "Ushbu amalni bajarish faqat Xodim uchun ruxsat etilgan."

    def has_permission(self, request, view):
        if getattr(view, 'swagger_fake_view', False):
            return True
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.role == 'employee'
        )


class IsAdminOrManager(permissions.BasePermission):
    """Admin yoki Menejer bo'lgan foydalanuvchilar uchun ruxsat"""
    message = "Ushbu amalni faqat Admin yoki Menejer bajarishi mumkin."

    def has_permission(self, request, view):
        if getattr(view, 'swagger_fake_view', False):
            return True
        return bool(
            request.user and
            request.user.is_authenticated and
            (request.user.role in ['admin', 'manager'] or request.user.is_superuser)
        )


class CanManageClient(permissions.BasePermission):
    """
    Mijozlar bilan ishlash huquqi:
    - O'qish (GET): Barcha tizim foydalanuvchilari (Admin, Manager, Employee)
    - Yaratish/Tahrirlash/O'chirish (POST, PATCH, DELETE): Faqat Admin va Manager
    """
    message = "Mijozlarni yaratish yoki tahrirlash faqat Admin va Menejerlar uchun ruxsat etilgan."

    def has_permission(self, request, view):
        if getattr(view, 'swagger_fake_view', False):
            return True
        if not (request.user and request.user.is_authenticated):
            return False
        if request.method in permissions.SAFE_METHODS:
            return True
        return bool(request.user.role in ['admin', 'manager'] or request.user.is_superuser)

    def has_object_permission(self, request, view, obj):
        if getattr(view, 'swagger_fake_view', False):
            return True
        if not (request.user and request.user.is_authenticated):
            return False
        if request.method in permissions.SAFE_METHODS:
            return True
        if request.user.role == 'admin' or request.user.is_superuser:
            return True
        if request.user.role == 'manager':
            return True
        return False


class CanManageTask(permissions.BasePermission):
    """
    Topshiriqlar bilan ishlash huquqlari:
    - O'qish (GET): Authenticated
    - Yaratish (POST): Admin va Manager
    - Biriktirish (assign): Admin va Manager
    - Izohlar (comments): Barcha xodimlar
    - Status o'zgartirish: Admin, Manager yoki topshiriq biriktirilgan Xodim
    """
    message = "Topshiriqni boshqarish uchun sizda yetarli ruxsat yo‘q."

    def has_permission(self, request, view):
        if getattr(view, 'swagger_fake_view', False):
            return True
        if not (request.user and request.user.is_authenticated):
            return False
        if request.method in permissions.SAFE_METHODS:
            return True
        # Izohlar (comments action) barcha foydalanuvchilar uchun ruxsat etiladi
        if getattr(view, 'action', None) == 'comments':
            return True
        # Topshiriq yaratish yoki qayta biriktirish faqat Admin va Manager uchun
        if getattr(view, 'action', None) in ['create', 'assign']:
            return bool(request.user.role in ['admin', 'manager'] or request.user.is_superuser)
        return True

    def has_object_permission(self, request, view, obj):
        if getattr(view, 'swagger_fake_view', False):
            return True
        if not (request.user and request.user.is_authenticated):
            return False
        if request.method in permissions.SAFE_METHODS:
            return True
        if request.user.role == 'admin' or request.user.is_superuser:
            return True
        if request.user.role == 'manager':
            return True
        if request.user.role == 'employee':
            action_name = getattr(view, 'action', None)
            if action_name == 'status' and obj.assigned_to_id == request.user.id:
                return True
            if action_name == 'comments':
                return True
        return False


class IsCommentAuthorOrReadOnly(permissions.BasePermission):
    """
    Izoh muallifi tekshiruvi:
    Faqat izohni yozgan foydalanuvchi yoki Admin uni tahrirlashi/o'chirishi mumkin
    """
    message = "Faqat izoh muallifi yoki Admin izohni tahrirlashi/o'chirishi mumkin."

    def has_permission(self, request, view):
        if getattr(view, 'swagger_fake_view', False):
            return True
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj):
        if getattr(view, 'swagger_fake_view', False):
            return True
        if request.method in permissions.SAFE_METHODS:
            return True
        return bool(obj.user_id == request.user.id or request.user.role == 'admin' or request.user.is_superuser)


class PermissionChecker:
    @staticmethod
    def is_admin(user) -> bool:
        return bool(user and user.is_authenticated and (user.role == 'admin' or user.is_superuser))

    @staticmethod
    def is_manager(user) -> bool:
        return bool(user and user.is_authenticated and user.role == 'manager')

    @staticmethod
    def is_employee(user) -> bool:
        return bool(user and user.is_authenticated and user.role == 'employee')

    @staticmethod
    def can_manage_users(user) -> bool:
        return PermissionChecker.is_admin(user)

    @staticmethod
    def can_create_client(user) -> bool:
        return bool(user and (user.role in ['admin', 'manager'] or user.is_superuser))

    @staticmethod
    def can_manage_task(user, task) -> bool:
        if not user or not user.is_authenticated:
            return False
        if user.is_admin:
            return True
        if user.role == 'manager' and task.created_by_id == user.id:
            return True
        return False
