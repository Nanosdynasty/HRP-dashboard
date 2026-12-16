"""Self-updating Vessel Berthing Status refresh service for local and cloud runtimes."""
from __future__ import annotations

import asyncio
import json
import logging
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path
from tempfile import NamedTemporaryFile
from typing import Any

# Vercel traces imports from the application entrypoint. The collectors run in
# subprocesses, so declare their parser dependencies here to package them.
import pdfplumber  # noqa: F401
from bs4 import BeautifulSoup  # noqa: F401

from berthing_archive_store import BerthingArchiveStore
from cloud_snapshot_runtime import BERTHING_FEED_FILES, validate_snapshot
from meta_berthing_collector import collect_pending_sources

log = logging.getLogger("berthing-refresh")

IST = timezone(timedelta(hours=5, minutes=30))
REFRESH_SECONDS = 60 * 60
FAILED_RETRY_SECONDS = 10 * 60

ADAPTER_JOBS = (
    ("fetch_paradip.py", [], "vessels.json"),
    ("fetch_adani.py", [], "adani-ports.json"),
    ("fetch_kamarajar.py", [], "kamarajar-port.json"),
    ("fetch_deendayal.py", [], "deendayal-port.json"),
    ("fetch_voc.py", [], "voc-port.json"),
    ("fetch_mormugao.py", [], "mormugao-port.json"),
    ("fetch_three_ports.py", ["kakinada"], "kakinada-port.json"),
    ("fetch_three_ports.py", ["visakhapatnam"], "visakhapatnam-port.json"),
    ("fetch_three_ports.py", ["new-mangalore"], "new-mangalore-port.json"),
    ("fetch_v_ocean.py", [], "v-ocean-ports.json"),
)


def _atomic_write_bytes(target: Path, content: bytes) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.is_file() and target.read_bytes() == content:
        return
    with NamedTemporaryFile(
        mode="wb",
        dir=target.parent,
        prefix=f".{target.name}-",
        suffix=".tmp",
        delete=False,
    ) as handle:
        temp_path = Path(handle.name)
        handle.write(content)
    try:
        os.replace(temp_path, target)
    finally:
        temp_path.unlink(missing_ok=True)


def _seed_work_dir(base_dir: Path, upload_dir: Path, work_dir: Path) -> None:
    work_dir.mkdir(parents=True, exist_ok=True)
    mirrored = upload_dir / "_berthing_status" / "all_feeds.json"
    mirrored_feeds: dict[str, Any] = {}
    if mirrored.is_file():
        try:
            mirrored_feeds = json.loads(mirrored.read_text(encoding="utf-8")).get("feeds") or {}
        except (OSError, ValueError):
            mirrored_feeds = {}
    for name in BERTHING_FEED_FILES:
        dest = work_dir / name
        if isinstance(mirrored_feeds.get(name), dict):
            _atomic_write_bytes(
                dest,
                (json.dumps(mirrored_feeds[name], ensure_ascii=False, indent=2) + "\n").encode("utf-8"),
            )
            continue
        for candidate in (
            base_dir / "data" / "berthing_status" / name,
            base_dir / "berthing_refresh" / "data" / name,
            base_dir / "static" / "berthing-app" / "data" / name,
        ):
            if candidate.is_file():
                _atomic_write_bytes(dest, candidate.read_bytes())
                break


