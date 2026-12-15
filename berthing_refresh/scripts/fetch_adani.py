#!/usr/bin/env python3
"""Fetch vessel schedules from official Adani Ports pages."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import urllib.request
from datetime import date, datetime, timezone, timedelta
from html.parser import HTMLParser
from pathlib import Path
from _http_utils import fetch_text


IST = timezone(timedelta(hours=5, minutes=30))
ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "data" / "adani-ports.json"
BASE = "https://www.adaniports.com/ports-and-terminals"
PORTS = [
    ("Mundra Port", "Gujarat", "West Coast", "MUN", f"{BASE}/mundra-port/vesselschedule"),
    ("Krishnapatnam Port", "Andhra Pradesh", "East Coast", "KRI", f"{BASE}/krishnapatnam-port/vesselschedule"),
    ("Dhamra Port", "Odisha", "East Coast", "DHA", f"{BASE}/dhamra-port/vesselschedule"),
    ("Deendayal Port (Kandla / Tuna)", "Gujarat", "West Coast", "TUN", f"{BASE}/tuna-terminal/vesselschedule"),
    ("Hazira Port", "Gujarat", "West Coast", "HAZ", f"{BASE}/hazira-port/vesselschedule"),
    ("Dahej Port", "Gujarat", "West Coast", "DAH", f"{BASE}/dahej-port/vesselschedule"),
    ("Mormugao Port", "Goa", "West Coast", "MRM", f"{BASE}/murmugao--terminal/vesselschedule"),
    ("Gangavaram Port", "Andhra Pradesh", "East Coast", "GAN", f"{BASE}/gangavaram-port/vesselschedule"),
    ("Karaikal Port", "Puducherry", "East Coast", "KAR", f"{BASE}/karaikal-port/vesselschedule"),
    ("Gopalpur Port", "Odisha", "East Coast", "GOP", f"{BASE}/gopalpur-port/vesselschedule"),
]


class ScheduleParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.section = ""
        self.in_heading = False
        self.in_cell = False
        self.heading_parts: list[str] = []
        self.cell_parts: list[str] = []
        self.row: list[str] = []
        self.rows: list[tuple[str, list[str]]] = []
        self.tables: dict[str, list[list[str]]] = {name: [] for name in ("berth", "anchorage", "expected", "sailed")}
        self.in_table = False
        self.table_section = ""

    def handle_starttag(self, tag, attrs):
        if tag in {"h2", "h3"}:
            self.in_heading = True
            self.heading_parts = []
        elif tag == "table":
            table_id = dict(attrs).get("id", "").lower()
            self.table_section = next((s for s in self.tables if s in table_id), self.section)
            self.in_table = bool(self.table_section)
        elif tag in {"td", "th"} and self.in_table:
            self.in_cell = True
            self.cell_parts = []
        elif tag == "tr" and self.in_table:
            self.row = []

    def handle_data(self, data):
        if self.in_heading:
            self.heading_parts.append(data)
        if self.in_cell:
            self.cell_parts.append(data)

    def handle_endtag(self, tag):
        if tag in {"h2", "h3"} and self.in_heading:
            heading = clean(" ".join(self.heading_parts)).lower()
            if "at berth" in heading:
                self.section = "berth"
            elif "at anchorage" in heading:
                self.section = "anchorage"
            elif "expected" in heading:
                self.section = "expected"
            elif "sailed" in heading:
                self.section = "sailed"
            self.in_heading = False
        elif tag in {"td", "th"} and self.in_cell:
            self.row.append(clean(" ".join(self.cell_parts)))
            self.in_cell = False
        elif tag == "tr" and self.row and self.in_table:
            self.rows.append((self.table_section, self.row[:]))
            self.tables[self.table_section].append(self.row[:])
        elif tag == "table":
            self.in_table = False
            self.table_section = ""


def clean(value: str) -> str:
    return re.sub(r"\s+", " ", value or "").strip()


def fetch(url: str) -> str:
    html, _ = fetch_text(url, timeout=12.0, retries=2)
    return html


def parse_date(value: str) -> str:
    value = clean(value)
    for fmt in ("%d.%m.%Y %H:%M", "%d-%m-%Y %H:%M", "%Y-%m-%d %H:%M", "%Y-%m-%d", "%d.%m.%Y", "%d-%m-%Y"):
        try:
            parsed = datetime.strptime(value, fmt)
            return parsed.strftime("%Y-%m-%d %H:%M") if "%H" in fmt else parsed.strftime("%Y-%m-%d")
        except ValueError:
            pass
    return ""


def cargo_from_sbu(sbu: str) -> tuple[str, str]:
    upper = sbu.upper()
    if "CONTAINER" in upper or "LIQUID" in upper:
        return "", ""
    return "Other Dry Bulk", "Dry cargo (commodity not published)"


DRY_CARGO = {
    "COKING COAL": "Coking / PCI Coal", "PCI COAL": "Coking / PCI Coal",
    "COAL": "Thermal / Steam Coal", "COKE": "Coking / PCI Coal", "IRON ORE": "Iron Ore & Pellets",
    "PELLET": "Iron Ore & Pellets", "PET COKE": "Limestone, Petcoke & Minerals",
    "PETCOKE": "Limestone, Petcoke & Minerals", "DAP": "Fertilizers & Agri Bulk",
    "FERTIL": "Fertilizers & Agri Bulk", "PHOSPHATE": "Fertilizers & Agri Bulk",
    "UREA": "Fertilizers & Agri Bulk", "PEAS": "Fertilizers & Agri Bulk",
    "LENTIL": "Fertilizers & Agri Bulk", "WHEAT": "Fertilizers & Agri Bulk",
    "RICE": "Fertilizers & Agri Bulk", "BAUXITE": "Other Dry Bulk",
    "LIMESTONE": "Limestone, Petcoke & Minerals", "SULPHUR": "Limestone, Petcoke & Minerals",
    "CLINKER": "Other Dry Bulk", "GYPSUM": "Other Dry Bulk", "CEMENT": "Other Dry Bulk",
}


def field(cells: list[str], headers: list[str], *names: str) -> str:
    for name in names:
        index = next((i for i, header in enumerate(headers) if name in header), -1)
        if 0 <= index < len(cells):
            return cells[index]
    return ""


def normalized_name(name: str) -> str:
    return re.sub(r"[^A-Z0-9]", "", re.sub(r"^(?:MV|MT)[. ]*", "", name.upper()))


def parse_schedule(html: str, config: tuple[str, str, str, str, str], today: date | None = None) -> tuple[list[dict], dict]:
    port, state, coast, prefix, url = config
    today = today or datetime.now(IST).date()
    parser = ScheduleParser()
    parser.feed(html)
    sections = ("berth", "anchorage", "expected", "sailed")
    empty_sections = {s for s in sections if re.search(r"no vessels currently\s+(?:at\s+)?" + s, html, re.I)}
    missing = [s for s in sections if not parser.tables[s] and s not in empty_sections]
    if missing:
        raise ValueError("missing official schedule tables: " + ", ".join(missing))
    by_name: dict[str, tuple[int, dict]] = {}
    excluded = {"non_dry_cargo": 0, "obsolete_expected": 0}
    for section in sections:
        if not parser.tables[section]:
            continue
        headers = [clean(cell).lower() for cell in parser.tables[section][0]]
        if not any("vessel" in header for header in headers):
            raise ValueError(f"{section} table lacks a vessel header")
        if section == "berth" and not any("cargo" in header or "sbu" in header for header in headers):
            raise ValueError("berth table lacks cargo and SBU columns")
        for cells in parser.tables[section][1:]:
            vessel = field(cells, headers, "vessel")
            if not vessel or vessel.upper() in {"VACANT", "NIL", "-"}:
                continue
            sbu = field(cells, headers, "sbu")
            cargo = field(cells, headers, "cargo")
            if cargo:
                upper = cargo.upper()
                category = "" if any(word in upper for word in ("LIQUID", "OIL", "CONTAINER", "PROJECT CARGO", "STEEL COIL")) else next(
                    (value for word, value in DRY_CARGO.items() if word in upper), "")
            else:
                category = "Other Dry Bulk" if "DRY CARGO" in sbu.upper() else ""
            if not category:
                excluded["non_dry_cargo"] += 1
                continue
            eta = parse_date(field(cells, headers, "eta")) if section == "expected" else ""
            if section == "expected" and (not eta or date.fromisoformat(eta[:10]) < today - timedelta(days=2)):
                excluded["obsolete_expected"] += 1
                continue
            arrival = parse_date(field(cells, headers, "ata", "arrival")) if section == "anchorage" else ""
            etc = parse_date(field(cells, headers, "completion", "departure")) if section == "berth" else ""
            sailed_at = parse_date(field(cells, headers, "unberthing", "pilot disembark", "pob")) if section == "sailed" else ""
            direction = field(cells, headers, "imp or exp").upper()
            operation = "Discharge (Import)" if direction == "I" else "Loading (Export)" if direction == "E" else "Loading / Discharge not published"
            status = {"berth": "Working at Berth", "anchorage": "Waiting at Anchorage", "expected": "Expected Vessel", "sailed": "Sailed"}[section]
            berth = field(cells, headers, "berth") if section == "berth" else ("Anchorage" if section == "anchorage" else "To be allotted")
            record = {
            "port_name": port, "state": state, "coast": coast,
            "berth_no": berth, "vessel_name": vessel, "vessel_status": status, "cargo_category": category,
            "cargo_name": cargo or "Dry cargo (commodity not published)", "quantity_mt": None, "day_handled_mt": None, "balance_mt": None,
            "operation": operation, "draft_m": None, "loa_m": None, "beam_m": None,
            "shipper_receiver": sbu or port, "agent": "Not published", "arrival_date": arrival,
            "berthing_date": "", "etc_etd": etc, "eta": eta, "sailed_at": sailed_at,
            "report_date": "", "source_name": f"Adani Ports official {port} vessel schedule", "source_url": url,
            "source_section": section,
            }
            key = normalized_name(vessel)
            priority = {"expected": 0, "anchorage": 1, "berth": 2, "sailed": 3}[section]
            if key and (key not in by_name or priority > by_name[key][0]):
                by_name[key] = (priority, record)
    result = [item[1] for item in by_name.values()]
    for vessel in result:
        vessel["record_id"] = f"{prefix}-ADANI-{hashlib.sha256(normalized_name(vessel['vessel_name']).encode()).hexdigest()[:10].upper()}"
    sailed_days = [date.fromisoformat(parsed[:10]) for cells in parser.tables["sailed"][1:]
                   for cell in cells if (parsed := parse_date(cell))]
    recent = max((day for day in sailed_days if today - timedelta(days=1) <= day <= today), default=None)
    return result, {"report_date": "", "evidence_date": recent.isoformat() if recent else "",
                    "freshness_basis": "recent official sailed event" if recent else "live official page; publication date unverified",
                    "section_counts": {s: sum(v["source_section"] == s for v in result) for s in sections},
                    "excluded": excluded}


def build_vessels(html: str, config: tuple[str, str, str, str, str]) -> list[dict]:
    return parse_schedule(html, config)[0]


def generate(previous: dict | None = None) -> dict:
    previous = previous or {"sources": [], "vessels": []}
    old_sources = {source["port_name"]: source for source in previous.get("sources", [])}
    sources, vessels = [], []
    for config in PORTS:
        port, _, _, _, url = config
        try:
            html = fetch(url)
            parsed, details = parse_schedule(html, config)
            report_date = details["report_date"]
            freshness = "fresh" if details["evidence_date"] else "unverified"
            retrieved_at = datetime.now(IST).isoformat()
            for vessel in parsed:
                vessel.update({"source_type":"official-terminal", "source_report_date":report_date,
                               "source_retrieved_at":retrieved_at, "freshness_status":freshness,
                               "report_date":report_date})
            vessels.extend(parsed)
            sources.append({"port_name": port, "status": "loaded", "record_count": len(parsed), "source_url": url,
                            "source_type":"official-terminal", "report_date":report_date, "retrieved_at":retrieved_at,
                            "last_successful_check":retrieved_at, "freshness_status":freshness,
                            "freshness_basis":details["freshness_basis"], "evidence_date":details["evidence_date"],
                            "section_counts":details["section_counts"],
                            "excluded":details["excluded"],
                            "sha256": hashlib.sha256(html.encode()).hexdigest(),
                            "note":"Official source loaded — no qualifying dry-bulk vessels." if not parsed else ""})
        except Exception as exc:
            old = old_sources.get(port, {})
            retained = [dict(v, freshness_status="stale", fallback_reason=f"Official refresh failed: {exc}")
                        for v in previous.get("vessels", []) if v.get("port_name") == port]
            vessels.extend(retained)
            sources.append({**old, "port_name": port, "status": "source_unavailable", "record_count": len(retained),
                            "source_url": url, "source_type":"official-terminal", "freshness_status":"stale",
                            "last_successful_check": old.get("last_successful_check") or old.get("retrieved_at"),
                            "last_attempt":datetime.now(IST).isoformat(), "note": str(exc)})
    return {"schema_version": 1, "generated_at": datetime.now(IST).isoformat(), "sources": sources, "vessels": vessels}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()
    previous = json.loads(args.output.read_text(encoding="utf-8")) if args.output.exists() else None
    payload = generate(previous)
    args.output.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Loaded {len(payload['vessels'])} dry-cargo vessel records from {sum(s['status'] == 'loaded' for s in payload['sources'])} Adani pages")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
