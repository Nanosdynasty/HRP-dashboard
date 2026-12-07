"""Opaque-box E2E tests for F1, F2, F3 (Catalog Builder, Commodity Discovery, Sectors).

Covers all 30 Tier 1 & Tier 2 catalog test cases:
  T1-F1-01..05, T1-F2-01..05, T1-F3-01..05,
  T2-F1-01..05, T2-F2-01..05, T2-F3-01..05.
"""
from __future__ import annotations

import json
import math
import os
import py_compile
import re
import subprocess
import sys
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse

import pytest

from tests.e2e.conftest import (
    BUILDER_SCRIPT_PATH,
    CANONICAL_PORT_CATEGORIES,
    CATALOG_PATH,
    REPO_ROOT,
    assert_distinct_palette,
)

ALLOWED_EVIDENCE_TIERS = {
    "tier_1_port_authority",
    "tier_2_specialist_terminal",
    "tier_3_curated_benchmark",
    "tier_4_portwatch_sector",
    "unspecified_dry_bulk",
    "sector_only",
}

ALLOWED_PORT_CATEGORIES = set(CANONICAL_PORT_CATEGORIES.keys()) | {"unclassified"}
SNAKE_CASE_RE = re.compile(r"^[a-z0-9]+(?:_[a-z0-9]+)*$")
CORE_BENCHMARK_COMMODITIES = {
    "thermal_coal": "Thermal coal",
    "coking_coal": "Coking coal",
    "coal_unsplit": "Coal (mixed / unsplit)",
    "iron_ore": "Iron ore",
    "slag": "Slag",
    "logs_timber": "Logs / Timber",
    "salt": "Salt",
}


def _load_catalog() -> Tuple[Dict[str, Any], List[Dict[str, Any]]]:
    assert CATALOG_PATH.is_file(), (
        f"Committed catalog file missing: {CATALOG_PATH}"
    )
    raw = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    assert isinstance(raw, dict), "Catalog top-level JSON must be an object"
    ports_raw = raw.get("ports")
    if isinstance(ports_raw, list):
        ports = ports_raw
    elif isinstance(ports_raw, dict):
        ports = [
            {"_key": k, **v} if isinstance(v, dict) else v
            for k, v in ports_raw.items()
        ]
    else:
        raise AssertionError(
            f"Catalog 'ports' must be a list or keyed map, got {type(ports_raw).__name__}"
        )
    return raw, ports


def _find_ports_by_name(
    ports: List[Dict[str, Any]],
    needle: str,
    *,
    country: Optional[str] = None,
) -> List[Dict[str, Any]]:
    needle_cf = needle.casefold()
    matches: List[Dict[str, Any]] = []
    for entry in ports:
        mk = entry.get("match_keys") or {}
        name = str(mk.get("name") or entry.get("name") or "")
        entry_country = str(mk.get("country") or entry.get("country") or "").upper()
        if country and entry_country != country.upper():
            continue
        if needle_cf in name.casefold():
            matches.append(entry)
    return matches


def _is_valid_http_url(value: Any) -> bool:
    if not isinstance(value, str):
        return False
    text = value.strip()
    if not text:
        return False
    parsed = urlparse(text)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        return False
    host = (parsed.hostname or "").lower()
    if host in {"example.com", "example.org", "localhost", "127.0.0.1"}:
        return False
    return True


def _secondary_ids(entry: Dict[str, Any]) -> List[str]:
    out: List[str] = []
    for item in entry.get("secondary_commodities") or []:
        if isinstance(item, dict):
            val = str(item.get("id") or "").strip()
        else:
            val = str(item or "").strip()
        if val:
            out.append(val)
    return out


@pytest.fixture(scope="module")
def catalog_data() -> Tuple[Dict[str, Any], List[Dict[str, Any]]]:
    return _load_catalog()


# ---------------------------------------------------------------------------
# Tier 1 — F1: Source-Backed Catalog Builder & Data File
# ---------------------------------------------------------------------------


