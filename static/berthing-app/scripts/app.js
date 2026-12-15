const INITIAL_VESSELS = [
  {
    "record_id": "PAR-001",
    "port_name": "Paradip Port",
    "state": "Odisha",
    "coast": "East Coast",
    "berth_no": "CB-1 (Coal Berth 1)",
    "vessel_name": "MV. GIORGAKIS",
    "vessel_status": "Working at Berth",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Thermal Coal (TH.COAL)",
    "quantity_mt": 78370,
    "day_handled_mt": 41000,
    "balance_mt": 37370,
    "operation": "Loading (Export/Coastal)",
    "draft_m": 14.5,
    "loa_m": 229.0,
    "beam_m": 32.26,
    "shipper_receiver": "SEMBCORP / PPT",
    "agent": "SCC(VSP)",
    "arrival_date": "2026-10-26 07:42",
    "berthing_date": "2026-10-28 08:48",
    "etc_etd": "2026-10-29 21:30",
    "report_date": "2026-10-29",
    "source_name": "Paradip Port Authority DTR (29-10-2026)",
    "source_url": "https://www.paradipport.gov.in/uploads/2026/10/dtr2910.pdf"
  },
  {
    "record_id": "PAR-002",
    "port_name": "Paradip Port",
    "state": "Odisha",
    "coast": "East Coast",
    "berth_no": "EQ-3 (East Quay 3)",
    "vessel_name": "MV. ELATOS",
    "vessel_status": "Working at Berth",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Thermal Coal (TH.COAL)",
    "quantity_mt": 75550,
    "day_handled_mt": 34724,
    "balance_mt": 24226,
    "operation": "Loading (Export/Coastal)",
    "draft_m": 14.5,
    "loa_m": 229.0,
    "beam_m": 32.26,
    "shipper_receiver": "NTPC/KUDGI / PDPEQC",
    "agent": "GAC",
    "arrival_date": "2026-10-27 02:30",
    "berthing_date": "2026-10-27 18:36",
    "etc_etd": "2026-10-29 15:00",
    "report_date": "2026-10-29",
    "source_name": "Paradip Port Authority DTR (29-10-2026)",
    "source_url": "https://www.paradipport.gov.in/uploads/2026/10/dtr2910.pdf"
  },
  {
    "record_id": "PAR-003",
    "port_name": "Paradip Port",
    "state": "Odisha",
    "coast": "East Coast",
    "berth_no": "KICT",
    "vessel_name": "MV. STAR LAPIS",
    "vessel_status": "Working at Berth",
    "cargo_category": "Coking / PCI Coal",
    "cargo_name": "Coking Coal (C.COAL)",
    "quantity_mt": 90661,
    "day_handled_mt": 29369,
    "balance_mt": 25635,
    "operation": "Discharge (Import)",
    "draft_m": 14.95,
    "loa_m": 229.2,
    "beam_m": 38.0,
    "shipper_receiver": "JSOL / KICTPPL",
    "agent": "JMS",
    "arrival_date": "2026-10-21 18:30",
    "berthing_date": "2026-10-27 04:30",
    "etc_etd": "2026-10-29 20:30",
    "report_date": "2026-10-29",
    "source_name": "Paradip Port Authority DTR (29-10-2026)",
    "source_url": "https://www.paradipport.gov.in/uploads/2026/10/dtr2910.pdf"
  },
  {
    "record_id": "PAR-004",
    "port_name": "Paradip Port",
    "state": "Odisha",
    "coast": "East Coast",
    "berth_no": "NIOB (New Iron Ore Berth)",
    "vessel_name": "MV. OCEAN CONQUEROR",
    "vessel_status": "Working at Berth",
    "cargo_category": "Iron Ore & Pellets",
    "cargo_name": "Iron Ore (I.ORE)",
    "quantity_mt": 61600,
    "day_handled_mt": 5700,
    "balance_mt": 0,
    "operation": "Loading (Export/Coastal)",
    "draft_m": 15.0,
    "loa_m": 199.9,
    "beam_m": 32.26,
    "shipper_receiver": "SESAMINING / JSW PTPL",
    "agent": "SPARTA",
    "arrival_date": "2026-10-23 17:06",
    "berthing_date": "2026-10-26 01:18",
    "etc_etd": "2026-10-29 10:30",
    "report_date": "2026-10-29",
    "source_name": "Paradip Port Authority DTR (29-10-2026)",
    "source_url": "https://www.paradipport.gov.in/uploads/2026/10/dtr2910.pdf"
  },
  {
    "record_id": "PAR-005",
    "port_name": "Paradip Port",
    "state": "Odisha",
    "coast": "East Coast",
    "berth_no": "CB-2 (Coal Berth 2)",
    "vessel_name": "MV. JAL KAMAL",
    "vessel_status": "Working at Berth",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Thermal Coal (TH.COAL)",
    "quantity_mt": 64558,
    "day_handled_mt": 21440,
    "balance_mt": 0,
    "operation": "Loading (Export/Coastal)",
    "draft_m": 14.5,
    "loa_m": 245.0,
    "beam_m": 43.0,
    "shipper_receiver": "APG/SC / PPT",
    "agent": "SCC(VSP)",
    "arrival_date": "2026-10-25 13:12",
    "berthing_date": "2026-10-26 16:54",
    "etc_etd": "2026-10-29 04:48",
    "report_date": "2026-10-29",
    "source_name": "Paradip Port Authority DTR (29-10-2026)",
    "source_url": "https://www.paradipport.gov.in/uploads/2026/10/dtr2910.pdf"
  },
  {
    "record_id": "PAR-006",
    "port_name": "Paradip Port",
    "state": "Odisha",
    "coast": "East Coast",
    "berth_no": "EQ-2 (East Quay 2)",
    "vessel_name": "MV. AP ASTAREA",
    "vessel_status": "Working at Berth",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Thermal Coal (TH.COAL)",
    "quantity_mt": 55524,
    "day_handled_mt": 24101,
    "balance_mt": 0,
    "operation": "Loading (Export/Coastal)",
    "draft_m": 14.5,
    "loa_m": 190.0,
    "beam_m": 32.26,
    "shipper_receiver": "SURYADEV & TULSYAN NEC",
    "agent": "MSSL",
    "arrival_date": "2026-10-26 01:18",
    "berthing_date": "2026-10-27 13:18",
    "etc_etd": "2026-10-29 09:06",
    "report_date": "2026-10-29",
    "source_name": "Paradip Port Authority DTR (29-10-2026)",
    "source_url": "https://www.paradipport.gov.in/uploads/2026/10/dtr2910.pdf"
  },
  {
    "record_id": "PAR-007",
    "port_name": "Paradip Port",
    "state": "Odisha",
    "coast": "East Coast",
    "berth_no": "PICT / PICT-2",
    "vessel_name": "MV. OBE ODYSSEY",
    "vessel_status": "Working at Berth",
    "cargo_category": "Fertilizers & Agri Bulk",
    "cargo_name": "Urea",
    "quantity_mt": 50600,
    "day_handled_mt": 0,
    "balance_mt": 29130,
    "operation": "Discharge (Import)",
    "draft_m": 14.5,
    "loa_m": 199.9,
    "beam_m": 32.24,
    "shipper_receiver": "BRAHMAPUTRA / JINDAL STEEL",
    "agent": "AGS",
    "arrival_date": "2026-10-10 17:39",
    "berthing_date": "2026-10-24 02:50",
    "etc_etd": "2026-10-31 06:00",
    "report_date": "2026-10-29",
    "source_name": "Paradip Port Authority DTR (29-10-2026)",
    "source_url": "https://www.paradipport.gov.in/uploads/2026/10/dtr2910.pdf"
  },
  {
    "record_id": "PAR-008",
    "port_name": "Paradip Port",
    "state": "Odisha",
    "coast": "East Coast",
    "berth_no": "EQ-2 (East Quay 2)",
    "vessel_name": "MV. SSI IRRESISTIBLE",
    "vessel_status": "Scheduled Berthing Today",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Thermal Coal (TH.COAL)",
    "quantity_mt": 81000,
    "day_handled_mt": 0,
    "balance_mt": 81000,
    "operation": "Loading (Export/Coastal)",
    "draft_m": 14.5,
    "loa_m": 229.0,
    "beam_m": 32.26,
    "shipper_receiver": "NTECL / SARAT",
    "agent": "BOTHRA",
    "arrival_date": "2026-10-26 00:18",
    "berthing_date": "2026-10-29 09:30",
    "etc_etd": "2026-10-31 18:00",
    "report_date": "2026-10-29",
    "source_name": "Paradip Port Authority DTR (29-10-2026)",
    "source_url": "https://www.paradipport.gov.in/uploads/2026/10/dtr2910.pdf"
  },
  {
    "record_id": "PAR-009",
    "port_name": "Paradip Port",
    "state": "Odisha",
    "coast": "East Coast",
    "berth_no": "CQ-3 (Central Quay 3)",
    "vessel_name": "MV. SKIATHOS",
    "vessel_status": "Scheduled Berthing Today",
    "cargo_category": "Iron Ore & Pellets",
    "cargo_name": "Iron Ore Pellet (I.ORE PELLET)",
    "quantity_mt": 75000,
    "day_handled_mt": 0,
    "balance_mt": 75000,
    "operation": "Loading (Export/Coastal)",
    "draft_m": 14.5,
    "loa_m": 229.0,
    "beam_m": 32.26,
    "shipper_receiver": "AMNSIL",
    "agent": "SAMSARA",
    "arrival_date": "2026-10-28 22:48",
    "berthing_date": "2026-10-29 10:00",
    "etc_etd": "2026-10-31 20:00",
    "report_date": "2026-10-29",
    "source_name": "Paradip Port Authority DTR (29-10-2026)",
    "source_url": "https://www.paradipport.gov.in/uploads/2026/10/dtr2910.pdf"
  },
  {
    "record_id": "PAR-010",
    "port_name": "Paradip Port",
    "state": "Odisha",
    "coast": "East Coast",
    "berth_no": "NIOB (New Iron Ore Berth)",
    "vessel_name": "MV. ST PAUL",
    "vessel_status": "Scheduled Berthing Today",
    "cargo_category": "Iron Ore & Pellets",
    "cargo_name": "Iron Ore (I.ORE)",
    "quantity_mt": 55000,
    "day_handled_mt": 0,
    "balance_mt": 55000,
    "operation": "Loading (Export/Coastal)",
    "draft_m": 14.5,
    "loa_m": 189.99,
    "beam_m": 32.26,
    "shipper_receiver": "D ORDINAIRE",
    "agent": "SPARTANS",
    "arrival_date": "2026-10-24 18:48",
    "berthing_date": "2026-10-29 11:00",
    "etc_etd": "2026-10-31 14:00",
    "report_date": "2026-10-29",
    "source_name": "Paradip Port Authority DTR (29-10-2026)",
    "source_url": "https://www.paradipport.gov.in/uploads/2026/10/dtr2910.pdf"
  },
  {
    "record_id": "PAR-011",
    "port_name": "Paradip Port",
    "state": "Odisha",
    "coast": "East Coast",
    "berth_no": "FB-2 (Fertilizer Berth 2)",
    "vessel_name": "MV. PANAMAX CHRISTINA",
    "vessel_status": "Scheduled Berthing Today",
    "cargo_category": "Fertilizers & Agri Bulk",
    "cargo_name": "Rock Phosphate (ROCK PHOS.)",
    "quantity_mt": 80690,
    "day_handled_mt": 0,
    "balance_mt": 80690,
    "operation": "Discharge (Import)",
    "draft_m": 14.44,
    "loa_m": 228.99,
    "beam_m": 32.26,
    "shipper_receiver": "IFFCO",
    "agent": "JMS / BOTHRA",
    "arrival_date": "2026-10-24 06:40",
    "berthing_date": "2026-10-29 12:00",
    "etc_etd": "2026-11-01 18:00",
    "report_date": "2026-10-29",
    "source_name": "Paradip Port Authority DTR (29-10-2026)",
    "source_url": "https://www.paradipport.gov.in/uploads/2026/10/dtr2910.pdf"
  },
  {
    "record_id": "PAR-012",
    "port_name": "Paradip Port",
    "state": "Odisha",
    "coast": "East Coast",
    "berth_no": "CB-2 (Coal Berth 2)",
    "vessel_name": "MV. CHOLA TREASURE",
    "vessel_status": "Scheduled Berthing Today",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Thermal Coal (TH.COAL)",
    "quantity_mt": 69000,
    "day_handled_mt": 0,
    "balance_mt": 69000,
    "operation": "Loading (Export/Coastal)",
    "draft_m": 14.5,
    "loa_m": 225.0,
    "beam_m": 32.26,
    "shipper_receiver": "TNPGCL",
    "agent": "SEAPORT / MSSL",
    "arrival_date": "2026-10-29 20:00",
    "berthing_date": "2026-10-29 20:00",
    "etc_etd": "2026-10-31 22:00",
    "report_date": "2026-10-29",
    "source_name": "Paradip Port Authority DTR (29-10-2026)",
    "source_url": "https://www.paradipport.gov.in/uploads/2026/10/dtr2910.pdf"
  },
  {
    "record_id": "PAR-013",
    "port_name": "Paradip Port",
    "state": "Odisha",
    "coast": "East Coast",
    "berth_no": "KICT",
    "vessel_name": "MV. ANTIPAXOS",
    "vessel_status": "Scheduled Berthing Today",
    "cargo_category": "Coking / PCI Coal",
    "cargo_name": "Coking Coal (C.COAL)",
    "quantity_mt": 79000,
    "day_handled_mt": 0,
    "balance_mt": 79000,
    "operation": "Discharge (Import)",
    "draft_m": 14.5,
    "loa_m": 229.0,
    "beam_m": 32.26,
    "shipper_receiver": "TATA",
    "agent": "TMILL",
    "arrival_date": "2026-10-24 08:06",
    "berthing_date": "2026-10-29 21:00",
    "etc_etd": "2026-11-01 16:00",
    "report_date": "2026-10-29",
    "source_name": "Paradip Port Authority DTR (29-10-2026)",
    "source_url": "https://www.paradipport.gov.in/uploads/2026/10/dtr2910.pdf"
  },
  {
    "record_id": "PAR-014",
    "port_name": "Paradip Port",
    "state": "Odisha",
    "coast": "East Coast",
    "berth_no": "CB-1 / CB-2 (Anchorage)",
    "vessel_name": "MV. DUKE I",
    "vessel_status": "Waiting at Anchorage",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Thermal Coal (TH.COAL)",
    "quantity_mt": 80000,
    "day_handled_mt": 0,
    "balance_mt": 80000,
    "operation": "Loading (Export/Coastal)",
    "draft_m": 14.5,
    "loa_m": 229.0,
    "beam_m": 32.24,
    "shipper_receiver": "SEMBCORP",
    "agent": "SSS",
    "arrival_date": "2026-10-29 01:13",
    "berthing_date": "2026-10-30 08:00",
    "etc_etd": "2026-11-01 20:00",
    "report_date": "2026-10-29",
    "source_name": "Paradip Port Authority DTR (29-10-2026)",
    "source_url": "https://www.paradipport.gov.in/uploads/2026/10/dtr2910.pdf"
  },
  {
    "record_id": "PAR-015",
    "port_name": "Paradip Port",
    "state": "Odisha",
    "coast": "East Coast",
    "berth_no": "FB-1 (Anchorage)",
    "vessel_name": "MV. LILAS SHINE",
    "vessel_status": "Waiting at Anchorage",
    "cargo_category": "Fertilizers & Agri Bulk",
    "cargo_name": "Rock Phosphate (ROCK PHOS.)",
    "quantity_mt": 60050,
    "day_handled_mt": 0,
    "balance_mt": 60050,
    "operation": "Discharge (Import)",
    "draft_m": 12.84,
    "loa_m": 199.98,
    "beam_m": 32.26,
    "shipper_receiver": "PPL",
    "agent": "GPR MARITIME / OSL",
    "arrival_date": "2026-10-20 19:24",
    "berthing_date": "2026-10-30 14:00",
    "etc_etd": "2026-11-02 12:00",
    "report_date": "2026-10-29",
    "source_name": "Paradip Port Authority DTR (29-10-2026)",
    "source_url": "https://www.paradipport.gov.in/uploads/2026/10/dtr2910.pdf"
  },
  {
    "record_id": "PAR-016",
    "port_name": "Paradip Port",
    "state": "Odisha",
    "coast": "East Coast",
    "berth_no": "GL / General Berth (Anchorage)",
    "vessel_name": "MV. EKATERINI",
    "vessel_status": "Waiting at Anchorage",
    "cargo_category": "Coking / PCI Coal",
    "cargo_name": "Hard Coking Coal (H COAL)",
    "quantity_mt": 46602,
    "day_handled_mt": 0,
    "balance_mt": 46602,
    "operation": "Discharge (Import)",
    "draft_m": 14.5,
    "loa_m": 229.0,
    "beam_m": 32.26,
    "shipper_receiver": "SAIL",
    "agent": "J M BAXI / SSS",
    "arrival_date": "2026-10-28 14:24",
    "berthing_date": "2026-10-30 10:00",
    "etc_etd": "2026-11-01 18:00",
    "report_date": "2026-10-29",
    "source_name": "Paradip Port Authority DTR (29-10-2026)",
    "source_url": "https://www.paradipport.gov.in/uploads/2026/10/dtr2910.pdf"
  },
  {
    "record_id": "MUN-001",
    "port_name": "Mundra Port",
    "state": "Gujarat",
    "coast": "West Coast",
    "berth_no": "WP-1 (West Basin)",
    "vessel_name": "MV LYDIA OLDENDORFF",
    "vessel_status": "Working at Berth",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Steam Coal",
    "quantity_mt": 188620,
    "day_handled_mt": 48000,
    "balance_mt": 44620,
    "operation": "Discharge (Import)",
    "draft_m": 17.5,
    "loa_m": 292.0,
    "beam_m": 45.0,
    "shipper_receiver": "Adani West Basin Bulk Terminal",
    "agent": "APSEZ Agency",
    "arrival_date": "2026-10-25 04:00",
    "berthing_date": "2026-10-25 13:12",
    "etc_etd": "2026-10-28 14:00",
    "report_date": "2026-10-27",
    "source_name": "Mundra Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/mundra-port-india"
  },
  {
    "record_id": "MUN-002",
    "port_name": "Mundra Port",
    "state": "Gujarat",
    "coast": "West Coast",
    "berth_no": "WP-2 (West Basin)",
    "vessel_name": "MV VSG GLOBAL",
    "vessel_status": "Working at Berth",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Steam Coal",
    "quantity_mt": 68945,
    "day_handled_mt": 32000,
    "balance_mt": 18945,
    "operation": "Discharge (Import)",
    "draft_m": 17.5,
    "loa_m": 229.0,
    "beam_m": 32.26,
    "shipper_receiver": "Adani West Basin Bulk Terminal",
    "agent": "APSEZ Agency",
    "arrival_date": "2026-10-25 22:30",
    "berthing_date": "2026-10-26 21:42",
    "etc_etd": "2026-10-28 15:00",
    "report_date": "2026-10-27",
    "source_name": "Mundra Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/mundra-port-india"
  },
  {
    "record_id": "MUN-003",
    "port_name": "Mundra Port",
    "state": "Gujarat",
    "coast": "West Coast",
    "berth_no": "WP-3 (West Basin)",
    "vessel_name": "MV ROSTRUM ZUG",
    "vessel_status": "Working at Berth",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Steam Coal",
    "quantity_mt": 34313,
    "day_handled_mt": 19000,
    "balance_mt": 15313,
    "operation": "Discharge (Import)",
    "draft_m": 17.5,
    "loa_m": 199.9,
    "beam_m": 32.26,
    "shipper_receiver": "Adani West Basin Bulk Terminal",
    "agent": "APSEZ Agency",
    "arrival_date": "2026-10-26 19:00",
    "berthing_date": "2026-10-27 11:00",
    "etc_etd": "2026-10-28 08:00",
    "report_date": "2026-10-27",
    "source_name": "Mundra Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/mundra-port-india"
  },
  {
    "record_id": "MUN-004",
    "port_name": "Mundra Port",
    "state": "Gujarat",
    "coast": "West Coast",
    "berth_no": "Jetty No. 9",
    "vessel_name": "MV DEFENDER",
    "vessel_status": "Working at Berth",
    "cargo_category": "Fertilizers & Agri Bulk",
    "cargo_name": "Yellow Peas (Agri Bulk)",
    "quantity_mt": 73000,
    "day_handled_mt": 9500,
    "balance_mt": 11200,
    "operation": "Discharge (Import)",
    "draft_m": 13.5,
    "loa_m": 225.0,
    "beam_m": 32.26,
    "shipper_receiver": "Mundra Agri Import Terminal",
    "agent": "V-Ocean / Port Agent",
    "arrival_date": "2026-10-14 00:18",
    "berthing_date": "2026-10-21 05:12",
    "etc_etd": "2026-10-29 10:00",
    "report_date": "2026-10-27",
    "source_name": "Mundra Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/mundra-port-india"
  },
  {
    "record_id": "MUN-005",
    "port_name": "Mundra Port",
    "state": "Gujarat",
    "coast": "West Coast",
    "berth_no": "Jetty No. 10",
    "vessel_name": "MV VISHVA BANDHAN",
    "vessel_status": "Working at Berth",
    "cargo_category": "Fertilizers & Agri Bulk",
    "cargo_name": "Urea",
    "quantity_mt": 40000,
    "day_handled_mt": 12000,
    "balance_mt": 14000,
    "operation": "Discharge (Import)",
    "draft_m": 13.0,
    "loa_m": 189.99,
    "beam_m": 32.26,
    "shipper_receiver": "Fertilizer Import Terminal",
    "agent": "SCI / Port Agent",
    "arrival_date": "2026-10-22 06:00",
    "berthing_date": "2026-10-25 12:12",
    "etc_etd": "2026-10-28 16:00",
    "report_date": "2026-10-27",
    "source_name": "Mundra Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/mundra-port-india"
  },
  {
    "record_id": "MUN-006",
    "port_name": "Mundra Port",
    "state": "Gujarat",
    "coast": "West Coast",
    "berth_no": "Jetty No. 11",
    "vessel_name": "MV CAPE GRECO",
    "vessel_status": "Working at Berth",
    "cargo_category": "Fertilizers & Agri Bulk",
    "cargo_name": "Urea",
    "quantity_mt": 57500,
    "day_handled_mt": 11500,
    "balance_mt": 9500,
    "operation": "Discharge (Import)",
    "draft_m": 12.8,
    "loa_m": 199.9,
    "beam_m": 32.26,
    "shipper_receiver": "Fertilizer Import Terminal",
    "agent": "Port Agency",
    "arrival_date": "2026-10-19 20:44",
    "berthing_date": "2026-10-23 14:42",
    "etc_etd": "2026-10-28 11:00",
    "report_date": "2026-10-27",
    "source_name": "Mundra Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/mundra-port-india"
  },
  {
    "record_id": "MUN-007",
    "port_name": "Mundra Port",
    "state": "Gujarat",
    "coast": "West Coast",
    "berth_no": "WP-4 (West Basin)",
    "vessel_name": "MV PACIFIC CONSTANT",
    "vessel_status": "Working at Berth",
    "cargo_category": "Limestone, Petcoke & Minerals",
    "cargo_name": "Copper Concentrates",
    "quantity_mt": 21717,
    "day_handled_mt": 10500,
    "balance_mt": 6217,
    "operation": "Discharge (Import)",
    "draft_m": 15.5,
    "loa_m": 179.9,
    "beam_m": 28.4,
    "shipper_receiver": "Copper Smelter Receiver",
    "agent": "Port Agency",
    "arrival_date": "2026-10-26 05:00",
    "berthing_date": "2026-10-26 08:30",
    "etc_etd": "2026-10-28 10:00",
    "report_date": "2026-10-27",
    "source_name": "Mundra Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/mundra-port-india"
  },
  {
    "record_id": "MUN-008",
    "port_name": "Mundra Port",
    "state": "Gujarat",
    "coast": "West Coast",
    "berth_no": "Jetty 9,10,11,12 (Anchorage)",
    "vessel_name": "MV STAR OSLO",
    "vessel_status": "Waiting at Anchorage",
    "cargo_category": "Fertilizers & Agri Bulk",
    "cargo_name": "ASP / DAP Fertilizer",
    "quantity_mt": 61299,
    "day_handled_mt": 0,
    "balance_mt": 61299,
    "operation": "Discharge (Import)",
    "draft_m": 13.5,
    "loa_m": 199.9,
    "beam_m": 32.26,
    "shipper_receiver": "Fertilizer Import Terminal",
    "agent": "Port Agency",
    "arrival_date": "2026-10-27 01:00",
    "berthing_date": "2026-10-29 14:00",
    "etc_etd": "2026-11-02 18:00",
    "report_date": "2026-10-27",
    "source_name": "Mundra Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/mundra-port-india"
  },
  {
    "record_id": "MUN-009",
    "port_name": "Mundra Port",
    "state": "Gujarat",
    "coast": "West Coast",
    "berth_no": "WP 1,2,3 (Expected)",
    "vessel_name": "MV RICH XIAMEN",
    "vessel_status": "Waiting at Anchorage",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Steam Coal",
    "quantity_mt": 161174,
    "day_handled_mt": 0,
    "balance_mt": 161174,
    "operation": "Discharge (Import)",
    "draft_m": 17.5,
    "loa_m": 292.0,
    "beam_m": 45.0,
    "shipper_receiver": "Adani West Basin Bulk Terminal",
    "agent": "APSEZ Agency",
    "arrival_date": "2026-10-28 00:21",
    "berthing_date": "2026-10-29 16:00",
    "etc_etd": "2026-11-02 12:00",
    "report_date": "2026-10-27",
    "source_name": "Mundra Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/mundra-port-india"
  },
  {
    "record_id": "HAL-001",
    "port_name": "Haldia Port (SMPK)",
    "state": "West Bengal",
    "coast": "East Coast",
    "berth_no": "Berth 4 (Old 4A)",
    "vessel_name": "MV SKIATHOS",
    "vessel_status": "Working at Berth",
    "cargo_category": "Coking / PCI Coal",
    "cargo_name": "Coking Coal",
    "quantity_mt": 33000,
    "day_handled_mt": 11000,
    "balance_mt": 11000,
    "operation": "Discharge (Import)",
    "draft_m": 9.2,
    "loa_m": 229.0,
    "beam_m": 32.26,
    "shipper_receiver": "Steel Authority / Haldia Dock",
    "agent": "HDC Bulk Agent",
    "arrival_date": "2026-10-23 10:00",
    "berthing_date": "2026-10-23 22:42",
    "etc_etd": "2026-10-26 18:00",
    "report_date": "2026-10-24",
    "source_name": "Haldia Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/haldia-port"
  },
  {
    "record_id": "HAL-002",
    "port_name": "Haldia Port (SMPK)",
    "state": "West Bengal",
    "coast": "East Coast",
    "berth_no": "Berth 9 (Old 8)",
    "vessel_name": "MV SIFNOS",
    "vessel_status": "Working at Berth",
    "cargo_category": "Coking / PCI Coal",
    "cargo_name": "Coking Coal",
    "quantity_mt": 26200,
    "day_handled_mt": 13200,
    "balance_mt": 4500,
    "operation": "Discharge (Import)",
    "draft_m": 9.1,
    "loa_m": 199.9,
    "beam_m": 32.26,
    "shipper_receiver": "Haldia Dock Complex",
    "agent": "HDC Bulk Agent",
    "arrival_date": "2026-10-23 01:55",
    "berthing_date": "2026-10-23 11:25",
    "etc_etd": "2026-10-24 22:00",
    "report_date": "2026-10-24",
    "source_name": "Haldia Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/haldia-port"
  },
  {
    "record_id": "HAL-003",
    "port_name": "Haldia Port (SMPK)",
    "state": "West Bengal",
    "coast": "East Coast",
    "berth_no": "Berth 13 (Old 12)",
    "vessel_name": "MV BAI MEI 8",
    "vessel_status": "Working at Berth",
    "cargo_category": "Fertilizers & Agri Bulk",
    "cargo_name": "Rock Phosphate",
    "quantity_mt": 22500,
    "day_handled_mt": 9500,
    "balance_mt": 3000,
    "operation": "Discharge (Import)",
    "draft_m": 8.9,
    "loa_m": 189.9,
    "beam_m": 30.0,
    "shipper_receiver": "Haldia Fertilizer Receiver",
    "agent": "HDC Bulk Agent",
    "arrival_date": "2026-10-18 18:00",
    "berthing_date": "2026-10-22 22:30",
    "etc_etd": "2026-10-24 20:00",
    "report_date": "2026-10-24",
    "source_name": "Haldia Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/haldia-port"
  },
  {
    "record_id": "HAL-004",
    "port_name": "Haldia Port (SMPK)",
    "state": "West Bengal",
    "coast": "East Coast",
    "berth_no": "Berth 14 (Old 13)",
    "vessel_name": "MV YASA MARS",
    "vessel_status": "Working at Berth",
    "cargo_category": "Coking / PCI Coal",
    "cargo_name": "Coking Coal",
    "quantity_mt": 27200,
    "day_handled_mt": 14000,
    "balance_mt": 13200,
    "operation": "Discharge (Import)",
    "draft_m": 9.2,
    "loa_m": 199.9,
    "beam_m": 32.26,
    "shipper_receiver": "Haldia Dock Complex",
    "agent": "HDC Bulk Agent",
    "arrival_date": "2026-10-18 20:35",
    "berthing_date": "2026-10-24 00:50",
    "etc_etd": "2026-10-25 18:00",
    "report_date": "2026-10-24",
    "source_name": "Haldia Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/haldia-port"
  },
  {
    "record_id": "HAL-005",
    "port_name": "Haldia Port (SMPK)",
    "state": "West Bengal",
    "coast": "East Coast",
    "berth_no": "Berth 4",
    "vessel_name": "MV ULUSOY 17",
    "vessel_status": "Scheduled Berthing Today",
    "cargo_category": "Coking / PCI Coal",
    "cargo_name": "PCI Coal",
    "quantity_mt": 33000,
    "day_handled_mt": 0,
    "balance_mt": 33000,
    "operation": "Discharge (Import)",
    "draft_m": 9.2,
    "loa_m": 225.0,
    "beam_m": 32.26,
    "shipper_receiver": "Steel Plant Receiver (Haldia)",
    "agent": "HDC Bulk Agent",
    "arrival_date": "2026-10-28 12:00",
    "berthing_date": "2026-10-29 10:00",
    "etc_etd": "2026-10-31 18:00",
    "report_date": "2026-10-24",
    "source_name": "Haldia Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/haldia-port"
  },
  {
    "record_id": "HAL-006",
    "port_name": "Haldia Port (SMPK)",
    "state": "West Bengal",
    "coast": "East Coast",
    "berth_no": "Berth 1/9/14",
    "vessel_name": "MV TREASURE STAR",
    "vessel_status": "Scheduled Berthing Today",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Steam Coal",
    "quantity_mt": 30000,
    "day_handled_mt": 0,
    "balance_mt": 30000,
    "operation": "Discharge (Import)",
    "draft_m": 9.0,
    "loa_m": 199.9,
    "beam_m": 32.26,
    "shipper_receiver": "Haldia Dock Complex",
    "agent": "HDC Bulk Agent",
    "arrival_date": "2026-10-27 16:00",
    "berthing_date": "2026-10-29 14:00",
    "etc_etd": "2026-10-31 20:00",
    "report_date": "2026-10-24",
    "source_name": "Haldia Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/haldia-port"
  },
  {
    "record_id": "HAL-007",
    "port_name": "Haldia Port (SMPK)",
    "state": "West Bengal",
    "coast": "East Coast",
    "berth_no": "Berth 1/9/14",
    "vessel_name": "MV EASTERN LAELIA",
    "vessel_status": "Scheduled Berthing Today",
    "cargo_category": "Limestone, Petcoke & Minerals",
    "cargo_name": "Manganese Ore",
    "quantity_mt": 27700,
    "day_handled_mt": 0,
    "balance_mt": 27700,
    "operation": "Discharge (Import)",
    "draft_m": 8.8,
    "loa_m": 189.9,
    "beam_m": 32.26,
    "shipper_receiver": "Ferro Alloys Receiver (Haldia)",
    "agent": "HDC Bulk Agent",
    "arrival_date": "2026-10-28 18:00",
    "berthing_date": "2026-10-29 16:00",
    "etc_etd": "2026-10-30 22:00",
    "report_date": "2026-10-24",
    "source_name": "Haldia Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/haldia-port"
  },
  {
    "record_id": "MRM-001",
    "port_name": "Mormugao Port",
    "state": "Goa",
    "coast": "West Coast",
    "berth_no": "Berth No. 6",
    "vessel_name": "MV. GIA GLORY",
    "vessel_status": "Working at Berth",
    "cargo_category": "Coking / PCI Coal",
    "cargo_name": "Coking Coal",
    "quantity_mt": 82037,
    "day_handled_mt": 22000,
    "balance_mt": 14037,
    "operation": "Discharge (Import)",
    "draft_m": 14.0,
    "loa_m": 229.0,
    "beam_m": 32.26,
    "shipper_receiver": "SWPL / JSW Mormugao",
    "agent": "V-Ocean / MPT Agent",
    "arrival_date": "2026-10-02 08:00",
    "berthing_date": "2026-10-20 10:00",
    "etc_etd": "2026-10-24 22:00",
    "report_date": "2026-10-24",
    "source_name": "Mormugao Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/goa-port-mormugao"
  },
  {
    "record_id": "MRM-002",
    "port_name": "Mormugao Port",
    "state": "Goa",
    "coast": "West Coast",
    "berth_no": "Berth No. 7",
    "vessel_name": "MV. BASALT",
    "vessel_status": "Working at Berth",
    "cargo_category": "Coking / PCI Coal",
    "cargo_name": "Coking Coal",
    "quantity_mt": 71200,
    "day_handled_mt": 18500,
    "balance_mt": 21200,
    "operation": "Discharge (Import)",
    "draft_m": 14.0,
    "loa_m": 225.0,
    "beam_m": 32.26,
    "shipper_receiver": "Adani Mormugao Terminal",
    "agent": "MPT Bulk Agent",
    "arrival_date": "2026-10-19 12:00",
    "berthing_date": "2026-10-21 09:00",
    "etc_etd": "2026-10-26 18:00",
    "report_date": "2026-10-24",
    "source_name": "Mormugao Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/goa-port-mormugao"
  },
  {
    "record_id": "MRM-003",
    "port_name": "Mormugao Port",
    "state": "Goa",
    "coast": "West Coast",
    "berth_no": "Mooring Dolphin 1",
    "vessel_name": "MV. QI HONG",
    "vessel_status": "Working at Berth",
    "cargo_category": "Iron Ore & Pellets",
    "cargo_name": "Iron Ore Fines (I/ORE FINES)",
    "quantity_mt": 54420,
    "day_handled_mt": 10500,
    "balance_mt": 43920,
    "operation": "Loading (Export/Coastal)",
    "draft_m": 13.1,
    "loa_m": 189.99,
    "beam_m": 32.26,
    "shipper_receiver": "Goa Iron Ore Exporter",
    "agent": "MPT Bulk Agent",
    "arrival_date": "2026-10-23 14:00",
    "berthing_date": "2026-10-24 06:00",
    "etc_etd": "2026-10-30 18:00",
    "report_date": "2026-10-24",
    "source_name": "Mormugao Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/goa-port-mormugao"
  },
  {
    "record_id": "MRM-004",
    "port_name": "Mormugao Port",
    "state": "Goa",
    "coast": "West Coast",
    "berth_no": "Mooring Dolphin 2",
    "vessel_name": "MV. MERCHIA",
    "vessel_status": "Working at Berth",
    "cargo_category": "Iron Ore & Pellets",
    "cargo_name": "Iron Ore Fines (I/ORE FINES)",
    "quantity_mt": 55000,
    "day_handled_mt": 9000,
    "balance_mt": 8500,
    "operation": "Loading (Export/Coastal)",
    "draft_m": 13.1,
    "loa_m": 189.99,
    "beam_m": 32.26,
    "shipper_receiver": "Goa Iron Ore Exporter",
    "agent": "MPT Bulk Agent",
    "arrival_date": "2026-10-16 10:00",
    "berthing_date": "2026-10-17 08:00",
    "etc_etd": "2026-10-25 16:00",
    "report_date": "2026-10-24",
    "source_name": "Mormugao Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/goa-port-mormugao"
  },
  {
    "record_id": "MRM-005",
    "port_name": "Mormugao Port",
    "state": "Goa",
    "coast": "West Coast",
    "berth_no": "Self Gear / Transshipment",
    "vessel_name": "MV. LIBERTANGO",
    "vessel_status": "Working at Berth",
    "cargo_category": "Iron Ore & Pellets",
    "cargo_name": "Iron Ore Fines (I/ORE FINES)",
    "quantity_mt": 61460,
    "day_handled_mt": 11200,
    "balance_mt": 19460,
    "operation": "Loading (Export/Coastal)",
    "draft_m": 13.1,
    "loa_m": 199.9,
    "beam_m": 32.26,
    "shipper_receiver": "Goa Iron Ore Exporter",
    "agent": "MPT Bulk Agent",
    "arrival_date": "2026-10-20 06:00",
    "berthing_date": "2026-10-20 14:00",
    "etc_etd": "2026-10-27 18:00",
    "report_date": "2026-10-24",
    "source_name": "Mormugao Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/goa-port-mormugao"
  },
  {
    "record_id": "MRM-006",
    "port_name": "Mormugao Port",
    "state": "Goa",
    "coast": "West Coast",
    "berth_no": "Berth No. 6 (Waiting)",
    "vessel_name": "MV. KYNOURIA",
    "vessel_status": "Waiting at Anchorage",
    "cargo_category": "Limestone, Petcoke & Minerals",
    "cargo_name": "Limestone",
    "quantity_mt": 74415,
    "day_handled_mt": 0,
    "balance_mt": 74415,
    "operation": "Discharge (Import)",
    "draft_m": 14.0,
    "loa_m": 225.0,
    "beam_m": 32.26,
    "shipper_receiver": "SWPL / JSW Steel",
    "agent": "MPT Bulk Agent",
    "arrival_date": "2026-10-08 10:00",
    "berthing_date": "2026-10-26 08:00",
    "etc_etd": "2026-10-29 20:00",
    "report_date": "2026-10-24",
    "source_name": "Mormugao Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/goa-port-mormugao"
  },
  {
    "record_id": "MRM-007",
    "port_name": "Mormugao Port",
    "state": "Goa",
    "coast": "West Coast",
    "berth_no": "Berth No. 6 (Waiting)",
    "vessel_name": "MV. BAOSHAN SUCCESS",
    "vessel_status": "Waiting at Anchorage",
    "cargo_category": "Coking / PCI Coal",
    "cargo_name": "Coking Coal",
    "quantity_mt": 76630,
    "day_handled_mt": 0,
    "balance_mt": 76630,
    "operation": "Discharge (Import)",
    "draft_m": 14.0,
    "loa_m": 229.0,
    "beam_m": 32.26,
    "shipper_receiver": "SWPL / JSW Steel",
    "agent": "MPT Bulk Agent",
    "arrival_date": "2026-10-21 12:00",
    "berthing_date": "2026-10-27 10:00",
    "etc_etd": "2026-10-30 18:00",
    "report_date": "2026-10-24",
    "source_name": "Mormugao Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/goa-port-mormugao"
  },
  {
    "record_id": "ENN-001",
    "port_name": "Kamarajar Port (Ennore)",
    "state": "Tamil Nadu",
    "coast": "East Coast",
    "berth_no": "CB1 (Coal Berth 1)",
    "vessel_name": "MV CHOLA LEGACY",
    "vessel_status": "Working at Berth",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Thermal Coal (T COAL)",
    "quantity_mt": 72410,
    "day_handled_mt": 36000,
    "balance_mt": 36410,
    "operation": "Discharge (Import/Coastal)",
    "draft_m": 14.5,
    "loa_m": 225.0,
    "beam_m": 32.26,
    "shipper_receiver": "TANGEDCO / Ennore Coal Terminal",
    "agent": "Seaport Logistics",
    "arrival_date": "2026-10-22 04:00",
    "berthing_date": "2026-10-22 10:00",
    "etc_etd": "2026-10-24 18:00",
    "report_date": "2026-10-22",
    "source_name": "Kamarajar Port (Ennore) Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/ennor-kamrajar-port"
  },
  {
    "record_id": "ENN-002",
    "port_name": "Kamarajar Port (Ennore)",
    "state": "Tamil Nadu",
    "coast": "East Coast",
    "berth_no": "ECTPL (Coal Terminal)",
    "vessel_name": "MV WADI FERAN",
    "vessel_status": "Working at Berth",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Steam Coal (S COAL)",
    "quantity_mt": 55250,
    "day_handled_mt": 28000,
    "balance_mt": 27250,
    "operation": "Discharge (Import)",
    "draft_m": 13.8,
    "loa_m": 199.9,
    "beam_m": 32.26,
    "shipper_receiver": "ECTPL Ennore",
    "agent": "Ennore Bulk Agent",
    "arrival_date": "2026-10-14 08:00",
    "berthing_date": "2026-10-22 06:00",
    "etc_etd": "2026-10-23 22:00",
    "report_date": "2026-10-22",
    "source_name": "Kamarajar Port (Ennore) Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/ennor-kamrajar-port"
  },
  {
    "record_id": "ENN-003",
    "port_name": "Kamarajar Port (Ennore)",
    "state": "Tamil Nadu",
    "coast": "East Coast",
    "berth_no": "ECTPL (Coal Terminal)",
    "vessel_name": "MV RIZOKARPASO",
    "vessel_status": "Waiting at Anchorage",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Steam Coal (S COAL)",
    "quantity_mt": 75175,
    "day_handled_mt": 0,
    "balance_mt": 75175,
    "operation": "Discharge (Import)",
    "draft_m": 14.2,
    "loa_m": 229.0,
    "beam_m": 32.26,
    "shipper_receiver": "ECTPL Ennore",
    "agent": "Ennore Bulk Agent",
    "arrival_date": "2026-10-25 06:00",
    "berthing_date": "2026-10-28 08:00",
    "etc_etd": "2026-10-30 18:00",
    "report_date": "2026-10-22",
    "source_name": "Kamarajar Port (Ennore) Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/ennor-kamrajar-port"
  },
  {
    "record_id": "KAR-001",
    "port_name": "Karaikal Port",
    "state": "Puducherry",
    "coast": "East Coast",
    "berth_no": "Berth IV",
    "vessel_name": "MV. GUO HAI LIAN 802",
    "vessel_status": "Working at Berth",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Coal",
    "quantity_mt": 76852,
    "day_handled_mt": 26500,
    "balance_mt": 23852,
    "operation": "Discharge (Import)",
    "draft_m": 14.2,
    "loa_m": 225.0,
    "beam_m": 32.26,
    "shipper_receiver": "Karaikal Bulk Terminal",
    "agent": "KPPL Agency",
    "arrival_date": "2026-10-20 09:00",
    "berthing_date": "2026-10-22 11:00",
    "etc_etd": "2026-10-25 18:00",
    "report_date": "2026-10-23",
    "source_name": "Karaikal Port Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/karaikal-port"
  },
  {
    "record_id": "KAR-002",
    "port_name": "Karaikal Port",
    "state": "Puducherry",
    "coast": "East Coast",
    "berth_no": "Berth III / IV",
    "vessel_name": "MV. CHIOS SUNRISE",
    "vessel_status": "Working at Berth",
    "cargo_category": "Limestone, Petcoke & Minerals",
    "cargo_name": "Petcoke",
    "quantity_mt": 54795,
    "day_handled_mt": 18000,
    "balance_mt": 36795,
    "operation": "Discharge (Import)",
    "draft_m": 13.5,
    "loa_m": 199.9,
    "beam_m": 32.26,
    "shipper_receiver": "Cement Plant Receiver (TN)",
    "agent": "KPPL Agency",
    "arrival_date": "2026-10-28 06:00",
    "berthing_date": "2026-10-28 14:00",
    "etc_etd": "2026-10-31 18:00",
    "report_date": "2026-10-23",
    "source_name": "Karaikal Port Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/karaikal-port"
  },
  {
    "record_id": "GAN-001",
    "port_name": "Gangavaram Port",
    "state": "Andhra Pradesh",
    "coast": "East Coast",
    "berth_no": "Berth No. 03",
    "vessel_name": "MV ZHONG XIN YUAN YANG",
    "vessel_status": "Working at Berth",
    "cargo_category": "Limestone, Petcoke & Minerals",
    "cargo_name": "Limestone",
    "quantity_mt": 81820,
    "day_handled_mt": 28000,
    "balance_mt": 25820,
    "operation": "Discharge (Import)",
    "draft_m": 15.0,
    "loa_m": 229.0,
    "beam_m": 32.26,
    "shipper_receiver": "RINL / Vizag Steel Receiver",
    "agent": "AGPL Bulk Agent",
    "arrival_date": "2026-10-05 00:00",
    "berthing_date": "2026-10-05 06:00",
    "etc_etd": "2026-10-08 00:00",
    "report_date": "2026-10-06",
    "source_name": "Gangavaram Port Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/gangavaram-port"
  },
  {
    "record_id": "GAN-002",
    "port_name": "Gangavaram Port",
    "state": "Andhra Pradesh",
    "coast": "East Coast",
    "berth_no": "Berth No. 04",
    "vessel_name": "MV MAGIC CELESTE",
    "vessel_status": "Working at Berth",
    "cargo_category": "Iron Ore & Pellets",
    "cargo_name": "Iron Ore Fines",
    "quantity_mt": 55000,
    "day_handled_mt": 27500,
    "balance_mt": 12000,
    "operation": "Loading (Export/Coastal)",
    "draft_m": 17.7,
    "loa_m": 199.9,
    "beam_m": 32.26,
    "shipper_receiver": "AGPL Iron Ore Terminal",
    "agent": "AGPL Bulk Agent",
    "arrival_date": "2026-10-04 00:00",
    "berthing_date": "2026-10-04 04:00",
    "etc_etd": "2026-10-06 20:00",
    "report_date": "2026-10-06",
    "source_name": "Gangavaram Port Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/gangavaram-port"
  },
  {
    "record_id": "GAN-003",
    "port_name": "Gangavaram Port",
    "state": "Andhra Pradesh",
    "coast": "East Coast",
    "berth_no": "Berth No. 07",
    "vessel_name": "MV TBC KAILASH",
    "vessel_status": "Working at Berth",
    "cargo_category": "Limestone, Petcoke & Minerals",
    "cargo_name": "Calcined Petroleum Coke",
    "quantity_mt": 30000,
    "day_handled_mt": 8500,
    "balance_mt": 6500,
    "operation": "Discharge (Import)",
    "draft_m": 14.5,
    "loa_m": 179.9,
    "beam_m": 28.4,
    "shipper_receiver": "Aluminium Smelter Receiver",
    "agent": "AGPL Bulk Agent",
    "arrival_date": "2026-10-01 10:00",
    "berthing_date": "2026-10-01 16:00",
    "etc_etd": "2026-10-08 00:00",
    "report_date": "2026-10-06",
    "source_name": "Gangavaram Port Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/gangavaram-port"
  },
  {
    "record_id": "KRI-001",
    "port_name": "Krishnapatnam Port",
    "state": "Andhra Pradesh",
    "coast": "East Coast",
    "berth_no": "Berth N1",
    "vessel_name": "MV TEN YUAN",
    "vessel_status": "Working at Berth",
    "cargo_category": "Coking / PCI Coal",
    "cargo_name": "PCI Coal (Pulverised Coal)",
    "quantity_mt": 76500,
    "day_handled_mt": 28000,
    "balance_mt": 31500,
    "operation": "Discharge (Import)",
    "draft_m": 15.2,
    "loa_m": 229.0,
    "beam_m": 32.26,
    "shipper_receiver": "Krishnapatnam Bulk Terminal",
    "agent": "AKPPL Agency",
    "arrival_date": "2026-10-27 08:00",
    "berthing_date": "2026-10-28 06:00",
    "etc_etd": "2026-10-30 22:00",
    "report_date": "2026-10-29",
    "source_name": "Krishnapatnam Port Live Schedule",
    "source_url": "https://www.adaniports.com/ports-and-terminals/krishnapatnam-port/vesselschedule"
  },
  {
    "record_id": "KRI-002",
    "port_name": "Krishnapatnam Port",
    "state": "Andhra Pradesh",
    "coast": "East Coast",
    "berth_no": "Berth N2",
    "vessel_name": "MV SERALIA",
    "vessel_status": "Working at Berth",
    "cargo_category": "Fertilizers & Agri Bulk",
    "cargo_name": "Urea",
    "quantity_mt": 55000,
    "day_handled_mt": 16000,
    "balance_mt": 22000,
    "operation": "Discharge (Import)",
    "draft_m": 13.8,
    "loa_m": 199.9,
    "beam_m": 32.26,
    "shipper_receiver": "AP Fertilizer Terminal",
    "agent": "AKPPL Agency",
    "arrival_date": "2026-10-27 12:00",
    "berthing_date": "2026-10-28 09:00",
    "etc_etd": "2026-10-30 22:00",
    "report_date": "2026-10-29",
    "source_name": "Krishnapatnam Port Live Schedule",
    "source_url": "https://www.adaniports.com/ports-and-terminals/krishnapatnam-port/vesselschedule"
  },
  {
    "record_id": "KRI-003",
    "port_name": "Krishnapatnam Port",
    "state": "Andhra Pradesh",
    "coast": "East Coast",
    "berth_no": "Berth N3",
    "vessel_name": "MV MINERAL SLOVENSKO",
    "vessel_status": "Working at Berth",
    "cargo_category": "Iron Ore & Pellets",
    "cargo_name": "Iron Ore Fines",
    "quantity_mt": 165000,
    "day_handled_mt": 45000,
    "balance_mt": 25000,
    "operation": "Discharge (Import)",
    "draft_m": 17.5,
    "loa_m": 292.0,
    "beam_m": 45.0,
    "shipper_receiver": "Coast Steel Plant Receiver",
    "agent": "AKPPL Agency",
    "arrival_date": "2026-10-26 04:00",
    "berthing_date": "2026-10-27 02:00",
    "etc_etd": "2026-10-29 22:00",
    "report_date": "2026-10-29",
    "source_name": "Krishnapatnam Port Live Schedule",
    "source_url": "https://www.adaniports.com/ports-and-terminals/krishnapatnam-port/vesselschedule"
  },
  {
    "record_id": "KRI-004",
    "port_name": "Krishnapatnam Port",
    "state": "Andhra Pradesh",
    "coast": "East Coast",
    "berth_no": "Berth N4",
    "vessel_name": "MV KLARA OLDENDORFF",
    "vessel_status": "Working at Berth",
    "cargo_category": "Fertilizers & Agri Bulk",
    "cargo_name": "DAP Fertilizer",
    "quantity_mt": 62000,
    "day_handled_mt": 18000,
    "balance_mt": 26000,
    "operation": "Discharge (Import)",
    "draft_m": 14.1,
    "loa_m": 225.0,
    "beam_m": 32.26,
    "shipper_receiver": "Coromandel / AP Receiver",
    "agent": "AKPPL Agency",
    "arrival_date": "2026-10-27 14:00",
    "berthing_date": "2026-10-28 11:00",
    "etc_etd": "2026-10-30 23:15",
    "report_date": "2026-10-29",
    "source_name": "Krishnapatnam Port Live Schedule",
    "source_url": "https://www.adaniports.com/ports-and-terminals/krishnapatnam-port/vesselschedule"
  },
  {
    "record_id": "KRI-005",
    "port_name": "Krishnapatnam Port",
    "state": "Andhra Pradesh",
    "coast": "East Coast",
    "berth_no": "Berth N6",
    "vessel_name": "MV LV MANGAS",
    "vessel_status": "Working at Berth",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Steam Coal",
    "quantity_mt": 82000,
    "day_handled_mt": 31000,
    "balance_mt": 29000,
    "operation": "Discharge (Import)",
    "draft_m": 14.8,
    "loa_m": 229.0,
    "beam_m": 32.26,
    "shipper_receiver": "Thermal Power Receiver (AP)",
    "agent": "AKPPL Agency",
    "arrival_date": "2026-10-27 10:00",
    "berthing_date": "2026-10-28 08:00",
    "etc_etd": "2026-10-30 21:30",
    "report_date": "2026-10-29",
    "source_name": "Krishnapatnam Port Live Schedule",
    "source_url": "https://www.adaniports.com/ports-and-terminals/krishnapatnam-port/vesselschedule"
  },
  {
    "record_id": "KRI-006",
    "port_name": "Krishnapatnam Port",
    "state": "Andhra Pradesh",
    "coast": "East Coast",
    "berth_no": "Berth N7",
    "vessel_name": "MV STAR EARENDEL",
    "vessel_status": "Working at Berth",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Steam Coal",
    "quantity_mt": 78000,
    "day_handled_mt": 34000,
    "balance_mt": 8000,
    "operation": "Discharge (Import)",
    "draft_m": 14.6,
    "loa_m": 229.0,
    "beam_m": 32.26,
    "shipper_receiver": "Thermal Power Receiver (AP)",
    "agent": "AKPPL Agency",
    "arrival_date": "2026-10-26 09:00",
    "berthing_date": "2026-10-27 07:00",
    "etc_etd": "2026-10-29 12:00",
    "report_date": "2026-10-29",
    "source_name": "Krishnapatnam Port Live Schedule",
    "source_url": "https://www.adaniports.com/ports-and-terminals/krishnapatnam-port/vesselschedule"
  },
  {
    "record_id": "KRI-007",
    "port_name": "Krishnapatnam Port",
    "state": "Andhra Pradesh",
    "coast": "East Coast",
    "berth_no": "Berth N8",
    "vessel_name": "MV JAG RAJIV",
    "vessel_status": "Working at Berth",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Thermal Coal",
    "quantity_mt": 74500,
    "day_handled_mt": 32000,
    "balance_mt": 6500,
    "operation": "Discharge (Import/Coastal)",
    "draft_m": 14.5,
    "loa_m": 225.0,
    "beam_m": 32.26,
    "shipper_receiver": "APGENCO / Power Utility",
    "agent": "Great Eastern / AKPPL",
    "arrival_date": "2026-10-26 11:00",
    "berthing_date": "2026-10-27 09:00",
    "etc_etd": "2026-10-29 12:00",
    "report_date": "2026-10-29",
    "source_name": "Krishnapatnam Port Live Schedule",
    "source_url": "https://www.adaniports.com/ports-and-terminals/krishnapatnam-port/vesselschedule"
  },
  {
    "record_id": "DHA-001",
    "port_name": "Dhamra Port",
    "state": "Odisha",
    "coast": "East Coast",
    "berth_no": "Berth BB1",
    "vessel_name": "MV LUCKY JASON",
    "vessel_status": "Working at Berth",
    "cargo_category": "Coking / PCI Coal",
    "cargo_name": "PCI Coal (Pulverised Coal)",
    "quantity_mt": 84000,
    "day_handled_mt": 32000,
    "balance_mt": 34000,
    "operation": "Discharge (Import)",
    "draft_m": 16.5,
    "loa_m": 229.0,
    "beam_m": 32.26,
    "shipper_receiver": "Tata Steel / JSW Odisha",
    "agent": "DPCL Agency",
    "arrival_date": "2026-10-27 14:00",
    "berthing_date": "2026-10-28 08:00",
    "etc_etd": "2026-10-30 21:00",
    "report_date": "2026-10-29",
    "source_name": "Dhamra Port Live Vessel Schedule",
    "source_url": "https://www.adaniports.com/ports-and-terminals/dhamra-port/vesselschedule"
  },
  {
    "record_id": "DHA-002",
    "port_name": "Dhamra Port",
    "state": "Odisha",
    "coast": "East Coast",
    "berth_no": "Berth BB2",
    "vessel_name": "MV KIRAN EUROPE",
    "vessel_status": "Working at Berth",
    "cargo_category": "Fertilizers & Agri Bulk",
    "cargo_name": "Urea",
    "quantity_mt": 58000,
    "day_handled_mt": 19000,
    "balance_mt": 24000,
    "operation": "Discharge (Import)",
    "draft_m": 13.9,
    "loa_m": 199.9,
    "beam_m": 32.26,
    "shipper_receiver": "East Coast Fertilizer Terminal",
    "agent": "DPCL Agency",
    "arrival_date": "2026-10-27 18:00",
    "berthing_date": "2026-10-28 12:00",
    "etc_etd": "2026-10-30 22:00",
    "report_date": "2026-10-29",
    "source_name": "Dhamra Port Live Vessel Schedule",
    "source_url": "https://www.adaniports.com/ports-and-terminals/dhamra-port/vesselschedule"
  },
  {
    "record_id": "DHA-003",
    "port_name": "Dhamra Port",
    "state": "Odisha",
    "coast": "East Coast",
    "berth_no": "Berth BB4",
    "vessel_name": "MV SAFESEA VIDYA",
    "vessel_status": "Working at Berth",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Thermal Coal",
    "quantity_mt": 76000,
    "day_handled_mt": 28000,
    "balance_mt": 48000,
    "operation": "Loading (Export/Coastal)",
    "draft_m": 14.5,
    "loa_m": 229.0,
    "beam_m": 32.24,
    "shipper_receiver": "Coastal Thermal Power Utility",
    "agent": "DPCL Agency",
    "arrival_date": "2026-10-28 10:00",
    "berthing_date": "2026-10-29 06:00",
    "etc_etd": "2026-10-31 13:03",
    "report_date": "2026-10-29",
    "source_name": "Dhamra Port Live Vessel Schedule",
    "source_url": "https://www.adaniports.com/ports-and-terminals/dhamra-port/vesselschedule"
  },
  {
    "record_id": "DHA-004",
    "port_name": "Dhamra Port",
    "state": "Odisha",
    "coast": "East Coast",
    "berth_no": "Berth BB3A",
    "vessel_name": "MV SHEN HUI",
    "vessel_status": "Working at Berth",
    "cargo_category": "Limestone, Petcoke & Minerals",
    "cargo_name": "Gypsum in Bulk",
    "quantity_mt": 52000,
    "day_handled_mt": 24000,
    "balance_mt": 9000,
    "operation": "Discharge (Import)",
    "draft_m": 13.2,
    "loa_m": 189.99,
    "beam_m": 32.26,
    "shipper_receiver": "Cement & Mineral Receiver",
    "agent": "DPCL Agency",
    "arrival_date": "2026-10-27 06:00",
    "berthing_date": "2026-10-27 18:00",
    "etc_etd": "2026-10-29 23:00",
    "report_date": "2026-10-29",
    "source_name": "Dhamra Port Live Vessel Schedule",
    "source_url": "https://www.adaniports.com/ports-and-terminals/dhamra-port/vesselschedule"
  },
  {
    "record_id": "DHA-005",
    "port_name": "Dhamra Port",
    "state": "Odisha",
    "coast": "East Coast",
    "berth_no": "Berth B3AS",
    "vessel_name": "MV GRAND ROYAL EXPRESS",
    "vessel_status": "Working at Berth",
    "cargo_category": "Limestone, Petcoke & Minerals",
    "cargo_name": "Granulated Blast Furnace Slag",
    "quantity_mt": 56000,
    "day_handled_mt": 21000,
    "balance_mt": 26000,
    "operation": "Loading (Export/Coastal)",
    "draft_m": 13.5,
    "loa_m": 199.9,
    "beam_m": 32.26,
    "shipper_receiver": "Steel Plant Slag Exporter",
    "agent": "DPCL Agency",
    "arrival_date": "2026-10-27 15:00",
    "berthing_date": "2026-10-28 09:00",
    "etc_etd": "2026-10-30 23:00",
    "report_date": "2026-10-29",
    "source_name": "Dhamra Port Live Vessel Schedule",
    "source_url": "https://www.adaniports.com/ports-and-terminals/dhamra-port/vesselschedule"
  },
  {
    "record_id": "KAN-001",
    "port_name": "Deendayal Port (Kandla / Tuna)",
    "state": "Gujarat",
    "coast": "West Coast",
    "berth_no": "CJ04 (Tuna Dry Bulk Terminal)",
    "vessel_name": "MV VISHVA EKTA",
    "vessel_status": "Working at Berth",
    "cargo_category": "Iron Ore & Pellets",
    "cargo_name": "Iron Ore Lumps",
    "quantity_mt": 56500,
    "day_handled_mt": 22000,
    "balance_mt": 11500,
    "operation": "Discharge (Import)",
    "draft_m": 13.8,
    "loa_m": 189.99,
    "beam_m": 32.26,
    "shipper_receiver": "Kandla / Tuna Bulk Receiver",
    "agent": "SCI / DPA Agent",
    "arrival_date": "2026-10-26 10:00",
    "berthing_date": "2026-10-27 08:00",
    "etc_etd": "2026-10-29 23:00",
    "report_date": "2026-10-29",
    "source_name": "Tuna / Kandla Port Live Schedule",
    "source_url": "https://www.adaniports.com/ports-and-terminals/tuna-terminal/vesselschedule"
  },
  {
    "record_id": "KAN-002",
    "port_name": "Deendayal Port (Kandla / Tuna)",
    "state": "Gujarat",
    "coast": "West Coast",
    "berth_no": "CJ02 (Tuna Dry Bulk Terminal)",
    "vessel_name": "MV RUBY",
    "vessel_status": "Working at Berth",
    "cargo_category": "Fertilizers & Agri Bulk",
    "cargo_name": "Soyabean Meal (Agri Bulk)",
    "quantity_mt": 42000,
    "day_handled_mt": 14000,
    "balance_mt": 6000,
    "operation": "Loading (Export/Coastal)",
    "draft_m": 12.5,
    "loa_m": 185.0,
    "beam_m": 30.0,
    "shipper_receiver": "Gujarat Agri Exporters",
    "agent": "Kandla Bulk Agent",
    "arrival_date": "2026-10-25 06:00",
    "berthing_date": "2026-10-26 04:00",
    "etc_etd": "2026-10-28 06:00",
    "report_date": "2026-10-29",
    "source_name": "Tuna / Kandla Port Live Schedule",
    "source_url": "https://www.adaniports.com/ports-and-terminals/tuna-terminal/vesselschedule"
  },
  {
    "record_id": "KAN-003",
    "port_name": "Deendayal Port (Kandla / Tuna)",
    "state": "Gujarat",
    "coast": "West Coast",
    "berth_no": "CJ03 (Tuna Dry Bulk Terminal)",
    "vessel_name": "MV TAHO ASIA",
    "vessel_status": "Working at Berth",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Steam Coal",
    "quantity_mt": 74000,
    "day_handled_mt": 29000,
    "balance_mt": 0,
    "operation": "Discharge (Import)",
    "draft_m": 14.5,
    "loa_m": 225.0,
    "beam_m": 32.26,
    "shipper_receiver": "Northern Hinterland Coal Receiver",
    "agent": "Kandla Bulk Agent",
    "arrival_date": "2026-10-22 12:00",
    "berthing_date": "2026-10-23 09:00",
    "etc_etd": "2026-10-25 17:30",
    "report_date": "2026-10-29",
    "source_name": "Tuna / Kandla Port Live Schedule",
    "source_url": "https://www.adaniports.com/ports-and-terminals/tuna-terminal/vesselschedule"
  },
  {
    "record_id": "HAZ-001",
    "port_name": "Hazira Port",
    "state": "Gujarat",
    "coast": "West Coast",
    "berth_no": "Berth MP01",
    "vessel_name": "MV AGAMEMNON II",
    "vessel_status": "Working at Berth",
    "cargo_category": "Fertilizers & Agri Bulk",
    "cargo_name": "Urea",
    "quantity_mt": 54500,
    "day_handled_mt": 18500,
    "balance_mt": 21000,
    "operation": "Discharge (Import)",
    "draft_m": 13.8,
    "loa_m": 199.9,
    "beam_m": 32.26,
    "shipper_receiver": "KRIBHCO / Hazira Receiver",
    "agent": "AHPL Agency",
    "arrival_date": "2026-10-27 09:00",
    "berthing_date": "2026-10-28 06:00",
    "etc_etd": "2026-10-30 23:59",
    "report_date": "2026-10-29",
    "source_name": "Hazira Port Live Vessel Schedule",
    "source_url": "https://www.adaniports.com/ports-and-terminals/hazira-port/vesselschedule"
  },
  {
    "record_id": "HAZ-002",
    "port_name": "Hazira Port",
    "state": "Gujarat",
    "coast": "West Coast",
    "berth_no": "Berth MP02",
    "vessel_name": "MV NN TENACITY",
    "vessel_status": "Working at Berth",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Steam Coal",
    "quantity_mt": 68000,
    "day_handled_mt": 27000,
    "balance_mt": 9500,
    "operation": "Discharge (Import)",
    "draft_m": 14.2,
    "loa_m": 225.0,
    "beam_m": 32.26,
    "shipper_receiver": "Surat / Hazira Industrial Cluster",
    "agent": "AHPL Agency",
    "arrival_date": "2026-10-26 15:00",
    "berthing_date": "2026-10-27 11:00",
    "etc_etd": "2026-10-29 12:43",
    "report_date": "2026-10-29",
    "source_name": "Hazira Port Live Vessel Schedule",
    "source_url": "https://www.adaniports.com/ports-and-terminals/hazira-port/vesselschedule"
  },
  {
    "record_id": "HAZ-003",
    "port_name": "Hazira Port",
    "state": "Gujarat",
    "coast": "West Coast",
    "berth_no": "MP Dry Berth (Anchorage)",
    "vessel_name": "MV OBE DINARES",
    "vessel_status": "Waiting at Anchorage",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Steam Coal / Dry Bulk",
    "quantity_mt": 63000,
    "day_handled_mt": 0,
    "balance_mt": 63000,
    "operation": "Discharge (Import)",
    "draft_m": 13.9,
    "loa_m": 199.9,
    "beam_m": 32.26,
    "shipper_receiver": "Hazira Bulk Terminal",
    "agent": "AHPL Agency",
    "arrival_date": "2026-10-27 23:50",
    "berthing_date": "2026-10-30 06:00",
    "etc_etd": "2026-11-01 18:00",
    "report_date": "2026-10-29",
    "source_name": "Hazira Port Live Vessel Schedule",
    "source_url": "https://www.adaniports.com/ports-and-terminals/hazira-port/vesselschedule"
  },
  {
    "record_id": "DAH-001",
    "port_name": "Dahej Port",
    "state": "Gujarat",
    "coast": "West Coast",
    "berth_no": "Berth D01",
    "vessel_name": "MV HECTOR",
    "vessel_status": "Working at Berth",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Steam Coal",
    "quantity_mt": 76500,
    "day_handled_mt": 31000,
    "balance_mt": 14500,
    "operation": "Discharge (Import)",
    "draft_m": 14.5,
    "loa_m": 225.0,
    "beam_m": 32.26,
    "shipper_receiver": "Adani Petronet Dahej Port",
    "agent": "APDPL Agency",
    "arrival_date": "2026-10-26 18:00",
    "berthing_date": "2026-10-27 12:00",
    "etc_etd": "2026-10-29 22:30",
    "report_date": "2026-10-29",
    "source_name": "Dahej Port Live Vessel Schedule",
    "source_url": "https://www.adaniports.com/ports-and-terminals/dahej-port/vesselschedule"
  },
  {
    "record_id": "DAH-002",
    "port_name": "Dahej Port",
    "state": "Gujarat",
    "coast": "West Coast",
    "berth_no": "Berth D02",
    "vessel_name": "MV HAMBURG",
    "vessel_status": "Working at Berth",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Steam Coal",
    "quantity_mt": 82400,
    "day_handled_mt": 28000,
    "balance_mt": 54400,
    "operation": "Discharge (Import)",
    "draft_m": 14.8,
    "loa_m": 229.0,
    "beam_m": 32.26,
    "shipper_receiver": "Adani Petronet Dahej Port",
    "agent": "APDPL Agency",
    "arrival_date": "2026-10-28 08:00",
    "berthing_date": "2026-10-29 04:00",
    "etc_etd": "2026-11-01 23:50",
    "report_date": "2026-10-29",
    "source_name": "Dahej Port Live Vessel Schedule",
    "source_url": "https://www.adaniports.com/ports-and-terminals/dahej-port/vesselschedule"
  },
  {
    "record_id": "CHE-001",
    "port_name": "Chennai Port",
    "state": "Tamil Nadu",
    "coast": "East Coast",
    "berth_no": "SQ1 / JD6C",
    "vessel_name": "MV AEOLOS",
    "vessel_status": "Working at Berth",
    "cargo_category": "Limestone, Petcoke & Minerals",
    "cargo_name": "Crushed Stone (CSTONE)",
    "quantity_mt": 55000,
    "day_handled_mt": 2805,
    "balance_mt": 10088,
    "operation": "Loading (Export/Coastal)",
    "draft_m": 8.5,
    "loa_m": 199.9,
    "beam_m": 32.26,
    "shipper_receiver": "Chennai Aggregate Exporter",
    "agent": "SEAPORT SHIPPING",
    "arrival_date": "2026-10-21 08:00",
    "berthing_date": "2026-10-25 11:00",
    "etc_etd": "2026-10-28 18:00",
    "report_date": "2026-10-27",
    "source_name": "Chennai Port Vessel Position (pos.pdf)",
    "source_url": "https://www.chennaiport.gov.in/api/static/default/vessel_report/pos.pdf"
  },
  {
    "record_id": "CHE-002",
    "port_name": "Chennai Port",
    "state": "Tamil Nadu",
    "coast": "East Coast",
    "berth_no": "JD5C (Jawahar Dock 5)",
    "vessel_name": "MV HOANG ANH 10",
    "vessel_status": "Working at Berth",
    "cargo_category": "Fertilizers & Agri Bulk",
    "cargo_name": "Rice in Bags (Agri Bulk)",
    "quantity_mt": 35299,
    "day_handled_mt": 822,
    "balance_mt": 2900,
    "operation": "Loading (Export/Coastal)",
    "draft_m": 11.9,
    "loa_m": 190.0,
    "beam_m": 30.0,
    "shipper_receiver": "Agri Export Receiver",
    "agent": "SPARTRANS MARINE",
    "arrival_date": "2026-10-08 03:18",
    "berthing_date": "2026-10-08 06:05",
    "etc_etd": "2026-10-28 20:00",
    "report_date": "2026-10-27",
    "source_name": "Chennai Port Vessel Position (pos.pdf)",
    "source_url": "https://www.chennaiport.gov.in/api/static/default/vessel_report/pos.pdf"
  },
  {
    "record_id": "CHE-003",
    "port_name": "Chennai Port",
    "state": "Tamil Nadu",
    "coast": "East Coast",
    "berth_no": "JD2 (Jawahar Dock 2)",
    "vessel_name": "MV WHIPLASH",
    "vessel_status": "Waiting at Anchorage",
    "cargo_category": "Limestone, Petcoke & Minerals",
    "cargo_name": "Barytes (Bulk Minerals)",
    "quantity_mt": 51000,
    "day_handled_mt": 0,
    "balance_mt": 51000,
    "operation": "Loading (Export/Coastal)",
    "draft_m": 12.2,
    "loa_m": 189.99,
    "beam_m": 32.26,
    "shipper_receiver": "Mineral Export Consignee",
    "agent": "Chennai Bulk Agent",
    "arrival_date": "2026-10-22 10:00",
    "berthing_date": "2026-10-24 14:00",
    "etc_etd": "2026-10-26 22:00",
    "report_date": "2026-10-23",
    "source_name": "Chennai Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/chennai-port"
  },
  {
    "record_id": "KAK-001",
    "port_name": "Kakinada Port",
    "state": "Andhra Pradesh",
    "coast": "East Coast",
    "berth_no": "Deep Water Berth 1",
    "vessel_name": "M.V. CRYSTAL ADMIRER",
    "vessel_status": "Working at Berth",
    "cargo_category": "Fertilizers & Agri Bulk",
    "cargo_name": "Urea",
    "quantity_mt": 62000,
    "day_handled_mt": 14500,
    "balance_mt": 18000,
    "operation": "Discharge (Import)",
    "draft_m": 13.5,
    "loa_m": 199.9,
    "beam_m": 32.26,
    "shipper_receiver": "Kakinada Deep Water Terminal",
    "agent": "KDWP Agency",
    "arrival_date": "2026-09-22 10:00",
    "berthing_date": "2026-09-23 08:00",
    "etc_etd": "2026-10-01 18:00",
    "report_date": "2026-09-30",
    "source_name": "Kakinada Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/kakinada-port"
  },
  {
    "record_id": "KAK-002",
    "port_name": "Kakinada Port",
    "state": "Andhra Pradesh",
    "coast": "East Coast",
    "berth_no": "Deep Water Berth 3",
    "vessel_name": "MV. LILA FUJI",
    "vessel_status": "Working at Berth",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Coal",
    "quantity_mt": 75000,
    "day_handled_mt": 24000,
    "balance_mt": 27000,
    "operation": "Discharge (Import)",
    "draft_m": 14.2,
    "loa_m": 225.0,
    "beam_m": 32.26,
    "shipper_receiver": "Kakinada Coal Receiver",
    "agent": "KDWP Agency",
    "arrival_date": "2026-09-27 12:00",
    "berthing_date": "2026-09-28 06:00",
    "etc_etd": "2026-10-01 22:00",
    "report_date": "2026-09-30",
    "source_name": "Kakinada Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/kakinada-port"
  },
  {
    "record_id": "KAK-003",
    "port_name": "Kakinada Port",
    "state": "Andhra Pradesh",
    "coast": "East Coast",
    "berth_no": "Deep Water Berth 4",
    "vessel_name": "MV. HPC GALAXY",
    "vessel_status": "Working at Berth",
    "cargo_category": "Limestone, Petcoke & Minerals",
    "cargo_name": "Alumina",
    "quantity_mt": 28500,
    "day_handled_mt": 9500,
    "balance_mt": 8500,
    "operation": "Discharge (Import)",
    "draft_m": 11.8,
    "loa_m": 179.9,
    "beam_m": 28.4,
    "shipper_receiver": "Aluminium Smelter Receiver",
    "agent": "KDWP Agency",
    "arrival_date": "2026-09-25 14:00",
    "berthing_date": "2026-09-26 09:00",
    "etc_etd": "2026-10-01 16:00",
    "report_date": "2026-09-30",
    "source_name": "Kakinada Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/kakinada-port"
  },
  {
    "record_id": "PIP-001",
    "port_name": "Pipavav Port",
    "state": "Gujarat",
    "coast": "West Coast",
    "berth_no": "Berth GP-1",
    "vessel_name": "MV LEADER",
    "vessel_status": "Working at Berth",
    "cargo_category": "Fertilizers & Agri Bulk",
    "cargo_name": "Urea",
    "quantity_mt": 60000,
    "day_handled_mt": 15000,
    "balance_mt": 25000,
    "operation": "Discharge (Import)",
    "draft_m": 13.5,
    "loa_m": 199.9,
    "beam_m": 32.26,
    "shipper_receiver": "APM Terminals Pipavav",
    "agent": "GPPL Bulk Agent",
    "arrival_date": "2026-09-27 08:00",
    "berthing_date": "2026-09-29 10:00",
    "etc_etd": "2026-10-06 18:00",
    "report_date": "2026-10-02",
    "source_name": "Pipavav Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/pipavav-port"
  },
  {
    "record_id": "PIP-002",
    "port_name": "Pipavav Port",
    "state": "Gujarat",
    "coast": "West Coast",
    "berth_no": "Berth GP-2",
    "vessel_name": "MV NORD NEWPORT",
    "vessel_status": "Working at Berth",
    "cargo_category": "Fertilizers & Agri Bulk",
    "cargo_name": "DAP Fertilizer",
    "quantity_mt": 38702,
    "day_handled_mt": 12000,
    "balance_mt": 14702,
    "operation": "Discharge (Import)",
    "draft_m": 12.8,
    "loa_m": 189.99,
    "beam_m": 32.26,
    "shipper_receiver": "APM Terminals Pipavav",
    "agent": "GPPL Bulk Agent",
    "arrival_date": "2026-09-28 11:00",
    "berthing_date": "2026-09-30 08:00",
    "etc_etd": "2026-10-04 20:00",
    "report_date": "2026-10-02",
    "source_name": "Pipavav Port Vessel Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/pipavav-port"
  },
  {
    "record_id": "DHR-001",
    "port_name": "JSW Dharamtar Port",
    "state": "Maharashtra",
    "coast": "West Coast",
    "berth_no": "Anchor Point D/3",
    "vessel_name": "MV KIRAN ADRIATIC",
    "vessel_status": "Working at Berth",
    "cargo_category": "Thermal / Steam Coal",
    "cargo_name": "Coal",
    "quantity_mt": 61400,
    "day_handled_mt": 18000,
    "balance_mt": 21400,
    "operation": "Discharge (Import)",
    "draft_m": 12.8,
    "loa_m": 199.9,
    "beam_m": 32.26,
    "shipper_receiver": "JSW Steel Dolvi Works",
    "agent": "JSW Dharamtar Agency",
    "arrival_date": "2026-09-26 06:00",
    "berthing_date": "2026-09-26 14:00",
    "etc_etd": "2026-10-03 18:00",
    "report_date": "2026-09-30",
    "source_name": "Dharamtar Port Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/dharamtar-port"
  },
  {
    "record_id": "DHR-002",
    "port_name": "JSW Dharamtar Port",
    "state": "Maharashtra",
    "coast": "West Coast",
    "berth_no": "Anchor Point J/3",
    "vessel_name": "MV PROPEL SUCCESS",
    "vessel_status": "Working at Berth",
    "cargo_category": "Limestone, Petcoke & Minerals",
    "cargo_name": "Limestone",
    "quantity_mt": 57900,
    "day_handled_mt": 19500,
    "balance_mt": 8900,
    "operation": "Discharge (Import)",
    "draft_m": 13.0,
    "loa_m": 189.99,
    "beam_m": 32.26,
    "shipper_receiver": "JSW Steel Dolvi Works",
    "agent": "JSW Dharamtar Agency",
    "arrival_date": "2026-09-25 08:00",
    "berthing_date": "2026-09-25 16:00",
    "etc_etd": "2026-09-30 22:00",
    "report_date": "2026-09-30",
    "source_name": "Dharamtar Port Line-Up (V-Ocean)",
    "source_url": "https://www.voceanship.com/country/india/vessel-schedule-line-up/dharamtar-port"
  },
  {
    "record_id": "NMP-001",
    "port_name": "New Mangalore Port",
    "state": "Karnataka",
    "coast": "West Coast",
    "berth_no": "Berth No. 8",
    "vessel_name": "MV SWORD LION",
    "vessel_status": "Working at Berth",
    "cargo_category": "Fertilizers & Agri Bulk",
    "cargo_name": "Rock Phosphate",
    "quantity_mt": 34500,
    "day_handled_mt": 9500,
    "balance_mt": 0,
    "operation": "Discharge (Import)",
    "draft_m": 9.7,
    "loa_m": 169.03,
    "beam_m": 27.2,
    "shipper_receiver": "MCF / Tradelink Delta",
    "agent": "WALTER CUMINNS",
    "arrival_date": "2026-08-31 10:00",
    "berthing_date": "2026-09-15 08:00",
    "etc_etd": "2026-09-25 18:00",
    "report_date": "2026-09-21",
    "source_name": "New Mangalore Port Authority DVP",
    "source_url": "https://newmangaloreport.gov.in/sites/default/files/dailyvessel/21-09-2026_0.pdf"
  }
];

    // Additional dry-bulk vessels transcribed from the remaining Working,
    // Anchorage and Expected Vessel sections of the same six-page PPA DTR.
    const PARADIP_REPORT_ADDITIONS = [
      ['PAR-017', 'MV. MEGHNA CENTURY', 'Working at Berth', 'Limestone, Petcoke & Minerals', 'Pig Iron', 27500, 'Loading (Export/Coastal)', 12.92, 199.90, 'SHYAM SEL', 'GAC', '2026-10-21 17:00', '2026-10-22 13:00', 'PICT-2'],
      ['PAR-018', 'MV. GRAND BAND', 'Working at Berth', 'Iron Ore & Pellets', 'Hot Rolled Coil', 36216, 'Loading (Export/Coastal)', 13.00, 189.99, 'JSOL', 'GAC', '2026-10-20 12:54', '2026-10-25 07:36', 'WD-4'],
      ['PAR-019', 'MV. AN HAI STAR', 'Waiting at Anchorage', 'Limestone, Petcoke & Minerals', 'Ferronickel', 10000, 'Discharge (Import)', 8.10, 118.00, 'JSL', 'J M BAXI MSPL', '2026-10-27 06:10', '2026-10-29 18:00', 'ICT / Anchorage'],
      ['PAR-020', 'MV. AQUAVITA AIR', 'Waiting at Anchorage', 'Coking / PCI Coal', 'Coking Coal', 47650, 'Discharge (Import)', 14.67, 228.99, 'TATA', 'TMILL', '2026-10-26 07:40', '2026-10-30 12:00', 'ICT / Anchorage'],
      ['PAR-021', 'MV. ROYAL IMAGE', 'Waiting at Anchorage', 'Iron Ore & Pellets', 'Iron Ore', 55000, 'Loading (Export/Coastal)', 12.50, 189.99, 'PRECISE', 'SSS', '2026-10-29 07:54', '2026-10-30 16:00', 'Anchorage'],
      ['PAR-022', 'MV. LILA FUJI', 'Expected Vessel', 'Thermal / Steam Coal', 'Thermal Coal', 77000, 'Loading (Export/Coastal)', 14.50, 229.00, 'MEL', 'GAC', '', '2026-10-29 21:30', 'Preferred berth pending'],
      ['PAR-023', 'MV. AM UMANG', 'Expected Vessel', 'Iron Ore & Pellets', 'Iron Ore Pellet', 75000, 'Loading (Export/Coastal)', 14.00, 228.99, 'AMNSIL', 'SAMSARA', '', '2026-10-30 06:00', 'Preferred berth pending'],
      ['PAR-024', 'MV. DUCHESS LILY', 'Expected Vessel', 'Thermal / Steam Coal', 'Thermal Coal', 75000, 'Loading (Export/Coastal)', 0, 228.99, 'NTPL', 'GAC', '', '2026-10-30 06:00', 'Preferred berth pending'],
      ['PAR-025', 'MV. CHOLA SERENITY', 'Expected Vessel', 'Thermal / Steam Coal', 'Thermal Coal', 77200, 'Loading (Export/Coastal)', 14.50, 224.94, 'TNPGCL', 'MSSL', '', '2026-10-30 08:00', 'Preferred berth pending'],
      ['PAR-026', 'MV. JAHAN MONI', 'Expected Vessel', 'Thermal / Steam Coal', 'Thermal Coal', 55000, 'Loading (Export/Coastal)', 12.50, 189.99, 'MAHAGENCO', 'SSS', '', '2026-10-30 18:00', 'Preferred berth pending'],
      ['PAR-027', 'MV. LYNUX PASSION', 'Expected Vessel', 'Fertilizers & Agri Bulk', 'Rock Phosphate', 61400, 'Discharge (Import)', 0, 199.90, 'IFFCO', 'BOTHRA', '', '2026-10-30 18:00', 'Preferred berth pending'],
      ['PAR-028', 'MV. GCL GANGA', 'Expected Vessel', 'Limestone, Petcoke & Minerals', 'Limestone', 104480, 'Discharge (Import)', 13.86, 253.50, 'TATA', 'SAMSARA', '', '2026-10-30 19:30', 'GL'],
      ['PAR-029', 'MV. BUSAN STAR', 'Expected Vessel', 'Limestone, Petcoke & Minerals', 'Sulphur', 50684, 'Discharge (Import)', 12.90, 190.00, 'IFFCO', 'SSS', '', '2026-10-30 22:00', 'Preferred berth pending'],
      ['PAR-030', 'MV. CAPE FALCON', 'Expected Vessel', 'Coking / PCI Coal', 'Coking Coal', 109300, 'Discharge (Import)', 14.30, 291.96, 'JSW JFE', 'GPR MARITIME', '', '2026-10-31 04:00', 'GL'],
      ['PAR-031', 'MV. SAFESEA VIDYA', 'Expected Vessel', 'Thermal / Steam Coal', 'Thermal Coal', 30000, 'Loading (Export/Coastal)', 9.00, 229.00, 'OASPL', 'AGS', '', '2026-10-31 06:00', 'Preferred berth pending'],
      ['PAR-032', 'MV. CAPE BREEZE', 'Expected Vessel', 'Thermal / Steam Coal', 'Steam Coal', 153636, 'Discharge (Import)', 16.50, 292.00, 'TATA', 'TMILL', '', '2026-11-01 17:30', 'KICT'],
      ['PAR-033', 'MV. STAR ELIZABETH', 'Expected Vessel', 'Coking / PCI Coal', 'Coking / PCI Coal', 40000, 'Discharge (Import)', 14.45, 229.00, 'TATA', 'TMILL', '', '2026-11-02 08:00', 'KICT'],
      ['PAR-034', 'MV. TRANS AUTUMN', 'Expected Vessel', 'Fertilizers & Agri Bulk', 'Rock Phosphate', 54450, 'Discharge (Import)', 12.83, 189.99, 'PPL', 'MSSL', '', '2026-11-02 12:30', 'Preferred berth pending'],
      ['PAR-035', 'MV. GW ALPHA', 'Expected Vessel', 'Fertilizers & Agri Bulk', 'Rock Phosphate', 58680, 'Discharge (Import)', 13.01, 199.98, 'PPL', 'MSSL', '', '2026-11-02 16:00', 'Preferred berth pending'],
      ['PAR-036', 'MV. DECCAN PRIDE', 'Expected Vessel', 'Thermal / Steam Coal', 'Thermal Coal', 73300, 'Loading (Export/Coastal)', 14.50, 225.00, 'SEMBCORP', 'J M BAXI MSPL', '', '2026-11-02 18:00', 'Preferred berth pending'],
      ['PAR-037', 'MV. AMIS VICTORY', 'Expected Vessel', 'Coking / PCI Coal', 'Coking Coal', 30671, 'Discharge (Import)', 13.40, 199.90, 'JCL / VULCAN', 'BENLINE', '', '2026-11-03 08:00', 'Preferred berth pending'],
      ['PAR-038', 'MV. RIPLEY PRIDE', 'Expected Vessel', 'Thermal / Steam Coal', 'Thermal Coal', 75000, 'Loading (Export/Coastal)', 14.50, 225.00, 'APGEN / RIPLEY', 'ACSLPL', '', '2026-11-04 06:00', 'Preferred berth pending'],
      ['PAR-039', 'MT. SANMAR SITAR', 'Working at Berth', 'Other Port Traffic', 'Aviation Turbine Fuel', 24891, 'Discharge (Import)', 9.00, 183.00, 'IOCL', 'AGS', '2026-10-25 10:42', '2026-10-28 06:00', 'Oil Jetty'],
      ['PAR-040', 'MT. ROAMA 8', 'Working at Berth', 'Other Port Traffic', 'Crude Palm Oil', 5165, 'Discharge (Import)', 7.40, 99.93, 'ADANI WILMAR', 'GAC', '2026-10-27 02:45', '2026-10-27 16:00', 'MPB'],
      ['PAR-041', 'MT. RICHMOND PARK', 'Working at Berth', 'Other Port Traffic', 'Phosphoric Acid', 12597, 'Discharge (Import)', 10.40, 149.00, 'PPL', 'AGS', '2026-10-24 21:00', '2026-10-26 12:18', 'FB-1'],
      ['PAR-042', 'MT. GAZ DIAMOND', 'Working at Berth', 'Other Port Traffic', 'Ammonia', 10795, 'Discharge (Import)', 9.00, 153.50, 'IFFCO', 'SSS', '2026-10-25 19:30', '2026-10-27 01:54', 'FB-2'],
      ['PAR-043', 'MT. SEA GULL 9', 'Working at Berth', 'Other Port Traffic', 'Crude Palm Oil', 7599, 'Discharge (Import)', 0, 127.52, 'ADANI WILMAR', 'AGS', '2026-09-28 12:36', '2026-09-28 15:48', 'NQ-2'],
      ['PAR-044', 'MT. CHEMROAD SAKURA', 'Waiting at Anchorage', 'Other Port Traffic', 'Phosphoric Acid', 15750, 'Discharge (Import)', 11.60, 179.53, 'PPL', 'AGS', '2026-10-26 11:36', '2026-10-29 08:00', 'FB-1 / Anchorage'],
      ['PAR-045', 'MT. DAWN MADURAI', 'Waiting at Anchorage', 'Other Port Traffic', 'High Speed Diesel', 40000, 'Loading (Export/Coastal)', 7.20, 183.26, 'IOCL', 'J M BAXI', '2026-10-28 14:00', '2026-10-29 08:18', 'Oil Jetty / Anchorage'],
      ['PAR-046', 'MT. MERMAID', 'Waiting at Anchorage', 'Other Port Traffic', 'Gasoil', 36100, 'Loading (Export/Coastal)', 11.60, 183.00, 'IOCL', 'AGS', '2026-10-27 16:36', '2026-10-30 10:00', 'Oil Jetty / Anchorage'],
      ['PAR-047', 'MV. MAGMA FIDELITY', 'Waiting at Anchorage', 'Other Port Traffic', 'Steel Coil / Steel Plate', 41000, 'Loading (Export/Coastal)', 7.05, 199.90, 'JSOL / JSPL', 'GPR MARITIME', '2026-10-25 00:18', '2026-10-29 19:00', 'PICT / Anchorage'],
      ['PAR-048', 'MV. SSL SABARIMALAI', 'Expected Vessel', 'Other Port Traffic', 'Container', 8403, 'Loading (Export/Coastal)', 6.50, 143.15, 'IOCL / SWS', 'TRANSWORLD', '', '2026-10-29 14:00', 'PICT'],
      ['PAR-049', 'MT. YC PANSY', 'Expected Vessel', 'Other Port Traffic', 'Sulphuric Acid', 19803, 'Discharge (Import)', 10.45, 145.53, 'IFFCO', 'GAC', '', '2026-10-30 02:00', 'Preferred berth pending'],
      ['PAR-050', 'MT. LEGIO X EQUESTRIS', 'Expected Vessel', 'Other Port Traffic', 'Crude Oil', 252215, 'Discharge (Import)', 19.60, 329.99, 'IOCL', 'ISIPL', '', '2026-10-30 09:00', 'Oil Jetty'],
      ['PAR-051', 'MT. ZEVEN', 'Expected Vessel', 'Other Port Traffic', 'Crude Oil', 125130, 'Discharge (Import)', 14.20, 274.20, 'IOCL', 'SHIVAM SHIPPING', '', '2026-10-30 23:00', 'Oil Jetty']
    ].map(row => ({
      record_id: row[0], port_name: 'Paradip Port', state: 'Odisha', coast: 'East Coast',
      vessel_name: row[1], vessel_status: row[2], cargo_category: row[3], cargo_name: row[4],
      quantity_mt: row[5], day_handled_mt: 0, balance_mt: row[5], operation: row[6],
      draft_m: row[7], loa_m: row[8], beam_m: 0, shipper_receiver: row[9], agent: row[10],
      arrival_date: row[11], berthing_date: row[12], berth_no: row[13], etc_etd: 'Pending port schedule',
      report_date: '2026-10-29', source_name: 'Paradip Port Authority DTR (29-10-2026)',
      source_url: 'https://www.paradipport.gov.in/uploads/2026/10/dtr2910.pdf'
    }));

    let vessels = [...INITIAL_VESSELS, ...PARADIP_REPORT_ADDITIONS];
    let generatedFeedMeta = null;
    let supplementalFeedMeta = null;
    let adaniFeedMeta = null;
    const ADANI_PORTS = new Set(['Mundra Port', 'Krishnapatnam Port', 'Dhamra Port',
      'Deendayal Port (Kandla / Tuna)', 'Hazira Port', 'Dahej Port', 'Mormugao Port',
      'Gangavaram Port', 'Karaikal Port', 'Gopalpur Port']);
    let kamarajarFeedMeta = null;
    let deendayalFeedMeta = null;
    let vocFeedMeta = null;
    let mormugaoFeedMeta = null;
    let additionalOfficialFeeds = [];
    let thirdPartyFeedMeta = null;
    let sourceRegistry = { ports: [], stale_after_days: 1 };
    let officialSourceStatus = { ports: [] };
    let metaFeedMeta = { sources: [], vessels: [] };
    let generatedFeedLoadError = '';
    let activeOperationalFilter = 'all';
    let currentTablePage = 1;
    let tablePageSize = 10;
    let scheduledHour = 16;
    let scheduledMinute = 0;
    let autoCsvEnabled = true;
    let commodityChartInstance = null;
    let portChartInstance = null;
    let daEstimates = [];
    let lastDaEstimate = null;
    let vesselParticulars = {};
    let opsEntries = [];
    const calculatedDaCache = new Map();

    const DA_STORAGE_KEY = 'indian_ports_da_estimates_v2';
    const DA_PARTICULARS_STORAGE_KEY = 'indian_ports_vessel_particulars_v1';
    const OPS_STORAGE_KEY = 'nanoberth_ops_v1';
    const DA_SUPPORTED_PORTS = [];
    let daTariffLibrary = { profiles: [], statutory: {} };

    // Load saved custom entries safely
    try {
      const savedTime = localStorage.getItem('indian_ports_sched_time_v1');
      if (savedTime) {
        const parts = savedTime.split(':');
        if (parts.length === 2) {
          scheduledHour = parseInt(parts[0], 10) || 16;
          scheduledMinute = parseInt(parts[1], 10) || 0;
          const inputEl = document.getElementById('schedTimeInput');
          if (inputEl && !inputEl.disabled) inputEl.value = savedTime;
        }
      }
      const savedDa = localStorage.getItem(DA_STORAGE_KEY);
      if (savedDa) {
        const parsedDa = JSON.parse(savedDa);
        if (Array.isArray(parsedDa)) daEstimates = parsedDa;
      }
      const savedParticulars = localStorage.getItem(DA_PARTICULARS_STORAGE_KEY);
      if (savedParticulars) {
        const parsedParticulars = JSON.parse(savedParticulars);
        if (parsedParticulars && typeof parsedParticulars === 'object') vesselParticulars = parsedParticulars;
      }
    } catch (err) {
      // Ignore storage restrictions in sandboxed iframe
    }
    try {
      const savedOps = JSON.parse(localStorage.getItem(OPS_STORAGE_KEY) || '[]');
      if (Array.isArray(savedOps)) opsEntries = savedOps.filter(entry =>
        entry && typeof entry.key === 'string' && entry.snapshot && typeof entry.snapshot.vessel_name === 'string'
      ).slice(0, 500);
    } catch (_) { /* Start with an empty local Ops list. */ }

    async function loadGeneratedData() {
      try {
        const response = await SupabasePortFeeds.get('vessels.json');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = await response.json();
        if (payload.schema_version !== 1 || !Array.isArray(payload.vessels) || !payload.source?.report_date) {
          throw new Error('Unsupported generated feed schema');
        }
        const today = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
        const staleAfterDays = Number(sourceRegistry.stale_after_days ?? 1);
        const normalized = payload.vessels.map(v => {
          const thirdParty = /voceanship\.com/i.test(String(v.source_url || ''));
          const reportDate = datePart(v.report_date);
          const ageDays = reportDate ? Math.floor((today - new Date(`${reportDate}T00:00:00`)) / 86400000) : null;
          return { ...v, source_type: thirdParty ? 'third-party-fallback' : (v.source_type || 'official'),
            source_name: thirdParty && !String(v.source_name || '').startsWith('Third-party fallback') ? `Third-party fallback — ${v.source_name}` : v.source_name,
            freshness_status: ageDays == null ? 'date-unavailable' : ageDays > staleAfterDays ? 'stale' : 'fresh', source_age_days: ageDays,
            fallback_reason: thirdParty ? 'Official source unavailable, incomplete or not yet parsed.' : (v.fallback_reason || '') };
        });
        const activeStatuses = new Set(['Working at Berth', 'Waiting at Anchorage', 'Waiting Anchorage', 'Expected Vessel', 'Expected / Scheduled', 'Scheduled Berthing Today']);
        const currentReport = istCalendarDate();
        const previousReport = addDaysYmd(currentReport, -1);
        const usable = normalized.filter(v => !/voceanship\.com/i.test(String(v.source_url || '')) &&
          !(activeStatuses.has(v.vessel_status) && ![currentReport, previousReport].includes(datePart(v.report_date))))
          .map(v => activeStatuses.has(v.vessel_status) && datePart(v.report_date) === previousReport
            ? { ...v, freshness_status: 'previous-day-report', position_confidence: `Previous-day official report · ${previousReport}` }
            : v);
        vessels = usable;
        generatedFeedMeta = payload;
        generatedFeedLoadError = '';
        return true;
      } catch (error) {
        generatedFeedLoadError = error instanceof Error ? error.message : String(error);
        // Keep only a recent, previously loaded Paradip report. Never resurrect the embedded fixture.
        const today = istCalendarDate();
        const previous = addDaysYmd(today, -1);
        vessels = vessels.filter(v => v.port_name === 'Paradip Port' &&
          [today, previous].includes(datePart(v.report_date))).map(v => ({ ...v,
            freshness_status: 'last-known-official-snapshot',
            position_confidence: `Last successful official report · ${datePart(v.report_date)}` }));
        return false;
      }
    }

    async function loadSupplementalPortData() {
      try {
        const response = await SupabasePortFeeds.get('supplemental-ports.json');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = await response.json();
        if (payload.schema_version !== 1 || !Array.isArray(payload.vessels) || !Array.isArray(payload.sources)) {
          throw new Error('Unsupported supplemental port schema');
        }
        const supplementalPorts = new Set([...(supplementalFeedMeta?.sources || []), ...payload.sources].map(source => source.port_name));
        const today = istCalendarDate();
        const day = value => Date.parse(String(value).slice(0, 10) + 'T00:00:00Z') / 86400000;
        const previous = addDaysYmd(today, -1);
        const usable = new Set(payload.sources.filter(source =>
          ['loaded', 'partial', 'empty'].includes(source.status) &&
          source.report_date && [day(today), day(previous)].includes(day(source.report_date))
        ).map(source => source.port_name));
        vessels = [...vessels.filter(v => !supplementalPorts.has(v.port_name)),
          ...payload.vessels.filter(v => usable.has(v.port_name) &&
            !/voceanship\.com/i.test(String(v.source_url || '')) &&
            (v.port_name !== 'Mumbai Port' || (v.cargo_category !== 'Other Port Traffic' &&
              !/\b(?:base oil|crude oil|fuel oil|diesel|gasoline|naphtha|chemical|liquid)\b/i.test(String(v.cargo_name || '')))))
            .map(v => datePart(v.report_date) === previous ? ({ ...v,
              freshness_status: 'previous-day-report', position_confidence: `Previous-day official report · ${previous}` }) : v)];
        supplementalFeedMeta = payload;
        return true;
      } catch (error) {
        supplementalFeedMeta = { sources: [], load_error: error instanceof Error ? error.message : String(error) };
        return false;
      }
    }

    async function loadAdaniPortData() {
      const removeOldAdaniRows = () => {
        vessels = vessels.filter(v => !ADANI_PORTS.has(v.port_name) ||
          (v.port_name === 'Deendayal Port (Kandla / Tuna)' && v.source_type === 'official-authority') ||
          (v.source_type === 'official-terminal' && v.source_retrieved_at));
      };
      try {
        const response = await SupabasePortFeeds.get('adani-ports.json');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = await response.json();
        if (payload.schema_version !== 1 || !Array.isArray(payload.vessels) || !Array.isArray(payload.sources)) throw new Error('Unsupported Adani feed schema');
        const today = istCalendarDate();
        const previous = addDaysYmd(today, -1);
        const currentPorts = new Set(payload.sources.filter(source => {
          const checkDate = datePart(source.last_successful_check || source.retrieved_at);
          return ['loaded', 'source_unavailable'].includes(source.status)
            && [today, previous].includes(checkDate);
        }).map(source => source.port_name));
        removeOldAdaniRows();
        vessels = [
          ...vessels.filter(v => !ADANI_PORTS.has(v.port_name) ||
            (v.port_name === 'Deendayal Port (Kandla / Tuna)' && v.source_type === 'official-authority')),
          ...payload.vessels.filter(v => currentPorts.has(v.port_name)).map(v => ({
            ...v, freshness_status: datePart(v.source_retrieved_at) === previous ? 'previous-day-report' : v.freshness_status,
            position_confidence: datePart(v.source_retrieved_at) === previous
              ? `Previous-day official check · ${previous}`
              : v.freshness_status === 'unverified' ? 'Official snapshot time unverified' : v.position_confidence
          }))
        ];
        adaniFeedMeta = payload;
        return true;
      } catch (error) {
        removeOldAdaniRows();
        vessels = vessels.filter(v => !ADANI_PORTS.has(v.port_name) ||
          (v.port_name === 'Deendayal Port (Kandla / Tuna)' && v.source_type === 'official-authority'));
        adaniFeedMeta = { sources: [], load_error: error instanceof Error ? error.message : String(error) };
        return false;
      }
    }

    async function loadKamarajarPortData() {
      try {
        const response = await SupabasePortFeeds.get('kamarajar-port.json');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = await response.json();
        if (payload.schema_version !== 1 || !Array.isArray(payload.vessels) || !Array.isArray(payload.sources)) throw new Error('Unsupported Kamarajar feed schema');
        const portName = 'Kamarajar Port (Ennore)';
        const source = payload.sources.find(item => item.port_name === portName);
        vessels = vessels.filter(v => v.port_name !== portName);
        const today = istCalendarDate();
        const previous = addDaysYmd(today, -1);
        const reportDate = datePart(source?.report_date);
        const checkDate = datePart(source?.retrieved_at);
        if (source?.status === 'loaded' &&
            (reportDate ? [today, previous].includes(reportDate) : [today, previous].includes(checkDate))) {
          vessels.push(...payload.vessels.map(v => reportDate === today ? v : ({
            ...v, freshness_status: reportDate === previous ? 'previous-day-report' : 'date-unverified',
            position_confidence: reportDate === previous
              ? `Previous-day official report · ${previous}`
              : `Official page checked ${checkDate} · snapshot date not published`
          })));
        }
        kamarajarFeedMeta = payload;
        return true;
      } catch (error) {
        kamarajarFeedMeta = { sources: [], load_error: error instanceof Error ? error.message : String(error) };
        return false;
      }
    }

    async function loadOfficialPortAdapter(fileName, portName) {
      const response = await SupabasePortFeeds.get(fileName);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      if (payload.schema_version !== 1 || !Array.isArray(payload.vessels) || !Array.isArray(payload.sources)) throw new Error(`Unsupported ${portName} feed schema`);
      const source = payload.sources.find(item => item.port_name === portName);
      const today = istCalendarDate();
      const previous = addDaysYmd(today, -1);
      const reportDate = datePart(source?.report_date);
      if (['loaded', 'source_unavailable'].includes(source?.status) && [today, previous].includes(reportDate)) {
        vessels = vessels.filter(v => v.port_name !== portName
          || (portName === 'Deendayal Port (Kandla / Tuna)' && v.source_type === 'official-terminal'
            && String(v.source_url || '').includes('adaniports.com')));
        vessels.push(...payload.vessels.filter(v => datePart(v.report_date) === reportDate).map(v => reportDate === previous ? ({
          ...v, freshness_status: 'previous-day-report',
          position_confidence: `Previous-day official report · ${previous}`
        }) : v));
      }
      return payload;
    }

    async function loadDeendayalPortData() {
      try {
        deendayalFeedMeta = await loadOfficialPortAdapter('deendayal-port.json', 'Deendayal Port (Kandla / Tuna)');
        return true;
      } catch (error) {
        deendayalFeedMeta = { sources: [], load_error: error instanceof Error ? error.message : String(error) };
        return false;
      }
    }

    async function loadVocPortData() {
      try {
        vocFeedMeta = await loadOfficialPortAdapter('voc-port.json', 'V.O. Chidambaranar Port (Tuticorin)');
        return true;
      } catch (error) {
        vocFeedMeta = { sources: [], load_error: error instanceof Error ? error.message : String(error) };
        return false;
      }
    }

    async function loadMormugaoPortData() {
      try {
        mormugaoFeedMeta = await loadOfficialPortAdapter('mormugao-port.json', 'Mormugao Port');
        const source = mormugaoFeedMeta.sources?.find(item => item.port_name === 'Mormugao Port');
        const working = source?.sections?.find(item => item.section === 'working-waiting');
        const today = istCalendarDate();
        const yesterday = addDaysYmd(today, -1);
        if (source?.status === 'loaded' && working?.listed_date === today &&
            working.report_date >= yesterday && working.report_date <= today) {
          const rows = mormugaoFeedMeta.vessels.filter(v =>
            v.source_name?.includes('working-waiting') && v.report_date === working.report_date);
          const names = new Set(rows.map(v => normalizeVesselName(v.vessel_name)));
          vessels = vessels.filter(v => v.port_name !== 'Mormugao Port' ||
            !names.has(normalizeVesselName(v.vessel_name)));
          vessels.push(...rows.map(v => working.report_date === today ? v : ({
            ...v, freshness_status: 'previous-official-snapshot', source_age_days: 1,
            position_confidence: `Working in latest authority report · as of ${working.report_date}`
          })));
        }
        return true;
      } catch (error) {
        mormugaoFeedMeta = { sources: [], load_error: error instanceof Error ? error.message : String(error) };
        return false;
      }
    }

    async function loadAdditionalOfficialPorts() {
      const feeds = [
        ['kakinada-port.json', 'Kakinada Port'],
        ['visakhapatnam-port.json', 'Visakhapatnam Port'],
        ['new-mangalore-port.json', 'New Mangalore Port']
      ];
      const results = await Promise.all(feeds.map(async ([file, port]) => {
        try {
          return await loadOfficialPortAdapter(file, port);
        } catch (error) {
          return { sources: [], vessels: [], load_error: `${port}: ${error instanceof Error ? error.message : String(error)}` };
        }
      }));
      additionalOfficialFeeds = results;
      return results.every(feed => !feed.load_error);
    }

    async function loadThirdPartyPortData() {
      try {
        const response = await SupabasePortFeeds.get('v-ocean-ports.json');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = await response.json();
        if (payload.schema_version !== 1 || !Array.isArray(payload.sources) || !Array.isArray(payload.vessels)) throw new Error('Unsupported V-Ocean feed schema');
        const officialSources = [
          ...(generatedFeedMeta?.source ? [{ ...generatedFeedMeta.source, port_name: 'Paradip Port', status: 'loaded' }] : []),
          ...(supplementalFeedMeta?.sources || []), ...(adaniFeedMeta?.sources || []).filter(source =>
            !source.last_successful_check || Date.now() - Date.parse(source.last_successful_check) <= 48 * 3600000),
          ...(kamarajarFeedMeta?.sources || []), ...(deendayalFeedMeta?.sources || []), ...(vocFeedMeta?.sources || []),
          ...(mormugaoFeedMeta?.sources || []),
          ...additionalOfficialFeeds.flatMap(feed => feed.sources || []),
          ...(officialSourceStatus.ports || []).filter(source => String(source.source_type || '').startsWith('official') &&
            (!ADANI_PORTS.has(source.port_name) || !source.last_successful_check ||
              Date.now() - Date.parse(source.last_successful_check) <= 48 * 3600000))
        ].filter(source => !/voceanship\.com/i.test(String(source.source_url || source.selected_url || '')));
        const today = istCalendarDate();
        const result = mergeThirdPartyVessels(vessels, officialSources, payload, today, 1);
        vessels = result.vessels;
        thirdPartyFeedMeta = { ...payload, sources: result.sources };
        return true;
      } catch (error) {
        vessels = vessels.filter(v => !String(v.record_id || '').startsWith('VO-'));
        thirdPartyFeedMeta = { sources: [], load_error: error instanceof Error ? error.message : String(error) };
        return false;
      }
    }

    async function loadMetaBerthingCandidates() {
      // These are dated, quote-backed official-page extracts, not confirmed
      // occupancy. Never replace a port-specific official adapter row.
      vessels = vessels.filter(v => !String(v.record_id || '').startsWith('META-'));
      try {
        const response = await SupabasePortFeeds.get('meta-berthing-candidates.json');
        if (!response.ok) return false;
        const payload = await response.json();
        if (payload.schema_version !== 1 || !Array.isArray(payload.vessels)) return false;
        metaFeedMeta = payload;
        const allowedDates = new Set([istCalendarDate(), addDaysYmd(istCalendarDate(), -1)]);
        const key = v => `${String(v.port_name || '').toUpperCase()}|${String(v.vessel_name || '').replace(/[^A-Z0-9]/gi, '').toUpperCase()}`;
        const present = new Set(vessels.map(key));
        const additions = payload.vessels.filter(v =>
          v.source_type === 'ai-assisted-official-candidate' &&
          allowedDates.has(datePart(v.report_date)) &&
          /^https:\/\//.test(String(v.source_url || '')) &&
          String(v.evidence_quote || '').length >= 8 && !present.has(key(v)));
        vessels.push(...additions);
        appendSyncLog(`Meta checked ${(payload.sources || []).length} official-source gaps; ${additions.length} dated dry-bulk candidates loaded. Verify candidates against source documents before operations.`, 'info');
        return true;
      } catch (_) { return false; }
    }

    async function loadSourceRegistry() {
      try {
        const response = await SupabasePortFeeds.get('source-registry.json');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = await response.json();
        if (payload.schema_version !== 1 || !Array.isArray(payload.ports)) throw new Error('Unsupported source registry schema');
        sourceRegistry = payload;
        return true;
      } catch (error) {
        console.error('Source registry unavailable', error);
        return false;
      }
    }

    function istCalendarDate() {
      const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
      }).formatToParts(new Date()).filter(part => part.type !== 'literal').map(part => [part.type, part.value]));
      return `${parts.year}-${parts.month}-${parts.day}`;
    }

    async function loadOfficialSourceStatus() {
      try {
        const response = await SupabasePortFeeds.get('official-source-status.json');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = await response.json();
        if (payload.schema_version !== 1 || !Array.isArray(payload.ports)) throw new Error('Unsupported source status schema');
        officialSourceStatus = payload;
        return true;
      } catch (error) {
        officialSourceStatus = { ports: [], load_error: error instanceof Error ? error.message : String(error) };
        return false;
      }
    }

    function updateFeedStatusBanner() {
      const backend = document.getElementById('feedBackendStatus');
      if (backend) {
        const files = Object.values(SupabasePortFeeds.state.files);
        const remote = files.filter(value => value === 'supabase').length;
        const fallback = files.filter(value => value === 'static-fallback').length;
        backend.textContent = remote
          ? `Data storage: Supabase · ${remote} public documents loaded${fallback ? ` · ${fallback} bundled-file fallbacks` : ''}`
          : `Data storage: bundled files${SupabasePortFeeds.state.error ? ' · Supabase temporarily unavailable' : ''}`;
      }
      const banner = document.getElementById('feedStatusBanner');
      const text = document.getElementById('feedStatusText');
      const link = document.getElementById('feedSourceLink');
      if (!banner || !text || !link) return;
      if (generatedFeedLoadError) {
        banner.className = banner.className.replace(/border-(slate-700|emerald-500\/50)/g, 'border-amber-500/60');
        const retained = vessels.filter(v => v.port_name === 'Paradip Port').length;
        text.textContent = `Paradip refresh failed (${generatedFeedLoadError}). ${retained ? `${retained} positions from the last dated official report remain visible and marked last-known.` : 'No recent Paradip positions are available.'} Other ports show their own source status below.`;
        if (generatedFeedMeta?.source?.report_url) link.href = safeHttpsUrl(generatedFeedMeta.source.report_url);
        return;
      }
      if (!generatedFeedMeta) {
        banner.className = banner.className.replace('border-slate-700', 'border-amber-500/60');
        text.textContent = `Current-day feed unavailable${generatedFeedLoadError ? ` (${generatedFeedLoadError})` : ''}. Historical embedded vessels are hidden; reload the deployed snapshot when available.`;
        return;
      }
      const reportDate = generatedFeedMeta.source.report_date;
      const generatedAt = generatedFeedMeta.generated_at;
      const nowIst = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
      const reportDay = new Date(`${reportDate}T00:00:00`);
      const ageDays = Math.floor((nowIst - reportDay) / 86400000);
      const stale = ageDays > 0;
      const overduePorts = typeof PortRefreshStatus.overdueOfficialPorts === 'function'
        ? PortRefreshStatus.overdueOfficialPorts(officialSourceStatus.ports, Date.now()) : [];
      banner.className = banner.className
        .replace('border-slate-700', stale || overduePorts.length ? 'border-amber-500/60' : 'border-emerald-500/50')
        .replace('border-amber-500/60', stale || overduePorts.length ? 'border-amber-500/60' : 'border-emerald-500/50');
      const supplementalLoaded = supplementalFeedMeta?.sources?.filter(source => source.status === 'loaded').length || 0;
      const supplementalWarnings = supplementalFeedMeta?.sources?.filter(source => source.status !== 'loaded').length || 0;
      const adaniLoaded = adaniFeedMeta?.sources?.filter(source => source.status === 'loaded' &&
        Date.now() - Date.parse(source.last_successful_check || source.retrieved_at || '') <= 36 * 3600000).length || 0;
      const adaniWarnings = adaniFeedMeta?.sources?.filter(source => source.status !== 'loaded' ||
        Date.now() - Date.parse(source.last_successful_check || source.retrieved_at || '') > 36 * 3600000).length || 0;
      const thirdPartyAdded = thirdPartyFeedMeta?.sources?.reduce((sum, source) => sum + (source.accepted_count || 0), 0) || 0;
      const health = officialSourceStatus.summary || {};
      const positionSummary = health.current_positions == null ? '' : `${health.current_positions} ports with a dated current report · ${health.previous_day_positions || 0} previous-day · ${health.date_unverified || 0} date unverified · ${health.last_known_positions || 0} last-known · `;
      text.textContent = `${overduePorts.length ? `Overdue official reports: ${overduePorts.join(', ')} · ` : ''}${positionSummary}${stale ? 'Paradip awaiting today’s report' : 'Paradip feed loaded'} · Paradip report ${formatScheduleDate(reportDate)} · ${adaniLoaded} checked official Adani schedules${adaniFeedMeta?.generated_at ? ` (last checked ${new Date(adaniFeedMeta.generated_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST)` : ''} · ${supplementalLoaded} other supplemental feed · ${thirdPartyAdded} dated third-party additions/fallbacks${supplementalWarnings + adaniWarnings ? ` · ${supplementalWarnings + adaniWarnings} source warnings` : ''} · Meta checked ${(metaFeedMeta.sources || []).length} gaps; ${(metaFeedMeta.vessels || []).length} dated dry-bulk candidates · ingested ${new Date(generatedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST`;
      link.href = safeHttpsUrl(generatedFeedMeta.source.report_url || generatedFeedMeta.source.archive_url);
      const portal = document.getElementById('paradipPortalLink');
      if (portal) portal.href = link.href;
    }

    function escapeHtml(value) {
      return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    function safeHttpsUrl(value) {
      try {
        const url = new URL(String(value || ''));
        return url.protocol === 'https:' ? url.href : '#';
      } catch (_) {
        return '#';
      }
    }

    function moneyInr(value) {
      return '₹' + Math.round(Number(value) || 0).toLocaleString('en-IN');
    }

    function moneyUsd(value) {
      return 'US$' + Math.round(Number(value) || 0).toLocaleString('en-US');
    }

    async function loadDaTariffs() {
      try {
        const response = await SupabasePortFeeds.get('da-tariffs.json');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = await response.json();
        if (payload.schema_version !== 2 || !Array.isArray(payload.profiles) || !Array.isArray(payload.coverage)) throw new Error('Unsupported tariff schema');
        daTariffLibrary = payload;
        DA_SUPPORTED_PORTS.splice(0, DA_SUPPORTED_PORTS.length, ...payload.coverage.map(item => item.port));
        const reviewedPorts = payload.coverage.filter(item => item.status === 'verified').map(item => item.port);
        document.getElementById('daCoverageSummary').textContent = `${reviewedPorts.length} of ${payload.coverage.length} ports have reviewed current tariff profiles: ${reviewedPorts.join(', ') || 'none'}. Other ports require tariff verification; historical invoice comparisons are separate.`;
        const portSelect = document.getElementById('daPort');
        if (portSelect) {
          const current = portSelect.value;
          portSelect.innerHTML = payload.coverage.map(item => `<option value="${escapeHtml(item.port)}">${escapeHtml(item.port)} — ${item.status === 'verified' ? 'Verified' : item.status === 'amendment-review-required' ? 'Review required' : 'Pending'}</option>`).join('');
          if (payload.coverage.some(item => item.port === current)) portSelect.value = current;
          else if (payload.coverage.length) portSelect.value = payload.coverage[0].port;
          updateDaTerminalOptions();
        }
        calculatedDaCache.clear();
      } catch (error) {
        daTariffLibrary = { profiles: [], statutory: {} };
        console.error('DA tariff data unavailable', error);
      }
    }

    function addDaCharge(rows, data) {
      const usdInr = Math.max(1, Number(data.usdInr) || 1);
      const value = Math.max(0, Number(data.amount) || 0);
      rows.push({
        code: data.code,
        label: data.label,
        category: data.category,
        formula: data.formula,
        source: data.source || '',
        sourceReference: data.sourceReference || '',
        taxable: Boolean(data.taxable),
        manual: Boolean(data.manual),
        currency: data.currency,
        usd: data.currency === 'USD' ? value : value / usdInr,
        inr: data.currency === 'INR' ? value : value * usdInr
      });
    }

    function cumulativeTierAmount(gt, tiers) {
      let remaining = Math.max(0, gt);
      let previous = 0;
      let amount = 0;
      for (const [limit, rate] of tiers || []) {
        const ceiling = limit == null ? gt : Math.min(gt, limit);
        const quantity = Math.max(0, ceiling - previous);
        amount += quantity * rate;
        remaining -= quantity;
        previous = limit == null ? gt : limit;
        if (remaining <= 0) break;
      }
      return amount;
    }

    function addDaTaxLines(rows, inputs) {
      for (const row of rows.filter(item => item.inr > 0 && (inputs.taxOverride || item.taxable))) {
        addDaCharge(rows, { code: `GST_${row.code}`, label: `GST — ${row.label}`, category: 'tax',
          formula: `18% × ${moneyInr(row.inr)} (${row.code})`, amount: row.inr * 0.18,
          currency: 'INR', taxable: false, usdInr: inputs.usdInr,
          source: daTariffLibrary.statutory?.gst?.source_url,
          sourceReference: daTariffLibrary.statutory?.gst?.source_reference });
      }
    }

    function bandForGt(gt, bands) {
      return (bands || []).find(band => band.max_gt == null || gt <= band.max_gt) || null;
    }

    function currentDaProfile(port, terminal, estimateDate, reconcileMode = 'off') {
      if (reconcileMode === 'gcb' || reconcileMode === 'kict') {
        if (port !== 'Paradip Port' || terminal !== reconcileMode.toUpperCase()) return null;
        return daTariffLibrary.profiles.find(p => p.id === `paradip-${reconcileMode}-invoice-reference`) || null;
      }
      if (reconcileMode === 'gang') return port === 'Gangavaram Port' && terminal === 'MAIN' ? daTariffLibrary.profiles.find(p => p.id === 'gangavaram-invoice-era-rule-reference') || null : null;
      const candidates = daTariffLibrary.profiles.filter(p => p.port === port && p.terminal === terminal && p.status !== 'historical-reference');
      return candidates.find(p => p.effective_from <= estimateDate && (!p.effective_to || p.effective_to >= estimateDate)) || null;
    }

    function coverageForPort(port) {
      return (daTariffLibrary.coverage || []).find(item => item.port === port) || null;
    }

    function ruleBand(gt, bands) {
      return (bands || []).find(item => item.max == null || gt <= item.max) || null;
    }

    function buildGenericRuleRows(profile, inputs, warnings) {
      if (profile.status !== 'reviewed' && profile.status !== 'historical-reference') {
        warnings.push(`${profile.label}: ${profile.status.replace(/-/g, ' ')}. Calculation is blocked until the official tariff and amendments are reviewed.`);
        return [];
      }
      const rows = [];
      const computed = {};
      const rules = [...(profile.rules || []), ...(inputs.mode === 'cargo' ? (profile.cargo_rules || []) : [])];
      if (inputs.mode === 'cargo' && !(profile.cargo_rules || []).length) warnings.push('Cargo PDA mode selected, but this reviewed profile has no verified public cargo rules. Vessel-call charges only are shown.');
      for (const rule of rules) {
        let amount = 0;
        let formula = '';
        let rate = rule.rate;
        const currency = rule.currencies?.[inputs.callType] || rule.currency;
        if (rule.type === 'per_gt_hour' && rule.rates?.[inputs.callType] != null) rate = rule.rates[inputs.callType];
        const inputValue = Math.max(0, Number(inputs[rule.input]) || 0);
        if (rule.type === 'run_rate_gt') {
          rate = rule.rates?.[inputs.callType]; amount = inputs.gt * rate; formula = `${formatNumber(inputs.gt)} GT × ${currency === 'INR' ? '₹' : 'US$'}${rate}/GT (${inputs.callType})`;
        } else if (rule.type === 'banded_gt') {
          const band = ruleBand(inputs.gt, rule.bands); rate = band?.rate || 0; amount = inputs.gt * rate; formula = `${formatNumber(inputs.gt)} GT × ${currency === 'INR' ? '₹' : 'US$'}${rate}/GT`;
        } else if (rule.type === 'per_gt') {
          amount = inputs.gt * rate; formula = `${formatNumber(inputs.gt)} GT × ${currency === 'INR' ? '₹' : 'US$'}${rate}/GT`;
        } else if (rule.type === 'per_gt_hour') {
          const hours = rule.round_hours_up ? Math.ceil(inputs.berthHours) : inputs.berthHours;
          amount = inputs.gt * rate * hours; formula = `${formatNumber(inputs.gt)} GT × ${currency === 'INR' ? '₹' : 'US$'}${rate}/GT/hr × ${hours} hr${rule.round_hours_up ? ' (hour or part)' : ''}`;
        } else if (rule.type === 'per_gt_hour_input') {
          amount = inputs.gt * rate * inputValue; formula = `${formatNumber(inputs.gt)} GT × ${currency === 'INR' ? '₹' : 'US$'}${rate}/GT/hr × ${inputValue} hr`;
        } else if (rule.type === 'per_mt') {
          amount = inputs.quantity * rate; formula = `${formatNumber(inputs.quantity)} MT × ${currency === 'INR' ? '₹' : 'US$'}${rate}/MT`;
        } else if (rule.type === 'kakinada_berth') {
          const band = ruleBand(inputs.gt, rule.bands); rate = band?.rate || 0; const blocks = Math.max(1, Math.ceil(Math.max(inputs.berthHours, 24) / 8)); const days = blocks / 3; amount = inputs.gt * rate * days; formula = `${formatNumber(inputs.gt)} GT × US$${rate}/GT/day × ${days.toFixed(3)} tariff day(s)`;
        } else if (rule.type === 'banded_fixed_input') {
          const band = ruleBand(inputs.gt, rule.bands); amount = (band?.amount || 0) * inputValue; formula = `${inputValue} service(s) × ${currency === 'INR' ? '₹' : 'US$'}${band?.amount || 0}`;
        } else if (rule.type === 'percentage_of') {
          amount = (computed[rule.base] || 0) * rule.rate * inputValue; formula = `${inputValue} service(s) × ${rule.rate * 100}% of ${rule.base}`;
        } else if (rule.type === 'tiered_gt') {
          const tiers = rule.rates?.[inputs.callType] || [];
          amount = cumulativeTierAmount(inputs.gt, tiers);
          if (rule.minimums?.[inputs.callType]) amount = Math.max(amount, rule.minimums[inputs.callType]);
          formula = `${formatNumber(inputs.gt)} GT, incremental ${inputs.callType} tiers${rule.minimums?.[inputs.callType] ? `; minimum ${rule.minimums[inputs.callType]}` : ''}`;
        } else if (rule.type === 'fixed_gt_band') {
          const band = ruleBand(inputs.gt, rule.bands); amount = band?.amount || 0; formula = `${formatNumber(inputs.gt)} GT band → ${currency === 'INR' ? '₹' : 'US$'}${amount}`;
        } else if (rule.type === 'per_day_input') {
          amount = inputValue * rate; formula = `${inputValue} day(s) × ${currency === 'INR' ? '₹' : 'US$'}${rate}/day`;
        } else if (rule.type === 'commodity_mt') {
          const cargo = String(inputs.cargo || '').toLowerCase(); const match = Object.keys(rule.rates || {}).find(key => key !== 'default' && cargo.includes(key)); rate = rule.rates?.[match || 'default']; amount = inputs.quantity * rate; formula = `${formatNumber(inputs.quantity)} MT × ₹${rate}/MT (${match || 'unenumerated cargo'})`;
          if (!match) warnings.push('Cargo is not explicitly enumerated in the tariff; the published unenumerated-cargo rate is used.');
        }
        if (rule.minimum != null) { amount = Math.max(amount, rule.minimum); formula = `max(${formula}, ${currency === 'INR' ? '₹' : 'US$'}${rule.minimum})`; }
        if (rule.minimum_per_day != null) { const days = Math.max(1, Math.ceil(inputs.berthHours / 24)); amount = Math.max(amount, rule.minimum_per_day * days); formula = `max(${formula}, ${currency === 'INR' ? '₹' : 'US$'}${rule.minimum_per_day} × ${days} day(s))`; }
        computed[rule.code] = amount;
        if (amount > 0) addDaCharge(rows, { code: rule.code, label: rule.label || rule.code.replace(/_/g, ' '), category: rule.category || 'port', formula, amount, currency, taxable: rule.tax_code === 'GST18', usdInr: inputs.usdInr, source: profile.source_url, sourceReference: `${profile.source_reference} · ${rule.page || ''}` });
      }
      return rows;
    }

    function applyDaReconciliationPreset(mode) {
      const presets = {
        gcb: { port: 'Paradip Port', terminal: 'GCB', gt: 44861, nrt: 27954, quantity: 78000, rate: 15000, berth: 120, anchorage: 0, roe: 87.5, agency: 2500, gangway: 0 },
        kict: { port: 'Paradip Port', terminal: 'KICT', gt: 44577, nrt: 27155, quantity: 35000, rate: 30000, berth: 30, anchorage: 0, roe: 84.5, agency: 2500, gangway: 0 },
        gang: { port: 'Gangavaram Port', terminal: 'MAIN', gt: 52989, nrt: 27207, quantity: 88000, rate: 0, berth: 72, anchorage: 24, roe: 84, agency: 2500, gangway: 3 }
      };
      const p = presets[mode];
      if (!p) return;
      document.getElementById('daPort').value = p.port;
      updateDaTerminalOptions();
      document.getElementById('daTerminal').value = p.terminal;
      document.getElementById('daCallType').value = 'foreign';
      document.getElementById('daGt').value = p.gt;
      document.getElementById('daNrt').value = p.nrt;
      document.getElementById('daQuantity').value = p.quantity;
      document.getElementById('daDischargeRate').value = p.rate;
      document.getElementById('daBerthHours').value = p.berth;
      document.getElementById('daAnchorageHours').value = p.anchorage;
      document.getElementById('daUsdInr').value = p.roe;
      document.getElementById('daAgencyFee').value = p.agency;
      document.getElementById('daGangwayDays').value = p.gangway;
      renderDaProfile();
    }

    function buildParadipRows(profile, inputs, warnings) {
      const rows = [];
      const r = profile.rates;
      const coastal = inputs.callType === 'coastal';
      const pilotCurrency = coastal ? 'INR' : 'USD';
      const pilotTiers = coastal ? r.pilotage_coastal_tiers : r.pilotage_foreign_tiers;
      const pilot = cumulativeTierAmount(inputs.gt, pilotTiers);
      const portRate = coastal ? r.port_dues_coastal_inr_gt : r.port_dues_foreign_usd_gt;
      addDaCharge(rows, { code: 'PORT_DUES', label: 'Port dues', category: 'port', formula: `${formatNumber(inputs.gt)} GT × ${coastal ? '₹' : 'US$'}${portRate}/GT`, amount: inputs.gt * portRate, currency: coastal ? 'INR' : 'USD', taxable: true, usdInr: inputs.usdInr, source: profile.source_url, sourceReference: profile.source_reference });
      addDaCharge(rows, { code: 'PILOTAGE', label: 'Pilotage & towage', category: 'port', formula: `Cumulative ${coastal ? 'coastal' : 'foreign'} GT tiers`, amount: pilot, currency: pilotCurrency, taxable: true, usdInr: inputs.usdInr, source: profile.source_url, sourceReference: profile.source_reference });
      if (profile.terminal === 'KICT') {
        const base = r.berth_hire_foreign_inr_gt_hour;
        const rate = coastal ? base * r.berth_hire_coastal_factor : base;
        addDaCharge(rows, { code: 'BERTH_HIRE', label: 'KICT berth hire', category: 'port', formula: `${formatNumber(inputs.gt)} GT × ₹${rate.toFixed(3)}/GT/hr × ${inputs.berthHours} hr`, amount: inputs.gt * rate * inputs.berthHours, currency: 'INR', taxable: true, usdInr: inputs.usdInr, source: profile.source_url, sourceReference: profile.source_reference });
        warnings.push('KICT ₹1.22/GRT/hour is the reviewed working rate from the supplied PDA; confirm the terminal’s latest indexed billing rate before use.');
      } else {
        const rate = coastal ? r.berth_hire_coastal_inr_gt_hour : r.berth_hire_foreign_usd_gt_hour;
        addDaCharge(rows, { code: 'BERTH_HIRE', label: 'GCB berth hire', category: 'port', formula: `${formatNumber(inputs.gt)} GT × ${coastal ? '₹' : 'US$'}${rate}/GT/hr × ${inputs.berthHours} hr`, amount: inputs.gt * rate * inputs.berthHours, currency: coastal ? 'INR' : 'USD', taxable: true, usdInr: inputs.usdInr, source: profile.source_url, sourceReference: profile.source_reference });
      }
      if (inputs.anchorageHours > 0) warnings.push('Paradip anchorage time is recorded as an assumption but no verified anchorage tariff is applied.');
      if (inputs.shifts || inputs.warpings || inputs.extraTugHours) warnings.push('Paradip shifting, warping and extra-tug services require an agent/port quotation and are not auto-priced.');
      return rows;
    }

    function buildGangavaramRows(profile, inputs, warnings) {
      const rows = [];
      const r = profile.rates;
      const portBand = bandForGt(inputs.gt, r.port_dues_bands);
      const pilotBand = bandForGt(inputs.gt, r.pilotage_bands);
      const berthBand = bandForGt(inputs.gt, r.berth_hire_bands);
      const environmentBand = bandForGt(inputs.gt, r.environment_bands);
      addDaCharge(rows, { code: 'PORT_DUES', label: 'Port dues', category: 'port', formula: `max(${formatNumber(inputs.gt)} GT × US$${portBand.rate}, US$${portBand.minimum})`, amount: Math.max(inputs.gt * portBand.rate, portBand.minimum), currency: 'USD', taxable: true, usdInr: inputs.usdInr, source: profile.source_url, sourceReference: profile.source_reference });
      const pilotMinimum = inputs.gt <= 5000 ? 3745 : inputs.gt <= 10000 ? 7788 : inputs.gt <= 15000 ? 14044 : 16853;
      const pilotAmount = Math.max(inputs.gt * pilotBand.rate, pilotMinimum);
      addDaCharge(rows, { code: 'PILOTAGE', label: 'Pilotage', category: 'port', formula: `max(${formatNumber(inputs.gt)} GT × US$${pilotBand.rate}/GT, US$${pilotMinimum}); includes one berthing, one unberthing and tug hire`, amount: pilotAmount, currency: 'USD', taxable: true, usdInr: inputs.usdInr, source: profile.source_url, sourceReference: profile.source_reference });
      const berthMinimum = r.berth_daily_minimum * Math.max(1, Math.ceil(inputs.berthHours / 24));
      const billedBerthHours = Math.ceil(inputs.berthHours);
      addDaCharge(rows, { code: 'BERTH_HIRE', label: 'Berth hire', category: 'port', formula: `max(${formatNumber(inputs.gt)} GT × US$${berthBand.rate}/GT/hr × ${billedBerthHours} hour(s) or part, US$${berthMinimum})`, amount: Math.max(inputs.gt * berthBand.rate * billedBerthHours, berthMinimum), currency: 'USD', taxable: true, usdInr: inputs.usdInr, source: profile.source_url, sourceReference: profile.source_reference });
      addDaCharge(rows, { code: 'MOORING', label: 'Mooring / unmooring', category: 'port', formula: `max(${formatNumber(inputs.gt)} GT × US$${r.mooring_usd_gt}, US$${r.mooring_minimum})`, amount: Math.max(inputs.gt * r.mooring_usd_gt, r.mooring_minimum), currency: 'USD', taxable: true, usdInr: inputs.usdInr, source: profile.source_url, sourceReference: profile.source_reference });
      addDaCharge(rows, { code: 'SUSTAINABILITY', label: 'Sustainability charge', category: 'port', formula: `${formatNumber(inputs.gt)} GT × US$${r.sustainability_usd_gt}`, amount: inputs.gt * r.sustainability_usd_gt, currency: 'USD', taxable: true, usdInr: inputs.usdInr, source: profile.source_url, sourceReference: profile.source_reference });
      addDaCharge(rows, { code: 'ENVIRONMENT', label: 'Environment / safety / dredging', category: 'port', formula: `Fixed GT-band charge`, amount: environmentBand.amount, currency: 'USD', taxable: true, usdInr: inputs.usdInr, source: profile.source_url, sourceReference: profile.source_reference });
      if (inputs.anchorageHours > 0) addDaCharge(rows, { code: 'ANCHORAGE', label: 'Anchorage', category: 'port', formula: `${formatNumber(inputs.gt)} GT × US$${r.anchorage_usd_gt_hour}/GT/hr × ${inputs.anchorageHours} hr`, amount: inputs.gt * r.anchorage_usd_gt_hour * inputs.anchorageHours, currency: 'USD', taxable: true, usdInr: inputs.usdInr, source: profile.source_url, sourceReference: profile.source_reference });
      if (inputs.gangwayDays > 0) addDaCharge(rows, { code: 'GANGWAY', label: 'Gangway extension ladder', category: 'port', formula: `${inputs.gangwayDays} day(s) × US$${r.gangway_usd_day}`, amount: inputs.gangwayDays * r.gangway_usd_day, currency: 'USD', taxable: true, usdInr: inputs.usdInr, source: profile.source_url, sourceReference: profile.source_reference });
      if (inputs.garbageTrips > 0) addDaCharge(rows, { code: 'GARBAGE', label: 'Garbage collection', category: 'port', formula: `${inputs.garbageTrips} trip(s) × US$${r.garbage_usd_trip}`, amount: inputs.garbageTrips * r.garbage_usd_trip, currency: 'USD', taxable: true, usdInr: inputs.usdInr, source: profile.source_url, sourceReference: profile.source_reference });
      if (inputs.fuelRate > 0 && inputs.fuelNoticeDate && inputs.fuelNoticeDate <= inputs.estimateDate && /^https:\/\//i.test(inputs.fuelNoticeUrl)) addDaCharge(rows, { code: 'FUEL', label: 'Pilotage fuel surcharge', category: 'port', formula: `${formatNumber(inputs.gt)} GT × US$${inputs.fuelRate}/GT (manual dated circular)`, amount: inputs.gt * inputs.fuelRate, currency: 'USD', taxable: true, manual: true, usdInr: inputs.usdInr, source: inputs.fuelNoticeUrl, sourceReference: `User-entered fuel notice effective ${inputs.fuelNoticeDate}; verify period` });
      else warnings.push('Gangavaram fuel surcharge is excluded until a USD/GT rate, applicable effective date and official notice URL are entered.');
      if (inputs.shifts > 0) addDaCharge(rows, { code: 'SHIFT', label: 'Shifting', category: 'port', formula: `${inputs.shifts} shift(s) × pilotage`, amount: inputs.shifts * pilotAmount, currency: 'USD', taxable: true, usdInr: inputs.usdInr, source: profile.source_url, sourceReference: profile.source_reference });
      if (inputs.warpings > 0) addDaCharge(rows, { code: 'WARPING', label: 'Warping', category: 'port', formula: `${inputs.warpings} warping(s) × 50% pilotage`, amount: inputs.warpings * pilotAmount * 0.5, currency: 'USD', taxable: true, usdInr: inputs.usdInr, source: profile.source_url, sourceReference: profile.source_reference });
      if (inputs.extraTugHours > 0 && r.extra_tug_usd_hour > 0) addDaCharge(rows, { code: 'EXTRA_TUG', label: 'Extra tug', category: 'port', formula: `${inputs.extraTugHours} hr × US$${r.extra_tug_usd_hour}`, amount: inputs.extraTugHours * r.extra_tug_usd_hour, currency: 'USD', taxable: true, usdInr: inputs.usdInr, source: profile.source_url, sourceReference: profile.source_reference });
      else if (inputs.extraTugHours > 0) warnings.push('Extra tug requested, but no verified hourly rate is included in this historical profile.');
      if (inputs.callType === 'coastal') warnings.push('No Gangavaram coastal concession has been assumed; confirm eligibility and rate with the port.');
      return rows;
    }

    function normalizeVesselName(value) {
      return String(value || '').toUpperCase().replace(/\b(MV|MT|M\.V\.|M\.T\.)\b/g, '').replace(/[^A-Z0-9]/g, '');
    }

    function saveOpsEntries(nextEntries = opsEntries) {
      try {
        localStorage.setItem(OPS_STORAGE_KEY, JSON.stringify(nextEntries));
        return true;
      } catch (_) {
        showToast('Ops list could not be saved in this browser');
        return false;
      }
    }

    function isOpsSelected(vessel) {
      return opsEntries.some(entry => entry.key === OpsList.identity(vessel) ||
        OpsList.findCurrent(entry, [vessel]) !== null);
    }

    function opsRows() {
      const updated = OpsList.reconcile(opsEntries, vessels);
      if (updated.some((entry, index) => entry.current &&
          (entry.snapshot.record_id !== opsEntries[index].snapshot.record_id ||
           entry.snapshot.source_retrieved_at !== opsEntries[index].snapshot.source_retrieved_at))) {
        const nextEntries = updated.map(({ current, ...entry }) => entry);
        if (saveOpsEntries(nextEntries)) opsEntries = nextEntries;
      }
      return updated;
    }

    function renderOps() {
      const rows = opsRows();
      const query = document.getElementById('opsSearch').value.trim().toLowerCase();
      const visible = rows.filter(({ snapshot: v }) => !query || [v.vessel_name, v.port_name,
        v.berth_no, v.cargo_name, v.shipper_receiver, v.agent].join(' ').toLowerCase().includes(query));
      document.getElementById('opsNavCount').textContent = rows.length;
      document.getElementById('opsCount').textContent = `${visible.length} of ${rows.length} vessel${rows.length === 1 ? '' : 's'} · ${rows.filter(row => row.current).length} in current feed`;
      document.getElementById('opsExport').disabled = rows.length === 0;
      document.getElementById('opsTableBody').innerHTML = visible.length
        ? visible.map(entry => vesselRowHtml(entry.snapshot, true, entry.current, entry.key)).join('')
        : `<tr><td colspan="13" class="py-10 px-4 text-center text-sm text-slate-300">${rows.length ? 'No Ops vessels match this search.' : 'No charterparty vessels added yet. Browse the berth line-up and select “+ Add to Ops”.'}</td></tr>`;
    }

    function toggleOpsVessel(recordId) {
      const vessel = vessels.find(item => item.record_id === recordId);
      if (!vessel) return;
      const index = opsEntries.findIndex(entry => entry.key === OpsList.identity(vessel) ||
        OpsList.findCurrent(entry, [vessel]) !== null);
      const nextEntries = [...opsEntries];
      if (index >= 0) {
        nextEntries.splice(index, 1);
      } else {
        nextEntries.push({ key: OpsList.identity(vessel), added_at: new Date().toISOString(), snapshot: vessel });
      }
      if (!saveOpsEntries(nextEntries)) return;
      opsEntries = nextEntries;
      renderDashboard({ preservePage: true });
      showToast(`${vessel.vessel_name} ${index >= 0 ? 'removed from' : 'added to'} Ops`);
    }

    function removeOpsVessel(key) {
      const index = opsEntries.findIndex(entry => entry.key === key);
      if (index < 0) return;
      const name = opsEntries[index].snapshot.vessel_name;
      const nextEntries = [...opsEntries];
      nextEntries.splice(index, 1);
      if (!saveOpsEntries(nextEntries)) return;
      opsEntries = nextEntries;
      renderDashboard({ preservePage: true });
      showToast(`${name} removed from Ops`);
    }

    function vesselParticularsKey(vessel) {
      const imo = String(vessel?.imo || '').replace(/\D/g, '');
      return imo ? `IMO:${imo}` : `NAME:${normalizeVesselName(vessel?.vessel_name)}`;
    }

    function approximateVesselParticulars(vessel) {
      const loa = Number(vessel?.loa_m);
      const beam = Number(vessel?.beam_m);
      const draft = Number(vessel?.draft_m);
      if (!(loa > 0 && beam > 0 && draft > 0)) return null;
      const estimatedDepth = Math.max(draft / 0.78, beam * 0.45);
      const enclosedVolume = 0.58 * loa * beam * estimatedDepth;
      const gt = Math.floor((0.2 + 0.02 * Math.log10(enclosedVolume)) * enclosedVolume);
      const nrt = Math.max(Math.round(gt * 0.58), Math.ceil(gt * 0.3));
      return { imo: '', gt, nrt, run_type: 'foreign', source: 'Dimension-based approximation', confidence: 'provisional', estimated_depth_m: estimatedDepth, enclosed_volume_m3: enclosedVolume };
    }

    function resolvedVesselParticulars(vessel) {
      const saved = vesselParticulars[vesselParticularsKey(vessel)];
      if (saved?.gt > 0 && saved?.nrt > 0) return { ...saved, confidence: saved.confidence || 'reviewed' };
      if (Number(vessel?.gt) > 0 && Number(vessel?.nt || vessel?.nrt) > 0) {
        return { imo: vessel.imo || '', gt: Number(vessel.gt), nrt: Number(vessel.nt || vessel.nrt), run_type: vessel.run_type || 'foreign', terminal_code: vessel.terminal_code, source: vessel.particulars_source || 'Vessel feed', confidence: vessel.particulars_confidence || 'verified' };
      }
      return approximateVesselParticulars(vessel);
    }

    function inferredTerminal(vessel) {
      if (vessel?.port_name === 'Paradip Port') return /KICT/i.test(String(vessel?.berth_no || '')) ? 'KICT' : /PICT/i.test(String(vessel?.berth_no || '')) ? 'PICT' : 'GCB';
      const coverage = coverageForPort(vessel?.port_name);
      return coverage?.terminals?.[0]?.code || 'MAIN';
    }

    function compactDaInputs(vessel, particulars) {
      const berthHours = hoursBetween(vessel.berthing_date, vessel.etc_etd, 72);
      const anchorageHours = hoursBetween(vessel.arrival_date, vessel.berthing_date, 0);
      return {
        reconcileMode: 'off', mode: 'vessel', port: vessel.port_name, terminal: particulars.terminal_code || inferredTerminal(vessel),
        estimateDate: datePart(vessel.report_date) || datePart(vessel.berthing_date) || getScheduleReferenceDate(),
        callType: particulars.run_type || 'foreign', gt: particulars.gt, nrt: particulars.nrt,
        cargo: vessel.cargo_name || '', quantity: Number(vessel.quantity_mt) || 0, dischargeRate: 0,
        deriveBerth: false, berthHours, anchorageHours, usdInr: 85, roeDate: datePart(vessel.berthing_date),
        agencyFee: 2500, miscAllowance: 0, gangwayDays: 0, garbageTrips: 0, shifts: 0, warpings: 0,
        extraTugHours: 0, fuelRate: 0, transport: 0, supervisor: 0, taxOverride: false
      };
    }

    function calculateCompactDa(vessel) {
      if (!vessel || vessel.vessel_status !== 'Working at Berth' || !DA_SUPPORTED_PORTS.includes(vessel.port_name)) return null;
      const particulars = resolvedVesselParticulars(vessel);
      if (!particulars) return { unavailable: true, reason: 'Particulars needed' };
      const inputs = compactDaInputs(vessel, particulars);
      const cacheKey = JSON.stringify([vessel.record_id, vessel.berthing_date, vessel.etc_etd, vessel.arrival_date, inputs, daTariffLibrary.reviewed_at || '']);
      if (calculatedDaCache.has(cacheKey)) return calculatedDaCache.get(cacheKey);
      const profile = currentDaProfile(inputs.port, inputs.terminal, inputs.estimateDate, 'off');
      const coverage = coverageForPort(inputs.port);
      if (!profile || profile.status !== 'reviewed') return { unavailable: true, reason: coverage?.status === 'verified' ? 'Tariff date not covered' : coverage?.status === 'amendment-review-required' ? 'Tariff review required' : 'Tariff verification pending' };
      const warnings = ['Foreign-going tariff used by default until voyage status is confirmed.'];
      if (particulars.confidence === 'provisional') warnings.push('GT and NT are approximated from LOA, beam and draft; ±25% tonnage sensitivity applies.');
      if (inputs.port === 'Paradip Port' && inputs.terminal === 'GCB' && !/GCB/i.test(String(vessel.berth_no || ''))) warnings.push('General PPA/GCB tariff used because no berth-specific reviewed profile is available.');
      if (profile?.status === 'expired' || (profile?.effective_to && inputs.estimateDate > profile.effective_to)) warnings.push(`Tariff expired on ${profile.effective_to}; current port confirmation required.`);
      let rows = buildGenericRuleRows(profile, inputs, warnings);
      const mana = daTariffLibrary.statutory?.marine_aids;
      if (mana && inputs.callType === 'foreign') addDaCharge(rows, { code: 'MANA', label: 'Marine Aids to Navigation dues', category: 'statutory', formula: `${formatNumber(inputs.nrt)} NRT × ₹${mana.foreign_non_container_inr_nrt}/NRT`, amount: inputs.nrt * mana.foreign_non_container_inr_nrt, currency: 'INR', taxable: true, usdInr: inputs.usdInr, source: mana.source_url, sourceReference: mana.source_reference });
      addDaCharge(rows, { code: 'AGENCY', label: 'Agency fee', category: 'agency', formula: 'Default planning allowance', amount: 2500, currency: 'USD', taxable: false, manual: true, usdInr: inputs.usdInr });
      rows = rows.filter(row => row.inr > 0);
      addDaTaxLines(rows, inputs);
      const totalInr = rows.reduce((sum, row) => sum + row.inr, 0);
      const result = { total_inr: totalInr, total_usd: totalInr / inputs.usdInr, inputs, rows, warnings, profile, particulars, confidence: particulars.confidence === 'verified' && profile?.status === 'reviewed' ? 'verified' : particulars.confidence === 'reviewed' ? 'reviewed' : 'provisional', calculated_at: new Date().toISOString() };
      calculatedDaCache.set(cacheKey, result);
      return result;
    }

    function supportedDaVessels() {
      return vessels.filter(v => DA_SUPPORTED_PORTS.includes(v.port_name));
    }

    function hoursBetween(startValue, endValue, fallback) {
      const start = new Date(String(startValue || '').replace(' ', 'T'));
      const end = new Date(String(endValue || '').replace(' ', 'T'));
      const hours = (end.getTime() - start.getTime()) / 3600000;
      return Number.isFinite(hours) && hours > 0 ? Math.round(hours) : fallback;
    }

    function populateDaVessels() {
      const select = document.getElementById('daVesselSelect');
      if (!select) return;
      const current = select.value;
      const list = supportedDaVessels();
      select.innerHTML = `<option value="MANUAL">Manual / unlinked estimate</option>` + list.map(v => `<option value="${escapeHtml(v.record_id)}">${escapeHtml(v.vessel_name)} — ${escapeHtml(v.port_name)}</option>`).join('');
      if (current && list.some(v => v.record_id === current)) select.value = current;
      updateDaVesselContext();
    }

    function selectedDaVessel() {
      const id = document.getElementById('daVesselSelect')?.value;
      return vessels.find(v => v.record_id === id) || null;
    }

    function updateDaVesselContext() {
      const vessel = selectedDaVessel();
      const context = document.getElementById('daVesselContext');
      if (!context) return;
      if (!vessel) {
        context.textContent = 'Manual estimate — enter vessel particulars and select the port / terminal.';
        return;
      }
      context.innerHTML = `<strong class="text-white">${escapeHtml(vessel.vessel_name)}</strong> · ${escapeHtml(vessel.port_name)} / ${escapeHtml(vessel.berth_no)} · ${formatNumber(vessel.quantity_mt)} MT ${escapeHtml(vessel.cargo_name)} · LOA ${Number(vessel.loa_m || 0).toFixed(1)}m · Draft ${Number(vessel.draft_m || 0).toFixed(1)}m`;
      document.getElementById('daPort').value = vessel.port_name;
      updateDaTerminalOptions();
      const particulars = resolvedVesselParticulars(vessel);
      if (particulars) {
        document.getElementById('daGt').value = particulars.gt;
        document.getElementById('daNrt').value = particulars.nrt;
        document.getElementById('daImo').value = particulars.imo || '';
        document.getElementById('daCallType').value = particulars.run_type || 'foreign';
        document.getElementById('daTerminal').value = particulars.terminal_code || inferredTerminal(vessel);
        document.getElementById('daParticularsMeta').textContent = `${particulars.confidence === 'provisional' ? 'Approximated' : 'Saved ' + particulars.confidence} particulars · ${particulars.source || 'manual source'}`;
      } else {
        document.getElementById('daParticularsMeta').textContent = 'Particulars needed — LOA, beam or draft is missing.';
      }
      document.getElementById('daCargo').value = vessel.cargo_name || '';
      document.getElementById('daQuantity').value = Number(vessel.quantity_mt || 0);
      document.getElementById('daBerthHours').value = hoursBetween(vessel.berthing_date, vessel.etc_etd, 72);
      document.getElementById('daAnchorageHours').value = hoursBetween(vessel.arrival_date, vessel.berthing_date, 24);
      document.getElementById('daArrivalDate').value = datePart(vessel.arrival_date) || '';
      document.getElementById('daBerthDate').value = datePart(vessel.berthing_date) || '';
      renderDaProfile();
    }

    function saveReviewedParticulars() {
      const vessel = selectedDaVessel();
      if (!vessel) return showToast('Select a tracked vessel before saving particulars');
      const gt = Number(document.getElementById('daGt').value);
      const nrt = Number(document.getElementById('daNrt').value);
      if (!(gt > 0 && nrt > 0)) return showToast('Enter valid GT and NRT before saving');
      const imo = document.getElementById('daImo').value.replace(/\D/g, '');
      const record = { imo, vessel_name: vessel.vessel_name, previous_names: [], gt, nrt, vessel_type: vessel.cargo_category?.includes('Other') ? 'Merchant vessel' : 'Bulk carrier', flag: '', run_type: document.getElementById('daCallType').value, terminal_code: document.getElementById('daTerminal').value, source: 'Manual reviewed override', reviewed_at: new Date().toISOString(), confidence: 'reviewed' };
      vesselParticulars[vesselParticularsKey({ ...vessel, imo })] = record;
      vesselParticulars[vesselParticularsKey(vessel)] = record;
      try { localStorage.setItem(DA_PARTICULARS_STORAGE_KEY, JSON.stringify(vesselParticulars)); } catch (error) {}
      calculatedDaCache.clear();
      document.getElementById('daParticularsMeta').textContent = `Saved reviewed particulars · ${record.reviewed_at.slice(0, 10)}`;
      renderDashboard({ preservePage: true });
      calculateDaEstimate();
      showToast(`Saved reviewed particulars for ${vessel.vessel_name}`);
    }

    function resetReviewedParticulars() {
      const vessel = selectedDaVessel();
      if (!vessel) return;
      const existing = vesselParticulars[vesselParticularsKey(vessel)];
      delete vesselParticulars[vesselParticularsKey(vessel)];
      if (existing?.imo) delete vesselParticulars[`IMO:${existing.imo}`];
      try { localStorage.setItem(DA_PARTICULARS_STORAGE_KEY, JSON.stringify(vesselParticulars)); } catch (error) {}
      calculatedDaCache.clear();
      updateDaVesselContext();
      renderDashboard({ preservePage: true });
      calculateDaEstimate();
      showToast(`Reset ${vessel.vessel_name} to dimension-based approximation`);
    }

    function updateDaTerminalOptions() {
      const port = document.getElementById('daPort').value;
      const select = document.getElementById('daTerminal');
      const terminals = (coverageForPort(port)?.terminals || [{ code: 'MAIN', label: 'Main terminal' }]).map(item => [item.code, item.label]);
      const current = select.value;
      select.innerHTML = terminals.map(([value, label]) => `<option value="${value}">${label}</option>`).join('');
      if (terminals.some(([value]) => value === current)) select.value = current;
    }

    function renderDaProfile() {
      const port = document.getElementById('daPort').value;
      const terminal = document.getElementById('daTerminal').value;
      const estimateDate = document.getElementById('daEstimateDate').value;
      const profile = currentDaProfile(port, terminal, estimateDate, document.getElementById('daReconcileMode').value);
      const coverage = coverageForPort(port);
      const link = document.getElementById('daSourceLink');
      if (!profile) {
        document.getElementById('daTariffStatus').textContent = coverage?.status === 'verification-pending' ? 'Tariff verification pending' : 'Tariff unavailable';
        document.getElementById('daSourceMeta').textContent = `${port} · ${coverage?.status?.replace(/-/g, ' ') || 'not reviewed'}`;
        document.getElementById('daCoverageNote').textContent = port === 'Paradip Port' && terminal === 'KICT'
          ? 'KICT’s indexed terminal schedule states validity from 1 April 2022 to 31 March 2023. A current terminal extension or new schedule is needed before a current DA can be quoted.'
          : port === 'Paradip Port' && terminal === 'PICT' ? 'PICT terminal rates and PPA/terminal billing allocation have not been verified for this call date.'
          : coverage?.note || 'No reviewed official tariff profile is active for this terminal and date. The calculator will not generate an unsupported estimate.';
        const related = (daTariffLibrary.documents || []).filter(doc => port === 'Paradip Port' && ((terminal === 'KICT' && doc.id === 'kict-sor-2022-23') || (terminal === 'PICT' && doc.id === 'ppa-sor-2026-10')));
        document.getElementById('daSourceList').innerHTML = related.map(doc => `<a href="${escapeHtml(safeHttpsUrl(doc.url))}" target="_blank" rel="noopener noreferrer" class="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sky-400 hover:text-sky-300">${escapeHtml(doc.title)} · ${escapeHtml(doc.status)} ↗</a>`).join('');
        link.classList.add('hidden');
        return;
      }
      document.getElementById('daTariffStatus').textContent = profile.label;
      document.getElementById('daSourceMeta').textContent = `${profile.label} · ${profile.effective_from} to ${profile.effective_to || 'open-ended'} · ${profile.status}`;
      document.getElementById('daCoverageNote').textContent = profile.status === 'reviewed'
        ? `Reviewed official profile. ${profile.exchange_rate_rule || 'Confirm the applicable exchange-rate date with the port.'} Conditional or contract-only services are excluded unless entered.`
        : profile.status === 'historical-reference' ? 'Historical invoice-era rule comparison only. These rates are not a current tariff quote.'
        : profile.review_note || 'This source is visible for audit, but calculation is blocked until amendments and effective rates are fully reviewed.';
      link.href = safeHttpsUrl(profile.source_url);
      link.classList.remove('hidden');
      const statutory = daTariffLibrary.statutory || {};
      const profileDocuments = (daTariffLibrary.documents || []).filter(doc => (profile.document_ids || []).includes(doc.id) || (port === 'Paradip Port' && doc.id === 'ppa-berthing-policy-2026-27'));
      document.getElementById('daSourceList').innerHTML = [
        [profile.source_url, profile.source_reference],
        ...profileDocuments.map(doc => [doc.url, `${doc.title} · ${doc.pages} · ${doc.status}`]),
        [statutory.marine_aids?.source_url, statutory.marine_aids?.source_reference],
        [statutory.gst?.source_url, statutory.gst?.source_reference]
      ].filter(([url]) => url).map(([url, label]) => `<a href="${escapeHtml(safeHttpsUrl(url))}" target="_blank" rel="noopener noreferrer" class="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sky-400 hover:text-sky-300">${escapeHtml(label)} ↗</a>`).join('');
    }

    function getDaInputs() {
      return {
        reconcileMode: document.getElementById('daReconcileMode').value,
        mode: document.getElementById('daMode').value,
        port: document.getElementById('daPort').value,
        terminal: document.getElementById('daTerminal').value,
        estimateDate: document.getElementById('daEstimateDate').value,
        arrivalDate: document.getElementById('daArrivalDate').value,
        berthDate: document.getElementById('daBerthDate').value,
        callType: document.getElementById('daCallType').value,
        gt: Math.max(0, Number(document.getElementById('daGt').value) || 0),
        nrt: Math.max(0, Number(document.getElementById('daNrt').value) || 0),
        cargo: document.getElementById('daCargo').value.trim(),
        quantity: Math.max(0, Number(document.getElementById('daQuantity').value) || 0),
        handlingMethod: document.getElementById('daHandlingMethod').value,
        storageDays: Math.max(0, Number(document.getElementById('daStorageDays').value) || 0),
        dischargeRate: Math.max(0, Number(document.getElementById('daDischargeRate').value) || 0),
        deriveBerth: document.getElementById('daDeriveBerth').checked,
        berthHours: Math.max(0, Number(document.getElementById('daBerthHours').value) || 0),
        anchorageHours: Math.max(0, Number(document.getElementById('daAnchorageHours').value) || 0),
        usdInr: Math.max(0, Number(document.getElementById('daUsdInr').value) || 0),
        roeDate: document.getElementById('daRoeDate').value,
        roeSource: document.getElementById('daRoeSource').value.trim(),
        agencyFee: Math.max(0, Number(document.getElementById('daAgencyFee').value) || 0),
        miscAllowance: Math.max(0, Number(document.getElementById('daMiscAllowance').value) || 0),
        gangwayDays: Math.max(0, Number(document.getElementById('daGangwayDays').value) || 0),
        garbageTrips: Math.max(0, Number(document.getElementById('daGarbageTrips').value) || 0),
        shifts: Math.max(0, Number(document.getElementById('daShifts').value) || 0),
        warpings: Math.max(0, Number(document.getElementById('daWarpings').value) || 0),
        extraTugHours: Math.max(0, Number(document.getElementById('daExtraTugHours').value) || 0),
        fuelRate: Math.max(0, Number(document.getElementById('daFuelRate').value) || 0),
        fuelNoticeDate: document.getElementById('daFuelNoticeDate').value,
        fuelNoticeUrl: document.getElementById('daFuelNoticeUrl').value.trim(),
        transport: Math.max(0, Number(document.getElementById('daTransport').value) || 0),
        supervisor: Math.max(0, Number(document.getElementById('daSupervisor').value) || 0),
        taxOverride: document.getElementById('daTaxOverride').checked
      };
    }

    function calculateDaEstimate() {
      const vessel = selectedDaVessel();
      const inputs = getDaInputs();
      if (inputs.deriveBerth && inputs.quantity > 0 && inputs.dischargeRate > 0) {
        inputs.berthHours = Math.ceil((inputs.quantity / inputs.dischargeRate) * 24);
        document.getElementById('daBerthHours').value = inputs.berthHours;
      }
      const profile = currentDaProfile(inputs.port, inputs.terminal, inputs.estimateDate, inputs.reconcileMode);
      const warnings = [];
      const coverage = coverageForPort(inputs.port);
      if (!profile) warnings.push(`Tariff verification pending for ${inputs.port} / ${inputs.terminal}. No DA has been generated.`);
      if (profile?.status === 'expired' || (profile?.effective_to && inputs.estimateDate > profile.effective_to)) warnings.push(`Tariff expired on ${profile.effective_to}; calculation is retained for planning but requires a current port confirmation.`);
      if (profile?.status === 'historical-reference') warnings.push('Historical invoice-era profile selected for reconciliation only; it is not a current tariff quote.');
      if (profile && !inputs.roeSource) warnings.push('USD/INR is a planning input without a recorded exchange-rate source.');
      if (inputs.port === 'Gangavaram Port' && inputs.reconcileMode === 'off') {
        const prescribedDate = inputs.berthDate || inputs.arrivalDate;
        if (prescribedDate && inputs.roeDate !== prescribedDate) warnings.push(`Gangavaram uses ${inputs.berthDate ? 'berthing' : 'arrival'} date ${prescribedDate} for exchange conversion; the entered exchange-rate date differs.`);
      }
      if (!inputs.nrt && inputs.callType === 'foreign') warnings.push('NRT is missing, so Marine Aids to Navigation dues cannot be calculated.');
      if (inputs.taxOverride) warnings.push('GST override enabled: 18% is applied to every positive non-tax line, including manual allowances.');
      const historicalParadip = inputs.reconcileMode === 'gcb' || inputs.reconcileMode === 'kict';
      const validInputs = inputs.gt > 0 && inputs.berthHours > 0 && inputs.usdInr > 0 && (inputs.callType !== 'foreign' || inputs.nrt > 0) && (!historicalParadip || inputs.callType === 'foreign');
      if (!validInputs) warnings.push('No total: enter GT, berth hours, USD/INR and NRT for a foreign-going call.');
      if (historicalParadip && inputs.callType !== 'foreign') warnings.push('The supplied Paradip invoice profiles cover foreign-going vessels only. Select a current reviewed coastal profile when available.');
      if (inputs.mode === 'cargo' && profile?.status === 'historical-reference') warnings.push('The supplied invoices do not establish a complete cargo/handling tariff. This historical comparison includes vessel-call charges only.');
      let rows = !validInputs ? [] : profile?.id === 'gangavaram-invoice-era-rule-reference' ? buildGangavaramRows(profile, inputs, warnings) : profile?.status === 'historical-reference' ? buildParadipRows(profile, inputs, warnings) : profile ? buildGenericRuleRows(profile, inputs, warnings) : [];
      if (inputs.reconcileMode === 'gang') warnings.push('Supplied invoice: US$190,058. The published rules use 0.036 port dues above 45,000 GT, 0.014 berth hire and 0.0012 anchorage. The invoice uses 0.032 port dues, a berth amount close to 0.013 despite labelling 0.014, and 0.001 anchorage. Fuel is excluded without a dated notice.');
      const calculable = validInputs && (profile?.status === 'reviewed' || profile?.status === 'historical-reference');
      const mana = daTariffLibrary.statutory?.marine_aids;
      if (calculable && mana && inputs.callType === 'foreign' && inputs.nrt > 0 && inputs.reconcileMode !== 'kict') addDaCharge(rows, { code: 'MANA', label: 'Marine Aids to Navigation dues', category: 'statutory', formula: `${formatNumber(inputs.nrt)} NRT × ₹${mana.foreign_non_container_inr_nrt}/NRT`, amount: inputs.nrt * mana.foreign_non_container_inr_nrt, currency: 'INR', taxable: true, usdInr: inputs.usdInr, source: mana.source_url, sourceReference: mana.source_reference });
      if (inputs.reconcileMode === 'kict') warnings.push('The supplied KICT PDA records ILH/MARINE Aids dues as zero, consistent with a valid prior payment or an excluded call item.');
      if (calculable && (inputs.reconcileMode === 'gcb' || inputs.reconcileMode === 'kict')) {
        addDaCharge(rows, { code: 'WELFARE', label: "Seafarers' welfare assistance", category: 'agency', formula: 'Equivalent of ₹500', amount: 500, currency: 'INR', taxable: false, manual: true, usdInr: inputs.usdInr });
        addDaCharge(rows, { code: 'GARBAGE_REF', label: 'Garbage removal', category: 'agency', formula: 'Invoice reference allowance', amount: 100, currency: 'USD', taxable: true, manual: true, usdInr: inputs.usdInr });
      }
      if (calculable) {
        addDaCharge(rows, { code: 'AGENCY', label: 'Agency fee', category: 'agency', formula: 'Editable manual allowance', amount: inputs.agencyFee, currency: 'USD', taxable: inputs.reconcileMode === 'gcb' || inputs.reconcileMode === 'kict', manual: true, usdInr: inputs.usdInr });
        addDaCharge(rows, { code: 'TRANSPORT', label: 'Authorities transportation', category: 'agency', formula: 'Editable manual allowance', amount: inputs.transport, currency: 'USD', taxable: false, manual: true, usdInr: inputs.usdInr });
        addDaCharge(rows, { code: 'SUPERVISOR', label: 'Supervisor / attendance', category: 'agency', formula: 'Editable manual allowance', amount: inputs.supervisor, currency: 'USD', taxable: false, manual: true, usdInr: inputs.usdInr });
        addDaCharge(rows, { code: 'MISC', label: 'Other call allowance', category: 'agency', formula: 'Editable manual allowance', amount: inputs.miscAllowance, currency: 'USD', taxable: false, manual: true, usdInr: inputs.usdInr });
      }
      rows = rows.filter(row => row.inr > 0);
      addDaTaxLines(rows, inputs);
      const totalInr = rows.reduce((sum, row) => sum + row.inr, 0);
      const totalUsd = inputs.usdInr > 0 ? totalInr / inputs.usdInr : 0;
      if (inputs.reconcileMode === 'gang' && calculable) warnings.push(`Rule-calculated ${moneyUsd(totalUsd)} vs supplied invoice US$190,058; variance ${moneyUsd(totalUsd - 190058)}. Fuel is excluded without a verified dated rate.`);
      const estimate = {
        id: 'DA-' + Date.now(),
        created_at: new Date().toISOString(),
        record_id: vessel?.record_id || 'MANUAL',
        vessel_name: vessel?.vessel_name || 'Manual estimate',
        port_name: inputs.port,
        inputs,
        rows,
        warnings,
        reconciliation: inputs.reconcileMode === 'gang' ? { invoice_usd: 190058, rule_usd: totalUsd, variance_usd: totalUsd - 190058 } : null,
        profile,
        calculable,
        total_inr: totalInr,
        total_usd: totalUsd
      };
      lastDaEstimate = estimate;
      renderDaEstimate(estimate);
      return estimate;
    }

    function renderDaEstimate(estimate) {
      const calculable = estimate.calculable ?? Boolean(estimate.rows?.length);
      document.getElementById('daTotalInr').textContent = calculable ? moneyInr(estimate.total_inr) : '—';
      document.getElementById('daTotalUsd').textContent = calculable ? moneyUsd(estimate.total_usd) + ' equivalent' : 'Tariff or particulars needed';
      document.getElementById('daSummarySubtitle').textContent = `${estimate.vessel_name} · ${estimate.port_name} / ${estimate.inputs.terminal} · ${formatNumber(estimate.inputs.gt)} GT · ${formatNumber(estimate.inputs.nrt)} NRT · ${estimate.inputs.callType === 'coastal' ? 'Coastal' : 'Foreign-going'}`;
      const selectedParticulars = selectedDaVessel() ? resolvedVesselParticulars(selectedDaVessel()) : null;
      document.getElementById('daSensitivity').textContent = !calculable ? '' : selectedParticulars?.confidence === 'provisional'
        ? `Provisional tonnage: ±25% sensitivity implies an indicative DA range of ${moneyUsd(estimate.total_usd * 0.75)}–${moneyUsd(estimate.total_usd * 1.25)}.`
        : selectedParticulars ? `${selectedParticulars.confidence === 'verified' ? 'Verified' : 'Reviewed'} vessel particulars are being used.` : '';
      const subtotal = category => estimate.rows.filter(row => row.category === category).reduce((sum, row) => sum + row.usd, 0);
      document.getElementById('daPortSubtotal').textContent = calculable ? moneyUsd(subtotal('port')) : '—';
      document.getElementById('daStatutorySubtotal').textContent = calculable ? moneyUsd(subtotal('statutory')) : '—';
      document.getElementById('daAgencySubtotal').textContent = calculable ? moneyUsd(subtotal('agency')) : '—';
      document.getElementById('daTariffStatus').textContent = estimate.profile?.label || 'Unavailable';
      const warningBox = document.getElementById('daWarnings');
      warningBox.classList.toggle('hidden', estimate.warnings.length === 0);
      warningBox.innerHTML = estimate.warnings.map(item => `<div>• ${escapeHtml(item)}</div>`).join('');
      document.getElementById('daBreakdownBody').innerHTML = estimate.rows.map(row => `
        <tr>
          <td class="py-2.5 px-3 font-medium text-white">${escapeHtml(row.label)}</td>
          <td class="py-2.5 px-3 text-slate-400"><div>${escapeHtml(row.formula)}</div><div class="mt-0.5 text-[10px] text-slate-500">${row.source ? `<a href="${escapeHtml(safeHttpsUrl(row.source))}" target="_blank" rel="noopener noreferrer" class="text-sky-400 underline">${escapeHtml(row.sourceReference || 'Official source')} ↗</a>` : escapeHtml(row.sourceReference || (row.manual ? 'Manual input' : ''))}</div></td>
          <td class="py-2.5 px-3"><span class="px-1.5 py-0.5 rounded ${row.category === 'tax' ? 'bg-violet-500/15 text-violet-300' : row.taxable ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-700 text-slate-300'}">${row.category === 'tax' ? 'Tax line' : row.taxable ? '18%' : 'Not applied'}</span></td>
          <td class="py-2.5 px-3 text-right font-mono">${moneyUsd(row.usd)}</td>
          <td class="py-2.5 px-3 text-right font-mono text-emerald-400">${moneyInr(row.inr)}</td>
        </tr>`).join('');
      document.getElementById('daSavedCount').textContent = `${daEstimates.length} estimate${daEstimates.length === 1 ? '' : 's'}`;
    }

    function saveDaEstimate() {
      const estimate = calculateDaEstimate();
      if (!estimate?.calculable) return showToast('Complete vessel particulars and select a reviewed or historical tariff before saving');
      daEstimates.unshift(estimate);
      daEstimates = daEstimates.slice(0, 50);
      try { localStorage.setItem(DA_STORAGE_KEY, JSON.stringify(daEstimates)); } catch (err) {}
      document.getElementById('daSavedCount').textContent = `${daEstimates.length} estimate${daEstimates.length === 1 ? '' : 's'}`;
      showToast('Saved DA estimate for ' + estimate.vessel_name + ' in this browser');
    }

    function exportDaEstimate() {
      const estimate = lastDaEstimate || calculateDaEstimate();
      if (!estimate?.calculable && !estimate?.rows?.length) return showToast('No calculable DA to export');
      const headers = ['estimate_id', 'created_at', 'vessel_name', 'port_name', 'terminal', 'tariff_profile_id', 'estimate_date', 'gt', 'nrt', 'run_type', 'berth_hours', 'anchorage_hours', 'usd_inr', 'roe_date', 'roe_source', 'charge_code', 'charge', 'category', 'formula', 'taxable', 'manual', 'source_reference', 'source', 'usd', 'inr'];
      const prefix = [estimate.id, estimate.created_at, estimate.vessel_name, estimate.port_name, estimate.inputs.terminal, estimate.profile?.id || '', estimate.inputs.estimateDate, estimate.inputs.gt, estimate.inputs.nrt, estimate.inputs.callType, estimate.inputs.berthHours, estimate.inputs.anchorageHours, estimate.inputs.usdInr, estimate.inputs.roeDate, estimate.inputs.roeSource || ''];
      const csvRows = estimate.rows.map(row => [...prefix, row.code, row.label, row.category, row.formula, row.taxable, row.manual, row.sourceReference, row.source, row.usd.toFixed(2), row.inr.toFixed(2)]);
      csvRows.push([...prefix, 'TOTAL', 'TOTAL ESTIMATE', '', '', '', '', estimate.warnings.join(' | '), '', estimate.total_usd.toFixed(2), estimate.total_inr.toFixed(2)]);
      const escapeCsv = CsvSafe.cell;
      const csv = [headers.map(escapeCsv).join(','), ...csvRows.map(row => row.map(escapeCsv).join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `port_da_estimate_${estimate.record_id}_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Downloaded DA estimate CSV for ' + estimate.vessel_name);
    }

    function showToast(msg) {
      const box = document.getElementById('toastBox');
      const text = document.getElementById('toastMessage');
      if (!box || !text) return;
      text.textContent = msg;
      box.classList.remove('hidden');
      setTimeout(() => {
        box.classList.add('hidden');
      }, 3800);
    }

    function formatNumber(n) {
      if (n === null || n === undefined || n === '') return '—';
      return Number(n).toLocaleString('en-IN');
    }

    function datePart(value) {
      const match = String(value || '').match(/^\d{4}-\d{2}-\d{2}/);
      return match ? match[0] : '';
    }

    function addDaysYmd(ymd, days) {
      const parts = String(ymd || '').split('-').map(Number);
      if (parts.length !== 3 || parts.some(Number.isNaN)) return '';
      const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + days));
      return date.toISOString().slice(0, 10);
    }

    function formatScheduleDate(ymd) {
      const parts = String(ymd || '').split('-').map(Number);
      if (parts.length !== 3 || parts.some(Number.isNaN)) return ymd || 'Unavailable';
      return new Intl.DateTimeFormat('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC'
      }).format(new Date(Date.UTC(parts[0], parts[1] - 1, parts[2])));
    }

    function getScheduleReferenceDate() {
      return istCalendarDate();
    }

    function getBaseFilteredVessels() {
      const q = (document.getElementById('searchInput').value || '').trim().toLowerCase();
      const port = document.getElementById('filterPort').value;
      const coast = document.getElementById('filterCoast').value;
      const commodity = document.getElementById('filterCommodity').value;
      const op = document.getElementById('filterOperation').value;

      return vessels.filter(v => {
        if (port !== 'ALL' && v.port_name !== port) return false;
        if (coast !== 'ALL' && v.coast !== coast) return false;
        if (commodity !== 'ALL' && v.cargo_category !== commodity) return false;
        if (op !== 'ALL' && !v.operation.toLowerCase().includes(op.toLowerCase())) return false;
        if (q) {
          const hay = [
            v.vessel_name, v.port_name, v.berth_no, v.cargo_name,
            v.shipper_receiver, v.agent, v.state
          ].join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }

    function applyOperationalFilter(base, mode) {
      const referenceDate = getScheduleReferenceDate();
      const tomorrow = addDaysYmd(referenceDate, 1);
      const sailedCutoff = addDaysYmd(referenceDate, -2);
      if (mode === 'sailed') {
        return base.filter(v => v.vessel_status === 'Sailed' && datePart(v.sailed_at || v.etc_etd) >= sailedCutoff);
      }
      const active = base.filter(v => v.vessel_status !== 'Sailed');
      if (mode === 'today') return active.filter(v => datePart(v.berthing_date) === referenceDate);
      if (mode === 'tomorrow') return active.filter(v => datePart(v.berthing_date) === tomorrow);
      if (mode === 'waiting') return active.filter(v => v.vessel_status === 'Waiting at Anchorage');
      if (mode === 'next') {
        const future = active
          .filter(v => datePart(v.berthing_date) > tomorrow)
          .slice()
          .sort((a, b) => String(a.berthing_date).localeCompare(String(b.berthing_date)) || String(a.record_id).localeCompare(String(b.record_id)));
        const firstByPort = new Map();
        future.forEach(v => {
          if (!firstByPort.has(v.port_name)) firstByPort.set(v.port_name, v);
        });
        return [...firstByPort.values()];
      }
      return active;
    }

    function updateOperationalFilterUi(base) {
      const counts = {
        all: applyOperationalFilter(base, 'all').length,
        today: applyOperationalFilter(base, 'today').length,
        tomorrow: applyOperationalFilter(base, 'tomorrow').length,
        next: applyOperationalFilter(base, 'next').length,
        waiting: applyOperationalFilter(base, 'waiting').length,
        sailed: applyOperationalFilter(base, 'sailed').length
      };
      document.querySelectorAll('[data-op-filter]').forEach(button => {
        const active = button.dataset.opFilter === activeOperationalFilter;
        button.setAttribute('aria-pressed', String(active));
      });
      document.querySelectorAll('[data-op-count]').forEach(counter => {
        counter.textContent = counts[counter.dataset.opCount] ?? 0;
      });
      const referenceDate = getScheduleReferenceDate();
      document.getElementById('scheduleReferenceLabel').textContent =
        `Schedule date: ${formatScheduleDate(referenceDate)} · Tomorrow: ${formatScheduleDate(addDaysYmd(referenceDate, 1))}`;
    }

    function getFilteredVessels() {
      const base = getBaseFilteredVessels();
      let filtered = applyOperationalFilter(base, activeOperationalFilter);
      const status = document.getElementById('filterStatus').value;
      const sortBy = document.getElementById('sortSelect').value;

      if (activeOperationalFilter === 'all' && status !== 'ALL') {
        filtered = filtered.filter(v => status === 'Expected Vessel'
          ? ['Expected Vessel', 'Expected / Scheduled'].includes(v.vessel_status)
          : v.vessel_status === status);
      }

      filtered.sort((a, b) => {
        if (sortBy === 'quantity_desc') return (Number(b.quantity_mt) || 0) - (Number(a.quantity_mt) || 0);
        if (sortBy === 'port_asc') return a.port_name.localeCompare(b.port_name);
        if (sortBy === 'draft_desc') return (b.draft_m || 0) - (a.draft_m || 0);
        if (sortBy === 'berthing_desc') return String(b.berthing_date).localeCompare(String(a.berthing_date));
        return 0;
      });

      return filtered;
    }

    function statusBadgeHtml(status) {
      if (status === 'Working at Berth') {
        return '<span class="hrp-badge-working inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-[#087f68]"></span>Working at Berth</span>';
      }
      if (status === 'Scheduled Berthing Today') {
        return '<span class="hrp-badge-today inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-[#003671]"></span>Berthing Today</span>';
      }
      if (status === 'Expected Vessel' || status === 'Expected / Scheduled') {
        return '<span class="hrp-badge-expected inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-[#3730a3]"></span>Expected Vessel</span>';
      }
      if (status === 'Sailed') {
        return '<span class="hrp-badge-sailed inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-[#64748b]"></span>Sailed</span>';
      }
      return '<span class="hrp-badge-waiting inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-[#db2f34]"></span>Waiting Anchorage</span>';
    }

    function renderPaginationControls(totalRows, totalPages) {
      const start = totalRows === 0 ? 0 : (currentTablePage - 1) * tablePageSize + 1;
      const end = Math.min(currentTablePage * tablePageSize, totalRows);
      document.getElementById('pageRangeLabel').textContent = `Showing ${start}–${end} of ${totalRows}`;
      document.getElementById('pageSizeSelect').value = String(tablePageSize);

      const pageButtons = document.getElementById('pageButtons');
      if (totalPages <= 1) {
        pageButtons.innerHTML = '';
        return;
      }
      const candidates = new Set([1, totalPages, currentTablePage - 1, currentTablePage, currentTablePage + 1]);
      const pages = [...candidates].filter(page => page >= 1 && page <= totalPages).sort((a, b) => a - b);
      const controls = [];
      controls.push(`<button type="button" data-page-action="prev" ${currentTablePage === 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold text-[#1c294a] bg-white disabled:opacity-40 disabled:cursor-not-allowed hover:border-[#003671]">Previous</button>`);
      pages.forEach((page, index) => {
        if (index > 0 && page - pages[index - 1] > 1) controls.push('<span class="px-1 text-slate-400">…</span>');
        controls.push(`<button type="button" data-page="${page}" aria-current="${page === currentTablePage ? 'page' : 'false'}" class="min-w-8 px-2.5 py-1 rounded border text-xs font-semibold ${page === currentTablePage ? 'bg-[#003671] border-[#003671] text-white' : 'border-slate-300 bg-white text-[#1c294a] hover:border-[#003671]'}">${page}</button>`);
      });
      controls.push(`<button type="button" data-page-action="next" ${currentTablePage === totalPages ? 'disabled' : ''} class="px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold text-[#1c294a] bg-white disabled:opacity-40 disabled:cursor-not-allowed hover:border-[#003671]">Next</button>`);
      pageButtons.innerHTML = controls.join('');
    }

    function cdaCellHtml(vessel) {
      const estimate = calculateCompactDa(vessel);
      if (!estimate) return '<span class="text-slate-400">—</span>';
      if (estimate.unavailable) return `<div class="text-[11px] font-semibold text-[#b45309]">${escapeHtml(estimate.reason)}</div><div class="text-[10px] text-slate-500">Open DA details</div>`;
      const badgeClass = estimate.confidence === 'verified'
        ? 'bg-[#e6f6f1] text-[#066351] border-[#b5e3d7]'
        : estimate.confidence === 'reviewed' ? 'bg-[#edf4fb] text-[#003671] border-[#bdd4ee]' : 'bg-[#fef3c7] text-[#92400e] border-[#fde68a]';
      const title = escapeHtml([`GT ${formatNumber(estimate.inputs.gt)} · NT ${formatNumber(estimate.inputs.nrt)}`, ...estimate.warnings].join(' | '));
      return `<div title="${title}" class="space-y-1">
        <div class="font-mono font-bold text-[#066351]">${moneyUsd(estimate.total_usd)}</div>
        <div class="flex flex-wrap gap-1"><span class="px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase tracking-wide ${badgeClass}">${estimate.confidence}</span><span class="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[9px] text-slate-700">${estimate.inputs.callType === 'coastal' ? 'Coastal' : 'Foreign'}</span></div>
        <button type="button" data-cda-record="${escapeHtml(vessel.record_id)}" class="text-[10px] font-semibold text-[#003671] hover:underline">View details</button>
      </div>`;
    }

    function openCdaDetails(recordId) {
      const vessel = vessels.find(item => item.record_id === recordId);
      if (!vessel) return;
      const select = document.getElementById('daVesselSelect');
      select.value = recordId;
      updateDaVesselContext();
      document.getElementById('daReconcileMode').value = 'off';
      const estimate = calculateDaEstimate();
      if (estimate) {
        const compact = calculateCompactDa(vessel);
        if (compact?.warnings?.length) estimate.warnings = [...new Set([...estimate.warnings, ...compact.warnings])];
        renderDaEstimate(estimate);
      }
      document.querySelector('[data-tab="tab-da"]').click();
      document.getElementById('tab-da').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function vesselRowHtml(v, inOps = false, current = true, opsKey = '') {
      return `
          <tr data-record-row="${escapeHtml(v.record_id)}">
            <td class="py-2.5 px-3">
              <div class="font-semibold text-[#1c294a]">${escapeHtml(v.port_name)}</div>
              <div class="text-[11px] text-[#003671] font-mono">${escapeHtml(v.berth_no)} <span class="text-slate-500">(${escapeHtml(v.coast)})</span></div>
            </td>
            <td class="py-2.5 px-3">
              <div class="font-semibold text-[#1c294a]">${escapeHtml(v.vessel_name)}</div>
              <div class="text-[10px] text-slate-500 font-mono">ID: ${escapeHtml(v.record_id)}</div>
              ${inOps && !current ? '<span class="mt-1 inline-block text-[10px] font-semibold text-[#b45309]">Last known position · no current feed match</span>' : ''}
            </td>
            <td class="py-2.5 px-3">${statusBadgeHtml(v.vessel_status)}</td>
            <td class="py-2.5 px-3">
              <div class="font-medium text-slate-800">${escapeHtml(v.cargo_name)}</div>
              <div class="text-[11px] text-slate-500">${escapeHtml(v.cargo_category)}</div>
              ${v.position_confidence ? `<div class="mt-1 inline-flex px-1.5 py-0.5 rounded border border-amber-300 bg-amber-50 text-[9px] font-semibold uppercase tracking-wide text-amber-800">${escapeHtml(v.position_confidence)}</div>` : ''}
            </td>
            <td class="py-2.5 px-3 text-right font-mono font-semibold text-[#1c294a]">${v.quantity_mt == null ? '—' : formatNumber(v.quantity_mt)}</td>
            <td class="py-2.5 px-3 text-right font-mono text-slate-700">${v.balance_mt == null ? '—' : formatNumber(v.balance_mt)}</td>
            <td class="py-2.5 px-3">
              <span class="px-2 py-0.5 rounded text-[11px] font-semibold ${String(v.operation || '').includes('Loading') ? 'bg-indigo-50 text-indigo-800 border border-indigo-200' : 'bg-teal-50 text-teal-800 border border-teal-200'}">
                ${escapeHtml(v.operation)}
              </span>
            </td>
            <td class="py-2.5 px-3 text-right font-mono text-slate-700">
              <div>${v.draft_m == null ? '—' : Number(v.draft_m).toFixed(2) + 'm'}</div>
              <div class="text-[10px] text-slate-500">LOA ${v.loa_m == null ? '—' : Number(v.loa_m).toFixed(0) + 'm'}</div>
            </td>
            <td class="py-2.5 px-3">
              <div class="text-slate-800 truncate max-w-[170px]" title="${escapeHtml(v.shipper_receiver)}">${escapeHtml(v.shipper_receiver)}</div>
              <div class="text-[11px] text-slate-500">Agent: ${escapeHtml(v.agent)}</div>
            </td>
            <td class="py-2.5 px-3 min-w-[190px] font-mono text-[12px] leading-5">
              ${v.vessel_status === 'Sailed'
                ? `<div class="font-semibold text-[#1c294a]">Sailed: ${escapeHtml(v.sailed_at || v.etc_etd)}</div><div class="font-medium text-slate-600">Last berth: ${escapeHtml(v.berth_no)}</div>`
                : v.vessel_status === 'Expected Vessel' && v.eta
                  ? `<div class="font-semibold text-[#1c294a]">ETA: ${escapeHtml(v.eta)}</div>`
                  : `<div class="font-semibold text-[#1c294a]">ETB: ${escapeHtml(v.berthing_date || '—')}</div><div class="font-medium text-slate-600">ETC: ${escapeHtml(v.etc_etd || '—')}</div>`}
            </td>
            <td class="py-2.5 px-3 min-w-[145px]">${current ? cdaCellHtml(v) : '<span class="text-slate-400">—</span>'}</td>
            <td class="py-2.5 px-3">
              ${v.source_retrieved_at ? `<div class="text-[10px] text-slate-500 mb-1" title="${escapeHtml(v.freshness_status || '')}">Checked ${escapeHtml(new Date(v.source_retrieved_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }))} IST</div>` : ''}
              ${v.source_type === 'official-authority' && v.source_report_date ? `<div class="text-[10px] text-slate-500 mb-1">Report: ${escapeHtml(v.source_report_date)}</div>` : ''}
              ${String(v.source_type || '').startsWith('third-party') ? `<div class="text-[10px] font-semibold text-[#b45309] mb-1">${escapeHtml(v.source_name)} · ${escapeHtml(v.source_report_date || 'date unavailable')}</div>` : ''}
              <a href="${/^https:\/\//i.test(String(v.source_url || '')) ? escapeHtml(v.source_url) : '#'}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 text-[#003671] hover:underline font-semibold">
                <span>Report</span>
                <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            </td>
            <td class="py-2.5 px-3">
              <button type="button" data-ops-record="${escapeHtml(v.record_id)}" data-ops-key="${escapeHtml(opsKey || OpsList.identity(v))}" data-ops-action="${inOps ? 'remove' : 'toggle'}" class="px-2.5 py-1.5 rounded border text-[11px] font-semibold whitespace-nowrap ${inOps || isOpsSelected(v) ? 'border-[#DB2F34] text-[#DB2F34] bg-red-50 hover:bg-red-100' : 'border-[#003671] text-[#003671] bg-white hover:bg-[#edf4fb]'}">${inOps ? 'Remove' : isOpsSelected(v) ? 'In Ops ✓' : '+ Add to Ops'}</button>
            </td>
          </tr>
      `;
    }

    const PULSE_PORTS = [
      ['Paradip Port', 'Paradip'], ['Mundra Port', 'Mundra'], ['Krishnapatnam Port', 'Krishnapatnam'],
      ['Dhamra Port', 'Dhamra'], ['Deendayal Port (Kandla / Tuna)', 'Kandla / Tuna'], ['Hazira Port', 'Hazira'],
      ['Dahej Port', 'Dahej'], ['Haldia Port (SMPK)', 'Haldia'], ['Mormugao Port', 'Mormugao'],
      ['Kamarajar Port (Ennore)', 'Kamarajar'], ['Chennai Port', 'Chennai'], ['Gangavaram Port', 'Gangavaram'],
      ['Kakinada Port', 'Kakinada'], ['Karaikal Port', 'Karaikal'], ['Pipavav Port', 'Pipavav'],
      ['JSW Dharamtar Port', 'Dharamtar'], ['New Mangalore Port', 'Mangalore'], ['Visakhapatnam Port', 'Visakhapatnam'],
      ['V.O. Chidambaranar Port (Tuticorin)', 'Tuticorin'], ['Mumbai Port', 'Mumbai'], ['Gopalpur Port', 'Gopalpur']
    ];

    function renderPortPulseRibbon() {
      const ribbon = document.getElementById('portPulseRibbon');
      if (!ribbon) return;
      const selectedPort = document.getElementById('filterPort')?.value || 'ALL';
      const statusMap = new Map((officialSourceStatus?.ports || []).map(p => [p.port_name, p]));
      const totalActive = vessels.filter(v => v.vessel_status !== 'Sailed').length;
      const pills = [
        `<button type="button" data-pulse-port="ALL" aria-pressed="${selectedPort === 'ALL'}" class="hrp-port-pill ${selectedPort === 'ALL' ? 'active' : ''}"><span>All Ports</span><span class="hrp-port-pill-count">${totalActive}</span></button>`
      ];
      PULSE_PORTS.forEach(([fullName, shortName]) => {
        const count = vessels.filter(v => v.port_name === fullName && v.vessel_status !== 'Sailed').length;
        const st = statusMap.get(fullName);
        const stateClass = !st ? 'unknown'
          : (st.refresh_adapter_status === 'active' && st.status === 'loaded') ? 'good'
          : ['source_unavailable', 'source-unavailable', 'error', 'failed'].includes(st.status) ? 'warn'
          : count > 0 ? 'warn' : 'unknown';
        const isActive = selectedPort === fullName;
        pills.push(`<button type="button" data-pulse-port="${escapeHtml(fullName)}" aria-pressed="${isActive}" class="hrp-port-pill ${isActive ? 'active' : ''}" title="${escapeHtml(fullName)} — ${count} active vessels"><span class="hrp-port-dot ${stateClass}"></span><span>${escapeHtml(shortName)}</span><span class="hrp-port-pill-count">${count}</span></button>`);
      });
      ribbon.innerHTML = pills.join('');
    }

    let activeDrawerRecordId = null;

    function closeVesselDrawer() {
      const drawer = document.getElementById('vesselDetailDrawer');
      if (drawer) drawer.hidden = true;
      activeDrawerRecordId = null;
    }

    function openVesselDrawer(recordId) {
      const v = vessels.find(item => item.record_id === recordId);
      const drawer = document.getElementById('vesselDetailDrawer');
      if (!v || !drawer) return;
      activeDrawerRecordId = recordId;
      document.getElementById('drawerPortMeta').textContent = `${v.port_name} · ${v.berth_no || 'Berth TBD'} (${v.coast || 'India'})`;
      document.getElementById('drawerVesselName').textContent = v.vessel_name || 'Vessel';
      document.getElementById('drawerBadges').innerHTML = `${statusBadgeHtml(v.vessel_status)} <span class="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700">${escapeHtml(v.operation || 'Operation n/a')}</span>`;
      const estimate = calculateCompactDa(v);
      const daBox = estimate && !estimate.unavailable
        ? `<div class="p-3 rounded border border-[#bdd4ee] bg-[#edf4fb] flex items-center justify-between gap-3"><div><span class="text-[10px] font-bold uppercase tracking-wider text-[#003671] block">Estimated Vessel Call DA</span><strong class="text-base font-mono text-[#1c294a]">${moneyUsd(estimate.total_usd)}</strong> <span class="text-[11px] text-slate-600">(${escapeHtml(estimate.confidence)})</span></div><span class="text-[11px] text-slate-600">GT ${formatNumber(estimate.inputs.gt)}</span></div>`
        : `<div class="p-3 rounded border border-slate-200 bg-slate-50 text-xs text-slate-600">${escapeHtml(estimate?.reason || 'Open DA calculator for full port tariff assessment.')}</div>`;
      document.getElementById('drawerBody').innerHTML = `
        ${daBox}
        <div class="hrp-drawer-grid">
          <div class="hrp-drawer-stat"><span>Cargo / Commodity</span><strong>${escapeHtml(v.cargo_name || '—')}</strong></div>
          <div class="hrp-drawer-stat"><span>Category</span><strong>${escapeHtml(v.cargo_category || '—')}</strong></div>
          <div class="hrp-drawer-stat"><span>Quantity (MT)</span><strong class="font-mono">${v.quantity_mt == null ? '—' : formatNumber(v.quantity_mt)}</strong></div>
          <div class="hrp-drawer-stat"><span>Balance (MT)</span><strong class="font-mono">${v.balance_mt == null ? '—' : formatNumber(v.balance_mt)}</strong></div>
          <div class="hrp-drawer-stat"><span>Draft / LOA</span><strong class="font-mono">${v.draft_m == null ? '—' : Number(v.draft_m).toFixed(2) + 'm'} / ${v.loa_m == null ? '—' : Number(v.loa_m).toFixed(0) + 'm'}</strong></div>
          <div class="hrp-drawer-stat"><span>Berth / Schedule</span><strong class="font-mono">${escapeHtml(v.berthing_date || v.eta || v.etc_etd || '—')}</strong></div>
          <div class="hrp-drawer-stat"><span>Shipper / Receiver</span><strong>${escapeHtml(v.shipper_receiver || 'Not published')}</strong></div>
          <div class="hrp-drawer-stat"><span>Agent</span><strong>${escapeHtml(v.agent || 'Not published')}</strong></div>
        </div>
        <div class="p-3 rounded border border-slate-200 bg-slate-50 text-xs space-y-1">
          <div class="font-bold text-[#1c294a]">Source Provenance</div>
          <div class="text-slate-600">${escapeHtml(v.source_name || v.evidence_type || 'Official Feed')} · Report date: <strong>${escapeHtml(v.source_report_date || v.report_date || 'Date unavailable')}</strong></div>
          ${v.source_retrieved_at ? `<div class="text-[11px] text-slate-500">Last checked ${escapeHtml(new Date(v.source_retrieved_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }))} IST</div>` : ''}
        </div>
      `;
      const opsBtn = document.getElementById('drawerOpsBtn');
      const inOps = isOpsSelected(v);
      opsBtn.textContent = inOps ? 'In Ops ✓ (Click to Remove)' : '+ Track in Ops';
      opsBtn.onclick = () => {
        toggleOpsVessel(recordId);
        const nowIn = isOpsSelected(v);
        opsBtn.textContent = nowIn ? 'In Ops ✓ (Click to Remove)' : '+ Track in Ops';
      };
      const srcLink = document.getElementById('drawerSourceLink');
      srcLink.href = /^https:\/\//i.test(String(v.source_url || '')) ? v.source_url : '#';
      document.getElementById('drawerDaBtn').onclick = () => {
        closeVesselDrawer();
        openCdaDetails(recordId);
      };
      drawer.hidden = false;
    }

    function renderDashboard(options = {}) {
      if (!options.preservePage) currentTablePage = 1;
      renderPortPulseRibbon();
      const baseList = getBaseFilteredVessels();
      updateOperationalFilterUi(baseList);
      const list = getFilteredVessels();
      const totalPages = Math.max(1, Math.ceil(list.length / tablePageSize));
      currentTablePage = Math.min(Math.max(1, currentTablePage), totalPages);
      const pageStart = (currentTablePage - 1) * tablePageSize;
      const pageList = list.slice(pageStart, pageStart + tablePageSize);
      const activeKpiList = list.filter(v => v.vessel_status !== 'Sailed');
      const analyticsList = activeKpiList.filter(v => v.analytics_eligible !== false);

      // Update KPIs
      const workingCount = activeKpiList.filter(v => v.vessel_status === 'Working at Berth').length;
      const totalTonnage = analyticsList.reduce((acc, v) => acc + (Number(v.quantity_mt) || 0), 0);
      const totalBalance = analyticsList.reduce((acc, v) => acc + (Number(v.balance_mt) || 0), 0);

      const coalVessels = analyticsList.filter(v => v.cargo_category.includes('Coal'));
      const coalTonnage = coalVessels.reduce((acc, v) => acc + (Number(v.quantity_mt) || 0), 0);
      const otherTonnage = totalTonnage - coalTonnage;
      const otherCount = analyticsList.length - coalVessels.length;

      document.getElementById('kpiTotalVessels').textContent = activeKpiList.length;
      document.getElementById('kpiWorkingSub').textContent = workingCount + ' Working at Berth';
      document.getElementById('kpiTotalTonnage').textContent = formatNumber(totalTonnage);
      document.getElementById('kpiBalanceSub').textContent = 'Balance to handle: ' + formatNumber(totalBalance) + ' MT';
      document.getElementById('kpiCoalTonnage').textContent = formatNumber(coalTonnage);
      document.getElementById('kpiCoalVesselsSub').textContent = coalVessels.length + ' coal vessels in selection';
      document.getElementById('kpiOtherBulkTonnage').textContent = formatNumber(otherTonnage);
      document.getElementById('kpiOtherVesselsSub').textContent = otherCount + ' non-coal cargo vessels in selection';
      document.getElementById('csvCountBadge').textContent = list.length;
      document.getElementById('tableShowingCount').textContent = list.length;


      // Render Table
      const tbody = document.getElementById('vesselTableBody');
      if (list.length === 0) {
        const tomorrow = addDaysYmd(getScheduleReferenceDate(), 1);
        const selectedPort = document.getElementById('filterPort').value;
        const selectedCoast = document.getElementById('filterCoast').value;
        const portCoast = vessels.find(v => v.port_name === selectedPort)?.coast;
        const emptyMessage = activeOperationalFilter === 'next'
          ? `No vessel is lined up after ${formatScheduleDate(tomorrow)} in this schedule snapshot.`
          : selectedPort !== 'ALL' && selectedCoast !== 'ALL' && portCoast && portCoast !== selectedCoast
            ? `${escapeHtml(selectedPort)} is on the ${escapeHtml(portCoast)}, while the Coastline filter is set to ${escapeHtml(selectedCoast)}. Change Coastline or click Reset Filters.`
          : selectedPort === 'Mumbai Port'
            ? 'No confirmed dry-bulk Mumbai vessels in the current Indira Dock berth report. Princess/Victoria Dock coverage is under review; tanker cargo is excluded.'
          : 'No dry bulk vessels match the current filter criteria. Click "Reset Filters" to view all records.';
        tbody.innerHTML = `<tr><td colspan="13" class="py-10 text-center text-sm font-medium text-slate-600">${emptyMessage}</td></tr>`;
      } else {
        tbody.innerHTML = pageList.map(v => vesselRowHtml(v)).join('');
      }

      renderPaginationControls(list.length, totalPages);

      updateCharts(activeKpiList);
      renderPortCards();
      renderOps();
    }


    function updateCharts(list) {
      const portNames = [
        "Paradip Port", "Mundra Port", "Krishnapatnam Port", "Dhamra Port",
        "Deendayal Port (Kandla / Tuna)", "Hazira Port", "Dahej Port",
        "Haldia Port (SMPK)", "Mormugao Port", "Kamarajar Port (Ennore)",
        "Chennai Port", "Gangavaram Port", "Kakinada Port", "Karaikal Port",
        "Pipavav Port", "JSW Dharamtar Port", "New Mangalore Port",
        "Visakhapatnam Port", "V.O. Chidambaranar Port (Tuticorin)",
        "Mumbai Port", "Gopalpur Port"
      ];
      const shortNames = [
        'Paradip', 'Mundra', 'Krishnapatnam', 'Dhamra', 'Kandla/Tuna', 'Hazira', 'Dahej',
        'Haldia', 'Mormugao', 'Kamarajar', 'Chennai', 'Gangavaram', 'Kakinada', 'Karaikal',
        'Pipavav', 'Dharamtar', 'Mangalore', 'Visakhapatnam', 'Tuticorin', 'Mumbai', 'Gopalpur'
      ];
      const darkChart = false;
      const slateIndigoChart = false;
      const groups = [
        { key: 'working', label: 'Working at berth', color: '#003671', matches: v => v.vessel_status === 'Working at Berth' },
        { key: 'waiting', label: 'Waiting at anchorage', color: '#DB2F34', matches: v => v.vessel_status === 'Waiting at Anchorage' },
        { key: 'expected', label: 'Expected / scheduled', color: '#5A89BC', matches: v => ['Expected Vessel', 'Scheduled Berthing Today'].includes(v.vessel_status) },
        { key: 'sailed', label: 'Sailed', color: '#7B899A', matches: v => v.vessel_status === 'Sailed' }
      ];
      const portSeries = portNames.map((name, index) => {
        const rows = list.filter(v => v.port_name === name);
        const segments = groups.map(group => ({ ...group, value: rows.filter(group.matches)
          .length }));
        return { name, shortName: shortNames[index], rows, segments, total: segments.reduce((sum, segment) => sum + segment.value, 0) };
      });
      const maxValue = Math.max(1, ...portSeries.map(port => port.total));
      const portsWithVessels = portSeries.filter(port => port.rows.length).length;
      document.getElementById('portChartLegend').innerHTML = groups.map(group =>
        `<span class="inline-flex items-center gap-1.5"><span class="inline-block w-3 h-3 rounded-sm" style="background:${group.color}"></span>${group.label}</span>`).join('');
      document.getElementById('portChartCoverage').textContent =
        `${portsWithVessels} of ${portNames.length} ports have vessel records in this selection. Counts match the filtered table, including any Other Port Traffic records in the selection.`;
      document.getElementById('portChartAccessibleSummary').textContent = portSeries.map(port =>
        `${port.name}: ${port.total} vessels; ${port.segments.map(segment => `${segment.value} ${segment.label}`).join(', ')}`
      ).join('. ');
      const chartText = '#1c294a';
      const chartGrid = 'rgba(0, 54, 113, 0.12)';
      const portCanvas = document.getElementById('portChart');
      if (portChartInstance) portChartInstance.destroy();
      portChartInstance = new Chart(portCanvas.getContext('2d'), {
        type: 'bar',
        data: {
          labels: portSeries.map(port => port.shortName),
          datasets: groups.map(group => ({
            label: group.label,
            data: portSeries.map(port => port.segments.find(segment => segment.key === group.key).value),
            backgroundColor: group.color,
            borderWidth: 0,
            categoryPercentage: 0.82,
            barPercentage: 0.86
          }))
        },
        plugins: [{
          id: 'portColumnTotals',
          afterDatasetsDraw(chart) {
            const ctx = chart.ctx;
            ctx.save();
            ctx.fillStyle = chartText;
            ctx.font = '600 11px sans-serif';
            ctx.textAlign = 'center';
            portSeries.forEach((port, index) => {
              const x = chart.getDatasetMeta(0).data[index]?.x;
              if (x === undefined) return;
              const y = Math.max(chart.chartArea.top + 12, chart.scales.y.getPixelForValue(port.total) - 7);
              ctx.fillText(String(port.total), x, y);
            });
            ctx.restore();
          }
        }],
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          layout: { padding: { top: 18 } },
          scales: {
            x: { stacked: true, grid: { display: false }, ticks: { color: chartText, autoSkip: false, minRotation: 50, maxRotation: 50, font: { size: 11 } } },
            y: { stacked: true, beginAtZero: true, suggestedMax: Math.ceil(maxValue * 1.15) + 1,
              ticks: { color: chartText, precision: 0 }, grid: { color: chartGrid }, title: { display: true, text: 'Vessels', color: chartText } }
          },
          plugins: {
            legend: { display: false },
            tooltip: { callbacks: {
              title: items => portSeries[items[0]?.dataIndex]?.name || '',
              footer: items => `Total: ${portSeries[items[0]?.dataIndex]?.total ?? 0} vessels`
            } }
          }
        }
      });

      const categories = [
        "Thermal / Steam Coal",
        "Coking / PCI Coal",
        "Iron Ore & Pellets",
        "Fertilizers & Agri Bulk",
        "Limestone, Petcoke & Minerals"
      ];
      const catTotals = categories.map(c =>
        list.filter(v => v.cargo_category === c).reduce((s, v) => s + (Number(v.quantity_mt) || 0), 0)
      );

      const ctxComm = document.getElementById('commodityChart').getContext('2d');
      if (commodityChartInstance) commodityChartInstance.destroy();
      commodityChartInstance = new Chart(ctxComm, {
        type: 'doughnut',
        data: {
          labels: categories,
          datasets: [{
            data: catTotals,
            backgroundColor: ['#003671', '#DB2F34', '#5A89BC', '#087F68', '#7B899A'],
            borderColor: '#ffffff',
            borderWidth: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'right',
              labels: { color: '#1c294a', font: { size: 11 }, boxWidth: 12 }
            }
          }
        }
      });
    }

    function renderPortCards() {
      const grid = document.getElementById('portCardsGrid');
      if (!grid) return;
      const portMeta = [
        {
          name: "Paradip Port",
          state: "Odisha (East Coast)",
          authority: "Paradip Port Authority (PPA)",
          berths: "CB-1, CB-2, NIOB, EQ-2, EQ-3, CQ-3, KICT, PICT, FB-2",
          portalUrl: "https://paradipport.gov.in/traffic/",
          reportUrl: "https://www.paradipport.gov.in/uploads/2026/10/dtr2910.pdf"
        },
        {
          name: "Mundra Port",
          state: "Gujarat (West Coast)",
          authority: "Adani Ports & SEZ Ltd (APSEZ)",
          berths: "West Basin WP-1 to WP-4, Jetties 9, 10, 11",
          portalUrl: "https://www.adaniports.com/ports-and-terminals/mundra-port/vesselschedule",
          reportUrl: "https://www.voceanship.com/country/india/vessel-schedule-line-up/mundra-port-india"
        },
        {
          name: "Krishnapatnam Port",
          state: "Andhra Pradesh (East Coast)",
          authority: "Adani Krishnapatnam Port Ltd (AKPPL)",
          berths: "North Berths N1, N2, N3, N4, N6, N7, N8",
          portalUrl: "https://www.adaniports.com/ports-and-terminals/krishnapatnam-port",
          reportUrl: "https://www.adaniports.com/ports-and-terminals/krishnapatnam-port/vesselschedule"
        },
        {
          name: "Dhamra Port",
          state: "Odisha (East Coast)",
          authority: "Adani Dhamra Port Company Ltd (DPCL)",
          berths: "Bulk Berths BB1, BB2, BB3, BB3A, BB4, B3AS",
          portalUrl: "https://www.adaniports.com/ports-and-terminals/dhamra-port/vesselschedule",
          reportUrl: "https://www.voceanship.com/country/india/vessel-schedule-line-up/dhamra-port"
        },
        {
          name: "Deendayal Port (Kandla / Tuna)",
          state: "Gujarat (West Coast)",
          authority: "Deendayal Port Authority & Adani Tuna Terminal",
          berths: "Tuna Bulk Berths CJ01, CJ02, CJ03, CJ04 & Kandla Cargo Berths",
          portalUrl: "https://www.deendayalport.gov.in/berthing-status",
          reportUrl: "https://www.adaniports.com/ports-and-terminals/tuna-terminal/vesselschedule"
        },
        {
          name: "Hazira Port",
          state: "Gujarat (West Coast)",
          authority: "Adani Hazira Port Ltd (AHPL)",
          berths: "Multipurpose Bulk Berths MP01, MP02, Dry Cargo Anchorage",
          portalUrl: "https://www.adaniports.com/ports-and-terminals/hazira-port/vesselschedule",
          reportUrl: "https://www.adaniports.com/-/media/Project/Ports/PortsAndTerminals/Hazira-port-Documents/Berthing-Report/Vessel-Schedule.pdf"
        },
        {
          name: "Dahej Port",
          state: "Gujarat (West Coast)",
          authority: "Adani Petronet (Dahej) Port Ltd",
          berths: "Deep-Draft Dry Bulk Berths D01 & D02",
          portalUrl: "https://www.adaniports.com/ports-and-terminals/dahej-port",
          reportUrl: "https://www.adaniports.com/ports-and-terminals/dahej-port/vesselschedule"
        },
        {
          name: "Haldia Port (SMPK)",
          state: "West Bengal (East Coast)",
          authority: "Syama Prasad Mookerjee Port (Haldia Dock Complex)",
          berths: "Berths 1, 4 (Old 4A), 5, 9 (Old 8), 13, 14",
          portalUrl: "https://smportkolkata.shipping.gov.in/smpk/hld/en/berth-position/",
          reportUrl: "https://www.voceanship.com/country/india/vessel-schedule-line-up/haldia-port"
        },
        {
          name: "Mormugao Port",
          state: "Goa (West Coast)",
          authority: "Mormugao Port Authority (MPA)",
          berths: "Berth No. 6, Berth No. 7, Mooring Dolphins 1-2",
          portalUrl: "https://mptgoa.gov.in/business/port-operation",
          reportUrl: "https://mptgoa.gov.in/business/port-operation"
        },
        {
          name: "Kamarajar Port (Ennore)",
          state: "Tamil Nadu (East Coast)",
          authority: "Kamarajar Port Limited (KPL)",
          berths: "CB1, CB2, ECTPL Coal Terminal",
          portalUrl: "https://www.adaniports.com/ports-and-terminals/ennore-terminal/vesselschedule",
          reportUrl: "https://www.adaniports.com/ports-and-terminals/ennore-terminal/vesselschedule"
        },
        {
          name: "Chennai Port",
          state: "Tamil Nadu (East Coast)",
          authority: "Chennai Port Authority (ChPA)",
          berths: "Jawahar Dock (JD1–JD6), South Quay (SQ1), West Quay",
          portalUrl: "https://www.chennaiport.gov.in/vessel-at-berth",
          reportUrl: "https://www.chennaiport.gov.in/api/static/default/vessel_report/pos.pdf"
        },
        {
          name: "Gangavaram Port",
          state: "Andhra Pradesh (East Coast)",
          authority: "Adani Gangavaram Port Limited (AGPL)",
          berths: "Deep-Water Berths B1–B9 (Super Cape Capable)",
          portalUrl: "https://www.adaniports.com/ports-and-terminals/gangavaram-port/vesselschedule",
          reportUrl: "https://www.voceanship.com/country/india/vessel-schedule-line-up/gangavaram-port"
        },
        {
          name: "Kakinada Port",
          state: "Andhra Pradesh (East Coast)",
          authority: "Kakinada Deep Water Port (KDWP)",
          berths: "Deep Water Bulk Berths 1–4 (Coal, Urea, Alumina, NPK)",
          portalUrl: "https://www.voceanship.com/country/india/vessel-schedule-line-up/kakinada-port",
          reportUrl: "https://www.voceanship.com/country/india/vessel-schedule-line-up/kakinada-port"
        },
        {
          name: "Karaikal Port",
          state: "Puducherry (East Coast)",
          authority: "Adani Karaikal Port Pvt Ltd (KPPL)",
          berths: "Mechanized Bulk Berths I, II, III, IV, IX",
          portalUrl: "https://www.adaniports.com/ports-and-terminals/karaikal-port",
          reportUrl: "https://www.adaniports.com/ports-and-terminals/karaikal-port/vesselschedule"
        },
        {
          name: "Pipavav Port",
          state: "Gujarat (West Coast)",
          authority: "APM Terminals Pipavav (GPPL)",
          berths: "Bulk Berths GP-1, GP-2 & UTCL Cement Jetty",
          portalUrl: "https://www.voceanship.com/country/india/vessel-schedule-line-up/pipavav-port",
          reportUrl: "https://www.voceanship.com/country/india/vessel-schedule-line-up/pipavav-port"
        },
        {
          name: "JSW Dharamtar Port",
          state: "Maharashtra (West Coast)",
          authority: "JSW Infrastructure (Dolvi Bulk Terminal)",
          berths: "Anchor Points D/3, J/3, C/2 & Dolvi Bulk Jetty",
          portalUrl: "https://www.voceanship.com/country/india/vessel-schedule-line-up/dharamtar-port",
          reportUrl: "https://www.voceanship.com/country/india/vessel-schedule-line-up/dharamtar-port"
        },
        {
          name: "New Mangalore Port",
          state: "Karnataka (West Coast)",
          authority: "New Mangalore Port Authority (NMPA)",
          berths: "Bulk Berths 5, 8, 14 & Mechanized Iron Ore/Coal Berths",
          portalUrl: "https://newmangaloreport.gov.in/daily-vessel-position",
          reportUrl: "https://newmangaloreport.gov.in/sites/default/files/dailyvessel/21-09-2026_0.pdf"
        },
        {
          name: "Visakhapatnam Port",
          state: "Andhra Pradesh (East Coast)",
          authority: "Visakhapatnam Port Authority (VPA)",
          berths: "Inner Harbour EQ-1 to EQ-10, WQ-1 to WQ-5, Outer Harbour OSTT",
          portalUrl: "https://vizagport.com/Template/navigateTemplate/gnt/QmVydGhz",
          reportUrl: "https://vpt.shipping.gov.in/admin_assets/uploads/1793500731_Berthing_Programme_Working__Expected_Vessels_85.pdf"
        },
        {
          name: "V.O. Chidambaranar Port (Tuticorin)",
          state: "Tamil Nadu (East Coast)",
          authority: "V.O. Chidambaranar Port Authority (VOCPA)",
          berths: "Coal Jetties I & II, Berth I–IX, North Cargo Berth",
          portalUrl: "https://www.vocport.gov.in/operations/vessel-position",
          reportUrl: "https://www.vocport.gov.in/DailyVesselPosition.aspx"
        },
        {
          name: "Mumbai Port",
          state: "Maharashtra (West Coast)",
          authority: "Mumbai Port Authority (MbPA)",
          berths: "Indira Dock and Princess & Victoria Docks",
          portalUrl: "https://mumbaiport.gov.in/show_content.php?lang=1&level=1&ls_id=93&lid=93",
          reportUrl: "https://www.mumbaiport.gov.in/showfile.php?lang=1&level=2&ls_id=959&lid=728"
        },
        {
          name: "Gopalpur Port",
          state: "Odisha (East Coast)",
          authority: "Adani Gopalpur Port",
          berths: "Dry-bulk Berths B1–B3B",
          portalUrl: "https://www.adaniports.com/ports-and-terminals/gopalpur-port",
          reportUrl: "https://www.adaniports.com/ports-and-terminals/gopalpur-port/vesselschedule"
        }
      ];

      portMeta.forEach(port => {
        const registered = sourceRegistry.ports?.find(item => item.port_name === port.name);
        if (!registered) return;
        port.portalUrl = registered.primary_url;
        port.reportUrl = registered.document_url || (registered.source_type === 'official-authority'
          ? registered.primary_url : registered.terminal_url || registered.primary_url);
        port.sourceType = registered.source_type;
        port.sourceLimitation = registered.limitation || '';
      });

      grid.innerHTML = portMeta.map(p => {
        const matching = vessels.filter(v => p.name.includes(v.port_name) || v.port_name.includes(p.name));
        const totalMt = matching.reduce((s, v) => s + (Number(v.quantity_mt) || 0), 0);
        const currentOfficialFeeds = additionalOfficialFeeds.flatMap(feed => feed.sources || []).filter(feed => feed.port_name === p.name);
        const sourceFeeds = [
          ...(currentOfficialFeeds.length ? currentOfficialFeeds : (officialSourceStatus.feeds || []).filter(feed => feed.port_name === p.name && !String(feed.source_type || '').startsWith('third-party'))),
          ...(thirdPartyFeedMeta?.sources || []).filter(feed => feed.port_name === p.name)
        ];
        const feedDetails = sourceFeeds.map(feed => {
          const isThirdParty = String(feed.source_type || '').startsWith('third-party');
          const label = isThirdParty ? `V-Ocean ${feed.source_scope || ''}` : String(feed.source_type || 'Official source').replaceAll('-', ' ');
          const result = isThirdParty ? `${feed.decision || feed.status}: ${feed.accepted_count || 0} added, ${feed.duplicate_count || 0} matched, ${feed.rejected_count || 0} rejected` : `${feed.status || 'unknown'} · ${feed.record_count ?? '?'} source rows`;
          const checkedAt = feed.last_attempt || feed.retrieved_at;
          const checked = checkedAt ? new Date(checkedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST' : 'check time unavailable';
          const lastSuccess = feed.status === 'source_unavailable' && feed.last_successful_check ? ` · last successful check ${escapeHtml(new Date(feed.last_successful_check).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }))} IST` : '';
          const sectionLinks = (feed.sections || []).map(section => `<div class="ml-2 mt-1"><a href="${escapeHtml(safeHttpsUrl(section.source_url))}" target="_blank" rel="noopener noreferrer" class="text-[#003671] underline">${escapeHtml(String(section.section || '').replaceAll('-', ' / '))} ↗</a> · report ${escapeHtml(section.report_date)} · ${escapeHtml(section.record_count)} dry-bulk rows${section.report_date !== istCalendarDate() ? ' · previous snapshot' : ''}</div>`).join('');
          return `<div class="py-1.5 border-t border-slate-200"><a href="${escapeHtml(safeHttpsUrl(feed.source_url))}" target="_blank" rel="noopener noreferrer" class="${isThirdParty ? 'text-[#b45309]' : 'text-[#003671]'} underline font-medium">${escapeHtml(label)} ↗</a>${feed.document_url ? ` · <a href="${escapeHtml(safeHttpsUrl(feed.document_url))}" target="_blank" rel="noopener noreferrer" class="text-[#003671] underline">Report ↗</a>` : ''}<div>${escapeHtml(result)} · report ${escapeHtml(feed.report_date || 'date unavailable')} · last attempted ${escapeHtml(checked)}${lastSuccess}</div>${feed.decision_reason || feed.note ? `<div>${escapeHtml(feed.decision_reason || feed.note)}</div>` : ''}${sectionLinks}</div>`;
        }).join('');
        const sourceState = additionalOfficialFeeds.flatMap(feed => feed.sources || []).find(source => source.port_name === p.name)
          || mormugaoFeedMeta?.sources?.find(source => source.port_name === p.name)
          || adaniFeedMeta?.sources?.find(source => source.port_name === p.name && p.name !== 'Mormugao Port')
          || officialSourceStatus.ports?.find(source => source.port_name === p.name)
          || deendayalFeedMeta?.sources?.find(source => source.port_name === p.name)
          || vocFeedMeta?.sources?.find(source => source.port_name === p.name)
          || kamarajarFeedMeta?.sources?.find(source => source.port_name === p.name)
          || adaniFeedMeta?.sources?.find(source => source.port_name === p.name)
          || supplementalFeedMeta?.sources?.find(source => source.port_name === p.name);
        const refreshStatus = officialSourceStatus.ports?.find(source => source.port_name === p.name)?.refresh_adapter_status;
        const checkAgeHours = sourceState?.last_successful_check ? (Date.now() - Date.parse(sourceState.last_successful_check)) / 3600000 : null;
        const sourceLabel = ['source-unavailable', 'source_unavailable'].includes(sourceState?.status) ? 'official refresh failed'
          : sourceState?.age_days === 1 ? 'previous-day report — positions dated'
          : sourceState?.age_days > 1 ? 'older report — positions hidden'
          : sourceState?.age_days < 0 ? 'future report date — review required'
          : checkAgeHours != null && checkAgeHours > 6 && ADANI_PORTS.has(p.name) ? 'stale official snapshot'
          : sourceState?.status === 'empty' ? 'official source loaded — no qualifying dry-bulk vessels'
          : sourceState?.status === 'partial' ? 'partial coverage'
          : sourceState?.freshness_status || sourceState?.status;
        const sourceBadge = sourceState
          ? `<span class="px-2 py-0.5 rounded border text-[10px] font-semibold ${sourceState.freshness_status === 'fresh' && sourceState.status === 'loaded' && !(checkAgeHours != null && checkAgeHours > 6 && ADANI_PORTS.has(p.name)) ? 'bg-[#e6f6f1] text-[#066351] border-[#b5e3d7]' : sourceState.status === 'partial' ? 'bg-[#edf4fb] text-[#003671] border-[#bdd4ee]' : 'bg-amber-50 text-[#92400e] border-amber-200'}" title="${escapeHtml(sourceState.note || '')}">${escapeHtml(String(sourceLabel || 'status unavailable').replaceAll('-', ' ').replaceAll('_', ' '))}</span>`
          : '';
        return `
          <div class="hrp-card p-4 flex flex-col justify-between space-y-3" style="border-top: 3px solid #003671;">
            <div>
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-sm font-bold text-[#1c294a]">${p.name}</h3>
                <div class="flex items-center gap-1.5">${sourceBadge}<span class="px-2 py-0.5 rounded text-[11px] font-mono bg-[#edf4fb] text-[#003671] font-bold">${matching.length}</span></div>
              </div>
              <p class="text-[11px] text-slate-500 mt-0.5">${p.authority} • ${p.state}</p>
              <p class="text-xs font-semibold mt-1 ${(sourceState?.source_type || p.sourceType)?.startsWith('official') ? 'text-[#066351]' : 'text-[#b45309]'}">${escapeHtml((sourceState?.source_type || p.sourceType || 'official source').replaceAll('-', ' '))}${p.sourceLimitation ? ` · ${escapeHtml(p.sourceLimitation)}` : ''}</p>
              ${refreshStatus === 'pending' ? '<p class="text-xs mt-1 text-[#b45309]">Automated vessel refresh pending for this port</p>' : ''}
              ${sourceState ? `<p class="text-xs mt-1 text-slate-500">Report: ${escapeHtml(sourceState.report_date || 'date not published')} · Last successful check: ${sourceState.last_successful_check || sourceState.retrieved_at ? escapeHtml(new Date(sourceState.last_successful_check || sourceState.retrieved_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })) + ' IST' : 'Unavailable'}${sourceState.last_attempt ? ` · Last attempt: ${escapeHtml(new Date(sourceState.last_attempt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }))} IST` : ''}${sourceState.freshness_basis ? ` · ${escapeHtml(sourceState.freshness_basis)}` : ''}</p>` : ''}
              ${sourceState?.status === 'source_unavailable' && sourceState.note ? `<p class="text-xs mt-1 text-[#b45309]">${escapeHtml(sourceState.note)}</p>` : ''}
              <div class="mt-3 text-xs text-slate-700 space-y-1">
                <div><span class="text-slate-500 font-semibold">Dry Bulk Berths:</span> ${p.berths}</div>
                <div><span class="text-slate-500 font-semibold">Tracked Volume:</span> <strong class="text-[#1c294a] font-mono">${formatNumber(totalMt)} MT</strong></div>
              </div>
              <details class="mt-3 text-xs text-slate-600"><summary class="cursor-pointer font-semibold text-[#003671]">Source checks (${sourceFeeds.length})</summary><div class="mt-1 max-h-44 overflow-y-auto">${feedDetails || 'No feed checks available'}</div></details>
            </div>
            <div class="pt-3 border-t border-slate-200 flex items-center justify-between gap-2 text-xs">
              <a href="${escapeHtml(safeHttpsUrl(p.portalUrl))}" target="_blank" rel="noopener noreferrer" class="text-[#003671] hover:underline font-semibold">Official Port Portal ↗</a>
              <a href="${escapeHtml(safeHttpsUrl(p.reportUrl))}" target="_blank" rel="noopener noreferrer" class="text-[#066351] hover:underline font-semibold">Daily Berth Line-Up ↗</a>
            </div>
          </div>
        `;
      }).join('');
    }

    function buildCsvString(dataRows) {
      const headers = [
        "record_id", "port_name", "state", "coast", "berth_no", "vessel_name",
        "vessel_status", "cargo_category", "cargo_name", "quantity_mt",
        "day_handled_mt", "balance_mt", "operation", "draft_m", "loa_m", "beam_m",
        "shipper_receiver", "agent", "arrival_date", "berthing_date", "etc_etd",
        "report_date", "source_name", "source_url", "source_type", "source_report_date", "source_retrieved_at",
        "freshness_status", "source_age_days", "fallback_reason", "analytics_eligible", "position_confidence", "provisional_reason", "calculated_da_usd", "calculated_da_inr",
        "calculated_da_confidence", "calculated_da_run_type", "calculated_da_gt", "calculated_da_nt",
        "calculated_da_tariff", "calculated_da_warnings"
      ];
      const escapeCell = CsvSafe.cell;
      const lines = [headers.join(',')];
      dataRows.forEach(r => {
        const cda = calculateCompactDa(r);
        const enriched = cda && !cda.unavailable ? {
          ...r,
          calculated_da_usd: cda.total_usd.toFixed(2), calculated_da_inr: cda.total_inr.toFixed(2),
          calculated_da_confidence: cda.confidence, calculated_da_run_type: cda.inputs.callType,
          calculated_da_gt: cda.inputs.gt, calculated_da_nt: cda.inputs.nrt,
          calculated_da_tariff: cda.profile?.label || '', calculated_da_warnings: cda.warnings.join(' | ')
        } : r;
        lines.push(headers.map(h => escapeCell(enriched[h])).join(','));
      });
      return lines.join('\n');
    }

    function triggerCsvDownload(dataRows, filename) {
      const csvContent = buildCsvString(dataRows);
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Downloaded ' + filename + ' (' + dataRows.length + ' dry bulk records)');
    }

    function appendSyncLog(msg, statusType) {
      const container = document.getElementById('syncLogContainer');
      if (!container) return;
      const now = new Date();
      const istStr = now.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false });
      const color = statusType === 'success' ? 'text-[#066351] font-semibold' : 'text-[#003671]';
      const div = document.createElement('div');
      div.className = 'border-b border-slate-200 pb-1.5';
      div.innerHTML = `<span class="text-slate-500">[${istStr} IST]</span> <span class="${color}">${msg}</span>`;
      container.prepend(div);
    }

    function renderPortRefreshStatus() {
      const body = document.getElementById('portRefreshRows');
      const summary = document.getElementById('portRefreshSummary');
      if (!body || !summary) return;
      const ports = sourceRegistry.ports || [];
      const statuses = new Map((officialSourceStatus.ports || []).map(item => [item.port_name, item]));
      if (!ports.length) {
        body.innerHTML = '<tr><td colspan="6">Source registry unavailable.</td></tr>';
        summary.textContent = 'Source registry unavailable';
        return;
      }
      const now = Date.now();
      const timeLabel = value => {
        const ms = typeof value === 'number' && Number.isFinite(value) ? value : PortRefreshStatus.parseCheckTime(value);
        return ms === null ? 'Not recorded' : new Date(ms).toLocaleString('en-IN', {
          timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false
        }) + ' IST';
      };
      const badge = state => {
        const color = state.kind === 'failed' ? 'bg-red-50 text-[#b91c1c] border-red-200'
          : state.kind === 'good' ? 'bg-[#e6f6f1] text-[#066351] border-[#b5e3d7]'
          : state.kind === 'warning' ? 'bg-amber-50 text-[#92400e] border-amber-200'
          : 'bg-slate-100 text-slate-600 border-slate-200';
        return `<span data-kind="${escapeHtml(state.kind)}" class="refresh-status-badge inline-block whitespace-nowrap rounded border px-2 py-0.5 font-semibold ${color}">${escapeHtml(state.label)}</span>`;
      };
      let failedPorts = 0;
      let unverifiedPorts = 0;
      const rows = [];
      ports.forEach(port => {
        const status = statuses.get(port.port_name) || {};
        const portState = PortRefreshStatus.classify(status.report_date, status.status, now);
        if (portState.kind === 'failed') failedPorts++;
        if (portState.kind === 'unknown') unverifiedPorts++;
        const feeds = (officialSourceStatus.feeds || []).filter(feed => feed.port_name === port.port_name && feed.source_url);
        const officialFeeds = feeds.filter(feed => !String(feed.source_type || '').startsWith('third-party'));
        // Older snapshots of the same authority are retained in JSON for audit, but this table shows its current feed.
        const latestByScope = new Map();
        officialFeeds.forEach(feed => {
          const scope = /adaniports\.com/i.test(feed.source_url) && port.adapter !== 'adani-html' ? 'terminal' : 'primary';
          const prior = latestByScope.get(scope);
          const time = PortRefreshStatus.parseCheckTime(feed.retrieved_at) || PortRefreshStatus.reportTime(feed.report_date) || 0;
          const priorTime = prior && (PortRefreshStatus.parseCheckTime(prior.retrieved_at) || PortRefreshStatus.reportTime(prior.report_date) || 0);
          if (!prior || time > priorTime) latestByScope.set(scope, feed);
        });
        officialFeeds.splice(0, officialFeeds.length, ...latestByScope.values());
        const thirdPartyFeeds = feeds.filter(feed => String(feed.source_type || '').startsWith('third-party'));
        if (!officialFeeds.some(feed => feed.source_url === port.primary_url)) {
          officialFeeds.unshift({ source_url: port.primary_url, source_type: port.source_type,
            report_date: officialFeeds.length ? null : status.report_date,
            retrieved_at: officialFeeds.length ? null : status.last_successful_check || status.retrieved_at,
            status: officialFeeds.length ? 'not-tracked' : status.status || 'not-tracked',
            isRegistryOnly: true });
        }
        if (port.terminal_url && !officialFeeds.some(feed => feed.source_url === port.terminal_url)) {
          officialFeeds.push({ source_url: port.terminal_url, source_type: 'official-terminal', status: 'not-tracked', isRegistryOnly: true });
        }
        const allFeeds = [...officialFeeds, ...thirdPartyFeeds];
        allFeeds.forEach((feed, index) => {
          const isThirdParty = String(feed.source_type || '').startsWith('third-party');
          const isTerminal = feed.source_url === port.terminal_url || /adaniports\.com/i.test(feed.source_url) && port.primary_url !== feed.source_url;
          const name = isThirdParty ? 'V-Ocean · third party' : isTerminal || feed.source_type === 'official-terminal' ? 'Official terminal' : 'Official authority / operator';
          const cadence = PortRefreshStatus.cadenceFor(port, feed);
          const next = PortRefreshStatus.nextCheck(cadence, now);
          const check = feed.last_attempt || feed.retrieved_at || (feed.isRegistryOnly && !officialFeeds.some(item => !item.isRegistryOnly) ? status.last_attempt || status.last_successful_check || status.retrieved_at : null)
            || (port.port_name === 'Paradip Port' && !isThirdParty ? generatedFeedMeta?.generated_at : null);
          const reportDate = feed.report_date || (feed.isRegistryOnly && !officialFeeds.some(item => !item.isRegistryOnly) ? status.report_date : null);
          const sourceState = PortRefreshStatus.classify(reportDate, feed.status, now);
          const url = /^https:\/\//i.test(feed.source_url || '') ? feed.source_url : null;
          rows.push(`<tr class="border-b border-slate-200 ${index === 0 ? 'border-t-2 border-t-slate-300' : ''}">
            <td class="font-semibold text-[#1c294a] whitespace-nowrap">${index === 0 ? escapeHtml(port.port_name) : '<span class="sr-only">' + escapeHtml(port.port_name) + '</span>'}</td>
            <td>${url ? `<a class="text-[#003671] underline hover:text-[#002956] whitespace-nowrap font-medium" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(name)} ↗</a>` : escapeHtml(name)}${feed.isRegistryOnly && !check ? '<span class="block text-[10px] text-slate-500">Configured link; no check record</span>' : ''}</td>
            <td class="whitespace-nowrap text-slate-700">${escapeHtml(reportDate || 'Not published')}</td>
            <td class="whitespace-nowrap text-slate-700">${escapeHtml(timeLabel(check))}${feed.status === 'source_unavailable' && feed.last_successful_check ? `<span class="block text-[10px] text-slate-500">Last success ${escapeHtml(timeLabel(feed.last_successful_check))}</span>` : ''}</td>
            <td class="whitespace-nowrap text-slate-700">${next === null ? 'No automatic check' : `${escapeHtml(timeLabel(next))}<span class="block text-[10px] text-slate-500">${cadence === 'hourly' ? 'Hourly :47' : 'Daily report slots'}</span>`}</td>
            <td>${badge(sourceState)}${(feed.note || port.limitation) ? `<span class="block mt-1 text-[10px] text-slate-500" title="${escapeHtml(feed.note || port.limitation)}">${escapeHtml(String(feed.note || port.limitation).slice(0, 110))}</span>` : ''}</td>
          </tr>`);
        });
      });
      body.innerHTML = rows.join('');
      const positionCounts = officialSourceStatus.summary || {};
      const positionText = positionCounts.current_positions == null ? '' : ` · ${positionCounts.current_positions} dated current · ${positionCounts.previous_day_positions || 0} previous-day · ${positionCounts.last_known_positions || 0} last-known`;
      summary.textContent = `${ports.length} ports · ${failedPorts} selected ${failedPorts === 1 ? 'report' : 'reports'} over 36h · ${unverifiedPorts} dates unverified${positionText}. Last check and report date are separate evidence.`;
    }

    async function triggerServerBerthingRefresh() {
      try {
        const headers = { Accept: 'application/json' };
        let csrf = window.parent?.hrpAccess?.csrf || window.hrpAccess?.csrf || '';
        if (!csrf) {
          const me = await fetch('/api/auth/me', { cache: 'no-store', credentials: 'same-origin' }).catch(() => null);
          if (me && me.ok) {
            const info = await me.json().catch(() => null);
            csrf = info?.csrf || '';
          }
        }
        if (csrf) headers['X-CSRF-Token'] = csrf;
        const adminToken = window.sessionStorage?.getItem('hrpAdminToken') || window.parent?.sessionStorage?.getItem('hrpAdminToken');
        if (adminToken) headers['X-Admin-Token'] = adminToken;
        const res = await fetch('/api/berthing-status/refresh?force=true', {
          method: 'POST',
          cache: 'no-store',
          credentials: 'same-origin',
          headers
        });
        if (!res.ok) return { ok: false, status: res.status };
        return { ok: true, report: await res.json().catch(() => ({})) };
      } catch (err) {
        return { ok: false, error: String(err) };
      }
    }

    async function refreshDeployedFeed(reasonLabel, options = {}) {
      const icon = document.getElementById('syncIcon');
      if (icon) icon.classList.add('animate-spin');
      const runLive = options.triggerServer !== false && /^Manual/i.test(String(reasonLabel || ''));
      if (runLive) {
        appendSyncLog(reasonLabel + ': Fetching live official port reports and updating snapshot.', 'info');
        const serverRefresh = await triggerServerBerthingRefresh();
        if (serverRefresh.ok) {
          const r = serverRefresh.report || {};
          const succeeded = r.succeeded_jobs ?? 0;
          const checked = r.official_feeds_checked ?? 0;
          appendSyncLog(`Live server refresh ${succeeded === checked ? 'completed' : 'partially completed'} (${succeeded}/${checked} feeds checked).`, succeeded === checked ? 'success' : 'info');
          for (const job of (r.jobs || []).filter(item => !item.ok)) {
            appendSyncLog(`${job.source || 'Source'} check failed: ${String(job.message || 'No error detail').slice(-180)}`, 'info');
          }
        } else {
          appendSyncLog(`Live server refresh skipped or unavailable (HTTP ${serverRefresh.status || 'network'}); checking latest deployed snapshot.`, 'info');
        }
      } else {
        appendSyncLog(reasonLabel + ': Checking the latest generated feed deployed from the official port report.', 'info');
      }
      await loadSourceRegistry();
      await loadOfficialSourceStatus();
      const loaded = await loadGeneratedData();
      const supplementalLoaded = await loadSupplementalPortData();
      const adaniLoaded = await loadAdaniPortData();
      const kamarajarLoaded = await loadKamarajarPortData();
      const deendayalLoaded = await loadDeendayalPortData();
      const vocLoaded = await loadVocPortData();
      const mormugaoLoaded = await loadMormugaoPortData();
      await loadAdditionalOfficialPorts();
      const thirdPartyLoaded = await loadThirdPartyPortData();
      await loadMetaBerthingCandidates();
      await loadRefreshBackendStatus();
      if (icon) icon.classList.remove('animate-spin');
      updateFeedStatusBanner();
      renderPortRefreshStatus();
      if (loaded) {
        appendSyncLog(`Feed loaded — Paradip report ${generatedFeedMeta.source.report_date}, ${vessels.length} vessel records across all available sources${supplementalLoaded ? '' : ' (supplemental source unavailable)'}${adaniLoaded ? '' : ' (Adani source unavailable)'}${kamarajarLoaded ? '' : ' (Kamarajar source unavailable)'}${deendayalLoaded ? '' : ' (Deendayal source unavailable)'}${vocLoaded ? '' : ' (VOC source unavailable)'}${mormugaoLoaded ? '' : ' (Mormugao source unavailable)'}${thirdPartyLoaded ? '' : ' (V-Ocean source unavailable)'}.`, 'success');
        showToast(`Loaded deployed feed for ${formatScheduleDate(generatedFeedMeta.source.report_date)}`);
        renderDashboard();
        populateDaVessels();
      } else {
        appendSyncLog(`Paradip feed check failed — only a dated recent last-known Paradip snapshot remains (${generatedFeedLoadError}).`, 'info');
        showToast('Paradip refresh failed; last known positions are labelled');
        renderDashboard();
      }
    }

    let backendRefreshMeta = null;

    async function loadRefreshBackendStatus() {
      try {
        const res = await fetch('/api/berthing-status/refresh-status', { cache: 'no-store', credentials: 'same-origin' });
        if (!res.ok) return;
        backendRefreshMeta = await res.json().catch(() => null);
        const pillText = document.getElementById('headerSyncText');
        const schedBadge = document.getElementById('schedModeBadge');
        const schedSummary = document.getElementById('schedLastRunSummary');
        const report = backendRefreshMeta?.last_report;
        if (pillText && backendRefreshMeta) {
          const modeLabel = backendRefreshMeta.scheduler_mode === 'local_background' ? 'Auto-sync hourly' : 'Cloud cron + auto-sync';
          pillText.textContent = report?.official_feeds_checked
            ? `${modeLabel} · ${report.succeeded_jobs ?? 0}/${report.official_feeds_checked} feeds`
            : `${modeLabel} · 21 ports`;
        }
        if (schedBadge && backendRefreshMeta) {
          schedBadge.textContent = backendRefreshMeta.scheduler_mode === 'local_background' ? 'Hourly Loop' : 'Cloud Cron';
        }
        if (schedSummary && report) {
          const finished = report.finished_at ? new Date(report.finished_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST' : 'recent run';
          const carried = report.carried_forward_jobs ? ` · ${report.carried_forward_jobs} cached safely` : '';
          schedSummary.textContent = `Last run ${finished}: ${report.succeeded_jobs ?? 0}/${report.official_feeds_checked ?? 0} adapters succeeded${carried}`;
        }
      } catch (e) {}
    }

    // IST clock and countdown synchronized with backend refresh telemetry.
    function updateClockAndScheduler() {
      const now = new Date();
      const utcMs = now.getTime() + (now.getTimezoneOffset() * 60000);
      const istNow = new Date(utcMs + (5.5 * 3600000));

      const hh = String(istNow.getHours()).padStart(2, '0');
      const mm = String(istNow.getMinutes()).padStart(2, '0');
      const ss = String(istNow.getSeconds()).padStart(2, '0');
      const clockEl = document.getElementById('istClockDisplay');
      if (clockEl) clockEl.textContent = `${hh}:${mm}:${ss} IST`;

      let diffSec = null;
      const nextMs = Date.parse(backendRefreshMeta?.next_check_at || '');
      if (Number.isFinite(nextMs) && nextMs > now.getTime()) {
        diffSec = Math.floor((nextMs - now.getTime()) / 1000);
      } else {
        const target = new Date(istNow.getTime());
        target.setMinutes(47, 0, 0);
        if (target <= istNow) target.setHours(target.getHours() + 1);
        diffSec = Math.max(0, Math.floor((target.getTime() - istNow.getTime()) / 1000));
      }
      const remH = Math.floor(diffSec / 3600);
      const remM = Math.floor((diffSec % 3600) / 60);
      const remS = diffSec % 60;
      const cdEl = document.getElementById('countdownDisplay');
      if (cdEl) cdEl.textContent = `${remH}h ${String(remM).padStart(2, '0')}m ${String(remS).padStart(2, '0')}s`;

      if (now.getSeconds() === 0) renderPortRefreshStatus();

    }

    // Attach all event listeners on load
    window.addEventListener('DOMContentLoaded', async () => {
      PortArchive.init();
      document.documentElement.dataset.theme = 'light';
      try { localStorage.setItem('indian_ports_theme_v1', 'light'); } catch (e) {}
      const themeSelect = document.getElementById('themeSelect');
      if (themeSelect) {
        themeSelect.value = 'light';
        themeSelect.addEventListener('change', () => {
          document.documentElement.dataset.theme = 'light';
        });
      }

      document.getElementById('portPulseRibbon')?.addEventListener('click', event => {
        const pill = event.target.closest('[data-pulse-port]');
        if (!pill) return;
        const portVal = pill.dataset.pulsePort || 'ALL';
        const filterPort = document.getElementById('filterPort');
        if (filterPort) filterPort.value = portVal;
        renderDashboard();
      });
      document.getElementById('btnOpenPortsTab')?.addEventListener('click', () => {
        document.querySelector('[data-tab="tab-ports"]')?.click();
      });
      document.getElementById('headerSyncPill')?.addEventListener('click', () => {
        document.querySelector('[data-tab="tab-scheduler"]')?.click();
      });
      document.getElementById('drawerCloseBtn')?.addEventListener('click', closeVesselDrawer);
      document.getElementById('vesselDetailDrawer')?.addEventListener('click', event => {
        if (event.target.id === 'vesselDetailDrawer') closeVesselDrawer();
      });
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && activeDrawerRecordId) closeVesselDrawer();
      });

      await loadSourceRegistry();
      await loadOfficialSourceStatus();
      await loadGeneratedData();
      await loadSupplementalPortData();
      await loadAdaniPortData();
      await loadKamarajarPortData();
      await loadDeendayalPortData();
      await loadVocPortData();
      await loadMormugaoPortData();
      await loadAdditionalOfficialPorts();
      await loadThirdPartyPortData();
      await loadMetaBerthingCandidates();
      await loadRefreshBackendStatus();
      updateFeedStatusBanner();

      // Initial logs
      appendSyncLog('Cloud reports are checked daily around 08:17 IST. Editors can request an additional check. The last dated official report remains visible when a newer one is unavailable.', 'info');
      appendSyncLog(generatedFeedMeta
        ? `Loaded generated feed from Paradip report ${generatedFeedMeta.source.report_date}.`
        : `Generated feed unavailable; loaded embedded fallback (${generatedFeedLoadError}).`, 'info');
      if (supplementalFeedMeta?.sources?.length) {
        const loadedPorts = supplementalFeedMeta.sources.filter(source => source.status === 'loaded').map(source => source.port_name);
        const warningPorts = supplementalFeedMeta.sources.filter(source => source.status !== 'loaded').map(source => source.port_name);
        appendSyncLog(`Supplemental feeds: ${loadedPorts.length ? loadedPorts.join(', ') : 'none fully loaded'}${warningPorts.length ? `; review warnings for ${warningPorts.join(', ')}` : ''}.`, loadedPorts.length ? 'success' : 'info');
      }

      renderDashboard();
      renderPortRefreshStatus();
      updateClockAndScheduler();
      setInterval(updateClockAndScheduler, 1000);
      // Automatically trigger a live refresh if the feed snapshot is older than 60 minutes.
      const initialGenMs = Date.parse(officialSourceStatus?.generated_at || '');
      if (!Number.isFinite(initialGenMs) || Date.now() - initialGenMs > 60 * 60 * 1000) {
        triggerServerBerthingRefresh().then(res => {
          if (res?.ok) refreshDeployedFeed('Auto background refresh', { triggerServer: false });
        });
      }
      // Pick up new deployed snapshots and expire positions when their source date rolls over.
      setInterval(async () => {
        const genMs = Date.parse(officialSourceStatus?.generated_at || '');
        if (!Number.isFinite(genMs) || Date.now() - genMs > 60 * 60 * 1000) {
          await triggerServerBerthingRefresh();
        }
        await loadSourceRegistry();
        await loadOfficialSourceStatus();
        await loadGeneratedData();
        await loadSupplementalPortData();
        await loadAdaniPortData();
        await loadKamarajarPortData();
        await loadDeendayalPortData();
        await loadVocPortData();
        await loadMormugaoPortData();
        await loadAdditionalOfficialPorts();
        await loadThirdPartyPortData();
        await loadMetaBerthingCandidates();
        updateFeedStatusBanner();
        renderPortRefreshStatus();
        renderDashboard({ preservePage: true });
      }, 5 * 60 * 1000);

      // Port DA estimator
      await loadDaTariffs();
      renderDashboard({ preservePage: true });
      updateDaTerminalOptions();
      populateDaVessels();
      document.getElementById('daSavedCount').textContent = `${daEstimates.length} estimate${daEstimates.length === 1 ? '' : 's'}`;
      document.getElementById('daVesselSelect').addEventListener('change', () => {
        updateDaVesselContext();
        calculateDaEstimate();
      });
      ['daReconcileMode', 'daMode', 'daPort', 'daTerminal', 'daEstimateDate', 'daArrivalDate', 'daBerthDate', 'daCallType', 'daGt', 'daNrt', 'daImo', 'daCargo', 'daQuantity', 'daHandlingMethod', 'daStorageDays', 'daDischargeRate', 'daDeriveBerth', 'daBerthHours', 'daAnchorageHours', 'daUsdInr', 'daRoeDate', 'daRoeSource', 'daAgencyFee', 'daMiscAllowance', 'daGangwayDays', 'daGarbageTrips', 'daShifts', 'daWarpings', 'daExtraTugHours', 'daFuelRate', 'daFuelNoticeDate', 'daFuelNoticeUrl', 'daTransport', 'daSupervisor', 'daTaxOverride'].forEach(id => {
        const el = document.getElementById(id);
        el.addEventListener('input', () => {
          if (id === 'daReconcileMode') applyDaReconciliationPreset(el.value);
          if (id === 'daPort') updateDaTerminalOptions();
          if (id === 'daReconcileMode' || id === 'daPort' || id === 'daTerminal' || id === 'daEstimateDate') renderDaProfile();
          calculateDaEstimate();
        });
        el.addEventListener('change', () => {
          if (id === 'daReconcileMode') applyDaReconciliationPreset(el.value);
          if (id === 'daPort') updateDaTerminalOptions();
          if (id === 'daReconcileMode' || id === 'daPort' || id === 'daTerminal' || id === 'daEstimateDate') renderDaProfile();
          calculateDaEstimate();
        });
      });
      document.getElementById('btnCalculateDa').addEventListener('click', () => {
        calculateDaEstimate();
        showToast('Updated indicative Port DA estimate');
      });
      document.getElementById('btnSaveDa').addEventListener('click', saveDaEstimate);
      document.getElementById('btnExportDa').addEventListener('click', exportDaEstimate);
      document.getElementById('btnPrintDa').addEventListener('click', () => {
        const estimate = calculateDaEstimate();
        if (!estimate.calculable) return showToast('Complete particulars and select a reviewed or historical tariff before printing');
        window.print();
      });
      document.getElementById('btnSaveParticulars').addEventListener('click', saveReviewedParticulars);
      document.getElementById('btnResetParticulars').addEventListener('click', resetReviewedParticulars);
      document.getElementById('vesselTableBody').addEventListener('click', event => {
        const opsButton = event.target.closest('[data-ops-action="toggle"]');
        if (opsButton) return toggleOpsVessel(opsButton.dataset.opsRecord);
        const button = event.target.closest('[data-cda-record]');
        if (button) return openCdaDetails(button.dataset.cdaRecord);
        if (event.target.closest('a, button')) return;
        const row = event.target.closest('[data-record-row]');
        if (row) openVesselDrawer(row.dataset.recordRow);
      });
      document.getElementById('opsTableBody').addEventListener('click', event => {
        const opsButton = event.target.closest('[data-ops-action="remove"]');
        if (opsButton) return removeOpsVessel(opsButton.dataset.opsKey);
        const button = event.target.closest('[data-cda-record]');
        if (button) return openCdaDetails(button.dataset.cdaRecord);
        if (event.target.closest('a, button')) return;
        const row = event.target.closest('[data-record-row]');
        if (row) openVesselDrawer(row.dataset.recordRow);
      });
      document.getElementById('opsSearch').addEventListener('input', renderOps);
      document.getElementById('opsBrowse').addEventListener('click', () =>
        document.querySelector('[data-tab="tab-dashboard"]').click());
      document.getElementById('opsExport').addEventListener('click', () => {
        const rows = opsRows().map(({ snapshot, current }) => ({ ...snapshot,
          freshness_status: current ? snapshot.freshness_status : 'last-known-ops' }));
        if (rows.length) triggerCsvDownload(rows, `nanoberth-ops-${istCalendarDate()}.csv`);
      });
      renderDaProfile();
      calculateDaEstimate();

      // Operational quick filters
      document.querySelectorAll('[data-op-filter]').forEach(button => {
        button.addEventListener('click', () => {
          activeOperationalFilter = button.dataset.opFilter || 'all';
          document.getElementById('filterStatus').value = activeOperationalFilter === 'waiting'
            ? 'Waiting at Anchorage'
            : activeOperationalFilter === 'sailed' ? 'Sailed' : 'ALL';
          renderDashboard();
        });
      });

      // Paginated vessel table. KPIs, charts and exports still use the full filtered list.
      document.getElementById('pageSizeSelect').addEventListener('change', event => {
        tablePageSize = Number(event.target.value) || 10;
        currentTablePage = 1;
        renderDashboard({ preservePage: true });
      });
      document.getElementById('pageButtons').addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button || button.disabled) return;
        const totalPages = Math.max(1, Math.ceil(getFilteredVessels().length / tablePageSize));
        if (button.dataset.page) currentTablePage = Number(button.dataset.page);
        if (button.dataset.pageAction === 'prev') currentTablePage = Math.max(1, currentTablePage - 1);
        if (button.dataset.pageAction === 'next') currentTablePage = Math.min(totalPages, currentTablePage + 1);
        renderDashboard({ preservePage: true });
        document.getElementById('vesselTableBody').closest('section').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });

      // Filter inputs
      ['searchInput', 'filterPort', 'filterCoast', 'filterCommodity', 'filterOperation', 'sortSelect'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.addEventListener('input', renderDashboard);
          el.addEventListener('change', renderDashboard);
        }
      });
      document.getElementById('filterStatus').addEventListener('change', (event) => {
        activeOperationalFilter = event.target.value === 'Waiting at Anchorage'
          ? 'waiting'
          : event.target.value === 'Sailed' ? 'sailed' : 'all';
        renderDashboard();
      });

      // Reset Filters
      document.getElementById('btnResetFilters').addEventListener('click', () => {
        document.getElementById('searchInput').value = '';
        document.getElementById('filterPort').value = 'ALL';
        document.getElementById('filterCoast').value = 'ALL';
        document.getElementById('filterCommodity').value = 'ALL';
        document.getElementById('filterStatus').value = 'ALL';
        document.getElementById('filterOperation').value = 'ALL';
        document.getElementById('sortSelect').value = 'quantity_desc';
        activeOperationalFilter = 'all';
        renderDashboard();
        showToast('Filters reset — showing all ' + vessels.length + ' dry bulk vessels');
      });

      // CSV Downloads
      document.getElementById('btnDownloadCsvFiltered').addEventListener('click', () => {
        const list = getFilteredVessels();
        triggerCsvDownload(list, `nanoberth-lineup-filtered-${istCalendarDate()}.csv`);
      });

      document.getElementById('btnDownloadAllCsv').addEventListener('click', () => {
        triggerCsvDownload(vessels, `nanoberth-lineup-all-${istCalendarDate()}.csv`);
      });

      // Copy CSV to clipboard
      document.getElementById('btnCopyCsv').addEventListener('click', () => {
        const csvStr = buildCsvString(getFilteredVessels());
        const ta = document.createElement('textarea');
        ta.value = csvStr;
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
          showToast('Copied ' + getFilteredVessels().length + ' CSV rows to clipboard');
        } catch (e) {
          showToast('Copy completed');
        }
        document.body.removeChild(ta);
      });

      // Fetch Now buttons
      document.getElementById('btnFetchNow').addEventListener('click', () => {
        refreshDeployedFeed('Manual deployed-feed check');
      });
      document.getElementById('btnTriggerManualRun').addEventListener('click', () => {
        refreshDeployedFeed('Manual deployed-feed check');
      });

      // Save Schedule settings
      document.getElementById('btnSaveSchedule').addEventListener('click', () => {
        const val = document.getElementById('schedTimeInput').value || '16:00';
        const parts = val.split(':');
        scheduledHour = parseInt(parts[0], 10) || 16;
        scheduledMinute = parseInt(parts[1], 10) || 0;
        autoCsvEnabled = document.getElementById('toggleAutoCsv').checked;
        try {
          localStorage.setItem('indian_ports_sched_time_v1', val);
        } catch (e) {}
        appendSyncLog(`Updated daily sync schedule to ${val} IST (Auto-CSV export: ${autoCsvEnabled ? 'ON' : 'OFF'}).`, 'success');
        showToast('Saved daily schedule for ' + val + ' IST');
        updateClockAndScheduler();
      });

      // Navigation Tabs
      const navTabs = [...document.querySelectorAll('.nav-tab-btn')];
      navTabs.forEach((btn, index) => {
        const targetId = btn.getAttribute('data-tab');
        btn.id = `nav-${targetId}`;
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-controls', targetId);
        btn.setAttribute('aria-selected', String(index === 0));
        btn.tabIndex = index === 0 ? 0 : -1;
        const panel = document.getElementById(targetId);
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', btn.id);
        btn.addEventListener('click', () => {
          document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
          document.getElementById(targetId).classList.remove('hidden');

          navTabs.forEach(b => {
            b.classList.remove('is-active');
            b.setAttribute('aria-selected', String(b === btn));
            b.tabIndex = b === btn ? 0 : -1;
          });
          btn.classList.add('is-active');
          window.scrollTo(0, 0);
        });
        btn.addEventListener('keydown', event => {
          const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
          if (!step) return;
          event.preventDefault();
          const next = navTabs[(index + step + navTabs.length) % navTabs.length];
          next.focus();
          next.click();
        });
      });

    });
