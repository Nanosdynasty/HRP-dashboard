"""Shared HTTP retry and non-destructive fallback helpers for berthing adapters."""
from __future__ import annotations

import json
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

try:
    import httpx
except ImportError:  # pragma: no cover - standard library fallback
    httpx = None  # type: ignore[assignment]

IST = timezone(timedelta(hours=5, minutes=30))
RETRYABLE_STATUS = {408, 425, 429, 500, 502, 503, 504}


def fetch_bytes(
    url: str,
    *,
    headers: dict[str, str] | None = None,
    timeout: float = 12.0,
    retries: int = 2,
    backoff: float = 0.8,
) -> tuple[bytes, dict[str, str]]:
    """Fetch URL bytes with bounded retries on transient network or 5xx errors."""
    req_headers = {"User-Agent": "PortlineIndia/1.0 (+official-source-ingestion)"}
    if headers:
        req_headers.update(headers)
    last_exc: Exception | None = None
    attempts = max(1, retries + 1)
    for attempt in range(attempts):
        try:
            if httpx is not None:
                with httpx.Client(
                    timeout=timeout,
                    follow_redirects=True,
                    headers=req_headers,
                ) as client:
                    response = client.get(url)
                    if response.status_code in RETRYABLE_STATUS and attempt + 1 < attempts:
                        raise httpx.HTTPStatusError(
                            f"HTTP {response.status_code}",
                            request=response.request,
                            response=response,
                        )
                    response.raise_for_status()
                    return response.content, dict(response.headers)
            request = urllib.request.Request(url, headers=req_headers)
            with urllib.request.urlopen(request, timeout=timeout) as response:
                return response.read(), dict(response.headers)
        except Exception as exc:
            last_exc = exc
            if isinstance(exc, urllib.error.HTTPError) and exc.code not in RETRYABLE_STATUS:
                raise
            if attempt + 1 < attempts:
                time.sleep(backoff * (2 ** attempt))
    assert last_exc is not None
    raise last_exc


def fetch_text(
    url: str,
    *,
    headers: dict[str, str] | None = None,
    timeout: float = 12.0,
    retries: int = 2,
    backoff: float = 0.8,
    encoding: str = "utf-8",
) -> tuple[str, dict[str, str]]:
    """Fetch decoded text payload with retries."""
    raw, resp_headers = fetch_bytes(
        url,
        headers=headers,
        timeout=timeout,
        retries=retries,
        backoff=backoff,
    )
    return raw.decode(encoding, errors="replace"), resp_headers


def preserve_previous_payload(
    output_path: Path,
    reason: str,
    *,
    default_sources: list[dict] | None = None,
    status: str = "source_unavailable",
) -> dict:
    """Keep previously cached vessels intact while flagging a transient source error."""
    attempted_at = datetime.now(IST).isoformat()
    previous = {}
    if output_path.exists():
        try:
            previous = json.loads(output_path.read_text(encoding="utf-8"))
        except Exception:
            previous = {}
    prior_sources = previous.get("sources") or default_sources or []
    updated_sources = [
        {
            **source,
            "status": status,
            "last_attempt": attempted_at,
            "note": reason,
        }
        for source in prior_sources
    ]
    return {
        **previous,
        "schema_version": previous.get("schema_version", 1),
        "generated_at": attempted_at,
        "sources": updated_sources,
        "vessels": list(previous.get("vessels") or []),
    }