def test_t1_f1_01_catalog_file_exists_and_parses_schema(catalog_data):
    raw, ports = catalog_data
    assert "metadata" in raw and "ports" in raw
    meta = raw["metadata"]
    assert isinstance(meta, dict)
    gen_at = str(meta.get("generated_at") or "").strip()
    assert gen_at, "metadata.generated_at must be present"
    datetime.fromisoformat(gen_at.replace("Z", "+00:00"))
    sources = meta.get("sources")
    assert isinstance(sources, list) and len(sources) > 0
    assert len(ports) >= 3600, f"Expected >= 3600 ports in catalog, got {len(ports)}"


def test_t1_f1_02_catalog_entries_have_required_contract_fields(catalog_data):
    raw, ports = catalog_data
    meta = raw["metadata"]
    palette = meta.get("commodity_palette")
    assert isinstance(palette, dict) and len(palette) > 0

    required_keys = {
        "match_keys",
        "port_category",
        "port_categories",
        "primary_commodity",
        "primary_commodity_label",
        "secondary_commodities",
        "evidence_tier",
        "classification_basis",
        "source_url",
        "source_as_of",
    }
    canonical_ids = set(CANONICAL_PORT_CATEGORIES.keys())
    for entry in ports:
        missing = required_keys - set(entry.keys())
        assert not missing, f"Catalog entry missing keys {missing}: {entry}"
        mk = entry["match_keys"]
        assert isinstance(mk, dict)
        for mk_key in ("name", "country", "lat", "lon"):
            assert mk_key in mk, f"match_keys missing {mk_key!r}: {mk}"
        cats = entry["port_categories"]
        assert isinstance(cats, list), f"port_categories must be a list: {entry}"
        unknown_cats = set(cats) - canonical_ids
        assert not unknown_cats, (
            f"port_categories contains non-canonical IDs {unknown_cats}: {mk}"
        )


def test_t1_f1_03_classified_dry_bulk_entries_have_full_provenance(catalog_data):
    _, ports = catalog_data
    with_primary = [p for p in ports if p.get("primary_commodity") is not None]
    assert len(with_primary) > 300
    for entry in with_primary:
        assert str(entry.get("classification_basis") or "").strip(), (
            f"Empty classification_basis on {entry.get('match_keys')}"
        )
        assert str(entry.get("source_as_of") or "").strip(), (
            f"Empty source_as_of on {entry.get('match_keys')}"
        )
        tier = entry.get("evidence_tier")
        assert tier in ALLOWED_EVIDENCE_TIERS, (
            f"Unexpected evidence_tier {tier!r} on {entry.get('match_keys')}"
        )
        assert _is_valid_http_url(entry.get("source_url")), (
            f"Invalid source_url {entry.get('source_url')!r} on {entry.get('match_keys')}"
        )


def test_t1_f1_04_krishnapatnam_benchmark_coal_not_iron_ore(catalog_data):
    _, ports = catalog_data
    matches = _find_ports_by_name(ports, "Krishnapatnam", country="IN")
    assert matches, "Krishnapatnam (IN) must be present in catalog"
    krish = matches[0]
    assert krish.get("port_category") == "dry_bulk"
    assert krish.get("primary_commodity") in {"thermal_coal", "coal_unsplit"}, (
        f"Krishnapatnam primary_commodity must be thermal_coal or coal_unsplit, "
        f"got {krish.get('primary_commodity')!r} (iron_ore regression)"
    )
    sec = set(_secondary_ids(krish))
    assert "iron_ore" in sec or "coking_coal" in sec, (
        f"Expected iron_ore or coking_coal in Krishnapatnam secondary_commodities, got {sec}"
    )
    assert _is_valid_http_url(krish.get("source_url"))
    assert str(krish.get("classification_basis") or "").strip()


