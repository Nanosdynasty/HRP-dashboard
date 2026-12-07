"""Build the offline, source-backed port operational category & dry-bulk commodity catalog.

Combines bundled NGA World Port Index (world_ports.csv.gz), Operating GEM coal
terminals (coal_terminals.csv.gz & coal_trade_terminals.csv.gz), specialist iron ore
terminals (iron_ore_terminals.csv.gz), Indian port statistics
(india_coal_port_specs.json, coal_imports_by_port.csv, berthing_status/*.json),
reviewed cargo/berth profiles (port_cargo_profiles.py, berth_details.py),
Port Weather dry-bulk directory (static/js/port-weather-data.js), curated
port-authority bulk & sector hubs, and optional cached NGA WPI / IMF PortWatch
snapshots into data/port_dry_bulk_commodities.json.

By default this script is 100% offline and deterministic. Pass --fetch in an
online environment to refresh optional NGA WPI & IMF PortWatch snapshots under data/.
"""
from __future__ import annotations

import argparse
import colorsys
import csv
import gzip
import json
import math
import re
import sys
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Sequence, Set, Tuple

REPO_DIR = Path(__file__).resolve().parents[1]
if str(REPO_DIR) not in sys.path:
    sys.path.insert(0, str(REPO_DIR))

from berth_details import GLOBAL_DRY_BULK  # noqa: E402
from port_cargo_profiles import PROFILES as CARGO_PROFILES  # noqa: E402
from port_catalog import (  # noqa: E402
    GEM_COAL_TERMINALS_URL,
    OFFICIAL_TERMINAL_POINTS,
    WPI_SOURCE_URL,
    _clean,
    _country_identity,
    _haversine_km,
    _name_key,
    _normal_key,
    _number,
    _slug,
)

DEFAULT_OUTPUT = REPO_DIR / "data" / "port_dry_bulk_commodities.json"
WORLD_PORTS_PATH = REPO_DIR / "uploads" / "_bundled_data" / "world_ports.csv.gz"
COAL_TERMINALS_PATH = REPO_DIR / "uploads" / "_bundled_data" / "coal_terminals.csv.gz"
COAL_TRADE_TERMINALS_PATH = REPO_DIR / "data" / "coal_trade_terminals.csv.gz"
IRON_ORE_TERMINALS_PATH = REPO_DIR / "data" / "iron_ore_terminals.csv.gz"
INDIA_SPECS_PATH = REPO_DIR / "data" / "india_coal_port_specs.json"
INDIA_COAL_IMPORTS_PATH = (
    REPO_DIR / "data" / "india_coal_master" / "canonical" / "coal_imports_by_port.csv"
)
BERTHING_STATUS_DIR = REPO_DIR / "data" / "berthing_status"
PORT_WEATHER_JS_PATH = REPO_DIR / "static" / "js" / "port-weather-data.js"
NGA_WPI_SNAPSHOT_PATH = REPO_DIR / "data" / "nga_wpi_snapshot.csv.gz"
IMF_PORTWATCH_SNAPSHOT_PATH = REPO_DIR / "data" / "imf_portwatch_snapshot.json.gz"

NGA_WPI_DOWNLOAD_URL = (
    "https://msi.nga.mil/api/publications/download"
    "?type=view&key=16920959/SFH00000/UpdatedPub150.csv"
)
PORTWATCH_QUERY_URL = (
    "https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services/"
    "PortWatch_ports_database/FeatureServer/0/query"
)
PORTWATCH_SOURCE_URL = "https://portwatch.imf.org/"
BPS_2024_25_URL = (
    "https://shipmin.gov.in/sites/default/files/BPS%202024-25_compressed.pdf"
)
MINISTRY_OF_COAL_URL = "https://coal.gov.in/major-statistics/coal-statistics"

DETERMINISTIC_GENERATED_AT = "2026-07-27T00:00:00Z"

CANONICAL_SECTORS: Dict[str, str] = {
    "dry_bulk": "Dry bulk",
    "container": "Container",
    "tanker": "Oil / Tanker",
    "lng": "LNG",
    "breakbulk": "General cargo / Breakbulk",
    "roro": "Ro-Ro",
}
ALLOWED_PORT_CATEGORIES = set(CANONICAL_SECTORS.keys()) | {"unclassified"}
ALLOWED_EVIDENCE_TIERS = {
    "tier_1_port_authority",
    "tier_2_specialist_terminal",
    "tier_3_curated_benchmark",
    "tier_4_portwatch_sector",
    "unspecified_dry_bulk",
    "sector_only",
}
SNAKE_CASE_RE = re.compile(r"^[a-z0-9]+(?:_[a-z0-9]+)*$")

COMMODITY_LABELS: Dict[str, str] = {
    "thermal_coal": "Thermal coal",
    "coking_coal": "Coking coal",
    "coal_unsplit": "Coal (mixed / unsplit)",
    "iron_ore": "Iron ore",
    "slag": "Slag",
    "logs_timber": "Logs / Timber",
    "salt": "Salt",
    "grain": "Grain",
    "bauxite_alumina": "Bauxite / Alumina",
    "fertiliser": "Fertiliser / Phosphate",
    "cement_clinker": "Cement / Clinker",
    "steel_scrap": "Steel / Scrap",
    "sugar": "Sugar",
    "sulfur": "Sulfur",
    "mineral_concentrates": "Mineral concentrates",
    "petcoke": "Petcoke / Coke",
    "gypsum": "Gypsum",
    "industrial_minerals": "Industrial minerals",
    "other_dry_bulk": "Other / Unspecified dry bulk",
}

# Tuned 13-anchor palette with verified pairwise separation and sharp thermal/coking contrast.
ANCHOR_PALETTE: Dict[str, str] = {
    "thermal_coal": "#db2f34",
    "coking_coal": "#8e1b6e",
    "coal_unsplit": "#e06d06",
    "iron_ore": "#7f2704",
    "grain": "#cfa300",
    "bauxite_alumina": "#c74375",
    "logs_timber": "#2b7a3d",
    "salt": "#0097a7",
    "slag": "#6d4c41",
    "fertiliser": "#7cb342",
    "cement_clinker": "#3f51b5",
    "steel_scrap": "#455a64",
    "other_dry_bulk": "#8c7a6b",
}

RAW_COMMODITY_MAP: Dict[str, str] = {
    "thermal coal": "thermal_coal",
    "thermal_coal": "thermal_coal",
    "steam coal": "thermal_coal",
    "non-coking coal": "thermal_coal",
    "coking coal": "coking_coal",
    "coking_coal": "coking_coal",
    "metallurgical coal": "coking_coal",
    "coal": "coal_unsplit",
    "iron ore": "iron_ore",
    "iron_ore": "iron_ore",
    "iron ore/pellets": "iron_ore",
    "iron ore pellets": "iron_ore",
    "iron ore (taconite)": "iron_ore",
    "magnetite": "iron_ore",
    "iron sand": "iron_ore",
    "slag": "slag",
    "gbfs": "slag",
    "ggbfs": "slag",
    "logs": "logs_timber",
    "timber": "logs_timber",
    "woodchips": "logs_timber",
    "wood pellets": "logs_timber",
    "woodpulp": "logs_timber",
    "biomass": "logs_timber",
    "salt": "salt",
    "grain": "grain",
    "food grains": "grain",
    "wheat": "grain",
    "corn": "grain",
    "barley": "grain",
    "soybeans": "grain",
    "rice": "grain",
    "pulses": "grain",
    "tapioca": "grain",
    "meal": "grain",
    "animal feed": "grain",
    "palm kernel": "grain",
    "cocoa": "grain",
    "cashews": "grain",
    "bauxite": "bauxite_alumina",
    "alumina": "bauxite_alumina",
    "aluminum": "bauxite_alumina",
    "fertilizer": "fertiliser",
    "fertiliser": "fertiliser",
    "phosphate": "fertiliser",
    "phosphate rock": "fertiliser",
    "potash": "fertiliser",
    "urea": "fertiliser",
    "apatite": "fertiliser",
    "cement": "cement_clinker",
    "clinker": "cement_clinker",
    "steel": "steel_scrap",
    "iron & steel": "steel_scrap",
    "steel scrap": "steel_scrap",
    "iron scrap": "steel_scrap",
    "scrap": "steel_scrap",
    "dri": "steel_scrap",
    "sugar": "sugar",
    "sulfur": "sulfur",
    "sulphur": "sulfur",
    "copper conc.": "mineral_concentrates",
    "copper concentrates": "mineral_concentrates",
    "copper": "mineral_concentrates",
    "manganese": "mineral_concentrates",
    "manganese ore": "mineral_concentrates",
    "nickel ore": "mineral_concentrates",
    "nickel": "mineral_concentrates",
    "nickel conc.": "mineral_concentrates",
    "ferronickel": "mineral_concentrates",
    "zinc": "mineral_concentrates",
    "zinc conc.": "mineral_concentrates",
    "lead": "mineral_concentrates",
    "ilmenite": "mineral_concentrates",
    "mineral sands": "mineral_concentrates",
    "heavy sands": "mineral_concentrates",
    "zircon": "mineral_concentrates",
    "titanium": "mineral_concentrates",
    "chrome": "mineral_concentrates",
    "cobalt": "mineral_concentrates",
    "lithium": "mineral_concentrates",
    "spodumene": "mineral_concentrates",
    "spodumene concentrate": "mineral_concentrates",
    "graphite": "mineral_concentrates",
    "other ore": "mineral_concentrates",
    "ore": "mineral_concentrates",
    "mineral concentrates": "mineral_concentrates",
    "petcoke": "petcoke",
    "coke": "petcoke",
    "gypsum": "gypsum",
    "limestone": "industrial_minerals",
    "aggregates": "industrial_minerals",
    "minerals": "industrial_minerals",
    "bulk minerals": "industrial_minerals",
    "industrial minerals": "industrial_minerals",
    "industrial bulk": "industrial_minerals",
    "borates": "industrial_minerals",
    "ceramic clay": "industrial_minerals",
    "clay": "industrial_minerals",
    "feldspar": "industrial_minerals",
    "soda ash": "industrial_minerals",
    "granite": "industrial_minerals",
    "marble": "industrial_minerals",
    "sand": "industrial_minerals",
}

PW_COUNTRY_ISO2: Dict[str, str] = {
    "china": "CN", "indonesia": "ID", "vietnam": "VN", "malaysia": "MY",
    "philippines": "PH", "thailand": "TH", "myanmar": "MM", "cambodia": "KH",
    "singapore": "SG", "brunei": "BN", "australia": "AU", "brazil": "BR",
    "india": "IN", "south_africa": "ZA", "morocco": "MA", "egypt": "EG",
    "algeria": "DZ", "tunisia": "TN", "libya": "LY", "mauritania": "MR",
    "senegal": "SN", "guinea": "GN", "sierra_leone": "SL", "liberia": "LR",
    "cote_divoire": "CI", "ghana": "GH", "togo": "TG", "benin": "BJ",
    "nigeria": "NG", "gabon": "GA", "congo": "CG", "angola": "AO",
    "namibia": "NA", "mozambique": "MZ", "madagascar": "MG", "tanzania": "TZ",
    "kenya": "KE", "djibouti": "DJ", "sudan": "SD", "mauritius": "MU",
    "romania": "RO", "bulgaria": "BG", "ukraine": "UA", "russia": "RU",
    "georgia": "GE", "turkey": "TR", "greece": "GR", "italy": "IT",
    "spain": "ES", "france": "FR", "slovenia": "SI", "croatia": "HR",
    "malta": "MT", "cyprus": "CY", "israel": "IL", "lebanon": "LB",
    "uae": "AE", "saudi_arabia": "SA", "oman": "OM", "qatar": "QA",
    "bahrain": "BH", "kuwait": "KW", "iraq": "IQ", "iran": "IR",
    "argentina": "AR", "uruguay": "UY", "chile": "CL", "peru": "PE",
    "colombia": "CO", "ecuador": "EC", "venezuela": "VE", "guyana": "GY",
    "suriname": "SR", "new_zealand": "NZ", "new_caledonia": "NC",
    "papua_new_guinea": "PG", "fiji": "FJ", "nauru": "NR", "usa": "US",
    "canada": "CA", "mexico": "MX", "panama": "PA", "jamaica": "JM",
    "dominican_rep": "DO", "trinidad": "TT", "japan": "JP", "south_korea": "KR",
    "taiwan": "TW", "netherlands": "NL", "belgium": "BE", "germany": "DE",
    "uk": "GB", "portugal": "PT", "poland": "PL", "sweden": "SE",
    "norway": "NO", "finland": "FI", "denmark": "DK", "latvia": "LV",
    "lithuania": "LT", "estonia": "EE",
}

