from collections.abc import Iterator
from uuid import uuid4

import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import delete, select

from app.api.dependencies import get_current_user, require_roles
from app.core.exceptions import ApiError, api_error_handler
from app.core.identity import normalize_email
from app.core.security import create_access_token, hash_password, verify_password
from app.db.session import SessionLocal
from app.models.user import User, UserRole
from app.schemas.auth import UserResponse


@pytest.fixture
def cleanup_users() -> Iterator[list[str]]:
    emails: list[str] = []
    yield emails
    if emails:
        with SessionLocal.begin() as session:
            normalized_emails = [normalize_email(email) for email in emails]
            session.execute(delete(User).where(User.email.in_(normalized_emails)))


@pytest.fixture
def protected_client() -> Iterator[TestClient]:
    protected_app = FastAPI()
    protected_app.add_exception_handler(ApiError, api_error_handler)

    @protected_app.get("/customer")
    def customer_resource(
        user: User = Depends(require_roles(UserRole.CUSTOMER)),
    ) -> dict[str, str]:
        return {"role": user.role.value}

    @protected_app.get("/admin")
    def admin_resource(
        user: User = Depends(require_roles(UserRole.ADMIN)),
    ) -> dict[str, str]:
        return {"role": user.role.value}

    with TestClient(protected_app) as test_client:
        yield test_client


def test_registration_creates_normalized_customer_without_exposing_hash(
    client: TestClient,
    cleanup_users: list[str],
) -> None:
    email = f"Phase2-{uuid4().hex}@Example.COM"
    normalized_email = email.casefold()
    cleanup_users.append(normalized_email)

    response = client.post(
        "/api/auth/register",
        json={
            "name": "  Alex Smith  ",
            "email": email,
            "password": "Secure-password-123",
        },
    )

    assert response.status_code == 201
    body = response.json()
    user = UserResponse.model_validate(body)
    assert user.name == "Alex Smith"
    assert user.email == normalized_email
    assert user.role == UserRole.CUSTOMER
    assert "password" not in body
    assert "password_hash" not in body

    with SessionLocal() as session:
        stored_user = session.scalar(select(User).where(User.email == normalized_email))

    assert stored_user is not None
    assert stored_user.role == UserRole.CUSTOMER
    assert verify_password("Secure-password-123", stored_user.password_hash)


def test_duplicate_registration_is_case_insensitive(
    client: TestClient,
    cleanup_users: list[str],
) -> None:
    email = f"Duplicate-{uuid4().hex}@Example.COM"
    cleanup_users.append(email.casefold())
    payload = {
        "name": "Alex Smith",
        "email": email,
        "password": "Secure-password-123",
    }

    first_response = client.post("/api/auth/register", json=payload)
    duplicate_response = client.post(
        "/api/auth/register",
        json={**payload, "email": email.swapcase()},
    )

    assert first_response.status_code == 201
    assert duplicate_response.status_code == 409
    assert duplicate_response.json()["error"]["code"] == "DUPLICATE_EMAIL"


def test_public_registration_rejects_admin_role(
    client: TestClient,
    cleanup_users: list[str],
) -> None:
    email = f"Role-{uuid4().hex}@example.com"
    cleanup_users.append(email)

    response = client.post(
        "/api/auth/register",
        json={
            "name": "Alex Smith",
            "email": email,
            "password": "Secure-password-123",
            "role": "ADMIN",
        },
    )

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"


def test_registration_rejects_short_password(client: TestClient) -> None:
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Alex Smith",
            "email": f"Short-{uuid4().hex}@example.com",
            "password": "short",
        },
    )

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"


def test_login_rejects_invalid_credentials(
    client: TestClient,
    cleanup_users: list[str],
) -> None:
    email = f"Invalid-{uuid4().hex}@example.com"
    cleanup_users.append(email)
    client.post(
        "/api/auth/register",
        json={
            "name": "Alex Smith",
            "email": email,
            "password": "Secure-password-123",
        },
    )

    response = client.post(
        "/api/auth/login",
        json={"email": email, "password": "Wrong-password-123"},
    )

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "INVALID_CREDENTIALS"


def test_login_returns_valid_access_token(
    client: TestClient,
    cleanup_users: list[str],
) -> None:
    email = f"Login-{uuid4().hex}@example.com"
    cleanup_users.append(email)
    client.post(
        "/api/auth/register",
        json={
            "name": "Alex Smith",
            "email": email,
            "password": "Secure-password-123",
        },
    )

    response = client.post(
        "/api/auth/login",
        json={"email": email.upper(), "password": "Secure-password-123"},
    )

    assert response.status_code == 200
    assert response.json()["token_type"] == "bearer"
    assert response.json()["role"] == "CUSTOMER"
    token = response.json()["access_token"]
    assert token


