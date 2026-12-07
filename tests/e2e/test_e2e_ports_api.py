"""Opaque-box E2E tests for F4, F5, and F10 Backend Catalog & FastAPI API Contracts.

Covers:
  T1-F4-01..05, T1-F5-01..05, T1-F10-03, T1-F10-05,
  T2-F4-01..05, T2-F5-01..05, T2-F10-03..04,
  T3-01..03, T3-12..13.
"""
from __future__ import annotations

import csv
import io
import json
import os
import re
import subprocess
import sys
import time
from typing import Dict

import httpx
import pytest
from cryptography.fernet import Fernet

from tests.e2e.conftest import (
    CANONICAL_PORT_CATEGORIES,
    CATALOG_PATH,
    HEX_COLOR_RE,
    REPO_ROOT,
    _find_free_port,
    assert_distinct_palette,
    assert_zero_browser_errors,
)

NEW_PORT_FIELDS = {
    "port_category",
    "port_category_label",
    "primary_commodity",
    "primary_commodity_label",
    "primary_commodity_color",
    "secondary_commodities",
    "commodity_basis",
    "commodity_source",
    "commodity_source_url",
}


# ---------------------------------------------------------------------------
# Tier 1 — F4: Backend PortCatalog Enrichment & Dynamic Facets
# ---------------------------------------------------------------------------


def test_t1_f4_01_facets_endpoint_exposes_new_and_legacy_keys(api_client):
    resp = api_client.get("/api/ports/facets")
    assert resp.status_code == 200
    payload = resp.json()
    facets = payload["facets"]
    summary = payload["summary"]

    for key in (
        "port_categories",
        "primary_commodities",
        "countries",
        "categories",
        "harbor_sizes",
    ):
        assert key in facets, f"Missing facets[{key!r}]"
    assert summary["dry_bulk"] > 300


def test_t1_f4_02_facets_port_categories_exact_six_sectors_and_labels(api_client):
    resp = api_client.get("/api/ports/facets")
    assert resp.status_code == 200
    port_cats = resp.json()["facets"]["port_categories"]
    by_id = {item["id"]: item for item in port_cats}

    for cid, expected_label in CANONICAL_PORT_CATEGORIES.items():
        assert cid in by_id, f"Missing sector {cid!r} in facets.port_categories"
        assert by_id[cid]["label"] == expected_label
        assert isinstance(by_id[cid]["count"], int) and by_id[cid]["count"] > 0


def test_t1_f4_03_facets_primary_commodities_schema_and_total_parity(api_client):
    facets_payload = api_client.get("/api/ports/facets").json()
    commodities = facets_payload["facets"]["primary_commodities"]
    assert isinstance(commodities, list) and len(commodities) > 0

    for item in commodities:
        assert isinstance(item.get("id"), str) and re.match(
            r"^[a-z0-9]+(?:_[a-z0-9]+)*$", item["id"]
        )
        assert isinstance(item.get("label"), str) and item["label"].strip()
        assert HEX_COLOR_RE.match(str(item.get("color") or ""))
        assert isinstance(item.get("count"), int) and item["count"] > 0

    all_body = api_client.get("/api/ports", params={"limit": 10000}).json()
    all_ports = all_body["data"]
    assert len(all_ports) == all_body["total"], (
        f"Pagination mismatch: len(data)={len(all_ports)} != total={all_body['total']}"
    )
    non_null_primary = sum(1 for p in all_ports if p.get("primary_commodity") is not None)
    assert sum(item["count"] for item in commodities) == non_null_primary


