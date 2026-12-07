"""Pure-Python Chrome/Edge DevTools Protocol (CDP) harness over WebSockets.

Zero Playwright dependency: launches headless Chrome or Edge, discovers the
browser DevTools WebSocket from DevToolsActivePort, attaches to a flattened page
session, collects console errors, uncaught JS exceptions, failed network
requests, and HTTP >= 400 responses, and provides deterministic DOM/Leaflet
helpers.
"""
from __future__ import annotations

import asyncio
import json
import os
import shutil
import subprocess
import tempfile
import threading
import time
import uuid
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse

import websockets


DEFAULT_BROWSER_CANDIDATES = (
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
)


def discover_browser_executable() -> str:
    """Locate Chrome or Edge executable via E2E_BROWSER_EXE or standard paths."""
    env_exe = os.environ.get("E2E_BROWSER_EXE", "").strip()
    if env_exe:
        if Path(env_exe).is_file():
            return env_exe
        resolved = shutil.which(env_exe)
        if resolved:
            return resolved
        raise FileNotFoundError(
            f"E2E_BROWSER_EXE={env_exe!r} does not point to an existing executable."
        )

    for candidate in DEFAULT_BROWSER_CANDIDATES:
        if Path(candidate).is_file():
            return candidate

    for cmd in ("chrome", "google-chrome", "msedge", "chromium"):
        resolved = shutil.which(cmd)
        if resolved:
            return resolved

    raise FileNotFoundError(
        "No Chromium/Chrome/Edge executable found. Checked E2E_BROWSER_EXE and: "
        + ", ".join(DEFAULT_BROWSER_CANDIDATES)
    )


def _is_loopback_url(url: str) -> bool:
    host = (urlparse(url).hostname or "").lower()
    return host in {"127.0.0.1", "localhost", "::1"}


TILE_HOSTS = (
    "arcgisonline.com",
    "openseamap.org",
    "basemaps.cartocdn.com",
)


def _is_tile_url(url: str) -> bool:
    host = (urlparse(url or "").hostname or "").lower()
    if not host:
        return False
    return any(host == h or host.endswith("." + h) for h in TILE_HOSTS)


class CDPError(RuntimeError):
    """Raised when a CDP command fails or times out."""


@dataclass
class CDPTelemetry:
    console_errors: List[Dict[str, Any]] = field(default_factory=list)
    exceptions: List[Dict[str, Any]] = field(default_factory=list)
    network_failures: List[Dict[str, Any]] = field(default_factory=list)
    http_errors: List[Dict[str, Any]] = field(default_factory=list)
    requests_by_id: Dict[str, Dict[str, Any]] = field(default_factory=dict)

    def clear(self) -> None:
        self.console_errors.clear()
        self.exceptions.clear()
        self.network_failures.clear()
        self.http_errors.clear()
        self.requests_by_id.clear()


