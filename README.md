# WEBTEXNO MINI CRM

**Tashkilot:** Webtexno X/K  
**Loyiha:** Webtexno Mini CRM (amaliy sinov loyihasi)  
**Mas’ul:** Shoxrux ([@shoxruxudoynazarov](https://t.me/shoxruxudoynazarov))  

---

## 📌 1. Loyiha haqida va Texnologiyalar

Ushbu loyiha korxona xodimlari, mijozlari va topshiriqlarini yagona veb-platformada qulay va xavfsiz boshqarish uchun ishlab chiqilgan zamonaviy CRM tizimidir.

- **Backend:** Python 3.13 / 3.14, Django 5.x, Django Ninja (OpenAPI/Swagger, DRF-siz toza arxitektura), PostgreSQL, Redis (caching), Argon2 & PBKDF2 (kuchli parol xeshlash), Simple PyJWT.
- **Arxitektura:** Clean Architecture & SOLID tamoyillari (Domain Models -> Repositories -> Services -> Routers/Controllers).
- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Lucide Icons.
- **Frontend Arxitekturasi:** Object-Oriented Class-based API Services (`BaseApiClient`, `AuthApiService`, `ClientApiService`, `TaskApiService`, `UserApiService`, `DashboardApiService`).
- **Infratuzilma:** Docker, Docker Compose, GitLab CI/CD, Git.

---

## 👥 2. Rollar va Ruxsatlar Matritsasi

| Imkoniyat | Admin | Manager | Employee |
|---|:---:|:---:|:---:|
| Foydalanuvchilarni boshqarish (CRUD, faolsizlantirish) | ✅ | ❌ | ❌ |
| Barcha mijozlar va statistikalarni ko‘rish | ✅ | ✅ (O‘ziniki) | Faqat ko‘rish |
| Mijoz yaratish va tahrirlash | ✅ | ✅ | ❌ |
| Topshiriq yaratish va xodimga biriktirish | ✅ | ✅ | ❌ |
| Topshiriq holatini o‘zgartirish (Kanban / Jadval) | ✅ | ✅ | ✅ (O‘ziniki) |
| Topshiriqlarga izoh qoldirish | ✅ | ✅ | ✅ |
| O‘z izohini tahrirlash / o‘chirish | ✅ | ✅ | ✅ |
| O‘chirilgan mijozga topshiriq biriktirish taqiqi | ✅ | ✅ | ✅ |

---

## 🚀 3. Ishga tushirish (Tezkor va Qulay)

### Variant A: Docker Compose orqali (Tavsiya etiladi)

Barcha xizmatlar (PostgreSQL, Redis, Django Backend va Next.js Frontend) avtomatik ishga tushadi:

```bash
# 1. Sozlamalar faylini nusxalash
cp .env.example .env

# 2. Docker compose orqali yig'ish va ishga tushirish
docker compose up --build
```

- **Frontend:** [http://localhost:3000](http://localhost:3000)
- **Backend API:** [http://localhost:8000/api/v1/](http://localhost:8000/api/v1/)
- **Swagger / OpenAPI:** [http://localhost:8000/api/docs/](http://localhost:8000/api/docs/) yoki [http://localhost:8000/api/v1/docs](http://localhost:8000/api/v1/docs)

---

### Variant B: Mahalliy muhitda (Local Development)

#### 1. Backend:
```bash
cd backend
python -m venv venv

# Windows:
.\venv\Scripts\activate
# Linux/macOS:
# source venv/bin/activate

pip install -r requirements.txt
python manage.py migrate
python manage.py seed_data    # Sinov ma'lumotlarini yuklash
python manage.py runserver 8000
```

#### 2. Frontend:
```bash
cd frontend
npm install
npm run dev
```

---

## 🔑 4. Sinov uchun Tayyor Hisoblar (Demo Accounts)

Tizimga kirish sahifasida bir bosishda sinov hisoblarini to'ldirish tugmalari mavjud:

| Rol | Email | Parol | Tavsif |
|---|---|---|---|
| **Admin** | `admin@webtexno.uz` | `admin123` | Barcha vakolatlarga ega bosh administrator |
| **Manager** | `manager@webtexno.uz` | `manager123` | Mijozlar va topshiriqlarni nazorat qiluvchi menejer |
| **Employee** | `employee@webtexno.uz` | `employee123` | Faqat o‘ziga biriktirilgan vazifalarni bajaruvchi xodim |

*Eslatma: Yangi ro‘yxatdan o‘tgan barcha foydalanuvchilar xavfsizlik qoidasiga ko‘ra avtomatik tarzda **Employee** roliga ega bo‘ladi.*

---

## 📋 5. Asosiy API Endpointlar (`/api/v1/`)

### Autentifikatsiya:
- `POST /api/v1/auth/register/` — Yangi xodim ro‘yxatdan o‘tishi (avtomatik employee).
- `POST /api/v1/auth/login/` — Tizimga kirish (JWT tokenlar).
- `POST /api/v1/auth/token/refresh/` — Access tokenni yangilash.
- `GET /api/v1/auth/me/` — Joriy foydalanuvchi ma‘lumotlari.
- `POST /api/v1/auth/logout/` — Chiqish.

### Foydalanuvchilar (Faqat Admin):
- `GET /api/v1/users/` — Barcha xodimlar va foydalanuvchilar ro‘yxati.
- `POST /api/v1/users/` — Yangi foydalanuvchi qo‘shish (rol tanlash bilan).
- `PATCH /api/v1/users/{id}/` — Foydalanuvchini tahrirlash.
- `PATCH /api/v1/users/{id}/status/` — Faollashtirish / Faolsizlantirish.

### Mijozlar:
- `GET /api/v1/clients/` — Qidiruv, saralash va sahifalash (pagination).
- `POST /api/v1/clients/` — Yangi mijoz yaratish (Admin va Manager).
- `GET /api/v1/clients/{id}/` — Mijoz tafsilotlari.
- `PATCH /api/v1/clients/{id}/` — Tahrirlash.
- `DELETE /api/v1/clients/{id}/` — Soft-delete (o‘chirilgan deb belgilash).

### Topshiriqlar:
- `GET /api/v1/tasks/` — Filtrlar (`status`, `priority`, `assigned_to`, `client`) va qidiruv.
- `POST /api/v1/tasks/` — Topshiriq yaratish (Admin va Manager).
- `PATCH /api/v1/tasks/{id}/status/` — Holatini o‘zgartirish (`New`, `In Progress`, `Completed`, `Cancelled`).
- `PATCH /api/v1/tasks/{id}/assign/` — Topshiriqni xodimga qayta biriktirish.
- `DELETE /api/v1/tasks/{id}/` — O‘chirish.

### Izohlar (Comments):
- `GET /api/v1/tasks/{id}/comments/` — Topshiriq izohlarini olish.
- `POST /api/v1/tasks/{id}/comments/` — Izoh qoldirish.
- `PATCH /api/v1/comments/{id}/` — Izohni tahrirlash (faqat muallif).
- `DELETE /api/v1/comments/{id}/` — Izohni o‘chirish (faqat muallif).

### Boshqaruv paneli (Dashboard):
- `GET /api/v1/dashboard/summary/` — Rolga moslashtirilgan umumiy ko‘rsatkichlar va diagramma ma‘lumotlari (Redis keshlangan).
- `GET /api/v1/dashboard/tasks/` — So‘nggi va muddati o‘tgan (Overdue) topshiriqlar ro‘yxati.

---

## 🛡️ 6. Biznes va Xavfsizlik Qoidalari

1. **Parol xavfsizligi:** Parollar zamonaviy **Argon2** algoritmi orqali shifrlanadi.
2. **Faolsizlantirilgan foydalanuvchilar:** `is_active=False` bo‘lgan foydalanuvchilar tizimga mutlaqo kira olmaydi (403 xatolik).
3. **Mijoz yaxlitligi:** O‘chirilgan (`is_deleted=True`) mijozlarga hech qanday yangi topshiriq biriktirib bo‘lmaydi.
4. **Overdue hisoblash:** Alohida qat'iy status emas, balki `due_date < hozirgi_vaqt` va holati `Completed` yoki `Cancelled` bo‘lmagan topshiriqlar real vaqt rejimida hisoblanadi.
5. **Kesh optimallashtirish:** Dashboard statistikasi Redis/LocMem orqali keshlangan, yangi topshiriq yoki mijoz qo‘shilganda avtomatik ravishda yangilanadi (invalidation).

---

## 🌿 7. Git & GitLab Branching Strategy

- **`main`** — Production uchun barqaror branch.
- **`develop`** — Sinov va ishlab chiqish branchi.
- **`feature/*`** — Yangi xususiyatlar (masalan: `feature/kanban-board`, `feature/jwt-auth`).
- Har bir yangi vazifa alohida `feature/*` branchida ochiladi va `Merge Request (MR)` orqali kod tekshiruvidan so‘ng birlashtiriladi.

---

## 🧪 8. Testlarni ishga tushirish

```bash
cd backend
python manage.py test
```

8 ta asosiy sinov testlari (Autentifikatsiya, Rollar, Faolsizlantirish, Mijozlar CRUD va Soft Delete, O‘chirilgan mijoz tekshiruvi, Overdue hisoblash, Izoh muallifi huquqlari) muvaffaqiyatli bajariladi.
