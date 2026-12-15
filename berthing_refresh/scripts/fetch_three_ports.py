#!/usr/bin/env python3
"""Refresh Kakinada, Visakhapatnam and New Mangalore official line-ups."""

from __future__ import annotations

import argparse
import csv
import hashlib
import io
import json
import re
import subprocess
import urllib.parse
import urllib.request
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pdfplumber
import shutil
from bs4 import BeautifulSoup
from _http_utils import fetch_bytes

ROOT = Path(__file__).resolve().parents[1]
IST = timezone(timedelta(hours=5, minutes=30))
PORTS = {
    "kakinada": ("Kakinada Port", "Andhra Pradesh", "East Coast", "official-terminal", "https://kakinadaseaports.in/?page_id=64"),
    "visakhapatnam": ("Visakhapatnam Port", "Andhra Pradesh", "East Coast", "official-authority", "https://vpt.shipping.gov.in/Template/navigateTemplate/gnt/QmVydGhz"),
    "new-mangalore": ("New Mangalore Port", "Karnataka", "West Coast", "official-authority", "https://newmangaloreport.gov.in/daily-vessel-position"),
}


def fetch(url: str) -> bytes:
    data, _ = fetch_bytes(url, headers={"User-Agent": "PortlineIndia/1.0 (official vessel schedule)"}, timeout=12.0, retries=2)
    return data


def clean(value: object) -> str:
    return re.sub(r"\s+", " ", str(value or "")).strip()


def amount(value: object) -> float | None:
    match = re.search(r"\d[\d,]*(?:\.\d+)?", clean(value))
    return float(match.group().replace(",", "")) if match else None


def category(raw: str) -> tuple[str, str] | None:
    cargo = clean(raw).upper()
    if re.search(r"CRUDE|OIL|HSD|LPG|LNG|AMMONIA|CHEMICAL|TOLUENE|METHANOL|BOX|CONTAINER|BAG|BLOCK|STONE BOULDER|STEEL BEAM|GENERAL CARGO|SHORE CRANE|BARGE|MRPL|VLSFO|FWO|CPO", cargo):
        return None
    if re.search(r"COAL|COKE", cargo):
        return ("Coking / PCI Coal" if "COKING" in cargo else "Thermal / Steam Coal", cargo.title())
    if re.search(r"IRON|I[O.]?[FP]|M\.?ORE|PELLET|MANGANESE", cargo):
        return ("Iron Ore / Pellets", cargo.title())
    if re.search(r"UREA|DAP|APS|SULPHUR|FERTIL|PHOSPHATE|POLYHALITE", cargo):
        return ("Fertilizers / Raw Materials", cargo.title())
    if re.search(r"ALUMINA|BAUXITE|LIMESTONE|CLINKER|CEMENT|GYPSUM|DOLOMITE", cargo):
        return ("Limestone, Petcoke & Minerals", cargo.title())
    return None


def date_from_text(raw: str, year: int) -> str:
    match = re.search(r"\b(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?\b", clean(raw))
    if not match:
        return ""
    day, month, stated_year = match.groups()
    y = int(stated_year) if stated_year else year
    if y < 100:
        y += 2000
    try:
        return datetime(y, int(month), int(day)).date().isoformat()
    except ValueError:
        return ""


def record(key: str, name: str, status: str, cargo_raw: str, report_date: str, source_url: str, index: int, **fields) -> dict | None:
    cargo = category(cargo_raw)
    name = clean(name).strip(" .")
    if not cargo or not name or name.upper() in {"NIL", "VACANT", "----"} or re.search(r"\b(?:TUG|BARGE|TANKER)\b", name, re.I):
        return None
    port, state, coast, source_type, _ = PORTS[key]
    return {"record_id": f"{key.upper()}-OFFICIAL-{index:03d}", "port_name": port, "state": state,
            "coast": coast, "berth_no": fields.get("berth_no") or "To be allotted", "vessel_name": name,
            "vessel_status": status, "cargo_category": cargo[0], "cargo_name": clean(cargo_raw),
            "quantity_mt": fields.get("quantity_mt"), "day_handled_mt": None, "balance_mt": fields.get("balance_mt"),
            "operation": fields.get("operation") or "Not published", "draft_m": fields.get("draft_m"),
            "loa_m": fields.get("loa_m"), "beam_m": None, "shipper_receiver": "Not published",
            "agent": fields.get("agent") or "Not published", "arrival_date": fields.get("arrival_date") or "",
            "berthing_date": fields.get("berthing_date") or "", "etc_etd": fields.get("etc_etd") or "",
            "eta": fields.get("eta") or "", "report_date": report_date, "source_report_date": report_date,
            "source_type": source_type, "source_name": f"{port} official vessel schedule", "source_url": source_url}


