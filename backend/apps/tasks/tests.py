from django.test import TestCase
from django.utils import timezone
from datetime import timedelta
from django.contrib.auth import get_user_model
from apps.users.models import UserRole
from apps.clients.models import Client
from apps.tasks.models import Task, TaskStatus, TaskPriority
from apps.tasks.services import TaskService, CommentService
from apps.tasks.schemas import TaskCreateSchema, CommentCreateSchema
from common.exceptions import ServiceHttpError as HttpError

User = get_user_model()


class TaskAndCommentTests(TestCase):
    def setUp(self):
        self.task_service = TaskService()
        self.comment_service = CommentService()

        self.manager = User.objects.create_user(
            email="mng@webtexno.uz", password="pass", role=UserRole.MANAGER
        )
        self.employee = User.objects.create_user(
            email="emp@webtexno.uz", password="pass", role=UserRole.EMPLOYEE
        )
        self.other_user = User.objects.create_user(
            email="other@webtexno.uz", password="pass", role=UserRole.EMPLOYEE
        )
        self.client = Client.objects.create(
            full_name="Alisher", created_by=self.manager
        )

    def test_cannot_assign_task_to_deleted_client(self):
        self.client.soft_delete()
        schema = TaskCreateSchema(
            title="Yangilanish",
            client_id=self.client.id,
            assigned_to_id=self.employee.id
        )
        with self.assertRaises(HttpError) as cm:
            self.task_service.create_task(self.manager, schema)
        self.assertEqual(cm.exception.status_code, 400)
        self.assertIn("O‘chirilgan mijozga topshiriq biriktirib bo‘lmaydi", cm.exception.message)

    def test_overdue_calculation(self):
        past_date = timezone.now() - timedelta(days=2)
        task = Task.objects.create(
            title="Overdue task",
            client=self.client,
            created_by=self.manager,
            assigned_to=self.employee,
            due_date=past_date,
            status=TaskStatus.IN_PROGRESS
        )
        self.assertTrue(task.is_overdue)

        # Status completed bo'lsa overdue bo'lmasligi kerak
        task.status = TaskStatus.COMPLETED
        task.save()
        self.assertFalse(task.is_overdue)

    def test_only_author_can_delete_comment(self):
        task = Task.objects.create(
            title="Task with comments",
            client=self.client,
            created_by=self.manager,
            assigned_to=self.employee
        )
        comment = self.comment_service.create_comment(
            self.employee, task.id, CommentCreateSchema(comment="Salom")
        )
        self.assertEqual(comment.user, self.employee)

        # Boshqa user o'chira olmasligi kerak
        with self.assertRaises(HttpError) as cm:
            self.comment_service.delete_comment(self.other_user, comment.id)
        self.assertEqual(cm.exception.status_code, 403)

        # Muallif o'chira olishi kerak
        res = self.comment_service.delete_comment(self.employee, comment.id)
        self.assertTrue(res["success"])