def test_t1_f4_04_api_ports_exposes_nine_new_fields_and_legacy_fields(api_client):
    bulk_rows = api_client.get(
        "/api/ports", params={"port_category": "dry_bulk", "limit": 25}
    ).json()["data"]
    non_bulk_rows = api_client.get(
        "/api/ports", params={"port_category": "container", "limit": 25}
    ).json()["data"]
    assert bulk_rows and non_bulk_rows, (
        "Expected both dry_bulk and container sample ports from /api/ports"
    )

    legacy_core = {"id", "name", "country", "lat", "lon", "categories", "harbor_size"}
    for row in bulk_rows + non_bulk_rows:
        missing_new = NEW_PORT_FIELDS - set(row.keys())
        assert not missing_new, f"Port {row.get('id')} missing new fields: {missing_new}"
        missing_legacy = legacy_core - set(row.keys())
        assert not missing_legacy, f"Port {row.get('id')} missing legacy fields: {missing_legacy}"
        assert isinstance(row["secondary_commodities"], list)
        cat = row["port_category"]
        if cat in CANONICAL_PORT_CATEGORIES:
            assert row["port_category_label"] == CANONICAL_PORT_CATEGORIES[cat]
        if row["primary_commodity"] is not None:
            assert HEX_COLOR_RE.match(str(row.get("primary_commodity_color") or ""))
        else:
            assert row["primary_commodity_color"] is None


def test_t1_f4_05_port_detail_returns_commodity_provenance_and_berth_detail(api_client):
    sample = api_client.get(
        "/api/ports", params={"port_category": "dry_bulk", "limit": 1}
    ).json()["data"]
    assert sample, "No dry_bulk ports returned"
    port_id = sample[0]["id"]

    detail_resp = api_client.get(f"/api/ports/{port_id}")
    assert detail_resp.status_code == 200
    detail = detail_resp.json()
    for field in NEW_PORT_FIELDS:
        assert field in detail, f"/api/ports/{port_id} missing {field!r}"
    assert isinstance(detail["secondary_commodities"], list)
    assert "berth_detail" in detail


# ---------------------------------------------------------------------------
# Tier 1 — F5: Backend Filtering & API Endpoint Contracts
# ---------------------------------------------------------------------------


def test_t1_f5_01_filter_by_port_category_dry_bulk(api_client):
    resp = api_client.get(
        "/api/ports", params={"port_category": "dry_bulk", "limit": 10000}
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] > 300
    assert len(body["data"]) == body["total"]
    for item in body["data"]:
        assert item["port_category"] == "dry_bulk"
        assert "dry_bulk" in item["categories"]


