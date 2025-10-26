from __future__ import annotations

import os
from dataclasses import dataclass
from functools import lru_cache
from typing import Tuple
from urllib.parse import urlparse


def _str_to_bool(value: str, default: bool = False) -> bool:
    truthy = {"1", "true", "yes", "on"}
    falsy = {"0", "false", "no", "off"}
    normalized = value.strip().lower()
    if normalized in truthy:
        return True
    if normalized in falsy:
        return False
    return default


@dataclass(frozen=True)
class Settings:
    app_env: str
    backend_port: int
    postgres_host: str
    postgres_port: int
    postgres_db: str
    postgres_user: str
    postgres_password: str
    redis_host: str
    redis_port: int
    minio_endpoint: str
    minio_access_key: str
    minio_secret_key: str
    minio_bucket: str
    minio_secure: bool

    @property
    def minio_connection(self) -> Tuple[str, bool]:
        endpoint = self.minio_endpoint
        secure = self.minio_secure
        if endpoint.startswith("http://") or endpoint.startswith("https://"):
            parsed = urlparse(endpoint)
            endpoint = parsed.netloc
            secure = parsed.scheme == "https"
        return endpoint, secure


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings(
        app_env=os.getenv("APP_ENV", "development"),
        backend_port=int(os.getenv("BACKEND_PORT", "8000")),
        postgres_host=os.getenv("POSTGRES_HOST", "postgres"),
        postgres_port=int(os.getenv("POSTGRES_PORT", "5432")),
        postgres_db=os.getenv("POSTGRES_DB", "pharma_db"),
        postgres_user=os.getenv("POSTGRES_USER", "pharma_admin"),
        postgres_password=os.getenv("POSTGRES_PASSWORD", "pharma_admin_password"),
        redis_host=os.getenv("REDIS_HOST", "redis"),
        redis_port=int(os.getenv("REDIS_PORT", "6379")),
        minio_endpoint=os.getenv("MINIO_ENDPOINT", "minio:9000"),
        minio_access_key=os.getenv("MINIO_ACCESS_KEY", "minioadmin"),
        minio_secret_key=os.getenv("MINIO_SECRET_KEY", "minioadmin123"),
        minio_bucket=os.getenv("MINIO_BUCKET", "uploads"),
        minio_secure=_str_to_bool(os.getenv("MINIO_SECURE", "false"), default=False),
    )
