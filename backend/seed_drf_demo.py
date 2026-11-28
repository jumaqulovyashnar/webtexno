import os
import django
from datetime import timedelta
from django.utils import timezone

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.contrib.auth import get_user_model
from apps.users.models import UserRole
from apps.clients.models import Client
from apps.tasks.models import Task, TaskComment, TaskStatus, TaskPriority

User = get_user_model()


def seed():
    print("Seeding realistic demo data...")
    # Admin
    admin, _ = User.objects.get_or_create(
        email='admin@webtexno.uz',
        defaults={
            'first_name': 'Shoxrux',
            'last_name': 'Admin',
            'role': UserRole.ADMIN,
            'is_superuser': True,
            'is_staff': True,
            'is_active': True,
        }
    )
    admin.set_password('Admin123!')
    admin.role = UserRole.ADMIN
    admin.is_active = True
    admin.save()

    # Manager
    manager, _ = User.objects.get_or_create(
        email='manager@webtexno.uz',
        defaults={
            'first_name': 'Aziz',
            'last_name': 'Menejer',
            'role': UserRole.MANAGER,
            'is_active': True,
        }
    )
    manager.set_password('Manager123!')
    manager.role = UserRole.MANAGER
    manager.is_active = True
    manager.save()

    # Employee
    employee, _ = User.objects.get_or_create(
        email='employee@webtexno.uz',
        defaults={
            'first_name': 'Yashnar',
            'last_name': 'Xodim',
            'role': UserRole.EMPLOYEE,
            'is_active': True,
        }
    )
    employee.set_password('Employee123!')
    employee.role = UserRole.EMPLOYEE
    employee.is_active = True
    employee.save()

    # Clients
    c1, _ = Client.objects.get_or_create(
        email='sales@beautystore.uz',
        defaults={
            'full_name': 'Malika Karimova',
            'company_name': 'BeautyStore Uz',
            'phone': '+998935558899',
            'address': 'Farq‘ona sh., Markaz',
            'created_by': admin,
        }
    )
    c2, _ = Client.objects.get_or_create(
        email='info@fastpay.uz',
        defaults={
            'full_name': 'Sardor Rashidov',
            'company_name': 'FastPay Fintech',
            'phone': '+998901114455',
            'address': 'Toshkent, Mirobod t.',
            'created_by': manager,
        }
    )
    c3, _ = Client.objects.get_or_create(
        email='dilshod@techpro.uz',
        defaults={
            'full_name': 'Dilshod Karimov',
            'company_name': 'TechPro Solutions',
            'phone': '+998905556677',
            'address': 'Samarqand sh., Registon ko‘chasi 12',
            'created_by': manager,
        }
    )
    c4, _ = Client.objects.get_or_create(
        email='contact@andijonsilk.uz',
        defaults={
            'full_name': 'Bobur Mirzo',
            'company_name': 'Andijon Silk',
            'phone': '+998974222344',
            'address': 'Andijon sh., Bobur shoh ko‘chasi 45',
            'created_by': admin,
        }
    )

    # Tasks
    now = timezone.now()
    t1, _ = Task.objects.get_or_create(
        title='FastPay API To‘lov Shlyuzini Integratsiya qilish',
        defaults={
            'description': 'Billing tizimi va webhook qayta ishlash logikasini tekshirish hamda xavfsizlik testlarini o‘tkazish.',
            'client': c2,
            'assigned_to': employee,
            'created_by': manager,
            'status': TaskStatus.IN_PROGRESS,
            'priority': TaskPriority.HIGH,
            'due_date': now + timedelta(days=2),
        }
    )

    t2, _ = Task.objects.get_or_create(
        title='BeautyStore mobil ilovasi uchun dizayn spetsifikatsiyasi',
        defaults={
            'description': 'Figma maketlari asosida mobil UI komponentlarini tayyorlash.',
            'client': c1,
            'assigned_to': employee,
            'created_by': admin,
            'status': TaskStatus.NEW,
            'priority': TaskPriority.MEDIUM,
            'due_date': now + timedelta(days=4),
        }
    )

    t3, _ = Task.objects.get_or_create(
        title='TechPro CRM ma‘lumotlar bazasi migratsiyasi',
        defaults={
            'description': 'Eski ma‘lumotlarni yangi PostgreSQL sxemasiga ko‘chirish va indekslarni optimallashtirish.',
            'client': c3,
            'assigned_to': manager,
            'created_by': admin,
            'status': TaskStatus.COMPLETED,
            'priority': TaskPriority.URGENT,
            'due_date': now - timedelta(days=1),
        }
    )

    # Comments
    TaskComment.objects.get_or_create(
        task=t1,
        user=employee,
        defaults={'comment': 'API endpointlar tekshirildi, xatoliklar bartaraf etildi.'}
    )
    TaskComment.objects.get_or_create(
        task=t1,
        user=manager,
        defaults={'comment': 'Yaxshi, test muhitida deploy qilishga tayyorlang.'}
    )

    print("Demo data seeded successfully:")
    print("  Admin:    admin@webtexno.uz    / Admin123!")
    print("  Manager:  manager@webtexno.uz  / Manager123!")
    print("  Employee: employee@webtexno.uz / Employee123!")


if __name__ == '__main__':
    seed()
