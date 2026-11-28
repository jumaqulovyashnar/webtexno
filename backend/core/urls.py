from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView
from rest_framework.routers import DefaultRouter

from apps.clients.views import ClientViewSet
from apps.dashboard.views import DashboardSummaryView, DashboardTasksView
from apps.tasks.views import TaskCommentDetailView, TaskViewSet
from apps.users.views import LoginView, LogoutView, MeView, RegisterView, TokenRefreshView, UserViewSet

router = DefaultRouter()
router.register(r'users', UserViewSet, basename='user')
router.register(r'clients', ClientViewSet, basename='client')
router.register(r'tasks', TaskViewSet, basename='task')

api_v1_patterns = [
    # Auth
    path('auth/register/', RegisterView.as_view(), name='auth-register'),
    path('auth/login/', LoginView.as_view(), name='auth-login'),
    path('auth/token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    path('auth/logout/', LogoutView.as_view(), name='auth-logout'),
    path('auth/me/', MeView.as_view(), name='auth-me'),

    # Izoh: PATCH / DELETE (faqat muallif)
    path('comments/<uuid:pk>/', TaskCommentDetailView.as_view(), name='comment-detail'),

    # Dashboard
    path('dashboard/summary/', DashboardSummaryView.as_view(), name='dashboard-summary'),
    path('dashboard/tasks/', DashboardTasksView.as_view(), name='dashboard-tasks'),

    # users, clients, tasks (+ /tasks/{id}/status|assign|comments/)
    path('', include(router.urls)),
]


def health(_request):
    return JsonResponse({'status': 'ok'})


urlpatterns = [
    path('admin/', admin.site.urls),
    path('health/', health, name='health'),
    path('api/v1/', include((api_v1_patterns, 'api_v1'))),

    # OpenAPI: /api/docs/ (Swagger), /api/redoc/ (Redoc), /api/schema/ (JSON/YAML)
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),
]
