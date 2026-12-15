#!/usr/bin/env python3
"""Fetch dated Mormugao Port Authority vessel-position documents."""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import re
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pdfplumber
from bs4 import BeautifulSoup
from _http_utils import fetch_bytes


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "data" / "mormugao-port.json"
PAGE_URL = "https://mormugaoport.gov.in/business/port-operation-web"
IST = timezone(timedelta(hours=5, minutes=30))
PORT = "Mormugao Port"
SECTIONS = {
    "working-waiting": "POSITION OF WAITING / WORKING VESSELS",
    "nonworking": "LIST OF NON WORKING VESSELS",
    "expected": "EXPECTED VESSELS",
}


def fetch(url: str) -> bytes:
    data, _ = fetch_bytes(url, timeout=12.0, retries=2)
    return data


def listed_documents(html: str) -> dict[str, dict]:
    soup = BeautifulSoup(html, "html.parser")
    result = {}
    for row in soup.select("tr"):
        cells = row.find_all("td")
        if len(cells) < 4:
            continue
        title = cells[1].get_text(" ", strip=True).upper()
        link = cells[2].find("a", href=True)
        if not link:
            continue
        for section, phrase in SECTIONS.items():
            if phrase in title:
                match = re.search(r"\b(\d{2})-(\d{2})-(\d{4})\b", cells[3].get_text(" ", strip=True))
                if match:
                    day, month, year = match.groups()
                    listed_date = f"{year}-{month}-{day}"
                    if section not in result or listed_date > result[section]["listed_date"]:
                        result[section] = {"url": urllib.parse.urljoin(PAGE_URL, link["href"]),
                                           "listed_date": listed_date}
    return result


def text(value: object) -> str:
    return re.sub(r"\s+", " ", str(value or "")).strip()


def number(value: object) -> float | None:
    match = re.search(r"\d[\d,]*(?:\.\d+)?", text(value))
    return float(match.group().replace(",", "")) if match else None


def cargo_type(raw: str) -> tuple[str, str] | None:
    cargo = text(raw).upper().split("/")[0].strip()
    if re.search(r"C\.?COAL|COKING\s+COAL", cargo):
        return "Coking / PCI Coal", "Coking Coal"
    if re.search(r"THERMAL\s+COAL|T\.?COAL|STEAM\s+COAL|\bCOAL\b", cargo):
        return "Thermal / Steam Coal", "Thermal Coal"
    if re.search(r"I[_ .-]?FINE|IRON\s+(?:ORE|FINES)|PELLET|MANGANESE\s+ORE", cargo):
        return "Iron Ore / Pellets", "Iron Ore Fines" if "FINE" in cargo else cargo.title()
    if re.search(r"LIMEST|GYPSUM|BAUXITE|CLINKER|PETCOKE|DOLOMITE|SULPHUR", cargo):
        return "Limestone, Petcoke & Minerals", "Limestone" if "LIMEST" in cargo else cargo.title()
    if re.search(r"FERTILI|UREA|ROCK\s+PHOS", cargo):
        return "Fertilizers / Raw Materials", cargo.title()
    return None


def as_on_date(pdf_text: str) -> str:
    match = re.search(r"\bAS\s+ON\s+(\d{2})\.(\d{2})\.(\d{4})\b", pdf_text, re.I)
    if not match:
        return ""
    day, month, year = match.groups()
    return f"{year}-{month}-{day}"


def port_time(value: object, report_date: str) -> str:
    raw = text(value)
    match = re.search(r"\b(\d{2})[./](\d{2})(?:[./](\d{4}))?\s*[/ ]\s*(\d{1,2}):(\d{2})\b", raw)
    if not match:
        return ""
    day, month, year, hour, minute = match.groups()
    year = year or report_date[:4]
    try:
        return datetime(int(year), int(month), int(day), int(hour), int(minute)).strftime("%Y-%m-%d %H:%M")
    except ValueError:
        return ""


def vessel_name(raw: str) -> str:
    return text(str(raw or "").split("/")[0])


