"""
Centralized, typed application configuration.

Loaded once at import time from environment variables / .env file.
Every other module should import `settings` from here rather than
calling os.environ directly, so we have one source of truth and get
validation errors immediately on startup if something is missing.
"""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    supabase_url: str
    supabase_anon_key: str
    supabase_service_role_key: str

    app_secret: str
    client_origin: str = "http://localhost:5173"

    gemini_api_key: str = ""
    groq_api_key: str = ""
    tavily_api_key: str = ""

    # Auth / lockout tuning
    max_failed_login_attempts: int = 5
    lockout_window_minutes: int = 15

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")


settings = Settings()  # raises a clear error at startup if required vars are missing
