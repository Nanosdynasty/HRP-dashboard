"""Opaque-box browser & UI E2E tests for F6, F7, F8, F9, F10-UI, and Tier 3 UI (54 tests).

Covers:
  F6: T1-F6-01..05, T2-F6-01..05 (10)
  F7: T1-F7-01..05, T2-F7-01..05 (10)
  F8: T1-F8-01..05, T2-F8-01..05 (10)
  F9: T1-F9-01..05, T2-F9-01..05 (10)
  F10 (Browser/JS): T1-F10-01, T1-F10-02, T1-F10-04, T2-F10-01, T2-F10-02, T2-F10-05 (6)
  Tier 3 Pairwise UI: T3-04..T3-11 (8)
"""
from __future__ import annotations

import json
import math
import re
import subprocess
from typing import Any, Dict, List, Optional

import pytest

from tests.e2e.conftest import (
    CANONICAL_PORT_CATEGORIES,
    HEX_COLOR_RE,
    REPO_ROOT,
    assert_zero_browser_errors,
    hex_to_rgb,
    rgb_distance,
)


# ---------------------------------------------------------------------------
# Shared Browser Helpers (Opaque-Box via CDP + HTTP API)
# ---------------------------------------------------------------------------


def _open_app(cdp_session, base_url: str, *, open_sidebar: bool = True) -> None:
    cdp_session.navigate(f"{base_url}/")
    cdp_session.wait_for_ports_ready()
    if open_sidebar:
        cdp_session.open_ports_sidebar()


def _select_port_category(cdp_session, category_value: str) -> None:
    prev_val = cdp_session.eval_js("document.getElementById('port-category')?.value || ''")
    ok = cdp_session.eval_js(
        f"""(() => {{
            const sel = document.getElementById('port-category');
            if (!sel) return false;
            sel.value = {json.dumps(category_value)};
            sel.dispatchEvent(new Event('change', {{bubbles: true}}));
            return true;
        }})()"""
    )
    assert ok, "Element #port-category not found in DOM"
    if category_value:
        cdp_session.wait_for(
            f"""(() => {{
                const sel = document.getElementById('port-category');
                const ind = document.getElementById('loading-indicator');
                const checked = Array.from(document.querySelectorAll('#port-commodities input:checked')).map(e => e.value);
                const matches = (state.filteredPorts || []).every(p => p.port_category === {json.dumps(category_value)});
                return sel && sel.value === {json.dumps(category_value)}
                    && (!ind || ind.hidden === true)
                    && matches
                    && (checked.length > 0 || (state.filteredPorts || []).length > 0);
            }})()""",
            timeout=15.0,
            description=f"state.filteredPorts filtered to {category_value!r}",
        )
    elif prev_val:
        cdp_session.wait_for(
            f"""(() => {{
                const ind = document.getElementById('loading-indicator');
                return document.getElementById('port-category')?.value === ''
                    && (!ind || ind.hidden === true)
                    && (state.filteredPorts || []).some(p => p.port_category !== {json.dumps(prev_val)});
            }})()""",
            timeout=15.0,
            description="state.filteredPorts restored after clearing #port-category",
        )
    cdp_session.wait_for_animation_frame()


def _select_port_country(cdp_session, country_code: str) -> None:
    prev_val = cdp_session.eval_js("document.getElementById('port-country')?.value || ''")
    ok = cdp_session.eval_js(
        f"""(() => {{
            const sel = document.getElementById('port-country');
            if (!sel) return false;
            sel.value = {json.dumps(country_code)};
            sel.dispatchEvent(new Event('change', {{bubbles: true}}));
            return true;
        }})()"""
    )
    assert ok, "Element #port-country not found in DOM"
    if country_code:
        cdp_session.wait_for(
            f"""(() => {{
                const ind = document.getElementById('loading-indicator');
                return document.getElementById('port-country')?.value === {json.dumps(country_code)}
                    && (!ind || ind.hidden === true)
                    && (state.filteredPorts || []).length > 0
                    && (state.filteredPorts || []).every(p => String(p.country || '').toUpperCase() === {json.dumps(country_code.upper())});
            }})()""",
            timeout=15.0,
            description=f"state.filteredPorts filtered to country {country_code!r}",
        )
    elif prev_val:
        cdp_session.wait_for(
            f"""(() => {{
                const ind = document.getElementById('loading-indicator');
                return document.getElementById('port-country')?.value === ''
                    && (!ind || ind.hidden === true)
                    && (state.filteredPorts || []).some(p => String(p.country || '').toUpperCase() !== {json.dumps(prev_val.upper())});
            }})()""",
            timeout=15.0,
            description="country filter cleared and ports restored",
        )
    cdp_session.wait_for_animation_frame()


def _set_commodity_checked(cdp_session, slug: str, checked: bool = True) -> None:
    prev_checked = cdp_session.eval_js(
        "Array.from(document.querySelectorAll('#port-commodities input[type=\"checkbox\"]:checked')).map(el => el.value)"
    )
    ok = cdp_session.eval_js(
        f"""(() => {{
            const cb = document.querySelector('#port-commodities input[type="checkbox"][value=' + JSON.stringify({json.dumps(slug)}) + ']');
            if (!cb) return false;
            cb.checked = {json.dumps(checked)};
            cb.dispatchEvent(new Event('change', {{bubbles: true}}));
            return true;
        }})()"""
    )
    assert ok, f"Checkbox for commodity {slug!r} not found in #port-commodities"
    cdp_session.wait_for(
        f"""(() => {{
            const checkedSlugs = Array.from(document.querySelectorAll('#port-commodities input[type="checkbox"]:checked')).map(el => el.value);
            const ind = document.getElementById('loading-indicator');
            if (ind && ind.hidden === false) return false;
            if (checkedSlugs.length === 0) {{
                const prev = {json.dumps(prev_checked)};
                return prev.length === 0 || (state.filteredPorts || []).some(p => !prev.includes(p.primary_commodity));
            }}
            const cat = document.getElementById('port-category')?.value || '';
            const matches = (state.filteredPorts || []).every(p => checkedSlugs.includes(p.primary_commodity));
            if (!matches) return false;
            if (cat && cat !== 'dry_bulk') return true;
            return checkedSlugs.every(s => (state.filteredPorts || []).some(p => p.primary_commodity === s) || (state.filteredPorts || []).length === 0);
        }})()""",
        timeout=15.0,
        description=f"commodity filter updated after toggling {slug!r}={checked}",
    )
    cdp_session.wait_for_animation_frame()


def _click_clear_commodities(cdp_session) -> None:
    prev_checked = cdp_session.eval_js(
        "Array.from(document.querySelectorAll('#port-commodities input[type=\"checkbox\"]:checked')).map(el => el.value)"
    )
    cdp_session.click_element("#clear-port-commodities")
    cdp_session.wait_for(
        f"""(() => {{
            const checked = document.querySelectorAll('#port-commodities input[type="checkbox"]:checked').length;
            const ind = document.getElementById('loading-indicator');
            if (checked !== 0 || (ind && ind.hidden === false)) return false;
            const prev = {json.dumps(prev_checked)};
            return prev.length === 0 || (state.filteredPorts || []).some(p => !prev.includes(p.primary_commodity));
        }})()""",
        timeout=15.0,
        description="commodities cleared",
    )
    cdp_session.wait_for_animation_frame()


def _find_api_port(
    api_client,
    *,
    name_hint: Optional[str] = None,
    country: Optional[str] = None,
    port_category: Optional[str] = None,
    commodity: Optional[str] = None,
) -> Dict[str, Any]:
    params: Dict[str, Any] = {"limit": 10000}
    if country:
        params["countries"] = country
    if port_category:
        params["port_category"] = port_category
    if commodity:
        params["commodities"] = commodity
    rows = api_client.get("/api/ports", params=params).json()["data"]
    if name_hint:
        needle = name_hint.casefold()
        for row in rows:
            if needle in str(row.get("name") or "").casefold():
                return row
    assert rows, (
        f"No port found via /api/ports for name_hint={name_hint!r}, "
        f"country={country!r}, port_category={port_category!r}, commodity={commodity!r}"
    )
    return rows[0]


def _haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6_371_000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2.0 * r * math.asin(math.sqrt(a))


