import pytest

from .audit import AuditError, validate_url


@pytest.mark.parametrize(
    "url",
    [
        "file:///etc/passwd",
        "http://127.0.0.1",
        "http://localhost",
        "https://user:pass@example.com",
        "ftp://example.com",
    ],
)
def test_reject_unsafe_urls(url):
    with pytest.raises(AuditError):
        validate_url(url)


def test_reject_private_ip():
    with pytest.raises(AuditError):
        validate_url("http://192.168.1.1")
