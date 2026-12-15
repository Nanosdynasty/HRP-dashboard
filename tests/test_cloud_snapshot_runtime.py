import json

import pytest

from cloud_snapshot_runtime import CloudSnapshotMirror, validate_snapshot


def test_mirror_keeps_validated_copy_when_new_version_is_invalid(tmp_path):
    class Store:
        digest = "first"
        payload = {"fetched_at": "2026-12-01T00:00:00Z", "rows": [{"id": 1}]}

        def active(self, dataset):
            assert dataset == "weather/imd"
            return {"sha256": self.digest}

        def read_json(self, dataset, metadata):
            return self.payload, metadata

    store = Store()
    mirror = CloudSnapshotMirror(tmp_path, store, check_seconds=30)
    target = tmp_path / "_imd_coastal_weather/latest.json"
    assert mirror.ensure("weather/imd")
    assert json.loads(target.read_text(encoding="utf-8"))["rows"] == [{"id": 1}]
    store.digest = "second"
    store.payload = {"fetched_at": "2026-12-01T00:00:00Z", "rows": "invalid"}
    mirror._checked.clear()
    assert mirror.ensure("weather/imd") is False
    assert mirror.last_error["weather/imd"] == "ValueError"
    assert json.loads(target.read_text(encoding="utf-8"))["rows"] == [{"id": 1}]
    assert mirror._hashes["weather/imd"] == "first"


def test_mirror_does_not_repeat_unchanged_download(tmp_path):
    class Store:
        reads = 0

        def active(self, dataset):
            return {"sha256": "same"}

        def read_json(self, dataset, metadata):
            self.reads += 1
            return {"fetched_at": "2026-12-01T00:00:00Z", "rows": []}, metadata

    store = Store()
    mirror = CloudSnapshotMirror(tmp_path, store, check_seconds=30)
    assert mirror.ensure("weather/imd") is True
    mirror._checked.clear()
    assert mirror.ensure("weather/imd") is False
    assert store.reads == 1


def test_mirror_fetches_on_first_check_when_worker_uptime_is_short(monkeypatch, tmp_path):
    class Store:
        def active(self, dataset):
            return {"sha256": "first"}

        def read_json(self, dataset, metadata):
            return {"fetched_at": "2026-12-15T00:00:00Z", "rows": []}, metadata

    monkeypatch.setattr("cloud_snapshot_runtime.time.monotonic", lambda: 5.0)
    mirror = CloudSnapshotMirror(tmp_path, Store(), check_seconds=300)
    assert mirror.ensure("weather/imd") is True


def test_snapshot_requires_matching_shape_and_timestamp():
    with pytest.raises(ValueError):
        validate_snapshot("news/feed", {"rows": []})
    with pytest.raises(ValueError):
        validate_snapshot("weather/imd", {"fetched_at": "2026-12-01", "rows": {}})
