import ipaddress
import socket
from urllib.parse import urlparse

import httpx


def validate_public_url(url: str) -> str:
    """Allow only public HTTP/HTTPS websites."""

    url = url.strip()

    if not url:
        raise ValueError("Please enter a website URL.")

    if "://" not in url:
        url = "https://" + url

    parsed = urlparse(url)

    if parsed.scheme not in ("http", "https"):
        raise ValueError("Only HTTP and HTTPS URLs are supported.")

    if not parsed.hostname:
        raise ValueError("Please enter a valid website URL.")

    if parsed.username or parsed.password:
        raise ValueError("URLs containing credentials are not allowed.")

    hostname = parsed.hostname

    if hostname.lower() == "localhost":
        raise ValueError("Local websites cannot be scanned.")

    try:
        addresses = socket.getaddrinfo(
            hostname, None, type=socket.SOCK_STREAM
        )
    except socket.gaierror:
        raise ValueError("The website hostname could not be resolved.")

    if not addresses:
        raise ValueError("The website hostname could not be resolved.")

    for address in addresses:
        ip = ipaddress.ip_address(address[4][0])

        if not ip.is_global:
            raise ValueError(
                "Only publicly accessible websites can be scanned."
            )

    return url


def scan_website(url: str) -> dict:
    """Check basic HTTPS and HTTP security headers."""

    url = validate_public_url(url)

    try:
        # Do not follow redirects automatically: a redirect could
        # otherwise lead to a private or local network address.
        with httpx.Client(
            timeout=10.0,
            follow_redirects=False,
            trust_env=False,
        ) as client:
            response = client.get(
                url,
                headers={"User-Agent": "WebGuard-Security-Scanner/1.0"},
            )

    except httpx.TimeoutException:
        raise ValueError("The website took too long to respond.")
    except httpx.RequestError:
        raise ValueError("Could not connect to the website.")

    headers = {
        key.lower(): value
        for key, value in response.headers.items()
    }

    findings = []

    checks = [
        (
            "content-security-policy",
            "Missing Content Security Policy",
            "Medium",
            "Add a Content-Security-Policy header suited to your website."
        ),
        (
            "x-content-type-options",
            "Missing X-Content-Type-Options",
            "Low",
            "Set X-Content-Type-Options: nosniff."
        ),
        (
            "x-frame-options",
            "Missing clickjacking protection header",
            "Medium",
            "Set X-Frame-Options or an appropriate frame-ancestors CSP rule."
        ),
        (
            "referrer-policy",
            "Missing Referrer-Policy",
            "Low",
            "Configure a Referrer-Policy appropriate to your website."
        ),
    ]

    for header, title, severity, recommendation in checks:
        if header not in headers:
            findings.append({
                "title": title,
                "severity": severity,
                "description": (
                    f"The response did not include the {header} header."
                ),
                "recommendation": recommendation,
            })

    final_url = str(response.url)
    uses_https = urlparse(final_url).scheme == "https"

    if not uses_https:
        findings.append({
            "title": "Website is not using HTTPS",
            "severity": "High",
            "description": "The final URL uses unencrypted HTTP.",
            "recommendation": (
                "Configure HTTPS with a valid TLS certificate and "
                "redirect HTTP traffic to HTTPS."
            ),
        })

    if uses_https and "strict-transport-security" not in headers:
        findings.append({
            "title": "Missing HTTP Strict Transport Security",
            "severity": "Medium",
            "description": (
                "The HTTPS response did not include the "
                "Strict-Transport-Security header."
            ),
            "recommendation": (
                "Consider enabling HSTS after confirming HTTPS works "
                "correctly across the website."
            ),
        })

    return {
        "url": url,
        "final_url": final_url,
        "http_status": response.status_code,
        "https": uses_https,
        "findings_count": len(findings),
        "findings": findings,
        "note": (
            "This is a basic security-configuration check, not a "
            "complete vulnerability assessment."
        ),
    }
