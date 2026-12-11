from sqlalchemy.exc import SQLAlchemyError


def test_health_reports_database_connected_when_probe_succeeds(
    client,
    monkeypatch,
) -> None:
    from app import main

    monkeypatch.setattr(main, "check_database_connection", lambda: None)

    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "connected"}


def test_health_reports_service_unavailable_when_database_probe_fails(
    client,
    monkeypatch,
) -> None:
    from app import main

    def fail_probe() -> None:
        raise SQLAlchemyError("database is unavailable")

    monkeypatch.setattr(main, "check_database_connection", fail_probe)

    response = client.get("/health")

    assert response.status_code == 503
    assert response.json() == {"detail": "Database unavailable"}
