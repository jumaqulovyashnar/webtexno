from rest_framework import status

from apps.users.models import UserRole
from common.testing import API, PASSWORD, BaseAPITestCase, User


class AuthTests(BaseAPITestCase):
    def test_register_always_creates_employee_and_hashes_password(self):
        res = self.client.post(f'{API}/auth/register/', {
            'email': 'New@Test.uz', 'password': 'pass1234', 'first_name': 'Ali', 'role': 'admin',
        })
        self.assertEqual(res.status_code, status.HTTP_201_CREATED, res.data)
        self.assertEqual(res.data['user']['role'], UserRole.EMPLOYEE)
        self.assertIn('access', res.data)
        self.assertIn('refresh', res.data)
        user = User.objects.get(email='new@test.uz')
        self.assertNotEqual(user.password, 'pass1234')
        self.assertTrue(user.check_password('pass1234'))

    def test_register_validation_errors(self):
        res = self.client.post(f'{API}/auth/register/', {'email': 'employee@test.uz', 'password': '123'})
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('email', res.data)
        self.assertIn('password', res.data)

    def test_login_success(self):
        res = self.client.post(f'{API}/auth/login/', {'email': 'MANAGER@test.uz', 'password': PASSWORD})
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['user']['role'], UserRole.MANAGER)

    def test_login_wrong_password(self):
        res = self.client.post(f'{API}/auth/login/', {'email': 'manager@test.uz', 'password': 'wrong'})
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_inactive_user_cannot_login_or_use_token(self):
        self.auth(self.employee2)
        User.objects.filter(pk=self.employee2.pk).update(is_active=False)
        res = self.client.post(f'{API}/auth/login/', {'email': 'employee2@test.uz', 'password': PASSWORD})
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.get(f'{API}/auth/me/').status_code, status.HTTP_401_UNAUTHORIZED)

    def test_me_requires_auth(self):
        self.assertEqual(self.client.get(f'{API}/auth/me/').status_code, status.HTTP_401_UNAUTHORIZED)
        self.auth(self.employee)
        res = self.client.get(f'{API}/auth/me/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['email'], 'employee@test.uz')

    def test_refresh_rotation_and_logout_blacklist(self):
        login = self.client.post(f'{API}/auth/login/', {'email': 'employee@test.uz', 'password': PASSWORD}).data
        res = self.client.post(f'{API}/auth/token/refresh/', {'refresh': login['refresh']})
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn('access', res.data)
        new_refresh = res.data['refresh']
        # Eski refresh rotation'dan keyin ishlamaydi
        self.assertEqual(self.client.post(f'{API}/auth/token/refresh/', {'refresh': login['refresh']}).status_code,
                         status.HTTP_401_UNAUTHORIZED)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")
        out = self.client.post(f'{API}/auth/logout/', {'refresh': new_refresh})
        self.assertEqual(out.status_code, status.HTTP_200_OK)
        self.assertEqual(self.client.post(f'{API}/auth/token/refresh/', {'refresh': new_refresh}).status_code,
                         status.HTTP_401_UNAUTHORIZED)

    def test_refresh_invalid_token(self):
        res = self.client.post(f'{API}/auth/token/refresh/', {'refresh': 'garbage'})
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)


class UserManagementTests(BaseAPITestCase):
    def test_only_admin_can_manage_users(self):
        for user in (self.manager, self.employee):
            self.auth(user)
            self.assertEqual(self.client.get(f'{API}/users/').status_code, status.HTTP_403_FORBIDDEN)
            self.assertEqual(self.client.post(f'{API}/users/', {}).status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_crud_and_role_assignment(self):
        self.auth(self.admin)
        res = self.client.post(f'{API}/users/', {
            'email': 'staff@test.uz', 'password': 'pass1234', 'first_name': 'Staff', 'role': 'manager',
        })
        self.assertEqual(res.status_code, status.HTTP_201_CREATED, res.data)
        self.assertEqual(res.data['role'], 'manager')
        uid = res.data['id']
        self.assertEqual(self.client.get(f'{API}/users/{uid}/').status_code, status.HTTP_200_OK)
        res = self.client.patch(f'{API}/users/{uid}/', {'role': 'employee', 'phone': '+998901112233'})
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['role'], 'employee')
        res = self.client.get(f'{API}/users/', {'role': 'employee', 'search': 'staff'})
        self.assertEqual([u['id'] for u in res.data], [uid])

    def test_deactivate_and_activate(self):
        self.auth(self.admin)
        res = self.client.delete(f'{API}/users/{self.employee2.id}/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertFalse(res.data['is_active'])
        self.assertTrue(User.objects.filter(pk=self.employee2.pk).exists())  # soft — o'chirilmaydi
        res = self.client.patch(f'{API}/users/{self.employee2.id}/status/', {'is_active': True})
        self.assertTrue(res.data['is_active'])

    def test_admin_cannot_deactivate_self(self):
        self.auth(self.admin)
        self.assertEqual(self.client.delete(f'{API}/users/{self.admin.id}/').status_code, status.HTTP_400_BAD_REQUEST)
        res = self.client.patch(f'{API}/users/{self.admin.id}/', {'is_active': False})
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_assignees_by_role(self):
        self.auth(self.manager)
        ids = {u['id'] for u in self.client.get(f'{API}/users/assignees/').data}
        self.assertIn(str(self.employee.id), ids)
        self.assertIn(str(self.manager.id), ids)
        self.assertNotIn(str(self.manager2.id), ids)
        self.assertNotIn(str(self.admin.id), ids)
        self.auth(self.employee)
        self.assertEqual(self.client.get(f'{API}/users/assignees/').status_code, status.HTTP_403_FORBIDDEN)
