def score_findings(findings, psi):
    rounds = []
    for category, items in [
        (
            "Performance",
            ["Response time", "TTFB", "Compression", "Cache headers", "Response size"],
        ),
        (
            "SEO",
            [
                "Page title",
                "Meta description",
                "Canonical",
                "H1 structure",
                "Image alt",
                "Robots.txt",
                "Sitemap",
                "Structured data",
            ],
        ),
        (
            "Security",
            [
                "HTTPS",
                "strict-transport-security",
                "content-security-policy",
                "x-frame-options",
                "x-content-type-options",
                "referrer-policy",
                "permissions-policy",
            ],
        ),
        ("Mobile & Access", ["Viewport", "Lang attribute"]),
        ("Tech & Trust", ["Contact / legal signals"]),
    ]:
        fs = [f for f in findings if f["name"] in items]
        earned = sum(f["points"] for f in fs)
        possible = sum(f["weight"] for f in fs)
        rounds.append(
            {
                "name": category,
                "score": round(earned / max(1, possible) * 100),
                "findings": fs,
            }
        )
    if psi.get("available"):
        perf = [
            x.get("scores", {}).get("performance")
            for x in psi.get("data", {}).values()
            if x.get("scores", {}).get("performance") is not None
        ]
        if perf:
            rounds[0]["baseline_score"] = rounds[0]["score"]
            rounds[0]["psi_performance"] = round(sum(perf) / len(perf))
            rounds[0]["score"] = round(
                (rounds[0]["score"] + rounds[0]["psi_performance"]) / 2
            )
            rounds[0]["psi_evidence"] = psi["data"]
    score = round(sum(item["score"] for item in rounds) / max(1, len(rounds)))
    return rounds, score
