from rest_framework import serializers


def display_name(user) -> str | None:
    """Foydalanuvchining ko'rinadigan ismi (ism familiya yoki email)."""
    if not user:
        return None
    full = f"{user.first_name} {user.last_name}".strip()
    return full or user.email


class MessageSerializer(serializers.Serializer):
    success = serializers.BooleanField()
    message = serializers.CharField()