def pdf_pages(data: bytes) -> list[str]:
    with pdfplumber.open(io.BytesIO(data)) as pdf:
        return [page.extract_text() or "" for page in pdf.pages]


def parse_visakhapatnam(index_html: bytes) -> tuple[list[dict], dict]:
    soup = BeautifulSoup(index_html, "html.parser")
    choices = []
    for link in soup.find_all("a", href=True):
        url = link["href"]
        if "Berthing_Programme" not in url:
            continue
        text = link.parent.parent.get_text(" ", strip=True)
        date = date_from_text(text, datetime.now(IST).year)
        if date:
            choices.append((date, url))
    if not choices:
        raise ValueError("No dated official berthing programme link")
    report_date, original_url = max(choices)
    # Both official hosts serve this document; the mirror has a complete TLS chain.
    pdf_url = urllib.parse.urlparse(original_url)._replace(netloc="vizagport.com").geturl()
    data = fetch(pdf_url)
    pages = pdf_pages(data)
    if len(pages) < 2 or "VISAKHAPATNAM PORT AUTHORITY" not in pages[1].upper():
        raise ValueError("Unexpected Visakhapatnam document format")
    stated = re.search(r"On\s+\w+,\s+(\w+\s+\d{1,2},\s+\d{4})", pages[1], re.I)
    if not stated or datetime.strptime(stated.group(1), "%B %d, %Y").date().isoformat() != report_date:
        raise ValueError("Visakhapatnam index/PDF report dates disagree")
    rows = []
    for line in pages[1].splitlines():
        match = re.match(r"^([A-Z][A-Z0-9 .-]{1,12})\s+(m\.v|m\.t)\s+(.+?)\s+(\d{2}\.\d{2}\.\d{4}|UNDER PROGRESS)\s+(\d{2}\.\d{2})?\s+(.+?)\s+([IE]/.+?)\s+([\d,]+)\s+([\d,]+)\s+([\d,]+)$", line, re.I)
        if not match:
            alternate = re.match(r"^([A-Z][A-Z0-9 .-]{1,12})\s+(m\.v|m\.t)\s+(.+?)\s+UNDER PROGRESS\s+(.+?)\s+([IE]/.+?)\s+([\d,]+)\s+([\d,]+)\s+([\d,]+)$", line, re.I)
            if not alternate:
                continue
            berth, _, name, agent, cargo, today, total, balance = alternate.groups()
            day, hour = "UNDER PROGRESS", None
        else:
            berth, _, name, day, hour, agent, cargo, today, total, balance = match.groups()
        cargo = re.sub(r"^[IE]/", "", cargo).strip()
        row = record("visakhapatnam", name, "Working at Berth", cargo, report_date, pdf_url, len(rows)+1,
                     berth_no=berth.strip(), berthing_date=(date_from_text(day, int(report_date[:4])) + (" " + hour.replace(".", ":") if hour else "")) if day != "UNDER PROGRESS" else "",
                     agent=agent, quantity_mt=amount(total), balance_mt=amount(balance))
        if row:
            rows.append(row)
    # Expected and waiting entries are on page one. Keep only lines with a named vessel and stated cargo.
    for line in pages[0].splitlines():
        match = re.match(r"^\s*(?:\d+\s+)?(?:\uf0fc)?m\.v\s+(.+?)\s+(\d[\d,]*)\s+T\s+(.+?)\s+A/C\b", line, re.I)
        if not match:
            continue
        before, quantity, cargo = match.groups()
        bits = re.split(r"\b(?:ROADS|AM|PM)\b", before, maxsplit=1, flags=re.I)
        prefix = bits[0]
        name = re.split(r"\s+(?:SINGAPORE|PANAMA|LIBERIA|MALTA|INDIAN|M\.ISLANDS|BAHAMAS|CHINA|LUXEMBOURG|HONGKONG|PHILIPPINES)\b", prefix, maxsplit=1, flags=re.I)[0]
        status = "Waiting at Anchorage" if re.search(r"\bROADS\b", before) else "Expected Vessel"
        eta_match = re.search(r"\b(\d{1,2}-[A-Za-z]{3})\b", before)
        eta = ""
        if eta_match:
            try:
                eta = datetime.strptime(f"{eta_match.group(1)}-{report_date[:4]}", "%d-%b-%Y").date().isoformat()
            except ValueError:
                pass
        row = record("visakhapatnam", name, status, cargo, report_date, pdf_url, len(rows)+1,
                     quantity_mt=amount(quantity), eta=eta, arrival_date=eta if status == "Waiting at Anchorage" else "")
        if row:
            rows.append(row)
    if not rows:
        raise ValueError("No dry-bulk rows in dated Visakhapatnam report")
    return rows, {"report_date": report_date, "document_url": pdf_url, "sha256": hashlib.sha256(data).hexdigest(), "date_basis": "PDF heading confirmed against official index"}


