#!/usr/bin/env python3
"""Build one auditable per-port source and freshness snapshot from generated feeds."""

from __future__ import annotations

import argparse
import json
from datetime import date, datetime, timezone, timedelta
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
IST = timezone(timedelta(hours=5, minutes=30))
ACTIVE_ADAPTERS = {"paradip-pdf", "adani-html", "deendayal-api-pdf-and-adani",
                   "mormugao-official-pdf", "kamarajar-three-section-html", "voc-public-api-pdf",
                   "kakinada-schedule-image", "visakhapatnam-berthing-pdf", "new-mangalore-dated-pdf"}


def read(data_dir: Path, name: str) -> dict:
    return json.loads((data_dir / name).read_text(encoding="utf-8"))


def age_days(value: str | None) -> int | None:
    if not value:
        return None
    try:
        return (datetime.now(IST).date() - date.fromisoformat(value[:10])).days
    except ValueError:
        return None


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--data-dir", type=Path, default=ROOT / "data")
    args = parser.parse_args()
    data_dir = args.data_dir
    registry = read(data_dir, "source-registry.json")
    generated = read(data_dir, "vessels.json")
    supplemental = read(data_dir, "supplemental-ports.json")
    adani = read(data_dir, "adani-ports.json")
    kamarajar = read(data_dir, "kamarajar-port.json")
    deendayal = read(data_dir, "deendayal-port.json")
    voc = read(data_dir, "voc-port.json")
    mormugao = read(data_dir, "mormugao-port.json")
    kakinada = read(data_dir, "kakinada-port.json")
    visakhapatnam = read(data_dir, "visakhapatnam-port.json")
    new_mangalore = read(data_dir, "new-mangalore-port.json")
    third_party = read(data_dir, "v-ocean-ports.json")
    threshold = int(registry.get("stale_after_days", 2))
    source_meta = {item["port_name"]: item for item in supplemental.get("sources", [])}
    source_meta.update({item["port_name"]: item for item in adani.get("sources", [])})
    source_meta.update({item["port_name"]: item for item in kamarajar.get("sources", [])})
    source_meta.update({item["port_name"]: item for item in deendayal.get("sources", [])})
    source_meta.update({item["port_name"]: item for item in voc.get("sources", [])})
    source_meta.update({item["port_name"]: item for item in mormugao.get("sources", [])})
    for payload in (kakinada, visakhapatnam, new_mangalore):
        source_meta.update({item["port_name"]: item for item in payload.get("sources", [])})
    feeds = []
    for payload, default_type in ((supplemental, "official-authority"), (adani, "official-terminal"),
                                  (kamarajar, "official-authority"), (deendayal, "official-authority"),
                                  (voc, "official-authority"), (mormugao, "official-authority"),
                                  (kakinada, "official-terminal"), (visakhapatnam, "official-authority"),
                                  (new_mangalore, "official-authority")):
        for item in payload.get("sources", []):
            feeds.append({"port_name": item["port_name"], "source_type": item.get("source_type", default_type),
                          "source_url": item.get("source_url"), "report_date": item.get("report_date"),
                          "retrieved_at": item.get("retrieved_at"), "status": item.get("status"),
                          "record_count": item.get("record_count"), "section_counts": item.get("section_counts"),
                          "sections": item.get("sections"),
                          "note": item.get("note"), "source_scope": item.get("source_scope")})
    feeds.append({"port_name": "Paradip Port", "source_type": "official-authority",
                  "source_url": generated.get("source", {}).get("url") or generated.get("source", {}).get("source_url"),
                  "report_date": generated.get("source", {}).get("report_date"), "status": "loaded",
                  "record_count": len([v for v in generated.get("vessels", []) if v.get("port_name") == "Paradip Port"])})
    for item in third_party.get("sources", []):
        feeds.append({"port_name": item["port_name"], "source_type": "third-party-candidate",
                      "source_url": item.get("source_url"), "report_date": item.get("report_date"),
                      "retrieved_at": item.get("retrieved_at"), "status": item.get("status"),
                      "record_count": item.get("record_count"), "rejected_count": item.get("rejected_count"),
                      "section_counts": item.get("section_counts"),
                      "note": item.get("note"), "source_scope": item.get("source_scope")})
    vessels = generated.get("vessels", []) + supplemental.get("vessels", []) + adani.get("vessels", []) + kamarajar.get("vessels", []) + deendayal.get("vessels", []) + voc.get("vessels", []) + mormugao.get("vessels", []) + kakinada.get("vessels", []) + visakhapatnam.get("vessels", []) + new_mangalore.get("vessels", [])
    rows = []
    for source in registry["ports"]:
        port = source["port_name"]
        meta = source_meta.get(port, {})
        port_rows = [item for item in vessels if item.get("port_name") == port]
        official_rows = [item for item in port_rows if "voceanship.com" not in item.get("source_url", "").lower()]
        report_date = meta.get("report_date")
        if not report_date and not meta and official_rows:
            report_date = max((item.get("source_report_date") or item.get("report_date") or "" for item in official_rows), default="")
        if port == "Paradip Port":
            report_date = generated.get("source", {}).get("report_date", report_date)
        age = age_days(report_date)
        freshness = ("older-report" if age is not None and age > threshold else
                     "future-report" if age is not None and age < 0 else
                     "previous-day-report" if age == 1 else
                     meta.get("freshness_status") or ("fresh" if age == 0 else "date-unavailable"))
        selected_type = meta.get("source_type", source["source_type"]) if official_rows or meta.get("status") == "loaded" or port == "Paradip Port" else "third-party-fallback" if source.get("fallback_url") else source["source_type"]
        manual_or_blocked = source.get("adapter") in {"geo-blocked-or-waf", "login-gated-edi", "spa-auth-required"}
        status = (
            "not-tracked" if manual_or_blocked and not official_rows and not meta else
            "empty" if meta.get("status") == "loaded" and "record_count" in meta and meta.get("record_count") == 0 else
            meta.get("status", "loaded" if official_rows else "source-unavailable")
        )
        rows.append({
            "port_name": port, "country": source.get("country", "India"),
            "authority": source["authority"], "source_type": selected_type,
            "weather_port": source.get("weather_port"),
            "limitation": source.get("limitation"),
            "refresh_adapter_status": "active" if source.get("adapter") in ACTIVE_ADAPTERS else "pending",
            "primary_url": source["primary_url"], "selected_url": meta.get("source_url") or source["primary_url"] if selected_type != "third-party-fallback" else source.get("fallback_url"),
            "report_date": report_date or None, "retrieved_at": meta.get("retrieved_at"), "status": status,
            "last_successful_check": meta.get("last_successful_check"),
            "freshness_basis": meta.get("freshness_basis"),
            "section_counts": meta.get("section_counts"),
            "freshness_status": freshness, "age_days": age, "official_record_count": meta.get("record_count", len(official_rows)),
            "fallback_reason": source.get("limitation") if (selected_type == "third-party-fallback" or manual_or_blocked) else None,
            "last_successful_official_snapshot": report_date or None,
        })
    output = {"schema_version": 1, "generated_at": datetime.now(IST).isoformat(), "stale_after_days": threshold, "ports": rows, "feeds": feeds}
    (data_dir / "official-source-status.json").write_text(json.dumps(output, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote source status for {len(rows)} ports")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
