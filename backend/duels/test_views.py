import os
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
import django
django.setup()

import pytest
from unittest.mock import patch
from rest_framework.test import APIClient
from django.conf import settings
from duels.throttles import DuelCreateThrottle


def audit_payload(url, score):
    rounds = [{"name": name, "score": score, "findings": []} for name in ["Performance", "SEO", "Security", "Mobile & Access", "Tech & Trust"]]
    return {"url": url, "score": score, "rounds": rounds, "findings": [], "metrics": {"status": 200, "response_ms": 100, "bytes": 1000}, "psi": {"available": False}}


@pytest.mark.parametrize("scores,winner,margin", [
    ((80, 70, 90), "THIRD", 10), ((90, 80, 70), "YOU", 10),
    ((80, 80, 65), "DRAW", 0), ((60, 85, 85), "DRAW", 0),
])
def test_duel_pipeline_winner_margin_and_three_site_contract(scores, winner, margin):
    sites = ["https://one.example", "https://two.example", "https://three.example"]
    with patch("duels.views.audit", side_effect=[audit_payload(sites[i], score) for i, score in enumerate(scores)]), patch("duels.views.Duel.objects.create") as create:
        response = APIClient().post("/api/duels/", {"you": sites[0], "rival": sites[1], "third": sites[2]}, format="json")
    assert response.status_code == 200
    assert response.data["winner"] == winner
    assert response.data["margin"] == margin
    assert response.data["third"]["score"] == scores[2]
    assert response.data["slug"]
    create.assert_called_once()


def test_two_site_api_contract_and_no_third():
    sites = ["https://one.example", "https://two.example"]
    with patch("duels.views.audit", side_effect=[audit_payload(sites[0], 75), audit_payload(sites[1], 64)]), patch("duels.views.Duel.objects.create") as create:
        response = APIClient().post("/api/duels/", {"you": sites[0], "rival": sites[1]}, format="json")
    assert response.status_code == 200
    assert response.data["winner"] == "YOU"
    assert response.data["third"] is None
    assert set(response.data) >= {"slug", "you", "rival", "third", "winner", "margin", "methodology"}
    create.assert_called_once()


@pytest.mark.parametrize("payload", [{}, {"you": "https://one.example"}, {"rival": "https://two.example"}])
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
    with patch("duels.views.audit", side_effect=[audit_payload(url, 80), audit_payload(url, 80)]), patch("duels.views.Duel.objects.create") as create:
        response = APIClient().post("/api/duels/", {"you": url, "rival": url}, format="json")
    assert response.status_code == 200
    assert response.data["winner"] == "DRAW"
    create.assert_called_once()
