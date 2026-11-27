from django.contrib import admin
from django.urls import path
from django.views.generic import RedirectView
from core.api import api

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/v1/', api.urls),
    # TZ bo'yicha /api/docs/ orqali ham to'g'ridan-to'g'ri Swagger ochilishi uchun:
    path('api/docs/', RedirectView.as_view(url='/api/v1/docs', permanent=False)),
]
