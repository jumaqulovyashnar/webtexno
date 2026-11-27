from ninja import Router
from typing import List
from uuid import UUID
from common.auth import JWTAuth, PermissionChecker
from apps.users.schemas import (
    RegisterSchema, LoginSchema, RefreshTokenSchema, TokenResponseSchema,
    UserOutSchema, UserCreateSchema, UserUpdateSchema, UserStatusToggleSchema
)
from apps.users.services import AuthService, UserService
from ninja.errors import HttpError

auth_router = Router(tags=["Authentication"])
users_router = Router(tags=["Users Management"], auth=JWTAuth())

auth_service = AuthService()
user_service = UserService()


# --- Auth Endpoints (/api/v1/auth/) ---
@auth_router.post("/register/", response=TokenResponseSchema)
def register(request, data: RegisterSchema):
    return auth_service.register(data)


@auth_router.post("/login/", response=TokenResponseSchema)
def login(request, data: LoginSchema):
    return auth_service.login(data)


@auth_router.post("/token/refresh/", response=dict)
def refresh_token(request, data: RefreshTokenSchema):
    return auth_service.refresh_token(data.refresh)


@auth_router.post("/logout/", response=dict, auth=JWTAuth())
def logout(request):
    return {"message": "Muvaffaqiyatli chiqildi."}


@auth_router.get("/me/", response=UserOutSchema, auth=JWTAuth())
def get_current_user(request):
    return request.user


# --- Users Endpoints (/api/v1/users/) - Admin Only ---
@users_router.get("/", response=List[UserOutSchema])
def list_users(request):
    if not PermissionChecker.is_admin(request.user):
        raise HttpError(403, "Ushbu amal faqat Administrator uchun ruxsat etilgan.")
    return user_service.list_users()


@users_router.post("/", response=UserOutSchema)
def create_user(request, data: UserCreateSchema):
    if not PermissionChecker.is_admin(request.user):
        raise HttpError(403, "Faqat Administrator foydalanuvchi qo‘sha oladi.")
    return user_service.create_user(data)


@users_router.get("/{user_id}/", response=UserOutSchema)
def get_user_detail(request, user_id: UUID):
    if not PermissionChecker.is_admin(request.user):
        raise HttpError(403, "Faqat Administrator foydalanuvchi ma‘lumotini ko‘ra oladi.")
    return user_service.get_user(user_id)


@users_router.patch("/{user_id}/", response=UserOutSchema)
def update_user(request, user_id: UUID, data: UserUpdateSchema):
    if not PermissionChecker.is_admin(request.user):
        raise HttpError(403, "Faqat Administrator foydalanuvchini tahrirlashi mumkin.")
    return user_service.update_user(user_id, data)


@users_router.patch("/{user_id}/status/", response=UserOutSchema)
def toggle_user_status(request, user_id: UUID, data: UserStatusToggleSchema):
    if not PermissionChecker.is_admin(request.user):
        raise HttpError(403, "Faqat Administrator foydalanuvchi holatini o‘zgartirishi mumkin.")
    return user_service.toggle_user_active(user_id, data.is_active)
