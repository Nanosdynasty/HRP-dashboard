#!/usr/bin/env python3
"""Fetch Deendayal Port Authority's newest official berthing programme."""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import re
import urllib.request
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import pdfplumber
from _http_utils import fetch_bytes, preserve_previous_payload


IST = timezone(timedelta(hours=5, minutes=30))
ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "data" / "deendayal-port.json"
PORT_NAME = "Deendayal Port (Kandla / Tuna)"
PAGE_URL = "https://www.deendayalport.gov.in/berthing-status"
API_URL = "https://www.deendayalport.gov.in/api/berthing-status-page?populate%5Bberthing_list%5D%5Bpopulate%5D=document&populate=banner_image"
HOST = "https://www.deendayalport.gov.in"


def request(url: str) -> bytes:
    data, _ = fetch_bytes(url, timeout=12.0, retries=2)
    return data


def newest_document(payload: dict) -> dict:
    rows = payload.get("data", {}).get("berthing_list", [])
    candidates = [row for row in rows if row.get("berthing_date") and row.get("document", {}).get("url")]
    if not candidates:
        raise ValueError("No dated Deendayal berthing programme found")
    return max(candidates, key=lambda row: row["berthing_date"])


def clean(value) -> str:
    return re.sub(r"\s+", " ", str(value or "")).strip()


def missing(value) -> bool:
    return clean(value) in {"", "-", "--"}


def parse_program_time(value: str, report_date: str) -> str:
    value = clean(value)
    match = re.search(r"(\d{1,2})-([A-Za-z]{3})\s*\((\d{1,2}):(\d{2})\)", value)
    if not match:
        return ""
    day, month, hour, minute = match.groups()
    parsed = datetime.strptime(f"{day}-{month}-{report_date[:4]} {hour}:{minute}", "%d-%b-%Y %H:%M")
    return parsed.strftime("%Y-%m-%d %H:%M")


def stable_id(status: str, vessel: str) -> str:
    digest = hashlib.sha1(f"{status}|{clean(vessel).upper()}".encode()).hexdigest()[:10].upper()
    return f"DPA-{digest}"


def base_record(vessel: str, status: str, berth: str, report_date: str, source_url: str) -> dict:
    return {
        "record_id": stable_id(status, vessel), "port_name": PORT_NAME, "state": "Gujarat", "coast": "West Coast",
        "berth_no": berth or "To be allotted", "vessel_name": clean(vessel), "vessel_status": status,
        "cargo_category": "Cargo not published", "cargo_name": "Cargo not published", "quantity_mt": None,
        "day_handled_mt": None, "balance_mt": None, "operation": "Not published", "draft_m": None,
        "loa_m": None, "beam_m": None, "shipper_receiver": "Not published", "agent": "Not published",
        "arrival_date": "", "berthing_date": "", "etc_etd": "", "report_date": report_date,
        "source_name": "Deendayal Port Authority daily berthing programme", "source_url": source_url,
        "source_type": "official-authority", "analytics_eligible": False,
        "position_confidence": "Provisional official position", "provisional_reason": "Cargo and quantity are not published in the official movement programme.",
    }


def parse_program(pdf_bytes: bytes, report_date: str, source_url: str) -> list[dict]:
    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        tables = [table for page in pdf.pages for table in page.extract_tables()]
    if not tables or len(tables[0]) < 2:
        raise ValueError("Deendayal programme table not found")
    records = []
    current_berth = ""
    for row in tables[0][1:]:
        if len(row) < 10:
            continue
        berth, outward, readiness, outward_draft, inward, panels, category, eta, inward_draft, remarks = row[:10]
        berth = clean(berth)
        if not missing(berth):
            current_berth = berth
        elif current_berth:
            berth = current_berth
        remarks = "" if missing(remarks) else clean(remarks)
        if not missing(outward):
            record = base_record(outward, "Working at Berth", berth, report_date, source_url)
            record.update({
                "draft_m": float(outward_draft) if re.fullmatch(r"\d+(?:\.\d+)?", clean(outward_draft)) else None,
                "etc_etd": parse_program_time(readiness, report_date), "position_remarks": remarks,
            })
            records.append(record)
        if not missing(inward):
            record = base_record(inward, "Expected Vessel", berth, report_date, source_url)
            eta_value = parse_program_time(eta, report_date)
            draft_match = re.search(r"ARRIVAL DRAFT\s*-?\s*(\d+(?:\.\d+)?)", remarks, re.I)
            record.update({
                "berthing_date": eta_value, "draft_m": float(inward_draft) if re.fullmatch(r"\d+(?:\.\d+)?", clean(inward_draft)) else float(draft_match.group(1)) if draft_match else None,
                "berthing_panels": clean(panels), "movement_category": clean(category), "position_remarks": remarks,
            })
            records.append(record)
    deduped = {record["record_id"]: record for record in records}
    return list(deduped.values())


def generate() -> dict:
    retrieved_at = datetime.now(IST).isoformat()
    api_payload = json.loads(request(API_URL))
    document = newest_document(api_payload)
    report_date = document["berthing_date"][:10]
    source_url = HOST + document["document"]["url"]
    pdf_bytes = request(source_url)
    vessels = parse_program(pdf_bytes, report_date, source_url)
    age = (datetime.now(IST).date() - date.fromisoformat(report_date)).days
    freshness = "fresh" if age <= 2 else "stale"
    for vessel in vessels:
        vessel.update({"source_report_date": report_date, "source_retrieved_at": retrieved_at, "source_age_days": age, "freshness_status": freshness})
    source = {
        "port_name": PORT_NAME, "status": "loaded", "source_type": "official-authority", "source_url": PAGE_URL,
        "document_url": source_url, "report_date": report_date, "retrieved_at": retrieved_at, "age_days": age,
        "freshness_status": freshness, "record_count": len(vessels), "provisional_record_count": len(vessels),
        "sections": [{"section": "berthing-movements", "record_count": len(vessels), "url": source_url}],
        "sha256": hashlib.sha256(pdf_bytes).hexdigest(),
        "exclusion_reasons": ["Cargo and quantity are not published; rows are excluded from tonnage and commodity analytics."],
    }
    return {"schema_version": 1, "generated_at": retrieved_at, "sources": [source], "vessels": vessels}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()
    try:
        payload = generate()
    except Exception as exc:
        default_sources = [{"port_name": PORT_NAME, "status": "source_unavailable", "source_type": "official-authority", "source_url": PAGE_URL, "report_date": "", "record_count": 0}]
        payload = preserve_previous_payload(args.output, f"Official Deendayal refresh failed: {exc}", default_sources=default_sources)
    args.output.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    source = payload["sources"][0]
    print(f"Loaded {source.get('record_count', len(payload['vessels']))} Deendayal provisional vessel positions for {source.get('report_date') or 'unavailable'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
