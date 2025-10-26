import os
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[1]
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

os.environ.setdefault("APP_ENV", "test")
os.environ.setdefault("SKIP_BUCKET_INIT", "true")

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


def test_health_endpoint_returns_status_payload() -> None:
    client = TestClient(app)
    response = client.get("/health")

    assert response.status_code == 200
    payload = response.json()

    assert "app" in payload
    assert "postgres" in payload
    assert "redis" in payload
    assert "minio" in payload

    assert payload["app"]["status"] == "ok"