def _hydrate_cloud_seed(upload_dir: Path) -> None:
    """Start a stateless cloud refresh from the last validated shared snapshot."""
    if not os.getenv("VERCEL") or not os.getenv("SUPABASE_URL", "").strip():
        return
    from supabase_api_key import privileged_key
    if not privileged_key():
        return
    try:
        from supabase_snapshot_store import SnapshotStore
        result = SnapshotStore.from_env().read_json("berthing/feeds")
        if result is None:
            return
        payload, _ = result
        validate_snapshot("berthing/feeds", payload)
        _atomic_write_bytes(
            upload_dir / "_berthing_status" / "all_feeds.json",
            json.dumps(payload, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode("utf-8"),
        )
    except Exception as exc:
        log.warning("Could not hydrate the active berthing snapshot: %s", type(exc).__name__)


def _run_job(
    refresh_root: Path,
    work_dir: Path,
    script: str,
    extra_args: list[str],
    output_name: str,
    timeout_sec: int,
) -> dict[str, Any]:
    target = work_dir / output_name
    cmd = [sys.executable, str(refresh_root / "scripts" / script), *extra_args, "--output", str(target)]
    label = script + (":" + extra_args[0] if extra_args else "")
    try:
        completed = subprocess.run(
            cmd,
            cwd=refresh_root,
            env=_collector_env(),
            text=True,
            capture_output=True,
            timeout=timeout_sec,
        )
        return {
            "source": label,
            "output": output_name,
            "ok": completed.returncode == 0,
            "message": (completed.stdout if completed.returncode == 0 else completed.stderr)[-300:].strip(),
        }
    except (OSError, subprocess.TimeoutExpired) as exc:
        return {"source": label, "output": output_name, "ok": False, "message": str(exc)[:300]}


def _collector_env() -> dict[str, str]:
    """Give child collectors the same dependency paths as the Vercel app."""
    env = os.environ.copy()
    paths = [str(path) for path in sys.path if path]
    if env.get("PYTHONPATH"):
        paths.extend(path for path in env["PYTHONPATH"].split(os.pathsep) if path)
    env["PYTHONPATH"] = os.pathsep.join(dict.fromkeys(paths))
    return env


def _latest_generated_at(feeds: dict[str, dict[str, Any]]) -> str:
    candidates: list[str] = []
    for payload in feeds.values():
        ts = payload.get("generated_at") or payload.get("fetched_at") or payload.get("checked_at")
        if isinstance(ts, str):
            try:
                datetime.fromisoformat(ts.replace("Z", "+00:00"))
                candidates.append(ts)
            except ValueError:
                pass
    return max(candidates) if candidates else datetime.now(timezone.utc).isoformat()


def _same_instant(left: str | None, right: str | None) -> bool:
    if not left or not right:
        return False
    try:
        return datetime.fromisoformat(left.replace("Z", "+00:00")) == datetime.fromisoformat(right.replace("Z", "+00:00"))
    except ValueError:
        return False


def _feed_report_date(payload: dict[str, Any] | None) -> str:
    if not isinstance(payload, dict):
        return ""
    src = payload.get("source")
    if isinstance(src, dict) and isinstance(src.get("report_date"), str):
        return src["report_date"][:10]
    sources = payload.get("sources")
    if isinstance(sources, list):
        dates = [row["report_date"][:10] for row in sources if isinstance(row, dict) and isinstance(row.get("report_date"), str)]
        if dates:
            return max(dates)
    return str(payload.get("report_date") or "")[:10]


def _capture_feeds(work_dir: Path) -> dict[str, dict[str, Any]]:
    snapshot: dict[str, dict[str, Any]] = {}
    for _, _, output_name in ADAPTER_JOBS:
        target = work_dir / output_name
        if not target.is_file():
            continue
        try:
            data = json.loads(target.read_text(encoding="utf-8"))
            if isinstance(data, dict):
                snapshot[output_name] = data
        except (OSError, ValueError):
            continue
    return snapshot


def _protect_from_regression(
    work_dir: Path,
    previous_feeds: dict[str, dict[str, Any]],
    jobs: list[dict[str, Any]],
) -> None:
    """Keep valid previously loaded vessels if an adapter returned empty/corrupt/older output."""
    source_to_output = {
        script + (":" + extra_args[0] if extra_args else ""): output_name
        for script, extra_args, output_name in ADAPTER_JOBS
    }
    job_by_output: dict[str, list[dict[str, Any]]] = {}
    for job in jobs:
        out = job.get("output") or source_to_output.get(job.get("source", ""))
        if out:
            job_by_output.setdefault(out, []).append(job)

    for output_name, old_payload in previous_feeds.items():
        target = work_dir / output_name
        old_vessels = old_payload.get("vessels") or []
        old_date = _feed_report_date(old_payload)
        try:
            new_payload = json.loads(target.read_text(encoding="utf-8")) if target.is_file() else None
        except (OSError, ValueError):
            new_payload = None

        restore_full = not isinstance(new_payload, dict)
        restore_vessels_only = False
        if not restore_full and old_vessels:
            new_vessels = new_payload.get("vessels") or []
            new_date = _feed_report_date(new_payload)
            if not new_vessels:
                restore_vessels_only = True
            elif old_date and new_date and new_date < old_date:
                restore_full = True

        if restore_full:
            _atomic_write_bytes(
                target,
                (json.dumps(old_payload, indent=2, ensure_ascii=False) + "\n").encode("utf-8"),
            )
            for job in job_by_output.get(output_name, []):
                job["carried_forward"] = True
        elif restore_vessels_only:
            merged_payload = {**new_payload, "vessels": list(old_vessels)}
            _atomic_write_bytes(
                target,
                (json.dumps(merged_payload, indent=2, ensure_ascii=False) + "\n").encode("utf-8"),
            )
            for job in job_by_output.get(output_name, []):
                job["carried_forward"] = True


def _record_run(upload_dir: Path, report: dict[str, Any]) -> None:
    try:
        logs_dir = upload_dir / "_berthing_refresh"
        logs_dir.mkdir(parents=True, exist_ok=True)
        with (logs_dir / "runs.jsonl").open("a", encoding="utf-8") as handle:
            handle.write(json.dumps(report, ensure_ascii=False) + "\n")
    except OSError:
        pass


def publish_berthing_snapshot(upload_dir: Path) -> dict[str, Any]:
    """Publish local all_feeds.json to Supabase Storage and daily archive table when configured."""
    url = os.getenv("SUPABASE_URL", "").strip()
    if not url:
        return {"storage_published": False, "storage_available": False, "archive_rows": 0}
    from supabase_api_key import privileged_key
    from supabase_snapshot_store import SnapshotStore

    if not privileged_key():
        return {"storage_published": False, "storage_available": False, "archive_rows": 0}
    all_feeds_path = upload_dir / "_berthing_status" / "all_feeds.json"
    if not all_feeds_path.is_file():
        return {"storage_published": False, "storage_available": False, "archive_rows": 0}
    payload = json.loads(all_feeds_path.read_text(encoding="utf-8"))
    store = SnapshotStore.from_env()
    source_time = payload.get("generated_at")
    active = store.active("berthing/feeds")
    storage_published = False
    if not active or not _same_instant(active.get("source_observed_at"), source_time):
        store.publish_json(
            "berthing/feeds",
            payload,
            source_url=None,
            source_observed_at=source_time,
            validation={"passed": True, "kind": "scheduled_berthing_refresh", "feed_count": len(payload.get("feeds") or {})},
        )
        storage_published = True

    archive_rows = 0
    feeds = payload.get("feeds") or {}
    if isinstance(feeds, dict) and feeds:
        day = datetime.now(IST).date().isoformat()
        archive_rows = BerthingArchiveStore.from_env().upsert_snapshots(day, feeds)
    return {"storage_published": storage_published, "storage_available": True, "archive_rows": archive_rows}


def refresh_berthing_feeds(
    base_dir: Path,
    upload_dir: Path,
    *,
    include_meta: bool = True,
    timeout_sec: int | None = None,
) -> dict[str, Any]:
    """Run official Indian port berthing adapters into a writable mirror and update local data."""
    refresh_root = base_dir / "berthing_refresh"
    if not (refresh_root / "scripts").is_dir():
        raise FileNotFoundError("berthing_refresh/scripts is not available in this runtime")

    effective_timeout = timeout_sec if timeout_sec is not None else (30 if os.getenv("VERCEL") else 25)
    work_dir = upload_dir / "_berthing_refresh_work"
    _hydrate_cloud_seed(upload_dir)
    _seed_work_dir(base_dir, upload_dir, work_dir)
    previous_feeds = _capture_feeds(work_dir)
    started_at = datetime.now(timezone.utc).isoformat()

    with ThreadPoolExecutor(max_workers=len(ADAPTER_JOBS)) as pool:
        futures = [
            pool.submit(_run_job, refresh_root, work_dir, script, extra_args, output_name, effective_timeout)
            for script, extra_args, output_name in ADAPTER_JOBS
        ]
        jobs = [future.result() for future in futures]

    _protect_from_regression(work_dir, previous_feeds, jobs)

    status_cmd = [
        sys.executable,
        str(refresh_root / "scripts" / "build_source_status.py"),
        "--data-dir",
        str(work_dir),
    ]
    status_run = subprocess.run(status_cmd, cwd=refresh_root, env=_collector_env(), text=True, capture_output=True, timeout=20)
    if status_run.returncode != 0:
        raise RuntimeError("Official source status build failed: " + status_run.stderr[-300:])

    if include_meta and os.getenv("META_MODEL_API_KEY", "").strip():
        try:
            registry = json.loads((work_dir / "source-registry.json").read_text(encoding="utf-8"))
            source_status = json.loads((work_dir / "official-source-status.json").read_text(encoding="utf-8"))
            ai_payload = collect_pending_sources(registry, source_status, base_dir)
            _atomic_write_bytes(
                work_dir / "meta-berthing-candidates.json",
                (json.dumps(ai_payload, indent=2, ensure_ascii=False) + "\n").encode("utf-8"),
            )
        except Exception as exc:
            log.warning("Meta berthing candidate check skipped: %s", type(exc).__name__)

    feeds = {
        name: json.loads((work_dir / name).read_text(encoding="utf-8"))
        for name in BERTHING_FEED_FILES
    }
    generated_at = _latest_generated_at(feeds)
    all_feeds_payload = {"generated_at": generated_at, "feeds": feeds}
    validate_snapshot("berthing/feeds", all_feeds_payload)

    all_feeds_path = upload_dir / "_berthing_status" / "all_feeds.json"
    _atomic_write_bytes(
        all_feeds_path,
        (json.dumps(all_feeds_payload, ensure_ascii=False, separators=(",", ":"), allow_nan=False)).encode("utf-8"),
    )

    if not os.getenv("VERCEL"):
        for target_dir in (base_dir / "data" / "berthing_status", base_dir / "static" / "berthing-app" / "data"):
            for name in BERTHING_FEED_FILES:
                _atomic_write_bytes(target_dir / name, (work_dir / name).read_bytes())

    report = {
        "started_at": started_at,
        "finished_at": datetime.now(timezone.utc).isoformat(),
        "generated_at": generated_at,
        "status": "complete" if all(j["ok"] and not j.get("carried_forward") for j in jobs) else "partial_success",
        "official_feeds_checked": len(jobs),
        "succeeded_jobs": sum(1 for j in jobs if j["ok"]),
        "carried_forward_jobs": sum(1 for j in jobs if j.get("carried_forward")),
        "jobs": jobs,
    }
    return report


class BerthingRefreshManager:
    """Periodic background berthing-feed collector with cloud snapshot sync."""

    def __init__(self, base_dir: Path, upload_dir: Path, *, interval_seconds: int = REFRESH_SECONDS):
        self.base_dir = base_dir
        self.upload_dir = upload_dir
        self.interval_seconds = max(300, interval_seconds)
        self.last_report: dict[str, Any] | None = None
        self.last_error: str | None = None
        self._task: asyncio.Task[None] | None = None
        self._lock = asyncio.Lock()

    def current_generated_at(self) -> datetime | None:
        candidates = (
            self.upload_dir / "_berthing_status" / "all_feeds.json",
            self.base_dir / "data" / "berthing_status" / "official-source-status.json",
        )
        for path in candidates:
            if not path.is_file():
                continue
            try:
                raw = json.loads(path.read_text(encoding="utf-8")).get("generated_at")
                if isinstance(raw, str):
                    parsed = datetime.fromisoformat(raw.replace("Z", "+00:00"))
                    return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)
            except (OSError, ValueError):
                continue
        return None

    def _is_stale(self) -> bool:
        latest = self.current_generated_at()
        if latest is None:
            return True
        return datetime.now(timezone.utc) - latest >= timedelta(seconds=self.interval_seconds)

    async def refresh(self, *, force: bool = False) -> dict[str, Any]:
        async with self._lock:
            if not force and not self._is_stale() and self.last_report is not None:
                return self.last_report
            report = await asyncio.to_thread(refresh_berthing_feeds, self.base_dir, self.upload_dir)
            try:
                sync_result = await asyncio.to_thread(self._publish_to_supabase_if_configured)
                report["supabase_sync"] = sync_result
            except Exception as exc:
                log.warning("Supabase sync after berthing refresh failed: %s", type(exc).__name__)
                report["supabase_sync"] = {"storage_published": False, "archive_rows": 0, "error": str(exc)[:180]}
            _record_run(self.upload_dir, report)
            self.last_report = report
            self.last_error = None
            return report

    def _publish_to_supabase_if_configured(self) -> dict[str, Any]:
        return publish_berthing_snapshot(self.upload_dir)

    async def _loop(self) -> None:
        while True:
            delay = self.interval_seconds
            try:
                if self._is_stale():
                    await self.refresh(force=True)
            except asyncio.CancelledError:
                raise
            except Exception as exc:
                self.last_error = str(exc)
                delay = FAILED_RETRY_SECONDS
                log.warning("Background berthing refresh failed: %s", exc)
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


