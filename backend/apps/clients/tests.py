from django.test import TestCase
from django.contrib.auth import get_user_model
from apps.users.models import UserRole
from apps.clients.models import Client
from apps.clients.services import ClientService
from apps.clients.schemas import ClientCreateSchema
from common.exceptions import ServiceHttpError as HttpError

User = get_user_model()


class ClientTests(TestCase):
    def setUp(self):
        self.client_service = ClientService()

        self.admin = User.objects.create_superuser(
            email="admin_test@webtexno.uz",
            password="adminpassword"
        )
        self.manager = User.objects.create_user(
            email="manager_test@webtexno.uz",
            password="managerpassword",
            role=UserRole.MANAGER
        )
        self.employee = User.objects.create_user(
            email="employee_test@webtexno.uz",
            password="employeepassword",
            role=UserRole.EMPLOYEE
        )

    def test_manager_can_create_client(self):
        schema = ClientCreateSchema(
            full_name="Navoiy IT Park",
            company_name="IT Park",
            phone="+998901234567"
        )
        client = self.client_service.create_client(self.manager, schema)
        self.assertEqual(client.full_name, "Navoiy IT Park")
        self.assertEqual(client.created_by, self.manager)

    def test_employee_cannot_create_client(self):
        schema = ClientCreateSchema(full_name="No Perm Client")
        with self.assertRaises(HttpError) as cm:
            self.client_service.create_client(self.employee, schema)
        self.assertEqual(cm.exception.status_code, 403)

    def test_soft_delete(self):
        schema = ClientCreateSchema(full_name="Soft Delete Client")
        client = self.client_service.create_client(self.admin, schema)
        self.client_service.delete_client(self.admin, client.id)

        # Qayta get qilinganda 404 berishi kerak (chunki faol klient emas)
        with self.assertRaises(HttpError) as cm:
            self.client_service.get_client(self.admin, client.id)
        self.assertEqual(cm.exception.status_code, 404)
