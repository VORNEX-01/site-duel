import threading
from concurrent.futures import ThreadPoolExecutor

from django.db import close_old_connections

from ...models import AuditJob, Duel
from ..audit import AuditError, audit

_POOL = ThreadPoolExecutor(max_workers=3)


def start_job(job_id, body):
    _POOL.submit(run_job, job_id, body)


def run_job(job_id, body):
    close_old_connections()
    try:
        job = AuditJob.objects.get(pk=job_id)
        job.status = "running"
        job.save(update_fields=["status", "updated_at"])
        urls = [body.get("you", ""), body.get("rival", "")]
        if body.get("third"):
            urls.append(body["third"])
        if not all(urls):
            raise AuditError("Provide two valid website URLs.")
        lock = threading.Lock()

        def progress(side, event):
            with lock:
                job.refresh_from_db()
                current = list(job.progress)
                entry = {
                    "site": side,
                    "check": event.get("check", "check"),
                    "round": event.get("round", "audit"),
                    "status": event.get("status", "complete"),
                    "at": len(current) + 1,
                }
                if entry["status"] == "complete":
                    current = [
                        item
                        for item in current
                        if not (
                            item.get("site") == side and item.get("status") == "running"
                        )
                    ]
                current.append(entry)
                job.progress = current
                job.save(update_fields=["progress", "updated_at"])

        with ThreadPoolExecutor(max_workers=len(urls)) as pool:
            futures = [
                pool.submit(audit, url, lambda event, side=label: progress(side, event))
                for url, label in zip(urls, ["YOU", "RIVAL", "THIRD"], strict=False)
            ]
            audits = [future.result() for future in futures]
        a, b = audits[0], audits[1]
        c = audits[2] if len(audits) > 2 else None
        ranking = [("YOU", a["score"]), ("RIVAL", b["score"])] + (
            [("THIRD", c["score"])] if c else []
        )
        ordered = sorted((score for _, score in ranking), reverse=True)
        winner = (
            "DRAW"
            if ordered[0] == ordered[1]
            else next(name for name, score in ranking if score == ordered[0])
        )
        slug = __import__("secrets").token_urlsafe(8).replace("-", "").replace("_", "")
        payload = {
            "slug": slug,
            "you": a,
            "rival": b,
            "third": c,
            "winner": winner,
            "margin": ordered[0] - ordered[1],
            "share_url": f"https://site-duel.ethiodeploy.xyz/share/{slug}/",
            "methodology": "Normalized weighted HTML/header checks with PageSpeed performance where available.",
        }
        Duel.objects.create(
            slug=slug,
            you_url=urls[0],
            rival_url=urls[1],
            you_score=a["score"],
            rival_score=b["score"],
            payload=payload,
            is_public=bool(body.get("public", False)),
        )
        job.payload = payload
        job.status = "complete"
        job.save(update_fields=["payload", "status", "updated_at"])
    except Exception as exc:
        AuditJob.objects.filter(pk=job_id).update(status="failed", error=str(exc)[:500])
    finally:
        close_old_connections()
