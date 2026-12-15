#!/usr/bin/env python3
"""Fetch Kamarajar Port's official in-port, anchorage and expected vessel tables."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import urllib.parse
import urllib.request
from datetime import datetime, timezone, timedelta
from html.parser import HTMLParser
from pathlib import Path
from bs4 import BeautifulSoup


from _http_utils import fetch_text, preserve_previous_payload

IST = timezone(timedelta(hours=5, minutes=30))
ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "data" / "kamarajar-port.json"
BASE_URL = "https://www.kamarajarport.in/vessels-in-port"
SECTIONS = [
    ("in-port", BASE_URL, "Working at Berth"),
    ("anchorage", f"{BASE_URL}/vessels-waiting-anchorage", "Waiting at Anchorage"),
    ("expected", f"{BASE_URL}/vessels-expected", "Expected Vessel"),
]
DRY_BULK = re.compile(r"coal|coke|ore|limestone|dolomite|fertili|urea|sulphur|clinker|gypsum|pellet|bauxite|alumina|barytes", re.I)


class TableParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_cell = False
        self.cell = []
        self.row = []
        self.rows = []

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.row = []
        elif tag in {"td", "th"}:
            self.in_cell = True
            self.cell = []

    def handle_data(self, data):
        if self.in_cell:
            self.cell.append(data)

    def handle_endtag(self, tag):
        if tag in {"td", "th"} and self.in_cell:
            self.row.append(re.sub(r"\s+", " ", " ".join(self.cell)).strip())
            self.in_cell = False
        elif tag == "tr" and self.row:
            self.rows.append(self.row[:])


def fetch(url: str) -> tuple[str, str | None]:
    html, headers = fetch_text(url, timeout=10.0, retries=2)
    return html, headers.get("Last-Modified") or headers.get("last-modified")


def parse_date(value: str) -> str:
    value = value.strip()
    if value in {"", "-"}:
        return ""
    for fmt in ("%d-%m-%Y", "%d-%m-%Y %H:%M"):
        try:
            return datetime.strptime(value, fmt).strftime("%Y-%m-%d")
        except ValueError:
            pass
    return ""


def snapshot_date(html: str) -> str:
    """Only the page's stated snapshot date qualifies; vessel ETAs and sailings do not."""
    match = re.search(r"(?:vessels\s+(?:in\s+port|waiting|expected)\s+)?as\s+on\s+(\d{1,2}[-./]\d{1,2}[-./]\d{4})", html, re.I)
    if not match:
        return ""
    return parse_date(match.group(1).replace("/", "-").replace(".", "-"))


def cargo_category(cargo: str) -> str:
    upper = cargo.upper()
    if "COAL" in upper:
        return "Thermal / Steam Coal"
    if any(token in upper for token in ("ORE", "PELLET")):
        return "Iron Ore / Pellets"
    if any(token in upper for token in ("FERT", "UREA", "SULPHUR")):
        return "Fertilizers / Raw Materials"
    return "Other Dry Bulk"


def section_pages(html: str, url: str) -> list[str]:
    """Follow the official section's numbered pages without leaving that section."""
    pages = {1: url}
    for link in BeautifulSoup(html, "html.parser").find_all("a", href=True):
        target = urllib.parse.urljoin(url, link["href"])
        original = urllib.parse.urlparse(url)
        parsed = urllib.parse.urlparse(target)
        if (parsed.netloc, parsed.path) != (original.netloc, original.path):
            continue
        page = urllib.parse.parse_qs(parsed.query).get("page", [""])[0]
        if page.isdigit() and 1 < int(page) <= 30:
            pages[int(page)] = target
    return [pages[number] for number in sorted(pages)]


def reconcile(rows: list[dict]) -> list[dict]:
    priority = {"Working at Berth": 3, "Waiting at Anchorage": 2, "Expected Vessel": 1}
    selected = {}
    for row in rows:
        key = re.sub(r"[^A-Z0-9]", "", row["vessel_name"].upper())
        if key not in selected or priority[row["vessel_status"]] > priority[selected[key]["vessel_status"]]:
            selected[key] = row
    return list(selected.values())