def _find_isolated_api_port(
    api_client,
    *,
    port_category: Optional[str] = None,
    commodity: Optional[str] = None,
    min_separation_m: float = 250.0,
    predicate=None,
) -> Dict[str, Any]:
    params: Dict[str, Any] = {"limit": 10000}
    if port_category:
        params["port_category"] = port_category
    if commodity:
        params["commodities"] = commodity
    rows = api_client.get("/api/ports", params=params).json()["data"]
    assert rows, (
        f"No ports found via /api/ports for port_category={port_category!r}, commodity={commodity!r}"
    )
    for row in rows:
        if predicate and not predicate(row):
            continue
        lat1, lon1 = float(row["lat"]), float(row["lon"])
        has_neighbor = any(
            other["id"] != row["id"]
            and abs(float(other["lat"]) - lat1) < 0.05
            and abs(float(other["lon"]) - lon1) < 0.05
            and _haversine_m(lat1, lon1, float(other["lat"]), float(other["lon"])) <= min_separation_m
            for other in rows
        )
        if not has_neighbor:
            return row
    fallback = next((r for r in rows if not predicate or predicate(r)), None)
    assert fallback is not None, (
        f"No matching port found for port_category={port_category!r}, commodity={commodity!r}"
    )
    return fallback


def _open_port_card_by_marker(cdp_session, port_id: str, expected_name_substr: Optional[str] = None) -> None:
    coords = cdp_session.click_port_marker(port_id)
    cdp_session.wait_for(
        """(() => {
            const card = document.getElementById('port-card');
            return Boolean(card && card.classList.contains('open') && card.getAttribute('aria-hidden') === 'false');
        })()""",
        timeout=15.0,
        description=f"#port-card opened for {port_id!r}",
    )
    cdp_session.wait_for_animation_frame()
    if expected_name_substr:
        heading = cdp_session.eval_js(
            "document.querySelector('#port-card-content h2')?.textContent || ''"
        )
        assert expected_name_substr.casefold() in heading.casefold(), (
            f"Clicked {coords['name']!r} ({port_id}), expected {expected_name_substr!r} in card heading, got {heading!r}"
        )


# ---------------------------------------------------------------------------
# F6 — Remove Legacy Harbor Size & Dry Bulk / Coal Filters (10 tests: 5 T1 + 5 T2)
# ---------------------------------------------------------------------------


def test_t1_f6_01_legacy_port_size_and_categories_absent_from_dom(
    api_client, cdp_session, base_url
):
    html_resp = api_client.get("/static/index.html")
    assert html_resp.status_code == 200
    assert 'id="port-size"' not in html_resp.text
    assert 'id="port-categories"' not in html_resp.text

    _open_app(cdp_session, base_url)
    absent = cdp_session.eval_js(
        """({
            portSize: document.querySelector('#port-size') === null,
            portCategories: document.querySelector('#port-categories') === null,
            countDryBulk: document.querySelector('#count-dry-bulk') === null,
            countCoal: document.querySelector('#count-coal') === null,
            dataCatDryBulk: document.querySelector('[data-category="dry_bulk"]') === null,
            dataCatCoal: document.querySelector('[data-category="coal"]') === null
        })"""
    )
    assert all(absent.values()), f"Legacy filter elements still present: {absent}"
    assert_zero_browser_errors(cdp_session)


def test_t1_f6_02_sidebar_exposes_new_port_category_and_commodity_controls(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url)
    present = cdp_session.eval_js(
        """(() => {
            const sec = document.querySelector('details[data-mode="ports"]');
            const body = sec ? sec.querySelector('.section-body') : null;
            return {
                hasSection: Boolean(sec && body),
                inert: body ? Boolean(body.inert) : true,
                visibleCount: Boolean(sec && sec.querySelector('#port-visible-count')),
                showPorts: Boolean(body && body.querySelector('#show-ports')),
                portCountry: Boolean(body && body.querySelector('#port-country')),
                portCategory: Boolean(body && body.querySelector('#port-category')),
                commodityGroup: Boolean(body && body.querySelector('#port-commodity-group')),
                commodities: Boolean(body && body.querySelector('#port-commodities')),
                clearBtn: Boolean(body && body.querySelector('#clear-port-commodities'))
            };
        })()"""
    )
    assert present["hasSection"] and present["inert"] is False
    for key, val in present.items():
        if key == "inert":
            continue
        assert val is True, f"Missing expected sidebar control {key!r}: {present}"
    assert_zero_browser_errors(cdp_session)


def test_t1_f6_03_port_params_omits_legacy_harbor_sizes_and_categories(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url)
    before = cdp_session.eval_js("portParams().toString()")
    assert "harbor_sizes=" not in before and "categories=" not in before

    _select_port_category(cdp_session, "dry_bulk")
    _set_commodity_checked(cdp_session, "iron_ore", True)
    after = cdp_session.eval_js("portParams().toString()")
    assert "harbor_sizes=" not in after and "categories=" not in after
    assert "port_category=dry_bulk" in after
    assert "commodities=iron_ore" in after
    assert_zero_browser_errors(cdp_session)


def test_t1_f6_04_network_requests_never_emit_legacy_filter_params(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url)
    cdp_session.reset_telemetry()

    _select_port_country(cdp_session, "AU")
    _select_port_category(cdp_session, "dry_bulk")
    _set_commodity_checked(cdp_session, "iron_ore", True)

    port_reqs = [
        req["url"]
        for req in cdp_session.telemetry.requests_by_id.values()
        if "/api/map/world_ports" in (req.get("url") or "")
    ]
    assert port_reqs, "Expected at least one /api/map/world_ports network request"
    for req_url in port_reqs:
        assert "harbor_sizes=" not in req_url, f"Legacy harbor_sizes leaked in {req_url}"
        assert "categories=" not in req_url, f"Legacy categories leaked in {req_url}"
    assert_zero_browser_errors(cdp_session)


def test_t1_f6_05_app_js_has_no_legacy_port_size_or_categories_bindings(
    api_client,
):
    resp = api_client.get("/static/js/app.js")
    assert resp.status_code == 200
    js = resp.text
    for legacy_token in ("port-size", "port-categories", "count-dry-bulk", "count-coal"):
        assert legacy_token not in js, (
            f"Legacy selector binding {legacy_token!r} still present in served /static/js/app.js"
        )


def test_t2_f6_01_no_harbor_size_or_coal_terminal_labels_in_ports_sidebar(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url)
    text = cdp_session.eval_js(
        "document.querySelector('details[data-mode=\"ports\"] .section-body').innerText"
    )
    for forbidden in ("Harbor size", "All sizes", "Coal terminal"):
        assert forbidden.casefold() not in text.casefold(), (
            f"Legacy label {forbidden!r} still rendered in Ports sidebar: {text!r}"
        )
    assert_zero_browser_errors(cdp_session)


def test_t2_f6_02_collapsed_ports_sidebar_inertness_with_new_controls(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url)
    # Collapse Ports sidebar
    cdp_session.click_element('details[data-mode="ports"] > summary')
    cdp_session.wait_for(
        "document.querySelector('details[data-mode=\"ports\"]').open === false",
        timeout=10.0,
        description="Ports sidebar collapsed",
    )
    inert_closed = cdp_session.eval_js(
        "document.querySelector('details[data-mode=\"ports\"] .section-body')?.inert === true"
    )
    assert inert_closed is True

    # Reopen and focus new controls
    cdp_session.open_ports_sidebar()
    focusable = cdp_session.eval_js(
        """(() => {
            const cat = document.getElementById('port-category');
            const cb = document.querySelector('#port-commodities input[type="checkbox"]');
            cat.focus();
            const catFocused = document.activeElement === cat;
            if (cb) cb.focus();
            const cbFocused = cb ? document.activeElement === cb : false;
            return {catFocused, cbFocused};
        })()"""
    )
    assert focusable["catFocused"] and focusable["cbFocused"]
    assert_zero_browser_errors(cdp_session)


def test_t2_f6_03_mode_switching_has_no_null_deref_for_removed_elements(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url)
    for mode in ("energy", "coal", "commodities", "weather", "ports"):
        cdp_session.click_element(f'details[data-mode="{mode}"] > summary')
        cdp_session.wait_for(
            f"document.querySelector('details[data-mode=\"{mode}\"]').open === true",
            timeout=10.0,
            description=f"sidebar mode {mode} open",
        )
    assert_zero_browser_errors(cdp_session)


