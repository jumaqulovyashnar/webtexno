from ninja import NinjaAPI
from apps.users.api import auth_router, users_router
from apps.clients.api import clients_router
from apps.tasks.api import tasks_router, comments_router
from apps.dashboard.api import dashboard_router

api = NinjaAPI(
    title="Webtexno Mini CRM API",
    version="1.0.0",
    description="Webtexno X/K Mini CRM tizimi uchun zamonaviy, tezkor va xavfsiz REST API (DRF-siz, Clean Architecture va SOLID tamoyillari asosida)",
    docs_url="/docs",
    openapi_url="/openapi.json",
)

# Routerlarni /api/v1/ ostida ro'yxatdan o'tkazish
api.add_router("/auth", auth_router)
api.add_router("/users", users_router)
api.add_router("/clients", clients_router)
api.add_router("/tasks", tasks_router)
api.add_router("/comments", comments_router)
api.add_router("/dashboard", dashboard_router)