def test_get_me_returns_authenticated_user_fields_without_password_hash(
    client: TestClient,
    cleanup_users: list[str],
) -> None:
    email = f"Profile-{uuid4().hex}@example.com"
    cleanup_users.append(email)
    registration = client.post(
        "/api/auth/register",
        json={
            "name": "Registered Customer",
            "email": email,
            "password": "Secure-password-123",
        },
    )
    assert registration.status_code == 201

    login = client.post(
        "/api/auth/login",
        json={"email": email, "password": "Secure-password-123"},
    )
    assert login.status_code == 200

    response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {login.json()['access_token']}"},
    )

    assert response.status_code == 200
    body = response.json()
    registered_user = registration.json()
    assert set(body) == {"id", "name", "email", "role", "created_at"}
    assert body == {
        "id": registered_user["id"],
        "name": "Registered Customer",
        "email": email.casefold(),
        "role": "CUSTOMER",
        "created_at": registered_user["created_at"],
    }
    assert "password" not in body
    assert "password_hash" not in body


def test_get_me_requires_authentication(client: TestClient) -> None:
    response = client.get("/api/auth/me")

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "UNAUTHENTICATED"


def test_get_me_rejects_invalid_access_token(client: TestClient) -> None:
    response = client.get(
        "/api/auth/me",
        headers={"Authorization": "Bearer invalid.token.value"},
    )

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "INVALID_TOKEN"


def test_token_validation_and_role_authorization(
    protected_client: TestClient,
    cleanup_users: list[str],
) -> None:
    customer_email = f"Customer-{uuid4().hex}@example.com"
    admin_email = f"Admin-{uuid4().hex}@example.com"
    cleanup_users.extend([customer_email, admin_email])
    with SessionLocal.begin() as session:
        customer = User(
            name="Customer",
            email=customer_email,
            password_hash=hash_password("Customer-password-123"),
            role=UserRole.CUSTOMER,
        )
        admin = User(
            name="Admin",
            email=admin_email,
            password_hash=hash_password("Admin-password-123"),
            role=UserRole.ADMIN,
        )
        session.add_all([customer, admin])
        session.flush()
        customer_id = customer.id
        admin_id = admin.id

    customer_token = create_access_token(customer_id)
    admin_token = create_access_token(admin_id)

    assert protected_client.get("/customer").status_code == 401
    assert protected_client.get(
        "/customer",
        headers={"Authorization": f"Bearer {customer_token}"},
    ).json() == {"role": "CUSTOMER"}
    assert protected_client.get(
        "/admin",
        headers={"Authorization": f"Bearer {customer_token}"},
    ).status_code == 403
    assert protected_client.get(
        "/admin",
        headers={"Authorization": f"Bearer {admin_token}"},
    ).json() == {"role": "ADMIN"}
    assert protected_client.get(
        "/customer",
        headers={"Authorization": "Bearer invalid.token.value"},
    ).status_code == 401


def test_admin_seed_reads_environment_credentials_and_is_idempotent(
    monkeypatch: pytest.MonkeyPatch,
    cleanup_users: list[str],
    capsys: pytest.CaptureFixture[str],
) -> None:
    from app.cli import seed_admin
    from app.core.config import get_settings

    email = f"Seed-{uuid4().hex}@Example.COM"
    normalized_email = email.casefold()
    password = "Environment-seed-password-123"
    cleanup_users.append(normalized_email)
    monkeypatch.setenv("ADMIN_SEED_EMAIL", email)
    monkeypatch.setenv("ADMIN_SEED_PASSWORD", password)
    get_settings.cache_clear()
    try:
        seed_admin()
        seed_admin()
    finally:
        get_settings.cache_clear()

    with SessionLocal() as session:
        user = session.scalar(select(User).where(User.email == normalized_email))

    assert user is not None
    assert user.role == UserRole.ADMIN
    assert verify_password(password, user.password_hash)
    output = capsys.readouterr().out
    assert "Admin seed account created." in output
    assert "already exists" in output


def test_admin_seed_refuses_to_promote_customer(
    monkeypatch: pytest.MonkeyPatch,
    cleanup_users: list[str],
) -> None:
    from app.cli import seed_admin
    from app.core.config import get_settings

    email = f"Customer-{uuid4().hex}@example.com"
    cleanup_users.append(email)
    with SessionLocal.begin() as session:
        session.add(
            User(
                name="Customer",
                email=email,
                password_hash=hash_password("Customer-password-123"),
                role=UserRole.CUSTOMER,
            )
        )

    monkeypatch.setenv("ADMIN_SEED_EMAIL", email)
    monkeypatch.setenv("ADMIN_SEED_PASSWORD", "Environment-seed-password-123")
    get_settings.cache_clear()
    try:
        with pytest.raises(SystemExit, match="refusing to promote"):
            seed_admin()
    finally:
        get_settings.cache_clear()
