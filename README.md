# Webtexno Mini CRM

Korxona xodimlari, mijozlari va topshiriqlarini yagona veb-platformada boshqarish tizimi (Webtexno X/K amaliy sinov loyihasi).

## Texnologiyalar

| Qatlam | Texnologiya |
|---|---|
| Backend | Python 3.12, Django 5, Django REST Framework, Simple JWT, django-filter, drf-spectacular (Swagger/Redoc) |
| Ma'lumotlar bazasi | PostgreSQL 16 |
| Frontend | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, React Hook Form + Zod, Zustand |
| Infratuzilma | Git, GitLab CI, Docker, Docker Compose |

## Ishga tushirish (Docker)

```bash
cp .env.example .env
docker compose up --build
```

| Xizmat | Manzil |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000/api/v1/ |
| Swagger | http://localhost:8000/api/docs/ |
| Redoc | http://localhost:8000/api/redoc/ |

Birinchi ishga tushishda migratsiyalar qo'llanadi va demo ma'lumotlar yuklanadi (`SEED_DATA=True`):

| Rol | Email | Parol |
|---|---|---|
| Admin | admin@webtexno.uz | admin123 |
| Manager | manager@webtexno.uz | manager123 |
| Employee | employee@webtexno.uz | employee123 |

> Production uchun `.env` dagi `SECRET_KEY`, `JWT_SECRET_KEY`, `DB_PASSWORD` ni almashtiring va `SEED_DATA=False` qiling. `.env` Git'ga yuklanmaydi (`.gitignore`).

## Docker'siz lokal ishlab chiqish

```bash
# Backend
cd backend
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
# .env da USE_SQLITE=True qilsangiz PostgreSQL shart emas
python manage.py migrate && python manage.py seed_data
python manage.py runserver 8000

# Frontend
cd frontend
npm install
npm run dev     # http://localhost:3000
```

## Rollar va ruxsatlar

Barcha ruxsatlar backendda tekshiriladi (`backend/common/permissions.py`, `backend/common/selectors.py`). Frontend faqat tugmalarni yashiradi.

| Amal | Admin | Manager | Employee |
|---|---|---|---|
| Foydalanuvchilarni boshqarish, rol berish, faolsizlantirish | ✅ | — | — |
| Mijozlar | hammasi | faqat o'zi yaratganlar (CRUD) | o'z topshiriqlari mijozlari (faqat ko'rish) |
| Topshiriq yaratish va biriktirish | ✅ | ✅ (o'z mijozlariga, xodimlarga) | — |
| Topshiriqni tahrirlash / o'chirish | ✅ | o'zi yaratganlarini | — |
| Topshiriqlarni ko'rish | hammasi | o'zi yaratgan va o'ziga biriktirilgan | faqat o'ziga biriktirilgan |
| Status o'zgartirish | ✅ | o'z topshiriqlari | o'ziga biriktirilganlar |
| Izoh yozish | ✅ | ✅ | ✅ (o'z topshiriqlariga) |
| Izohni tahrirlash / o'chirish | faqat muallif | faqat muallif | faqat muallif |
| Dashboard statistikasi | umumiy | o'ziniki | o'ziniki |

Biznes qoidalari:
- Ro'yxatdan o'tgan har bir foydalanuvchi avtomatik `employee` roliga ega bo'ladi (rol maydoni qabul qilinmaydi).
- Faolsizlantirilgan foydalanuvchi kira olmaydi, eski tokeni ham, refresh tokeni ham ishlamaydi.
- `DELETE /users/{id}/` foydalanuvchini o'chirmaydi, faolsizlantiradi (topshiriq va izohlar saqlanadi).
- Mijoz o'chirilganda soft delete qilinadi (`is_deleted=True`); o'chirilgan mijozga topshiriq biriktirib bo'lmaydi.
- **Overdue** alohida status emas: `due_date` o'tgan va holati `Completed`/`Cancelled` bo'lmagan topshiriq (`is_overdue`, `?overdue=true`).
- Parollar Argon2 bilan hashlanadi. JWT refresh rotation + blacklist (logout tokenni bekor qiladi).

## API (`/api/v1/`)

| Guruh | Endpointlar |
|---|---|
| Auth | `POST auth/register/`, `POST auth/login/`, `POST auth/token/refresh/`, `POST auth/logout/`, `GET auth/me/` |
| Users (Admin) | `GET/POST users/`, `GET/PATCH/PUT/DELETE users/{id}/`, `PATCH users/{id}/status/`, `GET users/assignees/` (Admin, Manager) |
| Clients | `GET/POST clients/`, `GET/PATCH/PUT/DELETE clients/{id}/` — `?search=&ordering=&page=&limit=&company_name=&has_company=&created_by=` |
| Tasks | `GET/POST tasks/`, `GET/PATCH/PUT/DELETE tasks/{id}/`, `PATCH tasks/{id}/status/`, `PATCH tasks/{id}/assign/` — `?status=&priority=&assigned_to=&client=&due_date=&due_date_from=&due_date_to=&overdue=&search=&ordering=` |
| Comments | `GET/POST tasks/{id}/comments/`, `PATCH/DELETE comments/{id}/` (faqat muallif) |
| Dashboard | `GET dashboard/summary/`, `GET dashboard/tasks/` |

Pagination javobi: `{"items": [...], "total": 42, "page": 1, "limit": 10, "pages": 5}`.

## Testlar

```bash
cd backend
python manage.py test        # auth, rol, CRUD, ruxsat, filtr, dashboard testlari
```

GitLab CI (`.gitlab-ci.yml`): backend testlari PostgreSQL bilan, frontend `tsc` + `next build`, `docker compose build`.

## Frontend sahifalari

- **Login / Register** — Zod validatsiya, server xatolari maydon ostida, parolni ko'rsatish/yashirish, register'da rol tanlash yo'q.
- **Dashboard** — ko'rsatkichlar, holat (donut), ustuvorlik (bar) va 7 kunlik diagramma, oxirgi va muddati o'tgan topshiriqlar.
- **Mijozlar** — jadval (mobilda kartalar), qidiruv, filtr, saralash, pagination, modal orqali yaratish/tahrirlash, tafsilot, o'chirish.
- **Topshiriqlar** — Kanban (New / In Progress / Completed / Cancelled, drag & drop) va jadval, filtr, qidiruv, holat va xodim o'zgartirish, izohlar.
- **Foydalanuvchilar** (Admin) — yaratish, tahrirlash, rol berish, faolsizlantirish/faollashtirish.
- **Responsive**: 375px, 768px, 1024px, 1440px (mobil — kartalar va gorizontal Kanban, planshet — 2 ustun, desktop — 4 ustun va doimiy sidebar).

## Loyiha tuzilmasi

```
backend/
  core/            settings, urls
  common/          permissions (RBAC), selectors (rolga mos querysetlar), pagination, testing
  apps/users/      auth, foydalanuvchilar, seed_data buyrug'i
  apps/clients/    mijozlar (soft delete, filtrlar)
  apps/tasks/      topshiriqlar, izohlar, filtrlar
  apps/dashboard/  statistika
frontend/src/
  app/             sahifalar (login, register, dashboard, clients, tasks, users)
  components/      ui, layout, tasks, clients, users, dashboard
  lib/             api klient, validatsiya, ruxsatlar, utils
  store/           auth va toast (zustand)
```

## Git oqimi

`main` (barqaror) ← `develop` (integratsiya) ← `feature/*` (har bir vazifa). O'zgarishlar faqat Merge Request orqali birlashtiriladi.
