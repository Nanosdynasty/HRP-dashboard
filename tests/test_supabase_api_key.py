from supabase_api_key import privileged_headers, privileged_key


def test_current_secret_key_uses_apikey_header_only(monkeypatch):
    monkeypatch.setenv("SUPABASE_SECRET_KEY", "sb_secret_test")
    monkeypatch.setenv("SUPABASE_SERVICE_ROLE_KEY", "legacy-jwt")
    assert privileged_key() == "sb_secret_test"
    assert privileged_headers(privileged_key()) == {"apikey": "sb_secret_test"}


def test_legacy_service_role_key_keeps_bearer_header(monkeypatch):
    monkeypatch.delenv("SUPABASE_SECRET_KEY", raising=False)
    monkeypatch.setenv("SUPABASE_SERVICE_ROLE_KEY", "legacy-jwt")
    assert privileged_headers(privileged_key()) == {
        "apikey": "legacy-jwt", "Authorization": "Bearer legacy-jwt"}
