import socket
from unittest.mock import patch

import pytest

from duels.audit import AuditError, audit, safe_get, validate_url


@pytest.mark.parametrize(
    "url",
    [
        "file:///etc/passwd",
        "ftp://example.com",
        "http://localhost",
        "http://127.0.0.1",
        "http://10.0.0.1",
        "http://192.168.1.1",
        "http://169.254.169.254/latest/meta-data/",
        "http://[::1]/",
        "https://user:pass@example.com",
        "javascript:alert(1)",
        "//example.com",
    ],
)
def test_url_validation_rejects_non_http_credentials_and_private_targets(url):
    with pytest.raises(AuditError):
        validate_url(url)


def test_url_validation_accepts_public_dns_and_ipv4():
    with patch(
        "duels.services.audit.fetch.socket.getaddrinfo",
        return_value=[(None, None, None, None, ("93.184.216.34", 443))],
    ):
        assert validate_url("https://example.com/path") == "https://example.com/path"
        assert validate_url("https://93.184.216.34/") == "https://93.184.216.34/"


@pytest.mark.parametrize(
    "address",
    [
        "127.0.0.1",
        "10.0.0.1",
        "172.16.0.2",
        "192.168.1.5",
        "169.254.169.254",
        "::1",
        "fc00::1",
        "fe80::1",
    ],
)
def test_ssrf_blocks_private_loopback_link_local_and_reserved_dns_results(address):
    with (
        patch(
            "duels.services.audit.fetch.socket.getaddrinfo",
            return_value=[(None, None, None, None, (address, 80))],
        ),
        pytest.raises(AuditError),
    ):
        validate_url("http://host.test/")


def test_ssrf_rejects_mixed_public_and_private_dns_answers():
    answers = [
        (None, None, None, None, ("93.184.216.34", 80)),
        (None, None, None, None, ("127.0.0.1", 80)),
    ]
    with patch("duels.services.audit.fetch.socket.getaddrinfo", return_value=answers):
        with pytest.raises(AuditError):
            validate_url("http://mixed.test/")


def test_dns_resolution_failure_is_safe_error():
    with (
        patch(
            "duels.services.audit.fetch.socket.getaddrinfo", side_effect=socket.gaierror
        ),
        pytest.raises(AuditError, match="resolve"),
    ):
        validate_url("https://missing.invalid")


def test_redirect_to_private_ip_is_revalidated_before_following():
    class RedirectResponse:
        status_code = 302
        headers = {"location": "http://127.0.0.1/admin"}

        def close(self):
            pass

    class FakeClient:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def build_request(self, *args, **kwargs):
            return object()

        def send(self, *args, **kwargs):
            return RedirectResponse()

    with (
        patch(
            "duels.services.audit.fetch.validate_url",
            side_effect=[
                "https://public.test",
                "https://public.test",
                AuditError("blocked private redirect"),
            ],
        ),
        patch("duels.services.audit.fetch.httpx.Client", return_value=FakeClient()),
    ):
        with pytest.raises(AuditError, match="blocked private redirect"):
            safe_get("https://public.test")


def test_scoring_is_normalized_and_returns_evidence():
    class Response:
        status_code = 200
        encoding = "utf-8"
        headers = {
            "content-type": "text/html",
            "cache-control": "max-age=300",
            "content-encoding": "gzip",
        }

    html = b'<html lang="en"><head><title>Test</title><meta name="description" content="A test page"><meta name="viewport" content="width=device-width"></head><body><h1>Test</h1></body></html>'
    with (
        patch("duels.services.audit.runner.validate_url"),
        patch(
            "duels.services.audit.runner.safe_get",
            return_value=(Response(), html, "https://audit.test"),
        ),
        patch("duels.services.audit.runner.get_psi", return_value={"available": False}),
    ):
        result = audit("https://audit.test")
    assert 0 <= result["score"] <= 100
    assert len(result["rounds"]) == 5
    assert all(0 <= item["score"] <= 100 for item in result["rounds"])
    assert result["score"] == round(sum(item["score"] for item in result["rounds"]) / 5)
    assert all(
        {"evidence", "fix", "weight", "points"} <= finding.keys()
        for finding in result["findings"]
    )
    assert result["psi"]["available"] is False


