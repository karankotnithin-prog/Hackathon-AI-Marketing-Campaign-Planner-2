"""
Basic failed-login tracking to power account lockout.

PROTOTYPE NOTE: this is an in-memory dict, which is fine for a single-process
demo but will NOT work correctly with multiple server instances (each
process would have its own counts) and resets on restart. For production,
back this with Redis (or rely entirely on Supabase Auth's own built-in
brute-force protection, which is already active on their side regardless
of what we do here). We layer this on top so we can show the user a
specific "too many attempts, try again in N minutes" message, which
Supabase's generic error does not give us.
"""

import time
from dataclasses import dataclass, field
from app.core.config import settings


@dataclass
class AttemptRecord:
    failures: int = 0
    first_failure_at: float = field(default_factory=time.time)
    locked_until: float | None = None


_attempts: dict[str, AttemptRecord] = {}


def _window_seconds() -> int:
    return settings.lockout_window_minutes * 60


def is_locked_out(email: str) -> tuple[bool, int]:
    """Returns (is_locked, seconds_remaining)."""
    record = _attempts.get(email.lower())
    if not record or not record.locked_until:
        return False, 0
    remaining = int(record.locked_until - time.time())
    if remaining <= 0:
        # Lockout expired, clear it
        _attempts.pop(email.lower(), None)
        return False, 0
    return True, remaining


def record_failure(email: str) -> None:
    key = email.lower()
    now = time.time()
    record = _attempts.get(key)

    if not record or (now - record.first_failure_at) > _window_seconds():
        record = AttemptRecord(failures=0, first_failure_at=now)

    record.failures += 1
    if record.failures >= settings.max_failed_login_attempts:
        record.locked_until = now + _window_seconds()

    _attempts[key] = record


def record_success(email: str) -> None:
    _attempts.pop(email.lower(), None)
