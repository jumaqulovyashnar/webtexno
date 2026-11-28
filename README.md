# webtexno

Webtexno korxona xodimlari, mijozlari va loyihaviy topshiriqlarini boshqarish uchun ishlab chiqilgan zamonaviy Mini CRM platformasi.

---

## 📌 1. Loyiha haqida va Texnologiyalar

Ushbu loyiha korxona xodimlari, mijozlari va topshiriqlarini yagona veb-platformada qulay va xavfsiz boshqarish uchun ishlab chiqilgan zamonaviy CRM tizimidir.

- **Backend:** Python 3.13, Django 5.x / 6.x, Django REST Framework (DRF), Simple JWT (`djangorestframework-simplejwt`), drf-spectacular (OpenAPI 3.0), PostgreSQL, Redis (caching), Argon2 & PBKDF2 (kuchli parol xeshlash), django-filter.
- **Arxitektura:** Clean Architecture & SOLID tamoyillari (Domain Models -> Serializers -> Services & Repositories -> ViewSets / APIViews).
- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Lucide Icons.
- **Frontend Arxitekturasi:** Object-Oriented Class-based API Services (`BaseApiClient`, `AuthApiService`, `ClientApiService`, `TaskApiService`, `UserApiService`, `DashboardApiService`).
- **Infratuzilma:** Docker, Docker Compose, Git.

---

## 👥 2. Rollar va Ruxsatlar Matritsasi

| Imkoniyat | Admin | Manager | Employee |
|---|:---:|:---:|:---:|
| Foydalanuvchilarni boshqarish (CRUD, faolsizlantirish) | ✅ | ❌ | ❌ |
| Barcha mijozlar va statistikalarni ko‘rish | ✅ | ✅ | Faqat ko‘rish |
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
- **Swagger UI:** [http://localhost:8000/api/docs/](http://localhost:8000/api/docs/)
- **Redoc UI:** [http://localhost:8000/api/redoc/](http://localhost:8000/api/redoc/)
- **OpenAPI 3.0 Schema:** [http://localhost:8000/api/schema/](http://localhost:8000/api/schema/)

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
python seed_drf_demo.py    # Sinov ma'lumotlarini yuklash
python manage.py runserver 8000
```

#### 2. Frontend:
```bash
cd frontend
npm install
npm run dev
```
