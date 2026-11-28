from datetime import timedelta

from django.utils import timezone
from rest_framework import status

from apps.tasks.models import Task, TaskComment, TaskStatus
from common.testing import API, BaseAPITestCase


class TaskTests(BaseAPITestCase):
    def setUp(self):
        self.crm_client = self.make_client(self.manager, full_name='Alisher')
        self.task = self.make_task(self.manager, self.crm_client, self.employee, title='API ulash')
        self.other_task = self.make_task(self.admin, self.make_client(self.admin), self.employee2, title='Boshqa')

    def payload(self, **extra):
        data = {'title': 'Yangi topshiriq', 'client_id': str(self.crm_client.id),
                'assigned_to_id': str(self.employee.id), 'priority': 'High'}
        data.update(extra)
        return data

    def test_manager_creates_and_assigns_task(self):
        self.auth(self.manager)
        res = self.client.post(f'{API}/tasks/', self.payload())
        self.assertEqual(res.status_code, status.HTTP_201_CREATED, res.data)
        self.assertEqual(res.data['assigned_to_id'], str(self.employee.id))
        self.assertEqual(res.data['created_by_id'], str(self.manager.id))
        self.assertEqual(res.data['status'], TaskStatus.NEW)
        self.assertEqual(res.data['comments_count'], 0)

    def test_employee_cannot_create_edit_or_delete(self):
        self.auth(self.employee)
        self.assertEqual(self.client.post(f'{API}/tasks/', self.payload()).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.patch(f'{API}/tasks/{self.task.id}/', {'title': 'X'}).status_code,
                         status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.delete(f'{API}/tasks/{self.task.id}/').status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.patch(f'{API}/tasks/{self.task.id}/assign/', {'assigned_to_id': None}).status_code,
                         status.HTTP_403_FORBIDDEN)

    def test_cannot_create_task_for_deleted_client(self):
        self.crm_client.soft_delete()
        self.auth(self.manager)
        res = self.client.post(f'{API}/tasks/', self.payload())
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('client_id', res.data)

    def test_manager_cannot_use_foreign_client_or_inactive_user(self):
        self.auth(self.manager)
        foreign = self.make_client(self.manager2)
        self.assertEqual(self.client.post(f'{API}/tasks/', self.payload(client_id=str(foreign.id))).status_code,
                         status.HTTP_400_BAD_REQUEST)
        self.employee2.is_active = False
        self.employee2.save()
        res = self.client.post(f'{API}/tasks/', self.payload(assigned_to_id=str(self.employee2.id)))
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('assigned_to_id', res.data)
        res = self.client.post(f'{API}/tasks/', self.payload(client_id='not-a-uuid'))
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_visibility_by_role(self):
        self.auth(self.employee)
        self.assertEqual([t['id'] for t in self.client.get(f'{API}/tasks/').data['items']], [str(self.task.id)])
        self.assertEqual(self.client.get(f'{API}/tasks/{self.other_task.id}/').status_code, status.HTTP_404_NOT_FOUND)
        self.auth(self.manager2)
        self.assertEqual(self.client.get(f'{API}/tasks/').data['total'], 0)
        self.auth(self.admin)
        self.assertEqual(self.client.get(f'{API}/tasks/').data['total'], 2)

    def test_employee_changes_status_of_own_task_only(self):
        self.auth(self.employee)
        res = self.client.patch(f'{API}/tasks/{self.task.id}/status/', {'status': 'In Progress'})
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['status'], 'In Progress')
        self.assertEqual(self.client.patch(f'{API}/tasks/{self.task.id}/status/', {'status': 'Overdue'}).status_code,
                         status.HTTP_400_BAD_REQUEST)
        self.assertEqual(self.client.patch(f'{API}/tasks/{self.other_task.id}/status/', {'status': 'Completed'}).status_code,
                         status.HTTP_404_NOT_FOUND)

    def test_manager_assign_update_delete(self):
        self.auth(self.manager)
        res = self.client.patch(f'{API}/tasks/{self.task.id}/assign/', {'assigned_to_id': str(self.employee2.id)})
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['assigned_to_id'], str(self.employee2.id))
        res = self.client.patch(f'{API}/tasks/{self.task.id}/', {'title': 'Yangilangan', 'priority': 'Urgent'})
        self.assertEqual((res.status_code, res.data['title'], res.data['priority']), (200, 'Yangilangan', 'Urgent'))
        self.assertEqual(self.client.delete(f'{API}/tasks/{self.task.id}/').status_code, status.HTTP_200_OK)
        self.assertFalse(Task.objects.filter(pk=self.task.pk).exists())

    def test_manager_cannot_edit_task_created_by_admin_but_assigned_to_him(self):
        task = self.make_task(self.admin, self.crm_client, self.manager)
        self.auth(self.manager)
        self.assertEqual(self.client.patch(f'{API}/tasks/{task.id}/', {'title': 'X'}).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.patch(f'{API}/tasks/{task.id}/status/', {'status': 'Completed'}).status_code,
                         status.HTTP_200_OK)

    def test_filters_search_and_overdue(self):
        now = timezone.now()
        self.task.due_date = now - timedelta(days=1)
        self.task.save()
        done = self.make_task(self.manager, self.crm_client, self.employee, title='Hisobot',
                              status=TaskStatus.COMPLETED, due_date=now - timedelta(days=1), priority='Low')
        self.auth(self.manager)
        get = lambda **q: {t['id'] for t in self.client.get(f'{API}/tasks/', q).data['items']}
        self.assertEqual(get(overdue='true'), {str(self.task.id)})
        self.assertEqual(get(overdue='false'), {str(done.id)})
        self.assertEqual(get(status='Completed'), {str(done.id)})
        self.assertEqual(get(priority='Low'), {str(done.id)})
        self.assertEqual(get(assigned_to=str(self.employee.id)), {str(self.task.id), str(done.id)})
        self.assertEqual(get(client=str(self.crm_client.id)), {str(self.task.id), str(done.id)})
        self.assertEqual(get(due_date=timezone.localdate(now - timedelta(days=1)).isoformat()),
                         {str(self.task.id), str(done.id)})
        self.assertEqual(get(search='hisob'), {str(done.id)})
        items = self.client.get(f'{API}/tasks/', {'ordering': '-priority_rank'}).data['items']
        self.assertEqual(items[-1]['priority'], 'Low')
        detail = self.client.get(f'{API}/tasks/{self.task.id}/').data
        self.assertTrue(detail['is_overdue'])
        self.assertEqual(detail['status'], TaskStatus.NEW)  # Overdue — alohida status emas


