"""Server-cached public Strait of Hormuz AIS monitor (hormuz.data-tracking.net, CC BY 4.0)."""
from __future__ import annotations

import asyncio
import json
import logging
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path
from tempfile import NamedTemporaryFile
from typing import Any, Callable

import httpx

log = logging.getLogger("hormuz-monitor")

UPSTREAM_ORIGIN = "https://hormuz.data-tracking.net"
UPSTREAM_SHIPS_URL = f"{UPSTREAM_ORIGIN}/api/ships"
UPSTREAM_HISTORY_URL = f"{UPSTREAM_ORIGIN}/api/ship/history"
ATTRIBUTION_LABEL = "hormuz.data-tracking.net (CC BY 4.0)"
ATTRIBUTION_URL = "https://hormuz.data-tracking.net/"
LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/"

REFRESH_SECONDS = 30 * 60
COOLDOWN_SECONDS = 5 * 60
TRACK_CACHE_TTL_SECONDS = 15 * 60

HORMUZ_BBOX = {
    "south": 25.0,
    "west": 55.5,
    "north": 27.5,
    "east": 57.5,
}


def _float_or_none(value: Any) -> float | None:
    try:
        if value is None or value == "":
            return None
        num = float(value)
        return num if num == num else None
    except (TypeError, ValueError):
        return None


def _map_ship_category(raw: Any) -> str:
    text = str(raw or "").strip().lower()
    if any(tok in text for tok in ("lng", "lpg", "gas")):
        return "Tanker (LNG/LPG)"
    if "tanker" in text or "crude" in text or "oil" in text or "chem" in text:
        return "Tanker"
    if "bulk" in text or "cargo" in text or "container" in text or "general" in text:
        return "Cargo"
    if "passenger" in text or "ferry" in text:
        return "Passenger"
    return str(raw or "Other").strip() or "Other"


def _bucket_name(raw: Any) -> str:
    text = str(raw or "").strip().lower()
    if any(tok in text for tok in ("lng", "lpg", "gas")):
        return "LNG/LPG"
    if "tanker" in text or "crude" in text or "oil" in text or "chem" in text:
        return "Tankers"
    if "cargo" in text or "bulk" in text or "container" in text:
        return "Cargo"
    if "passenger" in text or "ferry" in text:
        return "Passenger"
    return "Other"


def _normalize_timestamp(value: Any) -> str:
    text = str(value or "").strip()
    if not text:
        return ""
    try:
        dt = datetime.fromisoformat(text.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc).isoformat()
    except ValueError:
        return text


def normalize_public_ship(item: dict[str, Any]) -> dict[str, Any] | None:
    """Normalize a hormuz.data-tracking.net Feature or flat dict into HRP AIS schema."""
    props = item.get("properties") if isinstance(item.get("properties"), dict) else item
    geom = item.get("geometry") if isinstance(item.get("geometry"), dict) else None
    coords = geom.get("coordinates") if isinstance(geom, dict) and isinstance(geom.get("coordinates"), list) else None

    lon = _float_or_none(coords[0]) if coords and len(coords) >= 2 else _float_or_none(props.get("lon") or props.get("longitude") or props.get("lng"))
    lat = _float_or_none(coords[1]) if coords and len(coords) >= 2 else _float_or_none(props.get("lat") or props.get("latitude"))
    if lat is None or lon is None or not (-90 <= lat <= 90 and -180 <= lon <= 180):
        return None

    mmsi_raw = str(props.get("mmsi") or props.get("ais_mmsi") or props.get("provider_mmsi") or props.get("id") or "").strip()
    digits = re.sub(r"\D", "", mmsi_raw)
    mmsi = digits[:9] if len(digits) == 9 else (mmsi_raw or f"{lat:.4f},{lon:.4f}")

    raw_category = props.get("ship_category") or props.get("category") or props.get("type") or "Other"
    observed = _normalize_timestamp(
        props.get("observed_at") or props.get("pos_utc") or props.get("last_utc") or props.get("timestamp")
    )
    return {
        "mmsi": mmsi,
        "imo": str(props.get("imo") or "").strip() or None,
        "name": str(props.get("name") or props.get("ship_name") or f"MMSI {mmsi}").strip(),
        "ship_type": _map_ship_category(raw_category),
        "category_bucket": _bucket_name(raw_category),
        "call_sign": str(props.get("call_sign") or "").strip() or None,
        "flag": str(props.get("flag") or "").strip() or None,
        "lat": round(lat, 6),
        "lon": round(lon, 6),
        "sog_kn": _float_or_none(props.get("sog") if props.get("sog") is not None else props.get("speed")),
        "cog": _float_or_none(props.get("cog") if props.get("cog") is not None else props.get("course")),
        "heading": _float_or_none(props.get("heading")),
        "draught": _float_or_none(props.get("draught")),
        "dwt": _float_or_none(props.get("dwt")),
        "destination": str(props.get("destination") or "").strip() or None,
        "eta": str(props.get("eta") or "").strip() or None,
        "zone": str(props.get("zone") or "").strip() or None,
        "last_update": observed,
        "age_min": _float_or_none(props.get("age_min")),
        "delayed": True,
        "source_feed": "hormuz_public_ais",
        "attribution": ATTRIBUTION_LABEL,
        "tags": ["Strait of Hormuz"],
    }


