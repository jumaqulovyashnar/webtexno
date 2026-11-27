from ninja import Router
from common.auth import JWTAuth
from apps.dashboard.schemas import DashboardSummarySchema, DashboardTasksSchema
from apps.dashboard.services import DashboardService

dashboard_router = Router(tags=["Dashboard"], auth=JWTAuth())
dashboard_service = DashboardService()


@dashboard_router.get("/summary/", response=DashboardSummarySchema)
def get_dashboard_summary(request):
    return dashboard_service.get_summary(request.user)


@dashboard_router.get("/tasks/", response=DashboardTasksSchema)
def get_dashboard_tasks(request):
    return dashboard_service.get_dashboard_tasks(request.user)