def parse_new_mangalore(page_html: bytes, date: str) -> tuple[list[dict], dict]:
    soup = BeautifulSoup(page_html, "html.parser")
    iframe = soup.find("iframe", attrs={"data-src": True})
    if not iframe or ".pdf" not in iframe["data-src"].lower():
        raise ValueError("No dated vessel-position PDF on official page")
    pdf_url = urllib.parse.urljoin(PORTS["new-mangalore"][4], iframe["data-src"])
    data = fetch(pdf_url)
    with pdfplumber.open(io.BytesIO(data)) as pdf:
        text = "\n".join(page.extract_text() or "" for page in pdf.pages)
        tables = [table for page in pdf.pages for table in page.extract_tables()]
    match = re.search(r"DATE\s*:\s*(\d{2}-\d{2}-\d{4})", text)
    report_date = date_from_text(match.group(1), int(date[:4])) if match else ""
    if report_date != date or not tables:
        raise ValueError("New Mangalore page/PDF dates disagree or table missing")
    rows, section = [], "working"
    for cells in tables[0]:
        first = clean(cells[0] if cells else "").upper()
        if "VESSELS WAITING AT ANCHORAGE" in first:
            section = "waiting"; continue
        if "VESSELS EXPECTED" in first:
            section = "expected"; continue
        if first.startswith("POST OPERATION"):
            break
        if not cells or len(cells) < 12 or not re.match(r"^\d+(?:\([A-Z ]+\))?$", first):
            continue
        if section == "working":
            name = re.sub(r"\s*\([^)]*\)\s*$", "", clean(cells[1]))
            cargo = clean(cells[6]); handled = amount(cells[10]); balance = amount(cells[11]); qty = (handled + balance) if handled is not None and balance is not None else None; berth = first
            arrival = date_from_text(cells[4], int(date[:4])); berthed = date_from_text(cells[5], int(date[:4]))
            eta = ""; etd = date_from_text(cells[12], int(date[:4])); agent = clean(cells[7]); loa = amount(cells[3])
        elif section == "waiting":
            name = re.sub(r"\s*\([^)]*\)\s*$", "", clean(cells[1]))
            cargo = clean(cells[7]); qty = amount(cells[10]); balance = None; berth = "Anchorage"
            arrival = date_from_text(cells[4], int(date[:4])); berthed = ""; eta = ""; etd = ""; agent = clean(cells[8]); loa = amount(cells[3])
        else:
            name = clean(cells[1]); cargo = clean(cells[7]); qty = amount(cells[11]); balance = None; berth = "To be allotted"
            arrival = ""; berthed = ""; eta = date_from_text(cells[5], int(date[:4])); etd = ""; agent = clean(cells[9]); loa = amount(cells[4])
        row = record("new-mangalore", name, {"working":"Working at Berth","waiting":"Waiting at Anchorage","expected":"Expected Vessel"}[section],
                     cargo, report_date, pdf_url, len(rows)+1, berth_no=berth, quantity_mt=qty, balance_mt=balance,
                     arrival_date=arrival, berthing_date=berthed, eta=eta, etc_etd=etd, agent=agent, loa_m=loa,
                     operation="Loading (Export)" if "(L)" in cargo else "Discharge (Import)")
        if row:
            rows.append(row)
    # The published proceedings append movements after the meeting. Sailed calls
    # must not remain in the active berth list.
    movements = text.split("MOVEMENTS", 1)[-1] if "MOVEMENTS" in text else ""
    sailed = {clean(name).upper() for name in re.findall(r"\b([A-Z][A-Z ]{3,})\s+SAILS\s+AT\b", movements)}
    rows = [row for row in rows if row["vessel_name"].upper() not in sailed]
    movement_date = report_date
    for line in movements.splitlines():
        if re.fullmatch(r"\d{2}-\d{2}-\d{4}", line.strip()):
            movement_date = date_from_text(line, int(date[:4]))
            continue
        if not movement_date or movement_date > datetime.now(IST).date().isoformat():
            continue
        berth_match = re.search(r"^\s*(?:\d+\s+)?(.+?)\s+BERTHS\s+AT\s+B\.NO\.\s*([A-Z0-9]+)\s+AT\s+(\d{2}:\d{2})", line, re.I)
        if berth_match:
            vessel, berth, hour = berth_match.groups()
            for row in rows:
                if row["vessel_name"].upper() == clean(vessel).upper():
                    row["vessel_status"] = "Working at Berth"
                    row["berth_no"] = berth
                    row["berthing_date"] = f"{movement_date} {hour}"
                    row["eta"] = ""
    if not rows:
        raise ValueError("No dry-bulk rows in dated New Mangalore report")
    return rows, {"report_date": report_date, "document_url": pdf_url, "sha256": hashlib.sha256(data).hexdigest(), "date_basis": "PDF operation-meeting heading"}