# Verified global Tier 1 coal-grade overrides (port_id -> dict)
TIER1_COAL_BENCHMARKS: Dict[str, Dict[str, Any]] = {
    "53405": {
        "primary": "coking_coal",
        "secondary": ["thermal_coal"],
        "basis": "North Queensland Bulk Ports reports Port of Hay Point (DBCT & HPCT) exports predominantly Bowen Basin metallurgical/coking coal.",
        "source_url": "https://www.nqbp.com.au/our-ports/hay-point",
        "source_as_of": "2024-25",
    },
    "gem-terminal-hay-point-coal-terminal": {
        "primary": "coking_coal",
        "secondary": ["thermal_coal"],
        "basis": "BMA Hay Point Coal Terminal handles Bowen Basin metallurgical/coking coal exports as primary throughput.",
        "source_url": "https://www.nqbp.com.au/our-ports/hay-point",
        "source_as_of": "2024-25",
    },
    "gem-terminal-dalrymple-bay-coal-terminal": {
        "primary": "coking_coal",
        "secondary": ["thermal_coal"],
        "basis": "Dalrymple Bay Coal Terminal exports predominantly Bowen Basin metallurgical/coking coal (>80% of terminal throughput).",
        "source_url": "https://www.nqbp.com.au/our-ports/hay-point",
        "source_as_of": "2024-25",
    },
    "53450": {
        "primary": "coking_coal",
        "secondary": ["thermal_coal", "bauxite_alumina"],
        "basis": "Gladstone Ports Corporation reports ~70% metallurgical/coking coal share across RG Tanna and Wiggins Island coal exports.",
        "source_url": "https://www.gpcl.com.au/",
        "source_as_of": "2024-25",
    },
    "gem-terminal-rg-tanna-coal-terminal": {
        "primary": "coking_coal",
        "secondary": ["thermal_coal"],
        "basis": "Gladstone Ports Corporation RG Tanna Coal Terminal handles predominantly Bowen Basin coking coal (~70% share).",
        "source_url": "https://www.gpcl.com.au/",
        "source_as_of": "2024-25",
    },
    "gem-terminal-wiggins-island-coal-terminal": {
        "primary": "coking_coal",
        "secondary": ["thermal_coal"],
        "basis": "Wiggins Island Coal Export Terminal at Gladstone exports predominantly Bowen Basin metallurgical/coking coal.",
        "source_url": "https://www.gpcl.com.au/",
        "source_as_of": "2024-25",
    },
    "53610": {
        "primary": "thermal_coal",
        "secondary": ["coking_coal", "grain", "mineral_concentrates"],
        "basis": "Port of Newcastle trade reports and berth allocations show Hunter Valley thermal coal dominates dry-bulk throughput.",
        "source_url": "https://www.portofnewcastle.com.au/wp-content/uploads/2020/05/2020-Berth-information.pdf",
        "source_as_of": "2024-12",
    },
    "gem-terminal-carrington-coal-terminal": {
        "primary": "thermal_coal",
        "secondary": ["coking_coal"],
        "basis": "Port Waratah Coal Services Carrington Terminal at Newcastle exports predominantly Hunter Valley thermal coal.",
        "source_url": "https://www.portofnewcastle.com.au/",
        "source_as_of": "2024-12",
    },
    "gem-terminal-kooragang-coal-terminal": {
        "primary": "thermal_coal",
        "secondary": ["coking_coal"],
        "basis": "Port Waratah Coal Services Kooragang Terminal at Newcastle exports predominantly Hunter Valley thermal coal.",
        "source_url": "https://www.portofnewcastle.com.au/",
        "source_as_of": "2024-12",
    },
    "gem-terminal-ncig-coal-export-terminal": {
        "primary": "thermal_coal",
        "secondary": ["coking_coal"],
        "basis": "Newcastle Coal Infrastructure Group (NCIG) terminal exports predominantly Hunter Valley thermal coal.",
        "source_url": "https://www.portofnewcastle.com.au/",
        "source_as_of": "2024-12",
    },
    "53690": {
        "primary": "coking_coal",
        "secondary": ["slag", "grain", "iron_ore"],
        "basis": "NSW Ports Port Kembla Coal Terminal primarily exports Southern Coalfield metallurgical/coking coal alongside steelworks bulk.",
        "source_url": "https://www.nswports.com.au/ports-and-facilities/port-kembla",
        "source_as_of": "2024-25",
    },
    "gem-terminal-port-kembla-coal-terminal": {
        "primary": "coking_coal",
        "secondary": ["thermal_coal"],
        "basis": "Port Kembla Coal Terminal exports predominantly Illawarra metallurgical/coking coal.",
        "source_url": "https://www.nswports.com.au/ports-and-facilities/port-kembla",
        "source_as_of": "2024-25",
    },
    "46855": {
        "primary": "thermal_coal",
        "secondary": ["mineral_concentrates"],
        "basis": "Richards Bay Coal Terminal (RBCT) is South Africa's flagship steam/thermal coal export terminal.",
        "source_url": "https://rbct.co.za/operations-2/",
        "source_as_of": "2025",
    },
    "gem-terminal-richards-bay-coal-terminal": {
        "primary": "thermal_coal",
        "secondary": [],
        "basis": "Richards Bay Coal Terminal (RBCT) handles South African export steam/thermal coal exclusively across 6 coal berths.",
        "source_url": "https://rbct.co.za/operations-2/",
        "source_as_of": "2025",
    },
    "gem-terminal-navitrade-terminal": {
        "primary": "thermal_coal",
        "secondary": [],
        "basis": "Navitrade Terminal at Port of Richards Bay handles South African export thermal coal.",
        "source_url": "https://www.transnetnationalportsauthority.net/",
        "source_as_of": "2025",
    },
    "8280": {
        "primary": "coking_coal",
        "secondary": ["thermal_coal", "grain"],
        "basis": "Port of Virginia / Hampton Roads coal exports are ~80-85% Appalachian metallurgical/coking coal via Lamberts Point.",
        "source_url": "https://www.portofvirginia.com/",
        "source_as_of": "2024",
    },
    "8300": {
        "primary": "coking_coal",
        "secondary": ["thermal_coal"],
        "basis": "Newport News Hampton Roads coal piers (DTA & Pier IX) export predominantly Appalachian metallurgical/coking coal.",
        "source_url": "https://www.portofvirginia.com/",
        "source_as_of": "2024",
    },
    "gem-terminal-lamberts-point-terminal": {
        "primary": "coking_coal",
        "secondary": ["thermal_coal"],
        "basis": "Norfolk Southern Lamberts Point Pier 6 handles predominantly metallurgical/coking coal (~80-85% Hampton Roads coking share).",
        "source_url": "https://www.portofvirginia.com/",
        "source_as_of": "2024",
    },
    "gem-terminal-dominion-terminal": {
        "primary": "coking_coal",
        "secondary": ["thermal_coal"],
        "basis": "Dominion Terminal Associates at Newport News exports predominantly Appalachian metallurgical/coking coal.",
        "source_url": "https://www.portofvirginia.com/",
        "source_as_of": "2024",
    },
    "gem-terminal-pier-ix": {
        "primary": "coking_coal",
        "secondary": ["thermal_coal"],
        "basis": "Kinder Morgan Pier IX Terminal at Newport News exports predominantly Appalachian metallurgical/coking coal.",
        "source_url": "https://www.portofvirginia.com/",
        "source_as_of": "2024",
    },
    "gem-terminal-pier-x": {
        "primary": "coking_coal",
        "secondary": ["thermal_coal"],
        "basis": "Kinder Morgan Pier X Terminal at Newport News exports predominantly Appalachian metallurgical/coking coal alongside Pier IX.",
        "source_url": "https://www.portofvirginia.com/",
        "source_as_of": "2024",
    },
    "8770": {
        "primary": "coking_coal",
        "secondary": ["bauxite_alumina", "steel_scrap"],
        "basis": "Alabama Port Authority McDuffie Coal Terminal exports >75% Black Warrior Basin metallurgical/coking coal.",
        "source_url": "https://www.alports.com/",
        "source_as_of": "2024",
    },
    "gem-terminal-mcduffie-coal-terminal": {
        "primary": "coking_coal",
        "secondary": ["thermal_coal"],
        "basis": "McDuffie Coal Terminal at Port of Mobile handles >75% metallurgical/coking coal exports.",
        "source_url": "https://www.alports.com/",
        "source_as_of": "2024",
    },
    "8210": {
        "primary": "thermal_coal",
        "secondary": ["coking_coal", "sugar", "gypsum"],
        "basis": "Maryland Port Administration / Port of Baltimore coal terminals export predominantly Northern Appalachian thermal coal.",
        "source_url": "https://mpa.maryland.gov/",
        "source_as_of": "2024",
    },
    "gem-terminal-cnx-marine-terminal": {
        "primary": "thermal_coal",
        "secondary": ["coking_coal"],
        "basis": "CONSOL Baltimore Marine Terminal exports predominantly Northern Appalachian thermal coal.",
        "source_url": "https://mpa.maryland.gov/",
        "source_as_of": "2024",
    },
    "gem-terminal-csx-chesapeake-bay-coal-terminal": {
        "primary": "thermal_coal",
        "secondary": ["coking_coal"],
        "basis": "CSX Curtis Bay / Chesapeake Bay Coal Pier at Baltimore handles predominantly Appalachian thermal coal.",
        "source_url": "https://mpa.maryland.gov/",
        "source_as_of": "2024",
    },
    "gem-terminal-neptune-bulk-terminal": {
        "primary": "coking_coal",
        "secondary": ["fertiliser"],
        "basis": "Neptune Bulk Terminals at North Vancouver exports Elk Valley steelmaking/coking coal alongside potash.",
        "source_url": "https://www.portvancouver.com/",
        "source_as_of": "2024",
    },
    "11946": {
        "primary": "thermal_coal",
        "secondary": [],
        "basis": "Puerto Bolívar (La Guajira, Colombia) is Cerrejón's dedicated export terminal for Colombian thermal coal.",
        "source_url": "https://www.cerrejon.com/",
        "source_as_of": "2024",
    },
    "gem-terminal-puerto-bolivar-coal-export-terminal": {
        "primary": "thermal_coal",
        "secondary": [],
        "basis": "Cerrejón Puerto Bolívar Coal Export Terminal exports Colombian bituminous thermal coal.",
        "source_url": "https://www.cerrejon.com/",
        "source_as_of": "2024",
    },
    "gem-terminal-puerto-drummond-coal-port": {
        "primary": "thermal_coal",
        "secondary": [],
        "basis": "Puerto Drummond (Ciénaga, Colombia) exports Cesar Basin steam/thermal coal.",
        "source_url": "https://www.drummondltd.com/",
        "source_as_of": "2024",
    },
    "gem-terminal-puerto-nuevo-coal-terminal": {
        "primary": "thermal_coal",
        "secondary": [],
        "basis": "Puerto Nuevo (Ciénaga, Colombia) exports Colombian thermal coal.",
        "source_url": "https://www.puertonuevo.com.co/",
        "source_as_of": "2024",
    },
    "gem-terminal-port-society-of-santa-marta-coal-terminal": {
        "primary": "thermal_coal",
        "secondary": ["grain"],
        "basis": "Port of Santa Marta handles Colombian thermal coal exports alongside agri-bulk.",
        "source_url": "https://www.puertodesantamarta.com/",
        "source_as_of": "2024",
    },
    "gem-terminal-puerto-brisa-coal-terminal": {
        "primary": "thermal_coal",
        "secondary": [],
        "basis": "Puerto Brisa (La Guajira, Colombia) exports Colombian thermal coal.",
        "source_url": "https://www.ani.gov.co/",
        "source_as_of": "2024",
    },
}

