"""Server-only access to historical official/third-party berth feed snapshots."""
from __future__ import annotations

import os
import hashlib
import json
from datetime import date, datetime, timedelta, timezone

import httpx
from supabase_api_key import privileged_headers, privileged_key

IST = timezone(timedelta(hours=5, minutes=30))
ARCHIVE_FEED_SKIP = {"supabase-config.json"}


def _extract_feed_report_date(payload: object) -> str | None:
    if not isinstance(payload, dict):
        return None
    direct = payload.get("report_date")
    if isinstance(direct, str) and len(direct) >= 10:
        return direct[:10]
    source = payload.get("source")
    if isinstance(source, dict) and isinstance(source.get("report_date"), str) and len(source["report_date"]) >= 10:
        return source["report_date"][:10]
    sources = payload.get("sources")
    if isinstance(sources, list):
        dates = [
            row["report_date"][:10]
            for row in sources
            if isinstance(row, dict) and isinstance(row.get("report_date"), str) and len(row["report_date"]) >= 10
        ]
        if dates:
            return max(dates)
    return None


class BerthingArchiveStore:
    def __init__(self, url: str, service_key: str, client: httpx.Client | None = None):
        if not url.startswith("https://") or not service_key:
            raise ValueError("Private berthing archive is not configured")
        self.url = url.rstrip("/")
        self.client = client or httpx.Client(timeout=15)
        self.headers = privileged_headers(service_key)

    @classmethod
    def from_env(cls) -> "BerthingArchiveStore":
        return cls(os.getenv("SUPABASE_URL", "").strip(),
                   privileged_key())

    def _get(self, params: dict[str, str]) -> list[dict]:
        response = self.client.get(self.url + "/rest/v1/hrp_berthing_archive",
                                   headers=self.headers, params=params)
        response.raise_for_status()
        result = response.json()
        if not isinstance(result, list):
            raise ValueError("Invalid archive response")
        return result

    def dates(self) -> list[dict]:
        rows = self._get({"feed_name": "eq.vessels.json", "select": "archive_date",
                          "order": "archive_date.desc", "limit": "1000"})
        return [{"archive_date": row["archive_date"]} for row in rows]

    def snapshots(self, day: str) -> list[dict]:
        date.fromisoformat(day)
        return self._get({"archive_date": "eq." + day,
                          "select": "feed_name,payload,report_date,recorded_at",
                          "order": "feed_name.asc", "limit": "30"})

    def upsert_snapshots(
        self,
        day: str,
        feeds: dict[str, object],
        *,
        recorded_at: str | None = None,
    ) -> int:
        date.fromisoformat(day)
        stamp = recorded_at or datetime.now(IST).isoformat(timespec="seconds")
        rows = [
            {
                "archive_date": day,
                "feed_name": name,
                "payload": payload,
                "sha256": hashlib.sha256(
                    json.dumps(payload, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False).encode("utf-8")
                ).hexdigest(),
                "report_date": _extract_feed_report_date(payload),
                "vessel_count": len(payload.get("vessels", [])) if isinstance(payload.get("vessels"), list) else 0,
                "recorded_at": stamp,
            }
            for name, payload in sorted(feeds.items())
            if name not in ARCHIVE_FEED_SKIP and isinstance(payload, dict)
        ]
        if not rows:
            return 0
        response = self.client.post(
            self.url + "/rest/v1/hrp_berthing_archive",
            headers={**self.headers, "Prefer": "resolution=merge-duplicates,return=minimal"},
            params={"on_conflict": "archive_date,feed_name"},
            json=rows,
        )
        response.raise_for_status()
        return len(rows)
