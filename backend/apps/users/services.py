from typing import Optional, Dict, Any, List
from uuid import UUID
from django.contrib.auth import authenticate
from apps.users.repositories import UserRepository
from apps.users.models import UserRole
from apps.users.schemas import RegisterSchema, LoginSchema, UserCreateSchema, UserUpdateSchema
from common.security import JWTService
from common.exceptions import ServiceHttpError as HttpError


class AuthService:
    def __init__(self, user_repo: UserRepository = None):
        self.user_repo = user_repo or UserRepository()

    def register(self, data: RegisterSchema) -> Dict[str, Any]:
        existing_user = self.user_repo.get_by_email(data.email)
        if existing_user:
            raise HttpError(400, "Ushbu email allaqachon ro‘yxatdan o‘tgan.")

        user = self.user_repo.create(
            email=data.email,
            password=data.password,
            first_name=data.first_name,
            last_name=data.last_name,
            phone=data.phone,
            role=UserRole.EMPLOYEE  # TZ: ro'yxatdan o'tganda avtomatik employee roli
        )

        access_token = JWTService.generate_access_token(str(user.id), user.email, user.role)
        refresh_token = JWTService.generate_refresh_token(str(user.id))

        return {
            "access": access_token,
            "refresh": refresh_token,
            "user": user
        }

    def login(self, data: LoginSchema) -> Dict[str, Any]:
        user = self.user_repo.get_by_email(data.email)
        if not user or not user.check_password(data.password):
            raise HttpError(401, "Email yoki parol noto‘g‘ri.")

        if not user.is_active:
            raise HttpError(403, "Hisobingiz faolsizlantirilgan. Administrator bilan bog‘laning.")

        access_token = JWTService.generate_access_token(str(user.id), user.email, user.role)
        refresh_token = JWTService.generate_refresh_token(str(user.id))

        return {
            "access": access_token,
            "refresh": refresh_token,
            "user": user
        }

    def refresh_token(self, refresh_token: str) -> Dict[str, str]:
        payload = JWTService.decode_token(refresh_token)
        if not payload or payload.get('token_type') != 'refresh':
            raise HttpError(401, "Yaroqsiz yoki muddati o‘tgan refresh token.")

        user = self.user_repo.get_by_id(UUID(payload.get('sub')))
        if not user or not user.is_active:
            raise HttpError(401, "Foydalanuvchi topilmadi yoki faolsizlantirilgan.")

        access_token = JWTService.generate_access_token(str(user.id), user.email, user.role)
        return {"access": access_token}


class UserService:
    def __init__(self, user_repo: UserRepository = None):
        self.user_repo = user_repo or UserRepository()

    def list_users(self) -> List:
        return self.user_repo.list_all()

    def get_user(self, user_id: UUID):
        user = self.user_repo.get_by_id(user_id)
        if not user:
            raise HttpError(404, "Foydalanuvchi topilmadi.")
        return user

    def create_user(self, data: UserCreateSchema):
        if self.user_repo.get_by_email(data.email):
            raise HttpError(400, "Ushbu email bilan foydalanuvchi allaqachon mavjud.")

        return self.user_repo.create(
            email=data.email,
            password=data.password,
            first_name=data.first_name,
            last_name=data.last_name,
            phone=data.phone,
            role=data.role,
            is_active=data.is_active
        )

    def update_user(self, user_id: UUID, data: UserUpdateSchema):
        user = self.get_user(user_id)
        payload = data.dict(exclude_unset=True)
        return self.user_repo.update(user, **payload)

    def toggle_user_active(self, user_id: UUID, is_active: bool):
        user = self.get_user(user_id)
        return self.user_repo.toggle_active(user, is_active)