# Curated Tier 3 global dry-bulk hubs with verified port-authority / institutional URLs.
# Format: port_id -> (primary_commodity, secondary_list, basis, source_url, source_as_of, extra_sectors)
CURATED_BULK_HUBS: Dict[str, Tuple[str, List[str], str, str, str, List[str]]] = {
    # Slag
    "8595": ("slag", ["cement_clinker"], "Port Canaveral hosts Heidelberg Materials' dedicated granulated blast-furnace slag import and grinding terminal.", "https://www.portcanaveral.com/", "2025", []),
    "8130": ("slag", ["cement_clinker", "steel_scrap"], "South Jersey Port Corporation (Port of Camden) operates a major marine slag import and grinding terminal.", "https://www.southjerseyport.com/", "2025", ["breakbulk"]),
    "31720": ("slag", ["iron_ore", "fertiliser"], "PD Ports Teesport & Redcar Bulk Terminal operate dedicated granulated blast-furnace slag import and Regen grinding operations.", "https://www.pdports.co.uk/", "2025", ["container"]),
    "35060": ("slag", ["cement_clinker", "grain"], "Bristol Port (Avonmouth) hosts dedicated bulk granulated slag import and GGBFS grinding distribution facilities.", "https://www.bristolport.co.uk/", "2025", []),
    # Logs / Timber
    "55080": ("logs_timber", ["grain", "fertiliser"], "Port of Tauranga is New Zealand's largest log and forest-products export port.", "https://www.port-tauranga.co.nz/", "2025", ["container"]),
    "55130": ("logs_timber", ["fertiliser"], "Napier Port trade statistics report logs, woodpulp, and timber as the dominant bulk export.", "https://www.napierport.co.nz/", "2025", ["container"]),
    "55050": ("logs_timber", ["cement_clinker", "gypsum"], "Northport (Whangarei) handles export logs and woodchips as its primary dry-bulk throughput.", "https://www.northport.co.nz/", "2025", []),
    "55210": ("logs_timber", ["fertiliser", "grain"], "Port Taranaki (New Plymouth) handles forestry logs alongside agri-bulk cargoes.", "https://www.porttaranaki.co.nz/", "2025", []),
    "28230": ("logs_timber", ["fertiliser", "industrial_minerals"], "Port of HaminaKotka is Finland's leading forestry timber, sawnwood, and woodpulp export port.", "https://www.haminakotka.com/", "2025", ["container"]),
    "28610": ("logs_timber", ["grain", "coal_unsplit"], "Freeport of Riga handles major Baltic timber, wood pellet, and forest-product dry-bulk exports.", "https://rop.lv/en", "2025", ["container"]),
    # Salt
    "46640": ("salt", ["mineral_concentrates", "coal_unsplit"], "Namport Port of Walvis Bay is Namibia's primary marine solar salt export gateway.", "https://www.namport.com.na/", "2025", ["container"]),
    "14671": ("salt", [], "Caleta Patillos (Tarapacá, Chile) is a dedicated deepwater marine terminal exporting bulk rock salt.", "https://www.directemar.cl/", "2025", []),
    "38435": ("salt", [], "Port of Torrevieja is Spain's dedicated sea-salt bulk export harbor.", "https://www.puertos.es/", "2025", []),
    # Grain
    "12970": ("grain", ["sugar", "fertiliser"], "Santos Port Authority (APS) reports soybeans, corn, and sugar lead dry-bulk tonnage (~175 Mt total port cargo).", "https://www.portodesantos.com.br/", "2024", ["container"]),
    "12980": ("grain", ["fertiliser", "sugar"], "Portos do Paraná (Paranaguá) is Brazil's premier bulk grain and soybean meal export port.", "https://www.portosdoparana.pr.gov.br/", "2024", ["container"]),
    "13630": ("grain", ["steel_scrap"], "ENAPRO Port of Rosario anchors Argentina's Paraná Up-River soybean, corn, and wheat export complex.", "https://www.enapro.com.ar/", "2024", []),
    "13610": ("grain", ["fertiliser"], "San Lorenzo / San Martín Up-River terminals form the world's largest concentrated grain and soymeal export hub.", "https://www.bcr.com.ar/", "2024", []),
    "13815": ("grain", ["fertiliser"], "Port of Bahía Blanca handles Argentine corn, wheat, and barley bulk exports as primary dry-bulk cargo.", "https://puertobahiablanca.com/", "2024", []),
    "35850": ("grain", ["fertiliser"], "HAROPA PORT Rouen is Western Europe's leading cereal and wheat export terminal.", "https://www.haropaport.com/", "2024", []),
    "8860": ("grain", ["coal_unsplit", "petcoke", "steel_scrap"], "Port of New Orleans / Lower Mississippi River handles the largest U.S. export grain and soybean complex.", "https://portnola.com/", "2024", ["breakbulk", "container"]),
    "16920": ("grain", ["fertiliser"], "Port of Kalama (Columbia River) operates high-capacity Pacific Northwest grain and soybean export elevators.", "https://portofkalama.com/", "2024", []),
    "54350": ("grain", ["fertiliser"], "Flinders Ports Port Lincoln is South Australia's largest deepwater grain export terminal.", "https://www.flindersports.com.au/", "2024-25", []),
    "54470": ("grain", ["logs_timber"], "Southern Ports Albany exports Western Australian wheat, barley, and canola as primary cargo.", "https://www.southernports.com.au/", "2024-25", []),
    "43560": ("grain", ["iron_ore", "coal_unsplit", "fertiliser"], "Port of Constanța is the Black Sea's largest European grain export gateway.", "https://www.portofconstantza.com/", "2024", ["container"]),
    "44200": ("grain", ["coal_unsplit", "fertiliser"], "Port of Novorossiysk handles Russia's largest Black Sea export grain terminals.", "https://www.rosmorport.com/", "2024", ["tanker", "container"]),
    "43650": ("grain", ["steel_scrap"], "Ukrainian Sea Ports Authority Port of Odesa is a major Black Sea agricultural grain export port.", "https://www.uspa.gov.ua/", "2024", ["container"]),
    "45165": ("grain", ["coal_unsplit", "steel_scrap"], "Alexandria Port Authority handles Egypt's primary seaborne wheat and grain import elevators.", "https://apa.gov.eg/", "2024", ["container"]),
    "12510": ("grain", ["bauxite_alumina"], "Port of Santarém (Amazonas/Tapajós) is a major Northern Arc Brazilian soybean and corn export terminal.", "https://www.cdp.com.br/", "2024", []),
    "49470": ("grain", ["fertiliser", "thermal_coal"], "Kakinada Deep Water Port is India's leading rice and agricultural bulk export hub (~21.7 Mt total port traffic vs 1.2 Mt coal).", "https://apmaritime.in/", "2024-25", []),
    "30850": ("grain", ["logs_timber", "sulfur"], "Niedersachsen Ports Brake is Germany's largest import/export hub for grain, feedstuffs, and forestry products.", "https://www.nports.de/", "2024", ["breakbulk"]),
    "16520": ("grain", ["sulfur", "cement_clinker"], "Port of Stockton handles California Central Valley rice, grain, and bulk sulfur/cement.", "https://www.portofstockton.com/", "2024", []),
    "gem-terminal-thunder-bay-coal-terminal": ("grain", ["fertiliser", "coal_unsplit"], "Port of Thunder Bay (typed All Cargo in GEM) is Canada's premier Great Lakes grain export hub.", "https://www.portofthunderbay.com/", "2024", []),
    "5210": ("grain", ["fertiliser", "coal_unsplit"], "Port of Thunder Bay is Canada's premier Great Lakes grain export hub.", "https://www.portofthunderbay.com/", "2024", []),
    "gem-terminal-port-of-bremen-coal-terminal": ("grain", ["steel_scrap"], "Bremen/Brake bulk terminals (typed All Cargo in GEM) handle primarily agri-bulk and steel/general bulk.", "https://www.bremenports.de/", "2024", []),
    "gem-terminal-port-of-buenaventura-coal-terminal": ("grain", ["sugar", "fertiliser"], "Port of Buenaventura (typed All Cargo in GEM) handles Colombia's main Pacific grain, sugar, and fertiliser imports.", "https://www.sprbun.com/", "2024", []),
    "15370": ("grain", ["sugar", "fertiliser", "coal_unsplit"], "Port of Buenaventura handles Colombia's main Pacific grain, sugar, and fertiliser imports.", "https://www.sprbun.com/", "2024", ["container"]),
    # Bauxite / Alumina
    "54672": ("bauxite_alumina", [], "North Queensland Bulk Ports Weipa is Australia's largest dedicated bauxite export port.", "https://www.nqbp.com.au/", "2024-25", []),
    "45850": ("bauxite_alumina", [], "Port of Kamsar (Guinea) is the world's largest dedicated bauxite export terminal (CBG).", "https://www.cbg-guinee.com/", "2024", []),
    "54675": ("bauxite_alumina", [], "Gove (Nhulunbuy) handles dedicated Northern Territory bauxite exports.", "https://nt.gov.au/", "2024", []),
    "12491": ("bauxite_alumina", ["grain"], "Port of Vila do Conde handles Amazon basin bauxite, alumina, and grain exports.", "https://www.cdp.com.br/", "2024", []),
    "54500": ("bauxite_alumina", ["mineral_concentrates"], "Southern Ports Bunbury exports Western Australian alumina and mineral sands.", "https://www.southernports.com.au/", "2024-25", []),
    "57410": ("bauxite_alumina", ["iron_ore", "coal_unsplit"], "Kuantan Port Authority handles Malaysian bauxite, iron ore, and industrial bulk.", "https://www.lpktn.gov.my/", "2024", []),
    # Fertiliser / Phosphate
    "8670": ("fertiliser", ["sulfur", "cement_clinker"], "Port Tampa Bay is the largest U.S. phosphate and fertiliser export hub.", "https://www.porttb.com/", "2024", ["tanker"]),
    "45796": ("fertiliser", ["thermal_coal", "sulfur"], "ANP Morocco Jorf Lasfar is Africa's largest phosphate and fertiliser export port.", "https://www.anp.org.ma/", "2024", []),
    "45793": ("fertiliser", ["grain", "coal_unsplit"], "ANP Morocco Port of Casablanca handles OCP phosphate rock exports alongside grain.", "https://www.anp.org.ma/", "2024", ["container"]),
    "45797": ("fertiliser", ["gypsum"], "ANP Morocco Port of Safi is a dedicated phosphate, phosphoric-acid, and fertiliser export port.", "https://www.anp.org.ma/", "2024", []),
    "46090": ("fertiliser", ["cement_clinker", "grain"], "Port Autonome de Lomé / Kpémé handles Togo's phosphate exports alongside regional dry bulk.", "https://www.togo-port.net/", "2024", ["container"]),
    "56500": ("fertiliser", [], "Nauru Aiwo Port is a single-commodity phosphate rock export terminal.", "https://naurugov.nr/", "2024", []),
    "45390": ("fertiliser", ["salt", "grain"], "OMMP Port of Sfax exports Tunisian phosphate and marine salt.", "https://www.ommp.nat.tn/", "2024", []),
    "45375": ("fertiliser", ["sulfur"], "OMMP Port of Gabès is Tunisia's primary chemical-fertiliser and phosphate complex port.", "https://www.ommp.nat.tn/", "2024", []),
    "28660": ("fertiliser", ["grain", "industrial_minerals"], "Port of Klaipėda handles major Baltic fertiliser and agri-bulk terminals.", "https://portofklaipeda.lt/", "2024", ["container"]),
    "18150": ("fertiliser", ["coking_coal", "grain", "sulfur"], "Port of Vancouver is North America's largest dry-bulk export gateway led by potash, coal, grain, and sulfur.", "https://www.portvancouver.com/", "2024", ["container"]),
    "gem-terminal-safaga-port-coal-terminal": ("fertiliser", ["bauxite_alumina", "grain"], "Safaga Port (typed Dry Bulk in GEM) handles Egyptian Red Sea phosphate and alumina imports.", "https://www.rspa.gov.eg/", "2024", []),
    "47980": ("fertiliser", ["bauxite_alumina", "grain"], "Red Sea Ports Authority Port of Safaga handles Egyptian Red Sea phosphate and alumina imports.", "https://www.rspa.gov.eg/", "2024", []),
    # Cement / Clinker
    "59430": ("cement_clinker", ["grain", "fertiliser"], "Philippine Ports Authority Port of Davao handles Mindanao cement, grain, and agricultural exports.", "https://www.ppa.com.ph/", "2024", ["container"]),
    "59700": ("cement_clinker", ["steel_scrap", "grain"], "Philippine Ports Authority Port of Iligan handles Northern Mindanao cement/clinker and steel bulk.", "https://www.ppa.com.ph/", "2024", []),
    "48680": ("cement_clinker", ["bauxite_alumina", "gypsum", "thermal_coal"], "Gujarat Maritime Board Porbandar Port serves Saurashtra cement/clinker and limestone captive jetties.", "https://gmbports.org/", "2024-25", []),
    "gem-terminal-porbandar-port-coal-terminal": ("cement_clinker", ["bauxite_alumina", "gypsum", "thermal_coal"], "Porbandar Port bulk terminal (typed All Cargo in GEM) serves Saurashtra cement/clinker and limestone captive jetties.", "https://gmbports.org/", "2024-25", []),
    "gem-terminal-cochin-port-coal-terminal": ("cement_clinker", ["salt", "steel_scrap"], "Cochin Port BPS 2024-25 reports Cement (0.836 Mt) as top dry-bulk cargo; GEM terminal is typed All Cargo.", "https://cochinport.gov.in/", "2024-25", []),
    "gem-terminal-kattupalli-port-coal-terminal": ("cement_clinker", [], "Kattupalli Port specs report cement/dry-bulk berth (0 coal flows); GEM terminal is typed All Cargo.", "https://www.adaniports.com/ports-and-terminals/kattupalli-port", "2024-25", []),
    # Steel / Scrap
    "44620": ("steel_scrap", ["coal_unsplit", "grain"], "İzmit / Dilovası terminals import ferrous steel scrap for Turkey's Marmara electric-arc-furnace steelmakers.", "https://www.tcdd.gov.tr/", "2024", []),
    "43334": ("steel_scrap", ["coal_unsplit", "iron_ore"], "Aliağa / Nemrut Bay is Turkey's premier Aegean steel scrap import and steel export port complex.", "https://denizcilik.uab.gov.tr/", "2024", []),
    "42470": ("steel_scrap", ["grain", "cement_clinker"], "Volos Port Authority handles Aegean ferrous scrap imports and steel/grain bulk.", "https://www.port-volos.gr/", "2024", []),
    "37400": ("steel_scrap", ["coal_unsplit", "grain", "cement_clinker"], "Port of Bilbao handles Spain's leading Atlantic steel scrap, steel products, and industrial bulk.", "https://www.bilbaoport.eus/", "2024", ["container", "breakbulk"]),
    # Sugar
    "53400": ("sugar", ["grain"], "North Queensland Bulk Ports Mackay hosts the world's largest bulk raw sugar terminal.", "https://www.nqbp.com.au/", "2024-25", []),
    "55530": ("sugar", ["logs_timber", "cement_clinker"], "Fiji Ports Corporation Port of Lautoka is Fiji's primary bulk raw sugar and woodchip export port.", "https://www.fijiports.com.fj/", "2024", []),
    "47720": ("sugar", ["grain", "cement_clinker"], "Mauritius Ports Authority Port Louis handles Mauritius's bulk raw sugar exports and grain imports.", "https://www.mauport.com/", "2024", ["container"]),
    # Sulfur
    "48338": ("sulfur", ["iron_ore", "fertiliser", "steel_scrap"], "Mawani King Fahd Industrial Port Jubail handles major Saudi Arabian granulated sulfur, urea, and iron ore/DRI bulk.", "https://mawani.gov.sa/", "2024", ["tanker"]),
    "9140": ("sulfur", ["grain", "fertiliser"], "Port of Beaumont handles major U.S. Gulf Coast molten/prilled sulfur, potash, and export grain.", "https://www.portofbeaumont.com/", "2024", ["tanker"]),
    "28410": ("sulfur", ["coal_unsplit", "fertiliser", "grain"], "Port of Ust-Luga (Reka Luga) handles major Baltic sulfur, fertiliser, and coal export terminals.", "https://www.rosmorport.com/", "2024", ["tanker"]),
    # Mineral concentrates
    "14660": ("mineral_concentrates", ["thermal_coal"], "Empresa Portuaria Antofagasta (ATI) is Chile's primary copper concentrate, zinc, and lithium export gateway.", "https://www.puertoantofagasta.cl/", "2024", []),
    "14950": ("mineral_concentrates", ["grain"], "Autoridad Portuaria Nacional Callao is Peru's largest copper, zinc, and lead concentrate export port.", "https://www.gob.pe/apn", "2024", ["container"]),
    "14860": ("mineral_concentrates", ["grain"], "TISUR Port of Matarani exports Southern Peruvian copper and zinc concentrates.", "https://www.tisur.com.pe/", "2024", []),
    "46820": ("mineral_concentrates", ["iron_ore"], "Transnet Port Elizabeth (Gqeberha) is a leading South African manganese ore export terminal.", "https://www.transnetnationalportsauthority.net/", "2024", ["container"]),
    "46040": ("mineral_concentrates", ["bauxite_alumina", "cement_clinker"], "Ghana Ports & Harbours Authority Takoradi exports Ghanaian manganese ore and bauxite.", "https://www.ghanaports.gov.gh/", "2024", []),
    "44340": ("mineral_concentrates", ["grain"], "APM Terminals Poti handles Georgian manganese and Caucasian copper concentrate exports.", "https://www.apmterminals.com/en/poti", "2024", ["container"]),
    # Petcoke
    "9080": ("petcoke", ["grain", "logs_timber"], "Port of Port Arthur is a premier U.S. Gulf petroleum coke and bulk industrial export terminal.", "https://www.portpa.com/", "2024", ["tanker"]),
    "57953": ("petcoke", ["coal_unsplit", "industrial_minerals"], "Taiwan International Ports Corp Mailiao handles Formosa Petrochemical petcoke and industrial bulk.", "https://www.twport.com.tw/", "2024", ["tanker"]),
    "13900": ("petcoke", ["bauxite_alumina"], "Administración Portuaria de Puerto Madryn serves Aluar aluminium smelter alumina and calcined petcoke.", "https://www.appm.com.ar/", "2024", []),
    "gem-terminal-port-of-long-beach-coal-terminal": ("petcoke", ["coal_unsplit"], "Port of Long Beach Pier G bulk terminal (typed All Cargo in GEM) handles petroleum coke and bulk exports.", "https://polb.com/", "2024", []),
    # Gypsum
    "54410": ("gypsum", ["salt"], "Flinders Ports Port of Thevenard is Australia's largest bulk gypsum export port.", "https://www.flindersports.com.au/", "2024-25", []),
    "38395": ("gypsum", ["coal_unsplit", "cement_clinker"], "Port of Carboneras (Almería) exports Spanish natural gypsum alongside power-plant coal.", "https://www.puertos.es/", "2024", []),
    "57439": ("gypsum", ["industrial_minerals"], "Marine Department Thailand Songkhla Harbor handles southern Thailand bulk gypsum exports.", "https://www.md.go.th/", "2024", []),
    "49794": ("gypsum", ["industrial_minerals"], "Marine Department Thailand Khanom handles southern Thailand bulk gypsum and limestone exports.", "https://www.md.go.th/", "2024", []),
    # Industrial minerals
    "44650": ("industrial_minerals", ["grain", "fertiliser"], "Eti Maden & Port of Bandırma handle the world's largest seaborne refined borate and industrial mineral exports.", "https://www.etimaden.gov.tr/", "2024", []),
    "33210": ("industrial_minerals", [], "Glensanda Coastal Quarry marine terminal exports Scottish granite aggregates across Northern Europe.", "https://www.holcim.co.uk/", "2024", []),
    "35340": ("industrial_minerals", [], "Fowey Harbour Commissioners operate Cornwall's dedicated kaolin (china clay) bulk export docks.", "https://www.foweyharbour.co.uk/", "2024", []),
    "57910": ("industrial_minerals", ["logs_timber", "cement_clinker"], "Taiwan International Ports Corp Hualien handles eastern Taiwan marble, limestone, and mineral exports.", "https://www.twport.com.tw/", "2024", []),
    # Multi-cargo GEM & co-located WPI parent reconciliations
    "gem-terminal-ghent-coal-terminal": ("iron_ore", ["coal_unsplit", "grain", "steel_scrap"], "North Sea Port Ghent (typed Dry Bulk in GEM) handles ArcelorMittal steelworks iron ore and bulk minerals.", "https://en.northseaport.com/", "2024", []),
    "31270": ("iron_ore", ["coal_unsplit", "grain", "steel_scrap"], "North Sea Port Ghent handles ArcelorMittal steelworks iron ore alongside coal, grain, and steel scrap.", "https://en.northseaport.com/", "2024", ["container"]),
    "gem-terminal-port-of-corpus-christi-coal-terminal": ("grain", ["industrial_minerals", "petcoke"], "Port of Corpus Christi bulk terminal (typed All Cargo in GEM) handles Gulf grain elevators and industrial bulk.", "https://portofcc.com/", "2024", []),
    "9300": ("grain", ["industrial_minerals", "petcoke"], "Port of Corpus Christi handles Gulf grain elevators and industrial dry bulk alongside crude/LNG exports.", "https://portofcc.com/", "2024", ["tanker", "lng"]),
}