def parse_kakinada(page_html: bytes) -> tuple[list[dict], dict]:
    soup = BeautifulSoup(page_html, "html.parser")
    image = next((link.get("href") for link in soup.find_all("a", href=True) if "vsl.jpg" in link.get("href", "").lower()), None)
    if not image:
        raise ValueError("Official vessel schedule image missing")
    image_url = urllib.parse.urljoin(PORTS["kakinada"][4], image)
    tesseract_bin = shutil.which("tesseract")
    if not tesseract_bin:
        raise RuntimeError("Kakinada OCR binary unavailable on host; retained last official snapshot")
    data = fetch(image_url)
    try:
        from PIL import Image
        picture = Image.open(io.BytesIO(data))
        width = picture.width
        tsv = subprocess.run([tesseract_bin, "stdin", "stdout", "--psm", "11", "tsv"], input=data,
                             stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=60, check=True).stdout.decode("utf-8", "replace")
    except (FileNotFoundError, subprocess.CalledProcessError, subprocess.TimeoutExpired) as exc:
        raise RuntimeError("Kakinada image OCR unavailable; retained last official snapshot") from exc
    lines = defaultdict(list)
    for word in csv.DictReader(io.StringIO(tsv), delimiter="\t"):
        token = clean(word.get("text"))
        if token:
            key = (word["block_num"], word["par_num"], word["line_num"])
            lines[key].append((int(word["left"]), int(word["top"]), token))
    line_items = [(min(y for _, y, _ in words), words) for words in lines.values()]
    line_items.sort(key=lambda item: item[0])
    header = " ".join(token for y, words in line_items if y < picture.height * .05 for _, _, token in words)
    match = re.search(r"KAKINADA\s+ON\s+(\d{1,2})(?:ST|ND|RD|TH)?\s+(\w+)\s*,?\s*(\d{4})", header, re.I)
    if not match:
        raise ValueError("Kakinada image report date could not be verified")
    report_date = datetime.strptime(f"{match.group(1)} {match.group(2)} {match.group(3)}", "%d %B %Y").date().isoformat()
    waiting_y = next((y for y, words in line_items if "WAITING" in " ".join(t for _, _, t in words).upper() and "ANCHORAGE" in " ".join(t for _, _, t in words).upper()), None)
    expected_y = next((y for y, words in line_items if "VESSELS" in " ".join(t for _, _, t in words).upper() and "EXPECTED" in " ".join(t for _, _, t in words).upper()), None)
    if waiting_y is None or expected_y is None or expected_y <= waiting_y:
        raise ValueError("Kakinada image section headings could not be verified")
    rows = []
    for y, words in line_items:
        aligned = sorted((x, t) for _, group in line_items for x, top, t in group if abs(top-y) <= 18)
        left = " ".join(t for x, t in aligned if width*.035 < x < width*.21).upper()
        vessel = re.search(r"\bM[. ]?[VT][. ]?\s*([A-Z][A-Z0-9 .-]+)", left)
        if not vessel:
            continue
        name = clean(vessel.group(1))
        # PSM 11 commonly emits each table cell as a separate OCR line.
        cargo = " ".join(t for x, t in aligned if width*.355 < x < width*.45)
        quantity = " ".join(t for x, t in aligned if width*.505 < x < width*.555)
        section = "working" if y < waiting_y else "waiting" if y < expected_y else "expected"
        raw_date = " ".join(t for x, t in aligned if width*.29 < x < width*.36)
        eta = date_from_text(raw_date, int(report_date[:4])) if section == "expected" else ""
        row = record("kakinada", name, {"working":"Working at Berth","waiting":"Waiting at Anchorage","expected":"Expected Vessel"}[section],
                     cargo, report_date, image_url, len(rows)+1, quantity_mt=amount(quantity), eta=eta,
                     berth_no="Anchorage" if section == "waiting" else "Not published" if section == "working" else "To be allotted")
        if row:
            rows.append(row)
    if not rows:
        raise ValueError("Kakinada OCR found no verifiable dry-bulk rows")
    return rows, {"report_date": report_date, "document_url": image_url, "sha256": hashlib.sha256(data).hexdigest(), "date_basis": "Date printed in official schedule image; OCR reviewed"}


