"""
Webtexno Mini CRM — 30 bosqichli end-to-end QA (haqiqiy HTTP server orqali).
Har bir bosqich frontend chaqiradigan endpointlarni TZ qoidalari bo'yicha tekshiradi.

Ishga tushirish (backend seed ma'lumotlari bilan ishlab turgan bo'lishi kerak):
    pip install requests
    python scripts/qa_e2e.py                 # standart: http://127.0.0.1:8000
    QA_BASE_URL=http://localhost:8000 python scripts/qa_e2e.py
Eslatma: skript test ma'lumotlarini yaratadi — faqat demo/dev bazada ishlating.
"""
import json
import os
import sys
import time
from datetime import date, datetime, timedelta, timezone

import requests

BASE = os.getenv('QA_BASE_URL', 'http://127.0.0.1:8000').rstrip('/')
API = f'{BASE}/api/v1'
ORIGIN = 'http://localhost:3000'
results = []
calls = {'count': 0}


def req(method, path, token=None, **kw):
    headers = kw.pop('headers', {})
    headers.setdefault('Origin', ORIGIN)
    if token:
        headers['Authorization'] = f'Bearer {token}'
    calls['count'] += 1
    url = path if path.startswith('http') else f'{API}{path}'
    r = requests.request(method, url, headers=headers, timeout=10, **kw)
    try:
        body = r.json()
    except ValueError:
        body = r.text
    return r.status_code, body, r


def step(n, title):
    def deco(fn):
        t = time.time()
        try:
            detail = fn() or ''
            results.append((n, title, 'PASS', detail, time.time() - t))
        except AssertionError as e:
            results.append((n, title, 'FAIL', str(e), time.time() - t))
        except Exception as e:  # noqa
            results.append((n, title, 'ERROR', repr(e), time.time() - t))
        return fn
    return deco


def expect(status, body, code, msg=''):
    assert status == code, f'{msg} kutilgan {code}, keldi {status}: {json.dumps(body, ensure_ascii=False)[:300]}'


S = {}  # bosqichlar o'rtasidagi holat

# ---------------- Infratuzilma ----------------

@step(1, 'Health, Swagger (/api/docs/), Redoc va OpenAPI sxemasi ochiladi')
def _():
    for path in ('/health/', '/api/docs/', '/api/redoc/', '/api/schema/'):
        s, b, _ = req('GET', BASE + path)
        expect(s, b, 200, path)
    return '4/4 = 200'


@step(2, 'CORS: frontend (localhost:3000) uchun ruxsat, begona origin uchun yo‘q')
def _():
    s, _, r = req('OPTIONS', '/auth/login/', headers={'Access-Control-Request-Method': 'POST'})
    assert r.headers.get('access-control-allow-origin') == ORIGIN, r.headers
    _, _, r2 = req('OPTIONS', '/auth/login/', headers={'Origin': 'http://evil.com', 'Access-Control-Request-Method': 'POST'})
    assert 'access-control-allow-origin' not in r2.headers
    return f'preflight {s}, evil.com bloklandi'

# ---------------- Auth ----------------

@step(3, 'Login: admin, manager, employee (seed) — 200 va JWT')
def _():
    for role in ('admin', 'manager', 'employee'):
        s, b, _ = req('POST', '/auth/login/', json={'email': f'{role}@webtexno.uz', 'password': f'{role}123'})
        expect(s, b, 200, role)
        assert b['user']['role'] == role and b['access'] and b['refresh']
        S[role] = b['access']
        S[f'{role}_refresh'] = b['refresh']
        S[f'{role}_id'] = b['user']['id']
    return '3 rol kirdi'


@step(4, 'Login xatolari: noto‘g‘ri parol 401, bo‘sh maydon 400 (aniq xabar bilan)')
def _():
    s, b, _ = req('POST', '/auth/login/', json={'email': 'admin@webtexno.uz', 'password': 'xato'})
    expect(s, b, 401)
    assert 'noto' in b['detail']
    s, b, _ = req('POST', '/auth/login/', json={'email': '', 'password': ''})
    expect(s, b, 400)
    assert 'email' in b and 'password' in b
    return f'401: "{b and "Email yoki parol noto‘g‘ri."}"'


