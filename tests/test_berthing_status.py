from app import berthing_status, berthing_status_export
from section_permissions import can, requirements
from pathlib import Path


def test_berthing_snapshot_has_source_labelled_rows_and_coverage():
    payload = berthing_status()
    assert payload["coverage"]["official_rows"] > 0
    assert payload["coverage"]["matched_rows"] >= payload["coverage"]["official_rows"]
    assert all(row.get("evidence_type") for row in payload["rows"])
    assert any(row.get("berth") and row.get("eta") for row in payload["rows"])


def test_berthing_filters_keep_evidence_explicit():
    payload = berthing_status(evidence="Official")
    assert payload["rows"]
    assert all("official" in row["evidence_type"].lower() for row in payload["rows"])


def test_berthing_export_contains_operational_provenance():
    response = berthing_status_export(status="Working at Berth")
    text = response.body.decode("utf-8")
    assert "evidence_type" in text
    assert "source_url" in text


def test_standalone_berthing_assets_require_section_access():
    root = Path(__file__).resolve().parents[1] / "static" / "berthing-app"
    assert "NanoBerth | Indian Port Berth Intelligence" in (root / "index.html").read_text(encoding="utf-8")
    for relative in ("index.html", "assets/nanoberth-mark.svg", "scripts/app.js", "scripts/port_archive.js", "scripts/ops_list.js", "scripts/supabase_feeds.js", "data/vessels.json", "data/supabase-config.json"):
        assert (root / relative).is_file()
        policy = requirements(f"/static/berthing-app/{relative}", "GET", {})
        assert policy == (["berthing_status"], False)
        assert not can({"permissions": {"berthing_status": "hidden"}}, *policy[0])
        assert can({"permissions": {"berthing_status": "view"}}, *policy[0])


def test_berthing_refresh_endpoint_policy_and_status():
    from app import berthing_refresh_status
    policy = requirements("/api/berthing-status/refresh", "POST", {})
    assert policy == (["berthing_status"], True)
    assert not can({"permissions": {"berthing_status": "view"}}, *policy[0], edit=policy[1])
    assert can({"permissions": {"berthing_status": "edit"}}, *policy[0], edit=policy[1])
    status = berthing_refresh_status()
    assert status["interval_seconds"] >= 300
    assert "generated_at" in status


def test_vercelignore_keeps_berthing_scripts_and_excludes_root_scripts():
    root = Path(__file__).resolve().parents[1]
    ignore_lines = [line.strip() for line in (root / ".vercelignore").read_text(encoding="utf-8").splitlines()]
    assert "/scripts/" in ignore_lines
    assert "scripts/" not in ignore_lines
    assert "berthing_refresh/" not in ignore_lines
    assert "static/berthing-app/data/supabase-config.json" in ignore_lines


