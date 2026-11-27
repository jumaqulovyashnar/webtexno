from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
from apps.users.models import User, UserRole
from apps.clients.models import Client
from apps.tasks.models import Task, TaskComment, TaskStatus, TaskPriority


class Command(BaseCommand):
    help = "Dastlabki sinov ma'lumotlarini (Admin, Manager, Employee, Mijozlar va Topshiriqlar) yaratadi."

    def handle(self, *args, **options):
        self.stdout.write(self.style.NOTICE("Dastlabki ma'lumotlar yaratilmoqda..."))

        # 1. Foydalanuvchilar
        admin_user, created = User.objects.get_or_create(
            email="admin@webtexno.uz",
            defaults={
                "first_name": "Shoxrux",
                "last_name": "Admin",
                "role": UserRole.ADMIN,
                "is_staff": True,
                "is_superuser": True,
                "phone": "+998901234567"
            }
        )
        if created:
            admin_user.set_password("admin123")
            admin_user.save()
            self.stdout.write(self.style.SUCCESS("Admin yaratildi: admin@webtexno.uz / admin123"))

        manager_user, created = User.objects.get_or_create(
            email="manager@webtexno.uz",
            defaults={
                "first_name": "Aziz",
                "last_name": "Menejer",
                "role": UserRole.MANAGER,
                "phone": "+998909876543"
            }
        )
        if created:
            manager_user.set_password("manager123")
            manager_user.save()
            self.stdout.write(self.style.SUCCESS("Manager yaratildi: manager@webtexno.uz / manager123"))

        employee_user, created = User.objects.get_or_create(
            email="employee@webtexno.uz",
            defaults={
                "first_name": "Jasur",
                "last_name": "Dasturchi",
                "role": UserRole.EMPLOYEE,
                "phone": "+998931112233"
            }
        )
        if created:
            employee_user.set_password("employee123")
            employee_user.save()
            self.stdout.write(self.style.SUCCESS("Employee yaratildi: employee@webtexno.uz / employee123"))

        # 2. Mijozlar
        client1, _ = Client.objects.get_or_create(
            full_name="Alisher Navoiy",
            company_name="Navoiy IT Hub",
            defaults={
                "email": "info@navoiyhub.uz",
                "phone": "+998712001122",
                "address": "Toshkent sh., Navoiy ko'chasi 15",
                "description": "IT ta'lim va kovorking markazi",
                "created_by": manager_user
            }
        )

        client2, _ = Client.objects.get_or_create(
            full_name="Bobur Mirzo",
            company_name="Andijon Silk",
            defaults={
                "email": "contact@andijonsilk.uz",
                "phone": "+998742223344",
                "address": "Andijon sh., Bobur shoh ko'chasi 45",
                "description": "Tekstil va eksport korxonasi",
                "created_by": admin_user
            }
        )

        client3, _ = Client.objects.get_or_create(
            full_name="Dilshod Karimov",
            company_name="TechPro Solutions",
            defaults={
                "email": "dilshod@techpro.uz",
                "phone": "+998905556677",
                "address": "Samarqand sh., Registon ko'chasi 12",
                "description": "Avtomatlashtirish tizimlari",
                "created_by": manager_user
            }
        )

        # 3. Topshiriqlar
        now = timezone.now()

        # Topshiriq 1: New
        t1, _ = Task.objects.get_or_create(
            title="CRM tizimi dizaynini kelishish",
            defaults={
                "description": "Figma maketlari asosida buyurtmachi bilan oraliq uchrashuv o'tkazish.",
                "client": client1,
                "assigned_to": employee_user,
                "created_by": manager_user,
                "status": TaskStatus.NEW,
                "priority": TaskPriority.HIGH,
                "due_date": now + timedelta(days=2)
            }
        )

        # Topshiriq 2: In Progress
        t2, _ = Task.objects.get_or_create(
            title="REST API integratsiyasini ulash",
            defaults={
                "description": "Next.js frontend va Django backend o'rtasidagi JWT va CRUD so'rovlarni ulash.",
                "client": client2,
                "assigned_to": employee_user,
                "created_by": manager_user,
                "status": TaskStatus.IN_PROGRESS,
                "priority": TaskPriority.URGENT,
                "due_date": now + timedelta(days=1)
            }
        )

        # Topshiriq 3: Overdue (Muddati o'tgan)
        t3, _ = Task.objects.get_or_create(
            title="Tijoriy taklif va shartnomani imzolash",
            defaults={
                "description": "TechPro kompaniyasi uchun 2-bosqich shartnoma loyihasini yuborish.",
                "client": client3,
                "assigned_to": manager_user,
                "created_by": admin_user,
                "status": TaskStatus.IN_PROGRESS,
                "priority": TaskPriority.MEDIUM,
                "due_date": now - timedelta(days=2)  # Muddati o'tgan
            }
        )

        # Topshiriq 4: Completed
        t4, _ = Task.objects.get_or_create(
            title="Dastlabki texnik topshiriq (TZ) tahlili",
            defaults={
                "description": "Mini CRM talablari va arxitekturasi ishlab chiqildi.",
                "client": client1,
                "assigned_to": employee_user,
                "created_by": admin_user,
                "status": TaskStatus.COMPLETED,
                "priority": TaskPriority.LOW,
                "due_date": now - timedelta(days=3)
            }
        )

        # 4. Izohlar
        TaskComment.objects.get_or_create(
            task=t2,
            user=employee_user,
            defaults={"comment": "Next.js tomondan barcha API service va interceptorlar ulandi."}
        )

        TaskComment.objects.get_or_create(
            task=t2,
            user=manager_user,
            defaults={"comment": "Ajoyib, Kanban doskasida sinab ko'ramiz."}
        )

        self.stdout.write(self.style.SUCCESS("Barcha test ma'lumotlari muvaffaqiyatli yuklandi!"))
