import uuid
from django.db import models
from django.conf import settings
from django.utils import timezone


class ClientQuerySet(models.QuerySet):
    def active(self):
        return self.filter(is_deleted=False)

    def deleted(self):
        return self.filter(is_deleted=True)


class ClientManager(models.Manager):
    def get_queryset(self):
        return ClientQuerySet(self.model, using=self._db).filter(is_deleted=False)

    def all_with_deleted(self):
        return ClientQuerySet(self.model, using=self._db)


class Client(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    full_name = models.CharField(max_length=255, db_index=True)
    company_name = models.CharField(max_length=255, blank=True, default='', db_index=True)
    phone = models.CharField(max_length=50, blank=True, default='', db_index=True)
    email = models.EmailField(blank=True, default='', db_index=True)
    address = models.TextField(blank=True, default='')
    description = models.TextField(blank=True, default='')
    
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='clients'
    )
    is_deleted = models.BooleanField(default=False, db_index=True)
    
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    objects = ClientManager()
    all_objects = ClientQuerySet.as_manager()

    class Meta:
        db_table = 'clients'
        verbose_name = 'Mijoz'
        verbose_name_plural = 'Mijozlar'
        ordering = ['-created_at']

    def __str__(self):
        if self.company_name:
            return f"{self.full_name} ({self.company_name})"
        return self.full_name

    def soft_delete(self):
        self.is_deleted = True
        self.save(update_fields=['is_deleted', 'updated_at'])

    def restore(self):
        self.is_deleted = False
        self.save(update_fields=['is_deleted', 'updated_at'])
