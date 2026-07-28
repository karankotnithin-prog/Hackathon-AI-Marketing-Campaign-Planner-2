"""
Auth endpoints. These sit IN FRONT of Supabase Auth rather than replacing it:
Supabase still issues/verifies the actual session JWTs and still sends the
verification / reset emails. What this layer adds:

  1. Server-side re-validation of everything the client already validated
     (never trust the client).
  2. Specific, actionable error messages instead of generic ones.
  3. The "is this email already registered" pre-check.
  4. A lightweight lockout on top of repeated failed logins.

All routes return JSON in the shape: { "ok": bool, "data"?: ..., "error"?: str, "errors"?: [str] }
"""

from fastapi import APIRouter, HTTPException
from gotrue.errors import AuthApiError

from app.schemas import (
    SignUpRequest,
    EmailCheckRequest,
    SignInRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    ResendVerificationRequest,
    validate_password_strength,
)
from app.core.supabase_client import supabase_anon, supabase_admin
from app.core.config import settings
from app.core import lockout

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _email_already_registered(email: str) -> bool:
    """
    Checks the Supabase user table via the admin API.

    NOTE: supabase-py's admin.list_users() does not support server-side email
    filtering as of this SDK version, so for a free-tier prototype we page
    through results. This is fine at small scale; at real scale, replace
    with a dedicated `profiles` table (id, email, created_at) that you
    upsert on signup and query directly with an indexed lookup instead.
    """
    email = email.lower()
    page = 1
    per_page = 200
    while True:
        result = supabase_admin.auth.admin.list_users(page=page, per_page=per_page)
        users = result if isinstance(result, list) else getattr(result, "users", result)
        if not users:
            return False
        for u in users:
            if getattr(u, "email", "").lower() == email:
                return True
        if len(users) < per_page:
            return False
        page += 1


@router.post("/check-email")
def check_email(payload: EmailCheckRequest):
    """Used by the signup form to show 'already registered' before submit."""
    exists = _email_already_registered(payload.email)
    return {"ok": True, "data": {"available": not exists}}


@router.post("/signup")
def signup(payload: SignUpRequest):
    # Re-validate everything server-side (pydantic already ran field/model
    # validators on construction, but we double-check the cross-cutting
    # "already registered" rule here since it needs a network call).
    if _email_already_registered(payload.email):
        raise HTTPException(status_code=409, detail="This email is already registered")

    try:
        result = supabase_anon.auth.sign_up(
            {
                "email": payload.email,
                "password": payload.password,
                "options": {"data": {"full_name": payload.full_name}},
            }
        )
    except AuthApiError as e:
        raise HTTPException(status_code=400, detail=e.message)

    if result.user is None:
        raise HTTPException(status_code=400, detail="Could not create account. Please try again.")

    return {
        "ok": True,
        "data": {
            "user_id": result.user.id,
            "email": result.user.email,
            "email_confirmed": bool(result.user.email_confirmed_at),
        },
        "message": "Account created. Check your inbox to verify your email before signing in.",
    }


@router.post("/resend-verification")
def resend_verification(payload: ResendVerificationRequest):
    try:
        supabase_anon.auth.resend({"type": "signup", "email": payload.email})
    except AuthApiError as e:
        # Don't reveal whether the email exists — same generic success message either way.
        pass
    return {"ok": True, "message": "If that account exists and is unverified, a new email is on its way."}


@router.post("/signin")
def signin(payload: SignInRequest):
    locked, seconds_remaining = lockout.is_locked_out(payload.email)
    if locked:
        minutes = max(1, seconds_remaining // 60)
        raise HTTPException(
            status_code=429,
            detail=f"Too many failed attempts. Try again in about {minutes} minute(s).",
        )

    try:
        result = supabase_anon.auth.sign_in_with_password(
            {"email": payload.email, "password": payload.password}
        )
    except AuthApiError as e:
        msg = (e.message or "").lower()
        lockout.record_failure(payload.email)

        if "email not confirmed" in msg:
            raise HTTPException(
                status_code=403,
                detail="Please verify your email before signing in. Check your inbox, or resend the verification email.",
            )
        if "invalid login credentials" in msg:
            # Supabase intentionally doesn't distinguish "no such account" from
            # "wrong password" to avoid leaking which emails are registered.
            raise HTTPException(status_code=401, detail="Incorrect email or password.")
        raise HTTPException(status_code=400, detail=e.message or "Sign in failed.")

    if result.user is None or result.session is None:
        lockout.record_failure(payload.email)
        raise HTTPException(status_code=401, detail="Incorrect email or password.")

    lockout.record_success(payload.email)

    return {
        "ok": True,
        "data": {
            "access_token": result.session.access_token,
            "refresh_token": result.session.refresh_token,
            # remember_me controls how the CLIENT stores these tokens
            # (localStorage vs sessionStorage) — the server just echoes it back.
            "remember_me": payload.remember_me,
            "user": {
                "id": result.user.id,
                "email": result.user.email,
                "full_name": (result.user.user_metadata or {}).get("full_name"),
            },
        },
    }


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest):
    try:
        supabase_anon.auth.reset_password_email(
            payload.email,
            {"redirect_to": f"{settings.client_origin}/reset-password"},
        )
    except AuthApiError:
        pass  # same reasoning as resend-verification: don't leak account existence
    return {"ok": True, "message": "If that email is registered, a reset link is on its way."}


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest):
    # The access_token here comes from the recovery link Supabase emailed the
    # user (the client extracts it from the URL fragment and sends it here).
    try:
        user_response = supabase_admin.auth.get_user(payload.access_token)
    except AuthApiError:
        raise HTTPException(status_code=400, detail="This reset link is invalid or has expired.")

    if not user_response or not user_response.user:
        raise HTTPException(status_code=400, detail="This reset link is invalid or has expired.")

    try:
        supabase_admin.auth.admin.update_user_by_id(
            user_response.user.id, {"password": payload.new_password}
        )
    except AuthApiError as e:
        raise HTTPException(status_code=400, detail=e.message)

    return {"ok": True, "message": "Password updated. You can now sign in."}