def make_record(section: str, row: list, report_date: str, url: str, index: int) -> dict | None:
    if section == "working-waiting":
        if len(row) < 15 or not text(row[0]).upper().startswith(("BERTH-", "MD-")):
            return None
        name, cargo = vessel_name(row[1]), cargo_type(row[3])
        status, berth = "Working at Berth", text(row[0])
        quantity, balance = number(row[10]), number(row[12])
        loa_match = re.search(r"/(\d+(?:\.\d+)?)", str(row[1] or ""))
        loa = float(loa_match.group(1)) if loa_match else None
        draft = number(str(row[1] or "").split("/")[-1])
        operation = "Discharge (Import)" if "/I" in str(row[3] or "").upper() else "Loading (Export)"
        agent = text(row[4])
        times = re.findall(r"\d{2}\.\d{2}\s+\d{1,2}:\d{2}", str(row[2] or ""))
        arrival = port_time(times[0], report_date) if times else ""
        berthed = port_time(times[1], report_date) if len(times) > 1 else ""
        etd = port_time(row[13], report_date)
        eta = ""
    elif section == "nonworking":
        if len(row) < 11 or not text(row[0]).isdigit():
            return None
        name, cargo = vessel_name(row[1]), cargo_type(row[4])
        status, berth = "Waiting at Anchorage", "Anchorage / waiting for berth"
        quantity, balance = number(row[7]), number(row[7])
        loa_match = re.search(r"/(\s*\d+(?:\.\d+)?)", str(row[1] or ""))
        loa = float(loa_match.group(1)) if loa_match else None
        draft = number(row[8])
        operation = "Discharge (Import)" if "/I" in str(row[4] or "").upper() else "Loading (Export)"
        agent = text(row[5])
        arrival, berthed, etd, eta = port_time(row[2], report_date), "", "", ""
    else:
        if len(row) < 11:
            return None
        name, cargo = text(row[1]), cargo_type(row[2])
        status, berth = "Expected Vessel", text(row[6]) or "To be allotted"
        quantity, balance = number(row[5]), number(row[5])
        loa, draft = number(row[8]), number(row[9])
        operation = "Discharge (Import)" if "/I" in str(row[2] or "").upper() else "Loading (Export)"
        agent = text(row[3])
        arrival, berthed, etd, eta = port_time(row[0], report_date), "", "", port_time(row[0], report_date)
    if not cargo or not name or name in {".", "VACANT"}:
        return None
    return {
        "record_id": f"MOR-OFFICIAL-{section.upper()}-{index:03d}", "port_name": PORT,
        "state": "Goa", "coast": "West Coast", "berth_no": berth,
        "vessel_name": name, "vessel_status": status, "cargo_category": cargo[0], "cargo_name": cargo[1],
        "quantity_mt": quantity, "day_handled_mt": None, "balance_mt": balance,
        "operation": operation, "draft_m": draft, "loa_m": loa, "beam_m": None,
        "shipper_receiver": "Not published", "agent": agent or "Not published",
        "arrival_date": arrival, "berthing_date": berthed, "etc_etd": etd, "eta": eta,
        "report_date": report_date, "source_report_date": report_date,
        "source_type": "official-authority", "source_name": f"Mormugao Port Authority — {section}",
        "source_url": url,
    }


def parse_pdf(content: bytes, section: str, listed_date: str, url: str) -> tuple[list[dict], dict]:
    with pdfplumber.open(io.BytesIO(content)) as pdf:
        pages = [(page.extract_text() or "", page.extract_tables()) for page in pdf.pages]
    stated = as_on_date("\n".join(page_text for page_text, _ in pages))
    report_date = stated or listed_date
    rows = []
    for _, tables in pages:
        for table in tables:
            for row in table[1:]:
                record = make_record(section, row, report_date, url, len(rows) + 1)
                if record:
                    rows.append(record)
    return rows, {"section": section, "source_url": url, "listed_date": listed_date,
                  "report_date": report_date, "date_basis": "PDF as-on heading" if stated else "authority document listing",
                  "sha256": hashlib.sha256(content).hexdigest(), "record_count": len(rows)}


def reconcile(rows: list[dict]) -> list[dict]:
    """Prefer a confirmed berth to waiting or expected within the same dated report."""
    priority = {"Working at Berth": 3, "Waiting at Anchorage": 2, "Expected Vessel": 1}
    selected = {}
    for row in rows:
        name = re.sub(r"[^A-Z0-9]", "", row["vessel_name"].upper())
        key = row["report_date"], name
        if key not in selected or priority[row["vessel_status"]] > priority[selected[key]["vessel_status"]]:
            selected[key] = row
    return list(selected.values())


def generate(previous: dict | None = None) -> dict:
    html = fetch(PAGE_URL).decode("utf-8", errors="replace")
    documents = listed_documents(html)
    missing = set(SECTIONS) - set(documents)
    if missing:
        raise ValueError(f"Missing authority document links: {', '.join(sorted(missing))}")
    all_rows, sections = [], []
    for section in SECTIONS:
        doc = documents[section]
        rows, meta = parse_pdf(fetch(doc["url"]), section, doc["listed_date"], doc["url"])
        all_rows.extend(rows)
        sections.append(meta)
    all_rows = reconcile(all_rows)
    today = datetime.now(IST).date().isoformat()
    current = [row for row in all_rows if row["report_date"] == today]
    source = {"port_name": PORT, "status": "loaded", "source_type": "official-authority",
              "source_url": PAGE_URL, "report_date": max(item["report_date"] for item in sections),
              "retrieved_at": datetime.now(IST).isoformat(), "freshness_status": "fresh" if current else "older-report",
              "record_count": len(current), "total_record_count": len(all_rows),
              "section_counts": {item["section"]: item["record_count"] for item in sections},
              "sections": sections, "note": "Section dates are checked separately. The latest working report may remain in the line-up for one day with its as-on date visible."}
    for row in all_rows:
        row["source_retrieved_at"] = source["retrieved_at"]
    return {"schema_version": 1, "generated_at": source["retrieved_at"], "sources": [source], "vessels": all_rows}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()
    previous = json.loads(args.output.read_text(encoding="utf-8")) if args.output.exists() else None
    try:
        payload = generate(previous)
    except Exception as exc:
        if previous is None:
            raise
        source = previous["sources"][0]
        payload = {**previous, "sources": [{**source, "status": "source_unavailable", "last_attempt": datetime.now(IST).isoformat(),
                                             "note": f"Official refresh failed: {exc}"}]}
    args.output.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Mormugao: {len(payload['vessels'])} official dry-bulk rows, {payload['sources'][0]['record_count']} dated today")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
