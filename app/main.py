from __future__ import annotations

from fastapi import FastAPI

from app.api import admin, pharmacy
from app.database import init_db

init_db()

app = FastAPI(title="PharmaTry Order Workflow API")
app.include_router(pharmacy.router)
app.include_router(admin.router)


@app.get("/health", tags=["meta"])
def healthcheck() -> dict[str, str]:
    return {"status": "ok"}
