from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import SQLAlchemyError


@pytest.fixture
def client(monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    from app import main

    monkeypatch.setattr(main, "check_database_connection", lambda: None)
    with TestClient(main.app) as test_client:
        yield test_client


def test_health_reports_database_connected_when_probe_succeeds(client: TestClient) -> None:
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "connected"}


def test_health_reports_service_unavailable_when_database_probe_fails(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    from app import main

    def fail_probe() -> None:
        raise SQLAlchemyError("database is unavailable")

    monkeypatch.setattr(main, "check_database_connection", fail_probe)

    response = client.get("/health")

    assert response.status_code == 503
    assert response.json() == {"detail": "Database unavailable"}
