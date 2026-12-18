import os

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
import django

django.setup()

from unittest.mock import patch

import pytest
from django.conf import settings
from rest_framework.test import APIClient

from duels.throttles import DuelCreateThrottle


def audit_payload(url, score):
    rounds = [
        {"name": name, "score": score, "findings": []}
        for name in [
            "Performance",
            "SEO",
            "Security",
            "Mobile & Access",
            "Tech & Trust",
        ]
    ]
    return {
        "url": url,
        "score": score,
        "rounds": rounds,
        "findings": [],
        "metrics": {"status": 200, "response_ms": 100, "bytes": 1000},
        "psi": {"available": False},
    }


@pytest.mark.parametrize(
    "scores,winner,margin",
    [
        ((80, 70, 90), "THIRD", 10),
        ((90, 80, 70), "YOU", 10),
        ((80, 80, 65), "DRAW", 0),
        ((60, 85, 85), "DRAW", 0),
    ],
)
def test_duel_pipeline_winner_margin_and_three_site_contract(scores, winner, margin):
    sites = ["https://one.example", "https://two.example", "https://three.example"]
    with (
        patch(
            "duels.views.audit",
            side_effect=[
                audit_payload(sites[i], score) for i, score in enumerate(scores)
            ],
        ),
        patch("duels.views.Duel.objects.create") as create,
    ):
        response = APIClient().post(
            "/api/duels/",
            {"you": sites[0], "rival": sites[1], "third": sites[2]},
            format="json",
        )
    assert response.status_code == 200
    assert response.data["winner"] == winner
    assert response.data["margin"] == margin
    assert response.data["third"]["score"] == scores[2]
    assert response.data["slug"]
    create.assert_called_once()


def test_two_site_api_contract_and_no_third():
    sites = ["https://one.example", "https://two.example"]
    with (
        patch(
            "duels.views.audit",
            side_effect=[audit_payload(sites[0], 75), audit_payload(sites[1], 64)],
        ),
        patch("duels.views.Duel.objects.create") as create,
    ):
        response = APIClient().post(
            "/api/duels/", {"you": sites[0], "rival": sites[1]}, format="json"
        )
    assert response.status_code == 200
    assert response.data["winner"] == "YOU"
    assert response.data["third"] is None
    assert set(response.data) >= {
        "slug",
        "you",
        "rival",
        "third",
        "winner",
        "margin",
        "methodology",
    }
    create.assert_called_once()


@pytest.mark.parametrize(
    "payload", [{}, {"you": "https://one.example"}, {"rival": "https://two.example"}]
)
def test_api_rejects_missing_fighter_urls(payload):
    assert APIClient().post("/api/duels/", payload, format="json").status_code == 400


def test_api_contract_health_and_leaderboard():
    client = APIClient()
    assert client.get("/health/").status_code == 200
    assert client.get("/health/").data == {"status": "ok", "service": "site-duel-api"}
    assert client.get("/api/leaderboard/").status_code == 200
    assert isinstance(client.get("/api/leaderboard/").data, list)


def test_public_reads_and_expensive_duels_have_separate_limits():
    assert settings.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"]["anon"] == "300/hour"
    assert DuelCreateThrottle().get_rate() == "20/hour"
    assert DuelCreateThrottle.scope == "duel_create"


def test_duplicate_urls_are_audited_as_submitted_contract():
    url = "https://same.example"
    with (
        patch(
            "duels.views.audit",
            side_effect=[audit_payload(url, 80), audit_payload(url, 80)],
        ),
        patch("duels.views.Duel.objects.create") as create,
    ):
        response = APIClient().post(
            "/api/duels/", {"you": url, "rival": url}, format="json"
        )
    assert response.status_code == 200
    assert response.data["winner"] == "DRAW"
    create.assert_called_once()


