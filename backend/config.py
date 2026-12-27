"""Application settings loaded from environment variables / .env."""

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    debug: bool = False
    database_url: str = f"sqlite:///{(BASE_DIR / 'data' / 'audambar.db').as_posix()}"

    explorer_port: int = 8000
    admin_port: int = 8001
    public_api_url: str = "http://localhost:8000"
    admin_portal_url: str = "http://localhost:8001"

    jwt_secret: str = "audambar-dev-only-secret-change-in-production-9f8e7d"
    jwt_expire_minutes: int = 720
    admin_username: str = "admin"
    admin_password: str = "Audambar@2026"
    admin_full_name: str = "Audambar Admin"

    cors_origins: str = (
        "http://localhost:8000,http://127.0.0.1:8000,http://localhost:8001,http://127.0.0.1:8001"
    )
    cors_origin_regex: str | None = None

    contact_phone: str = "+917219331137"
    whatsapp_number: str = "917219331137"

    @property
    def normalized_database_url(self) -> str:
        url = self.database_url.strip()
        if url.startswith("postgres://"):
            return url.replace("postgres://", "postgresql+psycopg://", 1)
        if url.startswith("postgresql://") and "+psycopg" not in url:
            return url.replace("postgresql://", "postgresql+psycopg://", 1)
        return url

    @property
    def normalized_public_api_url(self) -> str:
        url = self.public_api_url.strip().rstrip("/")
        if url and not url.startswith(("http://", "https://")):
            return f"https://{url}"
        return url

    @property
    def normalized_admin_portal_url(self) -> str:
        url = self.admin_portal_url.strip().rstrip("/")
        if url and not url.startswith(("http://", "https://")):
            return f"https://{url}"
        return url

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