def generate(key: str) -> dict:
    port, _, _, source_type, url = PORTS[key]
    if key == "new-mangalore":
        today = datetime.now(IST).date()
        errors = []
        for candidate in (today, today - timedelta(days=1)):
            dated_url = f"{url}?field_date_value={candidate.isoformat()}"
            try:
                rows, meta = parse_new_mangalore(fetch(dated_url), candidate.isoformat())
                break
            except ValueError as exc:
                errors.append(str(exc))
        else:
            raise ValueError("No report for today or previous day: " + "; ".join(errors))
    elif key == "visakhapatnam":
        rows, meta = parse_visakhapatnam(fetch("https://vizagport.com/Template/navigateTemplate/gnt/QmVydGhz"))
    else:
        rows, meta = parse_kakinada(fetch(url))
    report_date = meta["report_date"]
    if report_date > datetime.now(IST).date().isoformat():
        raise ValueError("Future-dated official report")
    now = datetime.now(IST).isoformat()
    source = {"port_name": port, "status": "loaded", "source_type": source_type, "source_url": url,
              "report_date": report_date, "retrieved_at": now, "last_successful_check": now,
              "freshness_status": "fresh" if report_date == now[:10] else "previous-day-report" if report_date == (datetime.now(IST).date()-timedelta(days=1)).isoformat() else "older-report",
              "record_count": len(rows), "section_counts": {status: sum(r["vessel_status"] == status for r in rows) for status in ("Working at Berth", "Waiting at Anchorage", "Expected Vessel")},
              "document_url": meta["document_url"], "sha256": meta["sha256"], "freshness_basis": meta["date_basis"]}
    for row in rows:
        row["source_retrieved_at"] = now
    return {"schema_version": 1, "generated_at": now, "sources": [source], "vessels": rows}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("port", choices=PORTS)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    target = args.output or ROOT / "data" / f"{args.port}-port.json"
    previous = json.loads(target.read_text(encoding="utf-8")) if target.exists() else None
    try:
        payload = generate(args.port)
    except Exception as exc:
        if previous is None:
            raise
        source = previous["sources"][0]
        payload = {**previous, "sources": [{**source, "status": "source_unavailable", "last_attempt": datetime.now(IST).isoformat(),
                                              "note": f"Official refresh failed: {exc}"}]}
    target.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{args.port}: {len(payload['vessels'])} rows; {payload['sources'][0]['report_date']}; {payload['sources'][0]['status']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
