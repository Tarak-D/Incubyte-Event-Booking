from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.identity import normalize_email
from app.core.security import hash_password, validate_password_strength
from app.models.user import User, UserRole


def create_customer(
    session: Session,
    name: str,
    email: str,
    password: str,
) -> User:
    user = User(
        name=name,
        email=normalize_email(email),
        password_hash=hash_password(password),
        role=UserRole.CUSTOMER,
    )
    session.add(user)
    session.flush()
    return user


def bootstrap_admin(
    session: Session,
    email: str,
    password: str,
) -> bool:
    validate_password_strength(password)
    normalized_email = normalize_email(email)
    existing_user = session.scalar(select(User).where(User.email == normalized_email))
    if existing_user is not None:
        if existing_user.role != UserRole.ADMIN:
            raise ValueError(
                "The configured admin email belongs to a non-admin account; "
                "refusing to promote it."
            )
        return False

    admin = User(
        name="Admin",
        email=normalized_email,
        password_hash=hash_password(password),
        role=UserRole.ADMIN,
    )
    session.add(admin)
    session.flush()
    return True


def is_email_unique_violation(error: IntegrityError) -> bool:
    original_error = getattr(error, "orig", None)
    diagnostic = getattr(original_error, "diag", None)
    return getattr(diagnostic, "constraint_name", None) == "uq_users_email"
