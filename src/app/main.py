from __future__ import annotations

from fastapi import FastAPI

from .config import settings
from .database import Base, engine
from .routers import devices, events, notifications

app = FastAPI(title=settings.PROJECT_NAME)


@app.on_event("startup")
def on_startup() -> None:
    Base.metadata.create_all(bind=engine)


app.include_router(devices.router)
app.include_router(notifications.router)
app.include_router(events.router)
