"""
Pydantic request/response models.

IMPORTANT: these validation rules must stay in lockstep with the zod schemas
in client/src/lib/validation.ts. The client checks give instant feedback;
these checks are what actually gets enforced, because the client can never
be trusted. If you change a rule, change it in both places.
"""

import re
from pydantic import BaseModel, EmailStr, field_validator, model_validator

PASSWORD_MIN_LEN = 8
UPPERCASE_RE = re.compile(r"[A-Z]")
NUMBER_RE = re.compile(r"[0-9]")
SYMBOL_RE = re.compile(r"[^A-Za-z0-9]")


def validate_password_strength(password: str) -> list[str]:
    """Returns a list of human-readable problems; empty list = valid."""
    problems: list[str] = []
    if len(password) < PASSWORD_MIN_LEN:
        problems.append(f"Password must be at least {PASSWORD_MIN_LEN} characters long")
    if not UPPERCASE_RE.search(password):
        problems.append("Password must include at least one uppercase letter")
    if not NUMBER_RE.search(password):
        problems.append("Password must include at least one number")
    if not SYMBOL_RE.search(password):
        problems.append("Password must include at least one symbol")
    return problems


class SignUpRequest(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    confirm_password: str

    @field_validator("full_name")
    @classmethod
    def name_min_length(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 2:
            raise ValueError("Name must be at least 2 characters")
        return v

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        problems = validate_password_strength(v)
        if problems:
            # Join into one message; the API also exposes `errors` array separately
            raise ValueError("; ".join(problems))
        return v

    @model_validator(mode="after")
    def passwords_match(self) -> "SignUpRequest":
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match")
        return self


class EmailCheckRequest(BaseModel):
    email: EmailStr


class SignInRequest(BaseModel):
    email: EmailStr
    password: str
    remember_me: bool = False


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    access_token: str  # from the Supabase reset-password email link
    new_password: str
    confirm_new_password: str

    @field_validator("new_password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        problems = validate_password_strength(v)
        if problems:
            raise ValueError("; ".join(problems))
        return v

    @model_validator(mode="after")
    def passwords_match(self) -> "ResetPasswordRequest":
        if self.new_password != self.confirm_new_password:
            raise ValueError("Passwords do not match")
        return self


class ResendVerificationRequest(BaseModel):
    email: EmailStr


class WorkspaceCreate(BaseModel):
    name: str
    industry: str | None = None
    brand_info_json: dict | None = None
    benchmark_data_json: dict | None = None


class CampaignCreate(BaseModel):
    workspace_id: str
    product_description: str
    goal: str
    budget_total: float
    start_date: str
    end_date: str
    platforms_json: list[str] = []
    status: str = "draft"


class BrandUpdate(BaseModel):
    industry: str | None = None
    brand_info_json: dict | None = None
    benchmark_data_json: dict | None = None


