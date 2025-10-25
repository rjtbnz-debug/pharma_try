from __future__ import annotations

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    DATABASE_URL: str = "sqlite:///./app.db"
    FCM_SERVER_KEY: str | None = None
    FCM_ENDPOINT: str = "https://fcm.googleapis.com/fcm/send"
    PROJECT_NAME: str = "pharma_try Notification Service"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")


settings = Settings()
