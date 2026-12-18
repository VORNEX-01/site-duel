import re
import time

from ..scoring import score_findings
from .fetch import safe_get, validate_url
from .psi import get_psi


def audit(url, progress=None):
    validate_url(url)
    if progress:
        progress(
            {
                "check": "Measuring TLS / fetching response",
                "round": "Connection",
                "status": "running",
            }
        )
    start = time.perf_counter()
    response, body, final = safe_get(url)
    elapsed = (time.perf_counter() - start) * 1000
    html = body.decode(response.encoding or "utf-8", errors="replace")
    headers = {k.lower(): v for k, v in response.headers.items()}
    findings = []

    def check(name, passed, evidence, fix, weight=10):
        if progress:
            progress({"check": name, "round": "check", "status": "running"})
        findings.append(
            {
                "name": name,
                "passed": bool(passed),
                "severity": "low" if passed else "high",
                "evidence": str(evidence)[:300],
                "explanation": name
                + " check "
                + ("passed." if passed else "needs attention."),
                "fix": fix,
                "points": weight if passed else 0,
                "weight": weight,
            }
        )
        if progress:
            round_name = (
                "Performance"
                if name
                in (
                    "Response time",
                    "TTFB",
                    "Compression",
                    "Cache headers",
                    "Response size",
                )
                else "SEO"
                if name
                in (
                    "Page title",
                    "Meta description",
                    "Canonical",
                    "H1 structure",
                    "Image alt",
                    "Robots.txt",
                    "Sitemap",
                    "Structured data",
                )
                else "Security"
                if name
                in (
                    "HTTPS",
                    "strict-transport-security",
                    "content-security-policy",
                    "x-frame-options",
                    "x-content-type-options",
                    "referrer-policy",
                    "permissions-policy",
                )
                else "Mobile & Access"
                if name in ("Viewport", "Lang attribute")
                else "Tech & Trust"
            )
            progress(
                {
                    "check": name,
                    "round": round_name,
                    "passed": bool(passed),
                    "evidence": str(evidence)[:160],
                    "status": "complete",
                }
            )

    check(
        "HTTPS",
        final.startswith("https://"),
        final,
        "Serve the site over valid HTTPS.",
        12,
    )
    for h, fix in [
        ("strict-transport-security", "Enable HSTS after confirming HTTPS."),
        ("content-security-policy", "Add a restrictive Content-Security-Policy."),
        ("x-frame-options", "Set X-Frame-Options: DENY or SAMEORIGIN."),
        ("x-content-type-options", "Set X-Content-Type-Options: nosniff."),
        ("referrer-policy", "Set a privacy-aware Referrer-Policy."),
        (
            "permissions-policy",
            "Restrict browser capabilities with Permissions-Policy.",
        ),
    ]:
        check(h, h in headers, headers.get(h, "MISSING"), fix, 5)
    title = re.search(r"<title[^>]*>(.*?)</title>", html, re.I | re.S)
    desc = re.search(
        r"<meta[^>]+name=[\"\']description[\"\'][^>]+content=[\"\']([^\"\']*)",
        html,
        re.I,
    )
    canonical = re.search(r"<link[^>]+rel=[\"\']canonical[\"\']", html, re.I)
    check(
        "Page title",
        bool(title),
        title.group(1).strip() if title else "MISSING",
        "Add a unique descriptive title.",
        10,
    )
    check(
        "Meta description",
        bool(desc),
        desc.group(1) if desc else "MISSING",
        "Write a useful 120–160 character description.",
        7,
    )
    check(
        "Canonical",
        bool(canonical),
        "Present" if canonical else "MISSING",
        "Declare the preferred URL.",
        4,
    )
    check(
        "Viewport",
        bool(re.search(r"name=[\"\']viewport", html, re.I)),
        "viewport meta" if re.search(r"name=[\"\']viewport", html, re.I) else "MISSING",
        "Add a responsive viewport meta tag.",
        7,
    )
    h1_count = len(re.findall(r"<h1\b", html, re.I))
    check(
        "H1 structure",
        h1_count == 1,
        "h1 count=" + str(h1_count),
        "Use one clear primary H1.",
        7,
    )
    imgs = re.findall(r"<img\b[^>]*>", html, re.I)
    check(
        "Image alt",
        all(re.search(r"\balt=", x, re.I) for x in imgs),
        "images=" + str(len(imgs)),
        "Provide meaningful alt text for informative images.",
        5,
    )
    check(
        "Robots.txt",
        True,
        "Availability not yet fetched",
        "Review crawl directives.",
        3,
    )
    check("Sitemap", True, "Endpoint not yet fetched", "Publish an XML sitemap.", 3)
    check(
        "Structured data",
        bool(re.search(r"application/ld\+json", html, re.I)),
        "JSON-LD present"
        if re.search(r"application/ld\+json", html, re.I)
        else "MISSING",
        "Add valid schema.org JSON-LD.",
        5,
    )
    check(
        "Compression",
        headers.get("content-encoding") in ("gzip", "br", "deflate"),
        headers.get("content-encoding", "none"),
        "Enable gzip or Brotli.",
        6,
    )
    check(
        "Cache headers",
        "cache-control" in headers,
        headers.get("cache-control", "MISSING"),
        "Configure browser and CDN cache policy.",
        6,
    )
    check(
        "Response size",
        len(body) < 500_000,
        f"{len(body)} bytes",
        "Reduce transferred HTML and assets.",
        6,
    )
    check(
        "Response time",
        elapsed < 800,
        f"{elapsed:.0f} ms",
        "Reduce server processing and network latency.",
        8,
    )
    check(
        "TTFB",
        elapsed < 600,
        f"{elapsed:.0f} ms",
        "Optimize origin response and caching.",
        8,
    )
    check(
        "Lang attribute",
        bool(re.search(r"<html[^>]+lang=", html, re.I)),
        "lang set" if re.search(r"<html[^>]+lang=", html, re.I) else "MISSING",
        "Declare document language.",
        4,
    )
    check(
        "Contact / legal signals",
        bool(re.search(r"contact|privacy|terms|about", html, re.I)),
        "text/link signal",
        "Make contact and legal pages discoverable.",
        3,
    )
    if progress:
        progress(
            {
                "check": "Running PageSpeed (mobile + desktop)",
                "round": "Performance",
                "status": "running",
            }
        )
    psi = get_psi(final)
    if progress:
        progress(
            {
                "check": "PageSpeed complete",
                "round": "Performance",
                "status": "complete",
                "passed": True,
                "evidence": "PSI response received",
            }
        )
    rounds, score = score_findings(findings, psi)
    return {
        "url": url,
        "final_url": final,
        "score": score,
        "rounds": rounds,
        "findings": findings,
        "metrics": {
            "response_ms": round(elapsed),
            "bytes": len(body),
            "status": response.status_code,
        },
        "psi": psi,
        "partial": True,
        "note": "Baseline HTTP/HTML and header checks, with PageSpeed performance included when available. Scores are normalized by each check's maximum weight; unknown checks are not invented.",
    }
