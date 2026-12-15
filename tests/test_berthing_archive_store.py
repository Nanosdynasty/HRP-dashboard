import httpx
import pytest
import json
import re

from berthing_archive_store import BerthingArchiveStore


def test_private_archive_uses_service_key_and_bounded_queries():
    requests = []

    def respond(request):
        requests.append(request)
        assert request.headers["authorization"] == "Bearer private-test-key"
        assert request.url.path == "/rest/v1/hrp_berthing_archive"
        if "feed_name" in request.url.params:
            return httpx.Response(200, json=[{"archive_date": "2026-12-01"}])
        return httpx.Response(200, json=[{"feed_name": "vessels.json", "payload": {"vessels": []}}])

    store = BerthingArchiveStore("https://example.supabase.co", "private-test-key",
                                 httpx.Client(transport=httpx.MockTransport(respond)))
    assert store.dates() == [{"archive_date": "2026-12-01"}]
    assert store.snapshots("2026-12-01")[0]["feed_name"] == "vessels.json"
    assert requests[0].url.params["limit"] == "1000"
    assert requests[1].url.params["limit"] == "30"
    assert requests[1].url.params["archive_date"] == "eq.2026-12-01"
    with pytest.raises(ValueError):
        store.snapshots("2026-12-01&feed_name=neq.vessels.json")


def test_archive_upsert_snapshots_skips_config_and_uses_merge_duplicates():
    captured = []

    def respond(request):
        captured.append(request)
        assert request.method == "POST"
        assert request.headers["Prefer"] == "resolution=merge-duplicates,return=minimal"
        assert request.url.params["on_conflict"] == "archive_date,feed_name"
        return httpx.Response(201)

    store = BerthingArchiveStore("https://example.supabase.co", "private-test-key",
                                 httpx.Client(transport=httpx.MockTransport(respond)))
    count = store.upsert_snapshots(
        "2026-12-02",
        {
            "vessels.json": {"source": {"report_date": "2026-12-02"}, "vessels": [{"vessel_name": "MV TEST"}]},
            "supabase-config.json": {"url": "ignore"},
        },
        recorded_at="2026-12-02T12:00:00+05:30",
    )
    assert count == 1
    assert b"supabase-config.json" not in captured[0].content
    assert b"2026-12-02" in captured[0].content
    row = json.loads(captured[0].content)[0]
    assert re.fullmatch(r"[0-9a-f]{64}", row["sha256"])
    assert row["vessel_count"] == 1
