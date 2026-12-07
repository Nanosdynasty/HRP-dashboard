import asyncio
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient

from app import _merge_hormuz_vessels, app
from hormuz_monitor import HormuzPublicFeedManager, normalize_public_ship
from section_permissions import can, requirements


def test_normalize_public_ship_handles_geojson_and_flat_dicts():
    feature = {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [56.5856, 25.4652]},
        "properties": {
            "mmsi": 563127900,
            "imo": "9432100",
            "name": "MV TEST BULK",
            "ship_category": "Cargo",
            "speed": 11.4,
            "course": 295.0,
            "draught": 10.2,
            "dwt": 58000,
            "flag": "SG",
            "destination": "FUJAIRAH",
            "pos_utc": "2026-12-03T05:00:00Z",
        },
    }
    ship = normalize_public_ship(feature)
    assert ship is not None
    assert ship["mmsi"] == "563127900"
    assert ship["lat"] == 25.4652
    assert ship["lon"] == 56.5856
    assert ship["sog_kn"] == 11.4
    assert ship["cog"] == 295.0
    assert ship["category_bucket"] == "Cargo"
    assert ship["delayed"] is True
    assert "CC BY 4.0" in ship["attribution"]


def test_hormuz_manager_refresh_track_and_429_cooldown(tmp_path):
    root = Path(__file__).resolve().parent.parent
    calls = {"ships": 0, "history": 0}

    def handler(request: httpx.Request) -> httpx.Response:
        if "/api/ship/history" in str(request.url):
            calls["history"] += 1
            return httpx.Response(
                200,
                json={
                    "points": [
                        {"lat": 25.5, "lon": 56.6, "speed": 10.0, "course": 310, "utc": "2026-12-03T04:00:00Z"},
                        {"lat": 25.6, "lon": 56.5, "speed": 10.5, "course": 312, "utc": "2026-12-03T04:30:00Z"},
                    ]
                },
            )
        calls["ships"] += 1
        if calls["ships"] == 1:
            return httpx.Response(
                200,
                json={
                    "type": "FeatureCollection",
                    "features": [
                        {
                            "type": "Feature",
                            "geometry": {"type": "Point", "coordinates": [56.5, 25.6]},
                            "properties": {"mmsi": "563127900", "name": "MV HORMUZ", "category": "Tankers"},
                        },
                        {
                            "type": "Feature",
                            "geometry": {"type": "Point", "coordinates": [40.0, 15.0]},
                            "properties": {"mmsi": "123456789", "name": "OUTSIDE BBOX", "category": "Cargo"},
                        },
                    ],
                },
            )
        return httpx.Response(429)

    manager = HormuzPublicFeedManager(
        tmp_path / "latest.json",
        root / "data" / "hormuz_reference.json",
        client_factory=lambda: httpx.AsyncClient(transport=httpx.MockTransport(handler)),
    )
    payload = asyncio.run(manager.refresh(force=True))
    assert payload["raw_count"] == 2
    assert payload["vessel_count"] == 1
    assert payload["categories"]["Tankers"] == 1

    # Forced refresh hitting 429 preserves cached vessels cleanly
    throttled = asyncio.run(manager.refresh(force=True))
    assert throttled["rate_limited"] is True
    assert throttled["vessel_count"] == 1

    track = asyncio.run(manager.get_track("563127900", hours=48))
    assert len(track["points"]) == 0  # skipped while cooldown active

    manager.cooldown_until = None
    track_ok = asyncio.run(manager.get_track("656074", hours=48))
    assert len(track_ok["points"]) == 2
    assert track_ok["points"][0]["lat"] == 25.5
    with pytest.raises(ValueError):
        asyncio.run(manager.get_track("12", hours=48))


def test_trail_endpoint_accepts_public_vessel_ids(monkeypatch):
    import app as app_mod

    async def fake_track(mmsi, hours=48):
        return {
            "mmsi": str(mmsi),
            "hours": hours,
            "points": [{"time": "2026-12-03T05:00:00Z", "lat": 25.5, "lon": 56.6, "sog_kn": 10.0, "cog": 300.0}],
            "source": "hormuz.data-tracking.net (CC BY 4.0)",
        }

    monkeypatch.setattr(app_mod.hormuz_monitor, "get_track", fake_track)
    with TestClient(app) as client:
        res = client.get("/api/ais/trail/5831724?hours=168&limit=1000")
        assert res.status_code == 200
        body = res.json()
        assert body["mmsi"] == "5831724"
        assert len(body["points"]) == 1
        assert "CC BY 4.0" in body["source"]


def test_dual_source_merge_combines_live_and_public_metadata():
    live = [
        {"mmsi": "563127900", "name": "MV LIVE", "lat": 26.2, "lon": 56.4, "sog_kn": 12.1, "ship_type": "Tanker"}
    ]
    public = [
        {
            "mmsi": "563127900",
            "name": "MV LIVE",
            "lat": 26.18,
            "lon": 56.42,
            "dwt": 115000,
            "draught": 14.5,
            "flag": "SG",
            "category_bucket": "Tankers",
            "attribution": "hormuz.data-tracking.net (CC BY 4.0)",
        },
        {
            "mmsi": "477000111",
            "name": "MV DELAYED",
            "lat": 26.1,
            "lon": 56.3,
            "ship_type": "Cargo",
            "category_bucket": "Cargo",
            "attribution": "hormuz.data-tracking.net (CC BY 4.0)",
        },
    ]
    merged, summary = _merge_hormuz_vessels(live, public, query="", mmsis=[], max_vessels=500)
    assert len(merged) == 2
    assert merged[0]["lat"] == 26.2  # preserved fresher live coordinate
    assert merged[0]["dwt"] == 115000
    assert merged[0]["source_feed"] == "aisstream+hormuz_public_ais"
    assert summary["vessel_count"] == 2
    assert summary["live_count"] == 1
    assert summary["public_added_count"] == 1
    assert summary["categories"]["Tankers"] == 1
    assert summary["categories"]["Cargo"] == 1


def test_hormuz_reference_endpoint_and_permissions():
    policy = requirements("/api/ais/hormuz/reference", "GET", {})
    assert policy == (["live_ais"], False)
    assert can({"permissions": {"live_ais": "view"}}, *policy[0])
    with TestClient(app) as client:
        res = client.get("/api/ais/hormuz/reference")
        assert res.status_code == 200
        data = res.json()
        assert len(data["lanes"]) == 2
        assert len(data["landmarks"]) >= 6
