"""Read-through mirror of private, versioned Supabase snapshots for Vercel.

All writes go to the function's disposable /tmp directory. A failed remote
read never replaces the last validated local copy. This module does not run
collectors or publish source data from an HTTP request.
"""
from __future__ import annotations

import logging
import os
import threading
import time
from datetime import datetime
from pathlib import Path

import httpx

from supabase_snapshot_store import SnapshotStore
from supabase_api_key import privileged_key


log = logging.getLogger("cloud_snapshots")

SNAPSHOT_PATHS = {
    "weather/imd": "_imd_coastal_weather/latest.json",
    "weather/bmkg": "_bmkg_marine_weather/latest.json",
    "weather/sea": "_sea_marine_weather/latest.json",
    "weather/major_ports": "_major_port_weather/latest.json",
    "weather/port_weather": "_port_weather/latest.json",
    "weather/cyclones": "_global_cyclones/latest.json",
    "rivers/levels": "_river_levels/latest.json",
    "news/feed": "_news_intelligence/latest.json",
    "notices/authority": "_authority_notices/latest.json",
    "power/npp_cache": "_npp_cache/power_dashboard.json",
    "sources/india": "_india_sources.json",
    "berthing/feeds": "_berthing_status/all_feeds.json",
    "ais/hormuz": "_hormuz_ais/latest.json",
}

BERTHING_FEED_FILES = (
    "vessels.json", "supplemental-ports.json", "adani-ports.json",
    "kamarajar-port.json", "deendayal-port.json", "voc-port.json",
    "mormugao-port.json", "kakinada-port.json", "visakhapatnam-port.json",
    "new-mangalore-port.json", "v-ocean-ports.json",
    "meta-berthing-candidates.json", "official-source-status.json",
    "source-registry.json",
)


def validate_snapshot(dataset: str, payload: object) -> None:
    """Reject malformed copies before they can replace a working snapshot."""
    if dataset not in SNAPSHOT_PATHS or not isinstance(payload, dict):
        raise ValueError("Unknown dataset or malformed snapshot root")
    if dataset.startswith("weather/") or dataset in {"rivers/levels", "news/feed"}:
        if not isinstance(payload.get("rows"), list):
            raise ValueError("Snapshot rows must be a list")
    elif dataset == "notices/authority":
        if not isinstance(payload.get("notices"), list):
            raise ValueError("Authority notices must be a list")
    elif dataset == "sources/india":
        if not isinstance(payload.get("sources"), list):
            raise ValueError("Source catalog must be a list")
    elif dataset == "ais/hormuz":
        if not isinstance(payload.get("vessels"), list):
            raise ValueError("Hormuz AIS vessels must be a list")
    elif dataset == "power/npp_cache" and not isinstance(payload.get("quality_checks"), (dict, list)):
        raise ValueError("NPP quality checks are missing")
    elif dataset == "berthing/feeds":
        if not isinstance(payload.get("feeds"), dict) or set(payload["feeds"]) != set(BERTHING_FEED_FILES):
            raise ValueError("Berthing snapshot must contain the reviewed feed set")
        if any(not isinstance(value, dict) for value in payload["feeds"].values()):
            raise ValueError("Berthing feed payload is invalid")
    observed = payload.get("fetched_at") or payload.get("checked_at") or payload.get("generated_at")
    if not isinstance(observed, str):
        raise ValueError("Snapshot has no source check timestamp")
    try:
        datetime.fromisoformat(observed.replace("Z", "+00:00"))
    except ValueError as exc:
        raise ValueError("Snapshot source time is invalid") from exc


class CloudSnapshotMirror:
    def __init__(self, root: Path, store: SnapshotStore, check_seconds: int = 300):
        self.root = root
        self.store = store
        self.check_seconds = max(30, check_seconds)
        self._checked: dict[str, float] = {}
        self._hashes: dict[str, str] = {}
        self.last_error: dict[str, str] = {}
        self._lock = threading.Lock()

    @classmethod
    def from_env(cls, root: Path) -> "CloudSnapshotMirror | None":
        if not (os.getenv("VERCEL") and os.getenv("HRP_CLOUD_AUTH", "").lower() == "true"):
            return None
        if not privileged_key():
            return None
        return cls(root, SnapshotStore.from_env())

    def ensure(self, dataset: str) -> bool:
        """Return true only if a newly verified version replaced the local copy."""
        if dataset not in SNAPSHOT_PATHS:
            raise ValueError("Unknown snapshot dataset")
        with self._lock:
            now = time.monotonic()
            last_checked = self._checked.get(dataset)
            if last_checked is not None and now - last_checked < self.check_seconds:
                return False
            target = self.root / SNAPSHOT_PATHS[dataset]
            try:
                metadata = self.store.active(dataset)
                if not metadata:
                    self.last_error[dataset] = "NoActiveSnapshot"
                    self._checked[dataset] = now
                    return False
                digest = metadata["sha256"]
                if self._hashes.get(dataset) == digest and target.is_file():
                    self._checked[dataset] = now
                    return False
                result = self.store.read_json(dataset, metadata)
                if result is None:
                    self.last_error[dataset] = "SnapshotObjectMissing"
                    return False
                payload, _ = result
                validate_snapshot(dataset, payload)
                # hydrate_json_file validates and writes atomically; the
                # second read would repeat the download, so write here.
                from tempfile import NamedTemporaryFile
                import json
                target.parent.mkdir(parents=True, exist_ok=True)
                with NamedTemporaryFile(mode="w", encoding="utf-8", dir=target.parent,
                                        prefix=".snapshot-", suffix=".json", delete=False) as output:
                    temporary = Path(output.name)
                    json.dump(payload, output, ensure_ascii=False, allow_nan=False)
                try:
                    temporary.replace(target)
                finally:
                    temporary.unlink(missing_ok=True)
                self._hashes[dataset] = digest
                self.last_error.pop(dataset, None)
                self._checked[dataset] = now
                return True
            except (OSError, ValueError, KeyError, TypeError, httpx.HTTPError) as exc:
                self.last_error[dataset] = f"{type(exc).__name__}:{exc.response.status_code}" if isinstance(exc, httpx.HTTPStatusError) else type(exc).__name__
                log.warning("Snapshot mirror could not load %s: %s", dataset, type(exc).__name__)
                self._checked[dataset] = now
                return False

    def ensure_many(self, datasets: list[str]) -> set[str]:
        return {dataset for dataset in datasets if self.ensure(dataset)}

    def mark_published(self, dataset: str, digest: str) -> None:
        with self._lock:
            self._hashes[dataset] = digest
            self._checked[dataset] = time.monotonic()

