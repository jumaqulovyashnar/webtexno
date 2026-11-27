import uuid
from django.db import models
from django.conf import settings
from django.utils import timezone
from django.core.exceptions import ValidationError


class TaskStatus(models.TextChoices):
    NEW = 'New', 'Yangi'
    IN_PROGRESS = 'In Progress', 'Jarayonda'
    COMPLETED = 'Completed', 'Bajarildi'
    CANCELLED = 'Cancelled', 'Bekor qilindi'


class TaskPriority(models.TextChoices):
    LOW = 'Low', 'Past'
    MEDIUM = 'Medium', 'O‘rtacha'
    HIGH = 'High', 'Yuqori'
    URGENT = 'Urgent', 'Shoshilinch'


class Task(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=255, db_index=True)
    description = models.TextField(blank=True, default='')
    
    client = models.ForeignKey(
        'clients.Client',
        on_delete=models.PROTECT,
        related_name='tasks',
        db_index=True
    )
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_tasks',
        db_index=True
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='created_tasks',
        db_index=True
    )
    
    status = models.CharField(
        max_length=30,
        choices=TaskStatus.choices,
        default=TaskStatus.NEW,
        db_index=True
    )
    priority = models.CharField(
        max_length=20,
        choices=TaskPriority.choices,
        default=TaskPriority.MEDIUM,
        db_index=True
    )
    due_date = models.DateTimeField(null=True, blank=True, db_index=True)
    
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'tasks'
        verbose_name = 'Topshiriq'
        verbose_name_plural = 'Topshiriqlar'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} ({self.get_status_display()})"

    def clean(self):
        super().clean()
        if self.client and getattr(self.client, 'is_deleted', False):
            raise ValidationError({'client': "O‘chirilgan mijozga topshiriq biriktirish taqiqlanadi."})

    @property
    def is_overdue(self) -> bool:
        if self.due_date and self.status not in [TaskStatus.COMPLETED, TaskStatus.CANCELLED]:
            return self.due_date < timezone.now()
        return False


class TaskComment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    task = models.ForeignKey(
        Task,
        on_delete=models.CASCADE,
        related_name='comments',
        db_index=True
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='task_comments',
        db_index=True
    )
    comment = models.TextField()
    
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'task_comments'
        verbose_name = 'Topshiriq izohi'
        verbose_name_plural = 'Topshiriq izohlari'
        ordering = ['created_at']

    def __str__(self):
        return f"Comment by {self.user} on {self.task_id}"