if __name__ == "__main__":
    import argparse
    from dotenv import load_dotenv

    parser = argparse.ArgumentParser(description="Run berthing feed adapters and optionally sync Supabase.")
    parser.add_argument("--publish", action="store_true", help="Publish refreshed snapshot and daily archive to Supabase")
    parser.add_argument("--no-meta", action="store_true", help="Skip Meta fallback extraction")
    parser.add_argument("--timeout", type=int, default=45, help="Per-adapter timeout in seconds")
    cli_args = parser.parse_args()

    repo_root = Path(__file__).resolve().parent
    load_dotenv(repo_root / ".env", override=False)
    uploads_root = Path(os.getenv("HRP_STORAGE_DIR", str(repo_root / "uploads")))
    run_report = refresh_berthing_feeds(repo_root, uploads_root, include_meta=not cli_args.no_meta, timeout_sec=cli_args.timeout)
    if cli_args.publish:
        run_report["supabase_sync"] = publish_berthing_snapshot(uploads_root)
    _record_run(uploads_root, run_report)
    print(json.dumps(run_report, ensure_ascii=False))
    if cli_args.publish and not run_report["supabase_sync"].get("storage_available"):
        raise SystemExit("Berthing feeds were not published to Supabase; check the configured URL and secret key")
    raise SystemExit(0)
