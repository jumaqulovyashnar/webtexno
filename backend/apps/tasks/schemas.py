from ninja import Schema
from pydantic import Field
from typing import Optional, List
from uuid import UUID
from datetime import datetime


class CommentOutSchema(Schema):
    id: UUID
    task_id: UUID
    user_id: UUID
    user_name: str
    user_role: str
    comment: str
    created_at: datetime
    updated_at: datetime

    @staticmethod
    def resolve_user_name(obj):
        name = f"{obj.user.first_name} {obj.user.last_name}".strip()
        return name or obj.user.email

    @staticmethod
    def resolve_user_role(obj):
        return obj.user.role


class CommentCreateSchema(Schema):
    comment: str = Field(..., min_length=1)


class CommentUpdateSchema(Schema):
    comment: str = Field(..., min_length=1)


class TaskOutSchema(Schema):
    id: UUID
    title: str
    description: str
    status: str
    priority: str
    due_date: Optional[datetime] = None
    
    client_id: UUID
    client_name: str
    client_company: str
    
    assigned_to_id: Optional[UUID] = None
    assigned_to_name: Optional[str] = None
    
    created_by_id: UUID
    created_by_name: str
    
    is_overdue: bool
    comments_count: int
    
    created_at: datetime
    updated_at: datetime

    @staticmethod
    def resolve_client_name(obj):
        return obj.client.full_name if obj.client else ""

    @staticmethod
    def resolve_client_company(obj):
        return obj.client.company_name if obj.client else ""

    @staticmethod
    def resolve_assigned_to_name(obj):
        if obj.assigned_to:
            name = f"{obj.assigned_to.first_name} {obj.assigned_to.last_name}".strip()
            return name or obj.assigned_to.email
        return None

    @staticmethod
    def resolve_created_by_name(obj):
        name = f"{obj.created_by.first_name} {obj.created_by.last_name}".strip()
        return name or obj.created_by.email

    @staticmethod
    def resolve_comments_count(obj):
        return getattr(obj, 'comments_count_val', obj.comments.count())


class TaskCreateSchema(Schema):
    title: str = Field(..., min_length=2)
    description: str = ""
    client_id: UUID
    assigned_to_id: Optional[UUID] = None
    priority: str = "Medium"
    due_date: Optional[datetime] = None


class TaskUpdateSchema(Schema):
    title: Optional[str] = None
    description: Optional[str] = None
    client_id: Optional[UUID] = None
    assigned_to_id: Optional[UUID] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    due_date: Optional[datetime] = None


class TaskStatusUpdateSchema(Schema):
    status: str  # New, In Progress, Completed, Cancelled


class TaskAssignUpdateSchema(Schema):
    assigned_to_id: Optional[UUID] = None


class TaskListResponseSchema(Schema):
    items: List[TaskOutSchema]
    total: int
    page: int
    limit: int
    pages: int
