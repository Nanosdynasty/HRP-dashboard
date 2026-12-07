"""Shared E2E fixtures, live-server management, and opaque-box validators."""
from __future__ import annotations

import math
import os
import re
import socket
import subprocess
import sys
import time
from pathlib import Path
from typing import Dict, Iterable, List, Optional, Tuple

import httpx
import pytest

from tests.e2e.cdp_client import CDPBrowserSession

REPO_ROOT = Path(__file__).resolve().parents[2]
CATALOG_PATH = REPO_ROOT / "data" / "port_dry_bulk_commodities.json"
BUILDER_SCRIPT_PATH = REPO_ROOT / "scripts" / "build_port_commodity_catalog.py"

HEX_COLOR_RE = re.compile(r"^#[0-9a-fA-F]{6}$")

CANONICAL_PORT_CATEGORIES: Dict[str, str] = {
    "dry_bulk": "Dry bulk",
    "container": "Container",
    "tanker": "Oil / Tanker",
    "lng": "LNG",
    "breakbulk": "General cargo / Breakbulk",
    "roro": "Ro-Ro",
}


def hex_to_rgb(hex_color: str) -> Tuple[int, int, int]:
    if not isinstance(hex_color, str) or not HEX_COLOR_RE.match(hex_color):
        raise AssertionError(f"Expected #rrggbb hex color, got {hex_color!r}")
    return (
        int(hex_color[1:3], 16),
        int(hex_color[3:5], 16),
        int(hex_color[5:7], 16),
    )


def rgb_distance(color_a: str, color_b: str) -> float:
    r1, g1, b1 = hex_to_rgb(color_a)
    r2, g2, b2 = hex_to_rgb(color_b)
    return math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2)


def assert_distinct_palette(
    items: Iterable[Dict[str, object]],
    *,
    min_pair_distance: float = 28.0,
    min_thermal_coking_distance: float = 60.0,
) -> Dict[str, str]:
    """Validate hex syntax, 100% uniqueness, and RGB separation across all items."""
    items_list = list(items)
    assert items_list, "Palette/primary_commodities list must be non-empty"
    color_by_id: Dict[str, str] = {}
    seen_hexes: Dict[str, str] = {}

    for item in items_list:
        cid = str(item.get("id") or "").strip()
        color = str(item.get("color") or "").strip()
        assert cid, f"Commodity facet item missing id: {item!r}"
        assert HEX_COLOR_RE.match(color), (
            f"Commodity {cid!r} has invalid hex color {color!r}"
        )
        normalized = color.lower()
        assert normalized not in seen_hexes, (
            f"Duplicate color {color!r} shared by {seen_hexes[normalized]!r} and {cid!r}"
        )
        seen_hexes[normalized] = cid
        color_by_id[cid] = normalized

    ids = list(color_by_id.keys())
    for i in range(len(ids)):
        for j in range(i + 1, len(ids)):
            a, b = ids[i], ids[j]
            dist = rgb_distance(color_by_id[a], color_by_id[b])
            assert dist >= min_pair_distance, (
                f"Colors for {a!r} ({color_by_id[a]}) and {b!r} ({color_by_id[b]}) "
                f"are too close: RGB distance {dist:.2f} < {min_pair_distance}"
            )

    if "thermal_coal" in color_by_id and "coking_coal" in color_by_id:
        tc_dist = rgb_distance(
            color_by_id["thermal_coal"], color_by_id["coking_coal"]
        )
        assert tc_dist >= min_thermal_coking_distance, (
            f"thermal_coal ({color_by_id['thermal_coal']}) and coking_coal "
            f"({color_by_id['coking_coal']}) must be sharply distinct: "
            f"RGB distance {tc_dist:.2f} < {min_thermal_coking_distance}"
        )

    return color_by_id


E2E_DIR = Path(__file__).resolve().parent


