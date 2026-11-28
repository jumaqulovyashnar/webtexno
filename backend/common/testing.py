"""Testlar uchun umumiy yordamchilar (DRY)."""
from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from apps.clients.models import Client
from apps.tasks.models import Task
from apps.users.models import UserRole

User = get_user_model()
API = '/api/v1'
PASSWORD = 'secret123'


class BaseAPITestCase(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin = cls.make_user('admin@test.uz', UserRole.ADMIN)
        cls.manager = cls.make_user('manager@test.uz', UserRole.MANAGER)
        cls.manager2 = cls.make_user('manager2@test.uz', UserRole.MANAGER)
        cls.employee = cls.make_user('employee@test.uz', UserRole.EMPLOYEE)
        cls.employee2 = cls.make_user('employee2@test.uz', UserRole.EMPLOYEE)

    @staticmethod
    def make_user(email, role, **extra):
        return User.objects.create_user(email=email, password=PASSWORD, role=role,
                                        first_name=role.title(), **extra)

    @staticmethod
    def make_client(owner, **extra):
        extra.setdefault('full_name', 'Test Mijoz')
        return Client.objects.create(created_by=owner, **extra)

    @staticmethod
    def make_task(creator, client, assignee=None, **extra):
        extra.setdefault('title', 'Test topshiriq')
        return Task.objects.create(created_by=creator, client=client, assigned_to=assignee, **extra)

    def auth(self, user):
        token = RefreshToken.for_user(user).access_token
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

    def logout_client(self):
        self.client.credentials()