# Verified non-bulk sector hubs (port_id -> (port_category, extra_sectors, basis, source_url, source_as_of))
CURATED_SECTOR_HUBS: Dict[str, Tuple[str, List[str], str, str, str]] = {
    # LNG
    "48297": ("lng", ["dry_bulk"], "QatarEnergy LNG / Ras Laffan Terminal Operations operates the world's largest LNG export port (plus byproduct sulfur).", "https://www.qatarenergylng.qa/", "2025"),
    "9060": ("lng", [], "Cheniere Sabine Pass LNG Terminal is the largest U.S. liquefied natural gas export facility.", "https://www.cheniere.com/", "2025"),
    "51811": ("lng", [], "NGA World Port Index designates Bontang LNG Terminal as a dedicated LNG export terminal.", "https://msi.nga.mil/Publications/WPI", "2024"),
    "48240": ("lng", [], "NGA World Port Index designates Qalhat LNG Terminal (Oman LNG) as a dedicated LNG export terminal.", "https://msi.nga.mil/Publications/WPI", "2024"),
    "48406": ("lng", [], "NGA World Port Index designates Khawr al Zubair LNG Terminal as a dedicated gas terminal.", "https://msi.nga.mil/Publications/WPI", "2024"),
    "46545": ("lng", [], "NGA World Port Index designates Soyo Angola LNG Terminal as a dedicated LNG export terminal.", "https://msi.nga.mil/Publications/WPI", "2024"),
    "44542": ("lng", [], "NGA World Port Index designates BOTAS Natural Gas Terminal (Marmara Ereğlisi LNG) as a dedicated LNG terminal.", "https://msi.nga.mil/Publications/WPI", "2024"),
    "31375": ("lng", [], "Isle of Grain hosts National Grid Grain LNG, Europe's largest LNG import terminal (name reflects geographic island, not grain cargo).", "https://www.nationalgrid.com/", "2025"),
    "45635": ("lng", [], "Sonatrach Arzew El Djedid (Bethioua) is Algeria's flagship LNG export port.", "https://www.portarzew.dz/", "2024"),
    "46205": ("lng", [], "Nigeria LNG (NLNG) Bonny Island terminal is West Africa's primary LNG export port.", "https://www.nigerialng.com/", "2024"),
    "11770": ("lng", [], "Atlantic LNG Point Fortin is Trinidad and Tobago's dedicated LNG export port.", "https://www.atlanticlng.com/", "2024"),
    "51585": ("lng", ["dry_bulk"], "Bintulu Port Authority handles Petronas Malaysia LNG Complex exports as primary maritime tonnage.", "https://www.bintuluport.com.my/", "2024"),
    "34880": ("lng", ["tanker"], "Port of Milford Haven hosts South Hook and Dragon LNG terminals alongside crude oil jetties.", "https://www.mhpa.co.uk/", "2024"),
    "9250": ("lng", ["container"], "Port Freeport hosts Freeport LNG liquefaction and export terminal.", "https://www.portfreeport.com/", "2024"),
    # Tanker (beyond WPI explicit oil/LPG terminals)
    "48340": ("tanker", [], "Mawani / Saudi Aramco Ras Tanura is the world's largest offshore crude oil loading terminal.", "https://mawani.gov.sa/", "2025"),
    "48262": ("tanker", ["dry_bulk"], "Port of Fujairah is a global crude oil & marine fuel bunkering tanker hub (plus aggregates/limestone bulk).", "https://www.fujairahport.ae/", "2025"),
    "48282": ("tanker", ["dry_bulk"], "ADNOC / Abu Dhabi Ports Jebel Dhanna & Ruwais handle crude oil and refined product tankers alongside sulfur bulk.", "https://www.adports.ae/", "2025"),
    "48120": ("tanker", ["dry_bulk"], "Mawani King Fahd Industrial Port Yanbu handles Red Sea crude oil and petrochemical tankers alongside clinker.", "https://mawani.gov.sa/", "2025"),
    "45172": ("tanker", [], "Sidi Kerir (SUMED) Mediterranean terminal is Egypt's dedicated crude oil tanker export hub.", "https://www.sumed.org/", "2024"),
    "8980": ("tanker", [], "Louisiana Offshore Oil Port (LOOP) is the U.S. Gulf's deepwater supertanker crude terminal.", "https://www.loopllc.com/", "2024"),
    "19670": ("tanker", [], "Port of Valdez / Alyeska Marine Terminal is the Trans-Alaska Pipeline crude oil tanker terminal.", "https://www.alyeska-pipe.com/", "2024"),
    "48613": ("tanker", ["dry_bulk"], "Gujarat Maritime Board Sikka Port handles ~136 Mt primarily via Reliance Jamnagar crude/product tanker SPMs.", "https://gmbports.org/", "2024-25"),
    "48615": ("tanker", [], "Deendayal / Vadinar Terminal handles Nayara Energy & IOCL crude oil tanker SPMs.", "https://www.deendayalport.gov.in/", "2024-25"),
    "48055": ("tanker", ["dry_bulk"], "Ain Sokhna Terminal handles SUMED & Red Sea petroleum/gas tankers alongside bulk cargoes.", "https://www.sumed.org/", "2024"),
    # Container
    "50000": ("container", ["tanker", "dry_bulk"], "Maritime & Port Authority of Singapore (Keppel/PSA) is the world's busiest container transshipment port.", "https://www.mpa.gov.sg/", "2025"),
    "59970": ("container", ["dry_bulk"], "Shanghai International Port Group (SIPG) Port of Shanghai is the world's largest container port.", "https://www.portshanghai.com.cn/", "2025"),
    "59940": ("container", ["dry_bulk", "tanker"], "Ningbo-Zhoushan Port (Beilun/Ningbo) is a premier global container gateway alongside bulk terminals.", "https://www.nbport.com.cn/", "2025"),
    "60390": ("container", ["dry_bulk"], "Busan Port Authority handles South Korea's primary container gateway and Northeast Asia transshipment.", "https://www.busanpa.com/", "2025"),
    "57857": ("container", [], "Port of Yantian (Shenzhen) is a major South China deepwater container terminal complex.", "https://www.yict.com.cn/", "2025"),
    "57777": ("container", [], "Shekou Container Terminals (Shenzhen) operates as a dedicated container gateway.", "https://www.cmport.com.hk/", "2025"),
    "57840": ("container", ["dry_bulk"], "Hong Kong Marine Department Kwai Tsing is a major Pearl River Delta container hub.", "https://www.mardep.gov.hk/", "2025"),
    "51587": ("container", [], "Port of Tanjung Pelepas (Johor) is a major Southeast Asian container transshipment hub.", "https://www.ptp.com.my/", "2025"),
    "49930": ("container", ["dry_bulk"], "Port Klang Authority operates Northport & Westports Malaysia's largest container gateway.", "https://www.pka.gov.my/", "2025"),
    "57462": ("container", ["roro"], "Port Authority of Thailand Laem Chabang is Thailand's primary deepwater container port.", "https://www.port.co.th/", "2025"),
    "49240": ("container", [], "Sri Lanka Ports Authority Port of Colombo is South Asia's premier container transshipment hub.", "https://www.slpa.lk/", "2025"),
    "16080": ("container", ["dry_bulk"], "Port of Los Angeles is North America's busiest container port.", "https://www.portoflosangeles.org/", "2025"),
    "16070": ("container", ["dry_bulk"], "Port of Long Beach is a premier U.S. West Coast container gateway (with separate Pier G bulk terminal).", "https://polb.com/", "2025"),
    "8530": ("container", [], "Georgia Ports Authority Garden City Terminal (Savannah) is a top U.S. East Coast container hub.", "https://gaports.com/", "2025"),
    "8500": ("container", [], "South Carolina Ports Charleston is a major U.S. Southeast container port.", "https://scspa.com/", "2025"),
    "7640": ("container", ["tanker"], "Port Authority of New York & New Jersey is the U.S. East Coast's largest container gateway.", "https://www.panynj.gov/", "2025"),
    "31560": ("container", [], "Port of Felixstowe is the United Kingdom's largest container port.", "https://www.portoffelixstowe.co.uk/", "2025"),
    "38310": ("container", ["tanker"], "Port of Algeciras Bay is a leading Western Mediterranean container transshipment hub.", "https://www.apba.es/", "2025"),
    "38480": ("container", ["roro"], "Valenciaport is Spain's leading container gateway port.", "https://www.valenciaport.com/", "2025"),
    "45755": ("container", ["roro"], "Tanger Med Port Authority operates Africa and the Mediterranean's largest container transshipment complex.", "https://www.tangermed.ma/", "2025"),
    "40115": ("container", [], "Port of Gioia Tauro is Italy's largest container transshipment terminal.", "https://www.portodigioiatauro.it/", "2025"),
    "30780": ("container", ["dry_bulk"], "Port of Hamburg (HHLA/Eurogate) is Germany's largest container port alongside Hansaport bulk.", "https://www.hafen-hamburg.de/", "2025"),
    "48845": ("container", ["dry_bulk"], "Jawaharlal Nehru Port Authority (JNPA) is India's largest container gateway port.", "https://www.jnport.gov.in/", "2024-25"),
    "49130": ("container", ["tanker", "dry_bulk"], "Cochin Port Authority (Vallarpadam ICTT & BPCL) handles predominantly container and liquid bulk out of 37.75 Mt traffic.", "https://cochinport.gov.in/", "2024-25"),
    "49450": ("container", ["roro", "dry_bulk"], "Chennai Port Authority handles South India's major container and automotive Ro-Ro gateway traffic.", "https://www.chennaiport.gov.in/", "2024-25"),
    "45140": ("container", ["dry_bulk"], "Suez Canal Economic Zone / Port Said East (SCCT) is a premier Eastern Mediterranean container transshipment hub.", "https://sczone.eg/", "2025"),
    "15410": ("container", ["dry_bulk"], "Autoridad Marítima de Panamá Port of Balboa is a major Pacific Panama Canal container transshipment port.", "https://amp.gob.pa/", "2025"),
    "9865": ("container", [], "Autoridad Marítima de Panamá Colón (MIT/CCT) is the Caribbean Panama Canal container hub.", "https://amp.gob.pa/", "2025"),
    "57870": ("container", ["dry_bulk"], "Xiamen Port Authority is a major Southeast China container port.", "https://www.portxiamen.com.cn/", "2025"),
    "53655": ("container", ["tanker"], "NSW Ports Port Botany is Sydney's primary container and bulk liquids gateway.", "https://www.nswports.com.au/", "2024-25"),
    "54030": ("container", ["roro"], "Port of Melbourne is Australia's largest container and general cargo port.", "https://www.portofmelbourne.com/", "2024-25"),
    "35840": ("container", ["tanker", "dry_bulk"], "HAROPA PORT Le Havre is France's largest deepwater container and crude-oil port.", "https://www.haropaport.com/", "2025"),
    # Ro-Ro
    "31280": ("roro", ["lng", "container"], "Port of Antwerp-Bruges Zeebrugge is Europe's largest automotive Ro-Ro and short-sea ferry hub.", "https://www.portofantwerpbruges.com/", "2025"),
    "30810": ("roro", ["container", "dry_bulk"], "bremenports Bremerhaven Auto Terminal (BLG) is one of Europe's largest automotive Ro-Ro hubs.", "https://www.bremenports.de/", "2025"),
    "30950": ("roro", [], "Niedersachsen Ports Emden is Germany's dedicated Volkswagen/automotive Ro-Ro export/import hub.", "https://www.nports.de/", "2025"),
    "24020": ("roro", ["container", "tanker"], "Port of Gothenburg is Scandinavia's largest Ro-Ro freight and automotive terminal.", "https://www.portofgothenburg.com/", "2025"),
    "35580": ("roro", ["container"], "ABP Port of Southampton is the United Kingdom's leading automotive Ro-Ro export/import port.", "https://www.abports.co.uk/", "2025"),
    "23780": ("roro", [], "Port of Drammen is Norway's largest Ro-Ro finished-vehicle import terminal.", "https://drammenhavn.no/", "2025"),
    "35750": ("roro", [], "Port Boulogne Calais is Continental Europe's busiest cross-Channel Ro-Ro freight ferry port.", "https://www.portboulognecalais.fr/", "2025"),
    "35710": ("roro", [], "Port of Dover is the United Kingdom's busiest Roll-on/Roll-off freight ferry port.", "https://www.portofdover.com/", "2025"),
    "8550": ("roro", [], "Georgia Ports Authority Colonel's Island Terminal (Brunswick) is a premier U.S. automotive Ro-Ro port.", "https://gaports.com/", "2025"),
    "37470": ("roro", ["dry_bulk"], "Puerto de Santander operates Spain's leading Atlantic finished-vehicle Ro-Ro terminal.", "https://www.puertosantander.es/", "2025"),
    "39590": ("roro", ["container"], "Port of Livorno is a major Tyrrhenian Sea Ro-Ro Motorways of the Sea hub.", "https://www.portialtotirreno.it/", "2025"),
    "31210": ("roro", ["breakbulk", "dry_bulk"], "North Sea Port Vlissingen handles major European Ro-Ro, forest-product, and breakbulk trades.", "https://en.northseaport.com/", "2025"),
    # Breakbulk
    "31250": ("breakbulk", ["container", "dry_bulk"], "Port of Antwerp-Bruges Antwerp is Europe's #1 conventional breakbulk, steel, and project-cargo hub.", "https://www.portofantwerpbruges.com/", "2025"),
    "9240": ("breakbulk", ["container", "tanker", "dry_bulk"], "Port Houston public terminals handle North America's largest volume of breakbulk steel and project cargo.", "https://porthouston.com/", "2025"),
    "30900": ("breakbulk", ["dry_bulk"], "bremenports Bremen (Neustädter Hafen) is one of Europe's largest continuous breakbulk, steel, and heavy-lift terminals.", "https://www.bremenports.de/", "2025"),
    "48840": ("breakbulk", ["tanker", "dry_bulk"], "Mumbai Port Authority (MbPA) handles general cargo, steel breakbulk, and project cargo alongside offshore liquid bulk.", "https://mumbaiport.gov.in/", "2024-25"),
    "38550": ("breakbulk", ["container", "roro", "dry_bulk"], "Port de Barcelona handles major Mediterranean steel/project breakbulk alongside container and Ro-Ro terminals.", "https://www.portdebarcelona.cat/", "2025"),
    "39470": ("breakbulk", ["container", "roro"], "Ports of Genoa handle major Mediterranean general cargo, steel breakbulk, and project logistics.", "https://www.portsofgenoa.com/", "2025"),
    "35015": ("breakbulk", ["dry_bulk"], "ABP Port of Newport is a premier UK breakbulk steel, timber, and metals general-cargo port.", "https://www.abports.co.uk/", "2025"),
    "31740": ("breakbulk", ["dry_bulk"], "PD Ports Hartlepool specializes in offshore wind project cargo, steel, and general breakbulk.", "https://www.pdports.co.uk/", "2025"),
    "31390": ("breakbulk", ["dry_bulk"], "Peel Ports Medway Chatham Docks handles steel coils, timber, and general breakbulk cargo.", "https://www.peelports.com/", "2025"),
}


def rgb_distance(hex_a: str, hex_b: str) -> float:
    r1, g1, b1 = int(hex_a[1:3], 16), int(hex_a[3:5], 16), int(hex_a[5:7], 16)
    r2, g2, b2 = int(hex_b[1:3], 16), int(hex_b[3:5], 16), int(hex_b[5:7], 16)
    return math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2)


def build_commodity_palette(discovered_slugs: Iterable[str]) -> Dict[str, Dict[str, str]]:
    slugs = sorted({s for s in discovered_slugs if s})
    palette: Dict[str, Dict[str, str]] = {}
    used_hexes: Set[str] = set()

    for slug in slugs:
        if slug in ANCHOR_PALETTE:
            color = ANCHOR_PALETTE[slug].lower()
            label = COMMODITY_LABELS.get(slug, slug.replace("_", " ").title())
            palette[slug] = {"label": label, "color": color}
            used_hexes.add(color)

    candidates: List[str] = []
    for h in range(0, 360, 10):
        for s in (0.45, 0.65, 0.85):
            for l in (0.32, 0.44, 0.56):
                r, g, b = colorsys.hls_to_rgb(h / 360.0, l, s)
                hx = f"#{round(r * 255):02x}{round(g * 255):02x}{round(b * 255):02x}"
                if hx not in candidates:
                    candidates.append(hx)

    for slug in slugs:
        if slug in palette:
            continue
        existing = [item["color"] for item in palette.values()]
        best_hex = None
        best_min_dist = -1.0
        for cand in candidates:
            if cand in used_hexes:
                continue
            min_d = (
                min(rgb_distance(cand, ex) for ex in existing)
                if existing
                else 999.0
            )
            if min_d > best_min_dist:
                best_min_dist = min_d
                best_hex = cand
        if best_hex is None:
            raise ValueError(f"Exhausted palette candidates for {slug}")
        label = COMMODITY_LABELS.get(slug, slug.replace("_", " ").title())
        palette[slug] = {"label": label, "color": best_hex}
        used_hexes.add(best_hex)

    # Validate palette pairwise RGB distance invariants.
    keys = list(palette.keys())
    if len({palette[k]["color"] for k in keys}) != len(keys):
        raise ValueError("Duplicate colors generated in commodity_palette")
    for i in range(len(keys)):
        for j in range(i + 1, len(keys)):
            a, b = keys[i], keys[j]
            dist = rgb_distance(palette[a]["color"], palette[b]["color"])
            if dist < 28.0:
                raise ValueError(
                    f"Palette colors too close: {a} ({palette[a]['color']}) vs "
                    f"{b} ({palette[b]['color']}) = {dist:.2f} < 28.0"
                )
    if "thermal_coal" in palette and "coking_coal" in palette:
        tc_dist = rgb_distance(
            palette["thermal_coal"]["color"], palette["coking_coal"]["color"]
        )
        if tc_dist < 60.0:
            raise ValueError(
                f"thermal_coal vs coking_coal RGB distance {tc_dist:.2f} < 60.0"
            )
    return palette


