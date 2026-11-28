from django.test import TestCase
from django.contrib.auth import get_user_model
from apps.users.models import UserRole
from apps.users.services import AuthService, UserService
from apps.users.schemas import RegisterSchema, LoginSchema
from common.exceptions import ServiceHttpError as HttpError

User = get_user_model()


class AuthAndUserTests(TestCase):
    def setUp(self):
        self.auth_service = AuthService()
        self.user_service = UserService()

    def test_register_creates_employee_automatically(self):
        schema = RegisterSchema(
            email="test_emp@webtexno.uz",
            password="password123",
            first_name="Test",
            last_name="User"
        )
        res = self.auth_service.register(schema)
        self.assertIn("access", res)
        self.assertIn("refresh", res)
        self.assertEqual(res["user"].role, UserRole.EMPLOYEE)

    def test_login_successful_and_inactive_blocked(self):
        # Register user
        reg_schema = RegisterSchema(
            email="login_test@webtexno.uz",
            password="password123"
        )
        self.auth_service.register(reg_schema)

        # Login success
        login_schema = LoginSchema(email="login_test@webtexno.uz", password="password123")
        res = self.auth_service.login(login_schema)
        self.assertIn("access", res)

        # Deactivate user
        user = User.objects.get(email="login_test@webtexno.uz")
        self.user_service.toggle_user_active(user.id, False)

        # Login must fail with 403
        with self.assertRaises(HttpError) as cm:
            self.auth_service.login(login_schema)
        self.assertEqual(cm.exception.status_code, 403)
