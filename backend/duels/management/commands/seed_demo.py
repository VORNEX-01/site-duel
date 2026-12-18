from django.core.management.base import BaseCommand

from duels.models import Duel
from duels.services.audit import audit

SHOWCASES = [
    ("showcase-example-google", "https://example.com", "https://www.google.com"),
    ("showcase-github-gitlab", "https://github.com", "https://gitlab.com"),
    (
        "showcase-wikipedia-duckduckgo",
        "https://www.wikipedia.org",
        "https://duckduckgo.com",
    ),
]


class Command(BaseCommand):
    help = "Seed three real, idempotent public website showcase duels."

    def handle(self, *args, **kwargs):
        for slug, you_url, rival_url in SHOWCASES:
            if Duel.objects.filter(slug=slug).exists():
                self.stdout.write(f"{slug}: already seeded")
                continue
            a = audit(you_url)
            b = audit(rival_url)
            winner = (
                "YOU"
                if a["score"] > b["score"]
                else "RIVAL"
                if b["score"] > a["score"]
                else "DRAW"
            )
            payload = {
                "slug": slug,
                "you": a,
                "rival": b,
                "third": None,
                "winner": winner,
                "margin": abs(a["score"] - b["score"]),
                "methodology": "Live baseline audit of public sites. PSI data is included only when available.",
            }
            Duel.objects.create(
                slug=slug,
                you_url=you_url,
                rival_url=rival_url,
                you_score=a["score"],
                rival_score=b["score"],
                payload=payload,
                is_public=True,
            )
            self.stdout.write(
                self.style.SUCCESS(f"{slug}: {a['score']} vs {b['score']} / {winner}")
            )
