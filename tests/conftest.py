from __future__ import annotations

from collections.abc import Iterable
from pathlib import Path
from typing import Generator
import sys

import pytest
from fastapi.testclient import TestClient

# Ensure the app package is importable when tests run without installation
ROOT_DIR = Path(__file__).resolve().parents[1]
SRC_DIR = ROOT_DIR / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.deps import get_push_provider
from app.main import app
from app.services.push_provider import PushPayload

TEST_DATABASE_URL = "sqlite+pysqlite:///:memory:"

test_engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    future=True,
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(bind=test_engine, autocommit=False, autoflush=False, future=True)


class StubPushProvider:
    def __init__(self) -> None:
        self.sent_payloads: list[PushPayload] = []

    def send(self, payloads: Iterable[PushPayload]) -> None:
        for payload in payloads:
            self.sent_payloads.append(payload)


@pytest.fixture(scope="session", autouse=True)
def override_database() -> Generator[None, None, None]:
    Base.metadata.create_all(bind=test_engine)

    def _get_test_db() -> Generator[Session, None, None]:
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _get_test_db
    yield
    app.dependency_overrides.pop(get_db, None)
    Base.metadata.drop_all(bind=test_engine)


@pytest.fixture(autouse=True)
def reset_tables() -> Generator[None, None, None]:
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    yield


@pytest.fixture()
def push_provider() -> Generator[StubPushProvider, None, None]:
    provider = StubPushProvider()
    app.dependency_overrides[get_push_provider] = lambda: provider
    yield provider
    app.dependency_overrides.pop(get_push_provider, None)


@pytest.fixture()
def client(push_provider: StubPushProvider) -> Generator[TestClient, None, None]:
    with TestClient(app) as test_client:
        yield test_client