def test_scoring_impact_changes_when_weighted_check_passes():
    class Response:
        status_code = 200
        encoding = "utf-8"
        headers = {
            "content-type": "text/html",
            "cache-control": "max-age=300",
            "content-encoding": "gzip",
            "strict-transport-security": "max-age=31536000",
            "content-security-policy": "default-src 'self'",
            "x-frame-options": "DENY",
            "x-content-type-options": "nosniff",
            "referrer-policy": "no-referrer",
            "permissions-policy": "camera=()",
        }

    html = b'<html lang="en"><head><title>Good</title><meta name="description" content="Description"><meta name="viewport" content="width=device-width"><link rel="canonical" href="https://audit.test"></head><body><h1>Heading</h1><a href="/privacy">Privacy</a></body></html>'
    with (
        patch("duels.services.audit.runner.validate_url"),
        patch(
            "duels.services.audit.runner.safe_get",
            return_value=(Response(), html, "https://audit.test"),
        ),
        patch("duels.services.audit.runner.get_psi", return_value={"available": False}),
    ):
        result = audit("https://audit.test")
    security = next(item for item in result["rounds"] if item["name"] == "Security")
    assert security["score"] == 100
    assert all(f["passed"] for f in security["findings"])


def test_impact_model_is_explicitly_scenario_not_actual_revenue():
    from pathlib import Path

    root = Path(__file__).resolve().parents[2]
    source = root.joinpath("frontend", "src", "lib.ts").read_text(encoding="utf-8")
    view = root.joinpath("frontend", "src", "SiteDuelView.tsx").read_text(
        encoding="utf-8"
    )
    assert "NOT A MEASURED REVENUE FORECAST" in view
    assert "revenueAtRisk" in source
    from duels.services.impact import revenue_at_risk, score_gain

    assert revenue_at_risk(12000, 85) == 10200
    assert score_gain(10, 40) == 5.0


def test_audit_pipeline_fetches_and_returns_final_url_and_status():
    class Response:
        status_code = 200
        encoding = "utf-8"
        headers = {"content-type": "text/html"}

    html = b"<html><head><title>Pipeline</title></head><body><h1>ok</h1></body></html>"
    with (
        patch("duels.services.audit.runner.validate_url"),
        patch(
            "duels.services.audit.runner.safe_get",
            return_value=(Response(), html, "https://final.test/"),
        ),
        patch("duels.services.audit.runner.get_psi", return_value={"available": False}),
    ):
        result = audit("https://initial.test/")
    assert result["final_url"] == "https://final.test/"
    assert result["metrics"]["status"] == 200
    assert result["metrics"]["bytes"] == len(html)
    assert result["partial"] is True


def test_dns_rebinding_second_resolution_is_blocked():
    public = [(None, None, None, None, ("93.184.216.34", 80))]
    with (
        patch(
            "duels.services.audit.fetch.socket.getaddrinfo",
            side_effect=[public, [(None, None, None, None, ("127.0.0.1", 80))]],
        ),
        pytest.raises(AuditError),
    ):
        safe_get("http://rebind.test")


def test_response_body_limit_rejects_over_two_megabytes():
    class FakeResponse:
        status_code = 200
        headers = {}

        def iter_bytes(self):
            yield b"x" * 2_000_001

        def close(self):
            pass

    class FakeClient:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def build_request(self, *args, **kwargs):
            return object()

        def send(self, *args, **kwargs):
            return FakeResponse()

    with (
        patch(
            "duels.services.audit.fetch.validate_url",
            return_value="https://public.test",
        ),
        patch("duels.services.audit.fetch.httpx.Client", return_value=FakeClient()),
    ):
        with pytest.raises(AuditError, match="2 MB"):
            safe_get("https://public.test")


def test_fetch_timeout_is_not_swallowed():
    import httpx

    class FakeClient:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def build_request(self, *args, **kwargs):
            return object()

        def send(self, *args, **kwargs):
            raise httpx.ReadTimeout("slow origin")

    with (
        patch(
            "duels.services.audit.fetch.validate_url",
            return_value="https://public.test",
        ),
        patch("duels.services.audit.fetch.httpx.Client", return_value=FakeClient()),
    ):
        with pytest.raises(httpx.ReadTimeout):
            safe_get("https://public.test")
