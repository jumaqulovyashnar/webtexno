from django.contrib.auth import get_user_model
from rest_framework import exceptions, serializers
from rest_framework_simplejwt.serializers import TokenRefreshSerializer as BaseTokenRefreshSerializer
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.tokens import RefreshToken

from apps.users.models import UserRole
from common.serializers import display_name

User = get_user_model()


def normalize_email(value: str) -> str:
    return value.strip().lower()


def ensure_email_unique(value: str, instance=None) -> str:
    email = normalize_email(value)
    qs = User.objects.filter(email__iexact=email)
    if instance is not None:
        qs = qs.exclude(pk=instance.pk)
    if qs.exists():
        raise serializers.ValidationError("Ushbu email bilan foydalanuvchi allaqachon mavjud.")
    return email


def issue_tokens(user) -> dict:
    refresh = RefreshToken.for_user(user)
    return {'access': str(refresh.access_token), 'refresh': str(refresh), 'user': UserSerializer(user).data}


class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'first_name', 'last_name', 'full_name', 'email', 'phone',
            'role', 'is_active', 'created_at', 'updated_at',
        ]
        read_only_fields = fields

    def get_full_name(self, obj) -> str:
        return display_name(obj)


class UserShortSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'full_name', 'email', 'role']
        read_only_fields = fields

    def get_full_name(self, obj) -> str:
        return display_name(obj)


# ---------- Auth ----------

class RegisterSerializer(serializers.Serializer):
    """Rol maydoni qabul qilinmaydi — TZ: ro'yxatdan o'tgan har kim 'employee'."""
    first_name = serializers.CharField(max_length=150, required=False, allow_blank=True, default='')
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True, default='')
    email = serializers.EmailField()
    phone = serializers.CharField(max_length=30, required=False, allow_blank=True, default='')
    password = serializers.CharField(write_only=True, min_length=6, max_length=128)

    def validate_email(self, value):
        return ensure_email_unique(value)

    def create(self, validated_data):
        return User.objects.create_user(role=UserRole.EMPLOYEE, is_active=True, **validated_data)


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        user = User.objects.filter(email__iexact=normalize_email(attrs['email'])).first()
        if not user or not user.check_password(attrs['password']):
            raise exceptions.AuthenticationFailed("Email yoki parol noto‘g‘ri.")
        if not user.is_active:
            raise exceptions.PermissionDenied("Hisobingiz faolsizlantirilgan. Administrator bilan bog‘laning.")
        attrs['user'] = user
        return attrs


class AuthResponseSerializer(serializers.Serializer):
    access = serializers.CharField()
    refresh = serializers.CharField()
    user = UserSerializer()


class TokenRefreshSerializer(BaseTokenRefreshSerializer):
    """Simple JWT refresh + rotation + blacklist; faolsizlantirilgan userga yangi token berilmaydi."""

    def validate(self, attrs):
        refresh = RefreshToken(attrs['refresh'])
        user_id = refresh.payload.get(api_settings.USER_ID_CLAIM)
        if not User.objects.filter(pk=user_id, is_active=True).exists():
            raise exceptions.AuthenticationFailed("Foydalanuvchi topilmadi yoki faolsizlantirilgan.")
        return super().validate(attrs)


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField()


# ---------- Users (Admin) ----------

class UserWriteSerializer(serializers.ModelSerializer):
    """Admin uchun yaratish/tahrirlash. Yaratishda parol majburiy, tahrirlashda ixtiyoriy."""
    password = serializers.CharField(write_only=True, required=False, min_length=6, max_length=128)

    class Meta:
        model = User
        fields = ['first_name', 'last_name', 'email', 'phone', 'role', 'is_active', 'password']

    def validate_email(self, value):
        return ensure_email_unique(value, self.instance)

    def validate(self, attrs):
        if self.instance is None and not attrs.get('password'):
            raise serializers.ValidationError({'password': "Parol kiritilishi shart."})
        request_user = self.context['request'].user
        if self.instance is not None and self.instance.pk == request_user.pk:
            if attrs.get('is_active') is False:
                raise serializers.ValidationError({'is_active': "O‘zingizni faolsizlantira olmaysiz."})
            if 'role' in attrs and attrs['role'] != UserRole.ADMIN:
                raise serializers.ValidationError({'role': "O‘zingizning admin rolingizni o‘zgartira olmaysiz."})
        return attrs

    def create(self, validated_data):
        password = validated_data.pop('password')
        return User.objects.create_user(password=password, **validated_data)

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        if password:
            instance.set_password(password)
        return super().update(instance, validated_data)

    def to_representation(self, instance):
        return UserSerializer(instance).data


class UserStatusSerializer(serializers.Serializer):
    is_active = serializers.BooleanField()