def test_t2_f6_04_harbor_size_preserved_as_readonly_port_card_metadata(
    api_client, cdp_session, base_url
):
    hub = _find_api_port(api_client, name_hint="Port Hedland", country="AU")
    assert hub.get("harbor_size"), "Expected Port Hedland to have harbor_size metadata"
    _open_app(cdp_session, base_url)
    _open_port_card_by_marker(cdp_session, hub["id"], "Port Hedland")

    card_text = cdp_session.eval_js(
        "document.getElementById('port-card-content').innerText"
    )
    assert "Harbor size" in card_text
    assert str(hub["harbor_size"]) in card_text
    assert_zero_browser_errors(cdp_session)


def test_t2_f6_05_zero_browser_errors_after_legacy_removal_interactions(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url)
    _select_port_country(cdp_session, "IN")
    _select_port_category(cdp_session, "dry_bulk")
    cdp_session.click_element("#show-ports")
    cdp_session.wait_for_animation_frame()
    cdp_session.click_element("#show-ports")
    cdp_session.wait_for(
        "document.getElementById('show-ports').checked === true && state.portLayer.getLayers().length > 0",
        timeout=15.0,
        description="show-ports restored",
    )
    assert_zero_browser_errors(cdp_session)


# ---------------------------------------------------------------------------
# F7 — Port Category Selector & Dynamic Multi-Select Commodity UI (10 tests: 5 T1 + 5 T2)
# ---------------------------------------------------------------------------


def test_t1_f7_01_port_category_select_populated_with_all_six_sectors(
    api_client, cdp_session, base_url
):
    facets = api_client.get("/api/ports/facets").json()["facets"]["port_categories"]
    facet_by_id = {f["id"]: f for f in facets}

    _open_app(cdp_session, base_url)
    options = cdp_session.eval_js(
        """Array.from(document.querySelectorAll('#port-category option')).map(o => ({
            value: o.value,
            text: o.textContent.trim()
        }))"""
    )
    assert options[0]["value"] == ""
    assert "all categories" in options[0]["text"].lower()

    opt_by_val = {o["value"]: o["text"] for o in options[1:]}
    for cid, label in CANONICAL_PORT_CATEGORIES.items():
        assert cid in opt_by_val, f"Missing #port-category option {cid!r}"
        assert label in opt_by_val[cid], (
            f"Expected label {label!r} in option text {opt_by_val[cid]!r}"
        )
        cnt = facet_by_id[cid]["count"]
        assert str(cnt) in opt_by_val[cid] or f"{cnt:,}" in opt_by_val[cid], (
            f"Expected count {cnt} in option text {opt_by_val[cid]!r}"
        )
    assert_zero_browser_errors(cdp_session)


def test_t1_f7_02_selecting_port_category_filters_ports_and_updates_count(
    api_client, cdp_session, base_url
):
    _open_app(cdp_session, base_url)
    for sector in ("lng", "container", "dry_bulk"):
        expected_total = api_client.get(
            "/api/ports", params={"port_category": sector, "limit": 1}
        ).json()["total"]
        _select_port_category(cdp_session, sector)
        info = cdp_session.eval_js(
            """({
                count: state.filteredPorts.length,
                allMatch: state.filteredPorts.every(p => p.port_category === document.getElementById('port-category').value),
                badge: document.getElementById('port-visible-count').textContent.trim()
            })"""
        )
        assert info["count"] == expected_total
        assert info["allMatch"] is True
        assert str(expected_total) in info["badge"] or f"{expected_total:,}" in info["badge"]
    assert_zero_browser_errors(cdp_session)


def test_t1_f7_03_port_commodities_dynamically_populated_from_facets(
    api_client, cdp_session, base_url
):
    facet_items = api_client.get("/api/ports/facets").json()["facets"][
        "primary_commodities"
    ]
    _open_app(cdp_session, base_url)
    dom_items = cdp_session.eval_js(
        """Array.from(document.querySelectorAll('#port-commodities label')).map(lbl => {
            const cb = lbl.querySelector('input[type="checkbox"]');
            const dot = lbl.querySelector('i');
            const small = lbl.querySelector('small');
            const span = lbl.querySelector('span');
            return {
                id: cb ? cb.value : '',
                label: span ? span.textContent.trim() : lbl.textContent.trim(),
                countText: small ? small.textContent.trim() : '',
                dotStyle: dot ? (dot.getAttribute('style') || '') : '',
                dotBg: dot ? getComputedStyle(dot).backgroundColor : ''
            };
        })"""
    )
    assert len(dom_items) == len(facet_items), (
        f"UI commodity count {len(dom_items)} != facet count {len(facet_items)}"
    )
    dom_by_id = {d["id"]: d for d in dom_items}
    for f in facet_items:
        cid = f["id"]
        assert cid in dom_by_id, f"Missing UI checkbox for commodity {cid!r}"
        dom = dom_by_id[cid]
        assert f["label"] in dom["label"]
        assert str(f["count"]) in dom["countText"] or f"{f['count']:,}" in dom["countText"]
        assert f["color"].lower() in dom["dotStyle"].lower() or dom["dotBg"] != "rgba(0, 0, 0, 0)"
    assert_zero_browser_errors(cdp_session)


def test_t1_f7_04_multi_select_commodities_filters_exact_union(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url)
    _set_commodity_checked(cdp_session, "thermal_coal", True)
    therm_ids = set(cdp_session.eval_js("state.filteredPorts.map(p => p.id)"))
    assert len(therm_ids) >= 1

    _set_commodity_checked(cdp_session, "thermal_coal", False)
    _set_commodity_checked(cdp_session, "coking_coal", True)
    coke_ids = set(cdp_session.eval_js("state.filteredPorts.map(p => p.id)"))
    assert len(coke_ids) >= 1
    assert therm_ids.isdisjoint(coke_ids)

    _set_commodity_checked(cdp_session, "thermal_coal", True)
    union_info = cdp_session.eval_js(
        """({
            ids: state.filteredPorts.map(p => p.id),
            param: portParams().get('commodities')
        })"""
    )
    union_ids = set(union_info["ids"])
    assert len(union_ids) == len(therm_ids) + len(coke_ids)
    assert union_ids == therm_ids | coke_ids
    param_parts = set((union_info["param"] or "").split(","))
    assert param_parts == {"thermal_coal", "coking_coal"}
    assert_zero_browser_errors(cdp_session)


def test_t1_f7_05_clear_port_commodities_resets_checks_and_restores_ports(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url)
    _set_commodity_checked(cdp_session, "thermal_coal", True)
    _set_commodity_checked(cdp_session, "iron_ore", True)
    assert cdp_session.eval_js("state.filteredPorts.length") < 3600

    _click_clear_commodities(cdp_session)
    after = cdp_session.eval_js(
        """({
            checkedCount: document.querySelectorAll('#port-commodities input:checked').length,
            param: portParams().get('commodities'),
            total: state.filteredPorts.length
        })"""
    )
    assert after["checkedCount"] == 0
    assert after["param"] is None
    assert after["total"] >= 3600
    assert_zero_browser_errors(cdp_session)


def test_t2_f7_01_reset_port_category_to_all_restores_full_catalog(
    api_client, cdp_session, base_url
):
    total = api_client.get("/api/ports/facets").json()["summary"]["total"]
    _open_app(cdp_session, base_url)
    _select_port_category(cdp_session, "roro")
    assert 0 < cdp_session.eval_js("state.filteredPorts.length") < total

    _select_port_category(cdp_session, "")
    restored = cdp_session.eval_js("state.filteredPorts.length")
    assert restored == total >= 3600
    assert_zero_browser_errors(cdp_session)


def test_t2_f7_02_contradictory_sector_and_commodity_yields_zero_gracefully(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url)
    _select_port_category(cdp_session, "container")
    _set_commodity_checked(cdp_session, "thermal_coal", True)

    state_info = cdp_session.eval_js(
        """({
            filteredLen: state.filteredPorts.length,
            layerLen: state.portLayer.getLayers().length,
            badge: document.getElementById('port-visible-count').textContent.trim()
        })"""
    )
    assert state_info["filteredLen"] == 0
    assert state_info["layerLen"] == 0
    assert state_info["badge"].startswith("0")
    assert "NaN" not in state_info["badge"] and "undefined" not in state_info["badge"]
    assert_zero_browser_errors(cdp_session)


