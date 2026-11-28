from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.dashboard import services
from apps.dashboard.serializers import DashboardSummarySerializer, DashboardTasksSerializer


class DashboardSummaryView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: DashboardSummarySerializer}, tags=['Dashboard'],
                   summary="Rolga mos statistika (Admin — umumiy, Manager — o‘ziniki, Employee — o‘ziniki)")
    def get(self, request):
        return Response(DashboardSummarySerializer(services.get_summary(request.user)).data)


class DashboardTasksView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: DashboardTasksSerializer}, tags=['Dashboard'],
                   summary="Oxirgi va muddati o‘tgan topshiriqlar (rolga mos)")
    def get(self, request):
        return Response(DashboardTasksSerializer(services.get_dashboard_tasks(request.user)).data)