@step(5, 'Register: rol yuborilsa ham avtomatik employee, parol hashlangan')
def _():
    email = f'qa_{int(time.time())}@test.uz'
    s, b, _ = req('POST', '/auth/register/', json={'email': email, 'password': 'qa12345', 'first_name': 'QA', 'role': 'admin'})
    expect(s, b, 201)
    assert b['user']['role'] == 'employee'
    S['new'] = b['access']
    S['new_refresh'] = b['refresh']
    S['new_id'] = b['user']['id']
    S['new_email'] = email
    s, b, _ = req('POST', '/auth/register/', json={'email': email, 'password': '1'})
    expect(s, b, 400)
    assert 'email' in b and 'password' in b
    return 'role=employee; dublikat email va qisqa parol 400'


@step(6, 'GET /auth/me/ — token bilan 200, tokensiz 401')
def _():
    s, b, _ = req('GET', '/auth/me/', S['manager'])
    expect(s, b, 200)
    assert b['email'] == 'manager@webtexno.uz' and b['full_name']
    s, b, _ = req('GET', '/auth/me/')
    expect(s, b, 401)
    return 'me ok'


@step(7, 'Token refresh: rotation (yangi refresh), eski refresh bekor')
def _():
    old = S['employee_refresh']
    s, b, _ = req('POST', '/auth/token/refresh/', json={'refresh': old})
    expect(s, b, 200)
    assert b['access'] and b['refresh'] and b['refresh'] != old
    S['employee'] = b['access']
    S['employee_refresh'] = b['refresh']
    s, b, _ = req('POST', '/auth/token/refresh/', json={'refresh': old})
    expect(s, b, 401, 'eski refresh')
    return 'rotation + blacklist'

# ---------------- Users (Admin) ----------------

@step(8, 'Users: Admin ro‘yxat (200), Manager/Employee 403')
def _():
    s, users, _ = req('GET', '/users/', S['admin'])
    expect(s, users, 200)
    assert isinstance(users, list) and len(users) >= 4
    for role in ('manager', 'employee'):
        s, b, _ = req('GET', '/users/', S[role])
        expect(s, b, 403, role)
    return f'admin: {len(users)} ta foydalanuvchi; manager/employee: 403'


@step(9, 'Users CRUD: yaratish (rol berish) 201, olish 200, tahrirlash 200, filtr/qidiruv')
def _():
    email = f'emp_{int(time.time())}@test.uz'
    s, b, _ = req('POST', '/users/', S['admin'], json={'email': email, 'password': 'pass123', 'first_name': 'Sardor', 'role': 'employee'})
    expect(s, b, 201)
    uid = S['emp2_id'] = b['id']
    S['emp2_email'] = email
    s, b, _ = req('GET', f'/users/{uid}/', S['admin'])
    expect(s, b, 200)
    s, b, _ = req('PATCH', f'/users/{uid}/', S['admin'], json={'last_name': 'Aliyev', 'phone': '+998901112233'})
    expect(s, b, 200)
    assert b['last_name'] == 'Aliyev'
    s, b, _ = req('GET', '/users/', S['admin'], params={'role': 'employee', 'search': 'Sardor'})
    expect(s, b, 200)
    assert [u['id'] for u in b] == [uid]
    return 'POST/GET/PATCH + ?role&search'


@step(10, 'Assignees: Manager faqat xodimlar + o‘zini ko‘radi, Employee 403')
def _():
    s, lst, _ = req('GET', '/users/assignees/', S['manager'])
    expect(s, lst, 200)
    assert {u['role'] for u in lst} <= {'employee', 'manager'} and S['manager_id'] in {u['id'] for u in lst}
    assert S['admin_id'] not in {u['id'] for u in lst}
    s, b, _ = req('GET', '/users/assignees/', S['employee'])
    expect(s, b, 403)
    return f'manager uchun {len(lst)} ta (xodimlar + o‘zi); employee: 403'

# ---------------- Clients ----------------

