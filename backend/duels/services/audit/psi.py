import os
from concurrent.futures import ThreadPoolExecutor

import httpx


def get_psi(url):
    key = os.getenv("PSI_API_KEY")
    if not key:
        return {
            "available": False,
            "reason": "PSI_API_KEY is not configured; Core Web Vitals are unavailable, not estimated.",
        }

    def fetch_strategy(strategy):
        try:
            r = httpx.get(
                "https://www.googleapis.com/pagespeedonline/v5/runPagespeed",
                params={
                    "url": url,
                    "key": key,
                    "strategy": strategy,
                    "category": [
                        "performance",
                        "accessibility",
                        "seo",
                        "best-practices",
                    ],
                },
                timeout=httpx.Timeout(28.0, connect=8.0),
            )
            r.raise_for_status()
            j = r.json()
            lighthouse = j.get("lighthouseResult", {})
            audits = lighthouse.get("audits", {})
            cats = lighthouse.get("categories", {})
            result = {
                "scores": {
                    k: round(v.get("score", 0) * 100)
                    if v.get("score") is not None
                    else None
                    for k, v in cats.items()
                },
                "metrics": {
                    name: {
                        "value": audits.get(audit_id, {}).get("displayValue"),
                        "numeric": audits.get(audit_id, {}).get("numericValue"),
                        "unit": audits.get(audit_id, {}).get("numericUnit"),
                    }
                    for name, audit_id in [
                        ("LCP", "largest-contentful-paint"),
                        ("CLS", "cumulative-layout-shift"),
                        ("TBT", "total-blocking-time"),
                        ("INP", "interaction-to-next-paint"),
                        ("FCP", "first-contentful-paint"),
                    ]
                },
            }
            return strategy, result
        except Exception as e:
            return strategy, {"error": type(e).__name__ + ": PSI request failed"}

    with ThreadPoolExecutor(max_workers=2) as pool:
        data = dict(pool.map(fetch_strategy, ("mobile", "desktop")))
    return {"available": True, "data": data}