def test_t2_f7_03_minor_bulks_slag_logs_salt_selectable_individually(
    api_client, cdp_session, base_url
):
    _open_app(cdp_session, base_url)
    for slug in ("slag", "logs_timber", "salt"):
        api_total = api_client.get(
            "/api/ports", params={"commodities": slug, "limit": 1}
        ).json()["total"]
        assert api_total >= 1
        _set_commodity_checked(cdp_session, slug, True)
        ui_info = cdp_session.eval_js(
            f"""({{
                len: state.filteredPorts.length,
                allMatch: state.filteredPorts.every(p => p.primary_commodity === {json.dumps(slug)})
            }})"""
        )
        assert ui_info["len"] == api_total
        assert ui_info["allMatch"] is True
        _set_commodity_checked(cdp_session, slug, False)
    assert_zero_browser_errors(cdp_session)


def test_t2_f7_04_clear_button_when_empty_is_idempotent(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url)
    before_len = cdp_session.eval_js("state.filteredPorts.length")
    _click_clear_commodities(cdp_session)
    after_len = cdp_session.eval_js("state.filteredPorts.length")
    assert after_len == before_len
    assert_zero_browser_errors(cdp_session)


def test_t2_f7_05_show_ports_toggle_preserves_active_filters(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url)
    _select_port_category(cdp_session, "dry_bulk")
    _set_commodity_checked(cdp_session, "iron_ore", True)
    expected_len = cdp_session.eval_js("state.filteredPorts.length")
    assert expected_len >= 1

    cdp_session.click_element("#show-ports")
    cdp_session.wait_for(
        "state.portLayer.getLayers().length === 0",
        timeout=10.0,
        description="ports layer hidden",
    )
    hidden_badge = cdp_session.eval_js(
        "document.getElementById('port-visible-count').textContent.trim().toLowerCase()"
    )
    assert "hidden" in hidden_badge

    cdp_session.click_element("#show-ports")
    cdp_session.wait_for(
        "state.portLayer.getLayers().length > 0",
        timeout=10.0,
        description="ports layer restored",
    )
    restored = cdp_session.eval_js(
        """({
            cat: document.getElementById('port-category').value,
            ironChecked: document.querySelector('#port-commodities input[value="iron_ore"]').checked,
            len: state.filteredPorts.length
        })"""
    )
    assert restored["cat"] == "dry_bulk"
    assert restored["ironChecked"] is True
    assert restored["len"] == expected_len
    assert_zero_browser_errors(cdp_session)


# ---------------------------------------------------------------------------
# F8 — Dynamic Commodity Map Colors, Zoom Visibility & Legend (10 tests: 5 T1 + 5 T2)
# ---------------------------------------------------------------------------


def test_t1_f8_01_marker_fill_colors_match_facet_commodity_palette(
    api_client, cdp_session, base_url
):
    facets = api_client.get("/api/ports/facets").json()["facets"]["primary_commodities"]
    palette = {f["id"]: f["color"].lower() for f in facets}

    _open_app(cdp_session, base_url)
    cdp_session.eval_js("state.map.setZoom(6, {animate: false})")
    _select_port_category(cdp_session, "dry_bulk")

    layers = cdp_session.eval_js(
        """(() => {
            const byCoord = new Map();
            state.filteredPorts.forEach(p => {
                const key = Number(p.lat).toFixed(4) + ',' + Number(p.lon).toFixed(4);
                if (!byCoord.has(key)) {
                    byCoord.set(key, {commodities: new Set(), colors: new Set()});
                }
                const entry = byCoord.get(key);
                if (p.primary_commodity) entry.commodities.add(p.primary_commodity);
                if (p.primary_commodity_color) entry.colors.add(String(p.primary_commodity_color).toLowerCase());
            });
            return state.portLayer.getLayers().slice(0, 120).map(l => {
                const ll = l.getLatLng ? l.getLatLng() : null;
                const key = ll ? (Number(ll.lat).toFixed(4) + ',' + Number(ll.lng).toFixed(4)) : '';
                const entry = byCoord.get(key);
                return {
                    fillColor: (l.options && l.options.fillColor || '').toLowerCase(),
                    allowedCommodities: entry ? Array.from(entry.commodities) : [],
                    allowedColors: entry ? Array.from(entry.colors) : []
                };
            });
        })()"""
    )
    assert len(layers) > 0
    for item in layers:
        assert HEX_COLOR_RE.match(item["fillColor"]), f"Invalid marker color {item}"
        expected_palette_colors = {
            palette[c] for c in item["allowedCommodities"] if c in palette
        }
        if expected_palette_colors:
            assert item["fillColor"] in expected_palette_colors, (
                f"Marker fillColor {item['fillColor']} not in expected palette colors {expected_palette_colors} ({item})"
            )
        if item["allowedColors"]:
            assert item["fillColor"] in item["allowedColors"], (
                f"Marker fillColor {item['fillColor']} not in allowedColors {item['allowedColors']}"
            )
    assert palette["thermal_coal"] != palette["coking_coal"]
    assert_zero_browser_errors(cdp_session)


def test_t1_f8_02_non_bulk_sector_markers_use_distinct_sector_colors(
    api_client, cdp_session, base_url
):
    facets = api_client.get("/api/ports/facets").json()["facets"]["primary_commodities"]
    bulk_colors = {f["color"].lower() for f in facets}

    _open_app(cdp_session, base_url)
    cdp_session.eval_js("state.map.setZoom(6, {animate: false})")
    sector_colors: Dict[str, str] = {}
    for sector in ("container", "tanker", "lng", "breakbulk", "roro"):
        _select_port_category(cdp_session, sector)
        fills = cdp_session.eval_js(
            """Array.from(new Set(state.portLayer.getLayers().map(l => (l.options?.fillColor || '').toLowerCase())))"""
        )
        assert len(fills) >= 1
        for col in fills:
            assert HEX_COLOR_RE.match(col), f"Invalid fillColor {col!r} on {sector}"
        # Most non-bulk ports have no primary commodity and share the sector color
        non_commodity_fills = [c for c in fills if c not in bulk_colors]
        assert non_commodity_fills, (
            f"Sector {sector!r} should use a sector color distinct from dry-bulk palette: {fills}"
        )
        sector_colors[sector] = non_commodity_fills[0]
    assert len(set(sector_colors.values())) >= 4, (
        f"Expected distinct sector colors, got {sector_colors}"
    )
    assert_zero_browser_errors(cdp_session)


def test_t1_f8_03_zoom_tier_relaxation_renders_all_filtered_ports_at_zoom_2(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url)
    cdp_session.eval_js("state.map.setZoom(2, {animate: false})")
    cdp_session.wait_for_animation_frame()
    unfiltered = cdp_session.eval_js(
        """({
            rendered: state.renderedPortCount ?? state.portLayer.getLayers().length,
            total: state.filteredPorts.length
        })"""
    )
    assert unfiltered["rendered"] < unfiltered["total"], (
        f"Expected zoom-2 tier hiding unfiltered, got {unfiltered}"
    )

    _set_commodity_checked(cdp_session, "slag", True)
    filtered = cdp_session.eval_js(
        """({
            rendered: state.portLayer.getLayers().length,
            total: state.filteredPorts.length
        })"""
    )
    assert filtered["total"] >= 1
    assert filtered["rendered"] == filtered["total"], (
        f"Expected zoom-tier relaxation when filtered, got {filtered}"
    )
    assert_zero_browser_errors(cdp_session)


def test_t1_f8_04_map_key_legend_visible_and_contains_commodity_swatches(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url)
    legend = cdp_session.eval_js(
        """(() => {
            const key = document.querySelector('.map-key');
            if (!key) return null;
            const r = key.getBoundingClientRect();
            const cs = getComputedStyle(key);
            return {
                hidden: key.hidden,
                display: cs.display,
                width: r.width,
                height: r.height,
                text: key.innerText
            };
        })()"""
    )
    assert legend is not None
    assert legend["hidden"] is False and legend["display"] != "none"
    assert legend["width"] > 0 and legend["height"] > 0
    for expected in ("Thermal coal", "Coking coal", "Iron ore", "Slag", "Logs / Timber", "Salt"):
        assert expected.casefold() in legend["text"].casefold(), (
            f"Legend .map-key missing {expected!r}: {legend['text']!r}"
        )
    assert_zero_browser_errors(cdp_session)


