import ipaddress
import socket
from urllib.parse import urlparse

import httpx


class AuditError(ValueError):
    pass


def validate_url(url):
    p = urlparse(url)
    if p.scheme not in ("http", "https") or not p.hostname or p.username or p.password:
        raise AuditError("Only credential-free http/https URLs are allowed.")
    try:
        ips = {
            ipaddress.ip_address(x[4][0])
            for x in socket.getaddrinfo(
                p.hostname,
                p.port or (443 if p.scheme == "https" else 80),
                type=socket.SOCK_STREAM,
            )
        }
    except Exception:
        raise AuditError("Could not resolve this host.") from None
    if not ips or any(not ip.is_global for ip in ips):
        raise AuditError(
            "Private, loopback, link-local and reserved addresses are blocked."
        )
    return url


def safe_get(url):
    current = validate_url(url)
    for _ in range(5):
        validate_url(current)
        with httpx.Client(
            timeout=12,
            follow_redirects=False,
            headers={"User-Agent": "SiteDuelAudit/1.0"},
        ) as client:
            response = client.send(client.build_request("GET", current), stream=True)
            if response.status_code in (301, 302, 303, 307, 308):
                from urllib.parse import urljoin

                dest = response.headers.get("location")
                response.close()
                if not dest:
                    break
                current = urljoin(current, dest)
                continue
            chunks = []
            total = 0
            for chunk in response.iter_bytes():
                total += len(chunk)
                if total > 2_000_000:
                    response.close()
                    raise AuditError("Response exceeds 2 MB safety limit.")
                chunks.append(chunk)
            response.close()
            return response, b"".join(chunks), current
    raise AuditError("Redirect limit exceeded.")