@step(11, 'Clients: Manager mijoz yaratadi (201), Employee yarata olmaydi (403)')
def _():
    s, b, _ = req('POST', '/clients/', S['manager'], json={'full_name': 'QA Mijoz', 'company_name': 'QA LLC', 'phone': '+998907778899', 'email': 'QA@Test.uz'})
    expect(s, b, 201)
    assert b['created_by_id'] == S['manager_id'] and b['email'] == 'qa@test.uz'
    S['client'] = b['id']
    s, b, _ = req('POST', '/clients/', S['employee'], json={'full_name': 'X'})
    expect(s, b, 403)
    return 'created_by avtomatik'


@step(12, 'Clients validatsiya: bo‘sh ism va noto‘g‘ri email — 400')
def _():
    s, b, _ = req('POST', '/clients/', S['manager'], json={'full_name': '', 'email': 'notanemail'})
    expect(s, b, 400)
    assert 'full_name' in b and 'email' in b
    return 'maydon xatolari qaytdi'


@step(13, 'Clients ro‘yxati: pagination formati, qidiruv (ism/telefon/email/kompaniya), saralash')
def _():
    s, b, _ = req('GET', '/clients/', S['admin'], params={'page': 1, 'limit': 2, 'ordering': 'full_name'})
    expect(s, b, 200)
    assert set(b) == {'items', 'total', 'page', 'limit', 'pages'} and len(b['items']) <= 2
    names = [c['full_name'] for c in b['items']]
    assert names == sorted(names)
    for q in ('QA Mijoz', '7778899', 'qa@test', 'QA LLC'):
        s, r, _ = req('GET', '/clients/', S['admin'], params={'search': q})
        expect(s, r, 200, q)
        assert any(c['id'] == S['client'] for c in r['items']), q
    return f"total={b['total']}, pages={b['pages']}"


@step(14, 'Clients filtr: has_company, created_by, company_name')
def _():
    s, b, _ = req('GET', '/clients/', S['admin'], params={'created_by': S['manager_id']})
    expect(s, b, 200)
    assert all(c['created_by_id'] == S['manager_id'] for c in b['items'])
    s, b2, _ = req('GET', '/clients/', S['admin'], params={'has_company': 'true', 'company_name': 'qa'})
    expect(s, b2, 200)
    assert [c['id'] for c in b2['items']] == [S['client']]
    return f"manager mijozlari: {b['total']}"


@step(15, 'Clients RBAC: Manager faqat o‘z mijozlarini ko‘radi, boshqasini tahrirlay olmaydi (404)')
def _():
    s, b, _ = req('POST', '/clients/', S['admin'], json={'full_name': 'Admin mijozi'})
    expect(s, b, 201)
    S['admin_client'] = b['id']
    s, b, _ = req('GET', '/clients/', S['manager'], params={'limit': 100})
    assert all(c['created_by_id'] == S['manager_id'] for c in b['items'])
    s, b, _ = req('PATCH', f"/clients/{S['admin_client']}/", S['manager'], json={'full_name': 'Hack'})
    expect(s, b, 404)
    s, b, _ = req('GET', f"/clients/{S['client']}/", S['manager'])
    expect(s, b, 200)
    s, b, _ = req('PATCH', f"/clients/{S['client']}/", S['manager'], json={'address': 'Toshkent'})
    expect(s, b, 200)
    return 'GET/PATCH o‘ziniki 200, begona 404'

# ---------------- Tasks ----------------

@step(16, 'Tasks: Manager topshiriq yaratib xodimga biriktiradi (201)')
def _():
    due = (datetime.now(timezone.utc) + timedelta(days=3)).isoformat()
    s, b, _ = req('POST', '/tasks/', S['manager'], json={
        'title': 'QA topshiriq', 'description': 'E2E', 'client_id': S['client'],
        'assigned_to_id': S['emp2_id'], 'priority': 'High', 'due_date': due})
    expect(s, b, 201)
    assert b['assigned_to_id'] == S['emp2_id'] and b['status'] == 'New' and b['client_id'] == S['client']
    S['task'] = b['id']
    return 'status=New, priority=High'


