#!/usr/bin/env python3
"""Fetch and reconcile the latest Paradip Port Authority daily traffic report."""

from __future__ import annotations

import argparse
import ast
import hashlib
import json
import re
import sys
import tempfile
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import pdfplumber


ARCHIVE_URL = "https://paradipport.gov.in/traffic/"
DEFAULT_PORT = "Paradip Port"
IST = timezone(timedelta(hours=5, minutes=30))
VESSEL_TOKEN = re.compile(r"\b(?:MV\.|MT\.|TSHD)\s+", re.IGNORECASE)


def normalize_name(value: str) -> str:
    value = value.upper().replace("M.V.", "MV.").replace("M.T.", "MT.")
    value = re.sub(r"[^A-Z0-9]+", " ", value)
    return re.sub(r"\s+", " ", value).strip()


def parse_number(value: Any) -> float:
    text = str(value or "").replace(",", "").strip()
    match = re.search(r"-?\d+(?:\.\d+)?", text)
    return float(match.group()) if match else 0.0


def format_number(value: float) -> int | float:
    return int(value) if float(value).is_integer() else value


def parse_report_date(text: str) -> date:
    patterns = [
        r"HELD ON DT:\s*(\d{2})-(\d{2})-(\d{4})",
        r"AS ON\s+(\d{2})-(\d{2})-(\d{4})",
    ]
    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            day, month, year = map(int, match.groups())
            return date(year, month, day)
    raise ValueError("Report date not found in PDF")


def datetime_from_day_time(day_text: str, time_text: str, year: int) -> str:
    day_match = re.search(r"(\d{2})-(\d{2})(?:-(\d{2,4}))?", day_text)
    time_match = re.search(r"(\d{2}):(\d{2})", time_text)
    if not day_match or not time_match:
        return ""
    day, month, supplied_year = day_match.groups()
    resolved_year = int(supplied_year) if supplied_year else year
    if resolved_year < 100:
        resolved_year += 2000
    return f"{resolved_year:04d}-{int(month):02d}-{int(day):02d} {time_match.group(1)}:{time_match.group(2)}"


def cell_datetime(value: str, year: int) -> str:
    lines = [part.strip() for part in str(value or "").splitlines() if part.strip()]
    if len(lines) < 2:
        return ""
    time_value = next((part for part in lines if re.fullmatch(r"\d{2}:\d{2}", part)), "")
    date_value = next((part for part in lines if re.fullmatch(r"\d{2}-\d{2}(?:-\d{2,4})?", part)), "")
    return datetime_from_day_time(date_value, time_value, year)


def cargo_category(cargo: str) -> str:
    cargo_upper = cargo.upper()
    if any(token in cargo_upper for token in ("C.COAL", "H COAL", "PCI COAL", "COKING")):
        return "Coking / PCI Coal"
    if "COAL" in cargo_upper:
        return "Thermal / Steam Coal"
    if any(token in cargo_upper for token in ("I.ORE", "IRON ORE", "PELLET", "F NICKLE", "PIG IRON", "HR. COIL")):
        return "Iron Ore & Pellets"
    if any(token in cargo_upper for token in ("UREA", "ROCK PHOS", "DAP", "AMMONIA", "SULPHUR")):
        return "Fertilizers & Agri Bulk"
    if any(token in cargo_upper for token in ("LIMESTONE", "LM. ST", "GYPSUM", "PETCOKE")):
        return "Limestone, Petcoke & Minerals"
    return "Other Port Traffic"


def operation_from_code(code: str) -> str:
    return "Loading (Export/Coastal)" if str(code).strip().upper() == "L" else "Discharge (Import)"


def vessel_base(name: str, report_date: date, source_url: str) -> dict[str, Any]:
    digest = hashlib.sha1(normalize_name(name).encode("utf-8")).hexdigest()[:10].upper()
    return {
        "record_id": f"PAR-{digest}",
        "port_name": DEFAULT_PORT,
        "state": "Odisha",
        "coast": "East Coast",
        "berth_no": "Pending",
        "vessel_name": name.strip(),
        "vessel_status": "Expected Vessel",
        "cargo_category": "Other Port Traffic",
        "cargo_name": "Not stated",
        "quantity_mt": 0,
        "day_handled_mt": 0,
        "balance_mt": 0,
        "operation": "Discharge (Import)",
        "draft_m": 0,
        "loa_m": 0,
        "beam_m": 0,
        "shipper_receiver": "Not stated",
        "agent": "Not stated",
        "arrival_date": "",
        "berthing_date": "",
        "etc_etd": "Pending port schedule",
        "sailed_at": "",
        "report_date": report_date.isoformat(),
        "source_name": f"Paradip Port Authority DTR ({report_date.strftime('%d-%m-%Y')})",
        "source_url": source_url,
    }


