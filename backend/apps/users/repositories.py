from typing import Optional, List
from django.contrib.auth import get_user_model
from uuid import UUID

User = get_user_model()


class UserRepository:
    @staticmethod
    def get_by_id(user_id: UUID) -> Optional[User]:
        return User.objects.filter(id=user_id).first()

    @staticmethod
    def get_by_email(email: str) -> Optional[User]:
        return User.objects.filter(email=email).first()

    @staticmethod
    def list_all() -> List[User]:
        return User.objects.all().order_by('-created_at')

    @staticmethod
    def create(email: str, password: str, **extra_fields) -> User:
        return User.objects.create_user(email=email, password=password, **extra_fields)

    @staticmethod
    def update(user: User, **kwargs) -> User:
        password = kwargs.pop('password', None)
        if password:
            user.set_password(password)
        for key, value in kwargs.items():
            if value is not None and hasattr(user, key):
                setattr(user, key, value)
        user.save()
        return user

    @staticmethod
    def toggle_active(user: User, is_active: bool) -> User:
        user.is_active = is_active
        user.save(update_fields=['is_active', 'updated_at'])
        return user