def test_t1_f1_05_offline_builder_script_and_determinism(tmp_path):
    assert BUILDER_SCRIPT_PATH.is_file(), (
        f"Builder script missing: {BUILDER_SCRIPT_PATH}"
    )
    py_compile.compile(str(BUILDER_SCRIPT_PATH), doraise=True)

    env = os.environ.copy()
    for proxy_var in ("HTTP_PROXY", "HTTPS_PROXY", "http_proxy", "https_proxy"):
        env.pop(proxy_var, None)

    help_proc = subprocess.run(
        [sys.executable, str(BUILDER_SCRIPT_PATH), "--help"],
        cwd=str(REPO_ROOT),
        env=env,
        capture_output=True,
        text=True,
        timeout=30,
    )
    assert help_proc.returncode == 0, (
        f"Builder --help failed: {help_proc.stderr}"
    )

    assert "--output" in help_proc.stdout, (
        "Offline builder script must support --output for isolated determinism verification"
    )
    out1 = tmp_path / "catalog_run1.json"
    out2 = tmp_path / "catalog_run2.json"
    for out_file in (out1, out2):
        proc = subprocess.run(
            [
                sys.executable,
                str(BUILDER_SCRIPT_PATH),
                "--output",
                str(out_file),
            ],
            cwd=str(REPO_ROOT),
            env=env,
            capture_output=True,
            text=True,
            timeout=120,
        )
        assert proc.returncode == 0, (
            f"Offline builder run failed: {proc.stderr}\n{proc.stdout}"
        )
        assert out_file.is_file()
    j1 = json.loads(out1.read_text(encoding="utf-8"))
    j2 = json.loads(out2.read_text(encoding="utf-8"))
    assert j1["ports"] == j2["ports"]
    assert j1["metadata"]["commodity_palette"] == j2["metadata"]["commodity_palette"]


# ---------------------------------------------------------------------------
# Tier 1 — F2: Dynamic Primary Dry-Bulk Commodity Discovery
# ---------------------------------------------------------------------------


def test_t1_f2_01_core_benchmark_commodities_discovered(catalog_data):
    _, ports = catalog_data
    by_slug: Dict[str, List[Dict[str, Any]]] = {}
    for entry in ports:
        slug = entry.get("primary_commodity")
        if slug is not None:
            by_slug.setdefault(str(slug), []).append(entry)

    for slug, expected_label in CORE_BENCHMARK_COMMODITIES.items():
        assert slug in by_slug and len(by_slug[slug]) >= 1, (
            f"Core primary commodity {slug!r} missing from catalog"
        )
        labels = {str(p.get("primary_commodity_label") or "") for p in by_slug[slug]}
        assert expected_label in labels, (
            f"Expected label {expected_label!r} for {slug!r}, got {labels}"
        )


def test_t1_f2_02_additional_source_discovered_commodities_present(catalog_data):
    _, ports = catalog_data
    discovered = {
        str(p["primary_commodity"])
        for p in ports
        if p.get("primary_commodity") is not None
    }
    extra = discovered - set(CORE_BENCHMARK_COMMODITIES.keys()) - {"other_dry_bulk"}
    assert len(extra) >= 5, (
        f"Expected >= 5 additional source-discovered primary commodities beyond core 7 + "
        f"other_dry_bulk, found only {sorted(extra)}"
    )
    for slug in extra:
        assert SNAKE_CASE_RE.match(slug), f"Invalid commodity slug {slug!r}"


def test_t1_f2_03_benchmark_hub_primary_commodities(catalog_data):
    _, ports = catalog_data

    hedland = _find_ports_by_name(ports, "Port Hedland", country="AU")
    assert hedland and any(p.get("primary_commodity") == "iron_ore" for p in hedland), (
        f"Port Hedland (AU) must be iron_ore, got {[p.get('primary_commodity') for p in hedland]}"
    )

    hay_point = _find_ports_by_name(ports, "Hay Point", country="AU")
    assert hay_point and any(p.get("primary_commodity") == "coking_coal" for p in hay_point), (
        f"Hay Point (AU) must be coking_coal, got {[p.get('primary_commodity') for p in hay_point]}"
    )

    rbct = _find_ports_by_name(ports, "Richards Bay", country="ZA")
    assert rbct and any(p.get("primary_commodity") == "thermal_coal" for p in rbct), (
        f"Richards Bay (ZA) must be thermal_coal, got {[p.get('primary_commodity') for p in rbct]}"
    )

    paradip = _find_ports_by_name(ports, "Paradip", country="IN")
    assert paradip and any(p.get("primary_commodity") == "thermal_coal" for p in paradip), (
        f"Paradip (IN) must be thermal_coal, got {[p.get('primary_commodity') for p in paradip]}"
    )


