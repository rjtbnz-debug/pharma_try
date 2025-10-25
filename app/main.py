"""Entry point for the Medicine Catalog API."""

from __future__ import annotations

import logging
import os
import threading
import time
from contextlib import contextmanager
from typing import Iterator

from fastapi import FastAPI

from .cache import get_catalog_cache
from .database import SessionLocal, init_db
from .routes import api_router
from .schemas import StatusResponse
from .services.inventory import flag_near_expiry_batches


logger = logging.getLogger(__name__)
CHECK_INTERVAL_SECONDS = int(os.getenv("NEAR_EXPIRY_CHECK_INTERVAL_SECONDS", "14400"))  # default: 4 hours


@contextmanager
def background_session() -> Iterator:
    session = SessionLocal()
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


def start_expiry_monitor(interval: int) -> None:
    """Spawn a background worker that recalculates near-expiry flags."""

    def _worker() -> None:
        logger.info("Starting expiry monitor with %s second interval", interval)
        while True:
            try:
                with background_session() as session:
                    flag_near_expiry_batches(session, commit=False)
            except Exception:  # pragma: no cover - defensive logging
                logger.exception("Error while running expiry monitor")
            time.sleep(interval)

    thread = threading.Thread(target=_worker, name="expiry-monitor", daemon=True)
    thread.start()


def create_app() -> FastAPI:
    app = FastAPI(title="Medicine Catalog API", version="1.0.0")

    app.include_router(api_router)

    @app.on_event("startup")
    def _startup() -> None:
        init_db()
        with background_session() as session:
            flag_near_expiry_batches(session, commit=False)
        start_expiry_monitor(CHECK_INTERVAL_SECONDS)
        # Warm cache to prime dependencies
        get_catalog_cache()

    @app.get("/health", response_model=StatusResponse, tags=["system"])
    def healthcheck() -> StatusResponse:
        return StatusResponse(detail="ok")

    return app


app = create_app()
