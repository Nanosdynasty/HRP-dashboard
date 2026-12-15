#!/usr/bin/env python3
"""Read dated public V-Ocean sheets; never infer a snapshot date from vessel ETAs."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from _http_utils import fetch_text, preserve_previous_payload

IST = timezone(timedelta(hours=5, minutes=30))
ROOT = Path(__file__).resolve().parents[1]
REGISTRY = ROOT / "data" / "v-ocean-registry.json"
OUTPUT = ROOT / "data" / "v-ocean-ports.json"
ORIGIN = "https://www.voceanship.com"
PORT_GEO = {
    "Paradip Port": ("Odisha", "East Coast"), "Mundra Port": ("Gujarat", "West Coast"),
    "Krishnapatnam Port": ("Andhra Pradesh", "East Coast"), "Dhamra Port": ("Odisha", "East Coast"),
    "Deendayal Port (Kandla / Tuna)": ("Gujarat", "West Coast"),
    "Hazira Port": ("Gujarat", "West Coast"), "Dahej Port": ("Gujarat", "West Coast"),
    "Haldia Port (SMPK)": ("West Bengal", "East Coast"), "Mormugao Port": ("Goa", "West Coast"),
    "Kamarajar Port (Ennore)": ("Tamil Nadu", "East Coast"), "Chennai Port": ("Tamil Nadu", "East Coast"),
    "Gangavaram Port": ("Andhra Pradesh", "East Coast"), "Kakinada Port": ("Andhra Pradesh", "East Coast"),
    "Karaikal Port": ("Puducherry", "East Coast"), "Pipavav Port": ("Gujarat", "West Coast"),
    "JSW Dharamtar Port": ("Maharashtra", "West Coast"), "New Mangalore Port": ("Karnataka", "West Coast"),
    "Visakhapatnam Port": ("Andhra Pradesh", "East Coast"),
    "V.O. Chidambaranar Port (Tuticorin)": ("Tamil Nadu", "East Coast"),
    "Mumbai Port": ("Maharashtra", "West Coast"), "Gopalpur Port": ("Odisha", "East Coast"),
}
DRY_TERMS = {
    "COKING COAL": "Coking / PCI Coal", "PCI COAL": "Coking / PCI Coal",
    "COAL": "Thermal / Steam Coal", "COKE": "Coking / PCI Coal",
    "IRON ORE": "Iron Ore & Pellets", "PELLET": "Iron Ore & Pellets",
    "IOP": "Iron Ore & Pellets", "LIMESTONE": "Limestone, Petcoke & Minerals",
    "LIME STONE": "Limestone, Petcoke & Minerals", "PETCOKE": "Limestone, Petcoke & Minerals",
    "PET COKE": "Limestone, Petcoke & Minerals", "MOP": "Fertilizers & Agri Bulk",
    "DAP": "Fertilizers & Agri Bulk", "UREA": "Fertilizers & Agri Bulk",
    "PHOSPHATE": "Fertilizers & Agri Bulk", "SULPHATE": "Fertilizers & Agri Bulk",
    "SULFATE": "Fertilizers & Agri Bulk", "WHEAT": "Fertilizers & Agri Bulk",
    "RICE": "Fertilizers & Agri Bulk", "SUGAR": "Fertilizers & Agri Bulk",
    "LENTIL": "Fertilizers & Agri Bulk", "PEAS": "Fertilizers & Agri Bulk",
    "CLAY": "Other Dry Bulk", "FELDSPAR": "Other Dry Bulk",
    "BAUXITE": "Other Dry Bulk", "BARYTES": "Other Dry Bulk",
    "GYPSUM": "Other Dry Bulk", "CLINKER": "Other Dry Bulk",
    "SODA ASH": "Other Dry Bulk", "SALT": "Other Dry Bulk",
    "AGGREGATE": "Other Dry Bulk", "AGRREGATE": "Other Dry Bulk",
    "S COAL": "Thermal / Steam Coal", "T COAL": "Thermal / Steam Coal",
    "GB": "Other Dry Bulk", "NPK": "Fertilizers & Agri Bulk",
    "METCOKE": "Coking / PCI Coal", "MANGANESE ORE": "Iron Ore & Pellets",
}
NON_DRY = re.compile(r"CONTAINER|\bTEU\b|CRUDE|\bOIL\b|\bLNG\b|\bLPG\b|CHEMICAL|\bCPO\b|\bHSD\b|\bCSFO\b|\bCDSBO\b|\bPFAD\b|\bPROJ(?:ECT)?\b|STEEL|AUTOMOBILE|PINE LOG|TIMBER|BALLAST|\bNIL\b", re.I)
NAME_HEADERS = ("VESSEL NAME", "VESSELS NAME", "VSL NAME", "VSL NM", "VESSEL", "VSL")


def clean(value: str) -> str:
    return re.sub(r"\s+", " ", value or "").strip()


def request_text(url: str) -> str:
    text, _ = fetch_text(
        url,
        headers={"User-Agent": "Mozilla/5.0 (compatible; PortlineIndia/1.0)"},
        timeout=12.0,
        retries=2,
    )
    return text


def request_json(base: str, key: str, table: str, params: dict) -> list[dict]:
    url = f"{base}/rest/v1/{table}?{urllib.parse.urlencode(params)}"
    text, _ = fetch_text(
        url,
        headers={
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "User-Agent": "PortlineIndia/1.0",
        },
        timeout=12.0,
        retries=2,
    )
    return json.loads(text)


def extract_supabase_client(bundle: str) -> tuple[str, str] | None:
    """Locate a Supabase project URL and anon JWT without relying on minified variable names."""
    for match in re.finditer(r'https://[a-z0-9-]+\.supabase\.co\b', bundle):
        base = match.group(0)
        window_start = max(0, match.start() - 250)
        window_end = min(len(bundle), match.end() + 450)
        jwt = re.search(r'(eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})', bundle[window_start:window_end])
        if jwt:
            return base, jwt.group(1)
    return None


def public_client() -> tuple[str, str]:
    html = request_text(f"{ORIGIN}/country/india/vessel-schedule-line-up")
    candidates = re.findall(r'(?:src|href)="(/assets/[^"]+\.js)"', html)
    ordered = sorted(dict.fromkeys(candidates), key=lambda path: 0 if "index-" in path else 1)
    if not ordered:
        raise ValueError("V-Ocean public client bundle unavailable")
    for asset_path in ordered[:8]:
        bundle = request_text(ORIGIN + asset_path)
        found = extract_supabase_client(bundle)
        if found:
            return found
    raise ValueError("V-Ocean public read-only client unavailable")


def snapshot_date(tsv: str, line_date: str) -> date:
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", line_date or ""):
        raise ValueError("missing sheet report date")
    sheet_date = date.fromisoformat(line_date)
    heading = " ".join(tsv.splitlines()[:4])
    match = re.search(r"(?<!\d)(\d{1,2})[.\-/](\d{1,2})[.\-/](20\d{2})(?!\d)", heading)
    if not match:
        raise ValueError("report date missing from sheet heading")
    heading_date = date(int(match.group(3)), int(match.group(2)), int(match.group(1)))
    if heading_date != sheet_date:
        raise ValueError("sheet date disagrees with heading date")
    return sheet_date


def parse_time(value: str) -> str:
    value = clean(value)
    for fmt in ("%d-%b-%y %H:%M", "%d-%b-%Y %H:%M", "%d-%m-%Y %H:%M", "%d.%m.%Y %H:%M", "%Y-%m-%d %H:%M", "%d-%b-%y", "%d-%b-%Y", "%d-%m-%Y", "%d.%m.%Y", "%Y-%m-%d"):
        try:
            parsed = datetime.strptime(value, fmt)
            return parsed.strftime("%Y-%m-%d %H:%M") if "%H" in fmt else parsed.strftime("%Y-%m-%d")
        except ValueError:
            continue
    return ""


def cargo_category(value: str) -> str:
    upper = clean(value).upper().replace(".", " ")
    if not upper or NON_DRY.search(upper):
        return ""
    return next((category for term, category in DRY_TERMS.items() if term in upper), "")


def quantity_mt(value: str) -> float | None:
    cleaned = clean(value).replace(",", "")
    if not re.fullmatch(r"\d+(?:\.\d+)?", cleaned):
        return None
    result = float(cleaned)
    return result if result > 0 else None


def normalized_name(value: str) -> str:
    return re.sub(r"[^A-Z0-9]", "", re.sub(r"^(?:M\.?V\.?|M\.?T\.?)\s*", "", value.upper()))


def section_of(cells: list[str]) -> str:
    text = " ".join(cells[:2]).upper()
    if re.search(r"WAITING VESSELS|VESSELS WAITING|VESSEL AT WAITING|AT ANCHORAGE|WORKING AT ANCHORAGE", text):
        return "anchorage"
    if re.search(r"EXPECTED VESSELS?|VESSELS? EXPECTED|NOMINATED VESSELS|TENTATIVE BERTHING MOVEMENTS|^DUE$", text):
        return "expected"
    if re.search(r"VESSELS AT BERTH|VESSEL AT BERTH|BERTHED VESSELS|BERHTED VESSELS|VESSELS WORKING|WORKING VESSELS|WORKING VSLS|VESSEL WORKING", text):
        return "berth"
    return ""


def header_map(cells: list[str]) -> dict[str, int] | None:
    headers = [clean(c).upper() for c in cells]
    name = next((i for i, h in enumerate(headers) if any(h == n or h.startswith(n + " ") for n in NAME_HEADERS)), None)
    cargo = next((i for i, h in enumerate(headers) if h in {"CARGO", "CGO", "COAL"} or h.startswith("CARGO ") or h.startswith("CGO ")), None)
    if name is None or cargo is None:
        return None
    def index(*patterns: str) -> int:
        return next((i for i, h in enumerate(headers) if any(p in h for p in patterns)), -1)
    return {"name": name, "cargo": cargo, "berth": index("BERTH"), "quantity": index("QTY", "QUANTITY"),
            "arrival": index("ARVD", "ARRIVED", "ARRIVAL", "ETA"), "berthing": index("BERTHED", "MADE FAST", "ETB"),
            "etc": index("ETC", "ETD"), "ops": index("OPS", "EXP/IMP", "I/E", "IMP/EXP"), "uom": index("UOM")}


def parse_sheet(tsv: str, port: dict, slug: str, report_date: date) -> tuple[list[dict], dict]:
    section = ""
    headers: dict[str, int] | None = None
    seen_headers = 0
    chosen: dict[str, tuple[int, dict]] = {}
    excluded = {"non_dry_cargo": 0, "unnamed": 0, "obsolete_expected": 0, "malformed_quantity": 0}
    section_counts = {"berth": 0, "anchorage": 0, "expected": 0}
    for line in tsv.splitlines():
        cells = [clean(c) for c in line.split("\t")]
        new_section = section_of(cells)
        if new_section:
            section, headers = new_section, None
            continue
        new_headers = header_map(cells)
        if new_headers:
            if not section:
                section = "berth"
            headers = new_headers
            seen_headers += 1
            continue
        if not section or not headers:
            continue
        def cell(key: str) -> str:
            i = headers[key]
            return cells[i] if 0 <= i < len(cells) else ""
        name = cell("name")
        if not name or name.upper() in {"VACANT", "NIL", "NA", "N/A", "-"}:
            excluded["unnamed"] += 1
            continue
        category = cargo_category(cell("cargo"))
        if not category or cell("uom").upper() in {"TEU", "TEUS", "CBM", "KL"}:
            excluded["non_dry_cargo"] += 1
            continue
        arrival = parse_time(cell("arrival"))
        if section == "expected" and arrival and date.fromisoformat(arrival[:10]) < report_date - timedelta(days=2):
            excluded["obsolete_expected"] += 1
            continue
        qty = quantity_mt(cell("quantity"))
        if cell("quantity") and qty is None:
            excluded["malformed_quantity"] += 1
        berth = cell("berth") if section == "berth" else "Anchorage" if section == "anchorage" else "To be allotted"
        operation = cell("ops").upper()
        source_url = f"{ORIGIN}/country/india/vessel-schedule-line-up/{slug}"
        vessel = {
            "record_id": "VO-" + hashlib.sha256(f"{port['port_name']}|{slug}|{normalized_name(name)}".encode()).hexdigest()[:14].upper(),
            "port_name": port["port_name"], "state": PORT_GEO[port["port_name"]][0], "coast": PORT_GEO[port["port_name"]][1],
            "berth_no": berth, "vessel_name": name, "vessel_status": {"berth": "Working at Berth", "anchorage": "Waiting at Anchorage", "expected": "Expected Vessel"}[section],
            "cargo_category": category, "cargo_name": cell("cargo"), "quantity_mt": qty, "day_handled_mt": None, "balance_mt": None,
            "operation": "Loading (Export)" if operation in {"L", "LOAD", "EXP", "EXPORT", "E"} else "Discharge (Import)" if operation in {"D", "DISCHARGE", "IMP", "IMPORT", "I"} else "Loading / Discharge not published",
            "draft_m": None, "loa_m": None, "beam_m": None, "shipper_receiver": "Not published", "agent": "Not published",
            "arrival_date": arrival if section != "expected" else "", "berthing_date": parse_time(cell("berthing")) if section == "berth" else "",
            "etc_etd": parse_time(cell("etc")), "eta": arrival if section == "expected" else "", "report_date": report_date.isoformat(),
            "source_name": "V-Ocean vessel line-up", "source_url": source_url, "source_type": "third-party-candidate",
            "source_report_date": report_date.isoformat(), "source_section": section, "source_scope": slug, "analytics_eligible": True,
        }
        key = normalized_name(name)
        priority = {"expected": 1, "anchorage": 2, "berth": 3}[section]
        if key and (key not in chosen or priority > chosen[key][0]):
            chosen[key] = priority, vessel
    rows = [item[1] for item in chosen.values()]
    for row in rows:
        section_counts[row["source_section"]] += 1
    if not seen_headers:
        raise ValueError("no recognizable vessel table headers")
    return rows, {"section_counts": section_counts, "excluded": excluded}


def generate(today: date | None = None) -> dict:
    today = today or datetime.now(IST).date()
    registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
    base, key = public_client()
    countries = request_json(base, key, "countries", {"select": "id", "slug": "eq.india", "limit": 1})
    if not countries:
        raise ValueError("India missing from V-Ocean public directory")
    directory = request_json(base, key, "vessel_line_up_ports", {"select": "name,vessel_url,port_sheet_id", "country_id": f"eq.{countries[0]['id']}", "is_show": "eq.true", "is_delete": "eq.false", "limit": 300})
    by_slug = {entry["vessel_url"]: entry for entry in directory if entry.get("vessel_url")}
    configs = [(port, slug) for port in registry["ports"] for slug in port["slugs"]]
    def load(config: tuple[dict, str]) -> tuple[dict, list[dict]]:
        port, slug = config
        url = f"{registry['base_url']}{slug}"
        source = {"port_name": port["port_name"], "provider": "V-Ocean", "source_type": "third-party", "source_scope": slug,
                  "source_url": url, "retrieved_at": datetime.now(IST).isoformat(), "report_date": None, "status": "unavailable",
                  "record_count": 0, "section_counts": {}, "excluded": {}}
        entry = by_slug.get(slug)
        if not entry or not entry.get("port_sheet_id"):
            return source | {"note": "No public dated port sheet in V-Ocean directory"}, []
        try:
            pastes = request_json(base, key, "port_line_up_pastes", {"select": "line_date,content_tsv", "port_sheet_id": f"eq.{entry['port_sheet_id']}", "order": "line_date.desc", "limit": 1})
            if not pastes:
                raise ValueError("no dated port sheet")
            paste = pastes[0]
            snapshot = snapshot_date(paste.get("content_tsv") or "", paste.get("line_date") or "")
            age = (today - snapshot).days
            source.update(report_date=snapshot.isoformat(), age_days=age, sha256=hashlib.sha256(paste["content_tsv"].encode()).hexdigest())
            if age < 0:
                return source | {"status": "rejected", "note": "future report date"}, []
            if age > 2:
                try:
                    stale_rows, details = parse_sheet(paste["content_tsv"], port, slug, snapshot)
                    source.update(record_count=len(stale_rows), rejected_count=len(stale_rows), **details)
                except ValueError as exc:
                    source["parse_note"] = str(exc)
                return source | {"status": "stale", "note": "report date older than two IST calendar days"}, []
            rows, details = parse_sheet(paste["content_tsv"], port, slug, snapshot)
            for row in rows:
                row["source_retrieved_at"] = source["retrieved_at"]
                row["freshness_status"] = "fresh"
            source.update(status="loaded", record_count=len(rows), **details)
            return source, rows
        except Exception as exc:
            return source | {"status": "error", "note": str(exc)}, []
    with ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(load, configs))
    return {"schema_version": 1, "generated_at": datetime.now(IST).isoformat(),
            "sources": [source for source, _ in results], "vessels": [row for _, rows in results for row in rows]}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()
    try:
        payload = generate()
    except Exception as exc:
        registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
        default_sources = [
            {
                "port_name": port["port_name"],
                "provider": "V-Ocean",
                "source_type": "third-party",
                "source_scope": slug,
                "source_url": registry["base_url"] + slug,
                "report_date": None,
                "record_count": 0,
            }
            for port in registry["ports"]
            for slug in port["slugs"]
        ]
        payload = preserve_previous_payload(
            args.output,
            f"Public V-Ocean refresh failed: {exc}",
            default_sources=default_sources,
            status="error",
        )
    args.output.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Checked {len(payload['sources'])} V-Ocean sheets; {sum(s['status'] == 'loaded' for s in payload['sources'])} dated candidates, {len(payload['vessels'])} vessels")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