def _atomic_write_json(target: Path, payload: dict[str, Any]) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(
        mode="w",
        encoding="utf-8",
        dir=target.parent,
        prefix=".hormuz-",
        suffix=".tmp",
        delete=False,
    ) as handle:
        tmp = Path(handle.name)
        json.dump(payload, handle, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    try:
        tmp.replace(target)
    finally:
        tmp.unlink(missing_ok=True)


class HormuzPublicFeedManager:
    """Server-cached public Strait of Hormuz AIS snapshot & MMSI history proxy."""

    def __init__(
        self,
        cache_path: Path,
        reference_path: Path,
        *,
        refresh_seconds: int = REFRESH_SECONDS,
        client_factory: Callable[[], httpx.AsyncClient] | None = None,
    ):
        self.cache_path = cache_path
        self.reference_path = reference_path
        self.refresh_seconds = max(300, refresh_seconds)
        self.client_factory = client_factory
        self.payload: dict[str, Any] = {}
        self.last_error: str | None = None
        self.cooldown_until: datetime | None = None
        self._track_cache: dict[tuple[str, int], tuple[datetime, dict[str, Any]]] = {}
        self._task: asyncio.Task[None] | None = None
        self._lock = asyncio.Lock()
        self._load_cache()

    def _load_cache(self) -> None:
        if not self.cache_path.is_file():
            return
        try:
            loaded = json.loads(self.cache_path.read_text(encoding="utf-8"))
            if isinstance(loaded, dict) and isinstance(loaded.get("vessels"), list):
                self.payload = loaded
        except (OSError, ValueError):
            pass

    def reference(self) -> dict[str, Any]:
        if not self.reference_path.is_file():
            return {"bbox": HORMUZ_BBOX, "lanes": [], "landmarks": [], "corridor": []}
        return json.loads(self.reference_path.read_text(encoding="utf-8"))

    def _is_fresh(self) -> bool:
        fetched = self.payload.get("fetched_at")
        if not isinstance(fetched, str):
            return False
        try:
            ts = datetime.fromisoformat(fetched.replace("Z", "+00:00"))
            if ts.tzinfo is None:
                ts = ts.replace(tzinfo=timezone.utc)
        except ValueError:
            return False
        return (datetime.now(timezone.utc) - ts).total_seconds() < self.refresh_seconds

    def in_cooldown(self) -> bool:
        return self.cooldown_until is not None and datetime.now(timezone.utc) < self.cooldown_until

    def _category_counts(self, vessels: list[dict[str, Any]]) -> dict[str, int]:
        counts = {"Cargo": 0, "Tankers": 0, "LNG/LPG": 0, "Passenger": 0, "Other": 0}
        for vessel in vessels:
            bucket = vessel.get("category_bucket") or _bucket_name(vessel.get("ship_type"))
            counts[bucket] = counts.get(bucket, 0) + 1
        return counts

    def filter_vessels(
        self,
        *,
        south: float = HORMUZ_BBOX["south"],
        west: float = HORMUZ_BBOX["west"],
        north: float = HORMUZ_BBOX["north"],
        east: float = HORMUZ_BBOX["east"],
        limit: int = 1000,
    ) -> list[dict[str, Any]]:
        rows = self.payload.get("vessels") or []
        matched = [
            v
            for v in rows
            if south <= float(v["lat"]) <= north and west <= float(v["lon"]) <= east
        ]
        return matched[: max(1, min(limit, 2000))]

    def response_payload(
        self,
        *,
        south: float = HORMUZ_BBOX["south"],
        west: float = HORMUZ_BBOX["west"],
        north: float = HORMUZ_BBOX["north"],
        east: float = HORMUZ_BBOX["east"],
    ) -> dict[str, Any]:
        scoped = self.filter_vessels(south=south, west=west, north=north, east=east)
        return {
            "vessels": scoped,
            "raw_count": len(self.payload.get("vessels") or []),
            "vessel_count": len(scoped),
            "categories": self._category_counts(scoped),
            "fetched_at": self.payload.get("fetched_at"),
            "next_refresh_at": self.payload.get("next_refresh_at"),
            "poll_interval_sec": self.refresh_seconds,
            "delayed": True,
            "provider": "hormuz.data-tracking.net",
            "attribution": ATTRIBUTION_LABEL,
            "attribution_url": ATTRIBUTION_URL,
            "license_url": LICENSE_URL,
            "rate_limited": self.in_cooldown(),
            "last_error": self.last_error,
        }

    async def refresh(self, *, force: bool = False) -> dict[str, Any]:
        async with self._lock:
            now = datetime.now(timezone.utc)
            if self.in_cooldown():
                return self.response_payload()
            if not force and self._is_fresh() and self.payload.get("vessels"):
                return self.response_payload()

            client_cm = (
                self.client_factory()
                if self.client_factory is not None
                else httpx.AsyncClient(timeout=15.0, headers={"User-Agent": "HRP-Dashboard/1.0 (+CC-BY-4.0)"})
            )
            try:
                async with client_cm as client:
                    response = await client.get(UPSTREAM_SHIPS_URL)
                    if response.status_code == 429:
                        self.cooldown_until = now + timedelta(seconds=COOLDOWN_SECONDS)
                        self.last_error = "hormuz.data-tracking.net HTTP 429 cooldown"
                        return self.response_payload()
                    response.raise_for_status()
                    raw = response.json()
            except Exception as exc:
                self.last_error = f"{type(exc).__name__}: {exc}"[:180]
                return self.response_payload()

            raw_items = (
                raw.get("features")
                if isinstance(raw, dict) and isinstance(raw.get("features"), list)
                else raw.get("ships")
                if isinstance(raw, dict) and isinstance(raw.get("ships"), list)
                else raw.get("vessels")
                if isinstance(raw, dict) and isinstance(raw.get("vessels"), list)
                else raw
                if isinstance(raw, list)
                else []
            )
            normalized: list[dict[str, Any]] = []
            seen: set[str] = set()
            for item in raw_items:
                if not isinstance(item, dict):
                    continue
                ship = normalize_public_ship(item)
                if not ship or ship["mmsi"] in seen:
                    continue
                seen.add(ship["mmsi"])
                normalized.append(ship)

            finished = datetime.now(timezone.utc)
            if normalized or not self.payload.get("vessels"):
                self.payload = {
                    "fetched_at": finished.isoformat(),
                    "next_refresh_at": (finished + timedelta(seconds=self.refresh_seconds)).isoformat(),
                    "vessels": normalized,
                }
                _atomic_write_json(self.cache_path, self.payload)
            self.last_error = None
            self.cooldown_until = None
            return self.response_payload()

    async def get_track(self, mmsi: str, hours: int = 48) -> dict[str, Any]:
        digits = re.sub(r"\D", "", str(mmsi))
        if not (4 <= len(digits) <= 12):
            raise ValueError("A valid numeric MMSI or vessel ID is required")
        bounded_hours = max(1, min(int(hours), 360))
        days = max(1, min((bounded_hours + 23) // 24, 15))
        cache_key = (digits, bounded_hours)
        now = datetime.now(timezone.utc)
        cached = self._track_cache.get(cache_key)
        if cached and (now - cached[0]).total_seconds() < TRACK_CACHE_TTL_SECONDS:
            return cached[1]
        if self.in_cooldown():
            return {"mmsi": digits, "hours": bounded_hours, "points": [], "source": ATTRIBUTION_LABEL}

        client_cm = (
            self.client_factory()
            if self.client_factory is not None
            else httpx.AsyncClient(timeout=12.0, headers={"User-Agent": "HRP-Dashboard/1.0 (+CC-BY-4.0)"})
        )
        points: list[dict[str, Any]] = []
        try:
            async with client_cm as client:
                response = await client.get(UPSTREAM_HISTORY_URL, params={"mmsi": digits, "days": days})
                if response.status_code == 429:
                    self.cooldown_until = now + timedelta(seconds=COOLDOWN_SECONDS)
                    return {"mmsi": digits, "hours": bounded_hours, "points": [], "source": ATTRIBUTION_LABEL}
                response.raise_for_status()
                raw = response.json()
            raw_pts = (
                raw.get("points")
                if isinstance(raw, dict) and isinstance(raw.get("points"), list)
                else raw.get("history")
                if isinstance(raw, dict) and isinstance(raw.get("history"), list)
                else raw.get("track", {}).get("points")
                if isinstance(raw, dict) and isinstance(raw.get("track"), dict)
                else raw
                if isinstance(raw, list)
                else []
            )
            cutoff = now - timedelta(hours=bounded_hours)
            for pt in raw_pts:
                if not isinstance(pt, dict):
                    continue
                lat = _float_or_none(pt.get("lat") or pt.get("latitude"))
                lon = _float_or_none(pt.get("lon") or pt.get("longitude"))
                if lat is None or lon is None:
                    continue
                ts = _normalize_timestamp(pt.get("utc") or pt.get("time") or pt.get("observed_at") or pt.get("t"))
                if ts:
                    try:
                        parsed = datetime.fromisoformat(ts.replace("Z", "+00:00"))
                        if parsed < cutoff:
                            continue
                    except ValueError:
                        pass
                points.append(
                    {
                        "time": ts,
                        "lat": round(lat, 6),
                        "lon": round(lon, 6),
                        "sog_kn": _float_or_none(pt.get("speed") if pt.get("speed") is not None else pt.get("sog")),
                        "cog": _float_or_none(pt.get("course") if pt.get("course") is not None else pt.get("cog")),
                    }
                )
        except Exception as exc:
            log.debug("Hormuz track fetch failed for %s: %s", digits, type(exc).__name__)
        result = {"mmsi": digits, "hours": bounded_hours, "points": points, "source": ATTRIBUTION_LABEL}
        if points:
            self._track_cache[cache_key] = (now, result)
        return result

    async def _loop(self) -> None:
        while True:
            delay = self.refresh_seconds
            try:
                if not self._is_fresh() and not self.in_cooldown():
                    await self.refresh(force=True)
                    if self.in_cooldown():
                        delay = COOLDOWN_SECONDS + 5
            except asyncio.CancelledError:
                raise
            except Exception as exc:
                self.last_error = str(exc)[:180]
                delay = COOLDOWN_SECONDS
            await asyncio.sleep(delay)

    def start(self) -> None:
        if self._task is None or self._task.done():
            self._task = asyncio.create_task(self._loop())

    async def stop(self) -> None:
        if self._task is not None:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
            self._task = None
