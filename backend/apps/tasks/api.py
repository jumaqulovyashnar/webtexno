from ninja import Router, Query
from typing import Optional, List
from uuid import UUID
from common.auth import JWTAuth
from apps.tasks.schemas import (
    TaskOutSchema, TaskCreateSchema, TaskUpdateSchema, TaskStatusUpdateSchema,
    TaskAssignUpdateSchema, TaskListResponseSchema,
    CommentOutSchema, CommentCreateSchema, CommentUpdateSchema
)
from apps.tasks.services import TaskService, CommentService

tasks_router = Router(tags=["Tasks"], auth=JWTAuth())
comments_router = Router(tags=["Comments"], auth=JWTAuth())

task_service = TaskService()
comment_service = CommentService()


# --- Tasks Endpoints (/api/v1/tasks/) ---
@tasks_router.get("/", response=TaskListResponseSchema)
def list_tasks(
    request,
    search: Optional[str] = Query(None, description="Qidiruv: title, description"),
    status: Optional[str] = Query(None, description="Holat: New, In Progress, Completed, Cancelled"),
    priority: Optional[str] = Query(None, description="Muhimlik: Low, Medium, High, Urgent"),
    assigned_to: Optional[UUID] = Query(None, description="Xodim ID"),
    client: Optional[UUID] = Query(None, description="Mijoz ID"),
    page: int = Query(1, ge=1),
    limit: int = Query(100, ge=1, le=200)
):
    return task_service.list_tasks(
        user=request.user,
        search=search,
        status=status,
        priority=priority,
        assigned_to_id=assigned_to,
        client_id=client,
        page=page,
        limit=limit
    )


@tasks_router.post("/", response=TaskOutSchema)
def create_task(request, data: TaskCreateSchema):
    return task_service.create_task(request.user, data)


@tasks_router.get("/{task_id}/", response=TaskOutSchema)
def get_task(request, task_id: UUID):
    return task_service.get_task(request.user, task_id)


@tasks_router.patch("/{task_id}/", response=TaskOutSchema)
def update_task(request, task_id: UUID, data: TaskUpdateSchema):
    return task_service.update_task(request.user, task_id, data)


@tasks_router.patch("/{task_id}/status/", response=TaskOutSchema)
def update_task_status(request, task_id: UUID, data: TaskStatusUpdateSchema):
    return task_service.update_status(request.user, task_id, data)


@tasks_router.patch("/{task_id}/assign/", response=TaskOutSchema)
def assign_task(request, task_id: UUID, data: TaskAssignUpdateSchema):
    return task_service.assign_task(request.user, task_id, data)


@tasks_router.delete("/{task_id}/", response=dict)
def delete_task(request, task_id: UUID):
    return task_service.delete_task(request.user, task_id)


# --- Task Comments Endpoints (/api/v1/tasks/{id}/comments/) ---
@tasks_router.get("/{task_id}/comments/", response=List[CommentOutSchema])
def list_task_comments(request, task_id: UUID):
    return comment_service.list_comments(request.user, task_id)


@tasks_router.post("/{task_id}/comments/", response=CommentOutSchema)
def create_task_comment(request, task_id: UUID, data: CommentCreateSchema):
    return comment_service.create_comment(request.user, task_id, data)


# --- Independent Comment Endpoints (/api/v1/comments/{id}/) ---
@comments_router.patch("/{comment_id}/", response=CommentOutSchema)
def update_comment(request, comment_id: UUID, data: CommentUpdateSchema):
    return comment_service.update_comment(request.user, comment_id, data)


@comments_router.delete("/{comment_id}/", response=dict)
def delete_comment(request, comment_id: UUID):
    return comment_service.delete_comment(request.user, comment_id)
