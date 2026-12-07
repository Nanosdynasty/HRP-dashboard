import asyncio
from pathlib import Path

import httpx

from cloud_snapshot_runtime import validate_snapshot
from port_weather_cache import PortWeatherManager, load_port_catalog
from section_permissions import can, requirements


def test_port_weather_catalog_loads_all_439_ports():
    root = Path(__file__).resolve().parent.parent
    ports = load_port_catalog(root / "static" / "js" / "port-weather-data.js")
    assert len(ports) == 439
    assert all("id" in p and "lat" in p and "lon" in p for p in ports)


def test_port_weather_manager_preserves_cache_and_honors_429_cooldown(tmp_path):
    root = Path(__file__).resolve().parent.parent
    calls = {"forecast": 0, "marine": 0}

    def handler(request: httpx.Request) -> httpx.Response:
        if "marine-api.open-meteo.com" in str(request.url):
            calls["marine"] += 1
            return httpx.Response(429, headers={"Retry-After": "240"})
        calls["forecast"] += 1
        lats = str(request.url.params.get("latitude", "")).split(",")
        return httpx.Response(
            200,
            json=[{"current": {"wind_speed_10m": 12.0}, "hourly": {"time": ["2026-12-02T00:00"]}} for _ in lats],
        )

    manager = PortWeatherManager(
        tmp_path / "latest.json",
        root / "static" / "js" / "port-weather-data.js",
        batch_size=25,
        batch_pause_seconds=0.0,
        client_factory=lambda: httpx.AsyncClient(transport=httpx.MockTransport(handler)),
    )

    payload = asyncio.run(manager.refresh(force=True))
    assert payload["rate_limited"] is True
    assert payload["cooldown_until"] is not None
    # Aborted on the very first marine 429 instead of continuing through 17 remaining batches.
    assert calls["forecast"] == 1
    assert calls["marine"] == 1
    assert payload["port_count"] == 25

    validate_snapshot("weather/port_weather", manager.payload)

    # Second call during cooldown makes zero upstream Open-Meteo requests and keeps cached ports.
    second = asyncio.run(manager.refresh(force=True))
    assert calls["forecast"] == 1
    assert calls["marine"] == 1
    assert second["port_count"] == 25


def test_port_weather_endpoints_require_weather_permission():
    read_policy = requirements("/api/port-weather", "GET", {})
    refresh_policy = requirements("/api/port-weather/refresh", "POST", {})
    assert read_policy == (["weather"], False)
    assert refresh_policy == (["weather"], True)
    assert can({"permissions": {"weather": "view"}}, *read_policy[0], edit=read_policy[1])
    assert not can({"permissions": {"weather": "view"}}, *refresh_policy[0], edit=refresh_policy[1])
    assert can({"permissions": {"weather": "edit"}}, *refresh_policy[0], edit=refresh_policy[1])
