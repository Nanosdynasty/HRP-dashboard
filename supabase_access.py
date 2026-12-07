"""Invitation-only Microsoft/Google sign-in for the stateless HRP deployment.

Supabase Auth performs the provider OAuth exchange. HRP issues its own opaque
cookie only after fetching the verified Supabase user and resolving the exact
provider identity against a private invitation/account record.
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import html
import json
import logging
import os
import secrets
import time
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode, urlparse

import httpx
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from starlette.responses import HTMLResponse, JSONResponse, RedirectResponse

from access_control import AUTOMATION_POSTS, COOKIE, SESSION_SECONDS, email_label
from section_permissions import SECTIONS, SHELL_ASSETS, can, requirements
from supabase_api_key import privileged_headers, privileged_key


log = logging.getLogger("cloud_access")
FLOW_COOKIE = "hrp_cloud_flow"
PROVIDERS = {"microsoft": "azure", "google": "google"}
ACTIVE_SECTIONS = {key: label for key, label in SECTIONS.items() if key not in {"live_ais", "port_activity"}}


def _b64(value: bytes) -> str:
    return base64.urlsafe_b64encode(value).decode("ascii").rstrip("=")


def _unb64(value: str) -> bytes:
    return base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))


def _digest(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _page(title: str, body: str, status: int = 200) -> HTMLResponse:
    return HTMLResponse(
        "<!doctype html><html lang='en'><head><meta charset='utf-8'>"
        "<meta name='viewport' content='width=device-width,initial-scale=1'>"
        "<title>" + html.escape(title) + " · Howe Robinson</title>"
        "<link rel='stylesheet' href='/static/auth/auth.css'></head><body>"
        "<main class='auth-card'><img src='/static/img/howe-robinson-logo.svg' alt='Howe Robinson Partners'>"
        "<h1>" + html.escape(title) + "</h1>" + body + "</main></body></html>",
        status_code=status,
        headers={"Cache-Control": "no-store"},
    )


class InviteInput(BaseModel):
    email: str
    provider: str


class DecisionInput(BaseModel):
    status: str
    permissions: dict[str, str]


class CloudAccess:
    def __init__(self, client: httpx.Client | None = None):
        self.url = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
        self.publishable_key = os.getenv("SUPABASE_PUBLISHABLE_KEY", "").strip()
        self.service_key = privileged_key()
        self.base_url = os.getenv("AUTH_BASE_URL", "").strip().rstrip("/")
        self.flow_secret = os.getenv("AUTH_FLOW_SECRET", "").encode("utf-8")
        self.csrf_secret = os.getenv("AUTH_CSRF_SECRET", "").encode("utf-8")
        configured_providers = os.getenv("HRP_AUTH_PROVIDERS", "microsoft,google")
        self.enabled_providers = {
            provider.strip().lower() for provider in configured_providers.split(",")
            if provider.strip().lower() in PROVIDERS
        }
        self.client = client or httpx.Client(timeout=20)
        parsed = urlparse(self.base_url)
        self.configured = bool(
            self.url.startswith("https://") and self.publishable_key and self.service_key
            and parsed.scheme == "https" and parsed.netloc and not parsed.path
            and len(self.flow_secret) >= 32 and len(self.csrf_secret) >= 32
            and bool(self.enabled_providers)
        )

    def _service_headers(self) -> dict[str, str]:
        return {**privileged_headers(self.service_key), "Content-Type": "application/json"}

    def _public_headers(self, access_token: str = "") -> dict[str, str]:
        result = {"apikey": self.publishable_key, "Content-Type": "application/json"}
        if access_token:
            result["Authorization"] = "Bearer " + access_token
        return result

    def _rpc(self, name: str, payload: dict):
        response = self.client.post(self.url + "/rest/v1/rpc/" + name,
                                    headers=self._service_headers(), json=payload)
        response.raise_for_status()
        return response.json()

    def _rows(self, table: str, **params) -> list[dict]:
        response = self.client.get(self.url + "/rest/v1/" + table,
                                   headers=self._service_headers(), params=params)
        response.raise_for_status()
        return response.json()

    def _flow_value(self, provider: str, state: str, verifier: str) -> str:
        body = _b64(json.dumps({"provider": provider, "state": state,
                                "verifier": verifier, "created": int(time.time())},
                               separators=(",", ":")).encode("utf-8"))
        signature = _b64(hmac.new(self.flow_secret, body.encode("ascii"), hashlib.sha256).digest())
        return body + "." + signature

    def _consume_flow(self, value: str, state: str) -> dict:
        try:
            body, signature = value.split(".", 1)
            expected = _b64(hmac.new(self.flow_secret, body.encode("ascii"), hashlib.sha256).digest())
            if not hmac.compare_digest(signature, expected):
                raise ValueError("Bad flow signature")
            flow = json.loads(_unb64(body))
            if not hmac.compare_digest(flow["state"], state) or not 0 <= time.time() - flow["created"] <= 600:
                raise ValueError("Expired flow")
            if flow["provider"] not in PROVIDERS:
                raise ValueError("Unknown provider")
            return flow
        except (KeyError, ValueError, TypeError, json.JSONDecodeError) as exc:
            raise ValueError("Sign-in verification expired") from exc

    def _csrf(self, token: str) -> str:
        return hmac.new(self.csrf_secret, token.encode("ascii"), hashlib.sha256).hexdigest()

    def current(self, request: Request, touch: bool = True) -> dict | None:
        token = request.cookies.get(COOKIE, "")
        if not token or not self.configured:
            return None
        context = self._rpc("hrp_session_context", {"p_token_hash": _digest(token), "p_touch": touch})
        if not context:
            return None
        csrf = self._csrf(token)
        if not hmac.compare_digest(context.pop("csrf_hash"), _digest(csrf)):
            return None
        if context.get("role") == "admin":
            context["permissions"] = dict.fromkeys(ACTIVE_SECTIONS, "edit")
        context["csrf"] = csrf
        context["authenticated"] = context.get("status") == "approved"
        context["enabled"] = True
        return context

    def _new_session(self, account_id: str) -> tuple[str, str]:
        token = secrets.token_urlsafe(48)
        csrf = self._csrf(token)
        expiry = (datetime.now(timezone.utc) + timedelta(seconds=SESSION_SECONDS)).isoformat()
        response = self.client.post(
            self.url + "/rest/v1/hrp_sessions",
            headers={**self._service_headers(), "Prefer": "return=minimal"},
            json={"token_hash": _digest(token), "account_id": account_id,
                  "csrf_hash": _digest(csrf), "expires_at": expiry},
        )
        response.raise_for_status()
        return token, csrf

    def _revoke(self, token: str) -> None:
        if not token:
            return
        response = self.client.patch(
            self.url + "/rest/v1/hrp_sessions",
            headers=self._service_headers(),
            params={"token_hash": "eq." + _digest(token), "revoked_at": "is.null"},
            json={"revoked_at": _now()},
        )
        response.raise_for_status()

    def _verified_user(self, access_token: str, provider: str) -> tuple[dict, str, str]:
        response = self.client.get(self.url + "/auth/v1/user",
                                   headers=self._public_headers(access_token))
        response.raise_for_status()
        user = response.json()
        if not user.get("email_confirmed_at") and not user.get("confirmed_at"):
            raise ValueError("Email identity is not confirmed")
        matching = [identity for identity in user.get("identities", [])
                    if identity.get("provider") == PROVIDERS[provider]]
        if len(matching) != 1:
            raise ValueError("Requested provider identity is unavailable")
        identity = matching[0]
        identity_data = identity.get("identity_data") or {}
        if identity_data.get("email_verified") is False:
            raise ValueError("Provider email is unverified")
        subject = str(identity.get("provider_id") or identity_data.get("provider_id")
                      or identity_data.get("sub") or "")
        if not subject:
            raise ValueError("Provider subject is unavailable")
        email = email_label(str(identity_data.get("email") or user.get("email") or ""))
        return user, subject, email

    def router(self) -> APIRouter:
        router = APIRouter()

        @router.get("/auth/login")
        async def login():
            if not self.configured:
                return _page("Sign-in setup in progress", "<p>Private access is not available yet.</p>", 503)
            links = "".join(
                f"<a class='button{' secondary' if provider == 'google' else ''}' "
                f"href='/auth/start/{provider}'>Continue with {provider.title()}</a>"
                for provider in ("microsoft", "google") if provider in self.enabled_providers
            )
            return _page("Sign in", "<p>Access is by invitation and owner confirmation.</p>"
                         "<div class='landing-actions'>" + links + "</div>")

        @router.get("/auth/start/{provider}")
        async def start(provider: str):
            if not self.configured:
                raise HTTPException(503, "Sign-in is not configured")
            if provider not in self.enabled_providers:
                raise HTTPException(404, "Unknown sign-in provider")
            state = secrets.token_urlsafe(32)
            verifier = secrets.token_urlsafe(48)
            challenge = _b64(hashlib.sha256(verifier.encode("ascii")).digest())
            redirect_to = self.base_url + "/auth/callback?state=" + state
            params = {"provider": PROVIDERS[provider], "redirect_to": redirect_to,
                      "code_challenge": challenge, "code_challenge_method": "s256"}
            if provider == "microsoft":
                params["scopes"] = "email"
            response = RedirectResponse(self.url + "/auth/v1/authorize?" + urlencode(params), 303)
            response.set_cookie(FLOW_COOKIE, self._flow_value(provider, state, verifier),
                                max_age=600, httponly=True, secure=True, samesite="lax", path="/auth")
            response.headers["Cache-Control"] = "no-store"
            return response

        @router.get("/auth/callback")
        async def callback(request: Request):
            response = None
            stage = "request"
            try:
                if not self.configured or request.query_params.get("error") or not request.query_params.get("code"):
                    raise ValueError("Sign-in did not complete")
                stage = "flow"
                flow = self._consume_flow(request.cookies.get(FLOW_COOKIE, ""),
                                          request.query_params.get("state", ""))
                stage = "token_exchange"
                exchange = self.client.post(
                    self.url + "/auth/v1/token?grant_type=pkce",
                    headers=self._public_headers(),
                    json={"auth_code": request.query_params["code"], "code_verifier": flow["verifier"]},
                )
                exchange.raise_for_status()
                access_token = exchange.json()["access_token"]
                stage = "identity"
                user, subject, email = self._verified_user(access_token, flow["provider"])
                stage = "account"
                account_id = self._rpc("hrp_record_identity", {
                    "p_auth_user_id": user["id"], "p_provider": flow["provider"],
                    "p_issuer": self.url + "/auth/v1/" + flow["provider"],
                    "p_subject": subject, "p_email": email,
                    "p_display_name": str(user.get("user_metadata", {}).get("full_name") or email),
                })
                if account_id is None:
                    response = _page("Invitation required", "<p>This verified account has not been invited. Ask the owner to invite this email and sign-in provider.</p>", 403)
                else:
                    stage = "session"
                    token, _ = self._new_session(account_id)
                    rows = self._rows("hrp_accounts", id="eq." + account_id, select="state")
                    destination = "/" if rows and rows[0]["state"] == "approved" else "/auth/status"
                    response = RedirectResponse(destination, 303)
                    response.set_cookie(COOKIE, token, max_age=SESSION_SECONDS,
                                        httponly=True, secure=True, samesite="lax", path="/")
            except (ValueError, KeyError, httpx.HTTPError) as exc:
                log.warning("Cloud sign-in failed at %s: %s", stage, type(exc).__name__)
                response = _page("Sign-in could not be completed",
                                 "<p>The verification expired or was denied. Start again from the sign-in page.</p>"
                                 "<a class='button' href='/auth/login'>Try again</a>", 400)
            response.delete_cookie(FLOW_COOKIE, path="/auth")
            response.headers["Cache-Control"] = "no-store"
            return response

        @router.get("/auth/status")
        async def status(request: Request):
            try:
                user = self.current(request, touch=False)
            except (httpx.HTTPError, ValueError, KeyError):
                return _page("Access service unavailable", "<p>Try again when the private access service responds.</p>", 503)
            if not user:
                return RedirectResponse("/auth/login", 303)
            if user["status"] == "approved":
                return RedirectResponse("/", 303)
            return _page("Awaiting owner confirmation",
                         "<p>Your Microsoft or Google identity was verified. The owner must confirm this exact identity and assign sections before dashboard access starts.</p>"
                         "<p>Account: " + html.escape(user["email"]) + " · Provider: "
                         + html.escape(user["provider"]) + "</p>")

        @router.get("/api/auth/me")
        async def me(request: Request):
            try:
                user = self.current(request)
            except (httpx.HTTPError, ValueError, KeyError) as exc:
                raise HTTPException(503, "Access service unavailable") from exc
            if not user:
                raise HTTPException(401, "Sign-in required")
            return JSONResponse(user, headers={"Cache-Control": "no-store"})

        @router.post("/auth/logout")
        async def logout(request: Request):
            self._revoke(request.cookies.get(COOKIE, ""))
            response = JSONResponse({"ok": True}, headers={"Cache-Control": "no-store"})
            response.delete_cookie(COOKIE, path="/")
            return response

        @router.get("/auth/access-requests")
        async def access_page(request: Request):
            self.require_owner(request)
            providers = [provider for provider in ("microsoft", "google")
                         if provider in self.enabled_providers]
            provider_options = "".join(
                f"<option value='{provider}'>{provider.title()}</option>"
                for provider in providers
            )
            provider_label = " or ".join(provider.title() for provider in providers)
            return _page("Access requests",
                         "<p>Invite a " + provider_label + " account, then confirm its verified identity and assign sections after its first sign-in.</p>"
                         "<form id='cloud-invite'><label>Email <input type='email' name='email' required></label>"
                         "<label>Sign-in provider <select name='provider'>" + provider_options
                         + "</select></label><button>Send invitation</button></form>"
                         "<p id='cloud-message' role='status'></p><section id='cloud-requests'></section>"
                         "<script src='/static/auth/cloud-admin.js' defer></script>")

        @router.get("/api/admin/access")
        async def listing(request: Request):
            self.require_owner(request)
            accounts = self._rows("hrp_accounts", select="id,email,display_name,provider,issuer,subject,state,is_owner,created_at,identity_confirmed_at", order="created_at.desc")
            grants = self._rows("hrp_section_grants", select="account_id,section,access_level")
            invitations = self._rows("hrp_invitations", select="id,email,provider,state,created_at", order="created_at.desc")
            audit = self._rows("hrp_access_audit", select="occurred_at,action,actor_account_id,target_account_id,detail", order="occurred_at.desc", limit="100")
            by_account: dict[str, dict] = {}
            for row in grants:
                by_account.setdefault(row["account_id"], {})[row["section"]] = row["access_level"]
            for row in accounts:
                row["name"] = row.pop("display_name")
                row["permissions"] = dict.fromkeys(ACTIVE_SECTIONS, "edit") if row["is_owner"] else by_account.get(row["id"], {})
            return {"accounts": accounts, "invitations": invitations, "audit": audit,
                    "sections": ACTIVE_SECTIONS, "pending_count": sum(a["state"] == "pending" for a in accounts)}

        @router.post("/api/admin/access/invitations")
        async def invite(request: Request, body: InviteInput):
            owner = self.require_owner(request)
            if body.provider not in self.enabled_providers:
                raise HTTPException(400, "Choose an enabled sign-in provider")
            try:
                address = email_label(body.email)
            except ValueError as exc:
                raise HTTPException(400, str(exc)) from exc
            response = self.client.post(self.url + "/rest/v1/hrp_invitations",
                                        headers={**self._service_headers(), "Prefer": "return=minimal"},
                                        json={"email": address, "provider": body.provider,
                                              "created_by": owner["id"]})
            if response.status_code == 409:
                raise HTTPException(409, "This provider and email are already invited")
            response.raise_for_status()
            return {"ok": True}

        @router.post("/api/admin/access/accounts/{account_id}")
        async def decide(request: Request, account_id: str, body: DecisionInput):
            owner = self.require_owner(request)
            if body.status not in {"approved", "rejected", "revoked"}:
                raise HTTPException(400, "Choose approved, rejected or revoked")
            if any(section not in ACTIVE_SECTIONS or level not in {"view", "edit"}
                   for section, level in body.permissions.items()):
                raise HTTPException(400, "Invalid section permission")
            self._rpc("hrp_set_access", {"p_actor": owner["id"], "p_target": account_id,
                                         "p_state": body.status, "p_grants": body.permissions})
            return {"ok": True}

        return router

    def require_owner(self, request: Request) -> dict:
        user = self.current(request)
        if not user or user["role"] != "admin" or user["status"] != "approved":
            raise HTTPException(403, "Owner access required")
        return user

    async def gate(self, app, scope, receive, send):
        if scope["type"] not in {"http", "websocket"}:
            return await app(scope, receive, send)
        request = Request({**scope, "type": "http"})
        path, method = scope["path"], scope.get("method", "GET")
        public = {"/api/health", "/auth/login", "/auth/callback", "/auth/status",
                  "/api/auth/me", "/static/auth/auth.css", "/static/img/howe-robinson-logo.svg"}
        if scope["type"] == "websocket":
            await send({"type": "websocket.close", "code": 4403})
            return
        if path in public or (path.startswith("/auth/start/") and method == "GET"):
            return await app(scope, receive, send)
        if not self.configured:
            return await JSONResponse({"detail": "Private sign-in is not configured"}, 503)(scope, receive, send)
        automation_token = os.getenv("APP_ADMIN_TOKEN", "").strip()
        cron_secret = os.getenv("CRON_SECRET", "").strip()
        auth_header = request.headers.get("authorization", "")
        cron_authorized = (
            path == "/api/cron/berthing-refresh"
            and method in {"GET", "POST"}
            and not request.headers.get("origin")
            and not request.cookies.get(COOKIE)
            and (
                (cron_secret and hmac.compare_digest(auth_header, f"Bearer {cron_secret}"))
                or (automation_token and hmac.compare_digest(request.headers.get("X-Admin-Token", ""), automation_token))
            )
        )
        if cron_authorized or (method == "POST" and path in AUTOMATION_POSTS and automation_token
            and not request.headers.get("origin") and not request.cookies.get(COOKIE)
            and hmac.compare_digest(request.headers.get("X-Admin-Token", ""), automation_token)):
            scope["automation_authorized"] = True
            return await app(scope, receive, send)
        try:
            user = self.current(request)
        except (httpx.HTTPError, ValueError, KeyError):
            return await JSONResponse({"detail": "Access service unavailable"}, 503)(scope, receive, send)
        if not user:
            return await RedirectResponse("/auth/login", 303)(scope, receive, send) if path == "/" else await JSONResponse({"detail": "Sign-in required"}, 401)(scope, receive, send)
        if path == "/auth/logout":
            pass
        elif user["status"] != "approved":
            return await RedirectResponse("/auth/status", 303)(scope, receive, send) if path == "/" else await JSONResponse({"detail": "Owner confirmation required"}, 403)(scope, receive, send)
        elif path.startswith("/api/ais/") or path.startswith("/api/vessel/") or path.startswith("/api/port-activity/"):
            return await JSONResponse({"detail": "AIS is excluded from this deployment"}, 404)(scope, receive, send)
        elif path.startswith("/api/admin/") or path == "/auth/access-requests" or path == "/static/auth/cloud-admin.js":
            if user["role"] != "admin":
                return await JSONResponse({"detail": "Owner access required"}, 403)(scope, receive, send)
        elif path in {"/", "/api/trackers", "/api/selectors/ports"} or path in SHELL_ASSETS:
            pass
        else:
            policy = requirements(path, method, request.query_params)
            if not policy or any(section not in ACTIVE_SECTIONS or not can(user, section, policy[1]) for section in policy[0]):
                return await JSONResponse({"detail": "This section or operation is not permitted"}, 403)(scope, receive, send)
            scope["section_edit_authorized"] = policy[1]
        if method not in {"GET", "HEAD", "OPTIONS"}:
            if not hmac.compare_digest(request.headers.get("X-CSRF-Token", ""), user["csrf"]):
                return await JSONResponse({"detail": "Request verification failed"}, 403)(scope, receive, send)
            if request.headers.get("origin") and request.headers["origin"] != self.base_url:
                return await JSONResponse({"detail": "Request origin is invalid"}, 403)(scope, receive, send)
        scope["auth_user"] = user
        async def no_cache(message):
            if message["type"] == "http.response.start":
                headers = [(key, value) for key, value in message.get("headers", []) if key.lower() != b"cache-control"]
                message["headers"] = headers + [(b"cache-control", b"no-store")]
            await send(message)
        return await app(scope, receive, no_cache)
