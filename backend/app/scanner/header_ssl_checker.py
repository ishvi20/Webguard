import socket
import ssl
from datetime import datetime, timezone
from urllib.parse import urlparse
import urllib.request

SECURITY_HEADERS = {
    "Content-Security-Policy": {
        "severity": "High",
        "tip": "Add a Content-Security-Policy header to restrict script and resource origins and reduce XSS risk.",
    },
    "Strict-Transport-Security": {
        "severity": "High",
        "tip": "Enable HSTS (e.g., max-age=31536000; includeSubDomains) to force HTTPS connections.",
    },
    "X-Frame-Options": {
        "severity": "Medium",
        "tip": "Set X-Frame-Options to DENY or SAMEORIGIN to help prevent clickjacking.",
    },
    "X-Content-Type-Options": {
        "severity": "Medium",
        "tip": "Set X-Content-Type-Options: nosniff to prevent MIME-type sniffing.",
    },
    "Referrer-Policy": {
        "severity": "Low",
        "tip": "Set Referrer-Policy (e.g., strict-origin-when-cross-origin) to limit referrer leakage.",
    },
    "Permissions-Policy": {
        "severity": "Low",
        "tip": "Define a Permissions-Policy header to restrict browser features like camera, microphone, and geolocation.",
    },
}


def check_security_headers_and_cookies(url: str) -> dict:
    findings = []
    score_deduction = 0
    weights = {"Critical": 25, "High": 15, "Medium": 10, "Low": 5, "Info": 0}

    req = urllib.request.Request(url, headers={"User-Agent": "WebGuard-Scanner/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            headers = {k.lower(): v for k, v in response.headers.items()}
            final_url = response.geturl()

            if not final_url.startswith("https://"):
                findings.append({
                    "category": "Transport",
                    "name": "Missing HTTPS Enforcement",
                    "severity": "High",
                    "status": "fail",
                    "detail": f"Final URL uses unencrypted HTTP: {final_url}",
                    "remediation": "Redirect all HTTP traffic to HTTPS with a valid TLS certificate.",
                })
                score_deduction += weights["High"]

            for header, meta in SECURITY_HEADERS.items():
                if header.lower() not in headers:
                    findings.append({
                        "category": "Security Headers",
                        "name": f"Missing {header}",
                        "severity": meta["severity"],
                        "status": "fail",
                        "detail": f"The {header} header was not present in the response.",
                        "remediation": meta["tip"],
                    })
                    score_deduction += weights[meta["severity"]]
                else:
                    findings.append({
                        "category": "Security Headers",
                        "name": header,
                        "severity": "Info",
                        "status": "pass",
                        "detail": headers[header.lower()],
                        "remediation": "",
                    })

            set_cookies = response.headers.get_all("Set-Cookie") or []
            for cookie in set_cookies:
                cookie_name = cookie.split("=", 1)[0].strip()
                lower_cookie = cookie.lower()
                missing_flags = []
                if "httponly" not in lower_cookie:
                    missing_flags.append("HttpOnly")
                if "secure" not in lower_cookie and final_url.startswith("https://"):
                    missing_flags.append("Secure")
                if "samesite" not in lower_cookie:
                    missing_flags.append("SameSite")

                if missing_flags:
                    findings.append({
                        "category": "Cookies",
                        "name": f"Insecure Cookie: {cookie_name}",
                        "severity": "Medium",
                        "status": "fail",
                        "detail": f"Missing flags: {', '.join(missing_flags)}",
                        "remediation": f"Set {', '.join(missing_flags)} on cookie '{cookie_name}'.",
                    })
                    score_deduction += weights["Medium"]

    except Exception as exc:
        findings.append({
            "category": "Connection",
            "name": "Header/Cookie Scan Failed",
            "severity": "Info",
            "status": "error",
            "detail": str(exc),
            "remediation": "Verify the target URL is reachable and properly formatted.",
        })

    return {"findings": findings, "score_deduction": score_deduction}


def check_ssl_certificate(url: str) -> dict:
    parsed = urlparse(url)
    hostname = parsed.hostname
    if not hostname:
        return {"findings": [], "score_deduction": 0}

    context = ssl.create_default_context()
    try:
        with socket.create_connection((hostname, 443), timeout=8) as sock:
            with context.wrap_socket(sock, server_hostname=hostname) as ssock:
                cert = ssock.getpeercert()
                not_after = datetime.strptime(cert["notAfter"], "%b %d %H:%M:%S %Y %Z").replace(
                    tzinfo=timezone.utc
                )
                days_left = (not_after - datetime.now(timezone.utc)).days
                issuer = dict(x[0] for x in cert.get("issuer", ())).get("organizationName", "Unknown")

                if days_left < 0:
                    return {
                        "findings": [{
                            "category": "SSL/TLS",
                            "name": "Expired SSL Certificate",
                            "severity": "Critical",
                            "status": "fail",
                            "detail": f"Certificate expired {abs(days_left)} days ago (Issuer: {issuer}).",
                            "remediation": "Renew the TLS certificate immediately.",
                        }],
                        "score_deduction": 25,
                    }
                elif days_left <= 30:
                    return {
                        "findings": [{
                            "category": "SSL/TLS",
                            "name": "SSL Certificate Expiring Soon",
                            "severity": "Medium",
                            "status": "fail",
                            "detail": f"Expires in {days_left} days on {not_after.date()} (Issuer: {issuer}).",
                            "remediation": "Renew the certificate before expiration.",
                        }],
                        "score_deduction": 10,
                    }
                else:
                    return {
                        "findings": [{
                            "category": "SSL/TLS",
                            "name": "Valid SSL Certificate",
                            "severity": "Info",
                            "status": "pass",
                            "detail": f"Valid for {days_left} days (Expires: {not_after.date()}, Issuer: {issuer}).",
                            "remediation": "",
                        }],
                        "score_deduction": 0,
                    }
    except Exception as exc:
        return {
            "findings": [{
                "category": "SSL/TLS",
                "name": "SSL Certificate Check Failed",
                "severity": "High",
                "status": "fail",
                "detail": str(exc),
                "remediation": "Ensure HTTPS (port 443) is enabled with a valid, trusted certificate.",
            }],
            "score_deduction": 15,
        }


def run_security_audit(url: str) -> dict:
    if not url.startswith(("http://", "https://")):
        url = f"https://{url}"

    header_result = check_security_headers_and_cookies(url)
    ssl_result = check_ssl_certificate(url)

    all_findings = header_result["findings"] + ssl_result["findings"]
    total_deduction = header_result["score_deduction"] + ssl_result["score_deduction"]
    score = max(0, 100 - total_deduction)

    return {
        "target_url": url,
        "score": score,
        "findings": all_findings,
    }