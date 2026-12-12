import os

import pytest
from sqlalchemy.engine import make_url

TEST_HOST = "127.0.0.1"
TEST_PORT = 55432
TEST_DATABASE = "eventra_seat_test"
TEST_USER = "eventra_seat_test"

test_database_url = os.environ.get("TEST_DATABASE_URL")
if not test_database_url:
    raise pytest.UsageError(
        "Integration tests require TEST_DATABASE_URL for the isolated test database."
    )

database_url = make_url(test_database_url)
if (
    database_url.drivername != "postgresql+psycopg"
    or database_url.host != TEST_HOST
    or database_url.port != TEST_PORT
    or database_url.database != TEST_DATABASE
    or database_url.username != TEST_USER
):
    raise pytest.UsageError(
        "Integration tests must target the isolated eventra_seat_test database "
        "as eventra_seat_test on 127.0.0.1:55432."
    )

os.environ["DATABASE_URL"] = test_database_url
