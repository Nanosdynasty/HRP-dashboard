import hashlib
import json

import httpx
import pytest

from supabase_snapshot_store import SnapshotStore


def test_publish_and_read_validated_private_snapshot():
    objects = {}
    active = []

    def respond(request):
        assert request.headers["apikey"] == "server-test-key"
        assert request.headers["authorization"] == "Bearer server-test-key"
        if request.url.path == "/rest/v1/hrp_snapshot_versions":
            return httpx.Response(200, json=active)
        if request.url.path.startswith("/storage/v1/object/authenticated/"):
            return httpx.Response(200, content=objects[request.url.path.replace("/storage/v1/object/authenticated", "/storage/v1/object")])
        if request.url.path.startswith("/storage/v1/object/hrp-private/"):
            objects[request.url.path] = request.content
            return httpx.Response(200, json={"Key": request.url.path})
        if request.url.path == "/rest/v1/rpc/hrp_publish_snapshot":
            row = json.loads(request.content)
            active[:] = [{"dataset": row["p_dataset"], "object_key": row["p_object_key"],
                          "byte_count": row["p_byte_count"], "sha256": row["p_sha256"]}]
            return httpx.Response(200, json="snapshot-id")
        raise AssertionError(request.url.path)

    client = httpx.Client(transport=httpx.MockTransport(respond))
    store = SnapshotStore("https://example.supabase.co", "server-test-key", client)
    result = store.publish_json("weather/bmkg", {"rows": [{"port": "Indonesia"}]},
                                source_url="https://example.org/source", source_observed_at="2026-12-01T00:00:00Z",
                                validation={"passed": True})
    assert result["snapshot_id"] == "snapshot-id"
    assert result["byte_count"] == len(next(iter(objects.values())))
    payload, metadata = store.read_json("weather/bmkg")
    assert payload == {"rows": [{"port": "Indonesia"}]}
    assert metadata["sha256"] == hashlib.sha256(next(iter(objects.values()))).hexdigest()


def test_unvalidated_or_unsafe_dataset_is_not_uploaded():
    client = httpx.Client(transport=httpx.MockTransport(lambda request: pytest.fail("Network must not be used")))
    store = SnapshotStore("https://example.supabase.co", "server-test-key", client)
    with pytest.raises(ValueError, match="validated"):
        store.publish_json("weather/bmkg", {}, source_url=None, source_observed_at=None,
                           validation={"passed": False})
    with pytest.raises(ValueError, match="dataset"):
        store.publish_json("../secrets", {}, source_url=None, source_observed_at=None,
                           validation={"passed": True})


def test_failed_activation_does_not_claim_publication():
    uploads = []
    deleted = []

    def respond(request):
        if request.method == "DELETE":
            deleted.extend(json.loads(request.content)["prefixes"])
            return httpx.Response(200, json=[])
        if request.url.path.startswith("/storage/v1/object/"):
            uploads.append(request.url.path)
            return httpx.Response(200, json={})
        if request.url.path == "/rest/v1/rpc/hrp_publish_snapshot":
            return httpx.Response(409, json={"message": "older observation"})
        raise AssertionError(request.url.path)

    store = SnapshotStore("https://example.supabase.co", "server-test-key",
                          httpx.Client(transport=httpx.MockTransport(respond)))
    with pytest.raises(httpx.HTTPStatusError):
        store.publish_json("weather/bmkg", {"rows": []}, source_url=None,
                           source_observed_at="2026-11-01T00:00:00Z", validation={"passed": True})
    assert len(uploads) == 1
    assert deleted == [uploads[0].removeprefix("/storage/v1/object/hrp-private/")]
