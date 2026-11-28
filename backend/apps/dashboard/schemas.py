from pydantic import BaseModel as Schema
from typing import Dict, List, Any, Optional
from uuid import UUID
from datetime import datetime


class DashboardSummarySchema(Schema):
    role: str
    total_clients: int
    total_tasks: int
    tasks_by_status: Dict[str, int]
    tasks_by_priority: Dict[str, int]
    overdue_tasks_count: int
    completed_tasks_count: int
    active_users_count: Optional[int] = None  # faqat Admin uchun


class RecentTaskSchema(Schema):
    id: UUID
    title: str
    status: str
    priority: str
    client_name: str
    assigned_to_name: Optional[str]
    due_date: Optional[datetime]
    is_overdue: bool
    created_at: datetime


class DashboardTasksSchema(Schema):
    recent_tasks: List[RecentTaskSchema]
    overdue_tasks: List[RecentTaskSchema]