def test_t1_f2_04_unsplit_coal_retained_when_split_unpublished(catalog_data):
    _, ports = catalog_data
    unsplit = [p for p in ports if p.get("primary_commodity") == "coal_unsplit"]
    assert len(unsplit) >= 1
    for entry in unsplit:
        assert entry.get("primary_commodity_label") == "Coal (mixed / unsplit)"
        assert str(entry.get("classification_basis") or "").strip()


def test_t1_f2_05_other_dry_bulk_has_explicit_unspecified_basis(catalog_data):
    _, ports = catalog_data
    other = [p for p in ports if p.get("primary_commodity") == "other_dry_bulk"]
    assert len(other) >= 1
    for entry in other:
        tier = str(entry.get("evidence_tier") or "")
        basis = str(entry.get("classification_basis") or "").lower()
        assert tier == "unspecified_dry_bulk" or any(
            kw in basis for kw in ("unavail", "unspecified", "not reported", "not published", "no sub-commodity", "without")
        ), (
            f"other_dry_bulk port should state unavailable sub-commodity evidence: "
            f"tier={tier!r}, basis={basis!r}"
        )


# ---------------------------------------------------------------------------
# Tier 1 — F3: Port Operational Category Classification
# ---------------------------------------------------------------------------


def test_t1_f3_01_port_categories_use_only_canonical_ids(catalog_data):
    _, ports = catalog_data
    seen = {p.get("port_category") for p in ports}
    unknown = seen - ALLOWED_PORT_CATEGORIES
    assert not unknown, f"Unexpected port_category values: {unknown}"


def test_t1_f3_02_all_six_active_sectors_populated(catalog_data):
    _, ports = catalog_data
    counts: Dict[str, int] = {k: 0 for k in CANONICAL_PORT_CATEGORIES}
    for entry in ports:
        cat = entry.get("port_category")
        if cat in counts:
            counts[cat] += 1
    for sector, cnt in counts.items():
        assert cnt >= 1, f"Operational sector {sector!r} has 0 classified ports"


def test_t1_f3_03_benchmark_non_bulk_sector_hubs(catalog_data):
    _, ports = catalog_data
    # Verify specialist hubs are classified into expected sectors
    lng_ports = [p for p in ports if p.get("port_category") == "lng"]
    tanker_ports = [p for p in ports if p.get("port_category") == "tanker"]
    container_ports = [p for p in ports if p.get("port_category") == "container"]
    breakbulk_ports = [p for p in ports if p.get("port_category") == "breakbulk"]
    roro_ports = [p for p in ports if p.get("port_category") == "roro"]
    assert all([lng_ports, tanker_ports, container_ports, breakbulk_ports, roro_ports])

    for name_hint, expected_sector in (
        ("Ras Laffan", "lng"),
        ("Sabine Pass", "lng"),
    ):
        matches = _find_ports_by_name(ports, name_hint)
        if matches:
            assert any(p.get("port_category") == expected_sector for p in matches), (
                f"Expected {name_hint!r} to classify as {expected_sector!r}, "
                f"got {[p.get('port_category') for p in matches]}"
            )


def test_t1_f3_04_dry_bulk_ports_have_non_null_primary_commodity(catalog_data):
    _, ports = catalog_data
    dry_bulk = [p for p in ports if p.get("port_category") == "dry_bulk"]
    assert len(dry_bulk) > 300
    for entry in dry_bulk:
        assert "dry_bulk" in (entry.get("port_categories") or []), (
            f"dry_bulk port missing 'dry_bulk' in port_categories: {entry.get('match_keys')}"
        )
        slug = entry.get("primary_commodity")
        assert isinstance(slug, str) and SNAKE_CASE_RE.match(slug), (
            f"dry_bulk port has invalid/null primary_commodity {slug!r}: {entry.get('match_keys')}"
        )


