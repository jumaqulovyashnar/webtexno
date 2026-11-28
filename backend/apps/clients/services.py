import math
from typing import Dict, Any, Optional
from uuid import UUID
from common.exceptions import ServiceHttpError as HttpError
from apps.clients.repositories import ClientRepository
from apps.clients.schemas import ClientCreateSchema, ClientUpdateSchema
from apps.users.models import UserRole
from common.cache import CacheService


class ClientService:
    def __init__(self, repo: ClientRepository = None):
        self.repo = repo or ClientRepository()

    def list_clients(
        self,
        user,
        search: Optional[str] = None,
        ordering: str = '-created_at',
        page: int = 1,
        limit: int = 10
    ) -> Dict[str, Any]:
        page = max(1, page)
        limit = max(1, min(100, limit))

        items, total = self.repo.list_clients(
            user=user,
            search=search,
            ordering=ordering,
            page=page,
            limit=limit
        )

        pages = math.ceil(total / limit) if total > 0 else 1

        return {
            "items": items,
            "total": total,
            "page": page,
            "limit": limit,
            "pages": pages
        }

    def get_client(self, user, client_id: UUID):
        client = self.repo.get_by_id(client_id)
        if not client:
            raise HttpError(404, "Mijoz topilmadi yoki o‘chirilgan.")

        if user.role == UserRole.MANAGER and not user.is_admin and client.created_by_id != user.id:
            raise HttpError(403, "Siz faqat o‘z mijozlaringizni ko‘rishingiz mumkin.")

        return client

    def create_client(self, user, data: ClientCreateSchema):
        if user.role == UserRole.EMPLOYEE and not user.is_admin:
            raise HttpError(403, "Xodimlarda mijoz qo‘shish huquqi mavjud emas.")

        client = self.repo.create(
            user=user,
            **data.dict()
        )
        CacheService.invalidate_prefix("dashboard_")
        return client

    def update_client(self, user, client_id: UUID, data: ClientUpdateSchema):
        client = self.get_client(user, client_id)

        if user.role == UserRole.MANAGER and not user.is_admin and client.created_by_id != user.id:
            raise HttpError(403, "Siz faqat o‘zingiz yaratgan mijozlarni tahrirlashingiz mumkin.")

        updated_client = self.repo.update(client, **data.dict(exclude_unset=True))
        CacheService.invalidate_prefix("dashboard_")
        return updated_client

    def delete_client(self, user, client_id: UUID):
        client = self.get_client(user, client_id)

        if user.role == UserRole.MANAGER and not user.is_admin and client.created_by_id != user.id:
            raise HttpError(403, "Siz faqat o‘zingiz yaratgan mijozlarni o‘chirishingiz mumkin.")

        self.repo.soft_delete(client)
        CacheService.invalidate_prefix("dashboard_")
        return {"success": True, "message": "Mijoz muvaffaqiyatli o‘chirildi."}
