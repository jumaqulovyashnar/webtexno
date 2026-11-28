from rest_framework import status

from apps.clients.models import Client
from common.testing import API, BaseAPITestCase


class ClientTests(BaseAPITestCase):
    def setUp(self):
        self.own = self.make_client(self.manager, full_name='Navoiy IT', company_name='IT Park', phone='+998901234567')
        self.foreign = self.make_client(self.manager2, full_name='Boshqa mijoz', email='other@corp.uz')

    def test_manager_creates_client_as_owner(self):
        self.auth(self.manager)
        res = self.client.post(f'{API}/clients/', {'full_name': 'Yangi mijoz', 'email': 'NEW@Corp.uz'})
        self.assertEqual(res.status_code, status.HTTP_201_CREATED, res.data)
        self.assertEqual(res.data['created_by_id'], str(self.manager.id))
        self.assertEqual(res.data['email'], 'new@corp.uz')

    def test_employee_cannot_create_client(self):
        self.auth(self.employee)
        res = self.client.post(f'{API}/clients/', {'full_name': 'Xodim mijozi'})
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    def test_manager_sees_and_edits_only_own_clients(self):
        self.auth(self.manager)
        res = self.client.get(f'{API}/clients/')
        self.assertEqual([c['id'] for c in res.data['items']], [str(self.own.id)])
        self.assertEqual(self.client.patch(f'{API}/clients/{self.foreign.id}/', {'full_name': 'X'}).status_code,
                         status.HTTP_404_NOT_FOUND)
        res = self.client.patch(f'{API}/clients/{self.own.id}/', {'company_name': 'IT Park Navoiy'})
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['company_name'], 'IT Park Navoiy')

    def test_admin_sees_all(self):
        self.auth(self.admin)
        self.assertEqual(self.client.get(f'{API}/clients/').data['total'], 2)

    def test_search_ordering_filter_pagination(self):
        for i in range(12):
            self.make_client(self.admin, full_name=f'Mijoz {i:02d}')
        self.auth(self.admin)
        self.assertEqual(self.client.get(f'{API}/clients/', {'search': '901234'}).data['total'], 1)
        self.assertEqual(self.client.get(f'{API}/clients/', {'search': 'other@corp'}).data['total'], 1)
        self.assertEqual(self.client.get(f'{API}/clients/', {'search': 'IT Park'}).data['total'], 1)
        self.assertEqual(self.client.get(f'{API}/clients/', {'has_company': 'true'}).data['total'], 1)
        self.assertEqual(self.client.get(f'{API}/clients/', {'created_by': str(self.manager2.id)}).data['total'], 1)
        page2 = self.client.get(f'{API}/clients/', {'page': 2, 'limit': 5, 'ordering': 'full_name'}).data
        self.assertEqual((page2['total'], page2['pages'], page2['page'], len(page2['items'])), (14, 3, 2, 5))
        first = self.client.get(f'{API}/clients/', {'ordering': 'full_name', 'limit': 1}).data['items'][0]
        self.assertEqual(first['full_name'], 'Boshqa mijoz')

    def test_soft_delete(self):
        self.auth(self.manager)
        res = self.client.delete(f'{API}/clients/{self.own.id}/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertTrue(Client.all_objects.get(pk=self.own.pk).is_deleted)
        self.assertEqual(self.client.get(f'{API}/clients/{self.own.id}/').status_code, status.HTTP_404_NOT_FOUND)

    def test_employee_sees_only_clients_of_assigned_tasks(self):
        self.make_task(self.manager, self.own, self.employee)
        self.auth(self.employee)
        res = self.client.get(f'{API}/clients/')
        self.assertEqual([c['id'] for c in res.data['items']], [str(self.own.id)])