def test_hrp_berthing_stylesheet_and_cron_security(monkeypatch):
    import json
    import sys
    from fastapi.testclient import TestClient
    from app import app
    import app as app_mod

    root = Path(__file__).resolve().parents[1]
    scripts_dir = str(root / "berthing_refresh" / "scripts")
    if scripts_dir not in sys.path:
        sys.path.insert(0, scripts_dir)
    import fetch_v_ocean

    found = fetch_v_ocean.extract_supabase_client(
        'const r1="https://demoab12.supabase.co",k9="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiJ9.sig1234567890";'
    )
    assert found == ("https://demoab12.supabase.co", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiJ9.sig1234567890")

    css_policy = requirements("/static/berthing-app/styles/hrp-berthing.css", "GET", {})
    assert css_policy == (["berthing_status"], False)
    assert (root / "static" / "berthing-app" / "styles" / "hrp-berthing.css").is_file()

    vercel_cfg = json.loads((root / "vercel.json").read_text(encoding="utf-8"))
    assert vercel_cfg["functions"]["app.py"]["maxDuration"] >= 60
    assert vercel_cfg["crons"][0]["path"] == "/api/cron/berthing-refresh"

    monkeypatch.setenv("CRON_SECRET", "cron-secret-123")
    with TestClient(app) as client:
        denied = client.get("/api/cron/berthing-refresh")
        assert denied.status_code == 401
        called = []

        async def fake_refresh(force=True):
            called.append(force)
            return {"status": "complete", "succeeded_jobs": 10, "official_feeds_checked": 10}

        monkeypatch.setattr(app_mod.berthing_refresh_manager, "refresh", fake_refresh)
        ok = client.get("/api/cron/berthing-refresh", headers={"Authorization": "Bearer cron-secret-123"})
        assert ok.status_code == 200
        assert called == [True]


def test_protect_from_regression_keeps_cached_vessels(tmp_path):
    import json
    from berthing_refresh_service import _protect_from_regression

    old_payload = {"generated_at": "2026-12-02T08:00:00+05:30", "sources": [{"report_date": "2026-12-02", "status": "loaded"}], "vessels": [{"vessel_name": "MV SAFE"}]}
    (tmp_path / "kamarajar-port.json").write_text(json.dumps({"generated_at": "2026-12-02T09:00:00+05:30", "sources": [{"status": "source_unavailable"}], "vessels": []}), encoding="utf-8")
    jobs = [{"source": "fetch_kamarajar.py", "ok": True}]
    _protect_from_regression(tmp_path, {"kamarajar-port.json": old_payload}, jobs)
    repaired = json.loads((tmp_path / "kamarajar-port.json").read_text(encoding="utf-8"))
    assert repaired["vessels"] == [{"vessel_name": "MV SAFE"}]
    assert any(job.get("carried_forward") for job in jobs)


def test_snapshot_timestamp_comparison_accepts_equivalent_timezones():
    from berthing_refresh_service import _same_instant

    assert _same_instant("2026-12-15T11:11:14+05:30", "2026-12-15T05:41:14+00:00")
    assert not _same_instant("2026-12-15T11:11:14+05:30", "2026-12-15T05:41:15+00:00")


def test_cloud_refresh_seeds_from_active_snapshot(monkeypatch, tmp_path):
    import json
    from cloud_snapshot_runtime import BERTHING_FEED_FILES
    from berthing_refresh_service import _hydrate_cloud_seed, _seed_work_dir
    from supabase_snapshot_store import SnapshotStore

    fresh_feed = {"generated_at": "2026-12-15T11:00:00+05:30", "sources": [{"report_date": "2026-12-15"}], "vessels": [{"vessel_name": "MV CURRENT"}]}
    payload = {"generated_at": "2026-12-15T11:00:00+05:30", "feeds": {name: (fresh_feed if name == "visakhapatnam-port.json" else {}) for name in BERTHING_FEED_FILES}}
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.setenv("SUPABASE_URL", "https://example.supabase.co")
    monkeypatch.setattr("supabase_api_key.privileged_key", lambda: "test-key")
    monkeypatch.setattr(SnapshotStore, "from_env", classmethod(lambda cls: type("FakeStore", (), {"read_json": lambda self, dataset: (payload, {})})()))
    _hydrate_cloud_seed(tmp_path)
    _seed_work_dir(tmp_path / "missing_base", tmp_path, tmp_path / "work")
    seeded = json.loads((tmp_path / "work" / "visakhapatnam-port.json").read_text(encoding="utf-8"))
    assert seeded["vessels"][0]["vessel_name"] == "MV CURRENT"


def test_packaged_berthing_feed_is_used_when_cloud_copy_is_missing(monkeypatch, tmp_path):
    import app as app_mod

    monkeypatch.setattr(app_mod, "BERTHING_DATA_DIR", tmp_path)
    monkeypatch.setattr(app_mod, "cloud_snapshot_mirror", None)
    monkeypatch.setattr(app_mod.berthing_refresh_manager, "last_report", None)
    feed = app_mod._berthing_json("visakhapatnam-port.json")
    assert feed.get("sources")


def test_cloud_berthing_status_reports_the_configured_daily_slot(monkeypatch):
    import app as app_mod
    from datetime import datetime, timedelta, timezone

    monkeypatch.setattr(app_mod, "RUN_BACKGROUND_COLLECTORS", False)
    next_check = datetime.fromisoformat(app_mod._next_berthing_check_at(None, 3600))
    ist_time = next_check.astimezone(timezone(timedelta(hours=5, minutes=30)))
    assert (ist_time.hour, ist_time.minute) == (8, 17)