def parse_section(html: str, section: str, status: str, url: str) -> list[dict]:
    parser = TableParser()
    parser.feed(html)
    result = []
    for row in parser.rows:
        if len(row) < 9 or not row[0].isdigit() or not DRY_BULK.search(row[2]):
            continue
        quantity_match = re.search(r"[\d,]+", row[7])
        quantity = int(quantity_match.group().replace(",", "")) if quantity_match else None
        arrival, berthed, sailing = map(parse_date, row[3:6])
        result.append({
            "record_id": f"KAM-OFFICIAL-{section.upper()}-{int(row[0]):03d}", "port_name": "Kamarajar Port (Ennore)",
            "state": "Tamil Nadu", "coast": "East Coast", "berth_no": row[6] or ("Outer Anchorage" if section == "anchorage" else "To be allotted"),
            "vessel_name": row[1], "vessel_status": status, "cargo_category": cargo_category(row[2]), "cargo_name": row[2],
            "quantity_mt": quantity, "day_handled_mt": None, "balance_mt": quantity,
            "operation": "Loading / Discharge not published", "draft_m": None, "loa_m": None, "beam_m": None,
            "shipper_receiver": "Kamarajar Port", "agent": row[8], "arrival_date": arrival,
            "berthing_date": berthed if section == "in-port" else "", "eta": arrival if section == "expected" else "",
            "etc_etd": sailing if section == "in-port" else "", "report_date": "", "source_type": "official-authority",
            "source_name": f"Kamarajar Port official — {section}", "source_url": url,
        })
    return result


def generate() -> dict:
    all_vessels, section_meta, hashes, stated_dates = [], [], [], []
    errors = []
    retrieved_at = datetime.now(IST).isoformat()
    for section, url, status in SECTIONS:
        try:
            html, last_modified = fetch(url)
            pages = section_pages(html, url)
            page_contents = [html]
            for page in pages[1:]:
                try:
                    page_contents.append(fetch(page)[0])
                except Exception as exc:
                    errors.append(f"{section} page failed: {exc}")
            rows = [row for page_html in page_contents for row in parse_section(page_html, section, status, url)]
            all_vessels.extend(rows)
            hashes.append(hashlib.sha256("".join(page_contents).encode()).hexdigest())
            section_meta.append({"section": section, "url": url, "record_count": len(rows), "page_count": len(page_contents), "last_modified": last_modified})
            if section in {"in-port", "anchorage"} and snapshot_date(html):
                stated_dates.append(snapshot_date(html))
        except Exception as exc:
            errors.append(f"{section}: {exc}")
            section_meta.append({"section": section, "url": url, "record_count": 0, "error": str(exc)})
    if not hashes:
        raise RuntimeError("; ".join(errors) or "All Kamarajar sections unreachable")
    all_vessels = reconcile(all_vessels)
    report_date = max(stated_dates) if stated_dates else ""
    age = (datetime.now(IST).date() - datetime.strptime(report_date, "%Y-%m-%d").date()).days if report_date else None
    freshness = "fresh" if age == 0 else "future-report" if age is not None and age < 0 else "older-report" if age is not None else "date-unavailable"
    for vessel in all_vessels:
        vessel.update({"report_date": report_date, "source_report_date": report_date, "source_retrieved_at": retrieved_at,
                       "freshness_status": freshness, "source_age_days": age})
    note_parts = []
    if not report_date:
        note_parts.append("The source page does not state a calendar snapshot date; vessel arrival and sailing dates cannot verify freshness.")
    if errors:
        note_parts.append("Partial section warnings: " + "; ".join(errors))
    source = {"port_name":"Kamarajar Port (Ennore)", "status":"loaded", "source_type":"official-authority",
              "source_url":BASE_URL, "report_date":report_date, "retrieved_at":retrieved_at, "age_days":age,
              "freshness_status":freshness, "record_count":len(all_vessels), "sections":section_meta,
              "note":" ".join(note_parts),
              "sha256":hashlib.sha256("".join(hashes).encode()).hexdigest()}
    return {"schema_version":1, "generated_at":retrieved_at, "sources":[source], "vessels":all_vessels}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()
    try:
        payload = generate()
    except Exception as exc:
        default_source = [{
            "port_name": "Kamarajar Port (Ennore)",
            "status": "source_unavailable",
            "source_type": "official-authority",
            "source_url": BASE_URL,
            "report_date": "",
            "record_count": 0,
        }]
        payload = preserve_previous_payload(
            args.output,
            f"Official Kamarajar refresh failed: {exc}",
            default_sources=default_source,
        )
    args.output.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    source = payload["sources"][0]
    print(f"Loaded {len(payload['vessels'])} Kamarajar dry-bulk records; report date {source.get('report_date') or 'unavailable'} ({source.get('freshness_status') or source.get('status')})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
