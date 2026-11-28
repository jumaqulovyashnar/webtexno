from rest_framework import status, viewsets
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.decorators import action
from rest_framework_simplejwt.tokens import RefreshToken
from drf_spectacular.utils import extend_schema, OpenApiResponse

from apps.users.models import User
from apps.users.serializers import (
    UserSerializer,
    RegisterSerializer,
    LoginSerializer,
    AuthResponseSerializer,
    TokenRefreshSerializer,
    UserCreateAdminSerializer,
    UserUpdateSerializer,
    UserStatusToggleSerializer,
)
from common.permissions import IsAdminRole, IsAuthenticatedOrSwagger


class RegisterView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(
        request=RegisterSerializer,
        responses={201: AuthResponseSerializer, 400: OpenApiResponse(description="Validatsiya xatosi")},
        summary="Yangi xodim sifatida ro‘yxatdan o‘tish (avtomatik Employee rolida)"
    )
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = serializer.save()
        return Response(result, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(
        request=LoginSerializer,
        responses={200: AuthResponseSerializer, 400: OpenApiResponse(description="Noto'g'ri login/parol")},
        summary="Tizimga kirish (JWT tokenlar olish)"
    )
    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(serializer.validated_data, status=status.HTTP_200_OK)


class TokenRefreshView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(
        request=TokenRefreshSerializer,
        responses={200: OpenApiResponse(description="Yangi access va refresh token")},
        summary="JWT Access tokenni yangilash"
    )
    def post(self, request):
        serializer = TokenRefreshSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(serializer.validated_data, status=status.HTTP_200_OK)


class LogoutView(APIView):
    permission_classes = [IsAuthenticatedOrSwagger]

    @extend_schema(
        request=TokenRefreshSerializer,
        responses={200: OpenApiResponse(description="Muvaffaqiyatli chiqildi")},
        summary="Tizimdan chiqish (Tokenni bekor qilish)"
    )
    def post(self, request):
        refresh_token = request.data.get('refresh')
        if refresh_token:
            try:
                token = RefreshToken(refresh_token)
                token.blacklist()
            except Exception:
                pass
        return Response({'success': True, 'message': "Tizimdan muvaffaqiyatli chiqildi."}, status=status.HTTP_200_OK)


class MeView(APIView):
    permission_classes = [IsAuthenticatedOrSwagger]

    @extend_schema(
        responses={200: UserSerializer},
        summary="Joriy kirgan foydalanuvchi ma‘lumotlari"
    )
    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data, status=status.HTTP_200_OK)


class UserViewSet(viewsets.ModelViewSet):
    """
    Foydalanuvchilarni boshqarish: faqat Administrator uchun
    """
    queryset = User.objects.all().order_by('-created_at')
    permission_classes = [IsAdminRole]
    filterset_fields = ['role', 'is_active']
    search_fields = ['first_name', 'last_name', 'email', 'phone']
    ordering_fields = ['created_at', 'first_name', 'email']
    pagination_class = None  # Frontend user management ro'yxatni to'liq array sifatida oladi

    def get_serializer_class(self):
        if self.action == 'create':
            return UserCreateAdminSerializer
        elif self.action in ['update', 'partial_update']:
            return UserUpdateSerializer
        return UserSerializer

    @extend_schema(
        request=UserStatusToggleSerializer,
        responses={200: UserSerializer},
        summary="Foydalanuvchi faollik holatini (is_active) o‘zgartirish"
    )
    @action(detail=True, methods=['patch'], url_path='status')
    def toggle_status(self, request, pk=None):
        user = self.get_object()
        serializer = UserStatusToggleSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user.is_active = serializer.validated_data['is_active']
        user.save(update_fields=['is_active', 'updated_at'])
        return Response(UserSerializer(user).data, status=status.HTTP_200_OK)