def normalize_commodity_token(token: str) -> Optional[str]:
    key = re.sub(r"\s+", " ", str(token or "").strip().lower())
    if not key or key in {"dry bulk", "bulk", "general cargo", "lighterage", "lng"}:
        return None
    if key in RAW_COMMODITY_MAP:
        return RAW_COMMODITY_MAP[key]
    slug = re.sub(r"[^a-z0-9]+", "_", key).strip("_")
    if slug in COMMODITY_LABELS:
        return slug
    return None


def _india_port_key(value: Any) -> str:
    aliases = {
        "calcutta": "kolkata",
        "cochin": "kochi",
        "magdalla": "magadalla",
        "marmagao": "mormugao",
        "vishakhapatnam": "visakhapatnam",
        "karikal": "karaikal",
        "dehej": "dahej",
        "dharmatar": "dharamtar",
        "newmangalore": "new mangalore",
        "hazira": "hazira",
        "kamarajar": "kamarajar",
        "ennore": "kamarajar",
        "chandbali": "dhamra",
        "pipavab": "pipavav",
    }
    text = re.sub(r"\([^)]*\)", " ", str(value or "").lower())
    tokens = re.findall(r"[a-z0-9]+", text)
    stop = {
        "port", "authority", "trust", "sea", "sez", "coal", "terminal",
        "system", "dock", "essar", "jsw", "surat", "gujrat", "gujarat",
        "ltd", "limited", "deep", "water", "bay", "bandar",
    }
    mapped = []
    for tok in tokens:
        t = aliases.get(tok, tok)
        if t not in stop:
            mapped.extend(t.split())
    return "-".join(mapped)


_PORT_TOKEN_STOP = {
    "port", "ports", "of", "the", "and", "coal", "terminal", "terminals",
    "bulk", "dry", "cargo", "ore", "iron", "raw", "material", "facilities",
    "facility", "bay", "harbor", "harbour", "anchorage", "jetty", "pier",
    "dock", "docks", "ko", "hang", "gang", "export", "exports", "import",
    "imports", "commercial", "seaport", "sea", "international", "marine",
    "maritime", "barge", "loading", "trans", "shipment", "transshipment",
    "superport", "puerto", "porto", "bandar", "portuaria", "company",
    "deep", "water", "beach", "island", "islands", "city", "town",
    "lake", "river", "point", "cape", "head", "rock", "sound", "strait",
    "channel", "inlet", "creek", "gulf", "coast", "peninsula", "lagoon",
    "reef", "shoal", "bank", "long", "short", "high", "low", "big",
    "small", "little", "grand", "great", "saint", "santa", "new", "old",
}

_PORT_NAME_ALIASES = {
    "dunkirk": "dunkerque",
    "marmagao": "mormugao",
    "calcutta": "kolkata",
    "cochin": "kochi",
    "kopler": "koper",
    "izmayil": "izmail",
    "mykolayiv": "nikolayev",
    "inchon": "incheon",
    "kunsan": "gunsan",
    "tonghae": "donghae",
    "vlissengen": "vlissingen",
    "europoort": "rotterdam",
    "pusan": "busan",
    "gqeberha": "portelizabeth",
    "mesaieed": "ummsaid",
    "coruna": "coruna",
    "lazaro": "lazaro",
    "tubarao": "tubarao",
    "pecem": "pecem",
    "lulea": "lulea",
    "sept": "septiles",
    "sao": "saoluis",
    "antwerpen": "antwerp",
    "al": "alexandria",
    "iskandariyh": "alexandria",
}


def _ascii_fold(text: str) -> str:
    import unicodedata
    norm = unicodedata.normalize("NFKD", text or "")
    return "".join(ch for ch in norm if not unicodedata.combining(ch))


def _port_match_tokens(*texts: Any) -> Set[str]:
    tokens: Set[str] = set()
    for raw in texts:
        if not raw:
            continue
        folded = _ascii_fold(str(raw)).lower()
        # Compact joined form for hyphenated / spaced romanizations like "Shan t ou" or "Hua-lien"
        for chunk in re.split(r"[,;/()]+", folded):
            words = re.findall(r"[a-z0-9]+", chunk)
            filtered = [w for w in words if w not in _PORT_TOKEN_STOP]
            for w in filtered:
                w_norm = _PORT_NAME_ALIASES.get(w, w)
                if len(w_norm) >= 4:
                    tokens.add(w_norm)
            if len(filtered) >= 2:
                joined = "".join(filtered)
                joined_norm = _PORT_NAME_ALIASES.get(joined, joined)
                if len(joined_norm) >= 5:
                    tokens.add(joined_norm)
                # Also 2-word adjacent pairs (e.g. "muara" + "jawa" -> "muarajawa", "port" stripped -> "elizabeth")
                for i in range(len(words) - 1):
                    pair = words[i] + words[i + 1]
                    pair_norm = _PORT_NAME_ALIASES.get(pair, pair)
                    if len(pair_norm) >= 5:
                        tokens.add(pair_norm)
    return tokens


def _tokens_match(toks_a: Set[str], toks_b: Set[str]) -> bool:
    if not toks_a or not toks_b:
        return False
    if toks_a & toks_b:
        return True
    for a in toks_a:
        for b in toks_b:
            if len(a) >= 5 and len(b) >= 5 and (a in b or b in a):
                return True
    return False


_OIL_LNG_WPI_RE = re.compile(
    r"\b(LNG|NATURAL GAS|OIL TERMINAL|OIL FIELD|OIL PORT|TANKER TERMINAL|MARINE OIL|CRUDE|FPSO|FSO|PETROLEUM|LPG TERMINAL)\b"
)


def _is_oil_lng_wpi(port: Dict[str, Any]) -> bool:
    if port.get("specialist_terminal"):
        return False
    return bool(_OIL_LNG_WPI_RE.search(str(port.get("name") or "").upper()))


def load_base_ports() -> Tuple[List[Dict[str, Any]], Dict[str, Dict[str, Any]]]:
    """Load exact 4,033 PortCatalog base records (3,669 WPI + 364 Operating GEM)."""
    base_ports: List[Dict[str, Any]] = []
    seen_ids: Counter[str] = Counter()

    with gzip.open(WORLD_PORTS_PATH, "rt", encoding="utf-8") as fh:
        for index, raw in enumerate(csv.DictReader(fh)):
            name = _clean(raw.get("Plant name"))
            lat = _number(raw.get("Latitude"))
            lon = _number(raw.get("Longitude"))
            if not name or lat is None or lon is None:
                continue
            if not (-90 <= lat <= 90 and -180 <= lon <= 180):
                continue
            raw_id = _clean(raw.get("INDEX_NO"))
            num_id = _number(raw_id)
            if num_id is not None and float(num_id).is_integer():
                raw_id = int(num_id)
            base_id = str(raw_id or f"{_slug(str(name))}-{index + 1}")
            seen_ids[base_id] += 1
            port_id = (
                base_id
                if seen_ids[base_id] == 1
                else f"{base_id}-{seen_ids[base_id]}"
            )
            country_code, _ = _country_identity(raw.get("Country/Area"))
            base_ports.append(
                {
                    "id": port_id,
                    "index_no": str(raw_id) if raw_id is not None else None,
                    "unlocode": None,
                    "gem_asset_id": None,
                    "portwatch_portid": None,
                    "name": str(name),
                    "alternate_name": _clean(raw.get("Alternate Port Name")),
                    "country": country_code,
                    "lat": float(lat),
                    "lon": float(lon),
                    "harbor_type": _clean(raw.get("HARBORTYPE")),
                    "specialist_terminal": False,
                }
            )

    # Load data/coal_trade_terminals.csv.gz for asset_id, parent_port, product_type
    ctt_by_coord: Dict[Tuple[str, float, float], Dict[str, Any]] = {}
    ctt_by_name: Dict[str, Dict[str, Any]] = {}
    if COAL_TRADE_TERMINALS_PATH.exists():
        with gzip.open(COAL_TRADE_TERMINALS_PATH, "rt", encoding="utf-8") as fh:
            for row in csv.DictReader(fh):
                if str(_clean(row.get("status")) or "").lower() != "operating":
                    continue
                clat = _number(row.get("lat"))
                clon = _number(row.get("lon"))
                cname = _clean(row.get("name"))
                if cname and clat is not None and clon is not None:
                    ctt_by_coord[(_normal_key(str(cname)), round(clat, 5), round(clon, 5))] = row
                    ctt_by_name[_normal_key(str(cname))] = row

    gem_terminals: List[Dict[str, Any]] = []
    terminal_ids: Counter[str] = Counter()
    terminal_seen: Set[Tuple[str, float, float]] = set()
    with gzip.open(COAL_TERMINALS_PATH, "rt", encoding="utf-8") as fh:
        for row in csv.DictReader(fh):
            if str(_clean(row.get("Status")) or "").lower() != "operating":
                continue
            lat = _number(row.get("Latitude"))
            lon = _number(row.get("Longitude"))
            name = _clean(row.get("Plant name"))
            if not name or lat is None or lon is None:
                continue
            if not (-90 <= lat <= 90 and -180 <= lon <= 180):
                continue
            identity = (_normal_key(str(name)), round(lat, 5), round(lon, 5))
            if identity in terminal_seen:
                continue
            terminal_seen.add(identity)
            base_tid = f"gem-terminal-{_slug(str(name))}"
            terminal_ids[base_tid] += 1
            tid = (
                base_tid
                if terminal_ids[base_tid] == 1
                else f"{base_tid}-{terminal_ids[base_tid]}"
            )
            official = OFFICIAL_TERMINAL_POINTS.get(_normal_key(str(name)))
            eff_lat = float(official["lat"]) if official else float(lat)
            eff_lon = float(official["lon"]) if official else float(lon)
            ctt_row = ctt_by_coord.get(identity) or ctt_by_name.get(_normal_key(str(name))) or {}
            country_code, _ = _country_identity(row.get("Country/Area"))
            wiki_url = _clean(row.get("Wiki URL"))
            if wiki_url and not str(wiki_url).startswith(("http://", "https://")):
                wiki_url = None
            gem_rec = {
                "id": tid,
                "index_no": None,
                "unlocode": None,
                "gem_asset_id": _clean(ctt_row.get("asset_id")),
                "portwatch_portid": None,
                "name": str(name),
                "alternate_name": _clean(ctt_row.get("parent_port")) or _clean(row.get("Location")),
                "country": country_code,
                "lat": eff_lat,
                "lon": eff_lon,
                "specialist_terminal": True,
                "product_type": _clean(row.get("Coal type")) or _clean(ctt_row.get("product_type")) or "Coal",
                "trade_direction": _clean(row.get("Technology")),
                "wiki_url": wiki_url,
                "location": _clean(row.get("Location")),
                "parent_port": _clean(ctt_row.get("parent_port")),
                "source_text": _clean(ctt_row.get("source_text")),
            }
            base_ports.append(gem_rec)
            gem_terminals.append(gem_rec)

    by_id = {p["id"]: p for p in base_ports}
    return base_ports, by_id


def load_pw_ports() -> List[Dict[str, Any]]:
    if not PORT_WEATHER_JS_PATH.exists():
        return []
    text = PORT_WEATHER_JS_PATH.read_text(encoding="utf-8")
    out: List[Dict[str, Any]] = []
    pattern = re.compile(
        r"\{\s*id:\s*'([^']+)',\s*name:\s*'((?:[^'\\]|\\.)*)',\s*"
        r"country:\s*'([^']+)',.*?lat:\s*(-?[\d.]+),\s*lon:\s*(-?[\d.]+),\s*"
        r"cargo:\s*'([^']*)'"
    )
    for m in pattern.finditer(text):
        iso2 = PW_COUNTRY_ISO2.get(m.group(3).lower())
        tokens = [t.strip() for t in m.group(6).split(",") if t.strip()]
        out.append(
            {
                "pw_id": m.group(1),
                "name": m.group(2).replace("\\'", "'"),
                "country": iso2,
                "lat": float(m.group(4)),
                "lon": float(m.group(5)),
                "cargo_raw": m.group(6),
                "cargo_tokens": tokens,
            }
        )
    return out


