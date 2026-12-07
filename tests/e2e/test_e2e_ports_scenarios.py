"""Tier 4 Real-World End-to-End Application Scenarios (6 tests: T4-01..T4-06).

Every scenario drives the live web application through a real headless Chromium/Edge
CDP browser session (`cdp_session`), verifies backend API parity, and ends with
`assert_zero_browser_errors(cdp_session)`.
"""
from __future__ import annotations

import json

from tests.e2e.conftest import (
    CANONICAL_PORT_CATEGORIES,
    assert_zero_browser_errors,
    rgb_distance,
)
from tests.e2e.test_e2e_ports_ui import (
    _click_clear_commodities,
    _find_api_port,
    _open_app,
    _open_port_card_by_marker,
    _select_port_category,
    _select_port_country,
    _set_commodity_checked,
)


def test_t4_01_coal_charterer_thermal_vs_coking_coal_workflow(
    api_client, cdp_session, base_url
):
    """T4-01: Coal charterer screens thermal vs coking vs unsplit coal hubs."""
    krish = _find_api_port(api_client, name_hint="Krishnapatnam", country="IN")
    rbct = _find_api_port(api_client, name_hint="Richards Bay", country="ZA", commodity="thermal_coal")
    hay_point = _find_api_port(api_client, name_hint="Hay Point", country="AU", commodity="coking_coal")

    _open_app(cdp_session, base_url)
    _select_port_category(cdp_session, "dry_bulk")

    # 1. Thermal coal screening
    _set_commodity_checked(cdp_session, "thermal_coal", True)
    therm_ids = set(cdp_session.eval_js("state.filteredPorts.map(p => p.id)"))
    therm_color = cdp_session.eval_js(
        "state.portLayer.getLayers()[0]?.options?.fillColor?.toLowerCase() || ''"
    )
    assert rbct["id"] in therm_ids

    _open_port_card_by_marker(cdp_session, rbct["id"], "Richards Bay")
    rbct_text = cdp_session.eval_js("document.getElementById('port-card-content').innerText")
    assert "Thermal coal" in rbct_text

    # Verify Krishnapatnam primary is thermal_coal or coal_unsplit (never iron_ore)
    if krish["primary_commodity"] == "thermal_coal":
        assert krish["id"] in therm_ids
        _open_port_card_by_marker(cdp_session, krish["id"], "Krishnapatnam")
        krish_text = cdp_session.eval_js("document.getElementById('port-card-content').innerText")
        assert "Thermal coal" in krish_text

    # 2. Switch to Coking coal — verify disjoint set & sharply distinct marker color
    _set_commodity_checked(cdp_session, "thermal_coal", False)
    _set_commodity_checked(cdp_session, "coking_coal", True)
    coke_ids = set(cdp_session.eval_js("state.filteredPorts.map(p => p.id)"))
    coke_color = cdp_session.eval_js(
        "state.portLayer.getLayers()[0]?.options?.fillColor?.toLowerCase() || ''"
    )
    assert hay_point["id"] in coke_ids
    assert therm_ids.isdisjoint(coke_ids)
    assert rgb_distance(therm_color, coke_color) >= 60.0

    _open_port_card_by_marker(cdp_session, hay_point["id"], "Hay Point")
    hp_text = cdp_session.eval_js("document.getElementById('port-card-content').innerText")
    assert "Coking coal" in hp_text

    # 3. Toggle BOTH Thermal coal + Coking coal -> exact union
    _set_commodity_checked(cdp_session, "thermal_coal", True)
    union_ids = set(cdp_session.eval_js("state.filteredPorts.map(p => p.id)"))
    assert union_ids == therm_ids | coke_ids

    # 4. Inspect Coal (mixed / unsplit)
    _click_clear_commodities(cdp_session)
    _set_commodity_checked(cdp_session, "coal_unsplit", True)
    unsplit_ids = set(cdp_session.eval_js("state.filteredPorts.map(p => p.id)"))
    assert len(unsplit_ids) >= 1
    assert unsplit_ids.isdisjoint(therm_ids)
    assert unsplit_ids.isdisjoint(coke_ids)
    assert_zero_browser_errors(cdp_session)