def test_t1_f5_02_filter_by_every_non_bulk_sector(api_client):
    for sector in ("container", "tanker", "lng", "breakbulk", "roro"):
        resp = api_client.get(
            "/api/ports", params={"port_category": sector, "limit": 10000}
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["total"] >= 1, f"Sector {sector!r} returned 0 ports"
        assert len(body["data"]) == body["total"]
        expected_label = CANONICAL_PORT_CATEGORIES[sector]
        for item in body["data"]:
            assert item["port_category"] == sector
            assert item["port_category_label"] == expected_label


def test_t1_f5_03_thermal_coal_and_coking_coal_disjoint_primary_sets(api_client):
    r_therm = api_client.get(
        "/api/ports", params={"commodities": "thermal_coal", "limit": 5000}
    )
    r_coke = api_client.get(
        "/api/ports", params={"commodities": "coking_coal", "limit": 5000}
    )
    assert r_therm.status_code == 200 and r_coke.status_code == 200
    b_therm = r_therm.json()
    b_coke = r_coke.json()
    assert b_therm["total"] >= 1 and b_coke["total"] >= 1

    assert all(p["primary_commodity"] == "thermal_coal" for p in b_therm["data"])
    assert all(p["primary_commodity"] == "coking_coal" for p in b_coke["data"])

    ids_therm = {p["id"] for p in b_therm["data"]}
    ids_coke = {p["id"] for p in b_coke["data"]}
    assert ids_therm.isdisjoint(ids_coke), (
        f"thermal_coal and coking_coal primary sets overlap: {ids_therm & ids_coke}"
    )


def test_t1_f5_04_multi_select_commodities_returns_exact_union(api_client):
    t_body = api_client.get(
        "/api/ports", params={"commodities": "thermal_coal", "limit": 5000}
    ).json()
    c_body = api_client.get(
        "/api/ports", params={"commodities": "coking_coal", "limit": 5000}
    ).json()
    u_body = api_client.get(
        "/api/ports",
        params={"commodities": "thermal_coal,coking_coal", "limit": 5000},
    ).json()

    assert u_body["total"] == t_body["total"] + c_body["total"]
    seen = {p["primary_commodity"] for p in u_body["data"]}
    assert seen == {"thermal_coal", "coking_coal"}


def test_t1_f5_05_map_world_ports_supports_port_category_and_commodities(api_client):
    resp_iron = api_client.get(
        "/api/map/world_ports",
        params={"port_category": "dry_bulk", "commodities": "iron_ore", "limit": 10000},
    )
    assert resp_iron.status_code == 200
    rows_iron = resp_iron.json()
    assert isinstance(rows_iron, list) and len(rows_iron) >= 1
    for item in rows_iron:
        assert not (NEW_PORT_FIELDS - set(item.keys())), (
            f"/api/map/world_ports item missing fields: {NEW_PORT_FIELDS - set(item.keys())}"
        )
        assert item["port_category"] == "dry_bulk"
        assert item["primary_commodity"] == "iron_ore"

    t_cnt = api_client.get(
        "/api/ports", params={"commodities": "thermal_coal", "limit": 1}
    ).json()["total"]
    c_cnt = api_client.get(
        "/api/ports", params={"commodities": "coking_coal", "limit": 1}
    ).json()["total"]
    resp_coal = api_client.get(
        "/api/map/world_ports",
        params={"commodities": "thermal_coal,coking_coal", "limit": 10000},
    )
    assert resp_coal.status_code == 200
    rows_coal = resp_coal.json()
    assert len(rows_coal) == t_cnt + c_cnt
    assert {r["primary_commodity"] for r in rows_coal} == {"thermal_coal", "coking_coal"}

    resp_lng = api_client.get(
        "/api/map/world_ports",
        params={"port_category": "lng", "limit": 10000},
    )
    assert resp_lng.status_code == 200
    rows_lng = resp_lng.json()
    assert len(rows_lng) >= 1
    for item in rows_lng:
        assert not (NEW_PORT_FIELDS - set(item.keys()))
        assert item["port_category"] == "lng"


# ---------------------------------------------------------------------------
# Tier 2 — F4 & F5: Exhaustive Color Palette, Facet Parity & Edge Params
# ---------------------------------------------------------------------------


def test_t2_f4_01_palette_colors_unique_and_perceptually_distinct(api_client):
    commodities = api_client.get("/api/ports/facets").json()["facets"][
        "primary_commodities"
    ]
    assert_distinct_palette(
        commodities,
        min_pair_distance=28.0,
        min_thermal_coking_distance=60.0,
    )


def test_t2_f4_02_port_primary_commodity_color_matches_facet_palette(api_client):
    facets = api_client.get("/api/ports/facets").json()["facets"]
    color_map = {
        c["id"]: c["color"].lower() for c in facets["primary_commodities"]
    }
    body = api_client.get("/api/ports", params={"limit": 10000}).json()
    rows = body["data"]
    assert len(rows) == body["total"]
    for row in rows:
        pc = row.get("primary_commodity")
        if pc is not None:
            assert pc in color_map, f"Port {row['id']} has unindexed commodity {pc!r}"
            assert str(row.get("primary_commodity_color") or "").lower() == color_map[pc]


def test_t2_f4_03_port_categories_facet_counts_exact_parity(api_client):
    payload = api_client.get("/api/ports/facets").json()
    port_cats = payload["facets"]["port_categories"]
    summary = payload["summary"]
    assert sum(c["count"] for c in port_cats) <= summary["total"]

    body = api_client.get("/api/ports", params={"limit": 10000}).json()
    all_rows = body["data"]
    assert len(all_rows) == body["total"]
    for cat in port_cats:
        actual = sum(1 for r in all_rows if r.get("port_category") == cat["id"])
        assert actual == cat["count"], (
            f"Facet count mismatch for sector {cat['id']!r}: facet={cat['count']} actual={actual}"
        )


def test_t2_f4_04_every_discovered_commodity_facet_matches_api_total(api_client):
    commodities = api_client.get("/api/ports/facets").json()["facets"][
        "primary_commodities"
    ]
    ids = [c["id"] for c in commodities]
    assert len(ids) == len(set(ids)), "Duplicate ids in facets.primary_commodities"
    assert all(bool(cid) for cid in ids)

    for item in commodities:
        resp = api_client.get(
            "/api/ports", params={"commodities": item["id"], "limit": 5000}
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["total"] == item["count"] >= 1, (
            f"Count mismatch for {item['id']!r}: api={body['total']} facet={item['count']}"
        )


def test_t2_f4_05_enriched_ports_preserve_nulls_and_depth_coverage(api_client):
    summary = api_client.get("/api/ports/facets").json()["summary"]
    assert summary["with_channel_depth"] > 3000
    assert summary["with_cargo_depth"] > 3000

    body = api_client.get("/api/ports", params={"limit": 10000}).json()
    rows = body["data"]
    assert len(rows) == body["total"]
    missing_draft = [r for r in rows if r.get("max_vessel_draft_m") is None]
    assert missing_draft, "Expected some ports with unknown (None) max_vessel_draft_m"


def test_t2_f5_01_unknown_port_category_returns_empty_200(api_client):
    resp = api_client.get(
        "/api/ports", params={"port_category": "nonexistent_sector"}
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] == 0 and body["data"] == []


def test_t2_f5_02_unknown_and_mixed_commodities_handled_gracefully(api_client):
    r_bad = api_client.get(
        "/api/ports", params={"commodities": "not_a_commodity"}
    )
    assert r_bad.status_code == 200
    assert r_bad.json()["total"] == 0 and r_bad.json()["data"] == []

    r_therm = api_client.get(
        "/api/ports", params={"commodities": "thermal_coal", "limit": 5000}
    ).json()
    r_mixed = api_client.get(
        "/api/ports",
        params={"commodities": "thermal_coal,not_a_commodity", "limit": 5000},
    )
    assert r_mixed.status_code == 200
    b_mixed = r_mixed.json()
    assert b_mixed["total"] == r_therm["total"]
    assert all(p["primary_commodity"] == "thermal_coal" for p in b_mixed["data"])


def test_t2_f5_03_empty_and_all_port_category_params_return_full_catalog(api_client):
    total = api_client.get("/api/ports/facets").json()["summary"]["total"]

    for params in (
        {"port_category": "", "commodities": "", "limit": 10},
        {"port_category": "all", "limit": 10},
    ):
        resp = api_client.get("/api/ports", params=params)
        assert resp.status_code == 200
        assert resp.json()["total"] == total

    r_trailing = api_client.get(
        "/api/ports", params={"commodities": "thermal_coal,,", "limit": 5000}
    )
    assert r_trailing.status_code == 200
    assert r_trailing.json()["total"] >= 1
    assert all(
        p["primary_commodity"] == "thermal_coal" for p in r_trailing.json()["data"]
    )


def test_t2_f5_04_contradictory_sector_and_commodity_intersection_empty(api_client):
    resp = api_client.get(
        "/api/ports",
        params={"port_category": "container", "commodities": "thermal_coal"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] == 0 and body["data"] == []


def test_t2_f5_05_legacy_params_pagination_and_404(api_client):
    r_legacy = api_client.get(
        "/api/ports",
        params={"categories": "dry_bulk", "harbor_sizes": "Large", "limit": 10, "offset": 5},
    )
    assert r_legacy.status_code == 200
    b_legacy = r_legacy.json()
    assert b_legacy["total"] > 0
    assert len(b_legacy["data"]) == min(10, max(0, b_legacy["total"] - 5))
    assert b_legacy["offset"] == 5 and b_legacy["limit"] == 10
    assert all("dry_bulk" in p["categories"] for p in b_legacy["data"])

    r_404 = api_client.get("/api/ports/invalid-id-999-nonexistent")
    assert r_404.status_code == 404


# ---------------------------------------------------------------------------
# Tier 3 — Pairwise Cross-Feature Integration (F1+F4, F2+F5, F3+F5, F5+F10)
# ---------------------------------------------------------------------------


def test_t3_01_catalog_file_and_api_ports_parity(api_client):
    raw = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    ports_raw = raw["ports"]
    entries = (
        ports_raw
        if isinstance(ports_raw, list)
        else list(ports_raw.values())
    )
    catalog_bulk = [e for e in entries if e.get("port_category") == "dry_bulk"]

    api_bulk = api_client.get(
        "/api/ports", params={"port_category": "dry_bulk", "limit": 10000}
    ).json()
    assert api_bulk["total"] >= len(catalog_bulk) > 300


def test_t3_02_every_primary_commodity_facet_filters_exact_records(api_client):
    commodities = api_client.get("/api/ports/facets").json()["facets"][
        "primary_commodities"
    ]
    for item in commodities:
        resp = api_client.get(
            "/api/ports", params={"commodities": item["id"], "limit": 5000}
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["total"] == item["count"] >= 1
        assert all(p["primary_commodity"] == item["id"] for p in body["data"])


def test_t3_03_all_six_sectors_mutually_disjoint(api_client):
    seen_by_sector: Dict[str, set[str]] = {}
    for sector in CANONICAL_PORT_CATEGORIES:
        body = api_client.get(
            "/api/ports", params={"port_category": sector, "limit": 10000}
        ).json()
        ids = {p["id"] for p in body["data"]}
        assert ids, f"Sector {sector!r} returned empty set"
        assert all(p["port_category"] == sector for p in body["data"])
        seen_by_sector[sector] = ids

    sectors = list(seen_by_sector.keys())
    for i in range(len(sectors)):
        for j in range(i + 1, len(sectors)):
            s1, s2 = sectors[i], sectors[j]
            overlap = seen_by_sector[s1] & seen_by_sector[s2]
            assert not overlap, f"Overlap between {s1!r} and {s2!r}: {overlap}"


def test_t3_12_route_port_catalog_unfiltered_vs_filtered_iron_ore(
    api_client, cdp_session, base_url
):
    unfiltered = api_client.get(
        "/api/map/world_ports", params={"limit": 10000}
    ).json()
    filtered = api_client.get(
        "/api/map/world_ports", params={"commodities": "iron_ore", "limit": 10000}
    ).json()
    assert len(unfiltered) >= 3600
    assert 0 < len(filtered) < len(unfiltered)
    assert all(p["primary_commodity"] == "iron_ore" for p in filtered)

    lng_ports = api_client.get(
        "/api/ports", params={"port_category": "lng", "limit": 5}
    ).json()["data"]
    assert lng_ports, "Expected at least 1 LNG port for route selector verification"
    non_iron_port = lng_ports[0]
    non_iron_label = (
        f"{non_iron_port['name']}"
        + (f" · {non_iron_port['country']}" if non_iron_port.get("country") else "")
    )

    cdp_session.navigate(f"{base_url}/")
    cdp_session.wait_for_ports_ready()
    cdp_session.open_ports_sidebar()

    # Apply iron_ore filter in Ports sidebar
    iron_cb = cdp_session.eval_js(
        """(() => {
            const cb = document.querySelector('#port-commodities input[value="iron_ore"]');
            if (!cb) return false;
            cb.checked = true;
            cb.dispatchEvent(new Event('change', {bubbles: true}));
            return true;
        })()"""
    )
    assert iron_cb, "Missing #port-commodities checkbox for 'iron_ore'"
    cdp_session.wait_for(
        "state.filteredPorts.length > 0 && state.filteredPorts.every(p => p.primary_commodity === 'iron_ore')",
        timeout=15.0,
        description="iron_ore filter active on map",
    )

    # Open Voyage distance section and verify route planner still resolves the non-iron-ore port
    cdp_session.click_element(".voyage-section > summary")
    cdp_session.wait_for(
        "document.querySelector('.voyage-section')?.open === true",
        timeout=10.0,
        description="voyage section open",
    )
    option_count = cdp_session.eval_js(
        "document.querySelectorAll('#route-port-options option').length"
    )
    assert option_count >= 3600, (
        f"Expected unfiltered route-port-options datalist (>= 3600), got {option_count}"
    )

    selected = cdp_session.eval_js(
        f"""(() => {{
            const inp = document.getElementById('route-from-input');
            inp.value = {json.dumps(non_iron_label)};
            inp.dispatchEvent(new Event('change', {{bubbles: true}}));
            return {{
                fromName: document.getElementById('route-from-name').textContent,
                routePortId: state.routePorts[0] ? state.routePorts[0].id : null
            }};
        }})()"""
    )
    assert selected["routePortId"] == non_iron_port["id"], (
        f"Route planner failed to retain unfiltered port {non_iron_port['id']!r}: {selected}"
    )
    assert selected["fromName"] == non_iron_port["name"]
    assert_zero_browser_errors(cdp_session)


def test_t3_13_world_ports_kpis_and_india_coal_compatibility(api_client):
    kpis = api_client.get("/api/kpis/world_ports").json()
    assert kpis["dry_bulk"] > 300
    assert kpis["total_units"] >= 3600

    in_bulk = api_client.get(
        "/api/ports",
        params={"categories": "dry_bulk", "countries": "IN", "limit": 500},
    )
    assert in_bulk.status_code == 200
    assert in_bulk.json()["total"] > 0


# ---------------------------------------------------------------------------
# F10 — Regression, Auth Gating, OutlookEngine & Startup Performance
# ---------------------------------------------------------------------------


def test_t2_f10_03_auth_enabled_gates_new_port_query_endpoints(tmp_path):
    """Verify real uvicorn app:app enforces 401/303 on port endpoints when auth enabled."""
    port = _find_free_port()
    url = f"http://127.0.0.1:{port}"
    storage_dir = tmp_path / "auth_storage"
    storage_dir.mkdir(parents=True, exist_ok=True)

    env = os.environ.copy()
    env["APP_AUTH_ENABLED"] = "true"
    env["HRP_SSO_ENABLED"] = "false"
    env["APP_ENV"] = "development"
    env["HRP_STORAGE_DIR"] = str(storage_dir)
    env["AUTH_BASE_URL"] = url
    env["MICROSOFT_CLIENT_ID"] = "e2e-dummy-client-id"
    env["MICROSOFT_CLIENT_SECRET"] = "e2e-dummy-client-secret"
    env["AUTH_COMPANY_TENANT_ID"] = "12345678-1234-1234-1234-123456789012"
    env["AUTH_ADMIN_ISSUER"] = (
        "https://login.microsoftonline.com/9188040d-6c67-4c5b-b112-36a304b66dad/v2.0"
    )
    env["AUTH_ADMIN_SUBJECT"] = "e2e-dummy-owner"
    env["AUTH_MFA_ENCRYPTION_KEY"] = Fernet.generate_key().decode()
    env["NO_PROXY"] = "127.0.0.1,localhost,::1"
    env["no_proxy"] = "127.0.0.1,localhost,::1"

    proc = subprocess.Popen(
        [
            sys.executable,
            "-m",
            "uvicorn",
            "app:app",
            "--host",
            "127.0.0.1",
            "--port",
            str(port),
        ],
        cwd=str(REPO_ROOT),
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        with httpx.Client(
            base_url=url, trust_env=False, timeout=5.0, follow_redirects=False
        ) as client:
            deadline = time.monotonic() + 30.0
            healthy = False
            while time.monotonic() < deadline:
                if proc.poll() is not None:
                    raise AssertionError(
                        f"Auth-enabled server exited prematurely with code {proc.returncode}"
                    )
                try:
                    if client.get("/api/health").status_code == 200:
                        healthy = True
                        break
                except Exception:
                    pass
                time.sleep(0.25)
            assert healthy, "Auth-enabled uvicorn app:app failed to respond on /api/health"

            assert client.get("/api/health").status_code == 200
            for path in (
                "/api/ports/facets",
                "/api/ports?port_category=dry_bulk",
                "/api/ports?commodities=thermal_coal",
                "/api/map/world_ports?port_category=dry_bulk&commodities=iron_ore",
                "/api/ports/PARADIP",
            ):
                resp = client.get(path)
                assert resp.status_code in {401, 303}, (
                    f"Expected 401/303 for unauthenticated {path}, got {resp.status_code}: {resp.text}"
                )
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=8)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait(timeout=5)


def test_t2_f10_04_outlook_engine_and_endpoints_compatible(api_client):
    r_json = api_client.get("/api/port-disruption-outlook")
    assert r_json.status_code == 200
    payload = r_json.json()
    rows = payload.get("rows") or []
    assert len(rows) > 0, "/api/port-disruption-outlook returned 0 rows"

    distinct_ports = {str(r.get("port_id") or "") for r in rows if r.get("port_id")}
    assert len(distinct_ports) >= 750, (
        f"Expected >= 750 distinct outlook ports, got {len(distinct_ports)}"
    )
    names = {str(r.get("port_name") or "").upper() for r in rows}
    for hub in ("PARADIP", "PORT HEDLAND", "RICHARDS BAY", "ROTTERDAM", "BALTIMORE"):
        assert any(hub in n for n in names), (
            f"/api/port-disruption-outlook missing benchmark hub {hub!r}"
        )

    r_csv = api_client.get("/api/port-disruption-outlook/export.csv")
    assert r_csv.status_code == 200
    assert "text/csv" in r_csv.headers.get("content-type", "").lower()
    reader = list(csv.reader(io.StringIO(r_csv.text)))
    assert len(reader) > 750, f"Expected > 750 CSV rows, got {len(reader)}"


def test_t1_f10_05_port_catalog_and_outlook_startup_latency(tmp_path):
    """Measure cold uvicorn app:app startup until /api/health & /api/ports/facets are 200."""
    port = _find_free_port()
    url = f"http://127.0.0.1:{port}"
    storage_dir = tmp_path / "cold_storage"
    storage_dir.mkdir(parents=True, exist_ok=True)

    env = os.environ.copy()
    env["APP_AUTH_ENABLED"] = "false"
    env["HRP_SSO_ENABLED"] = "false"
    env["HRP_STORAGE_DIR"] = str(storage_dir)
    env["NO_PROXY"] = "127.0.0.1,localhost,::1"
    env["no_proxy"] = "127.0.0.1,localhost,::1"

    t0 = time.perf_counter()
    proc = subprocess.Popen(
        [
            sys.executable,
            "-m",
            "uvicorn",
            "app:app",
            "--host",
            "127.0.0.1",
            "--port",
            str(port),
        ],
        cwd=str(REPO_ROOT),
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        with httpx.Client(
            base_url=url, trust_env=False, timeout=5.0, follow_redirects=False
        ) as client:
            deadline = time.monotonic() + 25.0
            facets_payload = None
            while time.monotonic() < deadline:
                if proc.poll() is not None:
                    raise AssertionError(
                        f"Cold uvicorn exited prematurely with code {proc.returncode}"
                    )
                try:
                    h = client.get("/api/health")
                    if h.status_code == 200:
                        f = client.get("/api/ports/facets")
                        if f.status_code == 200:
                            facets_payload = f.json()
                            break
                except Exception:
                    pass
                time.sleep(0.15)
            elapsed = time.perf_counter() - t0
            assert facets_payload is not None, (
                "Cold uvicorn app:app did not serve /api/health + /api/ports/facets within 25s"
            )
            assert facets_payload["summary"]["dry_bulk"] > 300
            assert elapsed < 15.0, f"Cold uvicorn startup took too long: {elapsed:.2f}s"
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=8)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait(timeout=5)


def test_t1_f10_03_existing_python_regression_suites_pass():
    legacy_suites = [
        "tests/test_port_catalog.py",
        "tests/test_api.py",
        "tests/test_berth_details.py",
        "tests/test_port_outlook.py",
        "tests/test_port_outlook_api.py",
        "tests/test_company_auth.py",
    ]
    proc = subprocess.run(
        [sys.executable, "-m", "pytest", *legacy_suites, "-q"],
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        timeout=300,
    )
    assert proc.returncode == 0, (
        f"Existing Python regression suites failed:\n{proc.stdout}\n{proc.stderr}"
    )