def parse_working(pdf: pdfplumber.PDF, report_date: date, source_url: str) -> list[dict[str, Any]]:
    records: list[dict[str, Any]] = []
    for page in pdf.pages[:2]:
        for table in page.extract_tables() or []:
            for row in table[2:]:
                if not row or not row[0]:
                    continue
                first = str(row[0]).replace("\n", " ")
                marker = VESSEL_TOKEN.search(first)
                if not marker:
                    continue
                berth = first[: marker.start()].strip() or "Pending"
                remainder = first[marker.start():].strip()
                detail_match = re.match(r"((?:MV\.|MT\.|TSHD)\s+.+?)\s+\d+(?:\.\d+)?\s+(.+)$", remainder, re.IGNORECASE)
                if detail_match:
                    name, cargo_detail = detail_match.groups()
                else:
                    name, cargo_detail = remainder, "Not stated"
                cargo = cargo_detail.split(" - ")[0].strip()
                parties = [part.strip() for part in cargo_detail.split(" - ")[1:] if part.strip()]
                record = vessel_base(name, report_date, source_url)
                record.update({
                    "berth_no": berth,
                    "vessel_status": "Working at Berth",
                    "cargo_category": cargo_category(cargo),
                    "cargo_name": cargo,
                    "loa_m": parse_number(row[1] if len(row) > 1 else 0),
                    "beam_m": parse_number(row[2] if len(row) > 2 else 0),
                    "draft_m": parse_number(row[3] if len(row) > 3 else 0),
                    "arrival_date": cell_datetime(row[4] if len(row) > 4 else "", report_date.year),
                    "berthing_date": cell_datetime(row[6] if len(row) > 6 else "", report_date.year),
                    "agent": str(row[7] or "Not stated").strip() if len(row) > 7 else "Not stated",
                    "operation": operation_from_code(row[8] if len(row) > 8 else "D"),
                    "day_handled_mt": format_number(parse_number(row[9] if len(row) > 9 else 0)),
                    "quantity_mt": format_number(parse_number(row[12] if len(row) > 12 else 0)),
                    "balance_mt": format_number(parse_number(row[13] if len(row) > 13 else 0)),
                    "shipper_receiver": " / ".join(parties) if parties else "Not stated",
                    "etc_etd": cell_datetime(row[14] if len(row) > 14 else "", report_date.year) or "Pending port schedule",
                })
                records.append(record)
    return records


def section_text(full_text: str, start: str, end: str) -> str:
    match = re.search(start + r"(.*?)" + end, full_text, re.IGNORECASE | re.DOTALL)
    return match.group(1) if match else ""


def extract_section_names(section: str) -> list[str]:
    names: list[str] = []
    for match in re.finditer(r"(?:^|\s\d+\s+)((?:MV\.|MT\.|TSHD)\s+.+?)(?=\s+(?:PICT/|ICT/|IOB/|GL/)?(?:R|NR)\s+\d|\s+\d{2,3}\.\d{2}\s+\d{2}\.\d{2})", section, re.IGNORECASE | re.MULTILINE):
        names.append(re.sub(r"\s+", " ", match.group(1)).strip())
    return names


def parse_movements(text: str, report_date: date) -> list[dict[str, str]]:
    movement_text = section_text(text, r"D\.\s+BERTHING MOVEMENTS", r"Carried Out")
    results: list[dict[str, str]] = []
    pattern = re.compile(
        r"(?P<date>\d{2}-\d{2}-\d{2})\s+"
        r"(?P<name>(?:MV\.|MT\.|TSHD)\s+.+?)\s+"
        r"(?P<loa>\d+(?:\.\d+)?)\s+(?P<beam>\d+(?:\.\d+)?)\s+(?P<draft>\d+(?:\.\d+)?)\s+"
        r"(?:(?P<qty>[\d,]+)|NO)\s+.+?\s+(?P<purpose>SAILS|BERTHS|SHIFTS)\s+"
        r"(?P<berth>\S+)\s+(?P<time>\d{2}:\d{2})",
        re.IGNORECASE,
    )
    for match in pattern.finditer(movement_text):
        results.append({
            "name": re.sub(r"\s+", " ", match.group("name")).strip(),
            "purpose": match.group("purpose").upper(),
            "berth": match.group("berth"),
            "timestamp": datetime_from_day_time(match.group("date"), match.group("time"), report_date.year),
        })
    return results