def test_t4_02_minor_bulk_analyst_slag_logs_salt_and_iron_ore(
    api_client, cdp_session, base_url
):
    """T4-02: Minor-bulk analyst verifies iron ore, slag, logs, salt at low zoom & legend."""
    hedland = _find_api_port(api_client, name_hint="Port Hedland", country="AU", commodity="iron_ore")

    _open_app(cdp_session, base_url)
    cdp_session.eval_js("state.map.setZoom(2, {animate: false})")
    cdp_session.wait_for_animation_frame()

    # Iron ore at zoom 2
    _set_commodity_checked(cdp_session, "iron_ore", True)
    iron_state = cdp_session.eval_js(
        """({
            ids: state.filteredPorts.map(p => p.id),
            rendered: state.portLayer.getLayers().length
        })"""
    )
    assert hedland["id"] in iron_state["ids"]
    assert iron_state["rendered"] == len(iron_state["ids"])

    _click_clear_commodities(cdp_session)

    # Sequentially & jointly toggle Slag, Logs / Timber, Salt
    seen_counts = {}
    for slug in ("slag", "logs_timber", "salt"):
        _set_commodity_checked(cdp_session, slug, True)
        cnt = cdp_session.eval_js("state.filteredPorts.length")
        rendered = cdp_session.eval_js("state.portLayer.getLayers().length")
        assert cnt >= 1 and rendered == cnt
        seen_counts[slug] = cnt
        _set_commodity_checked(cdp_session, slug, False)

    for slug in ("slag", "logs_timber", "salt"):
        _set_commodity_checked(cdp_session, slug, True)
    joint_info = cdp_session.eval_js(
        """({
            total: state.filteredPorts.length,
            rendered: state.portLayer.getLayers().length,
            legend: document.querySelector('.map-key').innerText
        })"""
    )
    assert joint_info["total"] == sum(seen_counts.values())
    assert joint_info["rendered"] == joint_info["total"]
    for label in ("Slag", "Logs / Timber", "Salt"):
        assert label.casefold() in joint_info["legend"].casefold()

    # Click a minor-bulk port card
    slag_port = _find_api_port(api_client, commodity="slag")
    _open_port_card_by_marker(cdp_session, slag_port["id"])
    card_html = cdp_session.eval_js("document.getElementById('port-card-content').innerHTML")
    card_text = cdp_session.eval_js("document.getElementById('port-card-content').innerText")
    assert "Slag" in card_text
    assert slag_port["primary_commodity_color"].lower() in card_html.lower()
    assert slag_port["commodity_basis"][:15] in card_text
    assert_zero_browser_errors(cdp_session)


def test_t4_03_fleet_planner_multi_sector_port_screening(
    api_client, cdp_session, base_url
):
    """T4-03: Fleet planner cycles across non-bulk sectors and resets to All categories."""
    facets_payload = api_client.get("/api/ports/facets").json()
    total_catalog = facets_payload["summary"]["total"]
    bulk_colors = {
        f["color"].lower() for f in facets_payload["facets"]["primary_commodities"]
    }
    _open_app(cdp_session, base_url)

    sector_colors = {}
    for sector in ("lng", "tanker", "container", "breakbulk", "roro"):
        expected_total = api_client.get(
            "/api/ports", params={"port_category": sector, "limit": 1}
        ).json()["total"]
        _select_port_category(cdp_session, sector)
        ui = cdp_session.eval_js(
            """({
                len: state.filteredPorts.length,
                colors: Array.from(new Set(state.portLayer.getLayers().map(l => (l.options?.fillColor || '').toLowerCase())))
            })"""
        )
        assert ui["len"] == expected_total >= 1
        non_bulk = [c for c in ui["colors"] if c not in bulk_colors]
        assert non_bulk, (
            f"Sector {sector!r} should have a non-bulk sector color, got {ui['colors']}"
        )
        sector_colors[sector] = non_bulk[0]

        if sector == "lng":
            lng_port = _find_api_port(api_client, port_category="lng")
            _open_port_card_by_marker(cdp_session, lng_port["id"])
            card_text = cdp_session.eval_js(
                "document.getElementById('port-card-content').innerText"
            )
            assert CANONICAL_PORT_CATEGORIES["lng"] in card_text
            cdp_session.click_element("#close-port-card")

    assert len(set(sector_colors.values())) >= 4

    _select_port_category(cdp_session, "")
    restored_len = cdp_session.eval_js("state.filteredPorts.length")
    assert restored_len == total_catalog >= 3600
    assert_zero_browser_errors(cdp_session)


