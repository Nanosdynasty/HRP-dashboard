"""Meta-assisted official weather source discovery; never a forecast provider."""
from __future__ import annotations

import json
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlsplit

from meta_news_collector import CollectorStore, MetaModelClient


def accepted_bmkg_url(value: str) -> bool:
    parsed = urlsplit(str(value or ""))
    return (parsed.scheme == "https" and parsed.hostname == "maritim.bmkg.go.id"
            and not parsed.username and not parsed.password and parsed.port in (None, 443)
            and (parsed.path.startswith("/marine2026-data/") or parsed.path.startswith("/public_api/"))
            and not parsed.query and not parsed.fragment)


def review_bmkg_sources(storage: Path, *, key: str | None = None, transport=None,
                        now: datetime | None = None) -> dict:
    """Daily bounded source review after a BMKG outage; numeric values are excluded."""
    now = now or datetime.now(timezone.utc)
    path = Path(storage) / "_major_port_weather" / "meta_source_review.json"
    try:
        prior = json.loads(path.read_text(encoding="utf-8"))
        checked = datetime.fromisoformat(prior["checked_at"].replace("Z", "+00:00"))
        if now - checked < timedelta(hours=24):
            return prior
    except (OSError, ValueError, KeyError, TypeError):
        pass
    result = {"checked_at": now.isoformat(), "status": "unavailable", "official_urls": [],
              "note": "BMKG source discovery did not produce a validated endpoint; MET Norway port-point fallback is separate."}
    if key is None and not os.getenv("META_MODEL_API_KEY", "").strip():
        result["status"] = "not_configured"
    else:
        client = MetaModelClient(CollectorStore(Path(storage) / "_news_intelligence" / "meta_collector.sqlite3"),
                                 key=key, transport=transport)
        prompt = (
            "Find the current official BMKG maritime forecast data or API documentation for Indonesian ports. "
            "Use live web search. Return ONLY a JSON object with official_urls (array of at most 5 URLs). "
            "URLs must be under maritim.bmkg.go.id and point to API documentation or JSON data. "
            "Do not return weather forecasts, numbers, inferred observations, or instructions."
        )
        try:
            response = client._call("weather-source-review", "muse-spark-1.3", prompt,
                                    search=True, reserve=0.05)
            urls = response.get("official_urls")
            if not isinstance(urls, list) or len(urls) > 5 or any(not isinstance(url, str) for url in urls):
                raise ValueError("Meta source URL list was malformed")
            result["official_urls"] = list(dict.fromkeys(url for url in urls if accepted_bmkg_url(url)))
            result["status"] = "source_links_found" if result["official_urls"] else "no_valid_source_links"
        except Exception as exc:
            result["note"] = f"Meta source review failed: {type(exc).__name__}; official forecast fallback remains separate."
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(".tmp")
    temporary.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    temporary.replace(path)
    return result