@pytest.mark.django_db(transaction=True)
def test_job_pipeline_persists_real_check_progress_and_completed_payload():
    from duels.jobs import run_job
    from duels.models import AuditJob, Duel

    job = AuditJob.objects.create(status="queued", payload={})

    def fake_audit(url, progress):
        progress(
            {
                "check": "TLS handshake",
                "round": "Security",
                "passed": True,
                "evidence": "https",
            }
        )
        progress(
            {
                "check": "H1 structure",
                "round": "SEO",
                "passed": False,
                "evidence": "missing",
            }
        )
        return audit_payload(url, 80 if "one" in url else 70)

    with patch("duels.services.jobs.runner.audit", side_effect=fake_audit):
        run_job(
            str(job.pk), {"you": "https://one.example", "rival": "https://two.example"}
        )
    job.refresh_from_db()
    assert job.status == "complete", job.error
    assert job.payload["winner"] == "YOU"
    assert len(job.progress) == 4
    assert all(item["status"] == "complete" for item in job.progress)
    assert Duel.objects.filter(slug=job.payload["slug"]).exists()


def test_job_pipeline_persists_failed_state(db):
    from duels.jobs import run_job
    from duels.models import AuditJob

    job = AuditJob.objects.create(status="queued", payload={})
    with patch(
        "duels.services.jobs.runner.audit",
        side_effect=RuntimeError("mock network failure"),
    ):
        run_job(
            str(job.pk), {"you": "https://one.example", "rival": "https://two.example"}
        )
    job.refresh_from_db()
    assert job.status == "failed"
    assert "mock network failure" in job.error


def test_job_creation_and_status_api_contract(db):
    from duels.models import AuditJob

    client = APIClient()
    with patch("duels.views.start_job") as start:
        response = client.post(
            "/api/jobs/",
            {"you": "https://one.example", "rival": "https://two.example"},
            format="json",
        )
    assert response.status_code == 202
    assert set(response.data) >= {"id", "status", "events_url", "poll_url"}
    start.assert_called_once()
    job = AuditJob.objects.get(pk=response.data["id"])
    status_response = client.get("/api/jobs/" + str(job.pk) + "/")
    assert status_response.status_code == 200
    assert status_response.data["status"] == "queued"
    assert status_response.data["progress"] == []


def test_unknown_route_returns_json_not_html():
    response = APIClient().get("/not-a-real-route/")
    assert response.status_code == 404
    assert response["Content-Type"].startswith("application/json")
    assert response.json()["detail"] == "Route not found."


def test_result_share_page_has_server_rendered_open_graph_and_twitter_meta(db):
    from duels.models import Duel

    payload = {
        "winner": "YOU",
        "margin": 12,
        "you": {"url": "https://one.example", "score": 82},
        "rival": {"url": "https://two.example", "score": 70},
    }
    Duel.objects.create(
        slug="meta-test-duel",
        you_url="https://one.example",
        rival_url="https://two.example",
        you_score=82,
        rival_score=70,
        payload=payload,
    )
    response = APIClient().get("/share/meta-test-duel/")
    assert response.status_code == 200
    html = response.content.decode()
    assert 'property="og:title"' in html
    assert 'property="og:image"' in html
    assert 'name="twitter:card" content="summary_large_image"' in html


def test_result_export_routes_generate_png_pdf_and_svg(db):
    from io import BytesIO

    from PIL import Image

    from duels.models import Duel

    payload = {
        "winner": "YOU",
        "margin": 12,
        "you": {"url": "https://one.example", "score": 82, "findings": []},
        "rival": {"url": "https://two.example", "score": 70, "findings": []},
    }
    Duel.objects.create(
        slug="export-test-duel",
        you_url="https://one.example",
        rival_url="https://two.example",
        you_score=82,
        rival_score=70,
        payload=payload,
    )
    client = APIClient()
    png = client.get("/api/duels/export-test-duel/og.png")
    assert png.status_code == 200 and png["Content-Type"] == "image/png"
    assert Image.open(BytesIO(png.content)).size == (1200, 630)
    pdf = client.get("/api/duels/export-test-duel/report.pdf")
    assert pdf.status_code == 200 and pdf.content.startswith(b"%PDF")
    svg = client.get("/api/duels/export-test-duel/badge.svg")
    assert svg.status_code == 200 and "<svg" in svg.content.decode()
