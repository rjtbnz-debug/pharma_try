from __future__ import annotations

import io
import logging
import os
import uuid
from functools import lru_cache
from typing import Any, Dict

import psycopg
import redis
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse
from minio import Minio
from minio.error import S3Error

from app.config import Settings, get_settings

logger = logging.getLogger("pharma_try.backend")
logging.basicConfig(level=logging.INFO)

app = FastAPI(title="Pharma Try Backend", version="0.1.0")


@lru_cache(maxsize=1)
def _minio_client(settings: Settings) -> Minio:
    endpoint, secure = settings.minio_connection
    return Minio(
        endpoint,
        access_key=settings.minio_access_key,
        secret_key=settings.minio_secret_key,
        secure=secure,
    )


def _ensure_bucket_exists(client: Minio, bucket_name: str) -> None:
    try:
        if not client.bucket_exists(bucket_name):
            client.make_bucket(bucket_name)
    except S3Error as exc:
        logger.error("Failed to ensure MinIO bucket '%s': %s", bucket_name, exc)
        raise


@app.on_event("startup")
async def startup_event() -> None:
    settings = get_settings()
    skip_init = settings.app_env.lower() == "test" or _is_truthy_env("SKIP_BUCKET_INIT", fallback=False)
    if skip_init:
        logger.info("Skipping MinIO bucket initialisation in %s mode.", settings.app_env)
        return

    try:
        client = _minio_client(settings)
        await run_in_threadpool(_ensure_bucket_exists, client, settings.minio_bucket)
        logger.info("MinIO bucket '%s' is ready.", settings.minio_bucket)
    except Exception as exc:  # noqa: BLE001
        logger.warning("Could not ensure MinIO bucket on startup: %s", exc)


@app.get("/health", response_class=JSONResponse)
async def health() -> Dict[str, Any]:
    settings = get_settings()
    return {
        "app": {"status": "ok", "environment": settings.app_env},
        "postgres": _check_postgres(settings),
        "redis": _check_redis(settings),
        "minio": _check_minio(settings),
    }


@app.post("/upload", response_class=JSONResponse)
async def upload_file(file: UploadFile = File(...)) -> Dict[str, str]:
    settings = get_settings()
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="Empty file uploads are not allowed")

    object_name = f"{uuid.uuid4()}{_safe_extension(file.filename)}"
    try:
        await run_in_threadpool(
            _put_object,
            settings,
            object_name,
            data,
            file.content_type or "application/octet-stream",
        )
    except S3Error as exc:
        logger.error("Failed to upload object to MinIO: %s", exc)
        raise HTTPException(status_code=502, detail="MinIO upload failed") from exc

    return {
        "bucket": settings.minio_bucket,
        "object_name": object_name,
        "content_type": file.content_type or "application/octet-stream",
    }


def _put_object(settings: Settings, object_name: str, data: bytes, content_type: str) -> None:
    client = _minio_client(settings)
    _ensure_bucket_exists(client, settings.minio_bucket)
    client.put_object(
        bucket_name=settings.minio_bucket,
        object_name=object_name,
        data=io.BytesIO(data),
        length=len(data),
        content_type=content_type,
    )


def _check_postgres(settings: Settings) -> Dict[str, Any]:
    try:
        with psycopg.connect(
            host=settings.postgres_host,
            port=settings.postgres_port,
            dbname=settings.postgres_db,
            user=settings.postgres_user,
            password=settings.postgres_password,
            connect_timeout=2,
        ) as connection:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1;")
        return {"status": "ok"}
    except Exception as exc:  # noqa: BLE001
        logger.debug("Postgres health check failed: %s", exc)
        return {"status": "error", "detail": str(exc)}


def _check_redis(settings: Settings) -> Dict[str, Any]:
    try:
        client = redis.Redis(
            host=settings.redis_host,
            port=settings.redis_port,
            socket_connect_timeout=2,
            socket_timeout=2,
        )
        client.ping()
        return {"status": "ok"}
    except Exception as exc:  # noqa: BLE001
        logger.debug("Redis health check failed: %s", exc)
        return {"status": "error", "detail": str(exc)}


def _check_minio(settings: Settings) -> Dict[str, Any]:
    try:
        client = _minio_client(settings)
        exists = client.bucket_exists(settings.minio_bucket)
        return {"status": "ok", "bucket_exists": exists}
    except Exception as exc:  # noqa: BLE001
        logger.debug("MinIO health check failed: %s", exc)
        return {"status": "error", "detail": str(exc)}


def _safe_extension(filename: str | None) -> str:
    if not filename or "." not in filename:
        return ""
    ext = filename.rsplit(".", 1)[-1]
    sanitized = "".join(ch for ch in ext if ch.isalnum() or ch in {"-", "_"})
    return f".{sanitized}" if sanitized else ""


def _is_truthy_env(variable: str, fallback: bool = False) -> bool:
    value = _get_env(variable)
    if value is None:
        return fallback
    return value.strip().lower() in {"1", "true", "yes", "on"}


def _get_env(variable: str) -> str | None:
    return os.environ.get(variable)
