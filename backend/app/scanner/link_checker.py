
import ipaddress
import re
from urllib.parse import urlparse, unquote


SHORTENER_DOMAINS = {
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "is.gd",
    "cutt.ly",
    "rb.gy",
    "ow.ly",
}

SUSPICIOUS_WORDS = {
    "login",
    "verify",
    "account",
    "password",
    "banking",
    "wallet",
    "secure",
    "update",
    "confirm",
    "signin",
}

BRAND_NAMES = {
    "paypal",
    "google",
    "microsoft",
    "amazon",
    "facebook",
    "instagram",
    "apple",
    "netflix",
}


def check_suspicious_link(url: str) -> dict:
    """Analyze a URL for common phishing and suspicious-link indicators."""

    url = url.strip()

    if not url:
        raise ValueError("Please enter a URL.")

    if len(url) > 2048:
        raise ValueError("URL is too long.")

    # Add a scheme if the user omitted it.
    if not re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*://", url):
        url = "https://" + url

    parsed = urlparse(url)

    if parsed.scheme.lower() not in {"http", "https"}:
        raise ValueError("Only HTTP and HTTPS URLs are supported.")

    if not parsed.hostname:
        raise ValueError("Please enter a valid URL with a domain name.")

    if any(ord(char) < 32 for char in url):
        raise ValueError("The URL contains invalid control characters.")

    hostname = parsed.hostname.lower().rstrip(".")
    decoded_url = unquote(url).lower()

    reasons = []
    score = 0

    # HTTPS is preferable, but HTTP alone does not prove a site is malicious.
    if parsed.scheme.lower() == "http":
        score += 15
        reasons.append("The link uses HTTP instead of encrypted HTTPS.")

    # IP-address URLs can sometimes be used in phishing.
    try:
        ipaddress.ip_address(hostname)
        score += 25
        reasons.append("The website uses an IP address instead of a domain name.")
    except ValueError:
        pass

    # URL shorteners hide the final destination.
    if hostname in SHORTENER_DOMAINS:
        score += 20
        reasons.append("The link uses a URL-shortening service.")

    # @ can make the actual destination confusing.
    if "@" in parsed.netloc:
        score += 25
        reasons.append("The URL contains @, which can obscure the destination.")

    # Long subdomain chains can be misleading.
    if hostname.count(".") >= 4:
        score += 15
        reasons.append("The domain contains an unusually large number of subdomains.")

    # Punycode domains may represent internationalized characters.
    if "xn--" in hostname:
        score += 20
        reasons.append("The domain contains encoded international characters.")

    # Words commonly used in phishing URLs.
    found_words = sorted(
        word for word in SUSPICIOUS_WORDS
        if word in decoded_url
    )
    if found_words:
        score += min(20, len(found_words) * 5)
        reasons.append(
            "The URL contains potentially deceptive words: "
            + ", ".join(found_words)
            + "."
        )

    # A brand name in a domain that doesn't belong to that brand may be misleading.
    domain_parts = hostname.split(".")
    brand_mismatches = [
        brand for brand in BRAND_NAMES
        if brand in hostname
        and not (
            hostname == brand + ".com"
            or hostname.endswith("." + brand + ".com")
        )
    ]
    if brand_mismatches:
        score += 25
        reasons.append(
            "The domain contains a well-known brand name in an unexpected domain."
        )

    # Too many special characters can be a warning sign.
    if hostname.count("-") >= 3:
        score += 10
        reasons.append("The domain contains many hyphens.")

    score = min(score, 100)

    if score >= 50:
        risk = "High Risk"
    elif score >= 20:
        risk = "Suspicious"
    else:
        risk = "Low Risk"

    if not reasons:
        reasons.append("No common suspicious URL patterns were detected.")

    return {
        "url": url,
        "risk": risk,
        "score": score,
        "reasons": reasons,
        "disclaimer": (
            "This is a heuristic check, not a definitive malware or phishing "
            "verdict. A low score does not guarantee that a link is safe."
        ),
    }
