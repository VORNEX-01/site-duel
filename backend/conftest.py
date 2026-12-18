from pathlib import Path

import pytest


@pytest.fixture(scope="session", autouse=True)
def ensure_static_root():
    """Django collectstatic target exists in test runs; avoid noisy missing-dir warnings."""
    from django.conf import settings

    Path(settings.STATIC_ROOT).mkdir(parents=True, exist_ok=True)
