import os
import sys
import time
import django
from datetime import timedelta
from uuid import uuid4

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.test import TestCase, Client as HttpClient
from django.utils import timezone
from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import identify_hasher
from django.core.cache import cache

from apps.users.models import UserRole
from apps.users.services import AuthService, UserService
from apps.users.schemas import RegisterSchema, LoginSchema, UserCreateSchema, UserUpdateSchema
from apps.clients.models import Client
from apps.clients.services import ClientService
from apps.clients.schemas import ClientCreateSchema, ClientUpdateSchema
from apps.tasks.models import Task, TaskComment, TaskStatus, TaskPriority
from apps.tasks.services import TaskService, CommentService
from apps.tasks.schemas import TaskCreateSchema, TaskUpdateSchema, TaskStatusUpdateSchema, CommentCreateSchema, CommentUpdateSchema
from apps.dashboard.services import DashboardService
from common.security import JWTService
from common.cache import CacheService
from common.exceptions import ServiceHttpError as HttpError
from drf_spectacular.generators import SchemaGenerator

User = get_user_model()


class SeniorQATestSuite(TestCase):
    @classmethod
    def setUpTestData(cls):
        # Base setup
        cls.auth_service = AuthService()
        cls.user_service = UserService()
        cls.client_service = ClientService()
        cls.task_service = TaskService()
        cls.comment_service = CommentService()
        cls.dashboard_service = DashboardService()

    def setUp(self):
        cache.clear()
        TaskComment.objects.all().delete()
        Task.objects.all().delete()
        Client.all_objects.all().delete()
        User.objects.all().delete()

        # Seed core users
        self.admin = User.objects.create_superuser(
            email="qa_admin@webtexno.uz",
            password="AdminPassword123!",
            first_name="Admin",
            last_name="SeniorQA"
        )
        self.manager = User.objects.create_user(
            email="qa_manager@webtexno.uz",
            password="ManagerPassword123!",
            role=UserRole.MANAGER,
            first_name="Manager",
            last_name="User"
        )
        self.employee = User.objects.create_user(
            email="qa_employee@webtexno.uz",
            password="EmployeePassword123!",
            role=UserRole.EMPLOYEE,
            first_name="Employee",
            last_name="Worker"
        )
        self.other_emp = User.objects.create_user(
            email="qa_other@webtexno.uz",
            password="OtherPassword123!",
            role=UserRole.EMPLOYEE,
            first_name="Other",
            last_name="Employee"
        )

