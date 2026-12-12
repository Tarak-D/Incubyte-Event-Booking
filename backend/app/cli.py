import argparse

from app.core.config import get_settings
from app.core.identity import normalize_email
from app.db.session import SessionLocal
from app.services.auth_service import bootstrap_admin


def seed_admin() -> None:
    settings = get_settings()
    if settings.admin_seed_email is None or settings.admin_seed_password is None:
        raise SystemExit(
            "Set ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD in the environment "
            "before running the admin seed command."
        )

    email = normalize_email(str(settings.admin_seed_email))
    password = settings.admin_seed_password.get_secret_value()
    if not password:
        raise SystemExit("ADMIN_SEED_PASSWORD must not be empty.")

    try:
        with SessionLocal.begin() as session:
            created = bootstrap_admin(session, email, password)
    except ValueError as error:
        raise SystemExit(str(error)) from error

    if created:
        print("Admin seed account created.")
    else:
        print("Admin seed account already exists; no changes made.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Eventra backend utilities.")
    subparsers = parser.add_subparsers(dest="command", required=True)
    subparsers.add_parser("seed-admin", help="Create the configured admin account.")
    arguments = parser.parse_args()

    if arguments.command == "seed-admin":
        seed_admin()


if __name__ == "__main__":
    main()