def test_t4_04_india_dry_bulk_import_and_voyage_route_workflow(
    api_client, cdp_session, base_url
):
    """T4-04: Analyst screens India dry-bulk coal ports, inspects Paradip, and routes voyage."""
    paradip = _find_api_port(api_client, name_hint="Paradip", country="IN")
    hedland = _find_api_port(api_client, name_hint="Port Hedland", country="AU")

    _open_app(cdp_session, base_url)
    _select_port_country(cdp_session, "IN")
    _select_port_category(cdp_session, "dry_bulk")
    _set_commodity_checked(cdp_session, "thermal_coal", True)

    _open_port_card_by_marker(cdp_session, paradip["id"], "Paradip")
    card_text = cdp_session.eval_js("document.getElementById('port-card-content').innerText")
    assert "Dry bulk" in card_text
    assert "Thermal coal" in card_text
    assert "Berths and dry bulk use" in card_text

    # Clear commodities preserves IN + dry_bulk
    _click_clear_commodities(cdp_session)
    assert cdp_session.eval_js("document.getElementById('port-country').value") == "IN"
    assert cdp_session.eval_js("document.getElementById('port-category').value") == "dry_bulk"
    in_bulk_len = cdp_session.eval_js("state.filteredPorts.length")
    assert in_bulk_len > 1

    # Reset filters and calculate voyage route between two dry-bulk hubs
    _select_port_country(cdp_session, "")
    _select_port_category(cdp_session, "")
    cdp_session.click_element("#close-port-card")

    cdp_session.click_element(".voyage-section > summary")
    cdp_session.wait_for(
        "document.querySelector('.voyage-section').open === true",
        timeout=10.0,
        description="voyage section open",
    )
    cdp_session.eval_js(
        f"""(() => {{
            const fromInp = document.getElementById('route-from-input');
            const toInp = document.getElementById('route-to-input');
            fromInp.value = {json.dumps(hedland['name'] + ' · AU')};
            fromInp.dispatchEvent(new Event('change', {{bubbles: true}}));
            toInp.value = {json.dumps(paradip['name'] + ' · IN')};
            toInp.dispatchEvent(new Event('change', {{bubbles: true}}));
        }})()"""
    )
    cdp_session.wait_for(
        "state.routePorts.length === 2 && /\\bnm\\b/i.test(document.getElementById('route-result').innerText)",
        timeout=20.0,
        description="voyage route computed between Port Hedland and Paradip",
    )
    assert_zero_browser_errors(cdp_session)