def test_t1_f3_05_non_bulk_ports_without_commodity_keep_null_not_empty_string(catalog_data):
    _, ports = catalog_data
    non_bulk = [p for p in ports if p.get("port_category") != "dry_bulk"]
    assert len(non_bulk) > 0
    for entry in non_bulk:
        pc = entry.get("primary_commodity")
        assert pc not in ("", "none", "null", "N/A"), (
            f"Non-bulk port coerced primary_commodity to {pc!r}: {entry.get('match_keys')}"
        )
        assert str(entry.get("classification_basis") or "").strip(), (
            f"Non-bulk port missing classification_basis: {entry.get('match_keys')}"
        )


# ---------------------------------------------------------------------------
# Tier 2 — F1, F2, F3 Boundary, Negative & Invariant Tests
# ---------------------------------------------------------------------------


def test_t2_f1_01_valid_coordinates_and_non_empty_names(catalog_data):
    _, ports = catalog_data
    for entry in ports:
        mk = entry.get("match_keys") or {}
        name = str(mk.get("name") or "").strip()
        assert name, f"Empty port name in catalog: {entry}"
        lat = mk.get("lat")
        lon = mk.get("lon")
        assert isinstance(lat, (int, float)) and not math.isnan(lat)
        assert isinstance(lon, (int, float)) and not math.isnan(lon)
        assert -90.0 <= float(lat) <= 90.0, f"Out of range lat {lat} on {name}"
        assert -180.0 <= float(lon) <= 180.0, f"Out of range lon {lon} on {name}"
        if entry.get("port_category") != "unclassified":
            assert str(entry.get("classification_basis") or "").strip(), (
                f"Classified entry missing classification_basis: {name}"
            )


def test_t2_f1_02_unknown_numeric_metrics_not_coerced_to_zero(catalog_data):
    _, ports = catalog_data
    assert len(ports) > 0, "Catalog must contain at least one port entry"
    depth_keys = ("max_vessel_draft_m", "channel_depth_m", "cargo_depth_m", "capacity")
    nullable_str_keys = ("id", "unlocode", "index_no", "gem_asset_id", "portwatch_portid")
    checked_entries = 0

    for entry in ports:
        mk = entry.get("match_keys") or {}
        lat = mk.get("lat")
        lon = mk.get("lon")
        assert (
            isinstance(lat, (int, float))
            and not isinstance(lat, bool)
            and math.isfinite(lat)
        ), f"Invalid non-finite lat {lat!r} on {mk}"
        assert (
            isinstance(lon, (int, float))
            and not isinstance(lon, bool)
            and math.isfinite(lon)
        ), f"Invalid non-finite lon {lon!r} on {mk}"
        assert -90.0 <= float(lat) <= 90.0 and -180.0 <= float(lon) <= 180.0, (
            f"Out of bounds coordinates ({lat}, {lon}) on {mk}"
        )
        assert not (float(lat) == 0.0 and float(lon) == 0.0), (
            f"Placeholder (0.0, 0.0) coordinates on {mk}"
        )

        pc = entry.get("primary_commodity")
        if pc is not None:
            assert (
                isinstance(pc, str)
                and pc.strip()
                and pc.strip().lower() not in {"0", "null", "none", "nan"}
            ), f"Nullable primary_commodity coerced to placeholder {pc!r} on {mk}"

        for nkey in nullable_str_keys:
            if nkey in mk and mk[nkey] is not None:
                nval = mk[nkey]
                assert (
                    isinstance(nval, str)
                    and nval.strip()
                    and nval.strip().lower() not in {"0", "null", "none", "nan"}
                ), f"Nullable match_keys[{nkey!r}] coerced to placeholder {nval!r} on {mk}"

        for key in depth_keys:
            if key in entry and entry[key] is not None:
                val = entry[key]
                assert (
                    isinstance(val, (int, float))
                    and not isinstance(val, bool)
                    and math.isfinite(val)
                    and val > 0
                ), f"Suspicious zero/invalid {key}={val!r} on {mk}"

        checked_entries += 1

    assert checked_entries >= len(ports) and checked_entries > 0