class CommentTests(BaseAPITestCase):
    def setUp(self):
        self.task = self.make_task(self.manager, self.make_client(self.manager), self.employee)

    def test_comment_flow_and_author_only(self):
        self.auth(self.employee)
        res = self.client.post(f'{API}/tasks/{self.task.id}/comments/', {'comment': 'Boshladim'})
        self.assertEqual(res.status_code, status.HTTP_201_CREATED, res.data)
        cid = res.data['id']
        self.assertEqual(res.data['user_id'], str(self.employee.id))
        self.assertEqual(self.client.post(f'{API}/tasks/{self.task.id}/comments/', {'comment': '  '}).status_code,
                         status.HTTP_400_BAD_REQUEST)

        self.auth(self.manager)
        self.assertEqual(len(self.client.get(f'{API}/tasks/{self.task.id}/comments/').data), 1)
        self.assertEqual(self.client.patch(f'{API}/comments/{cid}/', {'comment': 'X'}).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.delete(f'{API}/comments/{cid}/').status_code, status.HTTP_403_FORBIDDEN)
        self.auth(self.admin)
        self.assertEqual(self.client.delete(f'{API}/comments/{cid}/').status_code, status.HTTP_403_FORBIDDEN)

        self.auth(self.employee)
        res = self.client.patch(f'{API}/comments/{cid}/', {'comment': 'Tahrirlandi'})
        self.assertEqual((res.status_code, res.data['comment']), (200, 'Tahrirlandi'))
        self.assertEqual(self.client.delete(f'{API}/comments/{cid}/').status_code, status.HTTP_200_OK)
        self.assertFalse(TaskComment.objects.filter(pk=cid).exists())

    def test_outsider_cannot_comment(self):
        self.auth(self.employee2)
        self.assertEqual(self.client.post(f'{API}/tasks/{self.task.id}/comments/', {'comment': 'Hi'}).status_code,
                         status.HTTP_404_NOT_FOUND)
