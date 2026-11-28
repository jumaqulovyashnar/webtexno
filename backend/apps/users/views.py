from django.contrib.auth import get_user_model
from drf_spectacular.utils import OpenApiResponse, extend_schema, extend_schema_view
from rest_framework import generics, mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView as BaseTokenRefreshView

from apps.users.serializers import (
    AuthResponseSerializer,
    LoginSerializer,
    LogoutSerializer,
    RegisterSerializer,
    TokenRefreshSerializer,
    UserSerializer,
    UserShortSerializer,
    UserStatusSerializer,
    UserWriteSerializer,
    issue_tokens,
)
from common.permissions import IsAdminOrManager, IsAdminRole
from common.selectors import assignable_users
from common.serializers import MessageSerializer

User = get_user_model()


class PublicAuthView(APIView):
    """Ochiq auth endpointlari: eski/yaroqsiz token yuborilsa ham ishlaydi, xato bo'lsa 401 qaytaradi."""
    permission_classes = [AllowAny]
    authentication_classes = []

    def get_authenticate_header(self, request):
        return 'Bearer realm="api"'


class RegisterView(PublicAuthView):

    @extend_schema(request=RegisterSerializer, responses={201: AuthResponseSerializer},
                   summary="Ro‘yxatdan o‘tish (rol avtomatik: employee)", tags=['Auth'])
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(issue_tokens(user), status=status.HTTP_201_CREATED)


class LoginView(PublicAuthView):

    @extend_schema(request=LoginSerializer,
                   responses={200: AuthResponseSerializer,
                              401: OpenApiResponse(description="Email yoki parol noto‘g‘ri"),
                              403: OpenApiResponse(description="Hisob faolsizlantirilgan")},
                   summary="Tizimga kirish (JWT)", tags=['Auth'])
    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(issue_tokens(serializer.validated_data['user']))


class TokenRefreshView(BaseTokenRefreshView):
    """Refresh rotation: eski refresh token blacklist'ga tushadi, yangisi qaytariladi."""
    serializer_class = TokenRefreshSerializer
    authentication_classes = []

    @extend_schema(summary="Access tokenni yangilash", tags=['Auth'])
    def post(self, request, *args, **kwargs):
        return super().post(request, *args, **kwargs)


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(request=LogoutSerializer, responses={200: MessageSerializer},
                   summary="Tizimdan chiqish (refresh token bekor qilinadi)", tags=['Auth'])
    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            RefreshToken(serializer.validated_data['refresh']).blacklist()
        except TokenError:
            # Token allaqachon yaroqsiz — foydalanuvchi baribir chiqqan hisoblanadi
            pass
        return Response({'success': True, 'message': "Tizimdan muvaffaqiyatli chiqildi."})


class MeView(generics.RetrieveAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    @extend_schema(summary="Joriy foydalanuvchi", tags=['Auth'])
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    def get_object(self):
        return self.request.user


@extend_schema_view(
    list=extend_schema(summary="Foydalanuvchilar ro‘yxati (Admin)"),
    retrieve=extend_schema(summary="Foydalanuvchi tafsiloti (Admin)"),
    create=extend_schema(summary="Foydalanuvchi yaratish va rol berish (Admin)"),
    update=extend_schema(summary="Foydalanuvchini tahrirlash (Admin)"),
    partial_update=extend_schema(summary="Foydalanuvchini qisman tahrirlash (Admin)"),
    destroy=extend_schema(summary="Foydalanuvchini faolsizlantirish (Admin, soft)",
                          responses={200: UserSerializer}),
)
class UserViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.CreateModelMixin,
                  mixins.UpdateModelMixin, mixins.DestroyModelMixin, viewsets.GenericViewSet):
    """
    Foydalanuvchilarni boshqarish — faqat Admin.
    DELETE foydalanuvchini o'chirmaydi, balki faolsizlantiradi (topshiriq va izohlar saqlanib qoladi).
    """
    queryset = User.objects.all().order_by('-created_at')
    permission_classes = [IsAdminRole]
    filterset_fields = ['role', 'is_active']
    search_fields = ['first_name', 'last_name', 'email', 'phone']
    ordering_fields = ['created_at', 'first_name', 'email', 'role']
    pagination_class = None

    def get_serializer_class(self):
        if self.action in ('create', 'update', 'partial_update'):
            return UserWriteSerializer
        if self.action == 'assignees':
            return UserShortSerializer
        return UserSerializer

    def get_permissions(self):
        if self.action == 'assignees':
            return [IsAdminOrManager()]
        return super().get_permissions()

    def _set_active(self, user, is_active: bool) -> Response:
        if user.pk == self.request.user.pk and not is_active:
            return Response({'detail': "O‘zingizni faolsizlantira olmaysiz."}, status=status.HTTP_400_BAD_REQUEST)
        user.is_active = is_active
        user.save(update_fields=['is_active', 'updated_at'])
        return Response(UserSerializer(user).data)

    def destroy(self, request, *args, **kwargs):
        return self._set_active(self.get_object(), False)

    @extend_schema(request=UserStatusSerializer, responses={200: UserSerializer},
                   summary="Faollik holatini o‘zgartirish (Admin)")
    @action(detail=True, methods=['patch'], url_path='status')
    def toggle_status(self, request, pk=None):
        serializer = UserStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return self._set_active(self.get_object(), serializer.validated_data['is_active'])

    @extend_schema(responses={200: UserShortSerializer(many=True)},
                   summary="Topshiriq biriktirish mumkin bo‘lgan xodimlar (Admin, Manager)")
    @action(detail=False, methods=['get'], url_path='assignees')
    def assignees(self, request):
        qs = self.filter_queryset(assignable_users(request.user))
        return Response(UserShortSerializer(qs, many=True).data)