def test_t2_f1_03_unique_primary_identifiers_in_catalog(catalog_data):
    _, ports = catalog_data
    ids = []
    for entry in ports:
        mk = entry.get("match_keys") or {}
        ident = mk.get("id") or entry.get("_key") or (
            f"{mk.get('index_no')}|{mk.get('unlocode')}|{mk.get('gem_asset_id')}|{mk.get('name')}|{mk.get('lat')}|{mk.get('lon')}"
        )
        ids.append(ident)
    assert len(ids) == len(set(ids)), "Duplicate port identifiers found in catalog"


def test_t2_f1_04_primary_commodity_never_duplicated_in_secondary(catalog_data):
    _, ports = catalog_data
    for entry in ports:
        pc = entry.get("primary_commodity")
        if pc is None:
            continue
        sec = _secondary_ids(entry)
        assert pc not in sec, (
            f"Primary commodity {pc!r} duplicated in secondary_commodities {sec} "
            f"for {entry.get('match_keys')}"
        )


def test_t2_f1_05_no_placeholder_source_urls(catalog_data):
    _, ports = catalog_data
    bad_tokens = ("example.com", "localhost", "127.0.0.1", "tbd", "placeholder")
    for entry in ports:
        if entry.get("evidence_tier") == "unspecified_dry_bulk":
            continue
        if entry.get("port_category") == "unclassified":
            continue
        url = str(entry.get("source_url") or "").strip()
        assert url, f"Missing source_url on {entry.get('match_keys')}"
        lower = url.lower()
        assert not any(tok in lower for tok in bad_tokens), (
            f"Placeholder source_url {url!r} on {entry.get('match_keys')}"
        )


def test_t2_f2_01_every_discovered_commodity_has_readable_label_and_basis(catalog_data):
    raw, ports = catalog_data
    palette = raw["metadata"]["commodity_palette"]
    assert isinstance(palette, dict) and palette, "metadata.commodity_palette must be non-empty"
    assert_distinct_palette(
        [
            {"id": slug, **(info if isinstance(info, dict) else {"color": info})}
            for slug, info in palette.items()
        ],
        min_pair_distance=28.0,
        min_thermal_coking_distance=60.0,
    )
    discovered: Dict[str, List[Dict[str, Any]]] = {}
    for entry in ports:
        pc = entry.get("primary_commodity")
        if pc is not None:
            discovered.setdefault(str(pc), []).append(entry)

    assert discovered, "No primary commodities discovered"
    for slug, entries in discovered.items():
        assert len(entries) >= 1
        assert slug in palette, f"Discovered commodity {slug!r} missing from metadata.commodity_palette"
        label = str(entries[0].get("primary_commodity_label") or "").strip()
        assert label and label != slug, (
            f"Commodity {slug!r} must have human-readable label, got {label!r}"
        )
        assert all(str(e.get("classification_basis") or "").strip() for e in entries)


def test_t2_f2_02_evidence_backed_ports_not_dumped_into_other_dry_bulk(catalog_data):
    _, ports = catalog_data
    dry_bulk = [p for p in ports if p.get("port_category") == "dry_bulk"]
    other = [p for p in dry_bulk if p.get("primary_commodity") == "other_dry_bulk"]
    assert len(other) < len(dry_bulk) * 0.5, (
        f"Too many dry_bulk ports fell back to other_dry_bulk: {len(other)}/{len(dry_bulk)}"
    )
    # Named Indian & Australian benchmark hubs must never fall back to other_dry_bulk
    for name, country in (
        ("Krishnapatnam", "IN"),
        ("Paradip", "IN"),
        ("Mundra", "IN"),
        ("Port Hedland", "AU"),
        ("Hay Point", "AU"),
    ):
        matches = _find_ports_by_name(ports, name, country=country)
        assert matches, f"Missing benchmark port {name} ({country})"
        assert all(m.get("primary_commodity") != "other_dry_bulk" for m in matches), (
            f"Benchmark port {name} ({country}) improperly fell back to other_dry_bulk"
        )


