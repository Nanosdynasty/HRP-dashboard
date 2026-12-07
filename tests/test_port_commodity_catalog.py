"""Unit and integrity tests for M1 port operational category & commodity catalog."""
from __future__ import annotations

import json
import math
import os
import re
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlparse

import pytest

from app import ports as app_ports
from scripts.build_port_commodity_catalog import (
    ALLOWED_EVIDENCE_TIERS,
    ALLOWED_PORT_CATEGORIES,
    CANONICAL_SECTORS,
    CURATED_BULK_HUBS,
    CURATED_SECTOR_HUBS,
    SNAKE_CASE_RE,
    TIER1_COAL_BENCHMARKS,
    build_commodity_palette,
    rgb_distance,
)

REPO_ROOT = Path(__file__).resolve().parents[1]
BUILDER_SCRIPT = REPO_ROOT / "scripts" / "build_port_commodity_catalog.py"
CATALOG_PATH = REPO_ROOT / "data" / "port_dry_bulk_commodities.json"
HEX_RE = re.compile(r"^#[0-9a-f]{6}$")


@pytest.fixture(scope="module")
def catalog() -> dict:
    assert CATALOG_PATH.is_file(), f"Missing committed catalog: {CATALOG_PATH}"
    return json.loads(CATALOG_PATH.read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def by_id(catalog: dict) -> dict[str, dict]:
    return {entry["match_keys"]["id"]: entry for entry in catalog["ports"]}


def test_cli_help_and_offline_output_determinism(tmp_path: Path):
    env = os.environ.copy()
    for var in ("HTTP_PROXY", "HTTPS_PROXY", "http_proxy", "https_proxy"):
        env.pop(var, None)

    help_res = subprocess.run(
        [sys.executable, str(BUILDER_SCRIPT), "--help"],
        cwd=str(REPO_ROOT),
        env=env,
        capture_output=True,
        text=True,
        timeout=30,
    )
    assert help_res.returncode == 0
    assert "--output" in help_res.stdout
    assert "--fetch" in help_res.stdout

    out1 = tmp_path / "catalog_1.json"
    out2 = tmp_path / "catalog_2.json"
    for target in (out1, out2):
        res = subprocess.run(
            [sys.executable, str(BUILDER_SCRIPT), "--output", str(target)],
            cwd=str(REPO_ROOT),
            env=env,
            capture_output=True,
            text=True,
            timeout=60,
        )
        assert res.returncode == 0, res.stderr
        assert target.is_file()

    assert out1.read_text(encoding="utf-8") == out2.read_text(encoding="utf-8")


def test_catalog_schema_and_exact_port_catalog_parity(catalog: dict, by_id: dict[str, dict]):
    meta = catalog["metadata"]
    ports = catalog["ports"]
    assert isinstance(meta.get("generated_at"), str) and meta["generated_at"]
    assert isinstance(meta.get("sources"), list) and len(meta["sources"]) >= 4
    assert isinstance(meta.get("commodity_palette"), dict) and len(meta["commodity_palette"]) >= 13
    assert len(ports) >= 3600
    assert len(ports) == len(app_ports.ports) == 4033

    catalog_ids = set(by_id.keys())
    app_ids = {p["id"] for p in app_ports.ports}
    assert catalog_ids == app_ids

    gem_entries = [p for p in ports if str(p["match_keys"]["id"]).startswith("gem-terminal-")]
    assert len(gem_entries) == 364
    assert sum(1 for p in gem_entries if p["match_keys"].get("gem_asset_id")) >= 360


def test_coordinates_countries_and_no_zero_coercion(catalog: dict):
    for entry in catalog["ports"]:
        mk = entry["match_keys"]
        assert str(mk["name"]).strip()
        cc = mk.get("country")
        assert isinstance(cc, str) and len(cc) == 2 and cc.isalpha()
        lat, lon = mk["lat"], mk["lon"]
        assert isinstance(lat, (int, float)) and not math.isnan(lat) and -90.0 <= lat <= 90.0
        assert isinstance(lon, (int, float)) and not math.isnan(lon) and -180.0 <= lon <= 180.0
        for optional_key in ("index_no", "unlocode", "gem_asset_id", "portwatch_portid"):
            assert optional_key in mk
            assert mk[optional_key] not in (0, 0.0, "")


def test_all_six_active_sectors_and_unclassified_invariants(catalog: dict):
    ports = catalog["ports"]
    sector_counts = {sec: 0 for sec in CANONICAL_SECTORS}
    for entry in ports:
        cat = entry["port_category"]
        cats = entry["port_categories"]
        assert cat in ALLOWED_PORT_CATEGORIES
        assert isinstance(cats, list)
        if cat in sector_counts:
            sector_counts[cat] += 1
        if cat == "unclassified":
            assert entry["primary_commodity"] is None
            assert "dry_bulk" not in cats
        elif cat == "dry_bulk":
            assert "dry_bulk" in cats
            assert isinstance(entry["primary_commodity"], str)
            assert SNAKE_CASE_RE.match(entry["primary_commodity"])
            assert entry["primary_commodity_label"]
            assert entry["primary_commodity_label"] != entry["primary_commodity"]
        else:
            assert cat in cats
            assert entry["primary_commodity"] is None
            assert entry["primary_commodity_label"] is None
        assert entry["primary_commodity"] not in ("", "none", "null", "N/A")

    for sec, count in sector_counts.items():
        assert count >= 1, f"Sector {sec} is empty"
    assert sector_counts["dry_bulk"] > 300


def test_dynamic_commodity_discovery_and_other_dry_bulk_cap(catalog: dict):
    ports = catalog["ports"]
    dry_bulk = [p for p in ports if p["port_category"] == "dry_bulk"]
    discovered = {p["primary_commodity"] for p in ports if p["primary_commodity"] is not None}

    core_7 = {
        "thermal_coal",
        "coking_coal",
        "coal_unsplit",
        "iron_ore",
        "slag",
        "logs_timber",
        "salt",
    }
    assert core_7.issubset(discovered)
    extra = discovered - core_7 - {"other_dry_bulk"}
    assert len(extra) >= 5, f"Too few extra commodities: {sorted(extra)}"
    for slug in discovered:
        assert SNAKE_CASE_RE.match(slug)

    other = [p for p in dry_bulk if p["primary_commodity"] == "other_dry_bulk"]
    assert 1 <= len(other) < len(dry_bulk) * 0.5
    for entry in other:
        assert entry["evidence_tier"] == "unspecified_dry_bulk"
        assert "unavailable" in entry["classification_basis"].lower()


def test_palette_rgb_distances_and_self_extension():
    palette = build_commodity_palette(
        [
            "thermal_coal",
            "coking_coal",
            "coal_unsplit",
            "iron_ore",
            "slag",
            "logs_timber",
            "salt",
            "grain",
            "bauxite_alumina",
            "fertiliser",
            "cement_clinker",
            "steel_scrap",
            "sugar",
            "sulfur",
            "mineral_concentrates",
            "petcoke",
            "gypsum",
            "industrial_minerals",
            "other_dry_bulk",
        ]
    )
    hexes = [v["color"] for v in palette.values()]
    assert len(hexes) == len(set(hexes))
    assert all(HEX_RE.match(h) for h in hexes)

    keys = list(palette.keys())
    for i in range(len(keys)):
        for j in range(i + 1, len(keys)):
            d = rgb_distance(palette[keys[i]]["color"], palette[keys[j]]["color"])
            assert d >= 28.0
    assert rgb_distance(palette["thermal_coal"]["color"], palette["coking_coal"]["color"]) >= 60.0


def test_coal_grade_disjointness_and_india_port_reconciliation(by_id: dict[str, dict]):
    thermal_ids = {k for k, v in by_id.items() if v["primary_commodity"] == "thermal_coal"}
    coking_ids = {k for k, v in by_id.items() if v["primary_commodity"] == "coking_coal"}
    unsplit_ids = {k for k, v in by_id.items() if v["primary_commodity"] == "coal_unsplit"}
    assert thermal_ids and coking_ids and unsplit_ids
    assert thermal_ids.isdisjoint(coking_ids)
    assert thermal_ids.isdisjoint(unsplit_ids)
    assert coking_ids.isdisjoint(unsplit_ids)

    # Krishnapatnam regression fix + Indian port reconciliations
    krish = by_id["gem-terminal-krishnapatnam-port-coal-terminal"]
    assert krish["port_category"] == "dry_bulk"
    assert krish["primary_commodity"] == "thermal_coal"
    krish_sec = {s["id"] for s in krish["secondary_commodities"]}
    assert {"coking_coal", "iron_ore"}.issubset(krish_sec)

    assert by_id["gem-terminal-dhamra-port-coal-terminal"]["primary_commodity"] == "thermal_coal"
    assert by_id["gem-terminal-gangavaram-port-coal-terminal"]["primary_commodity"] == "coking_coal"
    assert by_id["49480"]["primary_commodity"] == "thermal_coal"
    assert by_id["48630"]["primary_commodity"] == "salt"
    assert by_id["49535"]["primary_commodity"] == "thermal_coal"
    assert by_id["48970"]["primary_commodity"] == "coking_coal"
    assert by_id["49555"]["primary_commodity"] == "coking_coal"

    # Global benchmarks & deceptive WPI name guards
    assert by_id["54620"]["primary_commodity"] == "iron_ore"
    assert by_id["53405"]["primary_commodity"] == "coking_coal"
    assert by_id["gem-terminal-richards-bay-coal-terminal"]["primary_commodity"] == "thermal_coal"
    assert by_id["31375"]["port_category"] == "lng"
    assert by_id["19785"]["port_category"] == "unclassified"
    assert by_id["54940"]["port_category"] == "unclassified"
    assert by_id["48615"]["port_category"] == "tanker"
    assert by_id["49130"]["port_category"] == "container"


def test_provenance_source_urls_and_secondary_dedup(catalog: dict):
    bad_hosts = {"example.com", "example.org", "localhost", "127.0.0.1"}
    for entry in catalog["ports"]:
        assert entry["evidence_tier"] in ALLOWED_EVIDENCE_TIERS
        assert str(entry["classification_basis"]).strip()
        assert str(entry["source_as_of"]).strip()
        url = str(entry["source_url"]).strip()
        parsed = urlparse(url)
        assert parsed.scheme in {"http", "https"} and parsed.netloc
        assert (parsed.hostname or "").lower() not in bad_hosts
        assert "placeholder" not in url.lower() and "tbd" not in url.lower()

        pc = entry["primary_commodity"]
        sec_ids = [s["id"] for s in entry["secondary_commodities"]]
        assert len(sec_ids) == len(set(sec_ids))
        if pc is not None:
            assert pc not in sec_ids
            assert "other_dry_bulk" not in sec_ids


def test_zero_dead_curated_keys_and_us_tier1_coal_grades(by_id: dict[str, dict]):
    id_set = set(by_id.keys())
    assert not (set(TIER1_COAL_BENCHMARKS) - id_set)
    assert not (set(CURATED_BULK_HUBS) - id_set)
    assert not (set(CURATED_SECTOR_HUBS) - id_set)

    for gid in (
        "gem-terminal-lamberts-point-terminal",
        "gem-terminal-dominion-terminal",
        "gem-terminal-pier-ix",
        "gem-terminal-pier-x",
    ):
        assert by_id[gid]["primary_commodity"] == "coking_coal"
        assert by_id[gid]["evidence_tier"] == "tier_1_port_authority"

    csx = by_id["gem-terminal-csx-chesapeake-bay-coal-terminal"]
    assert csx["primary_commodity"] == "thermal_coal"
    assert csx["evidence_tier"] == "tier_1_port_authority"


def test_no_oil_lng_terminals_in_dry_bulk_and_no_proximity_false_positives(
    catalog: dict, by_id: dict[str, dict]
):
    oil_lng_re = re.compile(r"\b(OIL TERMINAL|OIL FIELD|OIL PORT|LNG|LPG TERMINAL)\b")
    for entry in catalog["ports"]:
        if entry["port_category"] == "dry_bulk":
            assert not oil_lng_re.search(entry["match_keys"]["name"].upper()), (
                f"Oil/LNG terminal hijacked into dry_bulk: {entry['match_keys']}"
            )

    for tanker_id in ("51830", "44162"):
        assert by_id[tanker_id]["port_category"] == "tanker"
        assert by_id[tanker_id]["primary_commodity"] is None

    # No blind iron_ore or coal proximity sweep onto neighboring marinas/naval/ferry/container ports
    for non_iron_ore_id in (
        "31070", "31080", "61390", "61400", "61360", "62150", "48960", "35740", "54870", "57820"
    ):
        assert by_id[non_iron_ore_id]["primary_commodity"] != "iron_ore"

    for non_coal_sweep_id in (
        "16340", "16360", "16385", "35840", "35870", "33577", "40870", "49350", "16060", "35835", "4800"
    ):
        assert by_id[non_coal_sweep_id]["primary_commodity"] not in {"coal_unsplit", "thermal_coal", "coking_coal"}

    assert by_id["35840"]["port_category"] == "container"
    assert by_id["35840"]["primary_commodity"] is None

    # Actual target ports remain accurately classified
    for iron_id in ("35732", "54875", "22030", "61372", "61357", "62160", "61605", "57745", "60250"):
        assert by_id[iron_id]["primary_commodity"] == "iron_ore"
    for coal_id in ("16370", "40860", "33770", "57820"):
        assert by_id[coal_id]["primary_commodity"] == "coal_unsplit"


def test_pw_ports_dalian_and_co_located_parent_consistency(by_id: dict[str, dict]):
    # Dalian PW_PORTS enriches 60250 DALIAN, not mis-geolocated Ningbo-Zhoushan GEM terminal
    dalian = by_id["60250"]
    assert dalian["primary_commodity"] == "iron_ore"
    dalian_sec = {s["id"] for s in dalian["secondary_commodities"]}
    assert {"coal_unsplit", "grain"}.issubset(dalian_sec)

    ningbo_gem = by_id["gem-terminal-port-of-ningbo-zhoushan-coal-terminal"]
    assert ningbo_gem["primary_commodity"] == "coal_unsplit"
    assert ningbo_gem["secondary_commodities"] == []

    # Pipavav NM035 zero-coal non-fabrication + Bedi NM002 reconciliation
    for pip_id in ("48730", "gem-terminal-pipavav-port-coal-terminal"):
        assert by_id[pip_id]["primary_commodity"] == "other_dry_bulk"
        assert by_id[pip_id]["evidence_tier"] == "unspecified_dry_bulk"
        assert "thermal coal berth profile" not in by_id[pip_id]["classification_basis"].lower()
        assert "unavailable" in by_id[pip_id]["classification_basis"].lower()

    for bedi_id in ("48650", "gem-terminal-bedi-port-coal-terminal"):
        assert by_id[bedi_id]["primary_commodity"] == "thermal_coal"
        bedi_sec = {s["id"] for s in by_id[bedi_id]["secondary_commodities"]}
        assert "bauxite_alumina" in bedi_sec

    # Co-located All Cargo / Dry Bulk curated GEM terminals match WPI parent ports
    for parent_id, gem_id, expected_primary in (
        ("31270", "gem-terminal-ghent-coal-terminal", "iron_ore"),
        ("5210", "gem-terminal-thunder-bay-coal-terminal", "grain"),
        ("9300", "gem-terminal-port-of-corpus-christi-coal-terminal", "grain"),
        ("47980", "gem-terminal-safaga-port-coal-terminal", "fertiliser"),
        ("15370", "gem-terminal-port-of-buenaventura-coal-terminal", "grain"),
        ("48680", "gem-terminal-porbandar-port-coal-terminal", "cement_clinker"),
    ):
        assert by_id[parent_id]["primary_commodity"] == expected_primary
        assert by_id[gem_id]["primary_commodity"] == expected_primary

    # Indonesian domestic/import/steelworks GEM basis wording
    for jetty_id in (
        "gem-terminal-suralaya-coal-terminal",
        "gem-terminal-banten-coal-terminal",
        "gem-terminal-labuhan-angin-coal-terminal",
        "gem-terminal-tanjung-intan-cilacap-port-coal-terminal",
        "gem-terminal-cigading-international-bulk-terminal",
    ):
        assert "export basin" not in by_id[jetty_id]["classification_basis"].lower()