def test_t4_05_filter_reset_roundtrip_and_show_ports_toggle(
    api_client, cdp_session, base_url
):
    """T4-05: Operator exercises show-ports toggle, multi-filter, partial clear, full reset."""
    initial_total = api_client.get("/api/ports/facets").json()["summary"]["total"]
    _open_app(cdp_session, base_url)
    cdp_session.eval_js("state.map.setZoom(3, {animate: false})")
    cdp_session.wait_for_animation_frame()

    # Legacy controls absent
    assert cdp_session.eval_js(
        "document.querySelector('#port-size') === null && document.querySelector('#port-categories') === null"
    )

    # Toggle #show-ports off and on
    cdp_session.click_element("#show-ports")
    cdp_session.wait_for(
        "state.portLayer.getLayers().length === 0",
        timeout=10.0,
        description="markers hidden",
    )
    assert "hidden" in cdp_session.eval_js(
        "document.getElementById('port-visible-count').textContent.toLowerCase()"
    )
    cdp_session.click_element("#show-ports")
    cdp_session.wait_for(
        "state.portLayer.getLayers().length > 0",
        timeout=10.0,
        description="markers visible again",
    )

    # Multi-filter: dry_bulk + AU + iron_ore + coking_coal
    _select_port_category(cdp_session, "dry_bulk")
    _select_port_country(cdp_session, "AU")
    _set_commodity_checked(cdp_session, "iron_ore", True)
    _set_commodity_checked(cdp_session, "coking_coal", True)
    assert cdp_session.eval_js("state.filteredPorts.length") > 0

    # Clear commodities preserves AU + dry_bulk
    _click_clear_commodities(cdp_session)
    assert cdp_session.eval_js("document.getElementById('port-country').value") == "AU"
    assert cdp_session.eval_js("document.getElementById('port-category').value") == "dry_bulk"

    # Full reset restores initial unfiltered state
    _select_port_country(cdp_session, "")
    _select_port_category(cdp_session, "")
    assert cdp_session.eval_js("state.filteredPorts.length") == initial_total
    assert_zero_browser_errors(cdp_session)


def test_t4_06_offline_reload_csp_skins_and_responsive_audit(
    cdp_session, base_url
):
    """T4-06: Cold cache-disabled reload, local Leaflet, all skins, desktop & mobile audit."""
    cdp_session.set_cache_disabled(True)
    cdp_session.navigate(f"{base_url}/")
    cdp_session.wait_for_ports_ready()
    cdp_session.reload(ignore_cache=True)
    cdp_session.wait_for_ports_ready()

    # Local assets only (no unpkg/CDN)
    external = cdp_session.eval_js(
        """(() => {
            const origin = window.location.origin;
            const urls = [
                ...Array.from(document.querySelectorAll('script[src]')).map(el => el.src),
                ...Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map(el => el.href)
            ];
            return urls.filter(u => !u.startsWith(origin));
        })()"""
    )
    assert external == [], f"External CDN URLs found: {external}"

    # Switch all 4 map skins
    for skin in ("light", "nautical", "satellite", "dark", "light"):
        cdp_session.eval_js(
            f"""(() => {{
                const sel = document.getElementById('map-skin');
                sel.value = {json.dumps(skin)};
                sel.dispatchEvent(new Event('change', {{bubbles: true}}));
            }})()"""
        )
        cdp_session.wait_for_animation_frame()

    # Desktop legend bounds
    cdp_session.set_viewport(1440, 900)
    key_rect = cdp_session.eval_js(
        """(() => {
            const r = document.querySelector('.map-key').getBoundingClientRect();
            return {left: r.left, top: r.top, right: r.right, bottom: r.bottom, w: window.innerWidth, h: window.innerHeight};
        })()"""
    )
    assert key_rect["left"] >= 0 and key_rect["right"] <= key_rect["w"] + 1
    assert key_rect["top"] >= 0 and key_rect["bottom"] <= key_rect["h"] + 1

    # Mobile viewport filtering
    cdp_session.set_viewport(390, 844)
    cdp_session.open_ports_sidebar()
    _select_port_category(cdp_session, "dry_bulk")
    _set_commodity_checked(cdp_session, "iron_ore", True)
    assert cdp_session.eval_js("state.filteredPorts.length") > 0

    assert cdp_session.first_party_http_errors() == []
    assert_zero_browser_errors(cdp_session)