def parse_report(pdf_path: Path, source_url: str) -> tuple[date, list[dict[str, Any]], dict[str, int]]:
    with pdfplumber.open(pdf_path) as pdf:
        text = "\n".join(page.extract_text() or "" for page in pdf.pages)
        report_date = parse_report_date(text)
        working = parse_working(pdf, report_date, source_url)
        waiting_text = section_text(text, r"B\.\s+VESSELS WAITING AT ANCHORAGE", r"C\.\s+EXPECTED VESS")
        expected_text = section_text(text, r"C\.\s+EXPECTED VESS\w*", r"D\.\s+BERTHING MOVEMENTS")
        waiting_names = extract_section_names(waiting_text)
        expected_names = extract_section_names(expected_text)
        by_name = {normalize_name(record["vessel_name"]): record for record in working}
        for name, status in [(name, "Waiting at Anchorage") for name in waiting_names] + [(name, "Expected Vessel") for name in expected_names]:
            key = normalize_name(name)
            record = by_name.get(key) or vessel_base(name, report_date, source_url)
            if record["vessel_status"] != "Working at Berth":
                record["vessel_status"] = status
            by_name[key] = record

        movements = parse_movements(text, report_date)
        for movement in movements:
            key = normalize_name(movement["name"])
            record = by_name.get(key) or vessel_base(movement["name"], report_date, source_url)
            if movement["purpose"] == "SAILS":
                record["vessel_status"] = "Sailed"
                record["sailed_at"] = movement["timestamp"]
                record["etc_etd"] = movement["timestamp"]
            elif movement["purpose"] == "BERTHS":
                record["vessel_status"] = "Working at Berth"
                record["berthing_date"] = movement["timestamp"]
                record["berth_no"] = movement["berth"]
            elif movement["purpose"] == "SHIFTS":
                record["vessel_status"] = "Working at Berth"
                record["berth_no"] = movement["berth"]
            by_name[key] = record

        counts = {
            "working": len(working),
            "waiting": len(waiting_names),
            "expected": len(expected_names),
            "movements": len(movements),
        }
        return report_date, list(by_name.values()), counts


def seed_from_html(html_path: Path) -> list[dict[str, Any]]:
    text = html_path.read_text(encoding="utf-8")
    initial_match = re.search(r"const INITIAL_VESSELS = (\[.*?\n\]);", text, re.DOTALL)
    if not initial_match:
        raise ValueError("INITIAL_VESSELS not found in legacy HTML")
    records = json.loads(initial_match.group(1))
    additions_match = re.search(r"const PARADIP_REPORT_ADDITIONS = \[(.*?)\n\s*\]\.map", text, re.DOTALL)
    if additions_match:
        rows = ast.literal_eval("[" + additions_match.group(1) + "]")
        for row in rows:
            record = vessel_base(row[1], date(2026, 10, 29), "https://www.paradipport.gov.in/uploads/2026/10/dtr2910.pdf")
            record.update({
                "record_id": row[0], "vessel_status": row[2], "cargo_category": row[3],
                "cargo_name": row[4], "quantity_mt": row[5], "balance_mt": row[5],
                "operation": row[6], "draft_m": row[7], "loa_m": row[8],
                "shipper_receiver": row[9], "agent": row[10], "arrival_date": row[11],
                "berthing_date": row[12], "berth_no": row[13],
            })
            records.append(record)
    return records


def merge_dataset(existing: list[dict[str, Any]], parsed: list[dict[str, Any]], report_date: date) -> list[dict[str, Any]]:
    non_paradip = [record for record in existing if record.get("port_name") != DEFAULT_PORT]
    previous_paradip = {normalize_name(record.get("vessel_name", "")): record for record in existing if record.get("port_name") == DEFAULT_PORT}
    merged: list[dict[str, Any]] = []
    for new_record in parsed:
        key = normalize_name(new_record["vessel_name"])
        old = previous_paradip.get(key, {})
        combined = {**old, **{k: v for k, v in new_record.items() if v not in (None, "", 0)}}
        combined["report_date"] = report_date.isoformat()
        merged.append(combined)

    cutoff = report_date - timedelta(days=2)
    current_keys = {normalize_name(record["vessel_name"]) for record in merged}
    for old in previous_paradip.values():
        sailed_at = str(old.get("sailed_at") or "")
        if old.get("vessel_status") != "Sailed" or not sailed_at or normalize_name(old.get("vessel_name", "")) in current_keys:
            continue
        try:
            sailed_date = datetime.fromisoformat(sailed_at).date()
        except ValueError:
            continue
        if sailed_date >= cutoff:
            merged.append(old)
    return non_paradip + merged