def test_t1_f8_05_canvas_renders_non_blank_marker_pixels_at_projected_port(
    api_client, cdp_session, base_url
):
    hedland = _find_api_port(api_client, name_hint="Port Hedland", country="AU", commodity="iron_ore")
    iron_hex = hedland["primary_commodity_color"]
    target_rgb = hex_to_rgb(iron_hex)

    _open_app(cdp_session, base_url)
    _set_commodity_checked(cdp_session, "iron_ore", True)
    cdp_session.eval_js(
        f"state.map.setView([{hedland['lat']}, {hedland['lon']}], 10, {{animate: false}})"
    )
    cdp_session.wait_for_animation_frame()

    pixel_info = cdp_session.eval_js(
        f"""(() => {{
            const layer = state.portLayer && state.portLayer.getLayers().find(l => l._renderer && l._renderer._container);
            const portCanvas = layer && layer._renderer ? layer._renderer._container : null;
            const candidates = portCanvas
                ? [portCanvas]
                : Array.from(document.querySelectorAll('#map .leaflet-overlay-pane canvas'));
            if (candidates.length === 0) return null;
            const mapEl = document.getElementById('map');
            const mapRect = mapEl.getBoundingClientRect();
            const cp = state.map.latLngToContainerPoint([{hedland['lat']}, {hedland['lon']}]);
            const box = 6;
            for (const canvas of candidates) {{
                const rect = canvas.getBoundingClientRect();
                if (!rect.width || !rect.height) continue;
                const scaleX = canvas.width / (rect.width || canvas.width);
                const scaleY = canvas.height / (rect.height || canvas.height);
                const cx = Math.round((mapRect.left + cp.x - rect.left) * scaleX);
                const cy = Math.round((mapRect.top + cp.y - rect.top) * scaleY);
                if (cx < 0 || cy < 0 || cx >= canvas.width || cy >= canvas.height) continue;
                const ctx = canvas.getContext('2d');
                const sx = Math.max(0, cx - box);
                const sy = Math.max(0, cy - box);
                const sw = Math.min(canvas.width - sx, box * 2 + 1);
                const sh = Math.min(canvas.height - sy, box * 2 + 1);
                if (sw <= 0 || sh <= 0) continue;
                const img = ctx.getImageData(sx, sy, sw, sh).data;
                const samples = [];
                for (let i = 0; i < img.length; i += 4) {{
                    if (img[i + 3] > 50) samples.push([img[i], img[i + 1], img[i + 2], img[i + 3]]);
                }}
                if (samples.length > 0 || canvas === candidates[candidates.length - 1]) {{
                    return {{cx, cy, count: samples.length, samples: samples.slice(0, 60)}};
                }}
            }}
            return null;
        }})()"""
    )
    assert pixel_info is not None and pixel_info["count"] > 0, (
        f"Expected non-blank canvas marker pixels near Port Hedland: {pixel_info}"
    )
    # Verify at least one sampled pixel is close to iron_ore fill RGB
    best_dist = min(
        ((r - target_rgb[0]) ** 2 + (g - target_rgb[1]) ** 2 + (b - target_rgb[2]) ** 2) ** 0.5
        for r, g, b, _ in pixel_info["samples"]
    )
    assert best_dist < 45.0, (
        f"Canvas pixels near Port Hedland did not match iron_ore {iron_hex} ({target_rgb}); min dist={best_dist:.1f}"
    )
    assert_zero_browser_errors(cdp_session)


def test_t2_f8_01_legend_updates_cleanly_on_commodity_filter_and_clear(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url)
    _set_commodity_checked(cdp_session, "thermal_coal", True)
    _set_commodity_checked(cdp_session, "iron_ore", True)

    filtered_items = cdp_session.eval_js(
        """Array.from(document.querySelectorAll('.map-key span')).map(s => s.textContent.trim()).filter(Boolean)"""
    )
    assert len(filtered_items) == len(set(filtered_items)), (
        f"Duplicate entries in .map-key: {filtered_items}"
    )
    joined = " | ".join(filtered_items).lower()
    assert "thermal coal" in joined and "iron ore" in joined

    _click_clear_commodities(cdp_session)
    restored_text = cdp_session.eval_js("document.querySelector('.map-key').innerText")
    assert "coking coal" in restored_text.lower()
    assert_zero_browser_errors(cdp_session)


def test_t2_f8_02_map_key_wraps_within_viewport_bounds(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url)
    for w, h in ((1440, 900), (1024, 768)):
        cdp_session.set_viewport(w, h)
        cdp_session.wait_for_animation_frame()
        bounds = cdp_session.eval_js(
            """(() => {
                const key = document.querySelector('.map-key');
                const r = key.getBoundingClientRect();
                return {
                    left: r.left,
                    right: r.right,
                    top: r.top,
                    bottom: r.bottom,
                    innerWidth: window.innerWidth,
                    innerHeight: window.innerHeight,
                    scrollWidth: key.scrollWidth,
                    clientWidth: key.clientWidth
                };
            })()"""
        )
        assert bounds["left"] >= 0 and bounds["top"] >= 0
        assert bounds["right"] <= bounds["innerWidth"] + 1
        assert bounds["bottom"] <= bounds["innerHeight"] + 1
        assert bounds["scrollWidth"] <= bounds["clientWidth"] + 2
    assert_zero_browser_errors(cdp_session)


def test_t2_f8_03_coastal_weather_override_and_commodity_color_restore(
    api_client, cdp_session, base_url
):
    facets = api_client.get("/api/ports/facets").json()["facets"]["primary_commodities"]
    iron_color = next(f["color"].lower() for f in facets if f["id"] == "iron_ore")

    _open_app(cdp_session, base_url)
    _set_commodity_checked(cdp_session, "iron_ore", True)

    cdp_session.click_element('details[data-mode="weather"] > summary')
    cdp_session.wait_for(
        "document.querySelector('details[data-mode=\"weather\"]').open === true",
        timeout=10.0,
        description="weather sidebar open",
    )
    cdp_session.eval_js(
        """(() => {
            const cb = document.getElementById('coastal-weather-enabled');
            cb.checked = true;
            cb.dispatchEvent(new Event('change', {bubbles: true}));
        })()"""
    )
    cdp_session.wait_for(
        "state.portLayer.getLayers().length > 0 && state.portLayer.getLayers().every(l => (l.options?.fillColor || '').toLowerCase() === '#2c91b4')",
        timeout=15.0,
        description="coastal weather port color override active",
    )

    cdp_session.eval_js(
        """(() => {
            const cb = document.getElementById('coastal-weather-enabled');
            cb.checked = false;
            cb.dispatchEvent(new Event('change', {bubbles: true}));
        })()"""
    )
    cdp_session.wait_for(
        f"state.portLayer.getLayers().length > 0 && state.portLayer.getLayers().every(l => (l.options?.fillColor || '').toLowerCase() === {json.dumps(iron_color)})",
        timeout=15.0,
        description="commodity colors restored after disabling coastal weather",
    )
    assert_zero_browser_errors(cdp_session)


def test_t2_f8_04_clearing_filter_at_zoom_2_re_engages_tier_hiding(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url)
    cdp_session.eval_js("state.map.setZoom(2, {animate: false})")
    _set_commodity_checked(cdp_session, "iron_ore", True)
    filtered = cdp_session.eval_js(
        "({rendered: state.portLayer.getLayers().length, total: state.filteredPorts.length})"
    )
    assert filtered["rendered"] == filtered["total"] >= 1

    _click_clear_commodities(cdp_session)
    cdp_session.wait_for(
        "state.portLayer.getLayers().length < state.filteredPorts.length",
        timeout=15.0,
        description="zoom-2 tier hiding re-engaged",
    )
    badge = cdp_session.eval_js(
        "document.getElementById('port-visible-count').textContent.trim().toLowerCase()"
    )
    assert "major" in badge
    assert_zero_browser_errors(cdp_session)


def test_t2_f8_05_port_color_handles_unclassified_and_null_fields(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url, open_sidebar=False)
    colors = cdp_session.eval_js(
        """({
            unclassified: portColor({port_category: 'unclassified', categories: [], primary_commodity: null}),
            emptyObj: portColor({})
        })"""
    )
    assert HEX_COLOR_RE.match(colors["unclassified"])
    assert HEX_COLOR_RE.match(colors["emptyObj"])
    assert colors["unclassified"].lower() == "#003671"
    assert colors["emptyObj"].lower() == "#003671"
    assert_zero_browser_errors(cdp_session)


