#!/usr/bin/env python3
"""Fetch official VOC Port performance, waiting and expected vessel documents."""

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
OUTPUT = ROOT / "data" / "voc-port.json"
PORT_NAME = "V.O. Chidambaranar Port (Tuticorin)"
PAGE_URL = "https://www.vocport.gov.in/operations/vessel-position"
API_URL = "https://www.vocport.gov.in/api/public/home-management/vessel-position"
TOKEN = "voc-port-public-token-2025"
DRY_BULK = re.compile(r"coal|coke|ore|pellet|slag|fly ash|phosphate|fertili|urea|sulphur|limestone|clinker|gypsum|bauxite|alumina|dolomite|petcoke", re.I)
STATUS_PRIORITY = {"Expected Vessel": 1, "Waiting at Anchorage": 2, "Working at Berth": 3}


def request(url: str) -> bytes:
    data, _ = fetch_bytes(url, headers={"X-Public-Token": TOKEN}, timeout=12.0, retries=2)
    return data


def clean(value) -> str:
    return re.sub(r"\s+", " ", str(value or "")).strip()


def number(value):
    match = re.search(r"-?[\d,]+(?:\.\d+)?", clean(value))
    return float(match.group().replace(",", "")) if match else None


def normalize_date(value: str) -> str:
    value = clean(value).replace("- ", "-")
    match = re.search(r"(\d{2}-\d{2}-\d{4})(?:\s+(\d{2}:\d{2}))?", value)
    if not match:
        return ""
    parsed = datetime.strptime(match.group(1), "%d-%m-%Y").strftime("%Y-%m-%d")
    return f"{parsed} {match.group(2)}" if match.group(2) else parsed


def category(cargo: str) -> str:
    upper = cargo.upper()
    if "COAL" in upper:
        return "Thermal / Steam Coal"
    if any(token in upper for token in ("ORE", "PELLET")):
        return "Iron Ore & Pellets"
    if any(token in upper for token in ("PHOSPHATE", "FERT", "UREA", "SULPHUR")):
        return "Fertilizers & Agri Bulk"
    return "Limestone, Petcoke & Minerals"


def split_vessel(value: str) -> tuple[str, str, str]:
    value = clean(value)
    match = re.match(r"(.+?)\s*\((\d{4})\)\s*(.*)", value)
    return (clean(match.group(1)), match.group(2), clean(match.group(3))) if match else (value, "", "")


def stable_id(vessel: str, call_no: str) -> str:
    digest = hashlib.sha1(f"{clean(vessel).upper()}|{call_no}".encode()).hexdigest()[:10].upper()
    return f"VOC-{digest}"


def document_text(pdf_bytes: bytes, layout: bool = False) -> str:
    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        return "\n".join(page.extract_text(layout=layout) or "" for page in pdf.pages)


def base_record(vessel: str, call_no: str, cargo: str, status: str, source_url: str) -> dict:
    return {
        "record_id": stable_id(vessel, call_no), "port_name": PORT_NAME, "state": "Tamil Nadu", "coast": "East Coast",
        "berth_no": "To be allotted", "vessel_name": vessel, "vessel_status": status, "cargo_category": category(cargo),
        "cargo_name": cargo, "quantity_mt": None, "day_handled_mt": None, "balance_mt": None,
        "operation": "Not published", "draft_m": None, "loa_m": None, "beam_m": None,
        "shipper_receiver": "Not published", "agent": "Not published", "arrival_date": "", "berthing_date": "",
        "etc_etd": "", "report_date": "", "source_name": f"VOC Port Authority — {status}", "source_url": source_url,
        "source_type": "official-authority", "analytics_eligible": True, "call_number": call_no,
    }


