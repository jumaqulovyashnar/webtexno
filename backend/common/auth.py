from ninja.security import HttpBearer
from django.contrib.auth import get_user_model
from common.security import JWTService

User = get_user_model()


class JWTAuth(HttpBearer):
    def authenticate(self, request, token: str):
        payload = JWTService.decode_token(token)
        if not payload or payload.get('token_type') != 'access':
            return None
        
        user_id = payload.get('sub')
        try:
            user = User.objects.get(id=user_id)
            if not user.is_active:
                return None
            request.user = user
            return user
        except User.DoesNotExist:
            return None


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
        # Admin va Manager mijoz yarata oladi
        return bool(user and (user.role in ['admin', 'manager'] or user.is_superuser))

    @staticmethod
    def can_manage_task(user, task) -> bool:
        # Admin barchasini, Manager o'zi yaratganlarini, Employee esa faqat holatini
        if not user or not user.is_authenticated:
            return False
        if user.is_admin:
            return True
        if user.role == 'manager' and task.created_by_id == user.id:
            return True
        return False
