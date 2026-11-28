# QA hisoboti — Webtexno Mini CRM

Sana: 2026-11-28 · Branch: `feature/tz-compliance`

## 1. Backend unit/API testlari (`python manage.py test`)

34 ta test, hammasi **OK**: auth (register → employee, login 401/403, refresh rotation, logout blacklist, faolsiz user),
users (faqat Admin, CRUD, soft-deactivate, o'zini faolsizlantira olmaslik, assignees), clients (Manager faqat o'z mijozlari,
Employee yarata olmaydi, qidiruv/filtr/saralash/pagination, soft delete), tasks (RBAC ko'rinish, status/assign/update/delete
ruxsatlari, o'chirilgan mijoz, nofaol xodim, barcha filtrlar, overdue), comments (faqat muallif), dashboard (rolga mos).

## 2. 30 bosqichli end-to-end QA (`scripts/qa_e2e.py`)

Haqiqiy HTTP server + seed ma'lumotlar bilan, frontend chaqiradigan barcha endpointlar:

```
1. [PASS] Health, Swagger (/api/docs/), Redoc va OpenAPI sxemasi ochiladi — 4/4 = 200
 2. [PASS] CORS: frontend (localhost:3000) uchun ruxsat, begona origin uchun yo‘q — preflight 200, evil.com bloklandi
 3. [PASS] Login: admin, manager, employee (seed) — 200 va JWT — 3 rol kirdi
 4. [PASS] Login xatolari: noto‘g‘ri parol 401, bo‘sh maydon 400 (aniq xabar bilan) — 401: "Email yoki parol noto‘g‘ri."
 5. [PASS] Register: rol yuborilsa ham avtomatik employee, parol hashlangan — role=employee; dublikat email va qisqa parol 400
 6. [PASS] GET /auth/me/ — token bilan 200, tokensiz 401 — me ok
 7. [PASS] Token refresh: rotation (yangi refresh), eski refresh bekor — rotation + blacklist
 8. [PASS] Users: Admin ro‘yxat (200), Manager/Employee 403 — admin: 4 ta foydalanuvchi; manager/employee: 403
 9. [PASS] Users CRUD: yaratish (rol berish) 201, olish 200, tahrirlash 200, filtr/qidiruv — POST/GET/PATCH + ?role&search
10. [PASS] Assignees: Manager faqat xodimlar + o‘zini ko‘radi, Employee 403 — manager uchun 4 ta (xodimlar + o‘zi); employee: 403
11. [PASS] Clients: Manager mijoz yaratadi (201), Employee yarata olmaydi (403) — created_by avtomatik
12. [PASS] Clients validatsiya: bo‘sh ism va noto‘g‘ri email — 400 — maydon xatolari qaytdi
13. [PASS] Clients ro‘yxati: pagination formati, qidiruv (ism/telefon/email/kompaniya), saralash — total=4, pages=2
14. [PASS] Clients filtr: has_company, created_by, company_name — manager mijozlari: 3
15. [PASS] Clients RBAC: Manager faqat o‘z mijozlarini ko‘radi, boshqasini tahrirlay olmaydi (404) — GET/PATCH o‘ziniki 200, begona 404
16. [PASS] Tasks: Manager topshiriq yaratib xodimga biriktiradi (201) — status=New, priority=High
17. [PASS] Tasks validatsiya: begona mijoz, noto‘g‘ri UUID, nofaol emas/ruxsatsiz xodim — 400 — hammasi rad etildi
18. [PASS] Tasks: o‘chirilgan (soft delete) mijozga topshiriq biriktirilmaydi — Mijoz topilmadi yoki o‘chirilgan.
19. [PASS] Tasks ko‘rinishi: Employee faqat o‘ziga biriktirilganlarni ko‘radi — izolyatsiya ishlaydi
20. [PASS] Tasks: Employee statusni o‘zgartiradi (200), noto‘g‘ri status 400, tahrir/o‘chirish 403 — New → In Progress
21. [PASS] Tasks: Manager PATCH /tasks/{id}/ (tahrirlash) va PATCH /assign/ — 200 — qayta biriktirildi
22. [PASS] Tasks filtrlari: status, priority, assigned_to, client, due_date, overdue + qidiruv — 7 ta filtr + search
23. [PASS] Overdue: alohida status emas — is_overdue hisoblanadi, Completed bo‘lsa false — New+o‘tgan muddat → overdue; Completed → yo‘q
24. [PASS] Tasks saralash (-priority_rank, due_date) va pagination — total=6, limit=2 → pages=3; page=999 → 404
25. [PASS] Izohlar: GET/POST /tasks/{id}/comments/ — Employee va Manager yozadi (201) — comments_count=2
26. [PASS] Izohni PATCH/DELETE — faqat muallif (Admin va Manager 403) — muallif: PATCH 200, DELETE 200
27. [PASS] Dashboard /summary/ — rolga mos statistika (Admin umumiy, Manager/Employee o‘ziniki) — admin: 6 topshiriq, manager: 5 topshiriq, employee: 5 topshiriq
28. [PASS] Dashboard /tasks/ — oxirgi va muddati o‘tgan topshiriqlar — recent=6, overdue=1
29. [PASS] Faolsizlantirish: DELETE /users/{id}/ (soft) → login 403, eski token 401; PATCH /status/ → qayta faol — soft-deactivate + reactivate
30. [PASS] Topshiriq va mijozni o‘chirish, logout (refresh blacklist) — DELETE 200, logout dan keyin refresh 401

NATIJA: 30/30 PASS · 99 ta HTTP so‘rov
```

Server logida 5xx xato: **0**.

## 3. Statik tekshiruvlar

| Tekshiruv | Natija |
|---|---|
| `python manage.py check` | 0 issue |
| `makemigrations --check` | o'zgarish yo'q |
| `spectacular --validate` (Swagger sxema) | 0 error, 0 warning |
| `tsc --noEmit` (frontend) | 0 xato |
| Tailwind CSS kompilyatsiyasi | muvaffaqiyatli |

## 4. Responsive (kod darajasida)

| Kenglik | Layout |
|---|---|
| 375px | Sidebar — ochiladigan drawer; jadvallar o'rniga kartalar; Kanban ustunlari gorizontal suriladi; modal pastdan chiqadi |
| 768px | Jadvallar ko'rinadi (`md`); Kanban 2 ustun; filtrlar 2 ustun |
| 1024px | Doimiy sidebar (`lg:pl-64`); filtrlar 4 ustun; qo'shimcha jadval ustunlari |
| 1440px | Kanban 4 ustun (`xl`), dashboard kartalari 4–5 ustun, kontent `max-w-[1440px]` |

## Eslatma

- Sinov muhitida Argon2 C-kutubxonasi yo'qligi uchun QA serveri PBKDF2 bilan ishladi; Docker'da `argon2-cffi` o'rnatiladi va Argon2 ishlaydi.
- `next build` Linux sinov muhitida ishga tushirilmadi (Windows SWC binari); frontend `tsc` va Tailwind orqali tekshirildi. To'liq build `docker compose up --build` va GitLab CI'da bajariladi.