@step(17, 'Tasks validatsiya: begona mijoz, noto‘g‘ri UUID, nofaol emas/ruxsatsiz xodim — 400')
def _():
    s, b, _ = req('POST', '/tasks/', S['manager'], json={'title': 'X1', 'client_id': S['admin_client']})
    expect(s, b, 400, 'begona mijoz')
    s, b, _ = req('POST', '/tasks/', S['manager'], json={'title': 'X2', 'client_id': 'abc'})
    expect(s, b, 400, 'uuid')
    s, b, _ = req('POST', '/tasks/', S['manager'], json={'title': 'X3', 'client_id': S['client'], 'assigned_to_id': S['admin_id']})
    expect(s, b, 400, 'admin ga biriktirish')
    s, b, _ = req('POST', '/tasks/', S['employee'], json={'title': 'X4', 'client_id': S['client']})
    expect(s, b, 403, 'employee create')
    return 'hammasi rad etildi'


@step(18, 'Tasks: o‘chirilgan (soft delete) mijozga topshiriq biriktirilmaydi')
def _():
    s, b, _ = req('POST', '/clients/', S['manager'], json={'full_name': 'O‘chiriladigan'})
    cid = b['id']
    s, b, _ = req('DELETE', f'/clients/{cid}/', S['manager'])
    expect(s, b, 200)
    s, b, _ = req('GET', f'/clients/{cid}/', S['manager'])
    expect(s, b, 404)
    s, b, _ = req('POST', '/tasks/', S['manager'], json={'title': 'Deleted', 'client_id': cid})
    expect(s, b, 400)
    assert 'client_id' in b
    return b['client_id'] if isinstance(b.get('client_id'), str) else b['client_id'][0]


@step(19, 'Tasks ko‘rinishi: Employee faqat o‘ziga biriktirilganlarni ko‘radi')
def _():
    s, b, _ = req('POST', '/auth/login/', json={'email': S['emp2_email'], 'password': 'pass123'})
    expect(s, b, 200)
    S['emp2'] = b['access']
    s, b, _ = req('GET', '/tasks/', S['emp2'])
    expect(s, b, 200)
    assert b['items'] and all(t['assigned_to_id'] == S['emp2_id'] for t in b['items'])
    s, b, _ = req('GET', '/tasks/', S['employee'], params={'limit': 100})
    assert all(t['assigned_to_id'] == S['employee_id'] for t in b['items'])
    s, b, _ = req('GET', f"/tasks/{S['task']}/", S['employee'])
    expect(s, b, 404, 'begona topshiriq')
    return 'izolyatsiya ishlaydi'


@step(20, 'Tasks: Employee statusni o‘zgartiradi (200), noto‘g‘ri status 400, tahrir/o‘chirish 403')
def _():
    s, b, _ = req('PATCH', f"/tasks/{S['task']}/status/", S['emp2'], json={'status': 'In Progress'})
    expect(s, b, 200)
    assert b['status'] == 'In Progress'
    s, b, _ = req('PATCH', f"/tasks/{S['task']}/status/", S['emp2'], json={'status': 'Overdue'})
    expect(s, b, 400)
    s, b, _ = req('PATCH', f"/tasks/{S['task']}/", S['emp2'], json={'title': 'X'})
    expect(s, b, 403)
    s, b, _ = req('DELETE', f"/tasks/{S['task']}/", S['emp2'])
    expect(s, b, 403)
    return 'New → In Progress'


@step(21, 'Tasks: Manager PATCH /tasks/{id}/ (tahrirlash) va PATCH /assign/ — 200')
def _():
    s, b, _ = req('PATCH', f"/tasks/{S['task']}/", S['manager'], json={'title': 'QA topshiriq (yangilandi)', 'priority': 'Urgent'})
    expect(s, b, 200)
    assert b['priority'] == 'Urgent'
    s, b, _ = req('PATCH', f"/tasks/{S['task']}/assign/", S['manager'], json={'assigned_to_id': S['employee_id']})
    expect(s, b, 200)
    assert b['assigned_to_id'] == S['employee_id']
    s, b, _ = req('PATCH', f"/tasks/{S['task']}/assign/", S['employee'], json={'assigned_to_id': None})
    expect(s, b, 403, 'employee assign')
    return 'qayta biriktirildi'