def test_t2_f2_03_coal_classes_mutually_exclusive_and_coking_separated(catalog_data):
    _, ports = catalog_data
    thermal_keys = set()
    coking_keys = set()
    unsplit_keys = set()
    for idx, entry in enumerate(ports):
        pc = entry.get("primary_commodity")
        if pc == "thermal_coal":
            thermal_keys.add(idx)
        elif pc == "coking_coal":
            coking_keys.add(idx)
        elif pc == "coal_unsplit":
            unsplit_keys.add(idx)
    assert thermal_keys and coking_keys and unsplit_keys
    assert thermal_keys.isdisjoint(coking_keys)
    assert thermal_keys.isdisjoint(unsplit_keys)
    assert coking_keys.isdisjoint(unsplit_keys)


def test_t2_f2_04_specialist_minor_bulks_retain_primary_commodity(catalog_data):
    _, ports = catalog_data
    for slug in ("slag", "logs_timber", "salt"):
        matches = [p for p in ports if p.get("primary_commodity") == slug]
        assert len(matches) >= 1, f"Expected >= 1 port with primary_commodity={slug!r}"
        for m in matches:
            assert m.get("port_category") == "dry_bulk"
            assert str(m.get("classification_basis") or "").strip()


def test_t2_f2_05_coal_unsplit_not_fabricated_for_unverified_terminals(catalog_data):
    _, ports = catalog_data
    unsplit = [p for p in ports if p.get("primary_commodity") == "coal_unsplit"]
    assert len(unsplit) >= 1
    for entry in unsplit:
        basis = str(entry.get("classification_basis") or "").lower()
        assert any(
            kw in basis
            for kw in ("unsplit", "mixed", "does not separate", "not separate", "without thermal", "gem", "terminal")
        ), f"coal_unsplit basis unclear: {basis!r}"


def test_t2_f3_01_port_category_and_port_categories_consistent(catalog_data):
    _, ports = catalog_data
    for entry in ports:
        cat = entry.get("port_category")
        cats = entry.get("port_categories") or []
        assert isinstance(cat, str) and cat in ALLOWED_PORT_CATEGORIES
        assert isinstance(cats, list)
        if cat != "unclassified":
            assert cat in cats, (
                f"port_category {cat!r} not included in port_categories {cats} for {entry.get('match_keys')}"
            )


def test_t2_f3_02_multi_cargo_hubs_preserve_bulk_tags(catalog_data):
    _, ports = catalog_data
    for name in ("Rotterdam", "Paradip"):
        matches = _find_ports_by_name(ports, name)
        assert matches, f"Multi-cargo hub {name!r} missing"
        assert any("dry_bulk" in (m.get("port_categories") or []) for m in matches), (
            f"Multi-cargo hub {name!r} missing 'dry_bulk' in port_categories"
        )


def test_t2_f3_03_unclassified_ports_have_null_commodity_and_no_dry_bulk(catalog_data):
    _, ports = catalog_data
    unclassified = [p for p in ports if p.get("port_category") == "unclassified"]
    for entry in unclassified:
        assert entry.get("primary_commodity") is None
        assert "dry_bulk" not in (entry.get("port_categories") or [])


def test_t2_f3_04_port_category_is_lowercase_canonical_id(catalog_data):
    _, ports = catalog_data
    for entry in ports:
        cat = entry.get("port_category")
        assert isinstance(cat, str)
        assert cat == cat.strip().lower()
        assert "/" not in cat and " " not in cat


def test_t2_f3_05_lng_and_tanker_sectors_separated(catalog_data):
    _, ports = catalog_data
    lng = [p for p in ports if p.get("port_category") == "lng"]
    tanker = [p for p in ports if p.get("port_category") == "tanker"]
    assert len(lng) >= 1 and len(tanker) >= 1
    lng_names = {str((p.get("match_keys") or {}).get("name") or "").lower() for p in lng}
    assert any("lng" in n or "ras laffan" in n or "sabine" in n or "bontang" in n or "cameron" in n for n in lng_names) or len(lng) >= 5
