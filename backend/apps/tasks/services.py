import math
from typing import Dict, Any, Optional
from uuid import UUID
from common.exceptions import ServiceHttpError as HttpError
from apps.tasks.repositories import TaskRepository, CommentRepository
from apps.tasks.schemas import (
    TaskCreateSchema, TaskUpdateSchema, TaskStatusUpdateSchema,
    TaskAssignUpdateSchema, CommentCreateSchema, CommentUpdateSchema
)
from apps.clients.repositories import ClientRepository
from apps.users.repositories import UserRepository
from apps.users.models import UserRole
from apps.tasks.models import TaskStatus, TaskPriority
from common.cache import CacheService


class TaskService:
    def __init__(self, task_repo=None, client_repo=None, user_repo=None):
        self.task_repo = task_repo or TaskRepository()
        self.client_repo = client_repo or ClientRepository()
        self.user_repo = user_repo or UserRepository()

    def list_tasks(
        self,
        user,
        search: Optional[str] = None,
        status: Optional[str] = None,
        priority: Optional[str] = None,
        assigned_to_id: Optional[UUID] = None,
        client_id: Optional[UUID] = None,
        page: int = 1,
        limit: int = 100
    ) -> Dict[str, Any]:
        page = max(1, page)
        limit = max(1, min(200, limit))

        items, total = self.task_repo.list_tasks(
            user=user,
            search=search,
            status=status,
            priority=priority,
            assigned_to_id=assigned_to_id,
            client_id=client_id,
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

    def get_task(self, user, task_id: UUID):
        task = self.task_repo.get_by_id(task_id)
        if not task:
            raise HttpError(404, "Topshiriq topilmadi.")

        # Employee faqat o'zinikini ko'ra oladi
        if user.role == UserRole.EMPLOYEE and not user.is_admin and task.assigned_to_id != user.id:
            raise HttpError(403, "Siz faqat o‘zingizga biriktirilgan topshiriqni ko‘rishingiz mumkin.")

        # Manager faqat o'zi yaratgan yoki unga biriktirilganni ko'radi
        if user.role == UserRole.MANAGER and not user.is_admin:
            if task.created_by_id != user.id and task.assigned_to_id != user.id:
                raise HttpError(403, "Bu topshiriqqa kirish ruxsati mavjud emas.")

        return task

    def create_task(self, user, data: TaskCreateSchema):
        if user.role == UserRole.EMPLOYEE and not user.is_admin:
            raise HttpError(403, "Xodimlarda topshiriq yaratish huquqi mavjud emas.")

        client = self.client_repo.get_by_id(data.client_id, include_deleted=True)
        if not client:
            raise HttpError(404, "Mijoz topilmadi.")
        if client.is_deleted:
            raise HttpError(400, "O‘chirilgan mijozga topshiriq biriktirib bo‘lmaydi.")

        assigned_to = None
        if data.assigned_to_id:
            assigned_to = self.user_repo.get_by_id(data.assigned_to_id)
            if not assigned_to or not assigned_to.is_active:
                raise HttpError(400, "Biriktirilayotgan xodim topilmadi yoki faolsizlantirilgan.")

        task = self.task_repo.create(
            user=user,
            client=client,
            title=data.title,
            description=data.description,
            assigned_to=assigned_to,
            priority=data.priority,
            due_date=data.due_date,
            status=TaskStatus.NEW
        )

        CacheService.invalidate_prefix("dashboard_")
        return self.task_repo.get_by_id(task.id)

    def update_task(self, user, task_id: UUID, data: TaskUpdateSchema):
        task = self.get_task(user, task_id)

        if user.role == UserRole.EMPLOYEE and not user.is_admin:
            raise HttpError(403, "Xodimlar topshiriqni to‘liq tahrirlay olmaydi, faqat holatini o‘zgartirishi mumkin.")

        if user.role == UserRole.MANAGER and not user.is_admin and task.created_by_id != user.id:
            raise HttpError(403, "Siz faqat o‘zingiz yaratgan topshiriqni tahrirlashingiz mumkin.")

        payload = data.dict(exclude_unset=True)

        if 'client_id' in payload:
            client = self.client_repo.get_by_id(payload['client_id'], include_deleted=True)
            if not client:
                raise HttpError(404, "Mijoz topilmadi.")
            if client.is_deleted:
                raise HttpError(400, "O‘chirilgan mijozga topshiriq biriktirib bo‘lmaydi.")
            payload['client'] = client
            del payload['client_id']

        if 'assigned_to_id' in payload:
            assigned_to_id = payload.pop('assigned_to_id')
            if assigned_to_id:
                assigned_to = self.user_repo.get_by_id(assigned_to_id)
                if not assigned_to or not assigned_to.is_active:
                    raise HttpError(400, "Biriktirilayotgan xodim topilmadi yoki faol emas.")
                payload['assigned_to'] = assigned_to
            else:
                payload['assigned_to'] = None

        updated_task = self.task_repo.update(task, **payload)
        CacheService.invalidate_prefix("dashboard_")
        return self.task_repo.get_by_id(updated_task.id)

    def update_status(self, user, task_id: UUID, data: TaskStatusUpdateSchema):
        task = self.get_task(user, task_id)

        # Xodim faqat o'ziga biriktirilganning statusini o'zgartira oladi (get_task da tekshirildi)
        if data.status not in [choice[0] for choice in TaskStatus.choices]:
            raise HttpError(400, "Noto‘g‘ri holat tanlandi.")

        task.status = data.status
        task.save(update_fields=['status', 'updated_at'])
        CacheService.invalidate_prefix("dashboard_")
        return self.task_repo.get_by_id(task.id)

    def assign_task(self, user, task_id: UUID, data: TaskAssignUpdateSchema):
        task = self.get_task(user, task_id)

        if user.role == UserRole.EMPLOYEE and not user.is_admin:
            raise HttpError(403, "Xodimlarda topshiriqni biriktirish huquqi yo‘q.")

        if user.role == UserRole.MANAGER and not user.is_admin and task.created_by_id != user.id:
            raise HttpError(403, "Siz faqat o‘zingiz yaratgan topshiriqni boshqaga biriktira olasiz.")

        assigned_to = None
        if data.assigned_to_id:
            assigned_to = self.user_repo.get_by_id(data.assigned_to_id)
            if not assigned_to or not assigned_to.is_active:
                raise HttpError(400, "Xodim topilmadi yoki faol emas.")

        task.assigned_to = assigned_to
        task.save(update_fields=['assigned_to', 'updated_at'])
        CacheService.invalidate_prefix("dashboard_")
        return self.task_repo.get_by_id(task.id)

    def delete_task(self, user, task_id: UUID):
        task = self.get_task(user, task_id)

        if user.role == UserRole.EMPLOYEE and not user.is_admin:
            raise HttpError(403, "Xodimlarda topshiriqni o‘chirish huquqi yo‘q.")

        if user.role == UserRole.MANAGER and not user.is_admin and task.created_by_id != user.id:
            raise HttpError(403, "Siz faqat o‘zingiz yaratgan topshiriqni o‘chira olasiz.")

        self.task_repo.delete(task)
        CacheService.invalidate_prefix("dashboard_")
        return {"success": True, "message": "Topshiriq o‘chirildi."}


class CommentService:
    def __init__(self, comment_repo=None, task_service=None):
        self.comment_repo = comment_repo or CommentRepository()
        self.task_service = task_service or TaskService()

    def list_comments(self, user, task_id: UUID):
        # User avval taskga ruxsati borligini tekshiramiz
        self.task_service.get_task(user, task_id)
        return self.comment_repo.list_by_task(task_id)

    def create_comment(self, user, task_id: UUID, data: CommentCreateSchema):
        task = self.task_service.get_task(user, task_id)
        return self.comment_repo.create(task, user, data.comment.strip())

    def update_comment(self, user, comment_id: UUID, data: CommentUpdateSchema):
        comment = self.comment_repo.get_by_id(comment_id)
        if not comment:
            raise HttpError(404, "Izoh topilmadi.")

        if comment.user_id != user.id:
            raise HttpError(403, "Faqat izoh muallifi uni tahrirlashi mumkin.")

        return self.comment_repo.update(comment, data.comment.strip())

    def delete_comment(self, user, comment_id: UUID):
        comment = self.comment_repo.get_by_id(comment_id)
        if not comment:
            raise HttpError(404, "Izoh topilmadi.")

        if comment.user_id != user.id:
            raise HttpError(403, "Faqat izoh muallifi uni o‘chira oladi.")

        self.comment_repo.delete(comment)
        return {"success": True, "message": "Izoh o‘chirildi."}
