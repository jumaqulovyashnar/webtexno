import jwt
from datetime import datetime, timedelta, timezone
from django.conf import settings
from typing import Optional, Dict, Any


class JWTService:
    @staticmethod
    def generate_access_token(user_id: str, email: str, role: str) -> str:
        payload = {
            'sub': str(user_id),
            'email': email,
            'role': role,
            'token_type': 'access',
            'iat': datetime.now(timezone.utc),
            'exp': datetime.now(timezone.utc) + timedelta(hours=settings.JWT_ACCESS_EXPIRATION_HOURS),
        }
        return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)

    @staticmethod
    def generate_refresh_token(user_id: str) -> str:
        payload = {
            'sub': str(user_id),
            'token_type': 'refresh',
            'iat': datetime.now(timezone.utc),
            'exp': datetime.now(timezone.utc) + timedelta(days=settings.JWT_REFRESH_EXPIRATION_DAYS),
        }
        return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)

    @staticmethod
    def decode_token(token: str) -> Optional[Dict[str, Any]]:
        try:
            return jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
        except (jwt.ExpiredSignatureError, jwt.InvalidTokenError):
            return None