def latest_report_url(archive_html: str) -> tuple[date, str]:
    candidates: list[tuple[date, str]] = []
    row_pattern = re.compile(
        r"Daily\s+Traffic\s+Report\s+for\s+(\d{2})/(\d{2})/(\d{2,4}).{0,800}?href=[\"']([^\"']+\.pdf)[\"']",
        re.IGNORECASE | re.DOTALL,
    )
    for day_text, month_text, year_text, href in row_pattern.findall(archive_html):
        day, month, year = int(day_text), int(month_text), int(year_text)
        if year < 100:
            year += 2000
        candidates.append((date(year, month, day), urllib.parse.urljoin(ARCHIVE_URL, href)))
    if not candidates:
        raise ValueError("No dated Paradip PDF links found on archive page")
    return max(candidates, key=lambda item: item[0])


def download(url: str, destination: Path) -> bytes:
    from _http_utils import fetch_bytes
    content, _ = fetch_bytes(url, headers={"User-Agent": "IndianPortsDashboard/1.0"}, timeout=15.0, retries=2)
    destination.write_bytes(content)
    return content


def run(args: argparse.Namespace) -> int:
    output_path = Path(args.output)
    existing_payload: dict[str, Any] = {}
    if output_path.exists():
        existing_payload = json.loads(output_path.read_text(encoding="utf-8"))
        existing_records = existing_payload.get("vessels", [])
    else:
        existing_records = seed_from_html(Path(args.legacy_html))

    if args.fixture:
        pdf_path = Path(args.fixture)
        source_url = args.source_url or "https://www.paradipport.gov.in/uploads/2026/10/dtr2910.pdf"
        content = pdf_path.read_bytes()
    else:
        from _http_utils import fetch_text
        archive_html, _ = fetch_text(ARCHIVE_URL, headers={"User-Agent": "IndianPortsDashboard/1.0"}, timeout=15.0, retries=2)
        _, source_url = latest_report_url(archive_html)
        with tempfile.TemporaryDirectory() as temp_dir:
            pdf_path = Path(temp_dir) / "latest.pdf"
            content = download(source_url, pdf_path)
            report_date, parsed_records, counts = parse_report(pdf_path, source_url)
    if args.fixture:
        report_date, parsed_records, counts = parse_report(pdf_path, source_url)

    source_hash = hashlib.sha256(content).hexdigest()
    old_source = existing_payload.get("source", {})
    if old_source.get("sha256") == source_hash and not args.force:
        print(f"No change: {source_url}")
        return 0

    merged = merge_dataset(existing_records, parsed_records, report_date)
    payload = {
        "schema_version": 1,
        "generated_at": datetime.now(IST).isoformat(timespec="seconds"),
        "source": {
            "port": DEFAULT_PORT,
            "archive_url": ARCHIVE_URL,
            "report_url": source_url,
            "report_date": report_date.isoformat(),
            "sha256": source_hash,
            "section_counts": counts,
        },
        "vessels": merged,
    }
    output_path.parent.mkdir(parents=True, exist_ok=True)
    rendered = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    if output_path.exists() and output_path.read_text(encoding="utf-8") == rendered:
        print("No normalized data change")
        return 0
    output_path.write_text(rendered, encoding="utf-8")
    print(f"Updated {output_path}: report {report_date}, {len(merged)} vessels, {counts}")
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", default="data/vessels.json")
    parser.add_argument("--legacy-html", default="index.html")
    parser.add_argument("--fixture")
    parser.add_argument("--source-url")
    parser.add_argument("--force", action="store_true")
    return parser


if __name__ == "__main__":
    try:
        raise SystemExit(run(build_parser().parse_args()))
    except Exception as exc:
        print(f"Paradip refresh failed: {exc}", file=sys.stderr)
        raise