# ---------------------------------------------------------------------------
# F9 — Port Tooltip, Detail Card & Frontend Compatibility (10 tests: 5 T1 + 5 T2)
# ---------------------------------------------------------------------------


def test_t1_f9_01_port_tooltip_displays_category_primary_commodity_and_basis(
    api_client, cdp_session, base_url
):
    hedland = _find_api_port(api_client, name_hint="Port Hedland", country="AU")
    lng_port = _find_api_port(api_client, port_category="lng")

    _open_app(cdp_session, base_url)
    _set_commodity_checked(cdp_session, "iron_ore", True)
    tip_bulk = cdp_session.eval_js(
        f"""(() => {{
            const p = state.filteredPorts.find(x => x.id === {json.dumps(hedland['id'])});
            const layer = state.portLayer.getLayers().find(l => {{
                const ll = l.getLatLng();
                return Math.abs(ll.lat - Number(p.lat)) < 1e-4 && Math.abs(ll.lng - Number(p.lon)) < 1e-4;
            }});
            return {{
                fnTip: portTooltip(p),
                layerTip: layer && layer.getTooltip ? String(layer.getTooltip().getContent()) : ''
            }};
        }})()"""
    )
    assert "Dry bulk" in tip_bulk["fnTip"] and "Iron ore" in tip_bulk["fnTip"]
    assert "Dry bulk" in tip_bulk["layerTip"] and "Iron ore" in tip_bulk["layerTip"]

    tip_lng = cdp_session.eval_js(
        f"portTooltip(state.ports.find(x => x.id === {json.dumps(lng_port['id'])}))"
    )
    assert "LNG" in tip_lng
    assert_zero_browser_errors(cdp_session)


def test_t1_f9_02_port_card_displays_sector_primary_color_secondary_and_source(
    api_client, cdp_session, base_url
):
    krish = _find_api_port(api_client, name_hint="Krishnapatnam", country="IN")
    _open_app(cdp_session, base_url)
    _open_port_card_by_marker(cdp_session, krish["id"], "Krishnapatnam")

    card_info = cdp_session.eval_js(
        """({
            text: document.getElementById('port-card-content').innerText,
            html: document.getElementById('port-card-content').innerHTML
        })"""
    )
    assert krish["port_category_label"] in card_info["text"]
    assert krish["primary_commodity_label"] in card_info["text"]
    assert krish["primary_commodity_color"].lower() in card_info["html"].lower()
    assert krish["commodity_basis"][:25] in card_info["text"]
    if krish.get("commodity_source"):
        assert krish["commodity_source"] in card_info["text"]
    assert_zero_browser_errors(cdp_session)


def test_t1_f9_03_port_card_handles_coal_unsplit_and_non_bulk_ports(
    api_client, cdp_session, base_url
):
    unsplit = _find_isolated_api_port(api_client, commodity="coal_unsplit")
    lng_port = _find_isolated_api_port(api_client, port_category="lng")

    _open_app(cdp_session, base_url)
    _set_commodity_checked(cdp_session, "coal_unsplit", True)
    _open_port_card_by_marker(
        cdp_session, unsplit["id"], expected_name_substr=unsplit["name"]
    )
    unsplit_text = cdp_session.eval_js(
        "document.getElementById('port-card-content').innerText"
    )
    assert unsplit["name"].casefold() in unsplit_text.casefold()
    assert "Coal (mixed / unsplit)" in unsplit_text
    assert unsplit["commodity_basis"][:20] in unsplit_text

    _click_clear_commodities(cdp_session)
    _select_port_category(cdp_session, "lng")
    _open_port_card_by_marker(
        cdp_session, lng_port["id"], expected_name_substr=lng_port["name"]
    )
    lng_text = cdp_session.eval_js(
        "document.getElementById('port-card-content').innerText"
    )
    assert lng_port["name"].casefold() in lng_text.casefold()
    assert "LNG" in lng_text
    assert "undefined" not in lng_text
    assert_zero_browser_errors(cdp_session)


def test_t1_f9_04_close_port_card_resets_open_class_and_aria_hidden(
    api_client, cdp_session, base_url
):
    hedland = _find_api_port(api_client, name_hint="Port Hedland", country="AU")
    _open_app(cdp_session, base_url)
    _open_port_card_by_marker(cdp_session, hedland["id"], "Port Hedland")

    cdp_session.click_element("#close-port-card")
    cdp_session.wait_for(
        "!document.getElementById('port-card').classList.contains('open')",
        timeout=10.0,
        description="#port-card closed",
    )
    aria = cdp_session.eval_js(
        "document.getElementById('port-card').getAttribute('aria-hidden')"
    )
    assert aria == "true"
    assert_zero_browser_errors(cdp_session)


def test_t1_f9_05_cache_busters_bumped_and_init_boundary_preserved(api_client):
    html = api_client.get("/static/index.html").text
    css_match = re.search(r'/static/css/style\.css\?v=([^"\'>\s]+)', html)
    js_match = re.search(r'/static/js/app\.js\?v=([^"\'>\s]+)', html)
    assert css_match and js_match, "Missing ?v= cache-buster tokens on style.css / app.js"
    assert css_match.group(1) != "20261203-hormuz", (
        f"style.css cache-buster was not bumped: {css_match.group(1)!r}"
    )
    assert js_match.group(1) != "20261203-hormuz3", (
        f"app.js cache-buster was not bumped: {js_match.group(1)!r}"
    )

    js = api_client.get("/static/js/app.js").text
    init_idx = js.index("async function init()")
    rz_idx = js.index("async function loadRiskZones()")
    assert init_idx < rz_idx
    init_slice = js[init_idx:rz_idx]
    assert "hrpAuthReady" in init_slice
    assert "loadCoalWorkspace" in init_slice
    assert "voyage_distance" in init_slice


def test_t2_f9_01_xss_escaping_in_tooltip_and_port_card(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url, open_sidebar=False)
    res = cdp_session.eval_js(
        """(async () => {
            const xssPort = {
                id: '__xss-test-port__',
                name: '<img src=x onerror="window.__xss=1">XSS Port',
                country: 'AU',
                port_category: 'dry_bulk',
                port_category_label: 'Dry bulk',
                primary_commodity: 'iron_ore',
                primary_commodity_label: '<b>Iron ore</b>',
                primary_commodity_color: '#b45309',
                secondary_commodities: ['<script>window.__xss=2</script>'],
                commodity_basis: '<svg onload="window.__xss=3">',
                commodity_source: '<b>Bad</b>',
                commodity_source_url: 'javascript:alert(1)',
                categories: ['dry_bulk']
            };
            const tip = portTooltip(xssPort);
            const origFetch = window.fetch.bind(window);
            window.fetch = (url, opts) => {
                if (String(url).includes('__xss-test-port__')) {
                    return Promise.resolve(new Response(JSON.stringify(xssPort), {
                        status: 200,
                        headers: {'Content-Type': 'application/json'}
                    }));
                }
                return origFetch(url, opts);
            };
            try {
                await showPortCard(xssPort);
            } finally {
                window.fetch = origFetch;
            }
            const content = document.getElementById('port-card-content');
            return {
                tip,
                xssGlobal: window.__xss ?? null,
                imgCount: content.querySelectorAll('img').length,
                svgCount: content.querySelectorAll('svg').length,
                jsLinks: content.querySelectorAll('a[href^="javascript:"]').length,
                html: content.innerHTML
            };
        })()"""
    )
    assert res.get("xssGlobal") is None
    assert "<img" not in res["tip"] and "&lt;img" in res["tip"]
    assert res["imgCount"] == 0 and res["svgCount"] == 0 and res["jsLinks"] == 0
    assert "&lt;img" in res["html"]
    assert_zero_browser_errors(cdp_session)


def test_t2_f9_02_csp_header_and_zero_inline_event_handlers_in_ports_ui(
    api_client, cdp_session, base_url
):
    resp = api_client.get("/")
    assert resp.status_code == 200
    csp = resp.headers.get("content-security-policy", "")
    assert "default-src 'self'" in csp
    assert "script-src 'self' https:" in csp
    assert "'unsafe-inline'" not in csp.split("script-src")[1].split(";")[0]

    _open_app(cdp_session, base_url)
    inline_count = cdp_session.eval_js(
        """document.querySelectorAll(
            '#port-category [onclick], #port-category [onchange], ' +
            '#port-commodity-group [onclick], #port-commodity-group [onchange], ' +
            '#port-card [onclick], #port-card [onerror], ' +
            '.map-key [onclick]'
        ).length"""
    )
    assert inline_count == 0
    assert_zero_browser_errors(cdp_session)