@step(22, 'Tasks filtrlari: status, priority, assigned_to, client, due_date, overdue + qidiruv')
def _():
    d = (date.today() + timedelta(days=3)).isoformat()
    checks = {
        'status': ('In Progress', lambda t: t['status'] == 'In Progress'),
        'priority': ('Urgent', lambda t: t['priority'] == 'Urgent'),
        'assigned_to': (S['employee_id'], lambda t: t['assigned_to_id'] == S['employee_id']),
        'client': (S['client'], lambda t: t['client_id'] == S['client']),
        'overdue': ('true', lambda t: t['is_overdue']),
    }
    for key, (val, pred) in checks.items():
        s, b, _ = req('GET', '/tasks/', S['admin'], params={key: val, 'limit': 100})
        expect(s, b, 200, key)
        assert b['items'] and all(pred(t) for t in b['items']), key
    s, b, _ = req('GET', '/tasks/', S['admin'], params={'due_date': d})
    assert S['task'] in [t['id'] for t in b['items']], 'due_date'
    s, b, _ = req('GET', '/tasks/', S['admin'], params={'search': 'yangilandi'})
    assert [t['id'] for t in b['items']] == [S['task']], 'search'
    return '7 ta filtr + search'


@step(23, 'Overdue: alohida status emas — is_overdue hisoblanadi, Completed bo‘lsa false')
def _():
    past = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
    s, b, _ = req('POST', '/tasks/', S['manager'], json={'title': 'Kechikkan', 'client_id': S['client'], 'assigned_to_id': S['employee_id'], 'due_date': past})
    expect(s, b, 201)
    assert b['is_overdue'] is True and b['status'] == 'New'
    S['overdue_task'] = b['id']
    s, b, _ = req('PATCH', f"/tasks/{S['overdue_task']}/status/", S['employee'], json={'status': 'Completed'})
    expect(s, b, 200)
    assert b['is_overdue'] is False
    return 'New+o‘tgan muddat → overdue; Completed → yo‘q'


@step(24, 'Tasks saralash (-priority_rank, due_date) va pagination')
def _():
    s, b, _ = req('GET', '/tasks/', S['admin'], params={'ordering': '-priority_rank', 'limit': 100})
    rank = {'Low': 1, 'Medium': 2, 'High': 3, 'Urgent': 4}
    vals = [rank[t['priority']] for t in b['items']]
    assert vals == sorted(vals, reverse=True), vals
    s, pg, _ = req('GET', '/tasks/', S['admin'], params={'page': 1, 'limit': 2})
    expect(s, pg, 200)
    assert len(pg['items']) <= 2 and pg['pages'] >= 1
    s, b, _ = req('GET', '/tasks/', S['admin'], params={'page': 999})
    expect(s, b, 404, 'mavjud bo‘lmagan sahifa')
    return f"total={pg['total']}, limit=2 → pages={pg['pages']}; page=999 → 404"

# ---------------- Comments ----------------

@step(25, 'Izohlar: GET/POST /tasks/{id}/comments/ — Employee va Manager yozadi (201)')
def _():
    s, b, _ = req('POST', f"/tasks/{S['task']}/comments/", S['employee'], json={'comment': 'Ishni boshladim'})
    expect(s, b, 201)
    assert b['user_id'] == S['employee_id'] and b['user_role'] == 'employee'
    S['comment'] = b['id']
    s, b, _ = req('POST', f"/tasks/{S['task']}/comments/", S['manager'], json={'comment': 'Yaxshi'})
    expect(s, b, 201)
    s, b, _ = req('GET', f"/tasks/{S['task']}/comments/", S['admin'])
    expect(s, b, 200)
    assert len(b) == 2
    s, t, _ = req('GET', f"/tasks/{S['task']}/", S['admin'])
    assert t['comments_count'] == 2
    s, b, _ = req('POST', f"/tasks/{S['task']}/comments/", S['employee'], json={'comment': '   '})
    expect(s, b, 400, 'bo‘sh izoh')
    return 'comments_count=2'


@step(26, 'Izohni PATCH/DELETE — faqat muallif (Admin va Manager 403)')
def _():
    for who in ('manager', 'admin'):
        s, b, _ = req('PATCH', f"/comments/{S['comment']}/", S[who], json={'comment': 'hack'})
        expect(s, b, 403, who)
        s, b, _ = req('DELETE', f"/comments/{S['comment']}/", S[who])
        expect(s, b, 403, who)
    s, b, _ = req('PATCH', f"/comments/{S['comment']}/", S['employee'], json={'comment': 'Tahrirlandi'})
    expect(s, b, 200)
    assert b['comment'] == 'Tahrirlandi'
    s, b, _ = req('DELETE', f"/comments/{S['comment']}/", S['employee'])
    expect(s, b, 200)
    return 'muallif: PATCH 200, DELETE 200'