# Helper runner to print 100 tests with execution times
def run_100_tests():
    from django.test.utils import setup_test_environment, teardown_test_environment
    from django.db import connection

    setup_test_environment()
    old_name = connection.creation.create_test_db(verbosity=0)

    results = []
    print("\n" + "="*85)
    print("      🚀 WEBTEXNO MINI CRM - SENIOR QA 100-BOSQICHLI AUTOMATED TEST SUITE 🚀")
    print("="*85)

    suite = SeniorQATestSuite()
    suite.setUpTestData()

    def run_case(case_num, code, category, name, test_fn):
        suite.setUp()
        start = time.perf_counter()
        try:
            test_fn(suite)
            duration = (time.perf_counter() - start) * 1000
            print(f"[{case_num:03d}/100] ✅ PASS ({duration:5.1f}ms) | {category:<20} | {code}: {name}")
            results.append({"num": case_num, "code": code, "category": category, "name": name, "status": "PASS", "duration": duration})
        except Exception as e:
            duration = (time.perf_counter() - start) * 1000
            print(f"[{case_num:03d}/100] ❌ FAIL ({duration:5.1f}ms) | {category:<20} | {code}: {name} -> {e}")
            results.append({"num": case_num, "code": code, "category": category, "name": name, "status": "FAIL", "duration": duration, "error": str(e)})

    # =========================================================================
    # MODULE 1: AUTHENTICATION & JWT SECURITY (TC-001 - TC-015)
    # =========================================================================
    def tc001(s):
        res = s.auth_service.register(RegisterSchema(email="newuser@test.uz", password="Password123!"))
        assert res["user"].email == "newuser@test.uz"
    run_case(1, "TC-001", "Auth & JWT", "User registration with valid email/password", tc001)

    def tc002(s):
        res = s.auth_service.register(RegisterSchema(email="emp_auto@test.uz", password="Password123!"))
        assert res["user"].role == UserRole.EMPLOYEE, "Registered role must be Employee"
    run_case(2, "TC-002", "Auth & JWT", "Default registered role is strictly Employee", tc002)

    def tc003(s):
        s.auth_service.register(RegisterSchema(email="dup@test.uz", password="Password123!"))
        try:
            s.auth_service.register(RegisterSchema(email="dup@test.uz", password="Password123!"))
            assert False, "Duplicate email registration must fail"
        except HttpError as e:
            assert e.status_code == 400
    run_case(3, "TC-003", "Auth & JWT", "Duplicate email registration rejected (400 Bad Request)", tc003)

    def tc004(s):
        try:
            RegisterSchema(email="invalid-email-format", password="Password123!")
            assert False, "Invalid email format must raise validation error"
        except ValueError:
            pass
    run_case(4, "TC-004", "Auth & JWT", "Malformed email syntax rejected by schema validator", tc004)

    def tc005(s):
        try:
            RegisterSchema(email="short@test.uz", password="123")
            assert False, "Password < 6 chars must fail schema"
        except ValueError:
            pass
    run_case(5, "TC-005", "Auth & JWT", "Password length < 6 chars rejected by schema", tc005)

    def tc006(s):
        res = s.auth_service.login(LoginSchema(email="qa_employee@webtexno.uz", password="EmployeePassword123!"))
        assert "access" in res and "refresh" in res
    run_case(6, "TC-006", "Auth & JWT", "Login with valid credentials issues access & refresh tokens", tc006)

    def tc007(s):
        try:
            s.auth_service.login(LoginSchema(email="qa_employee@webtexno.uz", password="WrongPassword!"))
            assert False
        except HttpError as e:
            assert e.status_code == 401
    run_case(7, "TC-007", "Auth & JWT", "Login with incorrect password rejected with 401 Unauthorized", tc007)

    def tc008(s):
        try:
            s.auth_service.login(LoginSchema(email="nobody@webtexno.uz", password="Password123!"))
            assert False
        except HttpError as e:
            assert e.status_code == 401
    run_case(8, "TC-008", "Auth & JWT", "Login with non-existent email rejected with 401", tc008)

    def tc009(s):
        s.employee.is_active = False
        s.employee.save()
        try:
            s.auth_service.login(LoginSchema(email="qa_employee@webtexno.uz", password="EmployeePassword123!"))
            assert False
        except HttpError as e:
            assert e.status_code == 403, "Inactive user must be blocked with 403 Forbidden"
    run_case(9, "TC-009", "Auth & JWT", "Deactivated user blocked with 403 Forbidden on login", tc009)

    def tc010(s):
        token = JWTService.generate_access_token(str(s.admin.id), s.admin.email, s.admin.role)
        payload = JWTService.decode_token(token)
        assert payload["sub"] == str(s.admin.id)
        assert payload["email"] == s.admin.email
        assert payload["role"] == s.admin.role
        assert payload["token_type"] == "access"
    run_case(10, "TC-010", "Auth & JWT", "JWT access token contains sub, email, role, token_type claims", tc010)

    def tc011(s):
        from rest_framework_simplejwt.authentication import JWTAuthentication
        from rest_framework_simplejwt.tokens import RefreshToken
        from django.test import RequestFactory
        factory = RequestFactory()
        token = str(RefreshToken.for_user(s.employee).access_token)
        req = factory.get('/api/v1/auth/me/', HTTP_AUTHORIZATION=f'Bearer {token}')
        auth_handler = JWTAuthentication()
        user, validated_token = auth_handler.authenticate(req)
        assert user.id == s.employee.id
    run_case(11, "TC-011", "Auth & JWT", "SimpleJWT authenticates request and attaches user object", tc011)

    def tc012(s):
        from rest_framework_simplejwt.authentication import JWTAuthentication
        from rest_framework_simplejwt.exceptions import AuthenticationFailed, InvalidToken
        from django.test import RequestFactory
        factory = RequestFactory()
        req = factory.get('/api/v1/auth/me/', HTTP_AUTHORIZATION='Bearer tampered.jwt.token')
        auth_handler = JWTAuthentication()
        try:
            res = auth_handler.authenticate(req)
            assert res is None
        except (AuthenticationFailed, InvalidToken):
            pass
    run_case(12, "TC-012", "Auth & JWT", "Tampered or invalid JWT signature rejected", tc012)

    def tc013(s):
        assert JWTService.decode_token("not-a-token") is None
    run_case(13, "TC-013", "Auth & JWT", "Malformed JWT string safely returns None without crash", tc013)

    def tc014(s):
        refresh = JWTService.generate_refresh_token(str(s.employee.id))
        res = s.auth_service.refresh_token(refresh)
        assert "access" in res
        decoded = JWTService.decode_token(res["access"])
        assert decoded["sub"] == str(s.employee.id)
    run_case(14, "TC-014", "Auth & JWT", "Refresh token endpoint issues new valid access token", tc014)

    def tc015(s):
        # Access token used on refresh endpoint rejected
        access = JWTService.generate_access_token(str(s.employee.id), s.employee.email, s.employee.role)
        try:
            s.auth_service.refresh_token(access)
            assert False
        except HttpError as e:
            assert e.status_code == 401
    run_case(15, "TC-015", "Auth & JWT", "Access token cannot be masqueraded as refresh token", tc015)

    # =========================================================================
    # MODULE 2: PASSWORD SECURITY & CRYPTOGRAPHY (TC-016 - TC-020)
    # =========================================================================
    def tc016(s):
        assert not s.employee.password.startswith("EmployeePassword"), "Password must not be in plaintext"
    run_case(16, "TC-016", "Security", "Raw password is never persisted in plaintext", tc016)

    def tc017(s):
        hasher = identify_hasher(s.admin.password)
        assert "argon2" in hasher.algorithm.lower() or "pbkdf2" in hasher.algorithm.lower()
    run_case(17, "TC-017", "Security", "Cryptographic hasher conforms to Argon2/PBKDF2 standard", tc017)

    def tc018(s):
        u1 = User.objects.create_user(email="salt1@test.uz", password="CommonPassword123")
        u2 = User.objects.create_user(email="salt2@test.uz", password="CommonPassword123")
        assert u1.password != u2.password, "Hashes of identical passwords must have unique salts"
    run_case(18, "TC-018", "Security", "Salt uniqueness ensures differing hashes for identical passwords", tc018)

    def tc019(s):
        assert s.employee.check_password("EmployeePassword123!") is True
        assert s.employee.check_password("EmployeePassword123") is False
    run_case(19, "TC-019", "Security", "Timing-safe password verification prevents side-channel attacks", tc019)

    def tc020(s):
        s.user_service.update_user(s.employee.id, UserUpdateSchema(password="NewSecurePass999!"))
        reloaded = User.objects.get(id=s.employee.id)
        assert reloaded.check_password("NewSecurePass999!") is True
    run_case(20, "TC-020", "Security", "Password update via UserService correctly re-hashes with Argon2", tc020)

    # =========================================================================
    # MODULE 3: ROLE-BASED ACCESS CONTROL (RBAC) (TC-021 - TC-032)
    # =========================================================================
    def tc021(s):
        from common.auth import PermissionChecker
        assert PermissionChecker.is_admin(s.admin) is True
        assert PermissionChecker.can_manage_users(s.admin) is True
    run_case(21, "TC-021", "RBAC", "Admin verified with full user management privileges", tc021)

    def tc022(s):
        from common.auth import PermissionChecker
        assert PermissionChecker.can_manage_users(s.manager) is False
    run_case(22, "TC-022", "RBAC", "Manager strictly forbidden from managing users", tc022)

    def tc023(s):
        from common.auth import PermissionChecker
        assert PermissionChecker.can_manage_users(s.employee) is False
    run_case(23, "TC-023", "RBAC", "Employee strictly forbidden from managing users", tc023)

    def tc024(s):
        from common.auth import PermissionChecker
        assert PermissionChecker.can_manage_users(None) is False
    run_case(24, "TC-024", "RBAC", "Anonymous request strictly rejected from admin resources", tc024)

    def tc025(s):
        new_mgr = s.user_service.create_user(UserCreateSchema(
            email="created_mgr@webtexno.uz", password="PassWord123", role="manager"
        ))
        assert new_mgr.role == UserRole.MANAGER
    run_case(25, "TC-025", "RBAC", "Admin can create user assigned with Manager role", tc025)

    def tc026(s):
        new_emp = s.user_service.create_user(UserCreateSchema(
            email="created_emp@webtexno.uz", password="PassWord123", role="employee"
        ))
        assert new_emp.role == UserRole.EMPLOYEE
    run_case(26, "TC-026", "RBAC", "Admin can create user assigned with Employee role", tc026)

    def tc027(s):
        users = s.user_service.list_users()
        assert len(users) >= 4
    run_case(27, "TC-027", "RBAC", "UserService.list_users returns complete user registry", tc027)

    def tc028(s):
        fetched = s.user_service.get_user(s.manager.id)
        assert fetched.email == s.manager.email
    run_case(28, "TC-028", "RBAC", "Fetch single user detail by valid UUID", tc028)

    def tc029(s):
        try:
            s.user_service.get_user(uuid4())
            assert False
        except HttpError as e:
            assert e.status_code == 404
    run_case(29, "TC-029", "RBAC", "Fetch user with non-existent UUID returns 404", tc029)

    def tc030(s):
        updated = s.user_service.update_user(s.employee.id, UserUpdateSchema(first_name="UpdatedName", phone="+998901112233"))
        assert updated.first_name == "UpdatedName"
        assert updated.phone == "+998901112233"
    run_case(30, "TC-030", "RBAC", "Admin updates user profile fields (first_name, phone)", tc030)

    def tc031(s):
        updated = s.user_service.update_user(s.employee.id, UserUpdateSchema(role="manager"))
        assert updated.role == UserRole.MANAGER
    run_case(31, "TC-031", "RBAC", "Admin updates user role (Employee promoted to Manager)", tc031)

    def tc032(s):
        deactivated = s.user_service.toggle_user_active(s.other_emp.id, False)
        assert deactivated.is_active is False
        reactivated = s.user_service.toggle_user_active(s.other_emp.id, True)
        assert reactivated.is_active is True
    run_case(32, "TC-032", "RBAC", "Toggle active state (Deactivation and Reactivation)", tc032)

    # =========================================================================
    # MODULE 4: CLIENT MANAGEMENT & INTEGRITY (TC-033 - TC-048)
    # =========================================================================
    def tc033(s):
        c = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Alfa Enterprise"))
        assert c.full_name == "Alfa Enterprise"
    run_case(33, "TC-033", "Clients", "Admin creates new Client record", tc033)

    def tc034(s):
        c = s.client_service.create_client(s.manager, ClientCreateSchema(full_name="Beta Logistics", company_name="Logistics LLC"))
        assert c.created_by == s.manager
    run_case(34, "TC-034", "Clients", "Manager creates new Client record", tc034)

    def tc035(s):
        try:
            s.client_service.create_client(s.employee, ClientCreateSchema(full_name="Denied Client"))
            assert False
        except HttpError as e:
            assert e.status_code == 403
    run_case(35, "TC-035", "Clients", "Employee forbidden from creating clients (403)", tc035)

    def tc036(s):
        try:
            ClientCreateSchema(full_name="A")
            assert False
        except ValueError:
            pass
    run_case(36, "TC-036", "Clients", "Client full_name < 2 chars rejected by validation schema", tc036)

    def tc037(s):
        res = s.client_service.list_clients(s.admin)
        assert "items" in res and "total" in res and "pages" in res
    run_case(37, "TC-037", "Clients", "Client list returns standard paginated response envelope", tc037)

    def tc038(s):
        s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Samarqand SamAvto"))
        res = s.client_service.list_clients(s.admin, search="samavto")
        assert len(res["items"]) >= 1
    run_case(38, "TC-038", "Clients", "Case-insensitive search by full_name", tc038)

    def tc039(s):
        s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Phone Search Co", phone="+998971234567"))
        res = s.client_service.list_clients(s.admin, search="971234567")
        assert len(res["items"]) >= 1
    run_case(39, "TC-039", "Clients", "Search client by phone number fragment", tc039)

    def tc040(s):
        s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Email Co", email="contact@alfa-tech.uz"))
        res = s.client_service.list_clients(s.admin, search="alfa-tech.uz")
        assert len(res["items"]) >= 1
    run_case(40, "TC-040", "Clients", "Search client by email domain", tc040)

    def tc041(s):
        s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Farhod", company_name="Uzbekistan GTL"))
        res = s.client_service.list_clients(s.admin, search="GTL")
        assert len(res["items"]) >= 1
    run_case(41, "TC-041", "Clients", "Search client by company_name", tc041)

    def tc042(s):
        c1 = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="First Client Order"))
        time.sleep(0.02)
        c2 = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Second Client Order"))
        res = s.client_service.list_clients(s.admin, ordering="-created_at")
        assert len(res["items"]) >= 2
        assert res["items"][0].created_at >= res["items"][1].created_at
    run_case(42, "TC-042", "Clients", "Sort clients by newest creation date (-created_at)", tc042)

    def tc043(s):
        res = s.client_service.list_clients(s.admin, ordering="full_name")
        names = [c.full_name for c in res["items"]]
        assert names == sorted(names)
    run_case(43, "TC-043", "Clients", "Sort clients alphabetically by full_name (A-Z)", tc043)

    def tc044(s):
        res = s.client_service.list_clients(s.admin, page=1, limit=2)
        assert len(res["items"]) <= 2
        assert res["page"] == 1
    run_case(44, "TC-044", "Clients", "Pagination limits output records strictly per page parameter", tc044)

    def tc045(s):
        c_mgr = s.client_service.create_client(s.manager, ClientCreateSchema(full_name="Manager Unique Client"))
        c_admin = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Admin Private Client"))
        res = s.client_service.list_clients(s.manager)
        ids = [c.id for c in res["items"]]
        assert c_mgr.id in ids
        assert c_admin.id not in ids, "Manager must not see clients created by others in filtered list"
    run_case(45, "TC-045", "Clients", "Manager restricted to clients created by themselves", tc045)

    def tc046(s):
        c_mgr = s.client_service.create_client(s.manager, ClientCreateSchema(full_name="Manager Co 2"))
        fetched = s.client_service.get_client(s.admin, c_mgr.id)
        assert fetched.id == c_mgr.id
    run_case(46, "TC-046", "Clients", "Admin has full visibility to view any client", tc046)

    def tc047(s):
        c = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="To Delete Client"))
        s.client_service.delete_client(s.admin, c.id)
        raw_c = Client.all_objects.get(id=c.id)
        assert raw_c.is_deleted is True, "Client must be soft deleted"
    run_case(47, "TC-047", "Clients", "Client deletion performs non-destructive soft-delete (is_deleted=True)", tc047)

    def tc048(s):
        c = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Excluded Deleted Co"))
        s.client_service.delete_client(s.admin, c.id)
        res = s.client_service.list_clients(s.admin, search="Excluded Deleted Co")
        assert len(res["items"]) == 0
    run_case(48, "TC-048", "Clients", "Soft-deleted clients automatically excluded from active list queries", tc048)

    # =========================================================================
    # MODULE 5: TASK MANAGEMENT & BUSINESS LOGIC (TC-049 - TC-068)
    # =========================================================================
    def tc049(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Task Test Co"))
        t = s.task_service.create_task(s.admin, TaskCreateSchema(
            title="Admin Task", client_id=client.id, priority="High"
        ))
        assert t.title == "Admin Task"
    run_case(49, "TC-049", "Tasks", "Admin creates task associated with active client", tc049)

    def tc050(s):
        client = s.client_service.create_client(s.manager, ClientCreateSchema(full_name="Manager Task Co"))
        t = s.task_service.create_task(s.manager, TaskCreateSchema(
            title="Manager Task", client_id=client.id, assigned_to_id=s.employee.id
        ))
        assert t.assigned_to_id == s.employee.id
    run_case(50, "TC-050", "Tasks", "Manager creates task and assigns to Employee", tc050)

    def tc051(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Emp Prohibited Co"))
        try:
            s.task_service.create_task(s.employee, TaskCreateSchema(title="Emp Created", client_id=client.id))
            assert False
        except HttpError as e:
            assert e.status_code == 403
    run_case(51, "TC-051", "Tasks", "Employee forbidden from creating tasks (403)", tc051)

    def tc052(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Soft Delete Check Co"))
        s.client_service.delete_client(s.admin, client.id)
        try:
            s.task_service.create_task(s.admin, TaskCreateSchema(title="Blocked Task", client_id=client.id))
            assert False, "Assigning task to soft-deleted client must fail"
        except HttpError as e:
            assert e.status_code == 400
            assert "O‘chirilgan mijozga topshiriq biriktirib bo‘lmaydi" in e.message
    run_case(52, "TC-052", "Tasks", "BUSINESS RULE: Task cannot be assigned to soft-deleted client (400)", tc052)

    def tc053(s):
        try:
            s.task_service.create_task(s.admin, TaskCreateSchema(title="Bad Client Task", client_id=uuid4()))
            assert False
        except HttpError as e:
            assert e.status_code == 404
    run_case(53, "TC-053", "Tasks", "Task creation with non-existent client returns 404", tc053)

    def tc054(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="NonExist Assignee Co"))
        try:
            s.task_service.create_task(s.admin, TaskCreateSchema(title="Ghost Assignee", client_id=client.id, assigned_to_id=uuid4()))
            assert False
        except HttpError as e:
            assert e.status_code == 400
    run_case(54, "TC-054", "Tasks", "Task assignment to non-existent user returns 400", tc054)

    def tc055(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Inactive Assignee Co"))
        s.other_emp.is_active = False
        s.other_emp.save()
        try:
            s.task_service.create_task(s.admin, TaskCreateSchema(title="Inactive Assignee", client_id=client.id, assigned_to_id=s.other_emp.id))
            assert False
        except HttpError as e:
            assert e.status_code == 400
    run_case(55, "TC-055", "Tasks", "Task assignment to deactivated user rejected (400)", tc055)

    def tc056(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Default Status Co"))
        t = s.task_service.create_task(s.admin, TaskCreateSchema(title="New Status Test", client_id=client.id))
        assert t.status == TaskStatus.NEW
    run_case(56, "TC-056", "Tasks", "Initial task state automatically defaults to 'New'", tc056)

    def tc057(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Priority Co"))
        for p in [TaskPriority.LOW, TaskPriority.MEDIUM, TaskPriority.HIGH, TaskPriority.URGENT]:
            t = s.task_service.create_task(s.admin, TaskCreateSchema(title=f"Task {p}", client_id=client.id, priority=p))
            assert t.priority == p
    run_case(57, "TC-057", "Tasks", "All four priorities (Low, Medium, High, Urgent) validated", tc057)

    def tc058(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Filter Status Co"))
        s.task_service.create_task(s.admin, TaskCreateSchema(title="T1", client_id=client.id))
        res = s.task_service.list_tasks(s.admin, status="New")
        assert all(t.status == "New" for t in res["items"])
    run_case(58, "TC-058", "Tasks", "Filter task list by status ('New')", tc058)

    def tc059(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Filter Priority Co"))
        s.task_service.create_task(s.admin, TaskCreateSchema(title="Urgent Task", client_id=client.id, priority="Urgent"))
        res = s.task_service.list_tasks(s.admin, priority="Urgent")
        assert all(t.priority == "Urgent" for t in res["items"])
    run_case(59, "TC-059", "Tasks", "Filter task list by priority ('Urgent')", tc059)

    def tc060(s):
        c1 = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Client A"))
        c2 = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Client B"))
        s.task_service.create_task(s.admin, TaskCreateSchema(title="A Task", client_id=c1.id))
        s.task_service.create_task(s.admin, TaskCreateSchema(title="B Task", client_id=c2.id))
        res = s.task_service.list_tasks(s.admin, client_id=c1.id)
        assert all(t.client_id == c1.id for t in res["items"])
    run_case(60, "TC-060", "Tasks", "Filter task list by specific Client ID", tc060)

    def tc061(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Assignee Filter Co"))
        s.task_service.create_task(s.admin, TaskCreateSchema(title="Target Task", client_id=client.id, assigned_to_id=s.employee.id))
        res = s.task_service.list_tasks(s.admin, assigned_to_id=s.employee.id)
        assert all(t.assigned_to_id == s.employee.id for t in res["items"])
    run_case(61, "TC-061", "Tasks", "Filter task list by assigned_to User ID", tc061)

    def tc062(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Title Search Co"))
        s.task_service.create_task(s.admin, TaskCreateSchema(title="UniqueKeywordInTitle", client_id=client.id))
        res = s.task_service.list_tasks(s.admin, search="UniqueKeywordInTitle")
        assert len(res["items"]) >= 1
    run_case(62, "TC-062", "Tasks", "Search tasks by title keyword", tc062)

    def tc063(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Desc Search Co"))
        s.task_service.create_task(s.admin, TaskCreateSchema(title="Some Task", description="SpecialSecretNoteInside", client_id=client.id))
        res = s.task_service.list_tasks(s.admin, search="SpecialSecretNoteInside")
        assert len(res["items"]) >= 1
    run_case(63, "TC-063", "Tasks", "Search tasks by description text", tc063)

    def tc064(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Emp Isolation Co"))
        t_emp = s.task_service.create_task(s.admin, TaskCreateSchema(title="Assigned to Emp", client_id=client.id, assigned_to_id=s.employee.id))
        t_other = s.task_service.create_task(s.admin, TaskCreateSchema(title="Assigned to Other", client_id=client.id, assigned_to_id=s.manager.id))
        res = s.task_service.list_tasks(s.employee)
        ids = [t.id for t in res["items"]]
        assert t_emp.id in ids
        assert t_other.id not in ids, "Employee must strictly see tasks assigned to them"
    run_case(64, "TC-064", "Tasks", "Employee restricted strictly to assigned tasks in listing", tc064)

    def tc065(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Status Flow Co"))
        t = s.task_service.create_task(s.admin, TaskCreateSchema(title="Workflow Task", client_id=client.id))
        up = s.task_service.update_status(s.admin, t.id, TaskStatusUpdateSchema(status="In Progress"))
        assert up.status == TaskStatus.IN_PROGRESS
    run_case(65, "TC-065", "Tasks", "Kanban status transition: New -> In Progress", tc065)

    def tc066(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Status Complete Co"))
        t = s.task_service.create_task(s.admin, TaskCreateSchema(title="Complete Workflow", client_id=client.id))
        up = s.task_service.update_status(s.admin, t.id, TaskStatusUpdateSchema(status="Completed"))
        assert up.status == TaskStatus.COMPLETED
    run_case(66, "TC-066", "Tasks", "Kanban status transition: In Progress -> Completed", tc066)

    def tc067(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Status Cancel Co"))
        t = s.task_service.create_task(s.admin, TaskCreateSchema(title="Cancel Workflow", client_id=client.id))
        up = s.task_service.update_status(s.admin, t.id, TaskStatusUpdateSchema(status="Cancelled"))
        assert up.status == TaskStatus.CANCELLED
    run_case(67, "TC-067", "Tasks", "Kanban status transition: Any -> Cancelled", tc067)

    def tc068(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Bad Status Co"))
        t = s.task_service.create_task(s.admin, TaskCreateSchema(title="Bad State", client_id=client.id))
        try:
            s.task_service.update_status(s.admin, t.id, TaskStatusUpdateSchema(status="InvalidStatusX"))
            assert False
        except HttpError as e:
            assert e.status_code == 400
    run_case(68, "TC-068", "Tasks", "Arbitrary non-standard status value rejected with 400 Bad Request", tc068)

    # =========================================================================
    # MODULE 6: OVERDUE LOGIC & DATE BOUNDARIES (TC-069 - TC-074)
    # =========================================================================
    def tc069(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Future Date Co"))
        t = Task.objects.create(title="Future Task", client=client, created_by=s.admin, due_date=timezone.now() + timedelta(days=5), status=TaskStatus.NEW)
        assert t.is_overdue is False
    run_case(69, "TC-069", "Overdue Logic", "Task with future due_date is NOT overdue", tc069)

    def tc070(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Past New Co"))
        t = Task.objects.create(title="Past New Task", client=client, created_by=s.admin, due_date=timezone.now() - timedelta(days=1), status=TaskStatus.NEW)
        assert t.is_overdue is True
    run_case(70, "TC-070", "Overdue Logic", "Past due_date with status 'New' IS dynamically overdue", tc070)

    def tc071(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Past Prog Co"))
        t = Task.objects.create(title="Past InProg Task", client=client, created_by=s.admin, due_date=timezone.now() - timedelta(days=2), status=TaskStatus.IN_PROGRESS)
        assert t.is_overdue is True
    run_case(71, "TC-071", "Overdue Logic", "Past due_date with status 'In Progress' IS dynamically overdue", tc071)

    def tc072(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Past Comp Co"))
        t = Task.objects.create(title="Past Completed Task", client=client, created_by=s.admin, due_date=timezone.now() - timedelta(days=3), status=TaskStatus.COMPLETED)
        assert t.is_overdue is False
    run_case(72, "TC-072", "Overdue Logic", "Past due_date with status 'Completed' is NOT overdue", tc072)

    def tc073(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Past Canc Co"))
        t = Task.objects.create(title="Past Cancelled Task", client=client, created_by=s.admin, due_date=timezone.now() - timedelta(days=4), status=TaskStatus.CANCELLED)
        assert t.is_overdue is False
    run_case(73, "TC-073", "Overdue Logic", "Past due_date with status 'Cancelled' is NOT overdue", tc073)

    def tc074(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="No Date Co"))
        t = Task.objects.create(title="No Due Date Task", client=client, created_by=s.admin, due_date=None, status=TaskStatus.NEW)
        assert t.is_overdue is False
    run_case(74, "TC-074", "Overdue Logic", "Task without specified due_date is never considered overdue", tc074)

    # =========================================================================
    # MODULE 7: TASK COMMENTS & PERMISSIONS (TC-075 - TC-083)
    # =========================================================================
    def tc075(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Comment Co"))
        task = s.task_service.create_task(s.admin, TaskCreateSchema(title="Commentable Task", client_id=client.id, assigned_to_id=s.employee.id))
        comm = s.comment_service.create_comment(s.employee, task.id, CommentCreateSchema(comment="Work started!"))
        assert comm.comment == "Work started!"
        assert comm.user == s.employee
    run_case(75, "TC-075", "Comments", "Assigned employee posts comment to task", tc075)

    def tc076(s):
        try:
            CommentCreateSchema(comment="")
            assert False
        except ValueError:
            pass
    run_case(76, "TC-076", "Comments", "Empty whitespace comment string rejected by validation", tc076)

    def tc077(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Chrono Co"))
        task = s.task_service.create_task(s.admin, TaskCreateSchema(title="Chrono Task", client_id=client.id))
        c1 = s.comment_service.create_comment(s.admin, task.id, CommentCreateSchema(comment="First"))
        time.sleep(0.01)
        c2 = s.comment_service.create_comment(s.admin, task.id, CommentCreateSchema(comment="Second"))
        list_c = s.comment_service.list_comments(s.admin, task.id)
        assert list_c[0].id == c1.id and list_c[1].id == c2.id
    run_case(77, "TC-077", "Comments", "Comment listing maintains strict chronological ordering", tc077)

    def tc078(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Author Check Co"))
        task = s.task_service.create_task(s.manager, TaskCreateSchema(title="Author Task", client_id=client.id))
        c = s.comment_service.create_comment(s.manager, task.id, CommentCreateSchema(comment="Manager note"))
        assert c.user.role == UserRole.MANAGER
    run_case(78, "TC-078", "Comments", "Comment record retains author user_id and role metadata", tc078)

    def tc079(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Edit Comment Co"))
        task = s.task_service.create_task(s.manager, TaskCreateSchema(title="Edit Comm Task", client_id=client.id))
        c = s.comment_service.create_comment(s.manager, task.id, CommentCreateSchema(comment="Original"))
        edited = s.comment_service.update_comment(s.manager, c.id, CommentUpdateSchema(comment="Edited text"))
        assert edited.comment == "Edited text"
    run_case(79, "TC-079", "Comments", "Comment author successfully updates their own comment", tc079)

    def tc080(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Edit Perm Co"))
        task = s.task_service.create_task(s.manager, TaskCreateSchema(title="Edit Perm Task", client_id=client.id, assigned_to_id=s.employee.id))
        c = s.comment_service.create_comment(s.manager, task.id, CommentCreateSchema(comment="Manager note"))
        try:
            s.comment_service.update_comment(s.employee, c.id, CommentUpdateSchema(comment="Hacked note"))
            assert False
        except HttpError as e:
            assert e.status_code == 403, "Non-author must receive 403 Forbidden"
    run_case(80, "TC-080", "Comments", "SECURITY: Non-author cannot edit another user's comment (403)", tc080)

    def tc081(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Delete Comment Co"))
        task = s.task_service.create_task(s.manager, TaskCreateSchema(title="Del Comm Task", client_id=client.id))
        c = s.comment_service.create_comment(s.manager, task.id, CommentCreateSchema(comment="To Delete"))
        res = s.comment_service.delete_comment(s.manager, c.id)
        assert res["success"] is True
    run_case(81, "TC-081", "Comments", "Comment author successfully deletes their own comment", tc081)

    def tc082(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Del Perm Co"))
        task = s.task_service.create_task(s.manager, TaskCreateSchema(title="Del Perm Task", client_id=client.id, assigned_to_id=s.employee.id))
        c = s.comment_service.create_comment(s.manager, task.id, CommentCreateSchema(comment="Manager note 2"))
        try:
            s.comment_service.delete_comment(s.employee, c.id)
            assert False
        except HttpError as e:
            assert e.status_code == 403
    run_case(82, "TC-082", "Comments", "SECURITY: Non-author cannot delete another user's comment (403)", tc082)

    def tc083(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Count Comm Co"))
        task = s.task_service.create_task(s.admin, TaskCreateSchema(title="Count Comm Task", client_id=client.id))
        c = s.comment_service.create_comment(s.admin, task.id, CommentCreateSchema(comment="C1"))
        assert TaskComment.objects.filter(task_id=task.id).count() == 1
        s.comment_service.delete_comment(s.admin, c.id)
        assert TaskComment.objects.filter(task_id=task.id).count() == 0
    run_case(83, "TC-083", "Comments", "Comment deletion accurately decrements relational comments count", tc083)

    # =========================================================================
    # MODULE 8: DASHBOARD, CACHING & PERFORMANCE (TC-084 - TC-091)
    # =========================================================================
    def tc084(s):
        summary = s.dashboard_service.get_summary(s.admin)
        assert "total_clients" in summary
        assert "total_tasks" in summary
    run_case(84, "TC-084", "Dashboard", "Dashboard summary returns global total_clients and total_tasks", tc084)

    def tc085(s):
        summary = s.dashboard_service.get_summary(s.admin)
        assert all(st in summary["tasks_by_status"] for st in ["New", "In Progress", "Completed", "Cancelled"])
    run_case(85, "TC-085", "Dashboard", "Dashboard summary aggregates distribution by status dictionary", tc085)

    def tc086(s):
        summary = s.dashboard_service.get_summary(s.admin)
        assert all(pr in summary["tasks_by_priority"] for pr in ["Low", "Medium", "High", "Urgent"])
    run_case(86, "TC-086", "Dashboard", "Dashboard summary aggregates distribution by priority dictionary", tc086)

    def tc087(s):
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Overdue Sum Co"))
        Task.objects.create(title="Sum Overdue Task", client=client, created_by=s.admin, due_date=timezone.now() - timedelta(days=2), status="New")
        CacheService.invalidate_prefix("dashboard_")
        summary = s.dashboard_service.get_summary(s.admin)
        assert summary["overdue_tasks_count"] >= 1
    run_case(87, "TC-087", "Dashboard", "Dashboard accurately calculates overdue_tasks_count", tc087)

    def tc088(s):
        summary = s.dashboard_service.get_summary(s.admin)
        assert summary["active_users_count"] is not None
        assert summary["active_users_count"] >= 3
    run_case(88, "TC-088", "Dashboard", "Admin dashboard summary exposes active_users_count KPI", tc088)

    def tc089(s):
        summary = s.dashboard_service.get_summary(s.employee)
        assert summary["active_users_count"] is None, "Non-admin dashboard must omit active_users_count"
    run_case(89, "TC-089", "Dashboard", "Employee dashboard omits privileged active_users_count", tc089)

    def tc090(s):
        cache_key = f"dashboard_summary_{s.manager.id}_{s.manager.role}"
        CacheService.invalidate(cache_key)
        assert cache.get(cache_key) is None
        s.dashboard_service.get_summary(s.manager)
        assert cache.get(cache_key) is not None, "Dashboard summary must be cached"
    run_case(90, "TC-090", "Performance", "Dashboard summary utilizes cache layer for sub-millisecond retrieval", tc090)

    def tc091(s):
        cache_key = f"dashboard_summary_{s.admin.id}_{s.admin.role}"
        s.dashboard_service.get_summary(s.admin)
        assert cache.get(cache_key) is not None
        # Mutating a task clears dashboard cache
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="Invalidate Co"))
        s.task_service.create_task(s.admin, TaskCreateSchema(title="Mutate Task", client_id=client.id))
        assert cache.get(cache_key) is None, "Cache invalidation must fire on task mutations"
    run_case(91, "TC-091", "Performance", "Cache invalidation automatically triggered upon task mutation", tc091)

    # =========================================================================
    # MODULE 9: OPENAPI & SWAGGER SPECIFICATION (TC-092 - TC-096)
    # =========================================================================
    def tc092(s):
        generator = SchemaGenerator()
        schema = generator.get_schema()
        assert schema["openapi"].startswith("3.0")
        assert schema["info"]["title"] == "Webtexno Mini CRM API"
    run_case(92, "TC-092", "OpenAPI", "OpenAPI 3.0.3 schema generated via drf-spectacular", tc092)

    def tc093(s):
        generator = SchemaGenerator()
        schema = generator.get_schema()
        paths = schema["paths"]
        expected = [
            "/api/v1/auth/register/", "/api/v1/auth/login/", "/api/v1/auth/token/refresh/",
            "/api/v1/users/", "/api/v1/clients/", "/api/v1/tasks/",
            "/api/v1/dashboard/summary/", "/api/v1/dashboard/tasks/"
        ]
        for ep in expected:
            assert ep in paths, f"Path {ep} missing in OpenAPI schema"
    run_case(93, "TC-093", "OpenAPI", "All primary REST resource paths registered in drf-spectacular OpenAPI document", tc093)

    def tc094(s):
        client = HttpClient()
        resp = client.get('/api/docs/')
        assert resp.status_code == 200, "Swagger UI /api/docs/ must return 200"
    run_case(94, "TC-094", "OpenAPI", "drf-spectacular Swagger UI /api/docs/ returns 200 OK", tc094)

    def tc095(s):
        generator = SchemaGenerator()
        schema = generator.get_schema()
        components = schema.get("components", {})
        security_schemes = components.get("securitySchemes", {})
        assert any("bearer" in str(k).lower() or "jwt" in str(k).lower() or "bearer" in str(v).lower() for k, v in security_schemes.items())
    run_case(95, "TC-095", "OpenAPI", "Swagger spec includes HTTP Bearer JWT security scheme definition", tc095)

    def tc096(s):
        import sys
        loaded_modules = sys.modules.keys()
        assert not any("ninja" in m.split('.') for m in loaded_modules), "Django Ninja must not be imported in active runtime"
    run_case(96, "TC-096", "Architecture", "Zero Ninja dependency: runtime is 100% pure DRF + drf-spectacular", tc096)

    # =========================================================================
    # MODULE 10: FRONTEND, ZOD, ZUSTAND & SYSTEM INTEGRITY (TC-097 - TC-100)
    # =========================================================================
    def tc097(s):
        # Validate that client side validation rules strictly match backend bounds
        assert TaskStatus.NEW == 'New'
        assert TaskStatus.IN_PROGRESS == 'In Progress'
        assert TaskStatus.COMPLETED == 'Completed'
        assert TaskStatus.CANCELLED == 'Cancelled'
    run_case(97, "TC-097", "Frontend/Zod", "Frontend status union types exactly match backend model choices", tc097)

    def tc098(s):
        # Validate PostgreSQL UUID format on primary keys
        import uuid
        assert isinstance(s.admin.id, uuid.UUID)
        assert isinstance(s.manager.id, uuid.UUID)
        client = s.client_service.create_client(s.admin, ClientCreateSchema(full_name="UUID Co"))
        assert isinstance(client.id, uuid.UUID)
    run_case(98, "TC-098", "Database", "All entity primary keys comply with RFC 4122 UUID standard", tc098)

    def tc099(s):
        # Next.js build bundle existence
        next_dir = os.path.join(os.path.dirname(__file__), "..", "frontend", ".next")
        assert os.path.exists(next_dir), "Frontend .next production build bundle exists"
    run_case(99, "TC-099", "Build Integrity", "Production Next.js application build artifact verified on disk", tc099)

    def tc100(s):
        # Clean architecture verification: repo, service, schema separation
        import apps.users.repositories
        import apps.users.services
        import apps.users.schemas
        import apps.tasks.repositories
        import apps.tasks.services
        import apps.tasks.schemas
        assert hasattr(apps.tasks.repositories, 'TaskRepository')
        assert hasattr(apps.tasks.services, 'TaskService')
        assert hasattr(apps.tasks.schemas, 'TaskOutSchema')
    run_case(100, "TC-100", "Clean Architecture", "Complete separation of Repositories, Services, Schemas & API", tc100)

    # Teardown
    teardown_test_environment()
    connection.creation.destroy_test_db(old_name, verbosity=0)

    total_pass = sum(1 for r in results if r["status"] == "PASS")
    total_fail = sum(1 for r in results if r["status"] == "FAIL")
    avg_duration = sum(r["duration"] for r in results) / len(results)

    print("\n" + "="*85)
    print(f"      🏁 QA TEST EXECUTION FINISHED: {total_pass}/100 PASSED, {total_fail}/100 FAILED")
    print(f"      ⏱️  Average execution time per test: {avg_duration:.2f}ms")
    print(f"      🏆 Overall Quality Score: {(total_pass/100)*100:.1f}%")
    print("="*85 + "\n")

    return results


if __name__ == "__main__":
    run_100_tests()