def test_t2_f9_03_port_card_empty_secondary_commodities_no_undefined_text(
    api_client, cdp_session, base_url
):
    no_sec = _find_isolated_api_port(
        api_client,
        port_category="dry_bulk",
        predicate=lambda p: not p.get("secondary_commodities"),
    )

    _open_app(cdp_session, base_url)
    _select_port_category(cdp_session, "dry_bulk")
    if no_sec.get("primary_commodity"):
        _set_commodity_checked(cdp_session, no_sec["primary_commodity"], True)
    _open_port_card_by_marker(
        cdp_session, no_sec["id"], expected_name_substr=no_sec["name"]
    )
    text = cdp_session.eval_js("document.getElementById('port-card-content').innerText")
    assert no_sec["name"].casefold() in text.casefold()
    for bad in ("undefined", "NaN"):
        assert bad not in text, f"Found {bad!r} in port card text: {text!r}"
    assert "\nnull\n" not in text.lower()
    assert_zero_browser_errors(cdp_session)


def test_t2_f9_04_port_card_handles_minimal_payload_without_js_exception(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url, open_sidebar=False)
    opened = cdp_session.eval_js(
        """(async () => {
            const origFetch = window.fetch.bind(window);
            window.fetch = (url, opts) => {
                if (String(url).includes('__minimal-test__')) {
                    return Promise.resolve(new Response(JSON.stringify({
                        id: '__minimal-test__',
                        name: 'Minimal Test Port'
                    }), {
                        status: 200,
                        headers: {'Content-Type': 'application/json'}
                    }));
                }
                return origFetch(url, opts);
            };
            try {
                await showPortCard({id: '__minimal-test__', name: 'Minimal Test Port'});
            } finally {
                window.fetch = origFetch;
            }
            const card = document.getElementById('port-card');
            return {
                open: card.classList.contains('open'),
                text: document.getElementById('port-card-content').innerText
            };
        })()"""
    )
    assert opened["open"] is True
    assert "Minimal Test Port" in opened["text"]
    assert_zero_browser_errors(cdp_session)


def test_t2_f9_05_voyage_route_picking_mode_unaffected_by_enriched_ports(
    api_client, cdp_session, base_url
):
    p1 = _find_api_port(api_client, name_hint="Port Hedland", country="AU")
    p2 = _find_api_port(api_client, name_hint="Paradip", country="IN")

    _open_app(cdp_session, base_url, open_sidebar=False)
    cdp_session.click_element(".voyage-section > summary")
    cdp_session.wait_for(
        "document.querySelector('.voyage-section').open === true",
        timeout=10.0,
        description="voyage section opened",
    )
    cdp_session.click_element("#route-pick")
    cdp_session.click_port_marker(p1["id"])
    cdp_session.click_port_marker(p2["id"])

    cdp_session.wait_for(
        "state.routePorts.length === 2 && /\\bnm\\b/i.test(document.getElementById('route-result').innerText)",
        timeout=20.0,
        description="voyage route calculated",
    )
    card_open = cdp_session.eval_js(
        "document.getElementById('port-card').classList.contains('open')"
    )
    assert card_open is False
    assert_zero_browser_errors(cdp_session)


# ---------------------------------------------------------------------------
# F10 — Browser Telemetry, Node Tests, Offline Assets & Responsive Layout (6 tests)
# ---------------------------------------------------------------------------


def test_t1_f10_01_live_page_load_zero_errors_and_local_leaflet(
    cdp_session, base_url
):
    cdp_session.set_cache_disabled(True)
    cdp_session.navigate(f"{base_url}/")
    cdp_session.wait_for_ports_ready()

    assets = cdp_session.eval_js(
        """({
            hasL: typeof L !== 'undefined',
            leafletCss: Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map(el => el.getAttribute('href') || ''),
            leafletJs: Array.from(document.querySelectorAll('script[src]')).map(el => el.getAttribute('src') || ''),
            portsCount: state.ports.length
        })"""
    )
    assert assets["hasL"] is True
    assert assets["portsCount"] >= 3600
    assert any("/static/vendor/leaflet/" in h for h in assets["leafletCss"]), (
        f"Expected local vendored Leaflet CSS: {assets['leafletCss']}"
    )
    assert any("/static/vendor/leaflet/" in s for s in assets["leafletJs"]), (
        f"Expected local vendored Leaflet JS: {assets['leafletJs']}"
    )
    assert_zero_browser_errors(cdp_session)


def test_t1_f10_02_existing_and_new_js_node_tests_pass():
    js_tests = sorted(str(p) for p in (REPO_ROOT / "tests").glob("*.cjs"))
    assert js_tests, "No .cjs JS unit tests found under tests/"
    proc = subprocess.run(
        ["node", "--test", *js_tests],
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        timeout=120,
    )
    assert proc.returncode == 0, (
        f"Node JS tests failed:\n{proc.stdout}\n{proc.stderr}"
    )


def test_t1_f10_04_hard_reload_cache_disabled_loads_cleanly(
    cdp_session, base_url
):
    cdp_session.set_cache_disabled(True)
    cdp_session.navigate(f"{base_url}/")
    cdp_session.wait_for_ports_ready()
    cdp_session.reset_telemetry()
    cdp_session.reload(ignore_cache=True)
    cdp_session.wait_for_ports_ready()
    assert cdp_session.eval_js("state.ports.length") >= 3600
    assert_zero_browser_errors(cdp_session)


def test_t2_f10_01_all_map_skins_switch_without_browser_errors(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url, open_sidebar=False)
    for skin in ("light", "nautical", "satellite", "dark", "light"):
        cdp_session.eval_js(
            f"""(() => {{
                const sel = document.getElementById('map-skin');
                sel.value = {json.dumps(skin)};
                sel.dispatchEvent(new Event('change', {{bubbles: true}}));
            }})()"""
        )
        cdp_session.wait_for(
            f"document.getElementById('map')?.getAttribute('data-map-skin') === {json.dumps(skin)}",
            timeout=10.0,
            description=f"map skin switched to {skin}",
        )
        cdp_session.wait_for_animation_frame()
    assert_zero_browser_errors(cdp_session)


def test_t2_f10_02_mobile_viewport_390x844_ports_filtering_works(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url, open_sidebar=False)
    cdp_session.set_viewport(390, 844)
    cdp_session.open_ports_sidebar()
    _select_port_category(cdp_session, "dry_bulk")
    _set_commodity_checked(cdp_session, "iron_ore", True)

    count = cdp_session.eval_js("state.filteredPorts.length")
    assert count > 0
    assert_zero_browser_errors(cdp_session)


def test_t2_f10_05_no_external_cdn_scripts_or_stylesheets_and_zero_404s(
    cdp_session, base_url
):
    cdp_session.set_cache_disabled(True)
    cdp_session.navigate(f"{base_url}/")
    cdp_session.wait_for_ports_ready()

    urls = cdp_session.eval_js(
        """({
            origin: window.location.origin,
            scripts: Array.from(document.querySelectorAll('script[src]')).map(el => el.src),
            styles: Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map(el => el.href)
        })"""
    )
    origin = urls["origin"]
    for src in urls["scripts"] + urls["styles"]:
        assert src.startswith(origin), (
            f"External CDN asset detected (must be self-hosted/vendored): {src!r}"
        )
        assert "unpkg.com" not in src.lower()

    assert cdp_session.first_party_http_errors() == []
    assert_zero_browser_errors(cdp_session)


# ---------------------------------------------------------------------------
# Tier 3 — Pairwise UI Integration (T3-04..T3-11, 8 tests)
# ---------------------------------------------------------------------------


def test_t3_04_port_category_plus_country_filter_ui_api_parity(
    api_client, cdp_session, base_url
):
    expected = api_client.get(
        "/api/ports", params={"port_category": "dry_bulk", "countries": "AU", "limit": 1000}
    ).json()

    _open_app(cdp_session, base_url)
    _select_port_category(cdp_session, "dry_bulk")
    _select_port_country(cdp_session, "AU")

    names = cdp_session.eval_js("state.filteredPorts.map(p => p.name)")
    assert len(names) == expected["total"]
    joined = " | ".join(names).lower()
    assert "port hedland" in joined and "hay point" in joined
    assert_zero_browser_errors(cdp_session)