def parse_performance(pdf_bytes: bytes, source_url: str) -> tuple[list[dict], str]:
    text = document_text(pdf_bytes)
    date_match = re.search(r"Vessel Performance as on\s+(\d{2}-[A-Za-z]{3}-\d{4})", text, re.I)
    report_date = datetime.strptime(date_match.group(1), "%d-%b-%Y").strftime("%Y-%m-%d") if date_match else ""
    records = []
    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        tables = [table for page in pdf.pages for table in page.extract_tables()]
    for table in tables:
        for row in table:
            if len(row) < 21 or clean(row[0]).lower() != "vessels at berth" or not clean(row[2]):
                continue
            vessel, call_no, cargo = split_vessel(row[2])
            if not cargo or not DRY_BULK.search(cargo):
                continue
            record = base_record(vessel, call_no, cargo, "Working at Berth", source_url)
            direction = clean(row[10]).upper()
            agent_parts = [clean(part) for part in clean(row[9]).split("---")]
            record.update({
                "berth_no": clean(row[1]), "quantity_mt": number(row[16]), "day_handled_mt": number(row[14]),
                "balance_mt": number(row[18]), "operation": "Discharge (Import)" if direction == "I" else "Loading (Export/Coastal)" if direction == "E" else "Both / Not published",
                "draft_m": number(row[5]), "loa_m": number(row[3]), "beam_m": number(row[4]),
                "shipper_receiver": agent_parts[1] if len(agent_parts) > 1 else "Not published", "agent": agent_parts[0] or "Not published",
                "arrival_date": normalize_date(row[6]), "berthing_date": normalize_date(row[8]), "etc_etd": normalize_date(row[20]),
                "report_date": report_date,
            })
            records.append(record)
    return records, report_date


def parse_expected(pdf_bytes: bytes, source_url: str) -> tuple[list[dict], str]:
    text = document_text(pdf_bytes, layout=True)
    records, current_date = [], ""
    lines = [clean(raw_line) for raw_line in text.splitlines() if clean(raw_line)]
    for index, line in enumerate(lines):
        date_match = re.match(r"(\d{2}-\d{2}-\d{2})\s+", line)
        if date_match:
            current_date = datetime.strptime(date_match.group(1), "%d-%m-%y").strftime("%Y-%m-%d")
            line = line[date_match.end():]
        vessel_match = re.search(r"((?:MV|MT)\s+.+?)/(\d{4})\b", line, re.I)
        if not vessel_match:
            continue
        context = " ".join([line, *lines[index + 1:index + 4]])
        cargo_patterns = [r"Coal(?: For [A-Za-z ]+)?", r"Iron Ore(?: Pellets?)?", r"Rock Phosphate", r"Diammonium Phosphate", r"Slag(?: In Bulk)?", r"Fly Ash", r"Limestone", r"Urea", r"Sulphur"]
        cargo = next((m.group(0) for pattern in cargo_patterns if (m := re.search(pattern, context, re.I))), "")
        if not cargo:
            continue
        detail_match = re.search(rf"{re.escape(cargo)}\s+(Import|Export|Both)\s+([\d,]+)?\s+([A-Za-z0-9()/-]+)", context, re.I)
        if not detail_match:
            continue
        vessel, call_no = vessel_match.groups()
        direction, qty, berth = detail_match.groups()
        record = base_record(clean(vessel), call_no, clean(cargo), "Expected Vessel", source_url)
        record.update({
            "berth_no": berth, "quantity_mt": number(qty), "balance_mt": number(qty),
            "operation": "Discharge (Import)" if direction.lower() == "import" else "Loading (Export/Coastal)" if direction.lower() == "export" else "Both / Not published",
            "arrival_date": current_date, "berthing_date": current_date, "report_date": current_date,
        })
        records.append(record)
    report_date = min((record["report_date"] for record in records), default="")
    return records, report_date


