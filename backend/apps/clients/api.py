from ninja import Router, Query
from typing import Optional
from uuid import UUID
from common.auth import JWTAuth
from apps.clients.schemas import (
    ClientOutSchema, ClientCreateSchema, ClientUpdateSchema, ClientListResponseSchema
)
from apps.clients.services import ClientService

clients_router = Router(tags=["Clients"], auth=JWTAuth())
client_service = ClientService()


@clients_router.get("/", response=ClientListResponseSchema)
def list_clients(
    request,
    search: Optional[str] = Query(None, description="full_name, phone, email yoki company bo‘yicha qidiruv"),
    ordering: str = Query("-created_at", description="created_at, -created_at, full_name, -full_name"),
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100)
):
    return client_service.list_clients(
        user=request.user,
        search=search,
        ordering=ordering,
        page=page,
        limit=limit
    )


@clients_router.post("/", response=ClientOutSchema)
def create_client(request, data: ClientCreateSchema):
    return client_service.create_client(request.user, data)


@clients_router.get("/{client_id}/", response=ClientOutSchema)
def get_client(request, client_id: UUID):
    return client_service.get_client(request.user, client_id)


@clients_router.patch("/{client_id}/", response=ClientOutSchema)
def update_client(request, client_id: UUID, data: ClientUpdateSchema):
    return client_service.update_client(request.user, client_id, data)


@clients_router.delete("/{client_id}/", response=dict)
def delete_client(request, client_id: UUID):
    return client_service.delete_client(request.user, client_id)
