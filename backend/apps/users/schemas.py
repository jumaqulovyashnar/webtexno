import re
from ninja import Schema
from pydantic import Field, field_validator
from typing import Optional, List
from uuid import UUID
from datetime import datetime

EMAIL_REGEX = r'^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$'


class RegisterSchema(Schema):
    email: str = Field(..., min_length=3)
    password: str = Field(..., min_length=6)
    first_name: str = ""
    last_name: str = ""
    phone: str = ""

    @field_validator('email')
    @classmethod
    def validate_email_format(cls, v: str) -> str:
        v = v.strip().lower()
        if not re.match(EMAIL_REGEX, v):
            raise ValueError("Email formati noto‘g‘ri.")
        return v


class LoginSchema(Schema):
    email: str
    password: str

    @field_validator('email')
    @classmethod
    def clean_email(cls, v: str) -> str:
        return v.strip().lower()


class RefreshTokenSchema(Schema):
    refresh: str


class UserOutSchema(Schema):
    id: UUID
    email: str
    first_name: str
    last_name: str
    phone: str
    role: str
    is_active: bool
    created_at: datetime
    updated_at: datetime


class TokenResponseSchema(Schema):
    access: str
    refresh: str
    user: UserOutSchema


class UserCreateSchema(Schema):
    email: str = Field(..., min_length=3)
    password: str = Field(..., min_length=6)
    first_name: str = ""
    last_name: str = ""
    phone: str = ""
    role: str = "employee"
    is_active: bool = True

    @field_validator('email')
    @classmethod
    def validate_email_format(cls, v: str) -> str:
        v = v.strip().lower()
        if not re.match(EMAIL_REGEX, v):
            raise ValueError("Email formati noto‘g‘ri.")
        return v


class UserUpdateSchema(Schema):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None


class UserStatusToggleSchema(Schema):
    is_active: bool
