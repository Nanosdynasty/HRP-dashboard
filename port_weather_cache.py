"""Server-side paced cache for 439 global maritime ports (Open-Meteo Forecast & Marine).

Eliminates redundant browser-side Open-Meteo bursts and prevents 429 rate-limit cascades
by caching normalized forecasts for 3 hours, spacing sequential 25-port batches,
backing off cleanly on 429 Retry-After responses, and never discarding cached ports.
"""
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

log = logging.getLogger("port-weather-cache")

REFRESH_SECONDS = 3 * 60 * 60
COOLDOWN_DEFAULT_SECONDS = 10 * 60
BATCH_SIZE = 20
BATCH_PAUSE_SECONDS = 1.0

FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
MARINE_URL = "https://marine-api.open-meteo.com/v1/marine"

_PORT_ENTRY_RE = re.compile(
    r"\{\s*id:\s*'([^']+)'[^}]*?name:\s*'((?:\\'|[^'])+)'[^}]*?country:\s*'([^']+)'[^}]*?lat:\s*(-?\d+(?:\.\d+)?)\s*,\s*lon:\s*(-?\d+(?:\.\d+)?)"
)


def load_port_catalog(data_js_path: Path) -> list[dict[str, Any]]:
    """Extract port coordinates cleanly from static/js/port-weather-data.js."""
    if not data_js_path.is_file():
        return []
    text = data_js_path.read_text(encoding="utf-8")
    ports: list[dict[str, Any]] = []
    for match in _PORT_ENTRY_RE.finditer(text):
        port_id, raw_name, country, lat_str, lon_str = match.groups()
        ports.append(
            {
                "id": port_id,
                "name": raw_name.replace("\\'", "'"),
                "country": country,
                "lat": float(lat_str),
                "lon": float(lon_str),
            }
        )
    return ports


def _parse_retry_after(headers: httpx.Headers | dict[str, str], default_seconds: int = COOLDOWN_DEFAULT_SECONDS) -> int:
    raw = str(headers.get("retry-after") or headers.get("Retry-After") or "").strip()
    if raw.isdigit():
        return max(60, min(int(raw), 3600))
    return default_seconds


