"""Versioned private snapshot transport for stateless HRP workers.

The service-role key belongs only in server environment configuration. Browser
code must never import this module or receive its Authorization headers.
"""
from __future__ import annotations

import gzip
import hashlib
import io
import json
import logging
import os
import re
import tempfile
import uuid
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote

import httpx
from supabase_api_key import privileged_headers, privileged_key


BUCKET = "hrp-private"
log = logging.getLogger("supabase_snapshots")
MAX_OBJECT_BYTES = 50 * 1024 * 1024
MAX_JSON_BYTES = 128 * 1024 * 1024
DATASET_RE = re.compile(r"^[a-z0-9][a-z0-9_/-]*$")


class SnapshotStore:
    def __init__(self, url: str, service_key: str, client: httpx.Client | None = None):
        if not url.startswith("https://") or not service_key:
            raise ValueError("A Supabase HTTPS URL and server-only service key are required")
        self.url = url.rstrip("/")
        self.client = client or httpx.Client(timeout=60)
        self.headers = privileged_headers(service_key)

    @classmethod
    def from_env(cls) -> "SnapshotStore":
        return cls(
            os.getenv("SUPABASE_URL", "").strip(),
            privileged_key(),
        )

    @staticmethod
    def _dataset(value: str) -> str:
        if not DATASET_RE.fullmatch(value) or ".." in value or "//" in value:
            raise ValueError("Invalid snapshot dataset")
        return value

    def active(self, dataset: str) -> dict | None:
        dataset = self._dataset(dataset)
        response = self.client.get(
            self.url + "/rest/v1/hrp_snapshot_versions",
            headers=self.headers,
            params={
                "dataset": "eq." + dataset,
                "is_active": "eq.true",
                "select": "dataset,object_key,sha256,byte_count,source_url,source_observed_at,fetched_at,published_at,validation",
                "limit": "1",
            },
        )
        response.raise_for_status()
        rows = response.json()
        return rows[0] if rows else None

    def read_json(self, dataset: str, metadata: dict | None = None) -> tuple[dict | list, dict] | None:
        metadata = metadata if metadata is not None else self.active(dataset)
        if metadata is None:
            return None
        object_key = metadata["object_key"]
        if not object_key.startswith(dataset + "/") or ".." in object_key:
            raise ValueError("Snapshot object key does not match dataset")
        response = self.client.get(
            self.url + f"/storage/v1/object/authenticated/{BUCKET}/" + quote(object_key, safe="/"),
            headers=self.headers,
        )
        response.raise_for_status()
        compressed = response.content
        if len(compressed) != metadata["byte_count"] or hashlib.sha256(compressed).hexdigest() != metadata["sha256"]:
            raise ValueError("Snapshot content failed size or SHA-256 validation")
        with gzip.GzipFile(fileobj=io.BytesIO(compressed)) as stream:
            raw = stream.read(MAX_JSON_BYTES + 1)
        if len(raw) > MAX_JSON_BYTES:
            raise ValueError("Snapshot JSON exceeds the safe read limit")
        return json.loads(raw), metadata

    def hydrate_json_file(self, dataset: str, target: Path, metadata: dict | None = None) -> dict | None:
        """Restore an active private snapshot into disposable function storage."""
        result = self.read_json(dataset, metadata)
        if result is None:
            return None
        payload, metadata = result
        target.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=target.parent,
                                         prefix=".snapshot-", suffix=".json", delete=False) as output:
            temporary = Path(output.name)
            json.dump(payload, output, ensure_ascii=False, allow_nan=False)
        try:
            temporary.replace(target)
        finally:
            temporary.unlink(missing_ok=True)
        return metadata

    def publish_json(
        self,
        dataset: str,
        payload: dict | list,
        *,
        source_url: str | None,
        source_observed_at: str | None,
        validation: dict,
    ) -> dict:
        dataset = self._dataset(dataset)
        if validation.get("passed") is not True:
            raise ValueError("Only validated snapshots may be published")
        raw = json.dumps(payload, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode("utf-8")
        if len(raw) > MAX_JSON_BYTES:
            raise ValueError("Snapshot JSON exceeds the safe read limit")
        compressed = gzip.compress(raw, compresslevel=6, mtime=0)
        if len(compressed) > MAX_OBJECT_BYTES:
            raise ValueError("Snapshot exceeds the private bucket object limit")
        object_key = dataset + "/" + uuid.uuid4().hex + ".json.gz"
        digest = hashlib.sha256(compressed).hexdigest()
        fetched_at = datetime.now(timezone.utc).isoformat()
        response = self.client.post(
            self.url + f"/storage/v1/object/{BUCKET}/" + quote(object_key, safe="/"),
            headers={**self.headers, "Content-Type": "application/gzip", "x-upsert": "false"},
            content=compressed,
        )
        response.raise_for_status()
        parameters = {
            "p_dataset": dataset,
            "p_object_key": object_key,
            "p_source_url": source_url,
            "p_source_observed_at": source_observed_at,
            "p_fetched_at": fetched_at,
            "p_sha256": digest,
            "p_byte_count": len(compressed),
            "p_content_type": "application/gzip",
            "p_validation": validation,
        }
        try:
            response = self.client.post(
                self.url + "/rest/v1/rpc/hrp_publish_snapshot",
                headers={**self.headers, "Content-Type": "application/json"},
                json=parameters,
            )
            response.raise_for_status()
        except Exception:
            # The active pointer was not changed. Remove only this freshly
            # uploaded object through Storage, never through storage.objects.
            try:
                cleanup = self.client.request(
                    "DELETE", self.url + f"/storage/v1/object/{BUCKET}",
                    headers={**self.headers, "Content-Type": "application/json"},
                    json={"prefixes": [object_key]},
                )
                cleanup.raise_for_status()
            except httpx.HTTPError:
                log.warning("Snapshot activation failed and object cleanup failed: %s", dataset)
            raise
        return {"snapshot_id": response.json(), "dataset": dataset, "object_key": object_key,
                "sha256": digest, "byte_count": len(compressed), "fetched_at": fetched_at}