class CDPBrowserSession:
    """Synchronous facade around an async CDP WebSocket client on a daemon loop."""

    def __init__(
        self,
        executable: Optional[str] = None,
        window_size: tuple[int, int] = (1440, 900),
        launch_timeout: float = 15.0,
    ) -> None:
        self.executable = executable or discover_browser_executable()
        self.window_size = window_size
        self.launch_timeout = launch_timeout

        base_tmp = os.environ.get("TEMP") or tempfile.gettempdir()
        self.profile_dir = Path(base_tmp) / f"teamwork_e2e_cdp_{uuid.uuid4().hex}"
        self.profile_dir.mkdir(parents=True, exist_ok=True)

        self.proc: Optional[subprocess.Popen[bytes]] = None
        self.ws_url: Optional[str] = None
        self.target_id: Optional[str] = None
        self.session_id: Optional[str] = None
        self.telemetry = CDPTelemetry()

        self._loop: Optional[asyncio.AbstractEventLoop] = None
        self._thread: Optional[threading.Thread] = None
        self._ws: Any = None
        self._reader_task: Optional[asyncio.Task[Any]] = None
        self._next_id = 0
        self._pending: Dict[int, asyncio.Future[Dict[str, Any]]] = {}
        self._load_event: Optional[asyncio.Event] = None
        self._closed = False

    def start(self) -> "CDPBrowserSession":
        w, h = self.window_size
        args = [
            self.executable,
            "--headless=new",
            "--disable-gpu",
            "--no-sandbox",
            "--no-first-run",
            "--no-default-browser-check",
            "--remote-debugging-port=0",
            "--proxy-bypass-list=127.0.0.1,localhost,[::1],<-loopback>",
            f"--window-size={w},{h}",
            f"--user-data-dir={self.profile_dir}",
        ]
        if os.environ.get("E2E_NO_PROXY_SERVER", "").strip() == "1":
            args.append("--no-proxy-server")
        args.append("about:blank")

        creationflags = 0
        if os.name == "nt":
            creationflags = getattr(subprocess, "CREATE_NO_WINDOW", 0)

        self.proc = subprocess.Popen(
            args,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            creationflags=creationflags,
        )

        active_port_file = self.profile_dir / "DevToolsActivePort"
        deadline = time.monotonic() + self.launch_timeout
        port_line = None
        path_line = None
        while time.monotonic() < deadline:
            if self.proc.poll() is not None:
                raise CDPError(
                    f"Browser exited prematurely with code {self.proc.returncode}"
                )
            if active_port_file.is_file():
                text = active_port_file.read_text(encoding="utf-8", errors="ignore").strip()
                lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
                if len(lines) >= 2 and lines[0].isdigit():
                    port_line, path_line = lines[0], lines[1]
                    break
            time.sleep(0.05)

        if not port_line or not path_line:
            self.close()
            raise CDPError(
                f"Timed out waiting for DevToolsActivePort in {self.profile_dir}"
            )

        self.ws_url = f"ws://127.0.0.1:{port_line}{path_line}"

        ready = threading.Event()
        loop_holder: Dict[str, Any] = {}

        def _run_loop() -> None:
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            self._loop = loop
            self._load_event = asyncio.Event()
            loop_holder["loop"] = loop
            ready.set()
            loop.run_forever()
            loop.close()

        self._thread = threading.Thread(target=_run_loop, name="cdp-loop", daemon=True)
        self._thread.start()
        ready.wait(timeout=5.0)

        self._run_coro(self._connect_and_attach(), timeout=self.launch_timeout)
        return self

    def _run_coro(self, coro: Any, timeout: float = 30.0) -> Any:
        if self._loop is None:
            raise CDPError("CDP event loop is not running.")
        fut = asyncio.run_coroutine_threadsafe(coro, self._loop)
        return fut.result(timeout=timeout)

    async def _connect_and_attach(self) -> None:
        assert self.ws_url is not None
        self._ws = await websockets.connect(
            self.ws_url,
            proxy=None,
            max_size=16 * 1024 * 1024,
        )
        self._reader_task = asyncio.create_task(self._reader_loop())

        targets_res = await self._send("Target.getTargets")
        page_target = next(
            (
                t
                for t in targets_res.get("targetInfos", [])
                if t.get("type") == "page"
            ),
            None,
        )
        if not page_target:
            created = await self._send("Target.createTarget", {"url": "about:blank"})
            self.target_id = created["targetId"]
        else:
            self.target_id = page_target["targetId"]

        attached = await self._send(
            "Target.attachToTarget",
            {"targetId": self.target_id, "flatten": True},
        )
        self.session_id = attached["sessionId"]

        await self._send("Page.enable", session_id=self.session_id)
        await self._send("Runtime.enable", session_id=self.session_id)
        await self._send("Log.enable", session_id=self.session_id)
        await self._send("Network.enable", session_id=self.session_id)
        await self._send("DOM.enable", session_id=self.session_id)

    async def _reader_loop(self) -> None:
        assert self._ws is not None
        try:
            async for raw in self._ws:
                msg = json.loads(raw)
                if "id" in msg:
                    fut = self._pending.pop(msg["id"], None)
                    if fut and not fut.done():
                        if "error" in msg:
                            err = msg["error"]
                            fut.set_exception(
                                CDPError(
                                    f"CDP error {err.get('code')}: {err.get('message')}"
                                )
                            )
                        else:
                            fut.set_result(msg.get("result", {}))
                else:
                    self._handle_event(msg)
        except asyncio.CancelledError:
            pass
        except Exception:
            # Connection closed; fail any pending commands cleanly
            for fut in list(self._pending.values()):
                if not fut.done():
                    fut.set_exception(CDPError("CDP WebSocket disconnected"))
            self._pending.clear()

    def _handle_event(self, msg: Dict[str, Any]) -> None:
        method = msg.get("method")
        params = msg.get("params") or {}
        if method == "Page.loadEventFired" and self._load_event is not None:
            self._load_event.set()
        elif method == "Runtime.consoleAPICalled":
            if params.get("type") == "error":
                args = [
                    a.get("value") if "value" in a else a.get("description", "")
                    for a in params.get("args", [])
                ]
                self.telemetry.console_errors.append(
                    {
                        "type": params.get("type"),
                        "text": " ".join(str(x) for x in args if x is not None),
                        "timestamp": params.get("timestamp"),
                    }
                )
        elif method == "Log.entryAdded":
            entry = params.get("entry") or {}
            if entry.get("level") == "error":
                self.telemetry.console_errors.append(
                    {
                        "type": "log_error",
                        "source": entry.get("source", ""),
                        "url": entry.get("url", ""),
                        "text": entry.get("text", ""),
                        "timestamp": entry.get("timestamp"),
                    }
                )
        elif method == "Runtime.exceptionThrown":
            details = params.get("exceptionDetails") or {}
            exc = details.get("exception") or {}
            self.telemetry.exceptions.append(
                {
                    "text": details.get("text", ""),
                    "description": exc.get("description", ""),
                    "url": details.get("url", ""),
                    "line": details.get("lineNumber"),
                    "column": details.get("columnNumber"),
                }
            )
        elif method == "Network.requestWillBeSent":
            req_id = params.get("requestId")
            req = params.get("request") or {}
            if req_id:
                self.telemetry.requests_by_id[req_id] = {
                    "url": req.get("url", ""),
                    "method": req.get("method", "GET"),
                    "type": params.get("type", ""),
                }
        elif method == "Network.loadingFailed":
            req_id = params.get("requestId", "")
            req_info = self.telemetry.requests_by_id.get(req_id, {})
            self.telemetry.network_failures.append(
                {
                    "requestId": req_id,
                    "url": req_info.get("url", ""),
                    "type": params.get("type") or req_info.get("type", ""),
                    "errorText": params.get("errorText", ""),
                    "canceled": bool(params.get("canceled", False)),
                }
            )
        elif method == "Network.responseReceived":
            resp = params.get("response") or {}
            status = int(resp.get("status", 0) or 0)
            if status >= 400:
                self.telemetry.http_errors.append(
                    {
                        "requestId": params.get("requestId", ""),
                        "status": status,
                        "url": resp.get("url", ""),
                        "type": params.get("type", ""),
                    }
                )

    async def _send(
        self,
        method: str,
        params: Optional[Dict[str, Any]] = None,
        session_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        if self._ws is None:
            raise CDPError("CDP WebSocket is not connected.")
        self._next_id += 1
        cmd_id = self._next_id
        payload: Dict[str, Any] = {"id": cmd_id, "method": method}
        if params:
            payload["params"] = params
        if session_id:
            payload["sessionId"] = session_id
        assert self._loop is not None
        fut: asyncio.Future[Dict[str, Any]] = self._loop.create_future()
        self._pending[cmd_id] = fut
        await self._ws.send(json.dumps(payload))
        return await fut

    def call(
        self,
        method: str,
        params: Optional[Dict[str, Any]] = None,
        *,
        browser_level: bool = False,
        timeout: float = 20.0,
    ) -> Dict[str, Any]:
        sid = None if browser_level else self.session_id
        return self._run_coro(
            self._send(method, params, session_id=sid),
            timeout=timeout,
        )

    def reset_telemetry(self) -> None:
        self.telemetry.clear()

    def set_cache_disabled(self, disabled: bool = True) -> None:
        self.call("Network.setCacheDisabled", {"cacheDisabled": disabled})

    def navigate(
        self,
        url: str,
        *,
        wait_load: bool = True,
        timeout: float = 25.0,
        reset_telemetry: bool = True,
    ) -> None:
        if reset_telemetry:
            self.reset_telemetry()
        if self._load_event is not None and self._loop is not None:
            self._loop.call_soon_threadsafe(self._load_event.clear)

        res = self.call("Page.navigate", {"url": url}, timeout=timeout)
        if res.get("errorText"):
            raise CDPError(f"Navigation to {url} failed: {res['errorText']}")
        if wait_load and self._load_event is not None:
            try:
                self._run_coro(
                    asyncio.wait_for(self._load_event.wait(), timeout=timeout),
                    timeout=timeout + 2.0,
                )
            except asyncio.TimeoutError as exc:
                raise CDPError(f"Timed out waiting for loadEventFired on {url}") from exc

    def reload(self, *, ignore_cache: bool = True, timeout: float = 25.0) -> None:
        if self._load_event is not None and self._loop is not None:
            self._loop.call_soon_threadsafe(self._load_event.clear)
        self.call("Page.reload", {"ignoreCache": ignore_cache}, timeout=timeout)
        if self._load_event is not None:
            self._run_coro(
                asyncio.wait_for(self._load_event.wait(), timeout=timeout),
                timeout=timeout + 2.0,
            )

    def eval_js(
        self,
        expression: str,
        *,
        await_promise: bool = True,
        timeout: float = 20.0,
    ) -> Any:
        try:
            res = self.call(
                "Runtime.evaluate",
                {
                    "expression": expression,
                    "returnByValue": True,
                    "awaitPromise": await_promise,
                },
                timeout=timeout,
            )
        except CDPError as exc:
            if "Object reference chain is too long" in str(exc):
                return None
            raise
        if "exceptionDetails" in res:
            details = res["exceptionDetails"]
            exc = details.get("exception") or {}
            raise CDPError(
                f"JS exception in eval_js: {details.get('text')} "
                f"{exc.get('description', '')}".strip()
            )
        return res.get("result", {}).get("value")

    def wait_for(
        self,
        js_expr: str,
        *,
        timeout: float = 20.0,
        poll_interval: float = 0.1,
        description: Optional[str] = None,
    ) -> Any:
        deadline = time.monotonic() + timeout
        last_val = None
        last_err = None
        while time.monotonic() < deadline:
            try:
                last_val = self.eval_js(f"Boolean({js_expr})")
                if last_val:
                    return last_val
            except CDPError as exc:
                last_err = str(exc)
            time.sleep(poll_interval)
        msg = f"Timed out after {timeout}s waiting for: {description or js_expr}"
        if last_err:
            msg += f" (last error: {last_err})"
        raise TimeoutError(msg)

    def wait_for_animation_frame(self) -> None:
        self.eval_js(
            "new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))",
            await_promise=True,
        )

    def open_ports_sidebar(self) -> None:
        """Open details[data-mode='ports'] so child controls lose inertness."""
        exists = self.eval_js('Boolean(document.querySelector(\'details[data-mode="ports"] > summary\'))')
        if not exists:
            raise AssertionError("Ports sidebar section details[data-mode='ports'] > summary not found.")
        is_open = self.eval_js('document.querySelector(\'details[data-mode="ports"]\').open === true')
        if not is_open:
            self.click_element('details[data-mode="ports"] > summary')
        self.wait_for(
            """(() => {
                const sec = document.querySelector('details[data-mode="ports"]');
                if (!sec || !sec.open) return false;
                const body = sec.querySelector('.section-body');
                return !body || body.inert === false;
            })()""",
            timeout=10.0,
            description="Ports sidebar open and non-inert",
        )

    def wait_for_ports_ready(self, timeout: float = 25.0) -> None:
        """Ensure Leaflet loaded, map initialized, ports populated, loading hidden."""
        has_leaflet = self.eval_js('typeof L !== "undefined"')
        if not has_leaflet:
            cdn_fails = [
                f for f in self.telemetry.network_failures
                if "leaflet" in (f.get("url") or "").lower()
            ]
            raise AssertionError(
                "Leaflet global `L` is undefined in the browser! "
                "If running offline/sandboxed, verify Leaflet is vendored locally under "
                "static/vendor/leaflet/ instead of unpkg.com. "
                f"Leaflet network failures: {cdn_fails}; exceptions: {self.telemetry.exceptions}"
            )
        self.wait_for(
            """(() => {
                const ind = document.getElementById("loading-indicator");
                return typeof state !== "undefined"
                    && Boolean(state.map)
                    && Boolean(state.portLayer)
                    && Array.isArray(state.ports)
                    && state.ports.length > 0
                    && (!ind || ind.hidden === true);
            })()""",
            timeout=timeout,
            description="state.map initialized, state.ports loaded, and loading indicator hidden",
        )
        self.wait_for_animation_frame()

    def click_element(self, selector: str) -> None:
        rect = self.eval_js(
            f"""(() => {{
                const el = document.querySelector({json.dumps(selector)});
                if (!el) return null;
                el.scrollIntoView({{block: 'center', inline: 'center'}});
                const r = el.getBoundingClientRect();
                return {{left: r.left, top: r.top, width: r.width, height: r.height}};
            }})()"""
        )
        if not rect:
            raise AssertionError(f"Element not found for click: {selector}")
        if rect["width"] <= 0 or rect["height"] <= 0:
            # Fallback to DOM click if zero-sized or clipped
            self.eval_js(f"document.querySelector({json.dumps(selector)}).click()")
            return
        x = rect["left"] + rect["width"] / 2.0
        y = rect["top"] + rect["height"] / 2.0
        self.dispatch_mouse_click(x, y)

    def dispatch_mouse_click(self, x: float, y: float) -> None:
        for ev_type, buttons, click_count in (
            ("mouseMoved", 0, 0),
            ("mousePressed", 1, 1),
            ("mouseReleased", 0, 1),
        ):
            params: Dict[str, Any] = {
                "type": ev_type,
                "x": x,
                "y": y,
                "buttons": buttons,
            }
            if ev_type in ("mousePressed", "mouseReleased"):
                params["button"] = "left"
                params["clickCount"] = click_count
            self.call("Input.dispatchMouseEvent", params)

    def click_port_marker(self, port_id: str, *, zoom: int = 12) -> Dict[str, Any]:
        """Center map on port_id, compute container point, dispatch real CDP click."""
        coords = self.eval_js(
            f"""(() => {{
                const pid = {json.dumps(port_id)};
                const port = (state.filteredPorts || []).find(p => p.id === pid)
                    || (state.ports || []).find(p => p.id === pid);
                if (!port) return null;
                state.map.setView([Number(port.lat), Number(port.lon)], {int(zoom)}, {{animate: false}});
                return {{id: port.id, name: port.name, lat: Number(port.lat), lon: Number(port.lon)}};
            }})()"""
        )
        if not coords:
            raise AssertionError(f"Port {port_id!r} not found in state.filteredPorts / state.ports")
        self.wait_for_animation_frame()
        pt = self.eval_js(
            f"""(() => {{
                const mapEl = document.getElementById("map");
                const rect = mapEl.getBoundingClientRect();
                const cp = state.map.latLngToContainerPoint([{coords['lat']}, {coords['lon']}]);
                return {{x: rect.left + cp.x, y: rect.top + cp.y}};
            }})()"""
        )
        self.dispatch_mouse_click(pt["x"], pt["y"])
        self.wait_for_animation_frame()
        return coords

    def set_viewport(self, width: int, height: int) -> None:
        self.call(
            "Emulation.setDeviceMetricsOverride",
            {
                "width": width,
                "height": height,
                "deviceScaleFactor": 1,
                "mobile": width <= 760,
            },
        )
        self.wait_for_animation_frame()

    def first_party_http_errors(self) -> List[Dict[str, Any]]:
        return [e for e in self.telemetry.http_errors if _is_loopback_url(e.get("url", ""))]

    def non_tile_http_errors(self) -> List[Dict[str, Any]]:
        return [
            e
            for e in self.telemetry.http_errors
            if not _is_tile_url(e.get("url", ""))
        ]

    def non_tile_console_errors(self) -> List[Dict[str, Any]]:
        return [
            e
            for e in self.telemetry.console_errors
            if not (e.get("url") and _is_tile_url(e.get("url", "")))
        ]

    def first_party_network_failures(self) -> List[Dict[str, Any]]:
        return [
            f
            for f in self.telemetry.network_failures
            if not f.get("canceled") and _is_loopback_url(f.get("url", ""))
        ]

    def non_tile_network_failures(self) -> List[Dict[str, Any]]:
        out = []
        for f in self.telemetry.network_failures:
            if f.get("canceled"):
                continue
            if _is_tile_url(f.get("url", "")):
                continue
            out.append(f)
        return out

    def close(self) -> None:
        if self._closed:
            return
        self._closed = True
        try:
            if self._ws is not None and self._loop is not None and self._loop.is_running():
                try:
                    self._run_coro(self._send("Browser.close"), timeout=5.0)
                except Exception:
                    pass
                try:
                    if self._reader_task is not None:
                        self._loop.call_soon_threadsafe(self._reader_task.cancel)
                    self._run_coro(self._ws.close(), timeout=3.0)
                except Exception:
                    pass
        finally:
            if self._loop is not None and self._loop.is_running():
                self._loop.call_soon_threadsafe(self._loop.stop)
            if self._thread is not None:
                self._thread.join(timeout=3.0)
            if self.proc is not None:
                try:
                    self.proc.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    self.proc.kill()
                    self.proc.wait(timeout=3)
            shutil.rmtree(self.profile_dir, ignore_errors=True)
