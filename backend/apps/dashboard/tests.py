from datetime import timedelta

from django.utils import timezone
from rest_framework import status

from apps.tasks.models import TaskStatus
from common.testing import API, BaseAPITestCase


class DashboardTests(BaseAPITestCase):
    def setUp(self):
        client = self.make_client(self.manager)
        past = timezone.now() - timedelta(days=1)
        self.make_task(self.manager, client, self.employee, due_date=past)  # overdue
        self.make_task(self.manager, client, self.employee, status=TaskStatus.COMPLETED, due_date=past)
        self.make_task(self.admin, self.make_client(self.admin), self.employee2)

    def summary(self, user):
        self.auth(user)
        res = self.client.get(f'{API}/dashboard/summary/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        return res.data

    def test_requires_auth(self):
        self.assertEqual(self.client.get(f'{API}/dashboard/summary/').status_code, status.HTTP_401_UNAUTHORIZED)

    def test_role_scoped_summary(self):
        admin = self.summary(self.admin)
        self.assertEqual((admin['total_tasks'], admin['total_clients']), (3, 2))
        self.assertIsNotNone(admin['active_users_count'])

        manager = self.summary(self.manager)
        self.assertEqual((manager['total_tasks'], manager['total_clients'], manager['overdue_tasks_count']), (2, 1, 1))
        self.assertEqual(manager['completion_rate'], 50)
        self.assertIsNone(manager['active_users_count'])
        self.assertEqual(len(manager['tasks_last_7_days']), 7)

        employee2 = self.summary(self.employee2)
        self.assertEqual((employee2['total_tasks'], employee2['overdue_tasks_count']), (1, 0))

    def test_dashboard_tasks(self):
        self.auth(self.employee)
        res = self.client.get(f'{API}/dashboard/tasks/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data['recent_tasks']), 2)
        self.assertEqual(len(res.data['overdue_tasks']), 1)
        self.assertTrue(res.data['overdue_tasks'][0]['is_overdue'])
