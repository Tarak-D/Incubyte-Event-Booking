import pytest

from app.cli import seed_admin
from app.core.config import get_settings


def test_admin_seed_requires_environment_credentials(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.delenv("ADMIN_SEED_EMAIL", raising=False)
    monkeypatch.delenv("ADMIN_SEED_PASSWORD", raising=False)
    get_settings.cache_clear()
    try:
        with pytest.raises(
            SystemExit,
            match="Set ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD",
        ):
            seed_admin()
    finally:
        get_settings.cache_clear()