def _atomic_write_json(target: Path, payload: dict[str, Any]) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(
        mode="w",
        encoding="utf-8",
        dir=target.parent,
        prefix=".port-weather-",
        suffix=".tmp",
        delete=False,
    ) as handle:
        tmp = Path(handle.name)
        json.dump(payload, handle, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    try:
        tmp.replace(target)
    finally:
        tmp.unlink(missing_ok=True)


class PortWeatherManager:
    """Rate-limit-safe background collector and shared cache for Open-Meteo port weather."""

    def __init__(
        self,
        cache_path: Path,
        catalog_js_path: Path,
        *,
        refresh_seconds: int = REFRESH_SECONDS,
        batch_size: int = BATCH_SIZE,
        batch_pause_seconds: float = BATCH_PAUSE_SECONDS,
        client_factory: Callable[[], httpx.AsyncClient] | None = None,
    ):
        self.cache_path = cache_path
        self.catalog_js_path = catalog_js_path
        self.refresh_seconds = max(600, refresh_seconds)
        self.batch_size = max(1, min(batch_size, 50))
        self.batch_pause_seconds = max(0.0, batch_pause_seconds)
        self.client_factory = client_factory
        self.payload: dict[str, Any] = {}
        self.last_error: str | None = None
        self.cooldown_until: datetime | None = None
        self._task: asyncio.Task[None] | None = None
        self._lock = asyncio.Lock()
        self._load_cache()

    def _load_cache(self) -> None:
        if not self.cache_path.is_file():
            return
        try:
            loaded = json.loads(self.cache_path.read_text(encoding="utf-8"))
            if isinstance(loaded, dict) and isinstance(loaded.get("ports"), dict):
                self.payload = loaded
                cd = loaded.get("cooldown_until")
                if isinstance(cd, str):
                    try:
                        parsed = datetime.fromisoformat(cd.replace("Z", "+00:00"))
                        self.cooldown_until = parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)
                    except ValueError:
                        self.cooldown_until = None
        except (OSError, ValueError):
            pass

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

    def response_payload(self) -> dict[str, Any]:
        ports_map = self.payload.get("ports") if isinstance(self.payload.get("ports"), dict) else {}
        return {
            "fetched_at": self.payload.get("fetched_at"),
            "next_refresh_at": self.payload.get("next_refresh_at"),
            "refresh_seconds": self.refresh_seconds,
            "port_count": len(ports_map),
            "rate_limited": self.in_cooldown(),
            "cooldown_until": self.cooldown_until.isoformat() if self.in_cooldown() and self.cooldown_until else None,
            "last_error": self.last_error,
            "ports": ports_map,
        }

    async def _fetch_batch(
        self,
        client: httpx.AsyncClient,
        url: str,
        params: dict[str, Any],
    ) -> tuple[list[dict[str, Any]] | None, int | None]:
        """Return (list_of_port_payloads, retry_after_seconds_if_429)."""
        response = await client.get(url, params=params)
        if response.status_code == 429:
            return None, _parse_retry_after(response.headers)
        response.raise_for_status()
        data = response.json()
        return (data if isinstance(data, list) else [data]), None

    async def refresh(self, *, force: bool = False) -> dict[str, Any]:
        async with self._lock:
            now = datetime.now(timezone.utc)
            if self.in_cooldown():
                self.last_error = f"Open-Meteo cooldown active until {self.cooldown_until.isoformat()}"
                return self.response_payload()
            if not force and self._is_fresh() and len(self.payload.get("ports") or {}) >= 100:
                return self.response_payload()

            catalog = load_port_catalog(self.catalog_js_path)
            if not catalog:
                return self.response_payload()

            ports_cache: dict[str, dict[str, Any]] = dict(self.payload.get("ports") or {})
            hit_rate_limit = False
            retry_after_sec = COOLDOWN_DEFAULT_SECONDS
            updated_count = 0

            client_cm = (
                self.client_factory()
                if self.client_factory is not None
                else httpx.AsyncClient(timeout=15.0, headers={"User-Agent": "HRP-Dashboard/1.0"})
            )
            async with client_cm as client:
                for start in range(0, len(catalog), self.batch_size):
                    batch = catalog[start : start + self.batch_size]
                    lats = ",".join(str(p["lat"]) for p in batch)
                    lons = ",".join(str(p["lon"]) for p in batch)

                    weather_list, w_429 = await self._fetch_batch(
                        client,
                        FORECAST_URL,
                        {
                            "latitude": lats,
                            "longitude": lons,
                            "current": "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m",
                            "hourly": "temperature_2m,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,visibility",
                            "wind_speed_unit": "kn",
                            "forecast_days": 7,
                            "timezone": "auto",
                        },
                    )
                    if w_429 is not None:
                        hit_rate_limit = True
                        retry_after_sec = w_429
                        break

                    if self.batch_pause_seconds > 0:
                        await asyncio.sleep(self.batch_pause_seconds)

                    try:
                        marine_list, m_429 = await self._fetch_batch(
                            client,
                            MARINE_URL,
                            {
                                "latitude": lats,
                                "longitude": lons,
                                "current": "wave_height,swell_wave_height",
                                "hourly": "wave_height,swell_wave_height",
                                "forecast_days": 7,
                                "timezone": "auto",
                            },
                        )
                    except httpx.HTTPError:
                        marine_list, m_429 = None, None
                    if m_429 is not None:
                        hit_rate_limit = True
                        retry_after_sec = m_429
                        # Still persist forecast rows retrieved in this batch before aborting.
                    ts_ms = int(now.timestamp() * 1000)
                    for idx, port in enumerate(batch):
                        w_item = weather_list[idx] if weather_list and idx < len(weather_list) else None
                        m_item = marine_list[idx] if marine_list and idx < len(marine_list) else None
                        prior = ports_cache.get(port["id"]) or {}
                        weather_val = w_item if isinstance(w_item, dict) and w_item.get("current") else prior.get("weather")
                        marine_val = m_item if isinstance(m_item, dict) and m_item.get("current") else prior.get("marine")
                        if weather_val:
                            ports_cache[port["id"]] = {
                                "ts": ts_ms,
                                "weather": weather_val,
                                "marine": marine_val,
                            }
                            updated_count += 1

                    if hit_rate_limit:
                        break
                    if start + self.batch_size < len(catalog) and self.batch_pause_seconds > 0:
                        await asyncio.sleep(self.batch_pause_seconds)

            finished_at = datetime.now(timezone.utc)
            if hit_rate_limit:
                self.cooldown_until = finished_at + timedelta(seconds=retry_after_sec)
                self.last_error = f"Open-Meteo HTTP 429 rate limit; cooling down for {retry_after_sec}s"
            else:
                self.cooldown_until = None
                self.last_error = None

            self.payload = {
                "fetched_at": finished_at.isoformat(),
                "next_refresh_at": (finished_at + timedelta(seconds=self.refresh_seconds)).isoformat(),
                "cooldown_until": self.cooldown_until.isoformat() if self.cooldown_until else None,
                "updated_ports": updated_count,
                "rows": [],
                "ports": ports_cache,
            }
            _atomic_write_json(self.cache_path, self.payload)
            return self.response_payload()

    async def _loop(self) -> None:
        while True:
            delay = self.refresh_seconds
            try:
                if self.in_cooldown():
                    delay = max(60, int((self.cooldown_until - datetime.now(timezone.utc)).total_seconds()) + 5)  # type: ignore[operator]
                elif not self._is_fresh():
                    await self.refresh(force=True)
                    if self.in_cooldown():
                        delay = COOLDOWN_DEFAULT_SECONDS + 10
            except asyncio.CancelledError:
                raise
            except Exception as exc:
                self.last_error = str(exc)[:200]
                delay = COOLDOWN_DEFAULT_SECONDS
                log.warning("Background port-weather refresh error: %s", type(exc).__name__)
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
