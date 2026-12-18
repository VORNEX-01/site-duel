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
    rounds = [
        {"name": "Performance", "score": score, "findings": []},
        {"name": "SEO", "score": score, "findings": []},
        {"name": "Security", "score": score, "findings": []},
        {"name": "Mobile & Access", "score": score, "findings": []},
        {"name": "Tech & Trust", "score": score, "findings": []},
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
    ("scores", "expected_winner", "expected_margin"),
    [
        ((80, 70, 90), "THIRD", 10),
        ((90, 80, 70), "YOU", 10),
        ((80, 80, 65), "DRAW", 0),
    ],
)
def test_create_duel_supports_two_or_three_fighters(scores, expected_winner, expected_margin):
    sites = ["https://one.example", "https://two.example", "https://three.example"]
    with patch("duels.views.audit", side_effect=[audit_payload(sites[i], score) for i, score in enumerate(scores)]), \
         patch("duels.views.Duel.objects.create") as create:
        response = APIClient().post(
            "/api/duels/",
            {"you": sites[0], "rival": sites[1], "third": sites[2]},
            format="json",
        )
    assert response.status_code == 200
    assert response.data["winner"] == expected_winner
    assert response.data["margin"] == expected_margin
    assert response.data["third"]["score"] == scores[2]
    assert response.data["slug"]
    create.assert_called_once()


def test_create_duel_keeps_two_fighter_contract():
    sites = ["https://one.example", "https://two.example"]
    with patch("duels.views.audit", side_effect=[audit_payload(sites[0], 75), audit_payload(sites[1], 64)]), \
         patch("duels.views.Duel.objects.create") as create:
        response = APIClient().post(
            "/api/duels/",
            {"you": sites[0], "rival": sites[1]},
            format="json",
        )
    assert response.status_code == 200
    assert response.data["winner"] == "YOU"
    assert response.data["third"] is None
    create.assert_called_once()


def test_public_reads_and_expensive_duels_have_separate_limits():
    assert settings.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"]["anon"] == "300/hour"
    assert DuelCreateThrottle().get_rate() == "20/hour"
    assert DuelCreateThrottle.scope == "duel_create"