def test_t3_05_commodities_plus_country_filter_ui_api_parity(
    api_client, cdp_session, base_url
):
    expected = api_client.get(
        "/api/ports", params={"commodities": "thermal_coal", "countries": "IN", "limit": 1000}
    ).json()

    _open_app(cdp_session, base_url)
    _select_port_country(cdp_session, "IN")
    _set_commodity_checked(cdp_session, "thermal_coal", True)

    names = cdp_session.eval_js("state.filteredPorts.map(p => p.name)")
    assert len(names) == expected["total"]
    joined = " | ".join(names).lower()
    assert "krishnapatnam" in joined and "paradip" in joined
    assert_zero_browser_errors(cdp_session)


def test_t3_06_sector_plus_multi_commodity_plus_country_union(
    api_client, cdp_session, base_url
):
    expected = api_client.get(
        "/api/ports",
        params={
            "port_category": "dry_bulk",
            "countries": "AU",
            "commodities": "iron_ore,coking_coal",
            "limit": 1000,
        },
    ).json()

    _open_app(cdp_session, base_url)
    cdp_session.eval_js("state.map.setZoom(3, {animate: false})")
    _select_port_category(cdp_session, "dry_bulk")
    _select_port_country(cdp_session, "AU")
    _set_commodity_checked(cdp_session, "iron_ore", True)
    _set_commodity_checked(cdp_session, "coking_coal", True)

    info = cdp_session.eval_js(
        """({
            filteredLen: state.filteredPorts.length,
            renderedLen: state.portLayer.getLayers().length,
            colors: Array.from(new Set(state.portLayer.getLayers().map(l => (l.options?.fillColor || '').toLowerCase())))
        })"""
    )
    assert info["filteredLen"] == expected["total"]
    assert info["renderedLen"] == info["filteredLen"]
    assert len(info["colors"]) == 2
    assert_zero_browser_errors(cdp_session)


def test_t3_07_commodity_filter_marker_color_and_port_card_parity(
    api_client, cdp_session, base_url
):
    facets = api_client.get("/api/ports/facets").json()["facets"]["primary_commodities"]
    coking_color = next(f["color"].lower() for f in facets if f["id"] == "coking_coal")
    hay_point = _find_api_port(api_client, name_hint="Hay Point", country="AU", commodity="coking_coal")

    _open_app(cdp_session, base_url)
    _set_commodity_checked(cdp_session, "coking_coal", True)
    fills = cdp_session.eval_js(
        "Array.from(new Set(state.portLayer.getLayers().map(l => (l.options?.fillColor || '').toLowerCase())))"
    )
    assert fills == [coking_color]

    _open_port_card_by_marker(cdp_session, hay_point["id"], "Hay Point")
    card = cdp_session.eval_js(
        """({
            text: document.getElementById('port-card-content').innerText,
            html: document.getElementById('port-card-content').innerHTML
        })"""
    )
    assert "Coking coal" in card["text"]
    assert coking_color in card["html"].lower()
    assert hay_point["commodity_basis"][:20] in card["text"]
    assert_zero_browser_errors(cdp_session)


def test_t3_08_switching_thermal_vs_coking_coal_disjoint_markers_and_cards(
    api_client, cdp_session, base_url
):
    rbct = _find_api_port(api_client, name_hint="Richards Bay", country="ZA", commodity="thermal_coal")
    hay_point = _find_api_port(api_client, name_hint="Hay Point", country="AU", commodity="coking_coal")

    _open_app(cdp_session, base_url)
    _set_commodity_checked(cdp_session, "thermal_coal", True)
    therm_ids = set(cdp_session.eval_js("state.filteredPorts.map(p => p.id)"))
    therm_colors = cdp_session.eval_js(
        "Array.from(new Set(state.portLayer.getLayers().map(l => (l.options?.fillColor || '').toLowerCase())))"
    )
    _open_port_card_by_marker(cdp_session, rbct["id"], "Richards Bay")
    rbct_text = cdp_session.eval_js("document.getElementById('port-card-content').innerText")
    assert "Thermal coal" in rbct_text

    _set_commodity_checked(cdp_session, "thermal_coal", False)
    _set_commodity_checked(cdp_session, "coking_coal", True)
    coke_ids = set(cdp_session.eval_js("state.filteredPorts.map(p => p.id)"))
    coke_colors = cdp_session.eval_js(
        "Array.from(new Set(state.portLayer.getLayers().map(l => (l.options?.fillColor || '').toLowerCase())))"
    )
    assert therm_ids.isdisjoint(coke_ids)
    assert rgb_distance(therm_colors[0], coke_colors[0]) >= 60.0

    _open_port_card_by_marker(cdp_session, hay_point["id"], "Hay Point")
    hp_text = cdp_session.eval_js("document.getElementById('port-card-content').innerText")
    assert "Coking coal" in hp_text
    assert_zero_browser_errors(cdp_session)


def test_t3_09_clear_commodities_preserves_category_and_country(
    api_client, cdp_session, base_url
):
    in_bulk_total = api_client.get(
        "/api/ports", params={"port_category": "dry_bulk", "countries": "IN", "limit": 1}
    ).json()["total"]

    _open_app(cdp_session, base_url)
    _select_port_category(cdp_session, "dry_bulk")
    _select_port_country(cdp_session, "IN")
    _set_commodity_checked(cdp_session, "thermal_coal", True)
    therm_in_len = cdp_session.eval_js("state.filteredPorts.length")
    assert 0 < therm_in_len < in_bulk_total

    _click_clear_commodities(cdp_session)
    cdp_session.wait_for(
        f"state.filteredPorts.length === {in_bulk_total}",
        timeout=15.0,
        description="IN dry_bulk ports restored after clearing commodities",
    )
    after = cdp_session.eval_js(
        """({
            cat: document.getElementById('port-category').value,
            country: document.getElementById('port-country').value,
            len: state.filteredPorts.length
        })"""
    )
    assert after["cat"] == "dry_bulk"
    assert after["country"] == "IN"
    assert after["len"] == in_bulk_total
    assert_zero_browser_errors(cdp_session)


def test_t3_10_coal_workspace_and_port_outlook_interop(
    cdp_session, base_url
):
    _open_app(cdp_session, base_url, open_sidebar=False)
    cdp_session.click_element('details[data-mode="coal"] > summary')
    cdp_session.wait_for(
        "document.querySelector('details[data-mode=\"coal\"]').open === true",
        timeout=10.0,
        description="coal workspace opened",
    )
    cdp_session.click_element('details[data-mode="weather"] > summary')
    cdp_session.wait_for(
        "document.querySelector('details[data-mode=\"weather\"]').open === true",
        timeout=10.0,
        description="weather workspace opened",
    )
    cdp_session.click_element('[data-weather-view="outlook"]')
    cdp_session.wait_for(
        "document.querySelectorAll('#outlook-table [data-outlook-row]').length > 0",
        timeout=25.0,
        description="outlook table populated",
    )
    cdp_session.click_element("#outlook-table [data-outlook-row]")
    cdp_session.wait_for(
        "Boolean(document.getElementById('outlook-open-port'))",
        timeout=10.0,
        description="outlook detail open",
    )
    cdp_session.click_element("#outlook-open-port")
    cdp_session.wait_for(
        "document.getElementById('port-card').classList.contains('open')",
        timeout=15.0,
        description="port card opened from outlook",
    )
    assert_zero_browser_errors(cdp_session)


def test_t3_11_refiltering_while_port_card_open_updates_safely(
    api_client, cdp_session, base_url
):
    hedland = _find_api_port(api_client, name_hint="Port Hedland", country="AU")
    _open_app(cdp_session, base_url)
    _open_port_card_by_marker(cdp_session, hedland["id"], "Port Hedland")

    _select_port_category(cdp_session, "lng")
    assert cdp_session.eval_js(
        "state.filteredPorts.every(p => p.port_category === 'lng')"
    )
    _select_port_category(cdp_session, "")
    assert cdp_session.eval_js("state.filteredPorts.length >= 3600")
    assert_zero_browser_errors(cdp_session)