def parse_waiting(pdf_bytes: bytes, source_url: str) -> tuple[list[dict], str]:
    text = document_text(pdf_bytes, layout=True)
    title_match = re.search(r"Vessels Waiting at Anchorage as on\s+(\d{2}-[A-Za-z]{3}-\d{4})", text, re.I)
    report_date = datetime.strptime(title_match.group(1), "%d-%b-%Y").strftime("%Y-%m-%d") if title_match else ""
    records = []
    lines = [clean(line) for line in text.splitlines() if clean(line)]
    for index, line in enumerate(lines):
        match = re.search(r"((?:MV|MT)\s+.+?)-?\((\d{4})\)", line, re.I)
        if not match:
            continue
        context = " ".join(lines[max(0, index - 1): min(len(lines), index + 3)])
        cargo_match = DRY_BULK.search(context)
        if not cargo_match:
            continue
        cargo_patterns = [r"Iron Ore", r"Coal(?: For [A-Za-z ]+)?", r"Rock Phosphate", r"Slag(?: In Bulk)?", r"Fly Ash", r"Limestone", r"Urea", r"Sulphur"]
        cargo = next((m.group(0) for pattern in cargo_patterns if (m := re.search(pattern, context, re.I))), cargo_match.group(0))
        qty_match = re.search(r"(?:Import|Export|Both)\s+([\d,]+)", context, re.I)
        berth_match = re.search(r"(?:Import|Export|Both)\s+[\d,]+\s+([A-Za-z0-9()/-]+)", context, re.I)
        dims_match = re.search(r"(\d+(?:\.\d+)?)\s*/\s*(\d+(?:\.\d+)?)\s*/\s*(\d+(?:\.\d+)?)\s*/", context)
        record = base_record(clean(match.group(1)), match.group(2), clean(cargo), "Waiting at Anchorage", source_url)
        record.update({
            "berth_no": berth_match.group(1) if berth_match else "To be allotted", "quantity_mt": number(qty_match.group(1)) if qty_match else None,
            "balance_mt": number(qty_match.group(1)) if qty_match else None, "operation": "Discharge (Import)" if re.search(r"\bImport\b", context, re.I) else "Loading (Export/Coastal)" if re.search(r"\bExport\b", context, re.I) else "Both / Not published",
            "loa_m": float(dims_match.group(1)) if dims_match else None, "beam_m": float(dims_match.group(2)) if dims_match else None,
            "draft_m": float(dims_match.group(3)) if dims_match else None, "report_date": report_date,
        })
        records.append(record)
    return records, report_date


def reconcile(records: list[dict]) -> list[dict]:
    selected = {}
    for record in records:
        key = record.get("call_number") or re.sub(r"[^A-Z0-9]", "", record["vessel_name"].upper())
        if key not in selected or STATUS_PRIORITY[record["vessel_status"]] > STATUS_PRIORITY[selected[key]["vessel_status"]]:
            selected[key] = record
    return list(selected.values())


def generate() -> dict:
    retrieved_at = datetime.now(IST).isoformat()
    manifest = json.loads(request(API_URL))
    documents = {item["title"].lower(): item for item in manifest.get("data", []) if item.get("filePath")}
    required = {"performance of vessels": parse_performance, "daily vessel waiting": parse_waiting, "daily vessel expected": parse_expected}
    all_records, sections, hashes, dates = [], [], [], []
    for title, parser in required.items():
        item = documents.get(title)
        if not item:
            raise ValueError(f"VOC manifest missing {title}")
        pdf_bytes = request(item["filePath"])
        rows, section_date = parser(pdf_bytes, item["filePath"])
        all_records.extend(rows)
        hashes.append(hashlib.sha256(pdf_bytes).hexdigest())
        if section_date:
            dates.append(section_date)
        sections.append({"section": title, "record_count": len(rows), "report_date": section_date or None, "url": item["filePath"], "sha256": hashes[-1]})
    report_date = max(dates) if dates else ""
    age = (datetime.now(IST).date() - date.fromisoformat(report_date)).days if report_date else None
    freshness = "fresh" if age is not None and age <= 2 else "stale" if age is not None else "date-unavailable"
    vessels = reconcile(all_records)
    for vessel in vessels:
        vessel.update({"report_date": vessel.get("report_date") or report_date, "source_report_date": report_date, "source_retrieved_at": retrieved_at, "source_age_days": age, "freshness_status": freshness})
    source = {
        "port_name": PORT_NAME, "status": "loaded", "source_type": "official-authority", "source_url": PAGE_URL,
        "report_date": report_date or None, "retrieved_at": retrieved_at, "age_days": age, "freshness_status": freshness,
        "record_count": len(vessels), "provisional_record_count": 0, "sections": sections,
        "sha256": hashlib.sha256("".join(hashes).encode()).hexdigest(),
        "exclusion_reasons": ["Containers, liquid cargo, ballast, unnamed placeholders and non-dry-bulk cargo are excluded."],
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
        payload = preserve_previous_payload(args.output, f"Official VOC refresh failed: {exc}", default_sources=default_sources)
    args.output.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    source = payload["sources"][0]
    print(f"Loaded {source.get('record_count', len(payload['vessels']))} VOC dry-bulk vessel records for {source.get('report_date') or 'date unavailable'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
