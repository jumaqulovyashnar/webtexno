from ninja import Schema
from pydantic import Field
from typing import Optional, List
from uuid import UUID
from datetime import datetime


class ClientOutSchema(Schema):
    id: UUID
    full_name: str
    company_name: str
    phone: str
    email: str
    address: str
    description: str
    created_by_id: Optional[UUID] = None
    created_by_name: Optional[str] = None
    is_deleted: bool
    created_at: datetime
    updated_at: datetime

    @staticmethod
    def resolve_created_by_name(obj):
        if obj.created_by:
            name = f"{obj.created_by.first_name} {obj.created_by.last_name}".strip()
            return name or obj.created_by.email
        return None


class ClientCreateSchema(Schema):
    full_name: str = Field(..., min_length=2)
    company_name: str = ""
    phone: str = ""
    email: str = ""
    address: str = ""
    description: str = ""


class ClientUpdateSchema(Schema):
    full_name: Optional[str] = None
    company_name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    description: Optional[str] = None


class ClientListResponseSchema(Schema):
    items: List[ClientOutSchema]
    total: int
    page: int
    limit: int
    pages: int
