from typing import Optional, List, Tuple
from uuid import UUID
from django.db.models import Q
from apps.clients.models import Client
from apps.users.models import UserRole


class ClientRepository:
    @staticmethod
    def get_by_id(client_id: UUID, include_deleted: bool = False) -> Optional[Client]:
        manager = Client.all_objects if include_deleted else Client.objects
        return manager.filter(id=client_id).select_related('created_by').first()

    @staticmethod
    def list_clients(
        user,
        search: Optional[str] = None,
        ordering: str = '-created_at',
        page: int = 1,
        limit: int = 10
    ) -> Tuple[List[Client], int]:
        qs = Client.objects.all().select_related('created_by')

        # Manager faqat o'zi yaratganlarini yoki barchasini ko'rish:
        # TZ: "Manager: O‘z mijozlarini yaratadi/tahrirlaydi, topshiriq yaratadi va xodimga biriktiradi..."
        if user.role == UserRole.MANAGER and not user.is_admin:
            qs = qs.filter(created_by=user)
        elif user.role == UserRole.EMPLOYEE and not user.is_admin:
            # Employee o'ziga biriktirilgan topshiriqlar mijozlarini ko'rishi mumkin
            pass

        if search:
            search_query = search.strip()
            qs = qs.filter(
                Q(full_name__icontains=search_query) |
                Q(phone__icontains=search_query) |
                Q(email__icontains=search_query) |
                Q(company_name__icontains=search_query)
            )

        valid_orderings = ['created_at', '-created_at', 'full_name', '-full_name', 'company_name', '-company_name']
        if ordering in valid_orderings:
            qs = qs.order_by(ordering)
        else:
            qs = qs.order_by('-created_at')

        total = qs.count()
        start = (page - 1) * limit
        end = start + limit
        items = list(qs[start:end])

        return items, total

    @staticmethod
    def create(user, **kwargs) -> Client:
        return Client.objects.create(created_by=user, **kwargs)

    @staticmethod
    def update(client: Client, **kwargs) -> Client:
        for key, value in kwargs.items():
            if value is not None and hasattr(client, key):
                setattr(client, key, value)
        client.save()
        return client

    @staticmethod
    def soft_delete(client: Client) -> None:
        client.soft_delete()
