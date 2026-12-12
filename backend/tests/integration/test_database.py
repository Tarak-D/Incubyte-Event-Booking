from sqlalchemy import text

from app.db.session import engine


def test_postgresql_connection_and_health_check(client) -> None:
    with engine.connect() as connection:
        result = connection.execute(text("SELECT 1")).scalar_one()

    response = client.get("/health")

    assert result == 1
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "connected"}
