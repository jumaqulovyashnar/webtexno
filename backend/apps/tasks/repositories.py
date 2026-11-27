from typing import Optional, List, Tuple
from uuid import UUID
from django.db.models import Q, Count
from apps.tasks.models import Task, TaskComment, TaskStatus
from apps.clients.models import Client
from apps.users.models import UserRole


class TaskRepository:
    @staticmethod
    def get_by_id(task_id: UUID) -> Optional[Task]:
        return Task.objects.select_related(
            'client', 'assigned_to', 'created_by'
        ).prefetch_related('comments').filter(id=task_id).first()

    @staticmethod
    def list_tasks(
        user,
        search: Optional[str] = None,
        status: Optional[str] = None,
        priority: Optional[str] = None,
        assigned_to_id: Optional[UUID] = None,
        client_id: Optional[UUID] = None,
        page: int = 1,
        limit: int = 100
    ) -> Tuple[List[Task], int]:
        qs = Task.objects.select_related(
            'client', 'assigned_to', 'created_by'
        ).annotate(comments_count_val=Count('comments'))

        # Ruxsatlar filtri:
        # Admin: barchasini ko'radi
        # Manager: o'zi yaratganlarini yoki barchasini (TZ: "o'z topshiriqlarini nazorat qiladi")
        # Employee: faqat o'ziga biriktirilgan topshiriqlarni ko'radi
        if user.role == UserRole.EMPLOYEE and not user.is_admin:
            qs = qs.filter(assigned_to=user)
        elif user.role == UserRole.MANAGER and not user.is_admin:
            # Manager yaratgan yoki unga biriktirilgan
            qs = qs.filter(Q(created_by=user) | Q(assigned_to=user))

        if search:
            q = search.strip()
            qs = qs.filter(Q(title__icontains=q) | Q(description__icontains=q))

        if status:
            qs = qs.filter(status=status)

        if priority:
            qs = qs.filter(priority=priority)

        if assigned_to_id:
            qs = qs.filter(assigned_to_id=assigned_to_id)

        if client_id:
            qs = qs.filter(client_id=client_id)

        total = qs.count()
        start = (page - 1) * limit
        end = start + limit
        items = list(qs.order_by('-created_at')[start:end])

        return items, total

    @staticmethod
    def create(user, client: Client, **kwargs) -> Task:
        return Task.objects.create(
            created_by=user,
            client=client,
            **kwargs
        )

    @staticmethod
    def update(task: Task, **kwargs) -> Task:
        for key, value in kwargs.items():
            if value is not None and hasattr(task, key):
                setattr(task, key, value)
        task.save()
        return task

    @staticmethod
    def delete(task: Task) -> None:
        task.delete()


class CommentRepository:
    @staticmethod
    def list_by_task(task_id: UUID) -> List[TaskComment]:
        return TaskComment.objects.select_related('user').filter(task_id=task_id).order_by('created_at')

    @staticmethod
    def get_by_id(comment_id: UUID) -> Optional[TaskComment]:
        return TaskComment.objects.select_related('user').filter(id=comment_id).first()

    @staticmethod
    def create(task: Task, user, comment: str) -> TaskComment:
        return TaskComment.objects.create(task=task, user=user, comment=comment)

    @staticmethod
    def update(comment_obj: TaskComment, comment: str) -> TaskComment:
        comment_obj.comment = comment
        comment_obj.save(update_fields=['comment', 'updated_at'])
        return comment_obj

    @staticmethod
    def delete(comment_obj: TaskComment) -> None:
        comment_obj.delete()
