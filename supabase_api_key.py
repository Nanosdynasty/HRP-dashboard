"""Server-side Supabase API key headers for current and legacy key formats."""

import os


def privileged_key() -> str:
    return (os.getenv("SUPABASE_SECRET_KEY") or os.getenv("SUPABASE_SERVICE_ROLE_KEY") or "").strip()


def privileged_headers(key: str) -> dict[str, str]:
    if not key:
        raise ValueError("A server-only Supabase key is required")
    headers = {"apikey": key}
    # Opaque sb_secret keys are not JWTs. Sending them as Bearer tokens makes
    # Supabase reject the request before it reaches PostgREST or Auth.
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    return headers
