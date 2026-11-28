from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from drf_spectacular.utils import extend_schema

from apps.dashboard.services import DashboardService
from apps.dashboard.serializers import DashboardSummarySerializer, DashboardTasksSerializer


from common.permissions import IsAuthenticatedOrSwagger


class DashboardSummaryView(APIView):
    permission_classes = [IsAuthenticatedOrSwagger]

    @extend_schema(
        responses={200: DashboardSummarySerializer},
        summary="Dashboard statistikasi (Foydalanuvchi roliga mos analitika)"
    )
    def get(self, request):
        data = DashboardService.get_summary(request.user)
        return Response(data, status=status.HTTP_200_OK)


class DashboardTasksView(APIView):
    permission_classes = [IsAuthenticatedOrSwagger]

    @extend_schema(
        responses={200: DashboardTasksSerializer},
        summary="Dashboard so‘nggi va muddati o‘tgan topshiriqlar ro‘yxati"
    )
    def get(self, request):
        data = DashboardService.get_dashboard_tasks(request.user)
        return Response(data, status=status.HTTP_200_OK)