def load_india_sources() -> Tuple[List[Dict[str, Any]], Dict[str, Dict[str, float]], Dict[str, Counter[str]]]:
    specs: List[Dict[str, Any]] = []
    if INDIA_SPECS_PATH.exists():
        specs = json.loads(INDIA_SPECS_PATH.read_text(encoding="utf-8")).get("ports", [])

    imports_by_key: Dict[str, Dict[str, float]] = defaultdict(
        lambda: {"coking": 0.0, "non_coking": 0.0, "total": 0.0, "coke": 0.0}
    )
    if INDIA_COAL_IMPORTS_PATH.exists():
        with INDIA_COAL_IMPORTS_PATH.open("r", encoding="utf-8-sig", newline="") as fh:
            for row in csv.DictReader(fh):
                raw_name = str(row.get("import_port") or "").strip()
                if not raw_name:
                    continue
                key = _india_port_key(raw_name)
                if key == "sez-mundra":
                    key = "mundra"
                elif key == "mormugao":
                    key = "mormugao"
                elif key == "kolkata":
                    key = "kolkata"
                elif key == "enore":
                    key = "kamarajar"
                imports_by_key[key]["coking"] += float(row.get("coking_coal_mt") or 0.0)
                imports_by_key[key]["non_coking"] += float(row.get("non_coking_coal_mt") or 0.0)
                imports_by_key[key]["total"] += float(row.get("total_coal_mt") or 0.0)
                imports_by_key[key]["coke"] += float(row.get("coke_products_mt") or 0.0)

    berth_counts: Dict[str, Counter[str]] = defaultdict(Counter)
    if BERTHING_STATUS_DIR.exists():
        for path in sorted(BERTHING_STATUS_DIR.glob("*.json")):
            if path.name in {"meta-berthing-candidates.json", "official-source-status.json", "source-registry.json", "vessels.json"}:
                continue
            try:
                data = json.loads(path.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                continue
            records = data if isinstance(data, list) else data.get("ports") or data.get("vessels") or []
            if not isinstance(records, list):
                continue
            for item in records:
                if not isinstance(item, dict):
                    continue
                pname = item.get("port_name") or item.get("port") or item.get("asset_name")
                cargo_cat = str(item.get("cargo_category") or "").lower()
                if not pname or not cargo_cat:
                    continue
                pkey = _india_port_key(pname)
                if "thermal" in cargo_cat or "steam" in cargo_cat:
                    berth_counts[pkey]["thermal_coal"] += 1
                elif "coking" in cargo_cat or "pci" in cargo_cat:
                    berth_counts[pkey]["coking_coal"] += 1
                elif "iron ore" in cargo_cat:
                    berth_counts[pkey]["iron_ore"] += 1

    return specs, imports_by_key, berth_counts


def load_iron_ore_terminals() -> List[Dict[str, Any]]:
    if not IRON_ORE_TERMINALS_PATH.exists():
        return []
    out: List[Dict[str, Any]] = []
    with gzip.open(IRON_ORE_TERMINALS_PATH, "rt", encoding="utf-8") as fh:
        for row in csv.DictReader(fh):
            if str(_clean(row.get("status")) or "").lower() != "operating":
                continue
            lat = _number(row.get("lat"))
            lon = _number(row.get("lon"))
            if lat is None or lon is None:
                continue
            cc, _ = _country_identity(row.get("country"))
            out.append(
                {
                    "asset_id": _clean(row.get("asset_id")),
                    "name": _clean(row.get("name")),
                    "parent_port": _clean(row.get("parent_port")),
                    "country": cc,
                    "lat": float(lat),
                    "lon": float(lon),
                    "source_url": _clean(row.get("source_url")) or "https://www.worldsteel.org/",
                    "source_date": _clean(row.get("source_date")) or "2025",
                    "source_text": _clean(row.get("source_text")) or "Specialist iron ore export/import terminal.",
                }
            )
    return out


def load_optional_snapshots() -> Tuple[Dict[str, Dict[str, Any]], List[Dict[str, Any]]]:
    """Load optional cached NGA WPI & IMF PortWatch snapshots if present."""
    wpi_by_index: Dict[str, Dict[str, Any]] = {}
    if NGA_WPI_SNAPSHOT_PATH.exists():
        with gzip.open(NGA_WPI_SNAPSHOT_PATH, "rt", encoding="utf-8") as fh:
            for row in csv.DictReader(fh):
                idx = _clean(row.get("World Port Index Number") or row.get("INDEX_NO"))
                num = _number(idx)
                if num is not None and float(num).is_integer():
                    idx = str(int(num))
                if idx:
                    wpi_by_index[str(idx)] = row

    portwatch_rows: List[Dict[str, Any]] = []
    if IMF_PORTWATCH_SNAPSHOT_PATH.exists():
        with gzip.open(IMF_PORTWATCH_SNAPSHOT_PATH, "rt", encoding="utf-8") as fh:
            data = json.load(fh)
            if isinstance(data, list):
                portwatch_rows = data
            elif isinstance(data, dict):
                portwatch_rows = data.get("features") or data.get("ports") or []
    return wpi_by_index, portwatch_rows


def fetch_external_snapshots() -> None:
    """Download NGA WPI UpdatedPub150.csv & IMF PortWatch FeatureServer into data/."""
    import httpx  # imported only on explicit --fetch

    print("Fetching NGA World Port Index UpdatedPub150.csv ...")
    with httpx.Client(timeout=60.0, follow_redirects=True) as client:
        resp = client.get(NGA_WPI_DOWNLOAD_URL)
        resp.raise_for_status()
        with gzip.open(NGA_WPI_SNAPSHOT_PATH, "wt", encoding="utf-8") as fh:
            fh.write(resp.text)
        print(f"Saved NGA WPI snapshot to {NGA_WPI_SNAPSHOT_PATH}")

        print("Fetching IMF PortWatch_ports_database ...")
        features: List[Dict[str, Any]] = []
        offset = 0
        page_size = 1000
        while True:
            q_resp = client.get(
                PORTWATCH_QUERY_URL,
                params={
                    "where": "1=1",
                    "outFields": "*",
                    "outSR": "4326",
                    "resultOffset": offset,
                    "resultRecordCount": page_size,
                    "f": "json",
                },
            )
            q_resp.raise_for_status()
            payload = q_resp.json()
            batch = payload.get("features") or []
            if not batch:
                break
            features.extend(batch)
            if not payload.get("exceededTransferLimit") and len(batch) < page_size:
                break
            offset += len(batch)
        with gzip.open(IMF_PORTWATCH_SNAPSHOT_PATH, "wt", encoding="utf-8") as fh:
            json.dump(features, fh)
        print(f"Saved {len(features)} IMF PortWatch records to {IMF_PORTWATCH_SNAPSHOT_PATH}")


def _flag_true(value: Any) -> bool:
    return str(_clean(value) or "").strip().lower() in {"y", "yes", "true", "1"}


def _dedup_secondary(primary: Optional[str], secondaries: Sequence[str]) -> List[Dict[str, str]]:
    seen: Set[str] = set()
    has_split_coal = primary in {"thermal_coal", "coking_coal"} or any(
        s in {"thermal_coal", "coking_coal"} for s in secondaries
    )
    out: List[Dict[str, str]] = []
    for slug in secondaries:
        if not slug or slug == primary or slug == "other_dry_bulk" or slug in seen:
            continue
        if has_split_coal and slug == "coal_unsplit":
            continue
        if slug not in COMMODITY_LABELS:
            continue
        seen.add(slug)
        out.append({"id": slug, "label": COMMODITY_LABELS[slug]})
    return out


def _build_entry(
    port: Dict[str, Any],
    *,
    port_category: str,
    port_categories: Sequence[str],
    primary_commodity: Optional[str],
    secondary_commodities: Sequence[str],
    evidence_tier: str,
    classification_basis: str,
    source_url: str,
    source_as_of: str,
) -> Dict[str, Any]:
    cats = sorted(set(port_categories))
    if port_category != "unclassified" and port_category not in cats:
        cats.append(port_category)
        cats = sorted(set(cats))
    if port_category == "unclassified":
        cats = [c for c in cats if c != "dry_bulk"]
        primary_commodity = None
    if port_category != "dry_bulk":
        primary_commodity = None

    primary_label = COMMODITY_LABELS[primary_commodity] if primary_commodity else None
    sec_list = _dedup_secondary(primary_commodity, secondary_commodities) if primary_commodity else []
    return {
        "match_keys": {
            "id": port["id"],
            "index_no": port["index_no"],
            "unlocode": port["unlocode"],
            "gem_asset_id": port["gem_asset_id"],
            "portwatch_portid": port["portwatch_portid"],
            "name": port["name"],
            "country": port["country"],
            "lat": round(float(port["lat"]), 6),
            "lon": round(float(port["lon"]), 6),
        },
        "port_category": port_category,
        "port_categories": cats,
        "primary_commodity": primary_commodity,
        "primary_commodity_label": primary_label,
        "secondary_commodities": sec_list,
        "evidence_tier": evidence_tier,
        "classification_basis": classification_basis.strip(),
        "source_url": source_url.strip(),
        "source_as_of": source_as_of.strip(),
    }


def _indonesian_coal_basis(port: Dict[str, Any], *, co_located: bool = False) -> str:
    name_l = str(port.get("name") or "").lower()
    tdir = str(port.get("trade_direction") or "").lower()
    if "cigading" in name_l:
        desc = "GEM operating coal and industrial bulk terminal at Cigading (West Java steelworks/power-generation thermal coal and bulk handling)."
    elif "cilacap" in name_l or "tanjung intan" in name_l:
        desc = "GEM operating coal terminal at Tanjung Intan-Cilacap (Central Java thermal coal and industrial bulk receiving/coastal port)."
    elif tdir in {"domestic", "imports"} or any(
        k in name_l for k in ("suralaya", "banten", "labuhan angin", "paiton", "tanjung jati", "tuban", "talang duku")
    ):
        desc = "GEM operating domestic/import thermal coal receiving jetty in Indonesia (serving Java/Sumatra power-generation demand)."
    else:
        desc = "GEM operating coal export terminal in Indonesia (Kalimantan/Sumatra steam/thermal coal export basin)."
    if co_located:
        return f"Co-located with {port['name']} ({desc})"
    return desc


def _index_operating_gem_for_wpi(gem_ports: List[Dict[str, Any]]) -> Dict[int, list]:
    buckets: Dict[int, list] = defaultdict(list)
    for g in gem_ports:
        names = _port_match_tokens(g["name"], g.get("location"), g.get("parent_port"))
        buckets[math.floor(g["lat"] / 2)].append((g, g["lat"], g["lon"], names))
    return buckets


def _match_wpi_to_operating_gem(wpi_port: Dict[str, Any], gem_buckets: Dict[int, list]) -> List[Dict[str, Any]]:
    if _is_oil_lng_wpi(wpi_port):
        return []
    port_names = _port_match_tokens(wpi_port["name"], wpi_port.get("alternate_name"))
    w_cc = wpi_port.get("country")
    lat_b = math.floor(wpi_port["lat"] / 2)
    matches = []
    for b in range(lat_b - 1, lat_b + 2):
        for g, glat, glon, gnames in gem_buckets.get(b, ()):
            if g.get("country") and w_cc and g["country"] != w_cc:
                continue
            dist = _haversine_km(wpi_port["lat"], wpi_port["lon"], glat, glon)
            if dist > 35.0:
                continue
            if _tokens_match(port_names, gnames) or dist <= 4.0:
                matches.append((dist, g))
    matches.sort(key=lambda x: x[0])
    return [m[1] for m in matches]


def _classify_india_port(
    port: Dict[str, Any],
    spec: Optional[Dict[str, Any]],
    imports_by_key: Dict[str, Dict[str, float]],
    berth_counts: Dict[str, Counter[str]],
) -> Optional[Dict[str, Any]]:
    """Reconcile India BPS Major/Non-major specs + Ministry of Coal imports + berthing_status."""
    if port.get("country") != "IN":
        return None
    pid = port["id"]

    # Special verified multi-sector / non-coal WPI ports in India
    if pid in CURATED_SECTOR_HUBS or pid in CURATED_BULK_HUBS:
        return None

    is_gem = bool(port.get("specialist_terminal"))
    spec_name = spec.get("asset_name") if spec else port["name"]
    pkey = _india_port_key(spec_name)
    imp = imports_by_key.get(pkey) or imports_by_key.get(_india_port_key(port["name"]))
    berth = berth_counts.get(pkey) or berth_counts.get(_india_port_key(port["name"]))

    # Special rule for 48630 KANDLA (Deendayal Port Authority): Salt > Thermal coal in BPS 2024-25
    if pid == "48630":
        return {
            "primary": "salt",
            "secondary": ["thermal_coal", "fertiliser", "grain", "iron_ore"],
            "tier": "tier_1_port_authority",
            "basis": (
                "Deendayal Port Authority (Kandla) BPS 2024-25 reports Salt (17.484 Mt) "
                "ahead of Thermal Coal (17.034 Mt) as #1 dry-bulk commodity."
            ),
            "source_url": "https://www.deendayalport.gov.in/",
            "source_as_of": "2024-25",
            "extra_sectors": ["tanker"],
        }

    # Special rule for Visakhapatnam (49480 & GEM): Ministry of Coal 15.14 Mt coal imports
    # (10.498 Mt non-coking + 4.642 Mt coking) > 11.87 Mt iron ore in BPS Major Commodity table.
    if pkey == "visakhapatnam":
        return {
            "primary": "thermal_coal",
            "secondary": ["iron_ore", "coking_coal", "mineral_concentrates", "fertiliser"],
            "tier": "tier_1_port_authority",
            "basis": (
                "Ministry of Coal 2024-25 reports Visakhapatnam Sea imported 15.140 Mt total coal "
                "(10.498 Mt non-coking thermal vs 4.642 Mt coking), exceeding BPS Iron Ore/Pellets (11.870 Mt)."
            ),
            "source_url": MINISTRY_OF_COAL_URL,
            "source_as_of": "2024-25",
            "extra_sectors": ["container"],
        }

    # For Major ports (excluding Krishnapatnam which is Non-major NM105!), trust dry_bulk_commodities
    if spec and spec.get("port_class") == "Major":
        dbc = spec.get("dry_bulk_commodities") or []
        parsed_dbc: List[Tuple[str, float, str]] = []
        for row in dbc:
            raw_comm = str(row.get("commodity") or "").strip()
            slug = normalize_commodity_token(raw_comm)
            mt = float(row.get("total_mt") or 0.0)
            if slug and mt > 0:
                parsed_dbc.append((slug, mt, raw_comm or slug))
        if parsed_dbc:
            parsed_dbc.sort(key=lambda x: -x[1])
            primary = parsed_dbc[0][0]
            # If Tuna Tekra GEM terminal specifically, it is the dedicated coal/bulk terminal
            if pid == "gem-terminal-tuna-tekra-port-coal-terminal":
                primary = "thermal_coal"
                sec = ["coking_coal", "iron_ore"]
                basis = (
                    "Tuna Tekra / Kandla dedicated coal terminal; Ministry of Coal 2024-25 "
                    "reports 11.132 Mt non-coking thermal coal vs 0.997 Mt coking coal imports."
                )
            else:
                sec = [s for s, _, _ in parsed_dbc[1:5] if s != primary]
                top_name = parsed_dbc[0][2]
                top_mt = parsed_dbc[0][1]
                basis = (
                    f"India Basic Port Statistics 2024-25 ({spec.get('asset_name')}) reports "
                    f"{top_name} ({top_mt:.3f} Mt) as #1 dry-bulk cargo."
                )
            src_url = next(
                (s.get("url") for s in (spec.get("sources") or []) if s.get("url")),
                BPS_2024_25_URL,
            )
            return {
                "primary": primary,
                "secondary": sec,
                "tier": "tier_1_port_authority",
                "basis": basis,
                "source_url": src_url,
                "source_as_of": "2024-25",
                "extra_sectors": [],
            }

    # For Non-major Indian ports (including Krishnapatnam NM105, Dhamra NM191, Gangavaram NM099, Mundra NM024):
    # NEVER read dry_bulk_commodities (due to NM105 fuzzy copy bug from Visakhapatnam!).
    # Use commodity_flows (coal_total) + latest_traffic_mt + coal_imports_by_port.csv + berthing_status.
    if spec and spec.get("port_class") == "Non-major":
        flows = [f for f in (spec.get("commodity_flows") or []) if f.get("commodity") == "coal_total"]
        coal_flows_mt = sum(float(f.get("quantity_mt") or 0.0) for f in flows)
        has_explicit_zero_coal = bool(flows) and coal_flows_mt == 0.0
        traffic_mt = float(spec.get("latest_traffic_mt") or 0.0)
        non_coking = imp["non_coking"] if imp else 0.0
        coking = imp["coking"] if imp else 0.0
        total_imp = imp["total"] if imp else 0.0

        src_url = next(
            (s.get("url") for s in (spec.get("sources") or []) if s.get("url")),
            MINISTRY_OF_COAL_URL,
        )

        # Explicit zero coal in BPS (e.g., Pipavav NM035: coal_total=0 across 13.933 Mt traffic, 0.239 Mt MoC imports)
        if has_explicit_zero_coal and (traffic_mt == 0.0 or total_imp / traffic_mt < 0.05):
            sec = ["fertiliser"]
            if non_coking > 0:
                sec.append("thermal_coal")
            extra_sec = ["container", "roro"] if not is_gem else []
            return {
                "primary": "other_dry_bulk",
                "secondary": sec,
                "tier": "unspecified_dry_bulk",
                "basis": (
                    f"BPS 2024-25 ({spec.get('asset_name')}, {spec.get('official_port_id')}) explicitly reports "
                    f"coal_total=0 across {traffic_mt:.3f} Mt total traffic"
                    + (
                        f" while Ministry of Coal FY2024-25 records {total_imp:.3f} Mt coal imports; "
                        if total_imp > 0
                        else "; "
                    )
                    + "full dry-bulk sub-commodity tonnage split is unavailable."
                ),
                "source_url": src_url,
                "source_as_of": "2024-25",
                "extra_sectors": extra_sec,
            }

        # Non-major ports with verified coal dominance (never blind `or is_gem`)
        coal_share_ok = traffic_mt == 0.0 or (total_imp / traffic_mt) >= 0.05
        if coal_flows_mt > 0 or (total_imp > 0.2 and coal_share_ok):
            if coking > non_coking and coking > 0:
                primary = "coking_coal"
                sec = ["thermal_coal"]
            elif non_coking > 0 or coal_flows_mt > 0:
                primary = "thermal_coal"
                sec = ["coking_coal"] if coking > 0.5 else []
            else:
                primary = "thermal_coal"
                sec = []

            if pkey == "bedi":
                sec.extend(["bauxite_alumina", "cement_clinker"])

            # Add iron_ore secondary where verified in iron_ore_terminals / berthing_status
            if pkey in {"krishnapatnam", "dhamra", "gangavaram", "hazira", "dharamtar", "jaigarh"}:
                sec.append("iron_ore")
            if berth and berth.get("iron_ore", 0) > 0:
                sec.append("iron_ore")

            parts = []
            if coal_flows_mt > 0 and traffic_mt > 0:
                pct = min(100.0, coal_flows_mt / traffic_mt * 100.0)
                parts.append(
                    f"BPS 2024-25 commodity_flows reports {coal_flows_mt:.3f} Mt coal_total "
                    f"({pct:.1f}% of {traffic_mt:.3f} Mt traffic)"
                )
            if total_imp > 0:
                parts.append(
                    f"Ministry of Coal FY2024-25 imports: {non_coking:.3f} Mt non-coking thermal "
                    f"vs {coking:.3f} Mt coking coal"
                )
            if pkey == "krishnapatnam":
                parts.append("overriding duplicated Visakhapatnam dry_bulk_commodities on NM105")
            return {
                "primary": primary,
                "secondary": sec,
                "tier": "tier_1_port_authority",
                "basis": "; ".join(parts) + ".",
                "source_url": src_url,
                "source_as_of": "2024-25",
                "extra_sectors": [],
            }

    # Check coal_imports_by_port.csv directly for any remaining Indian GEM terminal
    if imp and imp["total"] > 0.1:
        primary = "coking_coal" if imp["coking"] > imp["non_coking"] else "thermal_coal"
        sec = ["thermal_coal" if primary == "coking_coal" else "coking_coal"] if min(imp["coking"], imp["non_coking"]) > 0.3 else []
        return {
            "primary": primary,
            "secondary": sec,
            "tier": "tier_1_port_authority",
            "basis": (
                f"Ministry of Coal FY2024-25 import statistics: {imp['non_coking']:.3f} Mt "
                f"non-coking thermal vs {imp['coking']:.3f} Mt coking coal."
            ),
            "source_url": MINISTRY_OF_COAL_URL,
            "source_as_of": "2024-25",
            "extra_sectors": [],
        }
    return None


def build_catalog(fetch: bool = False) -> Dict[str, Any]:
    if fetch:
        fetch_external_snapshots()

    base_ports, _ = load_base_ports()
    pw_ports = load_pw_ports()
    india_specs, imports_by_key, berth_counts = load_india_sources()
    iron_ore_terminals = load_iron_ore_terminals()
    wpi_snapshot, portwatch_snapshot = load_optional_snapshots()

    gem_ports = [p for p in base_ports if p["specialist_terminal"]]
    wpi_ports = [p for p in base_ports if not p["specialist_terminal"]]
    gem_buckets = _index_operating_gem_for_wpi(gem_ports)

    # Enrich base_ports with optional snapshots (UN/LOCODE & PortWatch portid)
    pw_snapshot_by_locode: Dict[str, Dict[str, Any]] = {}
    pw_snapshot_list: List[Dict[str, Any]] = []
    for feat in portwatch_snapshot:
        attrs = feat.get("attributes") if isinstance(feat, dict) and "attributes" in feat else feat
        geom = feat.get("geometry") if isinstance(feat, dict) else None
        if not isinstance(attrs, dict):
            continue
        plat = _number((geom or {}).get("y") or attrs.get("lat") or attrs.get("latitude"))
        plon = _number((geom or {}).get("x") or attrs.get("lon") or attrs.get("longitude"))
        if plat is None or plon is None:
            continue
        rec = {**attrs, "_lat": plat, "_lon": plon}
        pw_snapshot_list.append(rec)
        loc = _clean(attrs.get("unlocode") or attrs.get("UNLOCODE"))
        if loc:
            pw_snapshot_by_locode[str(loc).upper()] = rec

    for p in wpi_ports:
        snap = wpi_snapshot.get(str(p.get("index_no") or ""))
        if snap:
            loc = _clean(snap.get("UN/LOCODE") or snap.get("unlocode"))
            if loc:
                p["unlocode"] = str(loc).upper()
        if p.get("unlocode") and p["unlocode"] in pw_snapshot_by_locode:
            p["portwatch_portid"] = _clean(pw_snapshot_by_locode[p["unlocode"]].get("portid"))

    # Helper lookups
    def match_india_spec(port: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        if port.get("country") != "IN":
            return None
        pname_key = _india_port_key(port["name"])
        best_spec = None
        best_dist = 999999.0
        for sp in india_specs:
            slat, slon = sp.get("latitude"), sp.get("longitude")
            if slat is None or slon is None:
                continue
            d = _haversine_km(port["lat"], port["lon"], float(slat), float(slon))
            skey = _india_port_key(sp.get("asset_name"))
            same_name = bool(pname_key and skey and (pname_key in skey or skey in pname_key))
            max_d = 20.0 if same_name else 8.0
            if d <= max_d and d < best_dist:
                best_dist = d
                best_spec = sp
        return best_spec

    # Pre-compute optimal 1-to-1 non-colliding PortCatalog match per PW_PORTS entry:
    # requires same country + (name/alias similarity within <= 25 km OR tight <= 8 km co-location),
    # protects dedicated NGA WPI oil/LNG terminals, and prefers WPI parent ports over GEM terminals.
    pw_edges: List[Tuple[bool, bool, float, int, Dict[str, Any], Dict[str, Any]]] = []
    for idx, pw in enumerate(pw_ports):
        pw_toks = _port_match_tokens(pw["name"])
        for p in base_ports:
            if pw["country"] and p.get("country") and pw["country"] != p["country"]:
                continue
            d = _haversine_km(p["lat"], p["lon"], pw["lat"], pw["lon"])
            if d > 25.0:
                continue
            p_toks = _port_match_tokens(p["name"], p.get("alternate_name"), p.get("parent_port"))
            name_match = _tokens_match(pw_toks, p_toks)
            if _is_oil_lng_wpi(p) and not name_match:
                continue
            if not name_match and d > 8.0:
                continue
            # Never match an unnamed PW port onto a GEM terminal whose parent_port names a different city
            if not name_match and p.get("specialist_terminal") and p.get("parent_port"):
                continue
            pw_edges.append((not name_match, bool(p.get("specialist_terminal")), d, idx, pw, p))

    pw_edges.sort(key=lambda item: (item[0], item[1], item[2], item[3], item[5]["id"]))
    pw_by_port_id: Dict[str, Dict[str, Any]] = {}
    used_pw_indices: Set[int] = set()
    for _, _, _, pw_idx, pw, p in pw_edges:
        if pw_idx in used_pw_indices or p["id"] in pw_by_port_id:
            continue
        used_pw_indices.add(pw_idx)
        pw_by_port_id[p["id"]] = pw

    def match_pw_entry(port: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        return pw_by_port_id.get(port["id"])

    # Pre-compute 1-to-1 iron ore terminal -> WPI parent port (eliminates 30 km proximity broadcast)
    iot_by_wpi_id: Dict[str, Dict[str, Any]] = {}
    for iot in iron_ore_terminals:
        iot_toks = _port_match_tokens(iot.get("name"), iot.get("parent_port"))
        iot_parent_toks = _port_match_tokens(iot.get("parent_port"))
        named_cands: List[Tuple[float, Dict[str, Any]]] = []
        unnamed_cands: List[Tuple[float, Dict[str, Any]]] = []
        for w in wpi_ports:
            if _is_oil_lng_wpi(w):
                continue
            if iot["country"] and w.get("country") and iot["country"] != w["country"]:
                continue
            d = _haversine_km(w["lat"], w["lon"], iot["lat"], iot["lon"])
            if d > 30.0:
                continue
            w_toks = _port_match_tokens(w["name"], w.get("alternate_name"))
            if _tokens_match(iot_toks, w_toks):
                named_cands.append((d, w))
            elif d <= 8.0 or (iot_toks and "sepetiba" in iot_toks and "guaiba" in w_toks):
                # Do not fall back to a different port if parent_port explicitly names another city
                if not (iot_parent_toks and any(t in _port_match_tokens(w["name"]) for t in iot_parent_toks)):
                    unnamed_cands.append((d, w))
        best_w = None
        if named_cands:
            named_cands.sort(key=lambda x: x[0])
            best_w = named_cands[0][1]
        elif unnamed_cands:
            unnamed_cands.sort(key=lambda x: x[0])
            best_w = unnamed_cands[0][1]
        if best_w is not None and best_w["id"] not in iot_by_wpi_id:
            iot_by_wpi_id[best_w["id"]] = iot

    def match_iron_ore_terminal(port: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        return iot_by_wpi_id.get(port["id"])

    # Pre-compute operating GEM terminal -> WPI parent port(s) without blind 18 km broadcast
    gem_by_wpi_id: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    for g in gem_ports:
        g_toks = _port_match_tokens(g["name"], g.get("location"), g.get("parent_port"))
        g_parent_toks = _port_match_tokens(g.get("parent_port"))
        named_cands: List[Tuple[float, Dict[str, Any]]] = []
        unnamed_cands: List[Tuple[float, Dict[str, Any]]] = []
        for w in wpi_ports:
            if _is_oil_lng_wpi(w):
                continue
            if g.get("country") and w.get("country") and g["country"] != w["country"]:
                continue
            d = _haversine_km(w["lat"], w["lon"], g["lat"], g["lon"])
            if d > 35.0:
                continue
            w_toks = _port_match_tokens(w["name"], w.get("alternate_name"))
            if _tokens_match(g_toks, w_toks):
                named_cands.append((d, w))
            elif d <= 4.0 and not g_parent_toks:
                unnamed_cands.append((d, w))
            elif d <= 4.0 and g_parent_toks and _tokens_match(g_parent_toks, w_toks):
                unnamed_cands.append((d, w))
        named_cands.sort(key=lambda x: x[0])
        unnamed_cands.sort(key=lambda x: x[0])
        if named_cands and not (named_cands[0][0] > 15.0 and unnamed_cands and unnamed_cands[0][0] <= 3.0):
            closest_d = named_cands[0][0]
            for d_cand, w in named_cands:
                if closest_d <= 5.0 and d_cand > 12.0:
                    continue
                gem_by_wpi_id[w["id"]].append(g)
        elif unnamed_cands:
            gem_by_wpi_id[unnamed_cands[0][1]["id"]].append(g)
    for wid in gem_by_wpi_id:
        wref = next(w for w in wpi_ports if w["id"] == wid)
        gem_by_wpi_id[wid].sort(
            key=lambda g: _haversine_km(wref["lat"], wref["lon"], g["lat"], g["lon"])
        )

    def match_cargo_profile(port: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        cc = str(port.get("country") or "").upper()
        norm = " ".join(re.sub(r"[^a-z0-9 ]", " ", port["name"].lower()).split())
        for prof in CARGO_PROFILES:
            if cc == prof["country"] and any(norm == a or norm == f"port {a}" for a in prof["names"]):
                return prof
        return None

    def pw_secondaries(pw: Optional[Dict[str, Any]]) -> List[str]:
        if not pw:
            return []
        out = []
        for tok in pw["cargo_tokens"]:
            slug = normalize_commodity_token(tok)
            if slug:
                out.append(slug)
        return out

    entries: List[Dict[str, Any]] = []

    for port in base_ports:
        pid = port["id"]
        is_gem = bool(port["specialist_terminal"])
        pw_match = match_pw_entry(port)
        pw_sec = pw_secondaries(pw_match)

        # 1. Explicit Curated Sector Hubs (non-bulk primary sectors: lng, tanker, container, roro, breakbulk)
        if pid in CURATED_SECTOR_HUBS:
            sec_cat, extra_cats, basis, src_url, as_of = CURATED_SECTOR_HUBS[pid]
            cats = [sec_cat] + list(extra_cats)
            if pw_match or (not is_gem and gem_by_wpi_id.get(pid)):
                if "dry_bulk" not in cats:
                    cats.append("dry_bulk")
            entries.append(
                _build_entry(
                    port,
                    port_category=sec_cat,
                    port_categories=cats,
                    primary_commodity=None,
                    secondary_commodities=[],
                    evidence_tier="tier_3_curated_benchmark",
                    classification_basis=basis,
                    source_url=src_url,
                    source_as_of=as_of,
                )
            )
            continue

        # 2. Tier 1 Coal Benchmarks (Hay Point, Gladstone, Newcastle, Port Kembla, RBCT, Hampton Roads, Mobile, Baltimore, Neptune, Colombia)
        if pid in TIER1_COAL_BENCHMARKS:
            info = TIER1_COAL_BENCHMARKS[pid]
            cats = ["dry_bulk"]
            if pid == "53690":
                cats.append("breakbulk")
            entries.append(
                _build_entry(
                    port,
                    port_category="dry_bulk",
                    port_categories=cats,
                    primary_commodity=info["primary"],
                    secondary_commodities=list(info["secondary"]) + pw_sec,
                    evidence_tier="tier_1_port_authority",
                    classification_basis=info["basis"],
                    source_url=info["source_url"],
                    source_as_of=info["source_as_of"],
                )
            )
            continue

        # 3. Tier 1 India Reconciliation (Major BPS + Non-major commodity_flows + coal_imports_by_port.csv)
        india_res = _classify_india_port(
            port, match_india_spec(port), imports_by_key, berth_counts
        )
        if india_res is not None:
            cats = ["dry_bulk"] + list(india_res.get("extra_sectors") or [])
            entries.append(
                _build_entry(
                    port,
                    port_category="dry_bulk",
                    port_categories=cats,
                    primary_commodity=india_res["primary"],
                    secondary_commodities=list(india_res["secondary"]) + pw_sec,
                    evidence_tier=india_res["tier"],
                    classification_basis=india_res["basis"],
                    source_url=india_res["source_url"],
                    source_as_of=india_res["source_as_of"],
                )
            )
            continue

        # 4. Tier 1 Port Cargo Profiles (Port Hedland, Rotterdam)
        prof = match_cargo_profile(port)
        if prof is not None and not is_gem:
            prof_cargoes = [
                c for c in (normalize_commodity_token(x) for x in prof["cargoes"]) if c
            ]
            primary = prof_cargoes[0] if prof_cargoes else "iron_ore"
            cats = ["dry_bulk"]
            if pid == "31140":  # Rotterdam multi-cargo hub
                cats.extend(["container", "tanker", "lng"])
            entries.append(
                _build_entry(
                    port,
                    port_category="dry_bulk",
                    port_categories=cats,
                    primary_commodity=primary,
                    secondary_commodities=prof_cargoes[1:] + pw_sec,
                    evidence_tier="tier_1_port_authority",
                    classification_basis=f"{prof['basis']} (Port cargo profile).",
                    source_url=prof["source_url"],
                    source_as_of="2025",
                )
            )
            continue

        # 5. Tier 3 Curated Bulk Hubs (slag, logs_timber, salt, grain, bauxite_alumina, fertiliser, cement_clinker, steel_scrap, sugar, sulfur, mineral_concentrates, petcoke, gypsum, industrial_minerals)
        if pid in CURATED_BULK_HUBS:
            prim, sec, basis, src_url, as_of, extra_cats = CURATED_BULK_HUBS[pid]
            cats = ["dry_bulk"] + list(extra_cats)
            entries.append(
                _build_entry(
                    port,
                    port_category="dry_bulk",
                    port_categories=cats,
                    primary_commodity=prim,
                    secondary_commodities=list(sec) + pw_sec,
                    evidence_tier="tier_3_curated_benchmark",
                    classification_basis=basis,
                    source_url=src_url,
                    source_as_of=as_of,
                )
            )
            continue

        # 6. Unambiguous NGA WPI LNG / Tanker terminal names (MUST run BEFORE iron-ore/GEM proximity matching!)
        upper_name = port["name"].upper()
        if not is_gem and re.search(r"\b(LNG|NATURAL GAS)\b", upper_name):
            entries.append(
                _build_entry(
                    port,
                    port_category="lng",
                    port_categories=["lng"],
                    primary_commodity=None,
                    secondary_commodities=[],
                    evidence_tier="sector_only",
                    classification_basis=(
                        f"NGA World Port Index official port name '{port['name']}' identifies a dedicated LNG terminal."
                    ),
                    source_url=WPI_SOURCE_URL,
                    source_as_of="2024",
                )
            )
            continue

        if not is_gem and re.search(
            r"\b(OIL TERMINAL|OIL FIELD|OIL PORT|TANKER TERMINAL|MARINE OIL|CRUDE|FPSO|FSO|PETROLEUM|LPG TERMINAL)\b",
            upper_name,
        ):
            entries.append(
                _build_entry(
                    port,
                    port_category="tanker",
                    port_categories=["tanker"],
                    primary_commodity=None,
                    secondary_commodities=[],
                    evidence_tier="sector_only",
                    classification_basis=(
                        f"NGA World Port Index official port name '{port['name']}' identifies a dedicated oil/LPG tanker terminal."
                    ),
                    source_url=WPI_SOURCE_URL,
                    source_as_of="2024",
                )
            )
            continue

        # 7. Tier 2 Specialist Iron Ore Terminals (only when not superseded by Tier 1/3/Oil/LNG above)
        iot_match = match_iron_ore_terminal(port) if not is_gem else None
        if iot_match is not None:
            entries.append(
                _build_entry(
                    port,
                    port_category="dry_bulk",
                    port_categories=["dry_bulk"],
                    primary_commodity="iron_ore",
                    secondary_commodities=pw_sec,
                    evidence_tier="tier_2_specialist_terminal",
                    classification_basis=(
                        f"Matched specialist iron ore terminal {iot_match['name']} "
                        f"({iot_match['asset_id']}): {iot_match['source_text']}"
                    ),
                    source_url=iot_match["source_url"],
                    source_as_of=iot_match["source_date"],
                )
            )
            continue

        # 8. Tier 2 Operating GEM Coal Terminals (standalone GEM records)
        if is_gem:
            ptype = str(port.get("product_type") or "Coal")
            src_url = port.get("wiki_url") or GEM_COAL_TERMINALS_URL
            if ptype in {"All Cargo", "Dry Bulk"}:
                # Never fabricate coal_unsplit for All Cargo / Dry Bulk terminals without coal evidence
                entries.append(
                    _build_entry(
                        port,
                        port_category="dry_bulk",
                        port_categories=["dry_bulk"],
                        primary_commodity="other_dry_bulk",
                        secondary_commodities=[],
                        evidence_tier="unspecified_dry_bulk",
                        classification_basis=(
                            f"GEM Global Coal Terminals Tracker entry is typed as '{ptype}' "
                            "and sub-commodity tonnage split is unavailable."
                        ),
                        source_url=GEM_COAL_TERMINALS_URL,
                        source_as_of="2025",
                    )
                )
            elif port.get("country") == "ID":
                # Indonesian dedicated coal terminals handle steam/thermal coal (export basins + Java/Sumatra power/industrial jetties)
                entries.append(
                    _build_entry(
                        port,
                        port_category="dry_bulk",
                        port_categories=["dry_bulk"],
                        primary_commodity="thermal_coal",
                        secondary_commodities=[],
                        evidence_tier="tier_2_specialist_terminal",
                        classification_basis=_indonesian_coal_basis(port, co_located=False),
                        source_url=src_url,
                        source_as_of="2025",
                    )
                )
            else:
                entries.append(
                    _build_entry(
                        port,
                        port_category="dry_bulk",
                        port_categories=["dry_bulk"],
                        primary_commodity="coal_unsplit",
                        secondary_commodities=[],
                        evidence_tier="tier_2_specialist_terminal",
                        classification_basis=(
                            "GEM Global Coal Terminals Tracker operating coal terminal; "
                            "published source does not separate thermal vs coking coal."
                        ),
                        source_url=src_url,
                        source_as_of="2025",
                    )
                )
            continue

        # 9. WPI Ports matched to Operating GEM Coal Terminals
        gem_matches = gem_by_wpi_id.get(pid) or []
        if gem_matches:
            coal_typed = [g for g in gem_matches if str(g.get("product_type") or "Coal") == "Coal"]
            if coal_typed:
                if port.get("country") == "ID":
                    entries.append(
                        _build_entry(
                            port,
                            port_category="dry_bulk",
                            port_categories=["dry_bulk"],
                            primary_commodity="thermal_coal",
                            secondary_commodities=pw_sec,
                            evidence_tier="tier_2_specialist_terminal",
                            classification_basis=_indonesian_coal_basis(coal_typed[0], co_located=True),
                            source_url=coal_typed[0].get("wiki_url") or GEM_COAL_TERMINALS_URL,
                            source_as_of="2025",
                        )
                    )
                else:
                    entries.append(
                        _build_entry(
                            port,
                            port_category="dry_bulk",
                            port_categories=["dry_bulk"],
                            primary_commodity="coal_unsplit",
                            secondary_commodities=pw_sec,
                            evidence_tier="tier_2_specialist_terminal",
                            classification_basis=(
                                f"Co-located with operating GEM coal terminal {coal_typed[0]['name']}; "
                                "published source does not separate thermal vs coking coal."
                            ),
                            source_url=coal_typed[0].get("wiki_url") or GEM_COAL_TERMINALS_URL,
                            source_as_of="2025",
                        )
                    )
            else:
                entries.append(
                    _build_entry(
                        port,
                        port_category="dry_bulk",
                        port_categories=["dry_bulk"],
                        primary_commodity="other_dry_bulk",
                        secondary_commodities=[],
                        evidence_tier="unspecified_dry_bulk",
                        classification_basis=(
                            f"Co-located with GEM multi-cargo bulk terminal {gem_matches[0]['name']} "
                            "('All Cargo' / 'Dry Bulk'); sub-commodity tonnage split unavailable."
                        ),
                        source_url=GEM_COAL_TERMINALS_URL,
                        source_as_of="2025",
                    )
                )
            continue

        # 10. Optional Cached NGA WPI / IMF PortWatch Snapshot Classification (Tier 4)
        snap = wpi_snapshot.get(str(port.get("index_no") or ""))
        if snap:
            cats = []
            if _flag_true(snap.get("Facilities - Solid Bulk")):
                cats.append("dry_bulk")
            if _flag_true(snap.get("Facilities - Container")):
                cats.append("container")
            if _flag_true(snap.get("Facilities - Oil Terminal")) or _flag_true(snap.get("Facilities - Liquid Bulk")):
                cats.append("tanker")
            if _flag_true(snap.get("Facilities - LNG Terminal")):
                cats.append("lng")
            if _flag_true(snap.get("Facilities - Breakbulk")):
                cats.append("breakbulk")
            if _flag_true(snap.get("Facilities - Ro-Ro")):
                cats.append("roro")
            if cats:
                primary_sec = cats[0]
                if primary_sec == "dry_bulk":
                    entries.append(
                        _build_entry(
                            port,
                            port_category="dry_bulk",
                            port_categories=cats,
                            primary_commodity="other_dry_bulk",
                            secondary_commodities=[],
                            evidence_tier="unspecified_dry_bulk",
                            classification_basis=(
                                "Cached NGA WPI facility flag confirms Solid Bulk capability; "
                                "sub-commodity tonnage split unavailable."
                            ),
                            source_url=WPI_SOURCE_URL,
                            source_as_of="2024",
                        )
                    )
                else:
                    entries.append(
                        _build_entry(
                            port,
                            port_category=primary_sec,
                            port_categories=cats,
                            primary_commodity=None,
                            secondary_commodities=[],
                            evidence_tier="tier_4_portwatch_sector",
                            classification_basis="Classified from cached NGA WPI facility flags.",
                            source_url=WPI_SOURCE_URL,
                            source_as_of="2024",
                        )
                    )
                continue

        # 11. PW_PORTS verified dry-bulk fallback (only when matched <= 25 km & same country)
        if pw_match is not None:
            entries.append(
                _build_entry(
                    port,
                    port_category="dry_bulk",
                    port_categories=["dry_bulk"],
                    primary_commodity="other_dry_bulk",
                    secondary_commodities=[],
                    evidence_tier="unspecified_dry_bulk",
                    classification_basis=(
                        f"Dry-bulk port in repository Port Weather directory ({pw_match['name']}); "
                        "official port-authority sub-commodity tonnage split unavailable offline."
                    ),
                    source_url=WPI_SOURCE_URL,
                    source_as_of="2025",
                )
            )
            continue

        # 12. Remaining WPI ports without cached facility flags -> honest unclassified
        entries.append(
            _build_entry(
                port,
                port_category="unclassified",
                port_categories=[],
                primary_commodity=None,
                secondary_commodities=[],
                evidence_tier="sector_only",
                classification_basis=(
                    "Bundled NGA World Port Index extract lacks facility flags and no cached "
                    "IMF PortWatch or port-authority sector record is available."
                ),
                source_url=WPI_SOURCE_URL,
                source_as_of="2024",
            )
        )

    entries.sort(key=lambda item: item["match_keys"]["id"])

    discovered_commodities = {
        e["primary_commodity"] for e in entries if e["primary_commodity"] is not None
    }
    palette = build_commodity_palette(discovered_commodities)

    sector_counts = Counter(e["port_category"] for e in entries)
    commodity_counts = Counter(
        e["primary_commodity"] for e in entries if e["primary_commodity"] is not None
    )

    generated_at = (
        datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        if fetch
        else DETERMINISTIC_GENERATED_AT
    )

    catalog = {
        "metadata": {
            "generated_at": generated_at,
            "version": "1.0",
            "total_ports": len(entries),
            "sources": [
                {
                    "name": "NGA World Port Index",
                    "url": WPI_SOURCE_URL,
                    "as_of": "2024",
                },
                {
                    "name": "Global Energy Monitor Global Coal Terminals Tracker",
                    "url": GEM_COAL_TERMINALS_URL,
                    "as_of": "2025",
                },
                {
                    "name": "India Basic Port Statistics 2024-25 (MoPSW)",
                    "url": BPS_2024_25_URL,
                    "as_of": "2024-25",
                },
                {
                    "name": "India Ministry of Coal Import Statistics",
                    "url": MINISTRY_OF_COAL_URL,
                    "as_of": "2024-25",
                },
                {
                    "name": "Specialist Iron Ore Terminals Register",
                    "url": "https://www.pilbaraports.com.au/",
                    "as_of": "2025",
                },
                {
                    "name": "IMF PortWatch Ports Database (optional snapshot)",
                    "url": PORTWATCH_SOURCE_URL,
                    "as_of": "2025",
                },
            ],
            "commodity_palette": palette,
            "sector_summary": dict(sorted(sector_counts.items())),
            "commodity_summary": dict(sorted(commodity_counts.items())),
        },
        "ports": entries,
    }
    validate_catalog(catalog)
    return catalog


def validate_catalog(catalog: Dict[str, Any]) -> None:
    meta = catalog["metadata"]
    ports = catalog["ports"]
    palette = meta["commodity_palette"]

    if len(ports) < 3600:
        raise ValueError(f"Expected >= 3600 ports, got {len(ports)}")

    ids = [p["match_keys"]["id"] for p in ports]
    if len(ids) != len(set(ids)):
        raise ValueError("Duplicate match_keys.id detected")
    id_set = set(ids)
    for label, mapping in (
        ("TIER1_COAL_BENCHMARKS", TIER1_COAL_BENCHMARKS),
        ("CURATED_BULK_HUBS", CURATED_BULK_HUBS),
        ("CURATED_SECTOR_HUBS", CURATED_SECTOR_HUBS),
    ):
        dead = sorted(set(mapping) - id_set)
        if dead:
            raise ValueError(f"Dead keys in {label}: {dead}")

    sector_counts = Counter(p["port_category"] for p in ports)
    for sec in CANONICAL_SECTORS:
        if sector_counts.get(sec, 0) < 1:
            raise ValueError(f"Canonical sector {sec!r} has 0 ports")
    if sector_counts.get("dry_bulk", 0) <= 300:
        raise ValueError(f"dry_bulk count {sector_counts.get('dry_bulk', 0)} <= 300")

    discovered = {p["primary_commodity"] for p in ports if p["primary_commodity"] is not None}
    core_7 = {"thermal_coal", "coking_coal", "coal_unsplit", "iron_ore", "slag", "logs_timber", "salt"}
    missing_core = core_7 - discovered
    if missing_core:
        raise ValueError(f"Missing core benchmark commodities: {sorted(missing_core)}")
    extra = discovered - core_7 - {"other_dry_bulk"}
    if len(extra) < 5:
        raise ValueError(f"Expected >= 5 extra discovered commodities, got {sorted(extra)}")
    for slug in discovered:
        if not SNAKE_CASE_RE.match(slug):
            raise ValueError(f"Invalid commodity slug {slug!r}")
        if slug not in palette:
            raise ValueError(f"Commodity {slug!r} missing from palette")

    other_cnt = sum(1 for p in ports if p["primary_commodity"] == "other_dry_bulk")
    if other_cnt >= sector_counts["dry_bulk"] * 0.5:
        raise ValueError(f"other_dry_bulk too large: {other_cnt}/{sector_counts['dry_bulk']}")

    for p in ports:
        cat = p["port_category"]
        if cat not in ALLOWED_PORT_CATEGORIES:
            raise ValueError(f"Invalid port_category {cat!r}")
        if p["evidence_tier"] not in ALLOWED_EVIDENCE_TIERS:
            raise ValueError(f"Invalid evidence_tier {p['evidence_tier']!r}")
        if cat == "unclassified":
            if p["primary_commodity"] is not None or "dry_bulk" in p["port_categories"]:
                raise ValueError(f"Unclassified port leaked dry_bulk/commodity: {p['match_keys']}")
        if cat != "dry_bulk" and p["primary_commodity"] is not None:
            raise ValueError(f"Non-bulk port has non-null primary_commodity: {p['match_keys']}")
        if cat == "dry_bulk":
            if not p["primary_commodity"] or "dry_bulk" not in p["port_categories"]:
                raise ValueError(f"Dry-bulk port missing primary_commodity/tag: {p['match_keys']}")
        if p["primary_commodity"] is not None:
            sec_ids = [s["id"] for s in p["secondary_commodities"]]
            if p["primary_commodity"] in sec_ids:
                raise ValueError(f"Primary duplicated in secondary on {p['match_keys']['id']}")
            if not str(p["source_url"]).startswith(("http://", "https://")):
                raise ValueError(f"Invalid source_url on {p['match_keys']['id']}: {p['source_url']!r}")


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(
        description="Build offline, source-backed port operational category & dry-bulk commodity catalog."
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=DEFAULT_OUTPUT,
        help="Output JSON file path (default: data/port_dry_bulk_commodities.json)",
    )
    parser.add_argument(
        "--fetch",
        action="store_true",
        help="Download and cache NGA WPI UpdatedPub150.csv & IMF PortWatch snapshots before building.",
    )
    args = parser.parse_args(argv)

    catalog = build_catalog(fetch=args.fetch)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    summary = {
        "output": str(args.output),
        "total_ports": catalog["metadata"]["total_ports"],
        "sectors": catalog["metadata"]["sector_summary"],
        "commodities_count": len(catalog["metadata"]["commodity_palette"]),
        "commodities": catalog["metadata"]["commodity_summary"],
    }
    print(json.dumps(summary, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
