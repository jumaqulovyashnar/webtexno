import os
import sys
import django
from datetime import timedelta
from uuid import uuid4

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from rest_framework.test import APIClient
from django.utils import timezone
from django.contrib.auth import get_user_model
from django.core.cache import cache

from apps.users.models import UserRole
from apps.clients.models import Client
from apps.tasks.models import Task, TaskComment, TaskStatus, TaskPriority

User = get_user_model()


class DRFQualityAssuranceSuite:
    def __init__(self):
        self.client = APIClient()
        self.results = []
        self.total_tests = 0
        self.passed_tests = 0
        self.failed_tests = 0

    def record(self, step_no: int, name: str, passed: bool, details: str = ""):
        self.total_tests += 1
        if passed:
            self.passed_tests += 1
            status_str = "PASS"
        else:
            self.failed_tests += 1
            status_str = "FAIL"
        
        self.results.append({
            'step': step_no,
            'name': name,
            'status': status_str,
            'details': details
        })
        prefix = "[PASS]" if passed else "[FAIL]"
        print(f"Step {step_no:02d}: {prefix} {name} {f'({details})' if details else ''}")

    def clean_db(self):
        cache.clear()
        TaskComment.objects.all().delete()
        Task.objects.all().delete()
        Client.all_objects.all().delete()
        User.objects.all().delete()

    def run_all(self):
        print("=" * 80)
        print("WEBTEXNO MINI CRM - SENIOR DRF QA AUTOMATION TEST SUITE")
        print("=" * 80)

        self.clean_db()

        # -------------------------------------------------------------
        # SECTION 1: AUTHENTICATION & SIMPLE JWT TESTS
        # -------------------------------------------------------------
        # 1. Register with valid data -> employee role forced
        res = self.client.post('/api/v1/auth/register/', {
            'email': 'new_emp@webtexno.uz',
            'password': 'SecurePass123!',
            'first_name': 'Ali',
            'last_name': 'Valiyev',
            'phone': '+998901112233'
        }, format='json')
        self.record(1, "DRF Auth Register - Yangi xodim ro'yxatdan o'tishi", res.status_code == 201 and 'access' in res.data and res.data['user']['role'] == 'employee')

        # 2. Register with short password (< 6 chars) -> 400
        res = self.client.post('/api/v1/auth/register/', {
            'email': 'invalid_pass@webtexno.uz',
            'password': '123'
        }, format='json')
        self.record(2, "DRF Auth Register - Parol uzunligi tekshiruvi (< 6 belgi taqiqlanadi)", res.status_code == 400)

        # 3. Register duplicate email -> 400
        res = self.client.post('/api/v1/auth/register/', {
            'email': 'new_emp@webtexno.uz',
            'password': 'AnotherPass123!'
        }, format='json')
        self.record(3, "DRF Auth Register - Takroriy email tekshiruvi", res.status_code == 400)

        # 4. Login with correct credentials -> 200 + tokens
        res = self.client.post('/api/v1/auth/login/', {
            'email': 'new_emp@webtexno.uz',
            'password': 'SecurePass123!'
        }, format='json')
        emp_access = res.data.get('access') if res.status_code == 200 else None
        emp_refresh = res.data.get('refresh') if res.status_code == 200 else None
        self.record(4, "DRF Auth Login - To'g'ri login/parol bilan kirish", res.status_code == 200 and emp_access is not None)

        # 5. Login with invalid password -> 400
        res = self.client.post('/api/v1/auth/login/', {
            'email': 'new_emp@webtexno.uz',
            'password': 'WrongPassword!'
        }, format='json')
        self.record(5, "DRF Auth Login - Noto'g'ri parol bilan kirish bloklanishi", res.status_code == 400)

        # 6. Current user /auth/me/ without token -> 401
        self.client.credentials()
        res = self.client.get('/api/v1/auth/me/')
        self.record(6, "DRF Auth Me - Tokensiz murojaat bloklanishi (401)", res.status_code == 401)

        # 7. Current user /auth/me/ with employee token -> 200
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {emp_access}")
        res = self.client.get('/api/v1/auth/me/')
        self.record(7, "DRF Auth Me - Xodim tokeni bilan ma'lumot olish", res.status_code == 200 and res.data['email'] == 'new_emp@webtexno.uz')

        # 8. Token refresh endpoint
        self.client.credentials()
        res = self.client.post('/api/v1/auth/token/refresh/', {
            'refresh': emp_refresh
        }, format='json')
        new_access = res.data.get('access') if res.status_code == 200 else None
        self.record(8, "DRF SimpleJWT Refresh - Access tokenni yangilash", res.status_code == 200 and new_access is not None)

        # 9. Inactive user restriction
        emp_user = User.objects.get(email='new_emp@webtexno.uz')
        emp_user.is_active = False
        emp_user.save()
        res = self.client.post('/api/v1/auth/login/', {
            'email': 'new_emp@webtexno.uz',
            'password': 'SecurePass123!'
        }, format='json')
        self.record(9, "DRF Auth Login - Faolsizlantirilgan xodim tizimga kira olmasligi", res.status_code == 400)
        emp_user.is_active = True
        emp_user.save()

        # 10. Logout and token blacklist
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {new_access}")
        res = self.client.post('/api/v1/auth/logout/', {
            'refresh': emp_refresh
        }, format='json')
        self.record(10, "DRF Auth Logout - Tokenni blacklistga kiritish va chiqish", res.status_code == 200)

        # -------------------------------------------------------------
        # SEED USERS FOR RBAC: Admin, Manager, Employee
        # -------------------------------------------------------------
        admin = User.objects.create_superuser(
            email='admin@webtexno.uz',
            password='AdminPassword123!',
            first_name='Shoxrux',
            last_name='Admin'
        )
        manager = User.objects.create_user(
            email='manager@webtexno.uz',
            password='ManagerPassword123!',
            first_name='Aziz',
            last_name='Menejer',
            role=UserRole.MANAGER
        )
        employee = User.objects.create_user(
            email='employee@webtexno.uz',
            password='EmployeePassword123!',
            first_name='Yashnar',
            last_name='Xodim',
            role=UserRole.EMPLOYEE
        )

        res = self.client.post('/api/v1/auth/login/', {'email': 'admin@webtexno.uz', 'password': 'AdminPassword123!'}, format='json')
        admin_token = res.data['access']

        res = self.client.post('/api/v1/auth/login/', {'email': 'manager@webtexno.uz', 'password': 'ManagerPassword123!'}, format='json')
        manager_token = res.data['access']

        res = self.client.post('/api/v1/auth/login/', {'email': 'employee@webtexno.uz', 'password': 'EmployeePassword123!'}, format='json')
        employee_token = res.data['access']

        # -------------------------------------------------------------
        # SECTION 2: USER MANAGEMENT & RBAC (Admin only)
        # -------------------------------------------------------------
        # 11. Employee accessing /users/ -> 403
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {employee_token}")
        res = self.client.get('/api/v1/users/')
        self.record(11, "DRF Users RBAC - Xodim /users/ ga kira olmasligi (403)", res.status_code == 403)

        # 12. Manager accessing /users/ -> 403
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {manager_token}")
        res = self.client.get('/api/v1/users/')
        self.record(12, "DRF Users RBAC - Menejer /users/ ga kira olmasligi (403)", res.status_code == 403)

        # 13. Admin accessing /users/ -> 200
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {admin_token}")
        res = self.client.get('/api/v1/users/')
        self.record(13, "DRF Users RBAC - Admin barcha foydalanuvchilar ro'yxatini olishi (200)", res.status_code == 200 and len(res.data) >= 3)

        # 14. Admin creates new manager via /users/
        res = self.client.post('/api/v1/users/', {
            'email': 'new_mgr@webtexno.uz',
            'password': 'ManagerPass123!',
            'first_name': 'Jamshid',
            'last_name': 'Menejer',
            'role': 'manager'
        }, format='json')
        self.record(14, "DRF Users CRUD - Admin tomonidan yangi menejer yaratilishi", res.status_code == 201 and res.data['role'] == 'manager')
        created_user_id = res.data['id'] if res.status_code == 201 else None

        # 15. Admin toggles user status via /users/{id}/status/
        res = self.client.patch(f'/api/v1/users/{created_user_id}/status/', {
            'is_active': False
        }, format='json')
        self.record(15, "DRF Users Action - Admin foydalanuvchi faolligini o'zgartirishi", res.status_code == 200 and res.data['is_active'] is False)

        # -------------------------------------------------------------
        # SECTION 3: CLIENTS CRUD & PERMISSIONS & PAGINATION
        # -------------------------------------------------------------
        # 16. Employee creating client -> 403
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {employee_token}")
        res = self.client.post('/api/v1/clients/', {
            'full_name': 'Nodirbek Qodirov',
            'company_name': 'Nodir Tech'
        }, format='json')
        self.record(16, "DRF Clients RBAC - Xodim mijoz yarata olmasligi (403)", res.status_code == 403)

        # 17. Manager creating client -> 201
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {manager_token}")
        res = self.client.post('/api/v1/clients/', {
            'full_name': 'Sardor Rashidov',
            'company_name': 'FastPay Fintech',
            'phone': '+998901114455',
            'email': 'info@fastpay.uz',
            'address': 'Toshkent, Mirobod t.'
        }, format='json')
        self.record(17, "DRF Clients CRUD - Menejer mijoz yaratishi (201)", res.status_code == 201 and 'id' in res.data)
        client1_id = res.data['id'] if res.status_code == 201 else None

        # 18. Admin creating client -> 201
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {admin_token}")
        res = self.client.post('/api/v1/clients/', {
            'full_name': 'Malika Karimova',
            'company_name': 'BeautyStore Uz',
            'phone': '+998935558899',
            'email': 'sales@beautystore.uz',
            'address': 'Farg‘ona sh.'
        }, format='json')
        self.record(18, "DRF Clients CRUD - Admin mijoz yaratishi (201)", res.status_code == 201 and 'id' in res.data)
        client2_id = res.data['id'] if res.status_code == 201 else None

        # 19. Employee listing clients -> 200 (read-only allowed for task context)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {employee_token}")
        res = self.client.get('/api/v1/clients/')
        self.record(19, "DRF Clients - Xodim mijozlar ro'yxatini o'qiy olishi (read-only 200)", res.status_code == 200 and 'items' in res.data)

        # 20. Client Pagination Contract {items, total, page, limit, pages}
        res_pag = res.data
        contract_ok = all(k in res_pag for k in ['items', 'total', 'page', 'limit', 'pages'])
        self.record(20, "DRF Clients Pagination - Frontend kontraktiga 100% moslik", contract_ok and isinstance(res_pag['items'], list))

        # 21. Client Search query param ?search=FastPay
        res = self.client.get('/api/v1/clients/?search=FastPay')
        self.record(21, "DRF Clients Search - Kompaniya nomi bo'yicha qidiruv", res.status_code == 200 and len(res.data['items']) == 1 and res.data['items'][0]['company_name'] == 'FastPay Fintech')

        # 22. Client Soft-delete
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {admin_token}")
        res = self.client.delete(f'/api/v1/clients/{client2_id}/')
        self.record(22, "DRF Clients Delete - Mijozni soft-delete qilish (200 + success)", res.status_code == 200 and res.data.get('success') is True)
        # Verify it is hidden from active list
        res_list = self.client.get('/api/v1/clients/')
        deleted_not_in_list = not any(c['id'] == client2_id for c in res_list.data['items'])
        self.record(23, "DRF Clients Soft-delete tekshiruvi - Ro'yxatdan yashirilishi", deleted_not_in_list)

        # -------------------------------------------------------------
        # SECTION 4: TASKS CRUD & RBAC & LIFECYCLE
        # -------------------------------------------------------------
        # 24. Employee creating task -> 403
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {employee_token}")
        res = self.client.post('/api/v1/tasks/', {
            'title': 'Noauth Task',
            'client_id': client1_id
        }, format='json')
        self.record(24, "DRF Tasks RBAC - Xodim topshiriq yarata olmasligi (403)", res.status_code == 403)

        # 25. Manager creates task assigned to employee -> 201
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {manager_token}")
        res = self.client.post('/api/v1/tasks/', {
            'title': 'FastPay API Integratsiya',
            'description': 'Billing webhooklarini ulash va sozlash',
            'client_id': client1_id,
            'assigned_to_id': str(employee.id),
            'priority': 'High',
            'due_date': (timezone.now() + timedelta(days=2)).isoformat()
        }, format='json')
        self.record(25, "DRF Tasks CRUD - Menejer topshiriq yaratishi va xodimga biriktirishi", res.status_code == 201 and res.data['status'] == 'New')
        task1_id = res.data['id'] if res.status_code == 201 else None

        # 26. Cannot attach task to deleted client -> 400
        res = self.client.post('/api/v1/tasks/', {
            'title': 'Task with deleted client',
            'client_id': client2_id
        }, format='json')
        self.record(26, "DRF Tasks Validation - O'chirilgan mijozga topshiriq biriktirish taqiqlanadi", res.status_code == 400)

        # 27. Employee viewing tasks -> only sees assigned task
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {employee_token}")
        res = self.client.get('/api/v1/tasks/')
        self.record(27, "DRF Tasks RBAC - Xodim faqat o'ziga biriktirilgan topshiriqni ko'rishi", res.status_code == 200 and len(res.data['items']) == 1 and res.data['items'][0]['id'] == task1_id)

        # 28. Employee updating status of assigned task -> 200
        res = self.client.patch(f'/api/v1/tasks/{task1_id}/status/', {
            'status': 'In Progress'
        }, format='json')
        self.record(28, "DRF Tasks Status Action - Xodim o'z topshirig'i statusini o'zgartirishi", res.status_code == 200 and res.data['status'] == 'In Progress')

        # 29. Employee cannot assign task to another person -> 403
        res = self.client.patch(f'/api/v1/tasks/{task1_id}/assign/', {
            'assigned_to_id': str(admin.id)
        }, format='json')
        self.record(29, "DRF Tasks Assign Action - Xodim topshiriqni boshqaga biriktira olmasligi (403)", res.status_code == 403)

        # 30. Manager reassigns task -> 200
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {manager_token}")
        res = self.client.patch(f'/api/v1/tasks/{task1_id}/assign/', {
            'assigned_to_id': str(admin.id)
        }, format='json')
        self.record(30, "DRF Tasks Assign Action - Menejer topshiriqni qayta biriktirishi (200)", res.status_code == 200 and str(res.data.get('assigned_to')) == str(admin.id))

        # Reassign back to employee
        self.client.patch(f'/api/v1/tasks/{task1_id}/assign/', {'assigned_to_id': str(employee.id)}, format='json')

        # 31. Overdue task computation
        task_obj = Task.objects.get(id=task1_id)
        task_obj.due_date = timezone.now() - timedelta(days=1)
        task_obj.save()
        res = self.client.get(f'/api/v1/tasks/{task1_id}/')
        self.record(31, "DRF Tasks Computed Property - is_overdue dinamik hisoblanishi", res.status_code == 200 and res.data['is_overdue'] is True)

        # -------------------------------------------------------------
        # SECTION 5: TASK COMMENTS & AUTHOR PERMISSIONS
        # -------------------------------------------------------------
        # 32. Add comment to task
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {employee_token}")
        res = self.client.post(f'/api/v1/tasks/{task1_id}/comments/', {
            'comment': 'API hujjatlarini o‘rganib chiqdim, integratsiya boshlandi.'
        }, format='json')
        self.record(32, "DRF Comments - Topshiriqqa izoh qo'shish", res.status_code == 201 and 'id' in res.data)
        comment_id = res.data['id'] if res.status_code == 201 else None

        # 33. List task comments
        res = self.client.get(f'/api/v1/tasks/{task1_id}/comments/')
        self.record(33, "DRF Comments - Topshiriq izohlari ro'yxatini olish", res.status_code == 200 and len(res.data) == 1)

        # 34. Non-author (Manager) cannot edit employee's comment -> 403
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {manager_token}")
        res = self.client.patch(f'/api/v1/comments/{comment_id}/', {
            'comment': 'Hacked comment'
        }, format='json')
        self.record(34, "DRF Comments RBAC - Begona foydalanuvchi izohni tahrirlay olmasligi (403)", res.status_code == 403)

        # 35. Author (Employee) edits comment -> 200
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {employee_token}")
        res = self.client.patch(f'/api/v1/comments/{comment_id}/', {
            'comment': 'API hujjatlari to‘liq tekshirildi.'
        }, format='json')
        self.record(35, "DRF Comments - Muallif o'z izohini tahrirlashi (200)", res.status_code == 200 and res.data['comment'] == 'API hujjatlari to‘liq tekshirildi.')

        # 36. Author deletes comment -> 200
        res = self.client.delete(f'/api/v1/comments/{comment_id}/')
        self.record(36, "DRF Comments - Muallif o'z izohini o'chirishi (200)", res.status_code == 200 and res.data.get('success') is True)

        # -------------------------------------------------------------
        # SECTION 6: DASHBOARD SUMMARY & TASKS
        # -------------------------------------------------------------
        # 37. Dashboard summary for Admin
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {admin_token}")
        res = self.client.get('/api/v1/dashboard/summary/')
        self.record(37, "DRF Dashboard - Admin statistikasi (summary)", res.status_code == 200 and 'total_tasks' in res.data and 'total_clients' in res.data)

        # 38. Dashboard tasks for Admin
        res = self.client.get('/api/v1/dashboard/tasks/')
        self.record(38, "DRF Dashboard - So'nggi va muddati o'tgan topshiriqlar ro'yxati", res.status_code == 200 and 'recent_tasks' in res.data and 'overdue_tasks' in res.data)

        # 39. Dashboard summary for Employee (scoped to employee's tasks)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {employee_token}")
        res = self.client.get('/api/v1/dashboard/summary/')
        self.record(39, "DRF Dashboard - Xodim roliga mos analitika (faqat o'ziga tegishli)", res.status_code == 200 and res.data['role'] == 'employee')

        # -------------------------------------------------------------
        # SECTION 7: OPENAPI 3.0, SWAGGER UI & REDOC ENDPOINTS
        # -------------------------------------------------------------
        # 40. OpenAPI Schema /api/schema/
        self.client.credentials()
        res = self.client.get('/api/schema/')
        self.record(40, "OpenAPI 3.0 Schema (/api/schema/) - 200 OK va JSON schema", res.status_code == 200)

        # 41. Swagger UI /api/docs/
        res = self.client.get('/api/docs/')
        self.record(41, "Swagger UI (/api/docs/) - 200 OK", res.status_code == 200)

        # 42. Redoc UI /api/redoc/
        res = self.client.get('/api/redoc/')
        self.record(42, "Redoc UI (/api/redoc/) - 200 OK", res.status_code == 200)

        print("=" * 80)
        print(f"JAMI TESTLAR: {self.total_tests} | O'TDI: {self.passed_tests} | YIQILDI: {self.failed_tests}")
        print("=" * 80)
        return self.failed_tests == 0


if __name__ == '__main__':
    suite = DRFQualityAssuranceSuite()
    success = suite.run_all()
    if not success:
        sys.exit(1)