def pytest_collection_modifyitems(items: List[pytest.Item]) -> None:
    """Auto-apply `e2e` to tests/e2e/ items and `browser` to CDP tests."""
    for item in items:
        try:
            item_path = Path(str(item.fspath)).resolve()
        except Exception:
            item_path = None
        if item_path is not None and (item_path == E2E_DIR or E2E_DIR in item_path.parents):
            item.add_marker(pytest.mark.e2e)
        if "cdp_session" in getattr(item, "fixturenames", ()):
            item.add_marker(pytest.mark.browser)


def _find_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


def _wait_for_health(url: str, timeout: float = 45.0) -> None:
    deadline = time.monotonic() + timeout
    last_err: Optional[str] = None
    with httpx.Client(trust_env=False, timeout=5.0, follow_redirects=False) as client:
        while time.monotonic() < deadline:
            try:
                resp = client.get(f"{url}/api/health")
                if resp.status_code == 200:
                    facets_resp = client.get(f"{url}/api/ports/facets")
                    if facets_resp.status_code == 200:
                        return
                    raise RuntimeError(
                        f"Server at {url} returned HTTP {facets_resp.status_code} on "
                        f"/api/ports/facets (expected 200; verify APP_AUTH_ENABLED=false "
                        f"for unauthenticated E2E loopback access)."
                    )
                last_err = f"/api/health HTTP {resp.status_code}"
            except RuntimeError:
                raise
            except Exception as exc:
                last_err = str(exc)
            time.sleep(0.25)
    raise RuntimeError(
        f"Server at {url} did not become healthy within {timeout}s ({last_err})"
    )


@pytest.fixture(scope="session")
def base_url() -> str:
    """Resolve live server base URL or spawn an isolated uvicorn instance."""
    spawn = os.environ.get("E2E_SPAWN_SERVER", "").strip() == "1"
    if not spawn:
        url = os.environ.get("E2E_BASE_URL", "http://127.0.0.1:8000").rstrip("/")
        _wait_for_health(url, timeout=15.0)
        yield url
        return

    port = _find_free_port()
    url = f"http://127.0.0.1:{port}"
    env = os.environ.copy()
    env["APP_AUTH_ENABLED"] = "false"
    env["HRP_SSO_ENABLED"] = "false"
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
        _wait_for_health(url, timeout=60.0)
        yield url
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=8)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait(timeout=5)


@pytest.fixture(scope="session")
def api_client(base_url: str) -> httpx.Client:
    """HTTP client bypassing sandbox proxy for loopback requests."""
    with httpx.Client(base_url=base_url, trust_env=False, timeout=25.0) as client:
        yield client


@pytest.fixture(scope="module")
def _module_cdp_browser() -> CDPBrowserSession:
    session = CDPBrowserSession().start()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def cdp_session(_module_cdp_browser: CDPBrowserSession) -> CDPBrowserSession:
    """Provide a connected CDPBrowserSession with clean telemetry & desktop viewport."""
    _module_cdp_browser.reset_telemetry()
    _module_cdp_browser.set_viewport(1440, 900)
    return _module_cdp_browser


def assert_zero_browser_errors(
    session: CDPBrowserSession,
    *,
    allow_external_tile_failures: bool = True,
) -> None:
    """Assert 0 console errors, 0 JS exceptions, 0 HTTP >= 400, and 0 network failures."""
    console_errors = (
        session.non_tile_console_errors()
        if allow_external_tile_failures
        else list(session.telemetry.console_errors)
    )
    assert not console_errors, (
        f"Browser console errors detected: {console_errors}"
    )
    assert not session.telemetry.exceptions, (
        f"Uncaught browser JS exceptions detected: {session.telemetry.exceptions}"
    )
    http_errors = (
        session.non_tile_http_errors()
        if allow_external_tile_failures
        else list(session.telemetry.http_errors)
    )
    assert not http_errors, (
        f"HTTP >= 400 responses detected: {http_errors}"
    )
    failures = (
        session.non_tile_network_failures()
        if allow_external_tile_failures
        else [f for f in session.telemetry.network_failures if not f.get("canceled")]
    )
    assert not failures, f"Failed network requests detected: {failures}"