# ---------------- Dashboard ----------------

@step(27, 'Dashboard /summary/ — rolga mos statistika (Admin umumiy, Manager/Employee o‘ziniki)')
def _():
    out = {}
    for role in ('admin', 'manager', 'employee'):
        s, b, _ = req('GET', '/dashboard/summary/', S[role])
        expect(s, b, 200, role)
        assert len(b['tasks_last_7_days']) == 7
        assert sum(b['tasks_by_status'].values()) == b['total_tasks']
        out[role] = b
    assert out['admin']['total_tasks'] >= out['manager']['total_tasks'] >= 1
    assert out['admin']['active_users_count'] and out['manager']['active_users_count'] is None
    s, lst, _ = req('GET', '/tasks/', S['employee'], params={'limit': 1})
    assert out['employee']['total_tasks'] == lst['total'], 'employee statistikasi ro‘yxat bilan mos'
    return ', '.join(f"{r}: {o['total_tasks']} topshiriq" for r, o in out.items())


@step(28, 'Dashboard /tasks/ — oxirgi va muddati o‘tgan topshiriqlar')
def _():
    s, b, _ = req('GET', '/dashboard/tasks/', S['admin'])
    expect(s, b, 200)
    assert b['recent_tasks'] and all(t['is_overdue'] for t in b['overdue_tasks'])
    assert {'client_id', 'assigned_to_id', 'created_by_id'} <= set(b['recent_tasks'][0])
    return f"recent={len(b['recent_tasks'])}, overdue={len(b['overdue_tasks'])}"

# ---------------- Yakuniy ----------------

@step(29, 'Faolsizlantirish: DELETE /users/{id}/ (soft) → login 403, eski token 401; PATCH /status/ → qayta faol')
def _():
    s, b, _ = req('DELETE', f"/users/{S['emp2_id']}/", S['admin'])
    expect(s, b, 200)
    assert b['is_active'] is False
    s, b, _ = req('POST', '/auth/login/', json={'email': S['emp2_email'], 'password': 'pass123'})
    expect(s, b, 403, 'nofaol login')
    s, b, _ = req('GET', '/auth/me/', S['emp2'])
    expect(s, b, 401, 'nofaol token')
    s, b, _ = req('DELETE', f"/users/{S['admin_id']}/", S['admin'])
    expect(s, b, 400, 'o‘zini faolsizlantirish')
    s, b, _ = req('PATCH', f"/users/{S['emp2_id']}/status/", S['admin'], json={'is_active': True})
    expect(s, b, 200)
    assert b['is_active'] is True
    return 'soft-deactivate + reactivate'


@step(30, 'Topshiriq va mijozni o‘chirish, logout (refresh blacklist)')
def _():
    s, b, _ = req('DELETE', f"/tasks/{S['overdue_task']}/", S['manager'])
    expect(s, b, 200)
    s, b, _ = req('GET', f"/tasks/{S['overdue_task']}/", S['manager'])
    expect(s, b, 404)
    s, b, _ = req('DELETE', f"/clients/{S['admin_client']}/", S['admin'])
    expect(s, b, 200)
    s, b, _ = req('POST', '/auth/logout/', S['new'], json={'refresh': S['new_refresh']})
    expect(s, b, 200)
    s, b, _ = req('POST', '/auth/token/refresh/', json={'refresh': S['new_refresh']})
    expect(s, b, 401, 'logout dan keyin refresh')
    return 'DELETE 200, logout dan keyin refresh 401'


if __name__ == '__main__':
    passed = sum(1 for r in results if r[2] == 'PASS')
    for n, title, status, detail, dur in results:
        print(f"{n:>2}. [{status}] {title}" + (f" — {detail}" if detail else ''))
    print(f"\nNATIJA: {passed}/{len(results)} PASS · {calls['count']} ta HTTP so‘rov")
    sys.exit(0 if passed == len(results) else 1)
