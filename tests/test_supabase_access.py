import base64
import hashlib
from urllib.parse import parse_qs, urlparse

import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from starlette.requests import Request

from supabase_access import CloudAccess, _digest


@pytest.fixture
def cloud(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://example.supabase.co")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "public-test-key")
    monkeypatch.setenv("SUPABASE_SERVICE_ROLE_KEY", "service-test-key")
    monkeypatch.setenv("AUTH_BASE_URL", "https://hrp.example.com")
    monkeypatch.setenv("AUTH_FLOW_SECRET", "f" * 40)
    monkeypatch.setenv("AUTH_CSRF_SECRET", "c" * 40)
    return CloudAccess(httpx.Client(transport=httpx.MockTransport(lambda request: pytest.fail("Unexpected network call"))))


def test_oauth_start_uses_pkce_and_signed_flow_cookie(cloud):
    app = FastAPI()
    app.include_router(cloud.router())
    with TestClient(app, follow_redirects=False) as client:
        response = client.get("/auth/start/google")
    assert response.status_code == 303
    query = parse_qs(urlparse(response.headers["location"]).query)
    assert query["provider"] == ["google"]
    assert query["code_challenge_method"] == ["s256"]
    redirect = urlparse(query["redirect_to"][0])
    state = parse_qs(redirect.query)["state"][0]
    cookie = response.cookies["hrp_cloud_flow"]
    flow = cloud._consume_flow(cookie, state)
    assert flow["provider"] == "google"
    assert query["code_challenge"] == [
        base64.urlsafe_b64encode(hashlib.sha256(flow["verifier"].encode()).digest()).decode().rstrip("=")
    ]
    with pytest.raises(ValueError):
        cloud._consume_flow(cookie, "wrong-state")
    with pytest.raises(ValueError):
        cloud._consume_flow(cookie + "tamper", state)


def test_google_only_hides_and_blocks_microsoft(monkeypatch, cloud):
    monkeypatch.setenv("HRP_AUTH_PROVIDERS", "google")
    google_only = CloudAccess(cloud.client)
    google_only.require_owner = lambda request: {"id": "owner-uuid"}
    app = FastAPI()
    app.include_router(google_only.router())
    with TestClient(app, follow_redirects=False) as client:
        page = client.get("/auth/login")
        assert page.status_code == 200
        assert "Continue with Google" in page.text
        assert "Continue with Microsoft" not in page.text
        assert client.get("/auth/start/microsoft").status_code == 404
        access_page = client.get("/auth/access-requests")
        assert "value='google'" in access_page.text
        assert "value='microsoft'" not in access_page.text
        assert client.post("/api/admin/access/invitations", json={
            "email": "someone@example.com", "provider": "microsoft"
        }).status_code == 400


def test_provider_email_comes_from_verified_identity(monkeypatch, cloud):
    def respond(request):
        assert request.url.path == "/auth/v1/user"
        return httpx.Response(200, json={
            "id": "user-uuid", "email": "old@example.com", "email_confirmed_at": "2026-12-01T00:00:00Z",
            "identities": [{"provider": "google", "provider_id": "google-subject-1",
                            "identity_data": {"email": "selected@gmail.com", "email_verified": True}}]
        })
    cloud.client = httpx.Client(transport=httpx.MockTransport(respond))
    user, subject, email = cloud._verified_user("verified-token", "google")
    assert user["id"] == "user-uuid"
    assert subject == "google-subject-1"
    assert email == "selected@gmail.com"
    with pytest.raises(ValueError):
        cloud._verified_user("verified-token", "microsoft")


def test_google_identity_uses_verified_data_when_top_level_provider_id_is_absent(cloud):
    def respond(request):
        return httpx.Response(200, json={
            "id": "user-uuid", "email": "selected@gmail.com",
            "confirmed_at": "2026-12-01T00:00:00Z",
            "identities": [{"provider": "google", "identity_data": {
                "email": "selected@gmail.com", "email_verified": True,
                "provider_id": "stable-google-subject", "sub": "stable-google-subject",
            }}],
        })
    cloud.client = httpx.Client(transport=httpx.MockTransport(respond))
    _, subject, email = cloud._verified_user("verified-token", "google")
    assert subject == "stable-google-subject"
    assert email == "selected@gmail.com"


def test_session_uses_opaque_hash_and_rechecks_grants(cloud):
    token = "opaque-cookie-value"
    csrf = cloud._csrf(token)
    def respond(request):
        assert request.url.path == "/rest/v1/rpc/hrp_session_context"
        assert request.headers["authorization"] == "Bearer service-test-key"
        assert request.read().decode().find(_digest(token)) >= 0
        return httpx.Response(200, json={
            "id": "account-id", "email": "person@example.com", "name": "Person",
            "status": "approved", "role": "viewer", "permissions": {"india_coal": "view"},
            "csrf_hash": _digest(csrf), "provider": "google"
        })
    cloud.client = httpx.Client(transport=httpx.MockTransport(respond))
    request = Request({"type": "http", "method": "GET", "path": "/", "headers": [(b"cookie", b"hrp_session=opaque-cookie-value")]})
    user = cloud.current(request)
    assert user["permissions"] == {"india_coal": "view"}
    assert user["csrf"] == csrf
    assert user["authenticated"] is True


def test_cloud_gate_excludes_port_activity_and_checks_section_grants(cloud, monkeypatch):
    app = FastAPI()
    @app.post("/api/port-activity/analyze")
    def activity():
        return {"secret": "should not render"}
    @app.get("/api/ais/status")
    def ais():
        return {"configured": True, "hormuz_public_available": True}
    @app.get("/api/coal/dashboard/periods")
    def coal():
        return {"periods": ["2026-10"]}
    cloud.current = lambda request, touch=True: {
        "id": "account", "status": "approved", "role": "viewer",
        "permissions": {"india_coal": "view"}, "csrf": "csrf"
    }
    class Gate:
        def __init__(self, inner):
            self.inner = inner
        async def __call__(self, scope, receive, send):
            return await cloud.gate(self.inner, scope, receive, send)
    with TestClient(Gate(app)) as client:
        assert client.post("/api/port-activity/analyze").status_code == 404
        assert client.get("/api/ais/status").status_code == 403
        assert client.get("/api/coal/dashboard/periods").json() == {"periods": ["2026-10"]}
        assert client.get("/api/news").status_code == 403
        cloud.current = lambda request, touch=True: {
            "id": "account", "status": "approved", "role": "viewer",
            "permissions": {"live_ais": "view"}, "csrf": "csrf"
        }
        assert client.get("/api/ais/status").json()["hormuz_public_available"] is True
