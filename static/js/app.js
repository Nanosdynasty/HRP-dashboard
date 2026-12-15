const nativeFetch = window.fetch.bind(window);
window.fetch = async function protectedApiFetch(input, init = {}) {
  const method = String(init.method || "GET").toUpperCase();
  const url = typeof input === "string" ? input : input.url;
  const sameOrigin = new URL(url, window.location.href).origin === window.location.origin;
  const options = { ...init };
  if (sameOrigin && !["GET", "HEAD", "OPTIONS"].includes(method)) {
    const token = window.sessionStorage.getItem("hrpAdminToken");
    if (token) {
      options.headers = new Headers(options.headers || {});
      options.headers.set("X-Admin-Token", token);
    }
  }
  let response = await nativeFetch(input, options);
  if (sameOrigin && response.status === 401 && !["GET", "HEAD", "OPTIONS"].includes(method)) {
    const detail = await response.clone().json().catch(() => ({}));
    if (String(detail.detail || "").includes("Administrator token")) {
      const token = window.prompt("Administrator token required for this operation:");
      if (token) {
        window.sessionStorage.setItem("hrpAdminToken", token);
        options.headers = new Headers(options.headers || {});
        options.headers.set("X-Admin-Token", token);
        response = await nativeFetch(input, options);
      }
    }
  }
  return response;
};

const LAYER_CONFIG = {
  coal_plants: { label: "Coal plant", color: "#6f7782", radius: 3, mode: "energy" },
  solar: { label: "Solar power", color: "#e9a823", radius: 2, mode: "energy" },
  wind: { label: "Wind power", color: "#55a6c8", radius: 2, mode: "energy" },
  hydro: { label: "Hydropower", color: "#296fba", radius: 3, mode: "energy" },
  nuclear: { label: "Nuclear power", color: "#8b65b6", radius: 4, mode: "energy" },
  geothermal: { label: "Geothermal", color: "#db5b45", radius: 3, mode: "energy" },
  bioenergy: { label: "Bioenergy", color: "#629c4d", radius: 2, mode: "energy" },
  coal_mines: { label: "Coal mine", color: "#242b38", radius: 3, mode: "commodities" },
  coal_trade_terminals: { label: "Coal trade terminal", color: "#db2f34", radius: 3, mode: "commodities" },
  iron_ore_mines: { label: "Iron ore mine", color: "#a45332", radius: 3, mode: "commodities" },
  iron_ore_terminals: { label: "Iron ore trade terminal", color: "#d67a27", radius: 4.5, mode: "commodities" },
  steel_plants: { label: "Iron & steel plant", color: "#536a7a", radius: 3, mode: "commodities" },
  cement_plants: { label: "Cement plant", color: "#9a8a73", radius: 3, mode: "commodities" }
};

const WORKSPACE_LAYERS = {
  energy: ["coal_plants", "solar", "wind", "hydro", "nuclear", "geothermal", "bioenergy"],
  commodities: ["coal_mines", "coal_trade_terminals", "iron_ore_mines", "iron_ore_terminals", "steel_plants", "cement_plants"]
};

const COAL_ASSET_CONFIG = {
  coal_mines: { label: "Coal mine", color: "#242b38", radius: 3 },
  coal_trade_terminals: { label: "Coal trade terminal", color: "#db2f34", radius: 4 },
  dry_bulk_ports: { label: "Dry-bulk port", color: "#003671", radius: 3 },
  power_consumers: { label: "Coal-fired power plant", color: "#6f7782", radius: 3 },
  steel_consumers: { label: "Steel plant", color: "#536a7a", radius: 3 },
  cement_consumers: { label: "Cement plant", color: "#9a8a73", radius: 3 }
};

const ENGLISH_MAP_LABELS = {
  continents: [
    ["North America", 47, -105],
    ["South America", -18, -59],
    ["Europe", 52, 16],
    ["Africa", 7, 20],
    ["Asia", 43, 88],
    ["Oceania", -24, 135]
  ],
  countries: [
    ["India", 22, 79], ["China", 36, 104], ["Australia", -25, 134],
    ["Indonesia", -3, 118], ["South Africa", -29, 24], ["Brazil", -11, -52],
    ["United States", 39, -99], ["Canada", 58, -107], ["Russia", 61, 94],
    ["Japan", 37, 138], ["South Korea", 36, 128], ["Vietnam", 16, 107],
    ["Bangladesh", 24, 90], ["Pakistan", 30, 69], ["Türkiye", 39, 35],
    ["United Kingdom", 55, -3], ["Germany", 51, 10], ["France", 47, 2],
    ["Spain", 40, -4], ["Italy", 42, 12], ["Egypt", 27, 30],
    ["Saudi Arabia", 24, 45], ["United Arab Emirates", 24, 54],
    ["Colombia", 4, -73], ["Chile", -30, -71], ["Argentina", -38, -64]
  ]
};

const COUNTRY_LABEL_WIDTHS = {
  India: 70, China: 96, Australia: 105, Indonesia: 100,
  "South Africa": 82, Brazil: 95, "United States": 112, Canada: 120,
  Russia: 130, Japan: 48, "South Korea": 48, Vietnam: 45,
  Bangladesh: 45, Pakistan: 62, Türkiye: 60, "United Kingdom": 54,
  Germany: 48, France: 48, Spain: 48, Italy: 38, Egypt: 48,
  "Saudi Arabia": 76, "United Arab Emirates": 55, Colombia: 58,
  Chile: 36, Argentina: 70
};

const MAP_SKINS = {
  light: () => L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    { maxZoom: 16, attribution: "Tiles &copy; Esri" }
  ),
  nautical: () => L.layerGroup([
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Ocean/World_Ocean_Base/MapServer/tile/{z}/{y}/{x}", {
      maxZoom: 16,
      attribution: "Ocean basemap &copy; Esri, GEBCO, NOAA"
    }),
    L.tileLayer("https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png", {
      maxZoom: 18,
      opacity: 0.92,
      attribution: "Navigation aids &copy; OpenSeaMap contributors"
    }),
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Ocean/World_Ocean_Reference/MapServer/tile/{z}/{y}/{x}", {
      maxZoom: 16,
      attribution: "English reference labels &copy; Esri"
    })
  ]),
  satellite: () => L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    { maxZoom: 18, attribution: "Imagery &copy; Esri" }
  ),
  dark: () => L.tileLayer(
    "https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png",
    {
      subdomains: "abcd",
      maxZoom: 20,
      attribution: "&copy; OpenStreetMap contributors &copy; CARTO"
    }
  )
};

const DEFAULT_MAP_CENTER = [23, 90];
const DEFAULT_MAP_ZOOM = 3;
const DEFAULT_AIS_REGIONS = ["india", "china", "gulf", "southeast_asia"];
const AIS_REGION_BOUNDS = {
  india: [[5, 64], [31, 100]],
  china: [[17, 105], [42, 125]],
  gulf: [[12, 42], [31.5, 62.5]],
  hormuz: [[25.0, 55.5], [27.5, 57.5]],
  southeast_asia: [[-12, 94], [22, 132]],
  japan_korea: [[30, 124], [47, 147]],
  australia: [[-47, 108], [-8, 158]],
  europe_med: [[28, -12], [72, 45]],
  africa: [[-38, -20], [38, 58]],
  north_america: [[5, -170], [72, -50]],
  south_america: [[-58, -92], [15, -30]],
  world: [[-90, -180], [90, 180]]
};

const state = {
  map: null,
  baseLayer: null,
  mapSkin: "light",
  mode: "ports",
  portLayer: null,
  assetLayers: new Map(),
  assetCache: new Map(),
  layerEpoch: new Map(),
  ports: [],
  filteredPorts: [],
  routeLayer: null,
  riskZoneLayer: null,
  riskZoneFeatures: [],
  routeMode: false,
  routePickIndex: 0,
  routePorts: [],
  routePortCatalog: [],
  coalLayer: null,
  aisLayer: null,
  aisTrailLayer: null,
  hormuzLayer: null,
  hormuzLanesEnabled: false,
  hormuzReference: null,
  hormuzSummary: null,
  aisVessels: [],
  aisEnabled: false,
  aisLoading: false,
  aisRefreshTimer: null,
  aisDisplayMode: "all",
  aisTypeFilter: "cargo_tanker",
  aisRegions: new Set(DEFAULT_AIS_REGIONS),
  aisWatchlist: new Map(),
  selectedAisMmsi: null,
  weatherLayer: null,
  weatherSymbolLayer: null,
  portDisruptionLayer: null,
  coastalWeatherEnabled: false,
  coastalWeatherRows: [],
  coastalWeatherProviderMeta: new Map(),
  coastalWeatherSource: "all",
  coastalWeatherHours: 0,
  coastalWeatherAnimated: true,
  coastalWeatherPolygonsVisible: false,
  coastalWeatherParameters: new Set(["rain", "wind", "wave", "warning", "cyclone"]),
  coastalWeatherView: "map",
  coastalWeatherLocationType: "all",
  coastalWeatherDataClass: "all",
  coastalWeatherPortStatus: "all",
  coastalWeatherQuery: "",
  coastalWeatherLoading: false,
  coastalWeatherRefreshTimer: null,
  coastalWeatherPendingReload: false,
  portDisruptions: null,
  portDisruptionMapVisible: false,
  weatherPortTierCache: new Map(),
  riverLayer: null,
  riverRows: [],
  riverSources: [],
  riverView: "map",
  riverQuery: "",
  riverLoading: false,
  newsPayload: null,
  newsTopic: "all",
  newsQuery: "",
  newsLoading: false,
  coalAssets: [],
  coalSummary: null,
  coalAnalysis: null,
  coalResearch: null,
  coalAnalysisView: "overview",
  coalDashboardTab: "overview",
  coalView: "analytics",
  nppLoaded: false,
  nppRefreshTimer: null,
  continentLabels: null,
  countryLabels: null,
  renderedPortCount: 0,
  portRenderer: null,
  portCategoryFacets: [],
  portCommodityFacets: [],
  portCommodityPalette: {},
  portCommodityLabels: {},
  filters: {
    energy: { country: "", status: "operating" },
    commodities: { country: "", status: "operating" }
  }
};
let routeRecalculationTimer = null;

function workspaceInput(mode, id) {
  return document.querySelector(
    `details[data-mode="${mode}"] input[value="${id}"]`
  );
}

document.addEventListener("DOMContentLoaded", init);

async function init() {
  await window.hrpAuthReady;
  if (window.hrpAccess?.enabled && !window.hrpAccess.authenticated) return;
  state.map = L.map("map", {
    preferCanvas: true,
    worldCopyJump: true,
    zoomControl: true,
    minZoom: 2
  }).setView(DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM);
  setMapSkin("light");
  addEnglishMapLabels();
  state.portLayer = L.layerGroup().addTo(state.map);
  state.coalLayer = L.layerGroup().addTo(state.map);
  state.aisLayer = L.layerGroup().addTo(state.map);
  state.aisTrailLayer = L.layerGroup().addTo(state.map);
  state.hormuzLayer = L.layerGroup().addTo(state.map);
  state.routeLayer = L.layerGroup().addTo(state.map);
  state.riskZoneLayer = L.layerGroup().addTo(state.map);
  state.weatherLayer = L.layerGroup();
  state.weatherSymbolLayer = L.layerGroup();
  state.portDisruptionLayer = L.layerGroup();
  state.riverLayer = L.layerGroup();
  state.map.on("zoomend", () => {
    renderPorts();
    if (state.coastalWeatherEnabled) renderCoastalWeather();
    if (state.mode === "rivers") renderRiverLevels();
  });
  loadAisPreferences();
  if (!window.hrpCan?.('live_ais')) state.aisEnabled = false;
  bindControls();
  updateCoastalWeatherDownload();
  await Promise.all([
    window.hrpCan?.('ports') ? loadPortFacets() : Promise.resolve(),
    loadWorkspaceFacets(),
    window.hrpCan?.('india_coal') ? loadCoalWorkspace() : Promise.resolve()
  ]);
  const initialMode = ['ports','voyage-analysis','port-activity','berthing-status','energy','coal','commodities','news','weather','rivers'].find(mode => window.hrpModeAllowed?.(mode));
  if (initialMode) activateMode(initialMode);
  else setStatus('Your account has no workspace grants. Contact the owner to request section access.');
  if (window.hrpCan?.('voyage_distance')) loadRiskZones();
  if (window.hrpCan?.('ports')) await loadPorts();
  else if (['voyage_distance','voyage_analysis','weather','live_ais','port_activity'].some(section=>window.hrpCan?.(section))) {
    const response=await fetch('/api/selectors/ports');
    if(response.ok) state.routePortCatalog=await response.json();
    populateRoutePortSearch();
  }
}

async function loadRiskZones() {
  try {
    const response = await fetch("/api/zones");
    if (!response.ok) throw new Error("Could not load maritime risk zones");
    const payload = await response.json();
    state.riskZoneFeatures = payload.features || [];
    renderRiskZones();
  } catch (error) {
    setStatus(error.message);
  }
}

function renderRiskZones() {
  if (!state.riskZoneLayer) return;
  state.riskZoneLayer.clearLayers();
  const enabled = {
    jwc: document.getElementById("show-jwc-zones")?.checked === true,
    piracy: document.getElementById("show-piracy-zones")?.checked === true,
    eca: document.getElementById("show-eca-zones")?.checked === true
  };
  const styles = {
    jwc: { color: "#9b2d30", fillColor: "#e26a6a", fillOpacity: 0.12 },
    piracy: { color: "#8a4b08", fillColor: "#f0a72f", fillOpacity: 0.16 },
    eca: { color: "#175d91", fillColor: "#4da3d9", fillOpacity: 0.10 }
  };
  state.riskZoneFeatures.forEach(feature => {
    const props = feature.properties || {};
    const family = String(props.risk_family || "").toLowerCase();
    if (!enabled[family]) return;
    const layer = L.geoJSON(feature, { style: styles[family] || styles.eca });
    layer.bindPopup(`<strong>${escapeHtml(props.name || "Maritime zone")}</strong><br>${escapeHtml(props.description || "")}<br><small>${escapeHtml(props.source_title || "Source")}</small>`);
    layer.addTo(state.riskZoneLayer);
  });
}

function bindControls() {
  const syncCollapsedSection = section => {
    Array.from(section.children).forEach(child => {
      if (child.tagName === "SUMMARY") return;
      child.inert = !section.open;
      child.toggleAttribute("aria-hidden", !section.open);
      child.querySelectorAll("a, button, input, select, textarea, [tabindex]").forEach(control => {
        if (!section.open) {
          if (!control.hasAttribute("data-open-tabindex")) {
            control.setAttribute("data-open-tabindex", control.getAttribute("tabindex") || "");
          }
          control.setAttribute("tabindex", "-1");
        } else {
          const previous = control.getAttribute("data-open-tabindex");
          if (previous === "") control.removeAttribute("tabindex");
          else if (previous !== null) control.setAttribute("tabindex", previous);
          control.removeAttribute("data-open-tabindex");
        }
      });
    });
  };
  const handleFilterSectionState = section => {
    syncCollapsedSection(section);
    if (section.open && section.dataset.mode && state.mode !== section.dataset.mode) {
      activateMode(section.dataset.mode);
    }
  };
  const sectionOpenObserver = typeof MutationObserver === "function"
    ? new MutationObserver(mutations => {
        mutations.forEach(mutation => {
          if (mutation.attributeName === "open") handleFilterSectionState(mutation.target);
        });
      })
    : null;
  document.querySelectorAll("details.filter-section").forEach(section => {
    syncCollapsedSection(section);
    section.addEventListener("toggle", () => handleFilterSectionState(section));
    if (sectionOpenObserver) sectionOpenObserver.observe(section, { attributes: true, attributeFilter: ["open"] });
    if (section.dataset.mode) {
      const summary = section.querySelector(":scope > summary");
      if (summary) {
        summary.addEventListener("click", () => {
          if (section.open) return;
          document.querySelectorAll(".filter-section[data-mode]").forEach(other => {
            if (other !== section && other.open) {
              other.open = false;
              syncCollapsedSection(other);
            }
          });
        });
      }
    }
  });
  document.querySelector(".voyage-section").addEventListener("toggle", event => {
    const section = event.currentTarget;
    if (section.open) {
      document.querySelectorAll(".filter-section[data-mode]").forEach(item => {
        item.open = false;
      });
      state.routeMode = true;
      state.routePickIndex = 0;
      if (!state.map.hasLayer(state.routeLayer)) state.routeLayer.addTo(state.map);
      closePortCard();
      renderPorts();
      updateRouteSelection();
      document.getElementById("route-pick").classList.add("active");
      document.getElementById("route-result").textContent =
        "Click a port dot for the origin, then another for the destination.";
    } else {
      state.routeMode = false;
      state.routePickIndex = 0;
      const button = document.getElementById("route-pick");
      button.classList.remove("active");
      button.textContent = "Select two ports on map";
      if (state.mode !== "ports" && state.map.hasLayer(state.routeLayer)) {
        state.map.removeLayer(state.routeLayer);
      }
      renderPorts();
    }
  });
  document.querySelectorAll("#energy-layers input, #renewable-layers input, #nuclear-layers input, #coal-layers input, #iron-layers input, #cement-layers input")
    .forEach(input => input.addEventListener("change", () => toggleAssetLayer(input)));
  document.getElementById("show-ports").addEventListener("change", renderPorts);
  ["show-jwc-zones", "show-piracy-zones", "show-eca-zones"].forEach(id => {
    document.getElementById(id)?.addEventListener("change", renderRiskZones);
  });
  ["avoid-piracy", "avoid-jwc"].forEach(id => {
    document.getElementById(id)?.addEventListener("change", () => {
      if (state.routePorts[0] && state.routePorts[1]) calculateRoute();
    });
  });
  document.getElementById("energy-show-ports").addEventListener("change", renderPorts);
  document.getElementById("commodity-show-ports").addEventListener("change", renderPorts);
  document.getElementById("ais-enabled").addEventListener("change", event => {
    setAisEnabled(event.target.checked);
  });
  document.getElementById("ais-hormuz-focus")?.addEventListener("click", () => {
    focusStraitOfHormuz();
  });
  document.getElementById("ais-hormuz-lanes")?.addEventListener("change", event => {
    setHormuzLanesEnabled(event.target.checked);
  });
  document.getElementById("ais-refresh").addEventListener("click", () => refreshAisLayer());
  document.getElementById("ais-clear").addEventListener("click", clearAisVessels);
  document.getElementById("ais-display-mode").addEventListener("change", event => {
    state.aisDisplayMode = event.target.value === "selected" ? "selected" : "all";
    saveAisPreferences();
    renderAisVessels();
    if (state.aisEnabled) refreshAisLayer();
  });
  document.getElementById("ais-type-filter").addEventListener("change", event => {
    const allowed = new Set(["cargo_tanker", "cargo", "tanker", "all"]);
    state.aisTypeFilter = allowed.has(event.target.value)
      ? event.target.value
      : "cargo_tanker";
    saveAisPreferences();
    renderAisVessels();
  });
  document.querySelectorAll("#ais-region-options input").forEach(input => {
    input.addEventListener("change", () => {
      if (input.value === "world" && input.checked) {
        document.querySelectorAll("#ais-region-options input").forEach(option => {
          option.checked = option === input;
        });
      } else if (input.checked) {
        document.querySelector('#ais-region-options input[value="world"]').checked = false;
      }
      const checked = Array.from(
        document.querySelectorAll("#ais-region-options input:checked")
      );
      if (!checked.length) {
        const current = document.querySelector(
          '#ais-region-options input[value="current"]'
        );
        current.checked = true;
        checked.push(current);
      }
      state.aisRegions = new Set(checked.map(option => option.value));
      saveAisPreferences();
      updateAisRegionSummary();
      renderAisVessels();
      if (state.aisEnabled) refreshAisLayer();
    });
  });
  document.getElementById("ais-search-button").addEventListener("click", () => refreshAisLayer(true));
  document.getElementById("ais-search").addEventListener("keydown", event => {
    if (event.key === "Enter") refreshAisLayer(true);
  });
  document.getElementById("coastal-weather-enabled").addEventListener("change", event => {
    setCoastalWeatherEnabled(event.target.checked);
  });
  document.getElementById("coastal-weather-source").addEventListener("change", event => {
    state.coastalWeatherSource = event.target.value;
    updateCoastalWeatherDownload();
    if (state.coastalWeatherEnabled) {
      focusCoastalWeatherSource();
      loadCoastalWeather();
    }
  });
  document.getElementById("coastal-weather-day").addEventListener("change", event => {
    state.coastalWeatherHours = Number(event.target.value) || 0;
    if (state.coastalWeatherEnabled) loadCoastalWeather();
  });
  document.querySelectorAll("[data-weather-view]").forEach(button => {
    button.addEventListener("click", () => {
      if (state.mode !== "weather") activateMode("weather");
      setCoastalWeatherView(button.dataset.weatherView);
    });
  });
  document.getElementById("coastal-weather-location-type").addEventListener("change", event => {
    state.coastalWeatherLocationType = event.target.value;
    renderCoastalWeather();
    renderWeatherWorkspace();
  });
  document.getElementById("coastal-weather-data-class").addEventListener("change", event => {
    state.coastalWeatherDataClass = event.target.value;
    renderCoastalWeather();
    renderWeatherWorkspace();
  });
  document.getElementById("coastal-weather-port-status").addEventListener("change", event => {
    state.coastalWeatherPortStatus = event.target.value;
    renderCoastalWeather();
    renderWeatherWorkspace();
  });
  document.getElementById("weather-workspace-search").addEventListener("input", event => {
    state.coastalWeatherQuery = event.target.value.trim().toLowerCase();
    renderWeatherWorkspace();
  });
  document.querySelectorAll(".weather-parameters input").forEach(input => {
    input.addEventListener("change", () => {
      state.coastalWeatherParameters = new Set(
        Array.from(document.querySelectorAll(".weather-parameters input:checked"))
          .map(item => item.value)
      );
      renderCoastalWeather();
    });
  });
  document.getElementById("coastal-weather-animation").addEventListener("change", event => {
    state.coastalWeatherAnimated = event.target.checked;
    renderCoastalWeather();
  });
  document.getElementById("coastal-weather-polygons").addEventListener("change", event => {
    state.coastalWeatherPolygonsVisible = event.target.checked;
    renderCoastalWeather();
  });
  document.getElementById("coastal-weather-refresh").addEventListener("click", () => {
    loadCoastalWeather(true);
  });
  document.querySelectorAll("[data-river-view]").forEach(button => {
    button.addEventListener("click", () => {
      if (state.mode !== "rivers") activateMode("rivers");
      setRiverView(button.dataset.riverView);
    });
  });
  ["river-waterway-filter", "river-country-filter", "river-type-filter", "river-status-filter"].forEach(id => {
    document.getElementById(id).addEventListener("change", () => {
      if (id === "river-country-filter") {
        const country = document.getElementById(id).value;
        const waterway = document.getElementById("river-waterway-filter");
        if (waterway.value && !state.riverRows.some(row => (!country || row.country === country) && row.waterbody === waterway.value)) waterway.value = "";
        ["river-type-filter", "river-status-filter"].forEach(filterId => {
          const filter = document.getElementById(filterId);
          const field = filterId === "river-type-filter" ? "waterbody_type" : "comparison_status";
          if (filter.value && !state.riverRows.some(row => (!country || row.country === country) && row[field] === filter.value)) filter.value = "";
        });
      }
      renderRiverLevels();
      renderRiverWorkspace();
      updateRiverExportLink();
      if (id === "river-country-filter" || id === "river-waterway-filter") focusRiverRows();
    });
  });
  document.getElementById("river-workspace-search").addEventListener("input", event => {
    state.riverQuery = event.target.value.trim().toLowerCase();
    renderRiverWorkspace();
  });
  document.getElementById("river-level-refresh").addEventListener("click", () => loadRiverLevels(true));
  document.getElementById("news-open-workspace").addEventListener("click", () => {
    state.newsTopic = document.getElementById("news-sidebar-topic").value;
    activateMode("news");
  });
  document.getElementById("news-sidebar-topic").addEventListener("change", event => {
    state.newsTopic = event.target.value;
    if (state.mode === "news") loadNews();
  });
  document.querySelectorAll("[data-news-topic]").forEach(button => button.addEventListener("click", () => {
    state.newsTopic = button.dataset.newsTopic;
    document.getElementById("news-sidebar-topic").value = state.newsTopic;
    loadNews();
  }));
  document.getElementById("news-search").addEventListener("input", event => {
    state.newsQuery = event.target.value.trim();
    renderNewsWorkspace();
  });
  document.getElementById("news-refresh").addEventListener("click", () => loadNews(true));
  document.querySelectorAll("#coal-workspace-layers input, #coal-consumer-layers input").forEach(input => {
    input.addEventListener("change", renderCoalLayers);
  });
  document.getElementById("coal-asset-status").addEventListener("change", loadCoalWorkspace);
  document.getElementById("iron-terminal-role").addEventListener("change", () => {
    const input = workspaceInput("commodities", "iron_ore_terminals");
    if (input?.checked) applyWorkspaceFilters("commodities");
  });
  document.querySelectorAll("[data-coal-view]").forEach(button => {
    button.addEventListener("click", () => {
      if (state.mode !== "coal") activateMode("coal");
      setCoalView(button.dataset.coalView);
    });
  });
  document.getElementById("coal-analysis-apply").addEventListener("click", loadCoalDashboard);
  document.getElementById("coal-analysis-refresh").addEventListener("click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    button.textContent = "Refreshing…";
    try {
      const response = await fetch('/api/coal/refresh', {method: 'POST'});
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.detail?.message || payload.detail || 'Refresh failed');
      button.textContent = 'Snapshot refreshed';
      await loadCoalDashboard();
    } catch (error) { button.textContent = error.message; }
    finally { setTimeout(() => { button.disabled = false; button.textContent = 'Refresh official snapshot'; }, 2500); }
  });
  document.getElementById("coal-analysis-frequency").addEventListener("change", () => { syncCoalPeriodOptions(); loadCoalDashboard(); });
  document.getElementById("coal-analysis-focus").addEventListener("change", loadCoalDashboard);
  document.getElementById("coal-analysis-comparison").addEventListener("change", loadCoalDashboard);
  document.querySelectorAll("[data-coal-range]").forEach(button => {
    button.addEventListener("click", () => applyCoalRangePreset(button.dataset.coalRange));
  });
  document.querySelectorAll("[data-coal-dashboard-tab]").forEach(button => {
    button.addEventListener("click", () => setCoalDashboardTab(button.dataset.coalDashboardTab));
  });
  document.getElementById("coal-upload").addEventListener("click", () => {
    document.getElementById("coal-upload-input").click();
  });
  document.getElementById("coal-upload-input").addEventListener("change", uploadCoalDataset);
  document.getElementById("coal-export").addEventListener("click", exportCoalData);
  document.getElementById("coal-research-run").addEventListener("click", runCoalResearch);
  document.getElementById("coal-research-question").addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") runCoalResearch();
  });
  document.querySelectorAll(".coal-research-prompts button").forEach(button => {
    button.addEventListener("click", () => {
      document.getElementById("coal-research-question").value = button.textContent.trim();
      runCoalResearch();
    });
  });
  document.getElementById("coal-metric").addEventListener("change", refreshCoalActionState);
  document.getElementById("coal-run-analysis").addEventListener("click", () => {
    const dataset = document.getElementById("coal-metric").selectedOptions[0].textContent;
    const frequency = document.getElementById("coal-frequency").selectedOptions[0].textContent;
    const coalType = document.getElementById("coal-grade").selectedOptions[0].textContent;
    const period = document.getElementById("coal-period").selectedOptions[0].textContent;
    document.getElementById("coal-research-question").value =
      `Show ${frequency.toLowerCase()} ${coalType.toLowerCase()} ${dataset.toLowerCase()} for ${period.toLowerCase()}.`;
    runCoalResearch();
  });
  document.getElementById("npp-refresh").addEventListener("click", () => loadNppPower(true));
  document.getElementById("port-country").addEventListener("change", () => onPortFilterChanged());
  document.getElementById("port-category")?.addEventListener("change", () => onPortFilterChanged());
  document.getElementById("port-include-secondary")?.addEventListener("change", () => onPortFilterChanged());
  document.getElementById("clear-port-commodities")?.addEventListener("click", () => {
    document.querySelectorAll("#port-commodities input[type=\"checkbox\"]:checked").forEach(input => {
      input.checked = false;
    });
    const incSec = document.getElementById("port-include-secondary");
    if (incSec) incSec.checked = false;
    onPortFilterChanged();
  });
  document.getElementById("energy-apply").addEventListener("click", () => applyWorkspaceFilters("energy"));
  document.getElementById("commodity-apply").addEventListener("click", () => applyWorkspaceFilters("commodities"));
  document.getElementById("coal-terminal-role").addEventListener("change", () => applyWorkspaceFilters("commodities"));
  document.getElementById("route-pick").addEventListener("click", startRoutePicking);
  document.getElementById("route-reset").addEventListener("click", resetRoute);
  [
    ["route-from-input", 0],
    ["route-to-input", 1]
  ].forEach(([id, index]) => {
    const input = document.getElementById(id);
    input.addEventListener("input", () => input.setCustomValidity(""));
    input.addEventListener("change", () => selectRoutePortFromInput(index, input));
    input.addEventListener("keydown", event => {
      if (event.key === "Enter") {
        selectRoutePortFromInput(index, input);
      }
    });
  });
  document.querySelectorAll(
    "#route-speed, #route-sea-margin, #route-port-hours, #route-canal-hours, .route-restrictions input"
  ).forEach(input => {
    const schedule = () => {
      if (!state.routePorts[0] || !state.routePorts[1]) return;
      window.clearTimeout(routeRecalculationTimer);
      routeRecalculationTimer = window.setTimeout(calculateRoute, 300);
    };
    input.addEventListener("change", schedule);
    if (input.type === "number") input.addEventListener("input", schedule);
  });
  document.getElementById("close-port-card").addEventListener("click", closePortCard);
  document.getElementById("fit-world").addEventListener("click", () => state.map.setView([18, 10], 2));
  document.getElementById("map-skin").addEventListener("change", event => {
    setMapSkin(event.target.value);
  });
}

function activateMode(mode) {
  if (window.hrpModeAllowed && !window.hrpModeAllowed(mode)) return;
  state.mode = mode;
  const shellEl = document.querySelector(".app-shell");
  if (mode !== "berthing-status") shellEl.classList.remove("berthing-fullscreen");
  window.clearInterval(state.riverRefreshTimer);
  state.riverRefreshTimer = mode === "rivers" ? window.setInterval(() => {
    if (!document.hidden) loadRiverLevels();
  }, 60_000) : null;
  closePortCard();
  const voyageSection = document.querySelector(".voyage-section");
  if (voyageSection.open) voyageSection.open = false;
  state.routeMode = false;
  state.routePickIndex = 0;
  document.querySelectorAll(".filter-section[data-mode]").forEach(section => {
    if (section.dataset.mode !== mode) section.open = false;
  });
  state.assetLayers.forEach((layer, id) => {
    if (state.map.hasLayer(layer)) state.map.removeLayer(layer);
  });
  const coalOnly = mode === "coal";
  const riverOnly = mode === "rivers";
  const newsOnly = mode === "news";
  document.getElementById("voyage-analysis-surface").hidden = mode !== "voyage-analysis";
  document.getElementById("port-activity-surface").hidden = mode !== "port-activity";
  document.getElementById("berthing-status-surface").hidden = mode !== "berthing-status";
  if (!riverOnly && state.riverLayer && state.map.hasLayer(state.riverLayer)) {
    state.map.removeLayer(state.riverLayer);
  }
  document.querySelector(".river-key-item").hidden = !riverOnly;
  [state.aisLayer, state.aisTrailLayer, state.hormuzLayer, state.routeLayer].forEach(layer => {
    if (layer && state.map.hasLayer(layer)) state.map.removeLayer(layer);
  });
  if (!coalOnly && !newsOnly && state.hormuzLanesEnabled && state.hormuzLayer) {
    state.hormuzLayer.addTo(state.map);
    renderHormuzOverlay();
  }
  if (!coalOnly && !newsOnly && state.aisEnabled) {
    state.aisLayer.addTo(state.map);
    state.aisTrailLayer.addTo(state.map);
    renderAisVessels();
  }
  if (mode === "ports") state.routeLayer.addTo(state.map);
  if (mode === "energy" || mode === "commodities") {
    WORKSPACE_LAYERS[mode].forEach(id => {
      const input = workspaceInput(mode, id);
      if (input?.checked) toggleAssetLayer(input);
    });
  }
  const coalHeader = document.getElementById("coal-workspace-header");
  coalHeader.hidden = mode !== "coal";
  document.getElementById("weather-data-surface").hidden = true;
  document.getElementById("river-data-surface").hidden = true;
  document.getElementById("news-surface").hidden = !newsOnly;
  if (mode === "coal") {
    setCoalView(state.coalView);
    renderCoalLayers();
    state.map.fitBounds([[6, 68], [37, 98]], { padding: [25, 25] });
  } else if (newsOnly) {
    state.coalLayer.clearLayers();
    document.getElementById("coal-data-surface").hidden = true;
    document.getElementById("npp-power-surface").hidden = true;
    document.getElementById("map").hidden = true;
    document.querySelector(".map-topbar").hidden = true;
    document.querySelector(".map-key").hidden = true;
    loadNews();
  } else {
    state.coalLayer.clearLayers();
    document.getElementById("news-surface").hidden = true;
    document.getElementById("coal-data-surface").hidden = true;
    document.getElementById("npp-power-surface").hidden = true;
    document.getElementById("map").hidden = false;
    document.querySelector(".map-topbar").hidden = false;
    document.querySelector(".map-key").hidden = false;
    if (mode === "weather") setCoastalWeatherView(state.coastalWeatherView);
    if (riverOnly) {
      if (!state.map.hasLayer(state.riverLayer)) state.riverLayer.addTo(state.map);
      setRiverView(state.riverView);
      loadRiverLevels().then(focusRiverRows);
    } else if (state.map.hasLayer(state.riverLayer)) {
      state.map.removeLayer(state.riverLayer);
    }
    setTimeout(() => state.map.invalidateSize(), 0);
  }
  renderPorts();
  updateActiveCounts();
  if (mode === "voyage-analysis" || mode === "port-activity") {
    document.getElementById("map").hidden = true;
    document.querySelector(".map-topbar").hidden = true;
    document.querySelector(".map-key").hidden = true;
    window.openAnalystWorkspace?.(mode);
  }
  if (mode === "berthing-status") {
    document.getElementById("map").hidden = true;
    document.querySelector(".map-topbar").hidden = true;
    document.querySelector(".map-key").hidden = true;
    const frame = document.getElementById("berthing-app-frame");
    if (!frame.getAttribute("src")) frame.src = "/static/berthing-app/index.html?v=20261215-berthing";
    document.getElementById("berthing-return").onclick = () => activateMode("ports");
    const expandBtn = document.getElementById("berthing-expand-toggle");
    if (expandBtn && !expandBtn.dataset.bound) {
      expandBtn.dataset.bound = "1";
      expandBtn.onclick = () => {
        const expanded = document.querySelector(".app-shell").classList.toggle("berthing-fullscreen");
        expandBtn.setAttribute("aria-pressed", String(expanded));
        expandBtn.textContent = expanded ? "Show Sidebar" : "Expand Width";
      };
    }
  }
}

async function loadNews(force = false) {
  if (state.newsLoading) return;
  state.newsLoading = true;
  const feed = document.getElementById("news-feed");
  if (feed && !state.newsPayload) {
    feed.innerHTML = `<div class="news-empty"><strong>Loading market news…</strong><span>Filtering current provider headlines for project-relevant coverage.</span></div>`;
  }
  try {
    const response = force
      ? await fetch("/api/news/refresh", { method: "POST" })
      : await fetch(`/api/news?topic=${encodeURIComponent(state.newsTopic)}`);
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.detail || "News feed is unavailable");
    state.newsPayload = payload;
    renderNewsWorkspace();
  } catch (error) {
    state.newsPayload = { configured: false, rows: [], last_error: error.message, total: 0 };
    renderNewsWorkspace();
  } finally {
    state.newsLoading = false;
  }
}

function newsPublishedLabel(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Publication time unavailable";
  const hours = Math.max(0, Math.round((Date.now() - date.getTime()) / 3600000));
  if (hours < 1) return "Published just now";
  if (hours < 24) return `Published ${hours}h ago`;
  return `Published ${Math.floor(hours / 24)}d ago`;
}

function newsTopicLabel(topic) {
  const labels = {
    chartering: "Chartering", dry_bulk: "Dry bulk", ports: "Ports", cargo_trade: "Cargo flow",
    weather: "Weather"
  };
  return labels[topic] || labelize(topic);
}

function renderNewsWorkspace() {
  const payload = state.newsPayload || {};
  const sidebarStatus = document.getElementById("news-sidebar-status");
  const subtitle = document.getElementById("news-subtitle");
  const metrics = document.getElementById("news-metrics");
  const feed = document.getElementById("news-feed");
  const topic = state.newsTopic || "all";
  const query = state.newsQuery.toLowerCase();
  const rows = (payload.rows || []).filter(row => {
    if (topic !== "all" && !(row.topics || []).includes(topic)) return false;
    if (!query) return true;
    return [row.title, row.description, row.source_name, ...(row.topics || [])]
      .join(" ").toLowerCase().includes(query);
  });
  document.querySelectorAll("[data-news-topic]").forEach(button => {
    button.classList.toggle("active", button.dataset.newsTopic === topic);
  });
  sidebarStatus.textContent = payload.fresh ? `${Number(payload.total || 0)} headlines` : "Refreshing";
  const fetched = payload.fetched_at ? newsPublishedLabel(payload.fetched_at).replace("Published ", "Updated ") : "Updating";
  const connectedProviders = (payload.providers || []).filter(provider => provider.connected).map(provider => provider.label);
  const windowText = Number(payload.publication_window_hours || 24) === 72 ? "72-hour weekend window" : "last 24 hours";
  subtitle.textContent = `${Number(payload.total || 0)} commercially screened headlines · ${windowText} · ${fetched} · ${connectedProviders.join(", ") || "connecting sources"}`;
  const topicCounts = (payload.rows || []).reduce((counts, row) => {
    (row.topics || []).forEach(item => { counts[item] = (counts[item] || 0) + 1; });
    return counts;
  }, {});
  metrics.innerHTML = `<article><span>Headlines returned</span><strong>${rows.length}</strong><small>Within the current research scope</small></article>
    <article><span>Chartering & freight</span><strong>${topicCounts.chartering || 0}</strong><small>Fixtures, rates and vessel market signals</small></article>
    <article><span>Ports & cargo flows</span><strong>${(topicCounts.ports || 0) + (topicCounts.cargo_trade || 0)}</strong><small>Operational and cargo movement impacts</small></article>
    <article><span>Navigational weather</span><strong>${topicCounts.weather || 0}</strong><small>Weather with a port or vessel consequence</small></article>`;
  if (!rows.length) {
    feed.innerHTML = `<div class="news-empty"><strong>No matching headlines</strong><span>Try another topic or clear the headline search. The provider feed is deliberately limited to project-relevant news.</span></div>`;
    return;
  }
  const lead = rows[0];
  const tags = (lead.topics || []).slice(0, 2).map(item => `<span class="news-tag ${escapeAttr(item)}">${escapeHtml(newsTopicLabel(item))}</span>`).join("");
  const leadLink = lead.link ? `<a class="news-link" href="${escapeAttr(lead.link)}" target="_blank" rel="noopener noreferrer">Read original coverage</a>` : "";
  const rest = rows.slice(1, 9);
  const leadDescription = lead.description
    ? `<p>${escapeHtml(lead.description)}</p>`
    : "";
  feed.innerHTML = `<article class="news-lead"><div class="news-lead-copy"><div><span class="news-kicker">${escapeHtml(lead.relevance_reason || "COMMERCIAL SIGNAL")}</span><div class="news-row-meta"><span>${escapeHtml(lead.source_name || "News source")}</span><span>${escapeHtml(lead.provider_name || "")}</span><span>${escapeHtml(newsPublishedLabel(lead.published_at))}</span>${tags}</div><h2>${escapeHtml(lead.title)}</h2>${leadDescription}</div>${leadLink}</div></article>
    <section class="news-list"><header><strong>Latest signals</strong><span>${rows.length - 1} more in view</span></header>${rest.map(row => {
      const articleTags = (row.topics || []).slice(0, 2).map(item => `<span class="news-tag ${escapeAttr(item)}">${escapeHtml(newsTopicLabel(item))}</span>`).join("");
      const title = escapeHtml(row.title || "Untitled article");
      return `<article class="news-row"><div class="news-row-meta"><span>${escapeHtml(row.source_name || "News source")}</span><span>${escapeHtml(row.provider_name || "")}</span><span>${escapeHtml(newsPublishedLabel(row.published_at))}</span></div><div class="news-row-reason">${escapeHtml(row.relevance_reason || "Commercial dry-bulk signal")}</div>${row.link ? `<a href="${escapeAttr(row.link)}" target="_blank" rel="noopener noreferrer"><h3>${title}</h3></a>` : `<h3>${title}</h3>`}<div class="news-row-tags">${articleTags}</div></article>`;
    }).join("")}</section>`;
}

function formatMonthYear(value) {
  if (value === null || value === undefined || value === "") return "—";
  const raw = String(value).trim();
  const yearMonth = raw.match(/^(\d{4})-(\d{1,2})(?:-|$)/);
  const date = yearMonth ? new Date(Date.UTC(Number(yearMonth[1]), Number(yearMonth[2]) - 1, 1)) : new Date(value);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleDateString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" });
}

function setRiverView(view) {
  if (!new Set(["map", "table", "cards"]).has(view)) view = "map";
  state.riverView = view;
  document.querySelectorAll("[data-river-view]").forEach(button => {
    button.classList.toggle("active", button.dataset.riverView === view);
  });
  const surface = document.getElementById("river-data-surface");
  const showSurface = state.mode === "rivers" && view !== "map";
  surface.hidden = !showSurface;
  if (state.mode === "rivers") {
    document.getElementById("map").hidden = showSurface;
    document.querySelector(".map-topbar").hidden = showSurface;
    document.querySelector(".map-key").hidden = showSurface;
  }
  document.getElementById("river-workspace-table").hidden = view !== "table";
  document.getElementById("river-workspace-cards").hidden = view !== "cards";
  if (showSurface) renderRiverWorkspace();
  else setTimeout(() => state.map.invalidateSize(), 0);
}

function riverConditionColor(status) {
  return ({ below_normal: "#c47a16", normal: "#1976a3", above_normal: "#7d3c98", unavailable: "#677883" })[status] || "#677883";
}

function riverTimestamp(value) {
  if (!value) return "Observation time unavailable";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "short"
  }).format(parsed);
}

function riverObservedTimestamp(row) {
  if (row?.date_precision === "day" && row.observed_at) {
    const date = String(row.observed_at).slice(0, 10);
    const parsed = new Date(`${date}T12:00:00Z`);
    if (!Number.isNaN(parsed.getTime())) {
      return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(parsed);
    }
  }
  return riverTimestamp(row?.observed_at);
}

function riverPercentileLabel(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "Not available";
  const rounded = Math.round(Number(value));
  const mod100 = rounded % 100;
  const suffix = mod100 >= 11 && mod100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" })[rounded % 10] || "th";
  return `${rounded}${suffix} percentile`;
}

function riverValue(value, unit) {
  if (value === null || value === undefined || value === "") return "Not reported";
  const number = Number(value);
  if (!Number.isFinite(number)) return "Not reported";
  return `${number.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${unit || ""}`.trim();
}

function riverPrimaryValue(row) {
  if (row.waterbody_type === "canal" && row.extra_metrics?.["Gatún lake level"]) return `${row.extra_metrics["Gatún lake level"]} (Gatún lake indicator)`;
  return riverValue(row.level, row.level_unit);
}

function filteredRiverRows() {
  const waterway = document.getElementById("river-waterway-filter").value;
  const country = document.getElementById("river-country-filter").value;
  const type = document.getElementById("river-type-filter").value;
  const status = document.getElementById("river-status-filter").value;
  return state.riverRows.filter(row => {
    const haystack = `${row.station || ""} ${row.waterbody || ""} ${row.basin || ""} ${row.country || ""}`.toLowerCase();
    return (!waterway || row.waterbody === waterway)
      && (!country || row.country === country)
      && (!type || row.waterbody_type === type)
      && (!status || row.comparison_status === status)
      && (!state.riverQuery || haystack.includes(state.riverQuery));
  });
}

async function loadRiverLevels(force = false) {
  if (state.riverLoading) return;
  state.riverLoading = true;
  const status = document.getElementById("river-level-status");
  const button = document.getElementById("river-level-refresh");
  button.disabled = true;
  status.textContent = force ? "Refreshing official gauges…" : "Loading official gauges…";
  try {
    const response = await fetch(`/api/river-levels${force ? "/refresh" : ""}`, { method: force ? "POST" : "GET" });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.detail || "River-level feed is unavailable");
    state.riverRows = payload.rows || [];
    state.riverSources = payload.sources || [];
    populateRiverWaterways();
    populateRiverCountries();
    updateRiverExportLink();
    renderRiverSources();
    renderRiverLevels();
    renderRiverWorkspace();
    const connected = Number(payload.connected_source_count || 0);
    const errors = (payload.errors || []).length;
    status.textContent = `${state.riverRows.length} gauges and canal profiles · ${connected} connected sources${errors ? ` · ${errors} source warning${errors === 1 ? "" : "s"}` : ""} · last source check ${riverTimestamp(payload.fetched_at)} · automatic check every minute`;
    document.getElementById("river-layer-count").textContent = `${state.riverRows.length} gauges`;
  } catch (error) {
    status.textContent = error.message;
  } finally {
    state.riverLoading = false;
    button.disabled = false;
  }
}

function focusRiverRows() {
  if (state.mode !== "rivers" || !state.map) return;
  const points = filteredRiverRows().filter(row => row.latitude != null && row.longitude != null && Number.isFinite(Number(row.latitude)) && Number.isFinite(Number(row.longitude)))
    .map(row => [Number(row.latitude), Number(row.longitude)]);
  if (points.length) state.map.fitBounds(points, { padding: [35, 35], maxZoom: 8 });
}

function populateRiverWaterways() {
  const select = document.getElementById("river-waterway-filter");
  const current = select.value;
  const waterways = [...new Set(state.riverRows.map(row => row.waterbody).filter(Boolean))].sort();
  select.innerHTML = `<option value="">All connected waterways</option>${waterways.map(value => `<option value="${escapeAttr(value)}">${escapeHtml(value)}</option>`).join("")}`;
  if (waterways.includes(current)) select.value = current;
}

function populateRiverCountries() {
  const select = document.getElementById("river-country-filter");
  const current = select.value;
  const countries = [...new Set(state.riverRows.map(row => row.country).filter(Boolean))].sort();
  select.innerHTML = `<option value="">All connected countries</option>${countries.map(value => `<option value="${escapeAttr(value)}">${escapeHtml(value)}</option>`).join("")}`;
  if (countries.includes(current)) select.value = current;
}

function updateRiverExportLink() {
  const params = new URLSearchParams();
  const mappings = [
    ["river-waterway-filter", "waterway"], ["river-country-filter", "country"],
    ["river-type-filter", "waterbody_type"], ["river-status-filter", "comparison_status"],
  ];
  mappings.forEach(([id, key]) => {
    const value = document.getElementById(id)?.value;
    if (value) params.set(key, value);
  });
  const link = document.getElementById("river-excel-download");
  link.href = `/api/river-levels/export.xlsx${params.toString() ? `?${params}` : ""}`;
}

function riverComparisonLabel(row) {
  if (row.waterbody_type === "canal") return "Operational monitoring profile";
  return ({ below_normal: "Below normal", normal: "Within normal range", above_normal: "Above normal", unavailable: "Baseline unavailable" })[row.comparison_status] || "Baseline unavailable";
}

function renderRiverLevels() {
  if (!state.riverLayer) return;
  state.riverLayer.clearLayers();
  if (state.mode !== "rivers") return;
  const rows = filteredRiverRows();
  rows.forEach(row => {
    const lat = Number(row.latitude); const lon = Number(row.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
    const color = riverConditionColor(row.comparison_status);
    // Use a DOM marker rather than Leaflet's canvas circle renderer.  Canvas
    // points have a very small hit area and can sit below other canvas layers,
    // making a visible gauge unexpectedly hard to select.
    const radius = row.waterbody_type === "reservoir" ? 8 : row.waterbody_type === "canal" ? 9 : 7;
    const marker = L.marker([lat, lon], {
      icon: L.divIcon({
        className: "river-map-marker-shell",
        html: `<span class="river-map-marker" style="--river-marker-color:${escapeAttr(color)};--river-marker-size:${radius * 2}px" aria-hidden="true"></span>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      }),
      keyboard: true,
      title: `${row.station || "River gauge"} · ${row.waterbody || ""}`,
      riseOnHover: true,
    });
    marker.bindTooltip(`<strong>${escapeHtml(row.station)}</strong><br>${escapeHtml(row.waterbody)} · ${escapeHtml(row.country)}<br>Current ${escapeHtml(riverPrimaryValue(row))}<br>${escapeHtml(riverComparisonLabel(row))}`, { className: "weather-leaflet-tooltip", direction: "top" });
    marker.on("click", () => showRiverLevelCard(row));
    marker.addTo(state.riverLayer);
  });
  document.querySelector(".river-key-item").hidden = !rows.length;
  document.getElementById("river-workspace-count").textContent = `${rows.length} gauge${rows.length === 1 ? "" : "s"}`;
  setStatus(rows.length ? `${rows.length} river / reservoir gauges` : "No gauges match the selected filters");
}

function riverDetails(row) {
  const details = [
    ["Commercial trade role", row.trade_relevance || "Reviewed commercial navigation corridor"],
    ["Current level", riverPrimaryValue(row)],
    ["Normal / reference", riverValue(row.normal_level, row.normal_unit || row.level_unit)],
    ["Normal range", row.normal_low == null || row.normal_high == null ? "Not available from this feed" : `${riverValue(row.normal_low, row.normal_unit)} – ${riverValue(row.normal_high, row.normal_unit)}`],
    ["Difference from normal", row.difference_from_normal == null ? "Not available" : `${row.difference_from_normal > 0 ? "+" : ""}${riverValue(row.difference_from_normal, row.normal_unit || row.level_unit)}`],
    ["Percent from normal", row.percent_from_normal == null ? "Not available" : `${row.percent_from_normal > 0 ? "+" : ""}${Number(row.percent_from_normal).toLocaleString(undefined, { maximumFractionDigits: 1 })}%`],
    ["24-hour change", row.change_24h == null ? "Not available" : `${row.change_24h > 0 ? "+" : ""}${riverValue(row.change_24h, row.change_unit)}`],
    ["7-day change", row.change_7d == null ? "Not available" : `${row.change_7d > 0 ? "+" : ""}${riverValue(row.change_7d, row.change_unit)}`],
    ["Historical percentile", riverPercentileLabel(row.historical_percentile)],
    ["Recent min–max", row.recent_min == null || row.recent_max == null ? "Not available" : `${riverValue(row.recent_min, row.level_unit)} – ${riverValue(row.recent_max, row.level_unit)}`],
    ["Trend", row.trend_value == null ? labelize(row.trend) : `${labelize(row.trend)} · ${row.trend_value > 0 ? "+" : ""}${row.trend_value} ${row.trend_unit || ""}`],
  ];
  Object.entries(row.extra_metrics || {}).forEach(([label, value]) => {
    if (value != null && value !== "") details.push([label, value]);
  });
  return details;
}

function riverSparkline(row) {
  const values = (row.history || []).map(item => Number(item.level)).filter(Number.isFinite).slice(-120);
  if (values.length < 2) return `<div class="river-sparkline-empty">Recent series not available from this feed</div>`;
  const width = 280; const height = 58;
  const min = Math.min(...values); const max = Math.max(...values); const range = max - min || 1;
  const points = values.map((value, index) => `${(index / (values.length - 1) * width).toFixed(1)},${(height - 4 - ((value - min) / range) * (height - 8)).toFixed(1)}`).join(" ");
  return `<div class="river-sparkline"><svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-label="Recent water-level observations"><polyline points="${points}" /></svg><small>${escapeHtml(row.recent_window || `${values.length} recent observations`)}</small></div>`;
}

function showRiverLevelCard(row) {
  const card = document.getElementById("port-card");
  card.classList.remove("port-spec-card", "weather-detail-card");
  card.classList.add("river-detail-card");
  const details = riverDetails(row);
  const isCanal = row.waterbody_type === "canal";
  document.getElementById("port-card-content").innerHTML =
    `<span class="detail-eyebrow">${escapeHtml(isCanal ? "CANAL OPERATIONS" : row.waterbody_type === "reservoir" ? "RESERVOIR LEVEL" : "RIVER GAUGE")}</span>` +
    `<h2>${escapeHtml(row.station)}</h2>` +
    `<p class="detail-meta">${escapeHtml(row.waterbody)} · ${escapeHtml(row.country)} · ${escapeHtml(riverObservedTimestamp(row))}</p>` +
    `<div class="river-card-status" style="--river-status:${escapeAttr(riverConditionColor(row.comparison_status))}">${escapeHtml(riverComparisonLabel(row))}</div>` +
    riverSparkline(row) +
    `<div class="detail-grid river-detail-grid">${details.map(item => detailCell(item[0], item[1])).join("")}</div>` +
    `<p class="weather-card-summary"><strong>Comparison basis:</strong> ${escapeHtml(row.normal_basis || "Not available from this official feed")}</p>` +
    `<p class="weather-card-summary">${escapeHtml(row.quality_note || row.navigation_note || "Confirm the official source before operational use.")}</p>` +
    (row.source_url ? `<a class="official-port-link weather-source-link" href="${escapeAttr(row.source_url)}" target="_blank" rel="noopener">Open official source</a>` : "") +
    `<p class="detail-note">Source: ${escapeHtml(row.source_name)} · ${escapeHtml(row.source_method || "official publication")}. ${escapeHtml(isCanal ? "Current congestion and queue figures require the authority advisory feed." : "Gauge height is not channel depth or permissible draft.")}</p>` +
    (isCanal ? `<section class="river-related-news" data-canal-news><strong>Related canal news</strong><span>Loading latest headlines…</span></section>` : "");
  card.classList.add("open");
  card.setAttribute("aria-hidden", "false");
  if (isCanal) loadCanalNews(row);
}

async function loadCanalNews(row) {
  const target = document.querySelector("[data-canal-news]");
  if (!target) return;
  const query = row.extra_metrics?.["Related news query"] || row.waterbody;
  try {
    const response = await fetch(`/api/news?q=${encodeURIComponent(query)}`);
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.detail || "News unavailable");
    const rows = (payload.rows || []).slice(0, 4);
    target.innerHTML = `<strong>Related canal news</strong>${rows.length ? rows.map(item => `<a href="${escapeAttr(item.link || "#")}" target="_blank" rel="noopener"><b>${escapeHtml(item.title)}</b><small>${escapeHtml(item.source_name || "News source")} · ${escapeHtml(newsPublishedLabel(item.published_at))}</small></a>`).join("") : `<span>No matching headlines in the current feed.</span>`}`;
  } catch (error) {
    target.innerHTML = `<strong>Related canal news</strong><span>${escapeHtml(error.message)}</span>`;
  }
}

function renderRiverWorkspace() {
  const rows = filteredRiverRows();
  document.getElementById("river-workspace-count").textContent = `${rows.length} gauge${rows.length === 1 ? "" : "s"}`;
  const low = rows.filter(row => row.comparison_status === "below_normal").length;
  const high = rows.filter(row => row.comparison_status === "above_normal").length;
  const baseline = rows.filter(row => row.normal_level != null).length;
  const countries = new Set(rows.map(row => row.country).filter(Boolean)).size;
  document.getElementById("river-kpis").innerHTML = [
    ["Visible gauges", rows.length], ["Below normal", low], ["Above normal", high], ["Baseline coverage", `${baseline} / ${rows.length}`], ["Countries", countries]
  ].map(item => `<article><span>${escapeHtml(item[0])}</span><strong>${typeof item[1] === "number" ? Number(item[1]).toLocaleString() : escapeHtml(item[1])}</strong></article>`).join("");
  const table = document.getElementById("river-workspace-table");
  table.innerHTML = rows.length ? `<table><thead><tr><th>Waterway / station</th><th>Trade role</th><th>Current</th><th>Normal</th><th>Normal range</th><th>Difference</th><th>24h / 7d</th><th>Comparison</th><th>Observed / source</th><th></th></tr></thead><tbody>${rows.map(row => `<tr class="river-status-${escapeAttr(row.comparison_status)}"><td><strong>${escapeHtml(row.waterbody)}</strong><small>${escapeHtml(row.station)} · ${escapeHtml(row.country)}</small></td><td>${escapeHtml(row.trade_relevance || "Commercial navigation corridor")}</td><td>${escapeHtml(riverPrimaryValue(row))}</td><td>${escapeHtml(riverValue(row.normal_level, row.normal_unit || row.level_unit))}</td><td>${row.normal_low == null ? "—" : `${escapeHtml(riverValue(row.normal_low, row.normal_unit))}<small>to ${escapeHtml(riverValue(row.normal_high, row.normal_unit))}</small>`}</td><td>${row.difference_from_normal == null ? "—" : `${row.difference_from_normal > 0 ? "+" : ""}${escapeHtml(riverValue(row.difference_from_normal, row.normal_unit || row.level_unit))}<small>${row.percent_from_normal > 0 ? "+" : ""}${escapeHtml(String(row.percent_from_normal))}%</small>`}</td><td>${row.change_24h == null ? "—" : `${row.change_24h > 0 ? "+" : ""}${escapeHtml(riverValue(row.change_24h, row.change_unit))}`}<small>7d ${row.change_7d == null ? "—" : `${row.change_7d > 0 ? "+" : ""}${escapeHtml(riverValue(row.change_7d, row.change_unit))}`}</small></td><td><b>${escapeHtml(riverComparisonLabel(row))}</b></td><td>${escapeHtml(riverObservedTimestamp(row))}<small>${escapeHtml(row.source_name)}</small></td><td><button type="button" data-river-id="${escapeAttr(row.id)}">Details</button></td></tr>`).join("")}</tbody></table>` : `<div class="weather-empty-state">No gauges match these filters.</div>`;
  const cards = document.getElementById("river-workspace-cards");
  cards.innerHTML = rows.length ? rows.map(row => `<article class="river-workspace-card river-status-${escapeAttr(row.comparison_status)}"><header><div><span>${escapeHtml(row.waterbody_type)} · ${escapeHtml(row.country)}</span><h2>${escapeHtml(row.station)}</h2><p>${escapeHtml(row.waterbody)}</p></div><b>${escapeHtml(riverComparisonLabel(row))}</b></header><p><strong>Trade role:</strong> ${escapeHtml(row.trade_relevance || "Commercial navigation corridor")}</p><div class="river-level-hero"><div><small>Current level</small><strong>${escapeHtml(riverPrimaryValue(row))}</strong></div><span>Observed<br>${escapeHtml(riverObservedTimestamp(row))}</span></div>${riverSparkline(row)}<div class="weather-workspace-metrics">${riverDetails(row).slice(2, 10).map(item => `<div><span>${escapeHtml(item[0])}</span><strong>${escapeHtml(item[1])}</strong></div>`).join("")}</div><p><strong>Basis:</strong> ${escapeHtml(row.normal_basis || "Not available from this official feed")}</p><button type="button" data-river-id="${escapeAttr(row.id)}">Open gauge details</button></article>`).join("") : `<div class="weather-empty-state">No gauges match these filters.</div>`;
  document.querySelectorAll("[data-river-id]").forEach(button => button.addEventListener("click", () => {
    const row = state.riverRows.find(item => item.id === button.dataset.riverId);
    if (row) showRiverLevelCard(row);
  }));
}

function renderRiverSources() {
  const container = document.getElementById("river-source-list");
  container.innerHTML = state.riverSources.map(source => `<article class="river-source-card source-${escapeAttr(source.status)}"><header><strong>${escapeHtml(source.authority)}</strong><b>${escapeHtml(source.status.replaceAll("_", " "))}</b></header><span>${escapeHtml(source.region)} · ${escapeHtml(source.waterways)}</span><p>${escapeHtml(source.metrics)}</p><small>${escapeHtml(source.availability || "Availability not assessed")}</small><small>${escapeHtml(source.access)} · ${escapeHtml(source.frequency)}</small><a href="${escapeAttr(source.url)}" target="_blank" rel="noopener">Open official source</a></article>`).join("");
}

function setCoastalWeatherEnabled(enabled) {
  state.coastalWeatherEnabled = Boolean(enabled);
  window.clearInterval(state.coastalWeatherRefreshTimer);
  state.coastalWeatherRefreshTimer = null;
  if (state.coastalWeatherEnabled) {
    state.coastalWeatherRefreshTimer = window.setInterval(() => {
      if (!document.hidden) {
        loadCoastalWeather();
        if (state.coastalWeatherView === "outlook") loadPortOutlook();
        if (state.coastalWeatherView === "disruptions") {
          state.portDisruptions = null;
          loadPortDisruptions();
        }
      }
    }, 60_000);
  }
  const count = document.getElementById("weather-layer-count");
  const key = document.querySelector(".weather-key-item");
  if (!state.coastalWeatherEnabled) {
    setCoastalWeatherView("map");
    state.weatherLayer.clearLayers();
    state.weatherSymbolLayer.clearLayers();
    if (state.map.hasLayer(state.weatherLayer)) state.map.removeLayer(state.weatherLayer);
    if (state.map.hasLayer(state.weatherSymbolLayer)) state.map.removeLayer(state.weatherSymbolLayer);
    count.textContent = "Off";
    key.hidden = true;
    document.getElementById("coastal-weather-status").textContent =
      "Layer is switched off.";
    const detailCard = document.getElementById("port-card");
    if (detailCard.classList.contains("weather-detail-card")) closePortCard();
    renderPorts();
    return;
  }
  state.weatherLayer.addTo(state.map);
  state.weatherSymbolLayer.addTo(state.map);
  key.hidden = false;
  focusCoastalWeatherSource();
  renderPorts();
  loadCoastalWeather();
}

function focusCoastalWeatherSource() {
  const views = {
    cyclones: [[12, 145], 2],
    india: [[20, 79], 4], indonesia: [[-2.5, 118], 5],
    malaysia: [[4.2, 109], 5], thailand: [[11, 101], 5],
    philippines: [[12.5, 122], 5], singapore: [[1.28, 103.82], 9],
    brunei: [[4.7, 114.7], 7], cambodia: [[11.3, 103.8], 6],
    myanmar: [[16, 96], 5], vietnam: [[14.5, 108.5], 5], china: [[29, 119], 4],
    sea: [[5, 111], 4], australia: [[-25, 134], 4],
    united_states: [[38, -97], 4], canada: [[50, -97], 3], japan: [[36, 138], 5],
    europe: [[51, 10], 4], south_america: [[-20, -58], 3],
    africa: [[-12, 20], 3], middle_east: [[24, 48], 4],
    major_ports: [[15, 150], 2], all: [[12, 112], 2]
  };
  const target = views[state.coastalWeatherSource];
  if (target) state.map.flyTo(target[0], target[1]);
}

function setCoastalWeatherView(view) {
  if (!new Set(["map", "table", "cards", "disruptions", "outlook", "port-weather"]).has(view)) view = "map";
  state.coastalWeatherView = view;
  document.querySelectorAll("[data-weather-view]").forEach(button => {
    button.classList.toggle("active", button.dataset.weatherView === view);
  });
  const surface = document.getElementById("weather-data-surface");
  const showSurface = state.mode === "weather" && view !== "map";
  surface.hidden = !showSurface;
  if (state.mode === "weather") {
    document.getElementById("map").hidden = showSurface;
    document.querySelector(".map-topbar").hidden = showSurface;
    document.querySelector(".map-key").hidden = showSurface;
  }
  document.getElementById("weather-workspace-table").hidden = view !== "table";
  document.getElementById("weather-workspace-cards").hidden = view !== "cards";
  document.getElementById("port-disruption-workspace").hidden = view !== "disruptions";
  document.getElementById("port-outlook-workspace").hidden = view !== "outlook";
  const portWeatherWorkspace = document.getElementById("port-weather-workspace");
  if (portWeatherWorkspace) portWeatherWorkspace.hidden = view !== "port-weather";
  document.querySelector(".weather-surface-actions").hidden = view === "outlook" || view === "port-weather";
  document.getElementById("weather-surface-subtitle").textContent =
    view === "outlook"
      ? "Dry-bulk operations · source-backed planning outlook"
      : view === "port-weather"
        ? "439 global dry-bulk ports · Open-Meteo Weather & Marine APIs · NOAA NHC / JTWC / GDACS cyclones"
        : "Current normalized official meteorological records";
  if (view === "disruptions") loadPortDisruptions();
  else if (view === "outlook") loadPortOutlook();
  else if (view === "port-weather") window.loadPortWeatherWorkspace?.();
  else if (showSurface) renderWeatherWorkspace();
  else if (view === "map") setTimeout(() => state.map.invalidateSize(), 0);
}

function showPortDisruptionsOnMap() {
  state.portDisruptionMapVisible = true;
  setCoastalWeatherView("map");
  renderPortDisruptionMarkers();
  const notices = state.portDisruptions?.active_notices || [];
  if (notices.length) {
    const bounds = L.latLngBounds(notices.map(notice => [Number(notice.latitude), Number(notice.longitude)]));
    state.map.fitBounds(bounds.pad(0.55), { maxZoom: 7 });
  }
}

function renderPortDisruptionMarkers() {
  if (!state.portDisruptionLayer) return;
  state.portDisruptionLayer.clearLayers();
  if (!state.portDisruptionMapVisible) return;
  const notices = state.portDisruptions?.active_notices || [];
  notices.forEach(notice => {
    if (!Number.isFinite(Number(notice.latitude)) || !Number.isFinite(Number(notice.longitude))) return;
    const isRed = notice.severity === "red" || /closed|suspend/i.test(notice.status || "");
    const color = isRed ? "#c93036" : "#d8861a";
    const marker = L.marker([Number(notice.latitude), Number(notice.longitude)], {
      title: `${notice.port_name}: ${notice.status}`,
      icon: L.divIcon({
        className: "port-disruption-marker",
        html: `<span style="--disruption-color:${color}"><i>!</i></span>`,
        iconSize: [38, 38], iconAnchor: [19, 19]
      })
    }).bindTooltip(`<strong>${escapeHtml(notice.port_name)}</strong><br>${escapeHtml(notice.status)} · ${escapeHtml(notice.cause)}<br>Click for the verified notice`, { className: "weather-leaflet-tooltip" });
    marker.on("click", () => showPortDisruptionDetail(notice));
    marker.addTo(state.portDisruptionLayer);
  });
  if (notices.length && !state.map.hasLayer(state.portDisruptionLayer)) state.portDisruptionLayer.addTo(state.map);
}

async function loadPortDisruptions() {
  const workspace = document.getElementById("port-disruption-workspace");
  if (!workspace) return;
  if (!state.portDisruptions) {
    workspace.innerHTML = `<div class="weather-empty-state">Loading verified disruption sources…</div>`;
    try {
      const response = await fetch("/api/port-disruptions");
      if (!response.ok) throw new Error("Source registry is unavailable");
      state.portDisruptions = await response.json();
      renderPortDisruptionMarkers();
    } catch (error) {
      workspace.innerHTML = `<div class="weather-empty-state">${escapeHtml(error.message)}</div>`;
      return;
    }
  }
  renderPortDisruptions();
}

function renderPortDisruptions() {
  const workspace = document.getElementById("port-disruption-workspace");
  const data = state.portDisruptions;
  if (!workspace || !data) return;
  const active = Array.isArray(data.active_notices) ? data.active_notices : [];
  document.getElementById("weather-surface-subtitle").textContent =
    `Verified active notices, disruption causes and operating effects · ${active.length} active records`;
  document.getElementById("weather-workspace-count").textContent =
    `${data.source_count || 0} monitored sources`;
  workspace.innerHTML = `
    <section class="disruption-methodology"><strong>Verified operating status only</strong><span>${escapeHtml(data.methodology || "")}</span><button type="button" id="show-disruptions-map">Show active ports on map</button></section>
    ${active.length ? `<section class="disruption-active-grid">${active.map(notice => `<article class="disruption-active-card status-${escapeAttr(String(notice.status || "advisory").toLowerCase())}">
      <header><div><span>${escapeHtml(notice.evidence_type)}</span><h2>${escapeHtml(notice.port_name)}</h2><p>${escapeHtml(notice.country || "")}</p></div><b>${escapeHtml(notice.status)}</b></header>
      <div class="disruption-detail-grid"><div><span>What is happening</span><strong>${escapeHtml(notice.cause || "Not stated")}</strong></div><div><span>Operational effect</span><strong>${escapeHtml(notice.operational_effect || "Not stated")}</strong></div><div><span>Issued / checked</span><strong>${escapeHtml(notice.issued_at ? new Date(notice.issued_at).toLocaleString() : "Not published")}</strong></div><div><span>Closure status</span><strong>${notice.is_port_closure ? "Confirmed closure" : "Not a confirmed closure"}</strong></div></div>
      <p class="disruption-summary">${escapeHtml(notice.summary || "")}</p><div class="disruption-card-actions"><button type="button" data-disruption-notice="${escapeAttr(notice.notice_id)}">Open details</button><a href="${escapeAttr(notice.source_url)}" target="_blank" rel="noopener">Open source</a></div>
    </article>`).join("")}</section>` : `<section class="disruption-empty"><h2>No verified active port-disruption notices in the connected registry</h2><p>${escapeHtml(data.disclaimer || "")}</p></section>`}
    <details class="disruption-source-details"><summary><span><b>MONITORED COVERAGE</b><strong>${(data.sources || []).length} authority, terminal and carrier sources</strong></span><small>Expand source catalogue</small></summary><section class="disruption-source-grid">${(data.sources || []).map(source => `<article class="disruption-source-card">
      <header><span>${escapeHtml(source.region)}</span><b>${escapeHtml(source.evidence_type)}</b></header>
      <h2>${escapeHtml(source.authority)}</h2><p class="disruption-country">${escapeHtml(source.country)} · ${escapeHtml(source.feed_kind)}</p>
      <p>${escapeHtml(source.coverage)}</p><div class="disruption-port-tags">${(source.ports || []).map(port => `<span>${escapeHtml(port)}</span>`).join("")}</div>
      <a href="${escapeAttr(source.url)}" target="_blank" rel="noopener">Open source</a>
    </article>`).join("")}</section></details>`;
  document.getElementById("show-disruptions-map")?.addEventListener("click", showPortDisruptionsOnMap);
  document.querySelectorAll("[data-disruption-notice]").forEach(button => button.addEventListener("click", () => {
    const notice = active.find(item => item.notice_id === button.dataset.disruptionNotice);
    if (notice) showPortDisruptionDetail(notice);
  }));
}

function showPortDisruptionDetail(notice) {
  const card = document.getElementById("port-card");
  card.classList.remove("port-spec-card", "weather-detail-card");
  card.classList.add("weather-detail-card", "disruption-detail-card");
  document.getElementById("port-card-content").innerHTML = `<span class="detail-eyebrow">VERIFIED ${escapeHtml(notice.evidence_type || "NOTICE")}</span><h2>${escapeHtml(notice.port_name)}</h2><p class="detail-meta">${escapeHtml(notice.country || "")} · ${escapeHtml(notice.issued_at ? new Date(notice.issued_at).toLocaleString() : "Issue time not published")}</p><div class="weather-card-severity severity-${notice.severity === "red" ? "warning" : "advisory"}">${escapeHtml(notice.status || "Advisory")}</div><div class="detail-grid weather-detail-grid">${detailCell("What is happening", notice.cause || "Not stated")}${detailCell("Operational effect", notice.operational_effect || "Not stated")}${detailCell("Closure status", notice.is_port_closure ? "Confirmed closure" : "Not a confirmed closure")}${detailCell("Source freshness", notice.source_freshness || "Not stated")}</div><p class="weather-card-summary">${escapeHtml(notice.summary || "")}</p><a class="official-port-link weather-source-link" href="${escapeAttr(notice.source_url)}" target="_blank" rel="noopener">Open verified source</a><p class="detail-note">This card reports the source notice as an advisory or restriction. It does not infer berth closure, vessel delay or cargo impact beyond the text issued by the source.</p>`;
  card.classList.add("open"); card.setAttribute("aria-hidden", "false");
}

function updateCoastalWeatherDownload() {
  const source = state.coastalWeatherSource;
  const href = source === "cyclones"
    ? "/api/weather/cyclones/export.csv"
    : source === "india"
    ? "/api/imd/coastal-weather/export.csv"
    : source === "indonesia"
      ? "/api/bmkg/marine-weather/export.csv"
      : `/api/coastal-weather/export.csv?source=${encodeURIComponent(source)}`;
  document.getElementById("coastal-weather-download").href = href;
  const report = document.getElementById("coastal-weather-port-report");
  report.hidden = source === "cyclones";
  if (source !== "cyclones") {
    report.href = `/api/coastal-weather/port-report.xlsx?source=${encodeURIComponent(source)}`;
  }
}

function imdForecastDay() {
  return Math.min(5, Math.floor(state.coastalWeatherHours / 24) + 1);
}

async function requestCoastalWeather(provider, force) {
  let endpoint;
  if (provider === "cyclone") {
    endpoint = `/api/weather/cyclones${force ? "/refresh" : ""}`;
  } else if (provider === "imd") {
    endpoint = `/api/imd/coastal-weather${force ? "/refresh" : ""}?day=${imdForecastDay()}`;
  } else if (provider === "bmkg") {
    endpoint = `/api/bmkg/marine-weather${force ? "/refresh" : ""}?hours=${state.coastalWeatherHours}`;
  } else if (provider === "major") {
    const countryNames = {
      australia: "Australia", united_states: "United States", canada: "Canada", japan: "Japan"
    };
    const regionNames = {
      europe: "Europe", south_america: "South America", africa: "Africa", middle_east: "Middle East"
    };
    const country = countryNames[state.coastalWeatherSource]
      ? `&country=${encodeURIComponent(countryNames[state.coastalWeatherSource])}`
      : "";
    const region = regionNames[state.coastalWeatherSource]
      ? `&region=${encodeURIComponent(regionNames[state.coastalWeatherSource])}`
      : "";
    endpoint = `/api/major-port-weather${force ? "/refresh" : ""}?hours=${state.coastalWeatherHours}${country}${region}`;
  } else {
    const country = new Set(["malaysia", "thailand", "philippines", "singapore", "brunei", "cambodia", "myanmar", "vietnam", "china"])
      .has(state.coastalWeatherSource)
      ? `&country=${encodeURIComponent(state.coastalWeatherSource[0].toUpperCase() + state.coastalWeatherSource.slice(1))}`
      : "";
    endpoint = `/api/sea/marine-weather${force ? "/refresh" : ""}?hours=${state.coastalWeatherHours}${country}`;
  }
  const response = await fetch(endpoint, { method: force ? "POST" : "GET" });
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    throw new Error(detail.detail || `${provider.toUpperCase()} request failed (${response.status})`);
  }
  return response.json();
}

function normalizeImdWeather(row) {
  if (row.location_id && row.location_type) return row;
  return {
    ...row,
    provider_code: "imd",
    provider: "IMD",
    country: "India",
    location_type: "water",
    location_id: `imd-area-${row.zone_id}`,
    location_name: row.zone_name,
    valid_from: row.valid_date,
    weather_condition: row.rainfall_category,
    weather_description: row.summary,
    warning_description: row.severity === "warning" ? row.summary : null,
    wind_speed_min_display: row.wind_speed_min_kmph,
    wind_speed_max_display: row.wind_speed_max_kmph,
    wind_speed_unit: "km/h"
  };
}

async function loadCoastalWeather(force = false) {
  if (!state.coastalWeatherEnabled) return;
  if (state.coastalWeatherLoading) {
    state.coastalWeatherPendingReload = true;
    return;
  }
  state.coastalWeatherLoading = true;
  const status = document.getElementById("coastal-weather-status");
  const refreshButton = document.getElementById("coastal-weather-refresh");
  refreshButton.disabled = true;
  status.textContent = force
    ? "Refreshing official coastal forecasts…"
    : "Loading official coastal forecasts…";
  const providers = state.coastalWeatherSource === "all"
    ? ["cyclone", "imd", "bmkg", "sea", "major"]
    : state.coastalWeatherSource === "both"
      ? ["imd", "bmkg"]
      : state.coastalWeatherSource === "india"
        ? ["imd"]
        : state.coastalWeatherSource === "indonesia"
          ? ["bmkg"]
          : state.coastalWeatherSource === "cyclones"
            ? ["cyclone"]
          : new Set(["australia", "united_states", "canada", "japan", "europe", "south_america", "africa", "middle_east", "major_ports"]).has(state.coastalWeatherSource)
            ? ["major"]
          : ["sea"];
  try {
    state.coastalWeatherProviderMeta = new Map();
    const results = await Promise.allSettled(
      providers.map(provider => requestCoastalWeather(provider, force))
    );
    const rows = [];
    const updated = [];
    const errors = [];
    const staleProviders = [];
    const fallbackNotes = [];
    results.forEach((result, index) => {
      const provider = providers[index];
      if (result.status === "rejected") {
        errors.push(result.reason?.message || `${provider.toUpperCase()} unavailable`);
        return;
      }
      const payload = result.value;
      state.coastalWeatherProviderMeta.set(provider, payload);
      const payloadRows = Array.isArray(payload.rows) ? payload.rows : [];
      rows.push(...(provider === "imd" ? payloadRows.map(normalizeImdWeather) : payloadRows));
      if (payload.fetched_at) updated.push(new Date(payload.fetched_at).getTime());
      if (payload.fallback_fetched_at) updated.push(new Date(payload.fallback_fetched_at).getTime());
      if (provider === "bmkg" && payload.fallback_port_count) {
        fallbackNotes.push(`${payload.fallback_port_count} Indonesian port-point forecasts current via ${payload.fallback_provider}; BMKG marine forecast remains separate`);
      }
      if (payload.stale || payload.last_error) {
        const label = provider === "imd" ? "India / IMD" : provider.toUpperCase();
        const age = Number.isFinite(Number(payload.refresh_age_hours))
          ? ` cached ${Number(payload.refresh_age_hours).toFixed(1)} h ago`
          : " cache status unknown";
        staleProviders.push(`${label}${age}${payload.last_error ? ` · refresh issue: ${payload.last_error}` : ""}`);
      }
    });
    if (!rows.length && (errors.length || !results.some(result => result.status === "fulfilled"))) {
      throw new Error(errors.join("; ") || "No published weather values returned");
    }
    state.coastalWeatherRows = rows;
    state.weatherPortTierCache.clear();
    renderCoastalWeather();
    renderWeatherWorkspace();
    const visible = weatherVisibleRows();
    const portCount = visible.filter(row => row.location_type === "port").length;
    const stormCount = visible.filter(row => row.location_type === "storm").length;
    const areaCount = visible.filter(row => row.location_type === "water").length;
    const expiredCount = visible.filter(weatherForecastExpired).length;
    const latest = updated.length ? new Date(Math.max(...updated)).toLocaleString() : "time unavailable";
    const cycloneMeta = state.coastalWeatherProviderMeta.get("cyclone");
    const cycloneStatus = cycloneMeta && Number(cycloneMeta.active_count || 0) === 0
      ? `No active tropical cyclones reported by GDACS at ${new Date(cycloneMeta.last_successful_check_at || cycloneMeta.fetched_at).toLocaleString()} · feed checked successfully`
      : `${stormCount} active cyclones`;
    status.textContent = `${cycloneStatus} · ${areaCount} forecast areas · ${portCount} port forecasts · last successful fetch ${latest} · automatic check every minute` +
      (expiredCount ? ` · ${expiredCount} expired/stale forecasts hidden from map; available in table` : "") +
      (fallbackNotes.length ? ` · ${fallbackNotes.join("; ")}` : "") +
      (staleProviders.length ? ` · STALE: ${staleProviders.join("; ")}` : "") +
      (errors.length ? ` · ${errors.join("; ")}` : "");
  } catch (error) {
    status.textContent = `Weather unavailable: ${error.message}`;
    state.weatherLayer.clearLayers();
    state.weatherSymbolLayer.clearLayers();
    document.getElementById("weather-layer-count").textContent = "Unavailable";
  } finally {
    state.coastalWeatherLoading = false;
    refreshButton.disabled = false;
    if (state.coastalWeatherPendingReload && state.coastalWeatherEnabled) {
      state.coastalWeatherPendingReload = false;
      setTimeout(() => loadCoastalWeather(force), 0);
    }
  }
}

function weatherForecastExpired(row) {
  if (row.forecast_expired || row.freshness_status === "stale") return true;
  if (!row.valid_to) return false;
  const end = Date.parse(String(row.valid_to).replace(" UTC", "Z").replace(" ", "T"));
  return Number.isFinite(end) && end < Date.now();
}

function hasRainSignal(row) {
  const clean = value => String(value || "").replace(/\b(?:no|without)\s+(?:significant\s+)?(?:rain(?:fall)?|precipitation)\b|\b(?:dry weather|tidak hujan|tanpa hujan)\b/gi, "");
  const category = clean(row.rainfall_category).trim();
  if (category && !/^(?:nil|none|dry|n\/a|not reported|not available)$/i.test(category)) return true;
  // Detailed descriptions often list all possible conditions; use the stated condition.
  return /hujan|\brain(?:fall)?\b|thunder|shower/i.test(clean(row.weather_condition));
}

function weatherAdverseCondition(row) {
  const text = [
    row.warning_description,
    row.weather_condition,
    row.weather_description,
    row.summary,
    row.station_remark
  ].filter(Boolean).join(" ");
  const hazards = [];
  if (/\btsunami\b/i.test(text)) hazards.push("Tsunami");
  if (/\btyphoon\b|\btopan\b/i.test(text)) hazards.push("Typhoon");
  if (/\b(?:tropical\s+)?cyclone\b|\bsiklon(?:\s+tropis)?\b/i.test(text)) hazards.push("Cyclone");
  return Array.from(new Set(hazards)).join(" · ");
}

function weatherWarningReason(row) {
  const condition = weatherAdverseCondition(row);
  return condition ? `${condition} warning` : "";
}

function portWeatherAlertReason(row) {
  return row.location_type === "port" ? weatherWarningReason(row) : "";
}

function weatherVisibleRows() {
  const params = state.coastalWeatherParameters;
  return state.coastalWeatherRows.filter(row => (
    (state.coastalWeatherLocationType === "all" || row.location_type === state.coastalWeatherLocationType)
  )).filter(row => (
    state.coastalWeatherDataClass === "all" || row.data_class === state.coastalWeatherDataClass
  )).filter(row => (
    state.coastalWeatherPortStatus === "all" || row.port_operational_status === state.coastalWeatherPortStatus
  )).filter(row => (
    (row.location_type === "storm" && params.has("cyclone")) ||
    (row.location_type === "port" && params.size > 0) ||
    (params.has("rain") && hasRainSignal(row)) ||
    (params.has("wind") && (
      row.wind_speed_max_kmph != null || row.wind_speed_max_kn != null || row.gust_kmph != null
    )) ||
    (params.has("wave") && row.wave_height_max_m != null) ||
    (params.has("warning") && Boolean(weatherWarningReason(row))) ||
    (params.has("current") && row.current_speed_max_source != null) ||
    (params.has("visibility") && row.visibility_source != null) ||
    (params.has("air") && (
      row.temperature_min_c != null || row.temperature_max_c != null ||
      row.humidity_min_pct != null || row.humidity_max_pct != null
    )) ||
    (params.has("tide") && (row.high_tide_height_m != null || row.low_tide_height_m != null))
  ));
}

function weatherColor(severity) {
  if (severity === "warning") return "#c93036";
  if (severity === "advisory") return "#d68a1d";
  return "#2c91b4";
}

function weatherValue(value, suffix = "") {
  return value == null
    ? "Not quantified"
    : `${Number(value).toLocaleString()}${suffix ? ` ${suffix}` : ""}`;
}

function weatherRange(minimum, maximum, unit) {
  if (maximum == null && minimum == null) return "Not quantified";
  if (minimum == null || Number(minimum) === Number(maximum)) return weatherValue(maximum ?? minimum, unit);
  return `${weatherValue(minimum)}–${weatherValue(maximum, unit)}`;
}

function weatherPeriod(row) {
  const prefix = weatherForecastExpired(row) ? "Expired/stale · " : "";
  if (row.valid_from && row.valid_to) {
    const parseForecastTime = value => new Date(String(value).replace(" UTC", "Z").replace(" ", "T"));
    return `${prefix}${parseForecastTime(row.valid_from).toLocaleString()} – ${parseForecastTime(row.valid_to).toLocaleString()}`;
  }
  return prefix + (row.valid_date || row.source_issue_time || "Validity not supplied");
}

function weatherWindRange(row) {
  return row.wind_speed_min_kn != null || row.wind_speed_max_kn != null
    ? weatherRange(row.wind_speed_min_kn, row.wind_speed_max_kn, "kt")
    : weatherRange(row.wind_speed_min_kmph, row.wind_speed_max_kmph, "km/h");
}

function weatherDirectionRange(from, to, mode = "from") {
  const start = String(from || "").trim();
  const end = String(to || "").trim();
  if (!start && !end) return "";
  const prefix = mode === "toward" ? "Toward" : "From";
  if (!start || !end) return `${prefix} ${start || end}`;
  if (start.toLowerCase() === end.toLowerCase()) {
    return `${prefix} ${start} (steady direction)`;
  }
  return `${prefix} ${start}–${end}`;
}

function coastalPortDisplayName(row) {
  const name = String(row.location_name || row.zone_name || "Unknown").trim();
  if (row.location_type !== "port") return name;
  return name
    .replace(/\s+(?:coal|dry[- ]?bulk|container|oil|lng)\s+terminal\b/gi, "")
    .replace(/\s+\((?:coal|dry[- ]?bulk|container|oil|lng)\s+terminal\)$/i, "")
    .trim() || name;
}

function coastalWeatherTooltip(row) {
  const warningReason = weatherWarningReason(row);
  const warning = state.coastalWeatherParameters.has("warning") && warningReason
    ? `<div><span>Warning</span><strong>${escapeHtml(warningReason)}</strong></div>`
    : "";
  const rain = state.coastalWeatherParameters.has("rain")
    && (row.weather_condition || row.rainfall_category)
    ? `<div><span>Weather</span><strong>${escapeHtml(row.weather_condition || row.rainfall_category)}</strong></div>`
    : "";
  const wind = state.coastalWeatherParameters.has("wind") && (
    row.wind_speed_min_kn != null || row.wind_speed_max_kn != null ||
    row.wind_speed_min_kmph != null || row.wind_speed_max_kmph != null || row.gust_kmph != null
  )
    ? `<div><span>Wind</span><strong>${weatherWindRange(row)}</strong></div>`
    : "";
  const waves = state.coastalWeatherParameters.has("wave") && (row.wave_height_min_m != null || row.wave_height_max_m != null)
    ? `<div><span>Wave height</span><strong>${weatherRange(row.wave_height_min_m, row.wave_height_max_m, "m")}</strong></div>`
    : "";
  const current = state.coastalWeatherParameters.has("current") && row.current_speed_max_source != null
    ? `<div><span>Current (source)</span><strong>${weatherRange(row.current_speed_min_source, row.current_speed_max_source, row.current_speed_documented_unit || "")}</strong></div>`
    : "";
  const visibility = state.coastalWeatherParameters.has("visibility") && row.visibility_source != null
    ? `<div><span>Visibility</span><strong>${weatherValue(row.visibility_source, row.visibility_documented_unit || "")}</strong></div>`
    : "";
  const air = state.coastalWeatherParameters.has("air")
    ? (row.temperature_min_c != null || row.temperature_max_c != null
        ? `<div><span>Temperature</span><strong>${weatherRange(row.temperature_min_c, row.temperature_max_c, "°C")}</strong></div>` : "") +
      (row.humidity_min_pct != null || row.humidity_max_pct != null
        ? `<div><span>Humidity</span><strong>${weatherRange(row.humidity_min_pct, row.humidity_max_pct, "%")}</strong></div>` : "")
    : "";
  const tides = state.coastalWeatherParameters.has("tide")
    ? (row.high_tide_height_m != null
        ? `<div><span>High tide</span><strong>${weatherValue(row.high_tide_height_m, "m")}</strong></div>` : "") +
      (row.low_tide_height_m != null
        ? `<div><span>Low tide</span><strong>${weatherValue(row.low_tide_height_m, "m")}</strong></div>` : "")
    : "";
  const source = row.source_url
    ? `<a href="${escapeHtml(row.source_url)}" target="_blank" rel="noopener">Open ${escapeHtml(row.provider || "official")} source</a>`
    : "No quantified source entry";
  return `
    <div class="weather-tooltip">
      <span class="weather-tooltip-kicker">${escapeHtml(row.provider || "OFFICIAL")} · ${escapeHtml((row.location_type || "area").toUpperCase())}</span>
      <h3>${escapeHtml(coastalPortDisplayName(row))}</h3>
      ${warning}${rain}${wind}${waves}${current}${visibility}${air}${tides}
      <small>${escapeHtml(weatherPeriod(row))}</small>
      <small>${source} · forecast, not for navigation</small>
    </div>`;
}

function weatherDominantSignal(row) {
  if (weatherForecastExpired(row)) return null;
  const animated = state.coastalWeatherAnimated ? " animated" : "";
  const locationName = row.location_name || row.zone_name || (row.location_type === "port" ? "Port" : "Marine area");
  if (row.location_type === "storm" && state.coastalWeatherParameters.has("cyclone")) {
    return {
      kind: "cyclone",
      label: `${row.location_name}: ${row.alert_level || "active"} tropical-cyclone alert`,
      html: `<span class="weather-cyclone${animated} alert-${escapeAttr(String(row.alert_level || "green").toLowerCase())}" title="${escapeAttr(`${row.location_name}: active cyclone`) }">🌀</span>`
    };
  }
  const warningReason = weatherWarningReason(row);
  if (state.coastalWeatherParameters.has("warning") && warningReason) {
    return {
      kind: "warning",
      label: `${warningReason}: ${locationName}`,
      html: `<span class="weather-warning-dot${animated}" title="${escapeAttr(`${locationName}: ${warningReason}`)}"></span>`
    };
  }
  if (state.coastalWeatherParameters.has("rain") && hasRainSignal(row)) {
    return {
      kind: "rain",
      label: "Rain forecast",
      html: `<span class="weather-rain${animated}" title="Rain forecast"><i></i><i></i><i></i></span>`
    };
  }
  const wave = Number(row.wave_height_max_m || 0);
  const wind = Number(row.wind_speed_max_kn || row.wind_speed_max_kmph || row.gust_kmph || 0);
  if (state.coastalWeatherParameters.has("wave") && wave >= 2.5) {
    return {
      kind: "wave",
      label: "High waves",
      html: `<span class="weather-wave${animated}" title="High waves"><i></i><i></i></span>`
    };
  }
  if (state.coastalWeatherParameters.has("wind") && wind >= 20) {
    return {
      kind: "wind",
      label: "Strong wind",
      html: `<span class="weather-wind${animated}" title="Strong wind"><i></i><i></i><i></i></span>`
    };
  }
  if (state.coastalWeatherParameters.has("current") && row.current_speed_max_source != null) {
    return {
      kind: "current",
      label: "Ocean current",
      html: `<span class="weather-current${animated}" title="Ocean current"><i></i><i></i></span>`
    };
  }
  if (state.coastalWeatherParameters.has("visibility") && row.visibility_source != null) {
    return {
      kind: "visibility",
      label: "Visibility forecast",
      html: `<span class="weather-data-symbol weather-visibility-symbol" title="Visibility forecast">VIS</span>`
    };
  }
  if (state.coastalWeatherParameters.has("tide") && (row.high_tide_height_m != null || row.low_tide_height_m != null)) {
    return {
      kind: "tide",
      label: "Tide forecast",
      html: `<span class="weather-data-symbol weather-tide-symbol" title="Tide forecast">↕</span>`
    };
  }
  if (state.coastalWeatherParameters.has("air") && (row.temperature_min_c != null || row.temperature_max_c != null)) {
    return {
      kind: "air",
      label: "Air conditions",
      html: `<span class="weather-data-symbol weather-air-symbol" title="Temperature and humidity">°C</span>`
    };
  }
  if (state.coastalWeatherParameters.has("wave") && row.wave_height_max_m != null) {
    return {
      kind: "wave",
      label: "Wave forecast",
      html: `<span class="weather-wave${animated}" title="Wave forecast"><i></i><i></i></span>`
    };
  }
  if (state.coastalWeatherParameters.has("wind") && wind) {
    return {
      kind: "wind",
      label: "Wind forecast",
      html: `<span class="weather-wind${animated}" title="Wind forecast"><i></i><i></i><i></i></span>`
    };
  }
  return null;
}

function weatherSymbolHtml(row) {
  const signal = weatherDominantSignal(row);
  if (!signal) return "";
  const showRain = state.coastalWeatherParameters.has("rain") && hasRainSignal(row);
  const secondaryRain = showRain && signal.kind !== "rain"
    ? `<span class="weather-secondary-signal" aria-label="Rain forecast"><span class="weather-rain${state.coastalWeatherAnimated ? " animated" : ""}" title="Rain forecast"><i></i><i></i><i></i></span></span>`
    : "";
  return `<div class="weather-symbols weather-symbol-single signal-${signal.kind}${secondaryRain ? " has-secondary-rain" : ""} severity-${row.severity}" aria-label="${escapeAttr(signal.label)}">${signal.html}${secondaryRain}</div>`;
}

function weatherSignalIsNoteworthy(row) {
  const wave = Number(row.wave_height_max_m || 0);
  const wind = Number(row.wind_speed_max_kn || row.wind_speed_max_kmph || row.gust_kmph || 0);
  return hasRainSignal(row) || Boolean(weatherWarningReason(row)) || wave > 2.5 || wind >= 20;
}

function weatherDetailEntries(row) {
  if (row.location_type === "storm") {
    const ports = Array.isArray(row.affected_ports) ? row.affected_ports : [];
    const portText = ports.length
      ? ports.slice(0, 12).map(port => `${port.port_name}${port.country ? ` (${port.country})` : ""} · ${Number(port.distance_to_forecast_track_km).toLocaleString()} km`).join("; ")
      : "No catalogue ports inside the current forecast-track corridor";
    return [
      { label: "Ocean / sea", value: [row.basin, row.ocean_or_sea].filter(Boolean).join(" · ") },
      { label: "Latest reported position", value: `${Number(row.latitude).toFixed(2)}°, ${Number(row.longitude).toFixed(2)}°` },
      { label: "Latest event time", value: row.source_last_observed_at },
      { label: "Active-alert basis", value: row.validity_basis },
      { label: "Track timing", value: row.forecast_timing_resolution },
      { label: "Intensity", value: row.weather_condition || "Tropical cyclone" },
      { label: "Maximum wind", value: row.max_wind_kn == null ? "Not published" : `${Number(row.max_wind_kn).toLocaleString()} kt · ${Number(row.max_wind_kmph).toLocaleString()} km/h` },
      { label: "Moving", value: row.movement_bearing_deg == null ? row.movement_direction : `${row.movement_direction} · ${Number(row.movement_bearing_deg).toFixed(0)}°` },
      { label: "Possible landfall / coastal impact", value: row.possible_landfall },
      { label: "Affected countries", value: Array.isArray(row.affected_countries) && row.affected_countries.length ? row.affected_countries.join(", ") : "None identified in current alert" },
      { label: `Ports in ${Number(row.impact_radius_km).toLocaleString()} km corridor`, value: portText },
      { label: "Port-impact method", value: row.impact_methodology },
      { label: "Originating forecast agency", value: row.source_agency || "RSMC / TCWC" },
      { label: "Forecast basis", value: row.forecast_basis },
    ].filter(item => item.value && item.value !== "Not quantified");
  }
  const details = [];
  const add = (label, value) => {
    if (value !== null && value !== undefined && String(value).trim() && value !== "Not quantified") {
      details.push({ label, value: String(value) });
    }
  };
  add("Weather", row.weather_condition || row.rainfall_category);
  add("Port operating status", row.location_type === "port" ? (row.port_operational_status || "Not reported") : null);
  add("Operational notice", row.operational_notice);
  add("Next 24 hours", row.forecast_24h);
  add("Next 72 hours", row.forecast_72h);
  add("Adverse weather", weatherAdverseCondition(row) || "None reported");
  if (row.wind_speed_min_kn != null || row.wind_speed_max_kn != null || row.wind_speed_min_kmph != null || row.wind_speed_max_kmph != null) {
    add("Wind speed", weatherWindRange(row));
  }
  add("Maximum gust", row.gust_kmph == null ? null : weatherValue(row.gust_kmph, "km/h"));
  add("Wind direction", weatherDirectionRange(row.wind_direction_from, row.wind_direction_to, "from"));
  if (row.wave_height_min_m != null || row.wave_height_max_m != null) {
    add("Wave height", weatherRange(row.wave_height_min_m, row.wave_height_max_m, "m"));
  }
  add("Wave category", row.wave_category);
  add("Wave description", row.wave_description);
  add("Port weather risk", row.weather_risk_level ? `${row.weather_risk_level} · score ${row.weather_risk_score}` : null);
  add("Operational impact", Array.isArray(row.operational_impacts) ? row.operational_impacts.join("; ") : row.operational_impacts);
  if (row.current_speed_min_source != null || row.current_speed_max_source != null) {
    add(`Current speed (${row.provider || "official"} source)`, weatherRange(row.current_speed_min_source, row.current_speed_max_source, row.current_speed_documented_unit || ""));
  }
  add("Current direction", weatherDirectionRange(row.current_direction_from, row.current_direction_to, "toward"));
  add("Visibility", row.visibility_source == null ? null : weatherValue(row.visibility_source, row.visibility_documented_unit || ""));
  add("Official marine area", row.marine_area);
  add("Offshore wave area", row.offshore_marine_area);
  add("Forecast basis", row.forecast_basis);
  add("Data classification", row.data_class ? row.data_class.replaceAll("_", " ") : null);
  add("Data confidence", row.data_confidence ? `${row.data_confidence} · quality ${row.quality_score}/100` : null);
  add("Freshness", row.freshness_status ? `${row.freshness_status}${row.freshness_age_hours == null ? "" : ` · ${row.freshness_age_hours} h`}` : null);
  add("Source authority", row.source_authority);
  if (row.temperature_min_c != null || row.temperature_max_c != null) {
    add("Temperature", weatherRange(row.temperature_min_c, row.temperature_max_c, "°C"));
  }
  if (row.humidity_min_pct != null || row.humidity_max_pct != null) {
    add("Humidity", weatherRange(row.humidity_min_pct, row.humidity_max_pct, "%"));
  }
  add("Forecast tide height", row.tide_height_m == null ? null : weatherValue(row.tide_height_m, "m"));
  add("High tide", row.high_tide_height_m == null ? null : `${weatherValue(row.high_tide_height_m, "m")} · ${row.high_tide_time || "time unavailable"}`);
  add("Low tide", row.low_tide_height_m == null ? null : `${weatherValue(row.low_tide_height_m, "m")} · ${row.low_tide_time || "time unavailable"}`);
  add("Station note", row.station_remark);
  return details;
}

function weatherWorkspaceRows() {
  const query = state.coastalWeatherQuery;
  return state.coastalWeatherRows
    .filter(row => state.coastalWeatherLocationType === "all" || row.location_type === state.coastalWeatherLocationType)
    .filter(row => state.coastalWeatherDataClass === "all" || row.data_class === state.coastalWeatherDataClass)
    .filter(row => state.coastalWeatherPortStatus === "all" || row.port_operational_status === state.coastalWeatherPortStatus)
    .filter(row => !query || `${row.location_name || row.zone_name || ""} ${row.country || ""} ${row.weather_condition || ""} ${row.basin || ""} ${row.ocean_or_sea || ""} ${(row.affected_countries || []).join?.(" ") || ""}`.toLowerCase().includes(query))
    .sort((a, b) => {
      const severityRank = { warning: 0, advisory: 1, normal: 2 };
      const adverseRank = row => weatherAdverseCondition(row) ? 0 : 1;
      return adverseRank(a) - adverseRank(b) ||
        (severityRank[a.severity] ?? 3) - (severityRank[b.severity] ?? 3) ||
        String(a.country || "").localeCompare(String(b.country || "")) ||
        String(a.location_name || a.zone_name || "").localeCompare(String(b.location_name || b.zone_name || ""));
    });
}

function renderWeatherWorkspace() {
  if (state.coastalWeatherView === "outlook" || state.coastalWeatherView === "disruptions") return;
  const table = document.getElementById("weather-workspace-table");
  const cards = document.getElementById("weather-workspace-cards");
  if (!table || !cards) return;
  const rows = weatherWorkspaceRows();
  const typeLabel = state.coastalWeatherLocationType === "port"
    ? "ports" : state.coastalWeatherLocationType === "water" ? "marine areas" : state.coastalWeatherLocationType === "storm" ? "cyclones and typhoons" : "ports, marine areas and tropical cyclones";
  document.getElementById("weather-workspace-count").textContent = rows.length && rows.every(row => row.location_type === "storm")
    ? `${rows.length.toLocaleString()} active storms`
    : `${rows.length.toLocaleString()} forecasts`;
  document.getElementById("weather-surface-subtitle").textContent =
    `${typeLabel} · ${state.coastalWeatherHours ? `+${state.coastalWeatherHours} hours` : "current forecast"}`;
  const commonColumns = [
    ["Location", row => coastalPortDisplayName(row)],
    ["Country", row => row.country || "—"],
    ["Type", row => row.location_type === "port" ? "Port" : "Marine area"],
    ["Forecast area", row => row.marine_area || "—"],
    ["Condition", row => row.weather_condition || row.rainfall_category || "—"],
    ["Wind", row => (row.wind_speed_max_kn != null || row.wind_speed_max_kmph != null) ? weatherWindRange(row) : "—"],
    ["Waves", row => row.wave_height_max_m == null ? "—" : weatherRange(row.wave_height_min_m, row.wave_height_max_m, "m")],
    ["Port risk", row => row.weather_risk_level || "—"],
    ["Port status", row => row.location_type === "port" ? (row.port_operational_status || "Not reported") : "—"],
    ["Data basis", row => row.data_class ? row.data_class.replaceAll("_", " ") : "—"],
    ["Freshness", row => row.freshness_status || "unknown"],
    ["Adverse weather", row => weatherAdverseCondition(row) || "—"]
  ];
  const portColumns = [
    ["Current", row => row.current_speed_max_source == null ? "—" : weatherRange(row.current_speed_min_source, row.current_speed_max_source, row.current_speed_documented_unit || ""), row => row.current_speed_max_source != null],
    ["Temperature", row => row.temperature_max_c == null ? "—" : weatherRange(row.temperature_min_c, row.temperature_max_c, "°C"), row => row.temperature_max_c != null],
    ["Tide", row => row.high_tide_height_m == null ? "—" : weatherValue(row.high_tide_height_m, "m"), row => row.high_tide_height_m != null]
  ].filter(([, , hasValue]) => rows.some(hasValue)).map(([label, value]) => [label, value]);
  const cycloneColumns = [
    ["Storm", row => row.location_name || "Unknown"],
    ["Ocean / sea", row => row.ocean_or_sea || row.basin || "—"],
    ["Alert", row => row.alert_level || "—"],
    ["Intensity", row => row.weather_condition || "—"],
    ["Maximum wind", row => row.max_wind_kn == null ? "—" : `${Number(row.max_wind_kn).toLocaleString()} kt`],
    ["Moving", row => row.movement_direction || "—"],
    ["Possible impact area", row => (row.affected_countries || []).join(", ") || "Offshore / not identified"],
    ["Ports in corridor", row => String(row.affected_port_count ?? 0)],
    ["Updated", row => row.issued_at ? new Date(row.issued_at).toLocaleString() : "—"]
  ];
  const cycloneOnly = state.coastalWeatherLocationType === "storm" || state.coastalWeatherSource === "cyclones";
  const columns = cycloneOnly ? cycloneColumns : state.coastalWeatherLocationType === "port" ? [...commonColumns, ...portColumns] : commonColumns;
  const cycloneMeta = state.coastalWeatherProviderMeta.get("cyclone");
  const emptyMessage = cycloneOnly && cycloneMeta?.feed_status === "no_active_events"
    ? `${cycloneMeta.status_message || "No active tropical cyclones are currently reported."} Last successful check: ${new Date(cycloneMeta.last_successful_check_at || cycloneMeta.fetched_at).toLocaleString()}. The feed is working; the map will populate automatically when GDACS reports an active cyclone or typhoon.`
    : "No forecasts match these filters.";
  table.innerHTML = rows.length ? `<table><thead><tr>${columns.map(([label]) => `<th>${escapeHtml(label)}</th>`).join("")}<th></th></tr></thead><tbody>${rows.map(row => `<tr class="severity-${weatherAdverseCondition(row) ? "warning" : "normal"}">${columns.map(([, value]) => `<td>${escapeHtml(value(row))}</td>`).join("")}<td><button type="button" data-weather-location="${escapeAttr(row.location_id)}">Details</button></td></tr>`).join("")}</tbody></table>` : `<div class="weather-empty-state">${escapeHtml(emptyMessage)}</div>`;
  cards.innerHTML = rows.length ? rows.slice(0, 160).map(row => {
    const details = weatherDetailEntries(row);
    const warning = weatherWarningReason(row);
    const displaySeverity = warning ? "warning" : "normal";
    const statusLabel = row.alert_level || (row.location_type === "port" ? row.port_operational_status : null) || row.weather_risk_level || displaySeverity;
    const locationType = row.location_type === "storm" ? "TROPICAL CYCLONE" : row.location_type === "port" ? "PORT" : "MARINE AREA";
    return `<article class="weather-workspace-card severity-${displaySeverity}">
      <header><div><span>${escapeHtml(row.provider || "Official")} · ${locationType}</span><h2>${escapeHtml(coastalPortDisplayName(row))}</h2></div><b>${escapeHtml(statusLabel)}</b></header>
      <p class="weather-workspace-period">${escapeHtml(weatherPeriod(row))}</p>
      <p class="weather-workspace-provenance">${escapeHtml((row.data_class || "official forecast").replaceAll("_", " "))} · ${escapeHtml(row.data_confidence || "Confidence unknown")} confidence · ${escapeHtml(row.freshness_status || "freshness unknown")}</p>
      ${warning ? `<p class="weather-workspace-warning">${escapeHtml(warning)}</p>` : ""}
      ${row.location_type === "storm" ? `<div class="cyclone-card-motion" aria-label="Forecast movement ${escapeAttr(row.movement_direction || "unknown")}"><span>🌀</span><i></i><b>➤</b><small>${escapeHtml(row.movement_direction || "Direction not published")}</small></div>` : ""}
      <div class="weather-workspace-metrics">${details.map(item => `<div><span>${escapeHtml(item.label)}</span><strong>${escapeHtml(item.value)}</strong></div>`).join("")}</div>
      ${row.location_type !== "storm" && (row.weather_description || row.summary) ? `<p class="weather-workspace-summary">${escapeHtml(row.weather_description || row.summary)}</p>` : ""}
      <button type="button" data-weather-location="${escapeAttr(row.location_id)}">${row.location_type === "storm" ? "Open cyclone details" : "Open detailed forecast"}</button>
    </article>`;
  }).join("") : `<div class="weather-empty-state">${escapeHtml(emptyMessage)}</div>`;
  document.querySelectorAll("[data-weather-location]").forEach(button => {
    button.addEventListener("click", () => {
      const row = state.coastalWeatherRows.find(item => item.location_id === button.dataset.weatherLocation);
      if (row) showCoastalWeatherCard(row);
    });
  });
}

function showCoastalWeatherCard(row) {
  const card = document.getElementById("port-card");
  card.classList.remove("port-spec-card");
  card.classList.add("weather-detail-card");
  const warningReason = weatherWarningReason(row);
  const severity = warningReason ? "Warning" : "Normal";
  const sourceLink = row.source_url
    ? `<a class="official-port-link weather-source-link" href="${escapeAttr(row.source_url)}" target="_blank" rel="noopener">Open official ${escapeHtml(row.provider || "weather")} source</a>`
    : "";
  const details = weatherDetailEntries(row);
  const summary = row.location_type === "storm" ? null : row.weather_description || row.summary;
  const portAlert = portWeatherAlertReason(row);
  const cycloneMotion = row.location_type === "storm"
    ? `<div class="cyclone-card-motion cyclone-card-motion-large" aria-label="Forecast movement ${escapeAttr(row.movement_direction || "unknown")}"><span>🌀</span><i></i><b>➤</b><small>Forecast movement: ${escapeHtml(row.movement_direction || "not published")}</small></div>`
    : "";
  const sourceCaveat = row.location_type === "storm"
    ? ` GDACS aggregates the originating ${escapeHtml(row.source_agency || "RSMC / TCWC")} advisory. Affected ports are HRP proximity estimates and do not mean a port is closed. ${escapeHtml(row.forecast_disclaimer || "Track and landfall can change with each advisory.")}`
    : row.provider_code === "bmkg"
      ? " BMKG documents the current field as cm/s but its port pages also present currents in knots; visibility has no declared API unit. Those values are shown without inferred conversion."
      : " Port values mapped from a marine area are labelled as area-based forecasts, not port observations.";
  document.getElementById("port-card-content").innerHTML =
    `<span class="detail-eyebrow">${escapeHtml(row.provider || "Official")} ${escapeHtml(row.location_type === "storm" ? "tropical-cyclone alert" : row.location_type === "port" ? "port forecast" : "marine-area forecast")}</span>` +
    `<h2>${escapeHtml(coastalPortDisplayName(row))}</h2>` +
    `<p class="detail-meta">${escapeHtml(weatherPeriod(row))}</p>` +
    (portAlert ? `<div class="weather-port-alert-banner"><strong>Adverse weather</strong><span>${escapeHtml(portAlert)}</span></div>` : "") +
    `<div class="weather-card-severity severity-${warningReason ? "warning" : "normal"}">${escapeHtml(row.location_type === "storm" ? `${row.alert_level || "Active"} GDACS alert` : row.weather_risk_level ? `${row.weather_risk_level} port risk` : severity)}</div>` +
    (warningReason && !portAlert ? `<p class="weather-card-warning-copy">${escapeHtml(warningReason)}</p>` : "") +
    cycloneMotion +
    `<div class="detail-grid weather-detail-grid">${details.map(item => detailCell(item.label, item.value)).join("")}</div>` +
    (summary ? `<p class="weather-card-summary">${escapeHtml(summary)}</p>` : "") +
    sourceLink +
    `<p class="detail-note">Official forecast, not a live observation and not for navigation. Source: ${escapeHtml(row.provider || "official meteorological agency")}.${sourceCaveat}${row.risk_methodology ? ` Risk: ${escapeHtml(row.risk_methodology)}.` : ""}</p>`;
  card.classList.add("open");
  card.setAttribute("aria-hidden", "false");
}

function renderCoastalWeather() {
  if (!state.weatherLayer || !state.weatherSymbolLayer) return;
  state.weatherLayer.clearLayers();
  state.weatherSymbolLayer.clearLayers();
  if (!state.coastalWeatherEnabled) return;
  const rows = weatherVisibleRows().filter(row => !weatherForecastExpired(row));
  const mapZoom = state.map.getZoom();
  const symbolCells = new Set();
  rows.forEach(row => {
    const color = row.location_type === "port" ? "#2c91b4" : weatherColor(row.severity);
    const darkMap = state.mapSkin === "dark" || state.mapSkin === "satellite";
    const polygonStroke = darkMap ? "#f2f5f6" : "#17232b";
    const openWeatherDetails = event => {
      if (event?.originalEvent) L.DomEvent.stopPropagation(event.originalEvent);
      showCoastalWeatherCard(row);
    };
    if (row.location_type === "storm") {
      const alertColor = row.alert_level === "Red" ? "#b4141f" : row.alert_level === "Orange" ? "#e56a1b" : "#f0b429";
      const observedTrack = Array.isArray(row.observed_track) ? row.observed_track : [];
      const forecastTrack = Array.isArray(row.forecast_track) ? row.forecast_track : [];
      if (observedTrack.length > 1) {
        L.polyline(observedTrack, { color: "#536779", weight: 2, opacity: 0.8, className: "cyclone-observed-track" }).addTo(state.weatherLayer);
      }
      if (forecastTrack.length > 1) {
        const forecastLine = L.polyline(forecastTrack, {
          color: alertColor, weight: 3, opacity: 0.95, dashArray: "10 8",
          className: state.coastalWeatherAnimated ? "cyclone-forecast-track animated" : "cyclone-forecast-track"
        }).bindTooltip(`<strong>${escapeHtml(row.location_name)}</strong><br>Forecast movement: ${escapeHtml(row.movement_direction || "not published")}<br>Click for ports and landfall context`, { sticky: true, className: "weather-leaflet-tooltip" });
        forecastLine.on("click", openWeatherDetails);
        forecastLine.addTo(state.weatherLayer);
      }
      if (row.forecast_cone) {
        const cone = L.geoJSON(row.forecast_cone, { interactive: true, style: {
          color: alertColor, weight: 1.2, opacity: 0.8, fillColor: alertColor, fillOpacity: 0.07, dashArray: "5 4"
        }});
        cone.on("click", openWeatherDetails);
        cone.eachLayer(layer => layer.on("click", openWeatherDetails));
        cone.addTo(state.weatherLayer);
      }
      (row.affected_ports || []).slice(0, mapZoom >= 5 ? 30 : 12).forEach(port => {
        const portMarker = L.circleMarker([Number(port.latitude), Number(port.longitude)], {
          radius: mapZoom >= 6 ? 4 : 2.7, color: "#fff", weight: 1,
          fillColor: "#8a3ffc", fillOpacity: 0.92
        }).bindTooltip(`<strong>${escapeHtml(port.port_name)}</strong><br>${escapeHtml(port.country || "")}${port.country ? " · " : ""}${Number(port.distance_to_forecast_track_km).toLocaleString()} km from forecast track<br>Proximity estimate; not a closure notice`, { className: "weather-leaflet-tooltip" });
        portMarker.on("click", openWeatherDetails);
        portMarker.addTo(state.weatherLayer);
      });
      const stormMarker = L.marker([Number(row.latitude), Number(row.longitude)], {
        interactive: true, keyboard: true, title: `Open ${row.location_name} cyclone details`,
        icon: L.divIcon({
          className: "weather-symbol-marker cyclone-map-marker",
          html: `<span class="weather-cyclone${state.coastalWeatherAnimated ? " animated" : ""} alert-${escapeAttr(String(row.alert_level || "green").toLowerCase())}">🌀</span><b>${escapeHtml(String(row.storm_name || row.location_name).replace(/^(Tropical Cyclone|Cyclone)\s+/i, ""))}</b>`,
          iconSize: [92, 42], iconAnchor: [21, 21]
        })
      }).bindTooltip(`<strong>${escapeHtml(row.location_name)}</strong><br>${escapeHtml(row.weather_condition || "Tropical cyclone")}<br>${Number(row.max_wind_kn || 0).toLocaleString()} kt · moving ${escapeHtml(row.movement_direction || "unknown")}`, { className: "weather-leaflet-tooltip" });
      stormMarker.on("click", openWeatherDetails);
      stormMarker.addTo(state.weatherSymbolLayer);
      return;
    }
    let center = null;
    if (row.geometry) {
      const polygon = L.geoJSON(row.geometry, {
      interactive: state.coastalWeatherPolygonsVisible,
      style: {
        color: polygonStroke,
        weight: row.severity === "warning" ? 1.35 : 0.9,
        opacity: darkMap ? 0.9 : 0.82,
        fill: false,
        fillOpacity: 0,
        dashArray: row.severity === "normal" ? "4 3" : null
      }
      });
      center = polygon.getBounds().getCenter();
      if (state.coastalWeatherPolygonsVisible) {
        polygon.bindTooltip(coastalWeatherTooltip(row), {
          sticky: true,
          direction: "top",
          className: "weather-leaflet-tooltip",
          opacity: 1
        });
        polygon.on("click", openWeatherDetails);
        polygon.eachLayer(layer => layer.on("click", openWeatherDetails));
        polygon.addTo(state.weatherLayer);
      }
    } else if (row.latitude != null && row.longitude != null) {
      center = L.latLng(Number(row.latitude), Number(row.longitude));
      const marker = L.circleMarker(center, {
        radius: row.location_type === "port" ? (mapZoom >= 7 ? 6 : 5) : (mapZoom >= 7 ? 5 : 3.5),
        color: "#ffffff",
        weight: row.location_type === "port" ? 1.5 : 1,
        fillColor: color,
        fillOpacity: 0.95,
        interactive: true
      }).bindTooltip(coastalWeatherTooltip(row), {
        sticky: true,
        direction: "top",
        className: "weather-leaflet-tooltip",
        opacity: 1
      });
      marker.on("click", openWeatherDetails);
      marker.addTo(state.weatherLayer);
      if (row.location_type === "port") {
        const hitTarget = L.circleMarker(center, {
          radius: mapZoom >= 7 ? 14 : 11,
          stroke: false,
          fill: true,
          fillColor: "#2c91b4",
          fillOpacity: 0.001,
          interactive: true,
          bubblingMouseEvents: false
        });
        hitTarget.on("click", openWeatherDetails);
        hitTarget.addTo(state.weatherLayer);
      }
    }
    if (!center) return;
    const portAlert = state.coastalWeatherParameters.has("warning")
      ? portWeatherAlertReason(row)
      : "";
    if (row.location_type === "port" && !portAlert && !weatherPortVisibleAtZoom(row, mapZoom)) return;
    if (
      row.location_type === "water" && row.provider_code === "bmkg" &&
      mapZoom <= 5 && !weatherSignalIsNoteworthy(row)
    ) return;
    if (row.location_type === "water" && row.provider_code === "bmkg" && mapZoom < 8) {
      const cellSize = mapZoom <= 5 ? 8 : mapZoom === 6 ? 5 : 3;
      const cell = `${Math.round(center.lat / cellSize)}:${Math.round(center.lng / cellSize)}`;
      if (symbolCells.has(cell)) return;
      symbolCells.add(cell);
    }
    const symbolHtml = weatherSymbolHtml(row);
    if (!symbolHtml) return;
    const weatherMarker = L.marker(center, {
      interactive: true,
      keyboard: true,
      title: `Open ${coastalPortDisplayName(row)} weather report`,
      icon: L.divIcon({
        className: "weather-symbol-marker",
        html: symbolHtml,
        iconSize: [34, 34],
        iconAnchor: [17, 17]
      })
    });
    weatherMarker.on("click", openWeatherDetails);
    weatherMarker.addTo(state.weatherSymbolLayer);
  });
  document.getElementById("weather-layer-count").textContent =
    rows.length
      ? (rows.every(row => row.location_type === "storm") ? `${rows.length} active storms` : `${rows.length} forecasts`)
      : state.coastalWeatherSource === "cyclones" && state.coastalWeatherProviderMeta.get("cyclone")?.feed_status === "no_active_events"
        ? "No active storms"
        : "No values";
}

function loadAisPreferences() {
  try {
    const mode = window.localStorage.getItem("hrp-ais-display-mode");
    state.aisDisplayMode = mode === "selected" ? "selected" : "all";
    const typeFilter = window.localStorage.getItem("hrp-ais-type-filter");
    state.aisTypeFilter = new Set(["cargo_tanker", "cargo", "tanker", "all"])
      .has(typeFilter)
      ? typeFilter
      : "cargo_tanker";
    const allowedRegions = new Set(["current", ...Object.keys(AIS_REGION_BOUNDS)]);
    const savedRegions = JSON.parse(
      window.localStorage.getItem("hrp-ais-regions") || "null"
    );
    const regions = Array.isArray(savedRegions)
      ? savedRegions.filter(region => allowedRegions.has(region))
      : DEFAULT_AIS_REGIONS;
    state.aisRegions = new Set(regions.length ? regions : DEFAULT_AIS_REGIONS);
    if (state.aisRegions.has("world")) state.aisRegions = new Set(["world"]);
    const saved = JSON.parse(
      window.localStorage.getItem("hrp-ais-watchlist") || "[]"
    );
    state.aisWatchlist = new Map(
      (Array.isArray(saved) ? saved : [])
        .filter(vessel => /^\d{9}$/.test(String(vessel.mmsi || "")))
        .slice(0, 50)
        .map(vessel => [String(vessel.mmsi), vessel])
    );
  } catch {
    state.aisDisplayMode = "all";
    state.aisTypeFilter = "cargo_tanker";
    state.aisRegions = new Set(DEFAULT_AIS_REGIONS);
    state.aisWatchlist = new Map();
  }
  document.getElementById("ais-display-mode").value = state.aisDisplayMode;
  document.getElementById("ais-type-filter").value = state.aisTypeFilter;
  document.querySelectorAll("#ais-region-options input").forEach(input => {
    input.checked = state.aisRegions.has(input.value);
  });
  updateAisRegionSummary();
  renderAisWatchlist();
}

function saveAisPreferences() {
  try {
    window.localStorage.setItem("hrp-ais-display-mode", state.aisDisplayMode);
    window.localStorage.setItem("hrp-ais-type-filter", state.aisTypeFilter);
    window.localStorage.setItem(
      "hrp-ais-regions",
      JSON.stringify(Array.from(state.aisRegions))
    );
    window.localStorage.setItem(
      "hrp-ais-watchlist",
      JSON.stringify(Array.from(state.aisWatchlist.values()))
    );
  } catch {
    // Browser storage can be unavailable in privacy-restricted sessions.
  }
}

function updateAisRegionSummary() {
  const summary = document.getElementById("ais-region-summary");
  if (!summary) return;
  if (state.aisRegions.has("world")) {
    summary.textContent = "Worldwide";
  } else if (state.aisRegions.size === 1 && state.aisRegions.has("current")) {
    summary.textContent = "Current map";
  } else {
    summary.textContent = `${state.aisRegions.size} selected`;
  }
}

function aisVesselInSelectedRegions(vessel) {
  if (state.aisRegions.has("world")) return true;
  const lat = Number(vessel.lat);
  const lon = Number(vessel.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return false;
  if (
    state.aisRegions.has("current")
    && state.map?.getBounds().contains([lat, lon])
  ) {
    return true;
  }
  return Array.from(state.aisRegions).some(region => {
    const bounds = AIS_REGION_BOUNDS[region];
    if (!bounds) return false;
    return (
      lat >= bounds[0][0] && lat <= bounds[1][0]
      && lon >= bounds[0][1] && lon <= bounds[1][1]
    );
  });
}

function addAisWatchlistVessels(vessels) {
  vessels.slice(0, 50).forEach(vessel => {
    const mmsi = String(vessel.mmsi || "");
    if (!/^\d{9}$/.test(mmsi)) return;
    state.aisWatchlist.set(mmsi, {
      mmsi,
      imo: vessel.imo || "",
      name: vessel.name || `MMSI ${mmsi}`
    });
  });
  while (state.aisWatchlist.size > 50) {
    const oldest = state.aisWatchlist.keys().next().value;
    state.aisWatchlist.delete(oldest);
  }
  saveAisPreferences();
  renderAisWatchlist();
}

function removeAisWatchlistVessel(mmsi) {
  state.aisWatchlist.delete(String(mmsi));
  saveAisPreferences();
  renderAisWatchlist();
  renderAisVessels();
  if (state.aisEnabled && state.aisDisplayMode === "selected") {
    refreshAisLayer();
  }
}

function renderAisWatchlist() {
  const container = document.getElementById("ais-watchlist");
  if (!state.aisWatchlist.size) {
    container.innerHTML = "<span>No selected vessels.</span>";
    return;
  }
  container.innerHTML = Array.from(state.aisWatchlist.values())
    .map(vessel => `
      <button type="button" data-ais-remove="${escapeAttr(vessel.mmsi)}"
        title="Remove ${escapeAttr(vessel.name)}">
        <strong>${escapeHtml(vessel.name)}</strong>
        <small>${escapeHtml(vessel.mmsi)}</small>
        <i aria-hidden="true">×</i>
      </button>
    `)
    .join("");
  container.querySelectorAll("[data-ais-remove]").forEach(button => {
    button.addEventListener("click", () => {
      removeAisWatchlistVessel(button.dataset.aisRemove);
    });
  });
}

function displayedAisVessels() {
  return state.aisVessels.filter(vessel => {
    if (
      state.aisDisplayMode === "selected"
      && !state.aisWatchlist.has(String(vessel.mmsi || ""))
    ) {
      return false;
    }
    // Explicitly selected/search-added vessels stay visible across region/type filters.
    if (state.aisWatchlist.has(String(vessel.mmsi || ""))) return true;
    if (
      state.aisDisplayMode !== "selected"
      && !aisVesselInSelectedRegions(vessel)
    ) {
      return false;
    }
    const category = aisVesselTypeCategory(vessel.ship_type);
    if (state.aisTypeFilter === "all") return true;
    if (state.aisTypeFilter === "cargo") return category === "cargo";
    if (state.aisTypeFilter === "tanker") return category === "tanker";
    return category === "cargo" || category === "tanker" || category === "unknown";
  });
}

function aisVesselTypeCategory(value) {
  const type = Number(value);
  if (!Number.isFinite(type)) return "unknown";
  if (type >= 70 && type <= 79) return "cargo";
  if (type >= 80 && type <= 89) return "tanker";
  if (type >= 60 && type <= 69) return "passenger";
  if (type >= 40 && type <= 49) return "high_speed";
  if (type === 30) return "fishing";
  if ([31, 32, 52].includes(type)) return "tug_tow";
  if ([36, 37].includes(type)) return "pleasure";
  if (type >= 33 && type <= 59) return "special";
  if (type >= 90 && type <= 99) return "other";
  return "unknown";
}

function aisVesselTypeLabel(value) {
  const labels = {
    cargo: "Cargo vessel",
    tanker: "Tanker",
    passenger: "Passenger vessel",
    high_speed: "High-speed craft",
    fishing: "Fishing vessel",
    tug_tow: "Tug / towing vessel",
    pleasure: "Sailing / pleasure craft",
    special: "Special-purpose vessel",
    other: "Other vessel",
    unknown: "Type not yet received"
  };
  return labels[aisVesselTypeCategory(value)];
}

function setAisStatus(text, kind = "") {
  const element = document.getElementById("ais-status");
  element.textContent = text;
  element.dataset.kind = kind;
}

async function setAisEnabled(enabled) {
  state.aisEnabled = Boolean(enabled);
  window.clearInterval(state.aisRefreshTimer);
  state.aisRefreshTimer = null;
  if (!state.aisEnabled) {
    clearAisVessels(false);
    if (state.map && typeof state.map.hasLayer === "function") {
      if (state.map.hasLayer(state.aisLayer)) state.map.removeLayer(state.aisLayer);
      if (state.map.hasLayer(state.aisTrailLayer)) state.map.removeLayer(state.aisTrailLayer);
    }
    document.getElementById("ais-layer-count").textContent = "Off";
    setAisStatus("AIS layer is switched off.");
    updateMapStatus();
    return;
  }
  try {
    const response = await fetch("/api/ais/status");
    const status = await response.json();
    const canPublicHormuz = Boolean(
      status.hormuz_public_available && (state.aisRegions.has("hormuz") || state.aisRegions.has("gulf"))
    );
    if (!status.configured && !canPublicHormuz) {
      document.getElementById("ais-enabled").checked = false;
      state.aisEnabled = false;
      document.getElementById("ais-layer-count").textContent = "Setup";
      setAisStatus(
        "Add AISSTREAM_API_KEY to the server environment, or select Strait of Hormuz.",
        "error"
      );
      return;
    }
    if (state.map && typeof state.map.hasLayer === "function") {
      if (!state.map.hasLayer(state.aisLayer)) state.aisLayer.addTo(state.map);
      if (!state.map.hasLayer(state.aisTrailLayer)) state.aisTrailLayer.addTo(state.map);
    }
    setAisStatus(
      status.configured
        ? "Connecting to live AIS + Hormuz feed…"
        : "Loading Strait of Hormuz public AIS (~30m delayed)…",
      "loading"
    );
    await refreshAisLayer();
    if (state.aisEnabled) {
      state.aisRefreshTimer = window.setInterval(
        () => refreshAisLayer(),
        status.configured ? 10_000 : 60_000
      );
    }
  } catch (error) {
    setAisStatus(error.message || "AIS status could not be checked.", "error");
  }
}

function clearAisVessels(showMessage = true) {
  state.aisLayer.clearLayers();
  state.aisTrailLayer.clearLayers();
  state.aisVessels = [];
  state.selectedAisMmsi = null;
  if (state.aisEnabled) {
    if (typeof renderHormuzSummary === "function") renderHormuzSummary(null);
    document.getElementById("ais-layer-count").textContent = "0 retained";
    if (showMessage) {
      setAisStatus("Retained vessels cleared. Press Refresh to receive the current map area.");
    }
  }
  updateMapStatus();
}

function currentAisBounds() {
  const bounds = state.map.getBounds();
  return {
    south: Math.max(-90, bounds.getSouth()),
    north: Math.min(90, bounds.getNorth()),
    west: Math.max(-180, bounds.getWest()),
    east: Math.min(180, bounds.getEast())
  };
}

async function refreshAisLayer(isSearch = false) {
  if (state.aisLoading || (!state.aisEnabled && !isSearch)) return;
  if (isSearch) {
    state.aisEnabled = true;
    document.getElementById("ais-enabled").checked = true;
    if (state.mode !== "ports") activateMode("ports");
    if (!state.map.hasLayer(state.aisLayer)) state.aisLayer.addTo(state.map);
  }
  const selectedMmsis = state.aisDisplayMode === "selected" && !isSearch
    ? Array.from(state.aisWatchlist.keys())
    : [];
  if (
    state.aisDisplayMode === "selected"
    && !isSearch
    && !selectedMmsis.length
  ) {
    setAisStatus("Add at least one vessel to use Selected vessels only.", "warning");
    renderAisVessels();
    return;
  }
  state.aisLoading = true;
  const query = document.getElementById("ais-search").value.trim();
  const searchButton = document.getElementById("ais-search-button");
  const refreshButton = document.getElementById("ais-refresh");
  const clearButton = document.getElementById("ais-clear");
  searchButton.disabled = true;
  refreshButton.disabled = true;
  clearButton.disabled = true;
  setAisStatus(
    query && isSearch ? `Searching for “${query}”…` : "Receiving live AIS positions…",
    "loading"
  );
  try {
    const response = query && isSearch
      ? await fetch(`/api/ais/search?q=${encodeURIComponent(query)}`)
      : await fetch("/api/ais/snapshot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...currentAisBounds(),
        query: query && isSearch ? query : null,
        mmsis: selectedMmsis,
        regions: Array.from(state.aisRegions),
        timeout_sec: 2,
        max_vessels: 1000
      })
    });
    const json = await response.json();
    if (!response.ok) {
      throw new Error(json.detail || "AIS feed request failed.");
    }
    const received = json.vessels || [];
    const retained = new Map(
      state.aisVessels.map(vessel => [String(vessel.mmsi || vessel.imo), vessel])
    );
    let added = 0;
    received.forEach(vessel => {
      const key = String(vessel.mmsi || vessel.imo || "");
      if (!key) return;
      if (!retained.has(key)) added += 1;
      retained.set(key, { ...(retained.get(key) || {}), ...vessel });
    });
    state.aisVessels = Array.from(retained.values());
    if (isSearch && received.length) {
      addAisWatchlistVessels(received);
      const locations=received.map(v=>[Number(v.lat),Number(v.lon)]).filter(p=>p.every(Number.isFinite));
      if (locations.length===1) state.map.setView(locations[0],9);
      else if (locations.length) state.map.fitBounds(L.latLngBounds(locations),{padding:[35,35],maxZoom:9});
    }
    renderAisVessels();
    if (typeof renderHormuzSummary === "function") renderHormuzSummary(json.hormuz_summary || null);
    const receivedCount = received.length;
    const retainedCount = state.aisVessels.length;
    const sampled = json.sampled_at
      ? new Date(json.sampled_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : "now";
    const shownCount = displayedAisVessels().length;
    document.getElementById("ais-layer-count").textContent =
      state.aisDisplayMode === "selected"
        ? `${shownCount} selected`
        : `${shownCount} shown`;
    if (query && isSearch && !receivedCount) {
      setAisStatus(
        json.message || `No retained position for “${query}”. IMO/name lookup needs received static vessel data.`,
        "warning"
      );
    } else if (isSearch) {
      setAisStatus(`${receivedCount} observed match(es), located on the map. Check the position timestamp; retained observations may be old.`);
    } else {
      const updateText = added
        ? `${added.toLocaleString()} new, ${Math.max(0, receivedCount - added).toLocaleString()} updated`
        : `${receivedCount.toLocaleString()} updated`;
      setAisStatus(
        `${updateText} at ${sampled}. ${shownCount.toLocaleString()} shown; ${retainedCount.toLocaleString()} retained.`
      );
    }
  } catch (error) {
    setAisStatus(error.message || "AIS positions could not be loaded.", "error");
  } finally {
    state.aisLoading = false;
    searchButton.disabled = false;
    refreshButton.disabled = false;
    clearButton.disabled = false;
  }
}

function aisObservationAgeClass(vessel) {
  const observed = Date.parse(vessel.last_update || "");
  if (!Number.isFinite(observed)) return "ais-age-unknown";
  const ageMinutes = Math.max(0, (Date.now() - observed) / 60_000);
  if (ageMinutes <= 15) return "ais-age-fresh";
  if (ageMinutes <= 60) return "ais-age-aging";
  return "ais-age-stale";
}

function formatAisObservedAt(vessel) {
  const observed = Date.parse(vessel.last_update || "");
  if (!Number.isFinite(observed)) return "time unavailable";
  return new Date(observed).toLocaleString([], {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function renderAisVessels() {
  state.aisLayer.clearLayers();
  if (state.aisEnabled && state.map && typeof state.map.hasLayer === "function") {
    if (!state.map.hasLayer(state.aisLayer)) state.aisLayer.addTo(state.map);
    if (!state.map.hasLayer(state.aisTrailLayer)) state.aisTrailLayer.addTo(state.map);
  }
  const displayed = displayedAisVessels();
  displayed.forEach(vessel => {
    const lat = Number(vessel.lat);
    const lon = Number(vessel.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
    const course = Number(vessel.cog ?? vessel.heading ?? 0);
    const moving = Number(vessel.sog_kn || 0) >= 0.5;
    const marker = L.marker([lat, lon], {
      icon: L.divIcon({
        className: `ais-vessel-icon ${aisObservationAgeClass(vessel)}`,
        html: `<span class="${moving ? "moving" : "stationary"}" style="--ais-course:${Number.isFinite(course) ? course : 0}deg"></span>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10]
      }),
      zIndexOffset: 650
    });
    const name = vessel.name || `MMSI ${vessel.mmsi}`;
    marker.bindTooltip(
      `<strong>${escapeHtml(name)}</strong><br>${formatAisMotion(vessel)}<br><small>Last received ${escapeHtml(formatAisObservedAt(vessel))}</small>`,
      { className: "asset-tooltip ais-tooltip", direction: "top", opacity: 1 }
    );
    marker.on("click", () => showAisVessel(vessel, marker));
    marker.addTo(state.aisLayer);
  });
  document.getElementById("ais-layer-count").textContent = state.aisEnabled
    ? state.aisDisplayMode === "selected"
      ? `${displayed.length} selected`
      : `${displayed.length} shown`
    : "Off";
  updateMapStatus();
}

function formatAisMotion(vessel) {
  const facts = [aisVesselTypeLabel(vessel.ship_type)];
  if (vessel.sog_kn != null) facts.push(`${formatNumber(vessel.sog_kn, 1)} kn`);
  if (vessel.cog != null) facts.push(`COG ${formatNumber(vessel.cog, 0)}°`);
  if (vessel.destination) facts.push(`To ${vessel.destination}`);
  return facts.join(" · ") || "Position received";
}

function renderHormuzSummary(summary) {
  state.hormuzSummary = summary;
  const box = document.getElementById("ais-hormuz-summary");
  if (!box) return;
  if (!summary || (!summary.vessel_count && !state.aisRegions.has("hormuz") && !state.hormuzLanesEnabled)) {
    box.hidden = true;
    box.innerHTML = "";
    return;
  }
  const cats = summary?.categories || {};
  const parts = ["Cargo", "Tankers", "LNG/LPG", "Other"]
    .map(key => `<span class="ais-hormuz-chip">${escapeHtml(key)}: ${Number(cats[key] || 0).toLocaleString()}</span>`)
    .join("");
  const mix = summary
    ? `<span><strong>${Number(summary.vessel_count || 0).toLocaleString()}</strong> vessels in Hormuz bbox (${Number(summary.live_count || 0)} AISStream · ${Number(summary.public_added_count || 0)} CC BY 4.0)</span>`
    : "<span>Strait of Hormuz lanes active</span>";
  box.innerHTML = `
    ${mix}
    <div class="ais-hormuz-chips">${parts}</div>
    <div class="ais-hormuz-attrib">Public feed: <a href="https://hormuz.data-tracking.net/" target="_blank" rel="noopener noreferrer">hormuz.data-tracking.net</a> (CC BY 4.0, ~30m delayed)</div>
  `;
  box.hidden = false;
}

async function setHormuzLanesEnabled(enabled) {
  state.hormuzLanesEnabled = Boolean(enabled);
  const toggle = document.getElementById("ais-hormuz-lanes");
  if (toggle) toggle.checked = state.hormuzLanesEnabled;
  if (!state.hormuzLayer) return;
  if (!state.hormuzLanesEnabled) {
    state.hormuzLayer.clearLayers();
    renderHormuzSummary(state.hormuzSummary);
    return;
  }
  if (!state.map.hasLayer(state.hormuzLayer)) state.hormuzLayer.addTo(state.map);
  if (!state.hormuzReference) {
    try {
      const res = await fetch("/api/ais/hormuz/reference");
      if (res.ok) state.hormuzReference = await res.json();
    } catch (_) {
      state.hormuzReference = null;
    }
  }
  renderHormuzOverlay();
  renderHormuzSummary(state.hormuzSummary);
}

function renderHormuzOverlay() {
  if (!state.hormuzLayer) return;
  state.hormuzLayer.clearLayers();
  if (!state.hormuzLanesEnabled || !state.hormuzReference) return;
  const ref = state.hormuzReference;
  const bbox = ref.bbox;
  if (bbox) {
    L.rectangle([[bbox.south, bbox.west], [bbox.north, bbox.east]], {
      color: "#008ea8",
      weight: 1.4,
      dashArray: "6 5",
      fill: false,
      interactive: false
    }).addTo(state.hormuzLayer);
  }
  if (Array.isArray(ref.corridor) && ref.corridor.length >= 3) {
    L.polygon(ref.corridor, {
      color: "#008ea8",
      weight: 1.5,
      opacity: 0.75,
      fillColor: "#008ea8",
      fillOpacity: 0.08
    }).bindTooltip("Strait of Hormuz Schematic Transit Corridor (~21 nm narrows)").addTo(state.hormuzLayer);
  }
  (ref.lanes || []).forEach(lane => {
    if (!Array.isArray(lane.coords) || lane.coords.length < 2) return;
    L.polyline(lane.coords, {
      color: lane.color || "#003671",
      weight: 2.6,
      opacity: 0.9,
      dashArray: "8 6"
    }).bindTooltip(lane.label || lane.id).addTo(state.hormuzLayer);
    const mid = lane.coords[Math.floor(lane.coords.length / 2)];
    if (mid) {
      L.marker(mid, {
        interactive: false,
        icon: L.divIcon({
          className: `hormuz-lane-badge ${lane.id === "inbound_tss" ? "inbound" : "outbound"}`,
          html: `<span>${escapeHtml(lane.direction || lane.id)}</span>`,
          iconSize: [74, 18],
          iconAnchor: [37, 9]
        })
      }).addTo(state.hormuzLayer);
    }
  });
  (ref.landmarks || []).forEach(pt => {
    L.circleMarker([pt.lat, pt.lon], {
      radius: 4,
      color: "#ffffff",
      weight: 1.5,
      fillColor: "#db2f34",
      fillOpacity: 0.95
    }).bindTooltip(`${pt.name} (${pt.kind})`).addTo(state.hormuzLayer);
    L.marker([pt.lat, pt.lon], {
      interactive: false,
      icon: L.divIcon({
        className: "hormuz-map-label",
        html: `<span>${escapeHtml(pt.name)}</span>`,
        iconSize: [110, 20],
        iconAnchor: [-6, 10]
      })
    }).addTo(state.hormuzLayer);
  });
}

async function focusStraitOfHormuz() {
  if (state.mode !== "ports") activateMode("ports");
  document.querySelectorAll("#ais-region-options input").forEach(input => {
    input.checked = input.value === "hormuz";
  });
  state.aisRegions = new Set(["hormuz"]);
  state.aisVessels = [];
  state.aisLayer?.clearLayers();
  state.aisTrailLayer?.clearLayers();
  saveAisPreferences();
  updateAisRegionSummary();
  await setHormuzLanesEnabled(true);
  state.map.flyTo([26.25, 56.45], 8, { duration: 0.8 });
  if (!state.aisEnabled) {
    document.getElementById("ais-enabled").checked = true;
    await setAisEnabled(true);
  } else {
    await refreshAisLayer();
  }
}

function aisPopupHtml(vessel, trailCount = null, trailSource = null) {
  const name = vessel.name || "Unnamed AIS target";
  const feedLabel = vessel.source_feed === "aisstream+hormuz_public_ais"
    ? "AISStream Live + Hormuz CC BY 4.0"
    : vessel.source_feed === "hormuz_public_ais"
      ? "Public AIS (~30m delayed)"
      : "AISStream Live";
  const fields = [
    ["MMSI", vessel.mmsi],
    ["IMO", vessel.imo],
    ["Flag", vessel.flag],
    ["Vessel type", aisVesselTypeLabel(vessel.ship_type)],
    ["Call sign", vessel.call_sign],
    ["Speed", vessel.sog_kn == null ? null : `${formatNumber(vessel.sog_kn, 1)} kn`],
    ["Course", vessel.cog == null ? null : `${formatNumber(vessel.cog, 0)}°`],
    ["Heading", vessel.heading == null ? null : `${formatNumber(vessel.heading, 0)}°`],
    ["Draught", vessel.draught == null ? null : `${formatNumber(vessel.draught, 1)} m`],
    ["DWT", vessel.dwt == null ? null : `${formatNumber(vessel.dwt, 0)} t`],
    ["Destination", vessel.destination],
    ["Zone", vessel.zone],
    ["ETA", vessel.eta],
    ["Last AIS", vessel.last_update],
    ["Feed", feedLabel],
    ["Attribution", vessel.attribution],
    ["Recorded trail", trailCount == null ? "Loading…" : `${trailCount} positions${trailSource ? ` (${trailSource})` : ""}`]
  ].filter(([, value]) => value !== null && value !== undefined && value !== "");
  return `
    <div class="ais-popup">
      <span class="ais-popup-kicker">LIVE AIS TARGET</span>
      <h3>${escapeHtml(name)}</h3>
      <div class="ais-popup-grid">
        ${fields.map(([label, value]) => `
          <div><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>
        `).join("")}
      </div>
      <small>Trail contains actual observations retained by this dashboard, not a predicted voyage.</small>
    </div>
  `;
}

async function showAisVessel(vessel, marker) {
  state.selectedAisMmsi = vessel.mmsi;
  state.aisTrailLayer.clearLayers();
  marker.bindPopup(aisPopupHtml(vessel), {
    className: "ais-vessel-popup",
    minWidth: 290,
    maxWidth: 360
  }).openPopup();
  try {
    const response = await fetch(`/api/ais/trail/${encodeURIComponent(vessel.mmsi)}?hours=2160&limit=3000`);
    const json = await response.json();
    if (!response.ok) throw new Error(json.detail || "Trail unavailable");
    if (state.selectedAisMmsi !== vessel.mmsi) return;
    const points = (json.points || [])
      .map(point => [Number(point.lat), Number(point.lon)])
      .filter(([lat, lon]) => Number.isFinite(lat) && Number.isFinite(lon));
    if (points.length >= 2) {
      L.polyline(points, {
        color: "#008ea8",
        weight: 3,
        opacity: 0.88,
        dashArray: null,
        lineJoin: "round"
      }).addTo(state.aisTrailLayer);
      L.circleMarker(points[0], {
        radius: 3,
        color: "#ffffff",
        weight: 1,
        fillColor: "#008ea8",
        fillOpacity: 1
      }).bindTooltip("First recorded AIS position").addTo(state.aisTrailLayer);
    }
    marker.setPopupContent(aisPopupHtml(vessel, points.length, json.source || null));
  } catch (error) {
    marker.setPopupContent(aisPopupHtml(vessel, 0, null));
  }
}

function setMapSkin(skin) {
  if (!MAP_SKINS[skin]) skin = "light";
  if (state.baseLayer && state.map.hasLayer(state.baseLayer)) {
    state.map.removeLayer(state.baseLayer);
  }
  state.mapSkin = skin;
  state.baseLayer = MAP_SKINS[skin]();
  state.baseLayer.addTo(state.map);
  state.baseLayer.bringToBack?.();
  document.getElementById("map")?.setAttribute("data-map-skin", skin);
  const selector = document.getElementById("map-skin");
  if (selector) selector.value = skin;
  if (state.coastalWeatherEnabled) renderCoastalWeather();
}

function addEnglishMapLabels() {
  const makeLabel = (item, kind) => {
    const [text, lat, lon] = item;
    const width = kind === "continents"
      ? 150
      : COUNTRY_LABEL_WIDTHS[text] || 70;
    return L.marker(
    [lat, lon],
    {
      interactive: false,
      icon: L.divIcon({
        className: `english-map-label ${kind === "continents" ? "continent-label" : "country-label"}`,
        html: `<span style="--country-label-width:${width}px">${escapeHtml(text)}</span>`,
        iconSize: [width, 28],
        iconAnchor: [width / 2, 14]
      })
    }
  )};
  state.continentLabels = L.layerGroup(
    ENGLISH_MAP_LABELS.continents.map(item => makeLabel(item, "continents"))
  ).addTo(state.map);
  state.countryLabels = L.layerGroup(
    ENGLISH_MAP_LABELS.countries.map(item => makeLabel(item, "countries"))
  );
  const refresh = () => {
    const zoom = state.map.getZoom();
    document.getElementById("map").dataset.labelZoom =
      zoom >= 7 ? "detail" : zoom >= 5 ? "regional" : "world";
    if (zoom <= 3) {
      if (!state.map.hasLayer(state.continentLabels)) state.continentLabels.addTo(state.map);
      if (state.map.hasLayer(state.countryLabels)) state.map.removeLayer(state.countryLabels);
    } else {
      if (state.map.hasLayer(state.continentLabels)) state.map.removeLayer(state.continentLabels);
      if (!state.map.hasLayer(state.countryLabels)) state.countryLabels.addTo(state.map);
    }
  };
  state.map.on("zoomend", refresh);
  refresh();
}

function portsAllowedForMode() {
  if (state.routeMode) return true;
  if (state.mode === "ports") return document.getElementById("show-ports").checked;
  if (state.mode === "energy") return document.getElementById("energy-show-ports").checked;
  if (state.mode === "commodities") return document.getElementById("commodity-show-ports").checked;
  if (state.mode === "weather") {
    return document.getElementById("show-ports").checked && (state.coastalWeatherEnabled || hasActivePortFilter());
  }
  return false;
}

async function loadPortFacets() {
  const response = await fetch("/api/ports/facets");
  const json = await response.json();
  const facets = json.facets || {};
  populateSelect("port-country", "All countries", facets.countries || []);
  state.portCategoryFacets = facets.port_categories || [];
  populateSelect("port-category", "All categories", state.portCategoryFacets);
  state.portCommodityFacets = facets.primary_commodities || [];
  state.portCommodityPalette = {};
  state.portCommodityLabels = {};
  state.portCommodityFacets.forEach(item => {
    state.portCommodityPalette[item.id] = item.color;
    state.portCommodityLabels[item.id] = item.label;
  });
  const container = document.getElementById("port-commodities");
  if (container) {
    container.innerHTML = state.portCommodityFacets.map(item => {
      const color = /^#[0-9a-fA-F]{6}$/.test(String(item.color || "")) ? item.color : "#8c7a6b";
      return `<label><input type="checkbox" value="${escapeAttr(item.id)}" /><i style="--dot:${escapeAttr(color)}"></i><span>${escapeHtml(item.label)}</span><small>${Number(item.count || 0).toLocaleString()}</small></label>`;
    }).join("");
    container.querySelectorAll('input[type="checkbox"]').forEach(input => {
      input.addEventListener("change", () => onPortFilterChanged());
    });
  }
  renderPortMapLegend();
}

async function loadWorkspaceFacets() {
  await Promise.all(Object.entries(WORKSPACE_LAYERS).map(async ([mode, layers]) => {
    if (window.hrpModeAllowed && !window.hrpModeAllowed(mode)) return;
    const response = await fetch("/api/layer-facets?trackers=" + layers.join(","));
    if (!response.ok) return;
    const facets = await response.json();
    populateSelect(`${mode === "energy" ? "energy" : "commodity"}-country`, "All countries", facets.countries || []);
  }));
}

async function loadCoalWorkspace() {
  try {
    const statusGroup = document.getElementById("coal-asset-status").value;
    const [summaryResponse, assetsResponse] = await Promise.all([
      fetch("/api/coal/summary"),
      fetch(`/api/coal/assets?status_group=${encodeURIComponent(statusGroup)}&limit=20000`)
    ]);
    if (!summaryResponse.ok || !assetsResponse.ok) throw new Error("Coal workspace data could not be loaded");
    state.coalSummary = await summaryResponse.json();
    const assetPayload = await assetsResponse.json();
    state.coalAssets = assetPayload.data || [];
    const counts = {};
    state.coalAssets.forEach(item => {
      counts[item.asset_kind] = (counts[item.asset_kind] || 0) + 1;
    });
    document.getElementById("coal-mine-count").textContent = Number(counts.coal_mines || 0).toLocaleString();
    document.getElementById("coal-terminal-count").textContent = Number(counts.coal_trade_terminals || 0).toLocaleString();
    document.getElementById("coal-port-count").textContent = Number(counts.dry_bulk_ports || 0).toLocaleString();
    document.getElementById("coal-power-count").textContent = Number(counts.power_consumers || 0).toLocaleString();
    document.getElementById("coal-steel-count").textContent = Number(counts.steel_consumers || 0).toLocaleString();
    document.getElementById("coal-cement-count").textContent = Number(counts.cement_consumers || 0).toLocaleString();
    const hasDatasets = (state.coalSummary.datasets || []).length > 0;
    document.getElementById("coal-data-status").textContent = hasDatasets
      ? `${state.coalSummary.datasets.length} dataset${state.coalSummary.datasets.length === 1 ? "" : "s"}`
      : "India workspace";
    document.getElementById("coal-header-status").textContent = hasDatasets
      ? `${state.coalSummary.datasets.length} uploaded dataset${state.coalSummary.datasets.length === 1 ? "" : "s"}`
      : coalMasterHeader(state.coalSummary.official_master);
    await loadCoalAnalysis();
    refreshCoalActionState();
    if (hasDatasets) {
      document.getElementById("coal-upload-message").textContent =
        "Uploaded data is stored separately from GEM/WPI map context. Review its detected date and numeric fields before analysis.";
    } else {
      document.getElementById("coal-upload-message").textContent =
        "Official Coal Directory annual series is loaded. Uploads remain optional for monthly, weekly, plant-level or driver analysis.";
    }
    renderCoalAssetViews();
    renderCoalLayers();
  } catch (error) {
    document.getElementById("coal-upload-message").textContent = error.message;
  }
}

function coalMasterHeader(master) {
  if (!master || !Number(master.normalized_row_count || 0)) {
    return "Awaiting operational data";
  }
  return `${Number(master.normalized_row_count || 0).toLocaleString()} official rows`;
}

async function loadCoalAnalysis() {
  const from = document.getElementById("coal-analysis-from");
  const to = document.getElementById("coal-analysis-to");
  if (!from.options.length) {
    const response = await fetch('/api/coal/dashboard/periods');
    if (!response.ok) throw new Error('Available reporting periods could not be loaded');
    const periodPayload = await response.json();
    const periods = periodPayload.periods || [];
    state.coalMonthlyPeriods = periods;
    state.coalAnnualPeriods = periodPayload.annual_periods || [];
    from.innerHTML = periods.map(period =>
      `<option value="${escapeAttr(period)}">${escapeHtml(formatCoalPeriod(period))}</option>`
    ).join("");
    to.innerHTML = from.innerHTML;
    from.value = periods[0];
    to.value = periods[periods.length - 1];
  }
  await loadCoalDashboard();
}

function syncCoalPeriodOptions() {
  const frequency = document.getElementById("coal-analysis-frequency").value;
  const options = frequency === "financial_year" ? (state.coalAnnualPeriods || []) : (state.coalMonthlyPeriods || []);
  if (!options.length) return;
  const from = document.getElementById("coal-analysis-from"), to = document.getElementById("coal-analysis-to");
  const currentFrom = from.value, currentTo = to.value;
  from.innerHTML = options.map(period => `<option value="${escapeAttr(period)}">${escapeHtml(formatCoalPeriod(period))}</option>`).join("");
  to.innerHTML = from.innerHTML;
  from.value = options.includes(currentFrom) ? currentFrom : options[0];
  to.value = options.includes(currentTo) ? currentTo : options[options.length - 1];
}

function formatCoalPeriod(period) {
  if (document.getElementById("coal-analysis-frequency")?.value === "financial_year" && /^\d{4}-\d{2}$/.test(String(period))) return `FY ${period}`;
  return formatCoalDateLabel(period);
}

// Format presentation labels only; API period keys stay unchanged.
function formatCoalDateLabel(value) {
  if (value === null || value === undefined || value === "") return "—";
  return String(value).replace(/\b(\d{4})-(\d{2})(?:-(\d{2}))?\b/g, (raw, year, month, day) => {
    const m = Number(month);
    if (m < 1 || m > 12) return raw;
    const name = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1];
    return `${day ? Number(day) + " " : ""}${name} ${year.slice(-2)}`;
  });
}

async function setCoalDashboardTab(tab) {
  state.coalDashboardTab = tab;
  document.querySelectorAll("[data-coal-dashboard-tab]").forEach(button => {
    button.classList.toggle("active", button.dataset.coalDashboardTab === tab);
  });
  if (tab === "news") return loadCoalNews();
  await loadCoalDashboard();
}

async function loadCoalNews() {
  const container = document.getElementById("coal-dashboard-panels");
  container.innerHTML = `<div class="coal-dashboard-loading">Loading coal production, imports, use and stock news from the last six months…</div>`;
  try {
    const response = await fetch(`/api/coal/news?days=180&page=1&page_size=60&q=coal`);
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.detail || "Coal news is unavailable");
    const rows = (payload.rows || []).filter(row => {
      const text = `${row.title || ""} ${row.description || ""} ${(row.commodity_groups || []).join(" ")}`.toLowerCase();
      return /(coal|coking|thermal|power station|stockpile|imports?|production|offtake|dispatch)/.test(text);
    });
    document.getElementById("coal-dashboard-availability").innerHTML =
      `<div><strong>Coal intelligence window</strong><span>Last six months · ${rows.length} matching articles · source archive checked ${escapeHtml(payload.fetched_at ? new Date(payload.fetched_at).toLocaleString() : "not completed")}</span></div>` +
      `<p>Coverage includes production, imports, power use, stockpiles, policy and logistics. Headlines are evidence links; they do not establish causality.</p>`;
    document.getElementById("coal-dashboard-kpis").innerHTML = [
      ["Matching articles", rows.length, "last 180 days"],
      ["Headline groups", payload.event_count || 0, "deduplicated events"],
      ["Publishers", (payload.providers || []).filter(item => Number(item.fetched || 0) > 0).length, "with recent records"],
      ["Archive records", payload.archive_total || 0, "retained source history"]
    ].map(item => `<article><span>${escapeHtml(item[0])}</span><strong>${formatNumber(item[1], 0)}</strong><p>${escapeHtml(item[2])}</p></article>`).join("");
    const card = row => `<article class="coal-news-card"><div class="coal-news-meta"><span>${escapeHtml(row.source_name || "Source")}</span><span>${escapeHtml(row.published_at ? new Date(row.published_at).toLocaleDateString() : "Date unavailable")}</span></div><a href="${escapeAttr(row.link || "#")}" target="_blank" rel="noopener noreferrer"><h3>${escapeHtml(row.title || "Untitled coal item")}</h3></a><p>${escapeHtml(row.description || "Source description unavailable.")}</p><div class="coal-news-tags">${[...(row.commodity_groups || []), ...(row.countries || [])].slice(0, 5).map(tag => `<span>${escapeHtml(String(tag).replaceAll("_", " "))}</span>`).join("")}</div><small>${escapeHtml(row.evidence_level || "Metadata only")} · ${escapeHtml(row.content_type || "news")}</small></article>`;
    container.innerHTML = `<article class="coal-dashboard-card coal-dashboard-card-wide coal-news-intro"><header><div><span>COAL NEWS DESK · SIX MONTHS</span><h3>Production, trade, use and stockpile intelligence</h3><p>Fresh source records are grouped by headline event where the archive can establish a match. Open the original source for the full report.</p></div><a class="coal-news-open-all" href="#" data-open-news>Open full intelligence desk ↗</a></header><div class="coal-news-grid">${rows.map(card).join("") || `<p class="coal-dashboard-empty">No matching coal records are currently available. Check Sources &amp; coverage in the main News workspace.</p>`}</div></article>`;
    container.querySelector("[data-open-news]")?.addEventListener("click", event => { event.preventDefault(); activateMode("news"); });
  } catch (error) {
    container.innerHTML = `<div class="coal-dashboard-error">${escapeHtml(error.message)}</div>`;
  }
}

function applyCoalRangePreset(preset) {
  const from = document.getElementById("coal-analysis-from");
  const to = document.getElementById("coal-analysis-to");
  const periods = Array.from(from.options).map(option => option.value);
  if (!periods.length) return;
  const counts = { "12m": 12, "24m": 24, "3y": 36 };
  const count = counts[preset] || periods.length;
  from.value = periods[Math.max(0, periods.length - count)];
  to.value = periods[periods.length - 1];
  document.querySelectorAll("[data-coal-range]").forEach(button => {
    button.classList.toggle("active", button.dataset.coalRange === preset);
  });
  loadCoalDashboard();
}

async function loadCoalDashboard() {
  const container = document.getElementById("coal-dashboard-panels");
  const periodOptions = Array.from(document.getElementById("coal-analysis-to").options).map(option => option.value);
  const start = document.getElementById("coal-analysis-from").value || periodOptions[0] || "2023-05";
  const end = document.getElementById("coal-analysis-to").value || periodOptions[periodOptions.length - 1] || "2026-07";
  const frequency = document.getElementById("coal-analysis-frequency").value || "monthly";
  const focus = document.getElementById("coal-analysis-focus").value || "all";
  const comparison = document.getElementById("coal-analysis-comparison").value || "previous_period";
  if (start > end) {
    container.innerHTML = `<div class="coal-dashboard-error">The From month must be before the To month.</div>`;
    return;
  }
  container.innerHTML = `<div class="coal-dashboard-loading">Loading official ${escapeHtml(state.coalDashboardTab)} data…</div>`;
  const params = new URLSearchParams({ tab: state.coalDashboardTab, start, end, frequency, focus, comparison });
  try {
    const response = await fetch(`/api/coal/dashboard?${params}`);
    const raw = await response.text();
    let payload;
    try { payload = JSON.parse(raw); } catch (_) { throw new Error(`Coal dashboard service returned an invalid response (${response.status}). Restart the local server.`); }
    if (!response.ok) throw new Error(payload.detail || "Coal dashboard data is unavailable");
    state.coalAnalysis = payload;
    const focusSelect = document.getElementById("coal-analysis-focus");
    focusSelect.innerHTML = (payload.focus_options || []).map(option =>
      `<option value="${escapeAttr(option.id)}">${escapeHtml(option.label)}</option>`
    ).join("");
    focusSelect.value = payload.focus || "all";
    renderCoalDashboard(payload);
    document.getElementById("coal-dashboard-csv").href = `/api/coal/dashboard/export?${params}&format=csv`;
    document.getElementById("coal-dashboard-xlsx").href = `/api/coal/dashboard/export?${params}&format=xlsx`;
    document.getElementById("coal-header-status").textContent =
      `${payload.rows.length} ${payload.frequency.replace("_", " ")} observations · official through ${payload.available_range.end}`;
  } catch (error) {
    container.innerHTML = `<div class="coal-dashboard-error">${escapeHtml(error.message)}</div>`;
  }
}

function renderCoalDashboard(payload) {
  const availability = payload.available_range || {};
  const selectedOutside = payload.rows.length === 0;
  document.getElementById("coal-dashboard-availability").innerHTML =
    `<div><strong>${escapeHtml(payload.tab === "trade" ? "Trade data coverage" : "Official data coverage")}</strong>` +
    `<span>${escapeHtml(String(availability.start || "—"))} to ${escapeHtml(String(availability.end || "—"))} · ${escapeHtml(availability.grain || payload.frequency)} · ${escapeHtml(availability.status || "official")}</span></div>` +
    `${availability.limitation ? `<p>${escapeHtml(availability.limitation)}</p>` : ""}` +
    `${selectedOutside ? `<b>No verified rows fall inside the selected range. Filters were not silently ignored.</b>` : ""}`;
  renderCoalActiveFilters(payload);
  document.getElementById("coal-dashboard-kpis").innerHTML = (payload.kpis || []).map(kpi => {
    const numericValue = Number(kpi.value);
    const decimals = Number.isInteger(numericValue) || Math.abs(numericValue) >= 1000 ? 0 : 1;
    const display = kpi.display || (kpi.value === null || kpi.value === undefined ? "—" : formatNumber(kpi.value, decimals));
    const comparison = coalKpiComparison(kpi, payload);
    return `<article><span>${escapeHtml(kpi.label)}</span><strong>${escapeHtml(String(display))}${kpi.unit ? ` <small>${escapeHtml(kpi.unit)}</small>` : ""}</strong>` +
      `<p>${escapeHtml(kpi.detail || "")}</p>${comparison ? `<b class="coal-kpi-delta ${comparison.direction}">${escapeHtml(comparison.label)}</b>` : ""}</article>`;
  }).join("");
  const trend = (payload.trend_summary || []).filter(item => item.latest !== null);
  const coverage = Object.entries(payload.coverage_by_dataset || {});
  const trendPanel = trend.length ? `<article class="coal-dashboard-card coal-dashboard-card-wide coal-trend-summary"><header><div><span>TREND SUMMARY</span><h3>Latest movement</h3><p>Descriptive movement from the same official series; it is not causal analysis.</p></div></header><div>${trend.map(item => {
    const changes = [item.prior_period_change_pct, item.year_on_year_change_pct].filter(Number.isFinite).map(value => `${value >= 0 ? "+" : ""}${formatNumber(value, 1)}%`).join(" · ");
    return `<p><strong>${escapeHtml(labelize(item.metric))}</strong> · ${escapeHtml(formatNumber(item.latest, 2))} ${escapeHtml(item.unit || "")} in ${escapeHtml(item.period)}${changes ? ` · ${escapeHtml(changes)}` : ""} · ${escapeHtml(item.status || "official")}</p>`;
  }).join("")}</div></article>` : "";
  const coveragePanel = coverage.length ? `<article class="coal-dashboard-card coal-dashboard-card-wide coal-coverage-summary"><header><div><span>DATA COVERAGE</span><h3>Latest validated observations</h3></div></header><div>${coverage.map(([key, item]) => `<p><strong>${escapeHtml(labelize(key))}</strong> · ${escapeHtml(String(item.latest_observation || "unavailable"))} · ${escapeHtml(String(item.status || "unknown"))}</p>`).join("")}</div></article>` : "";

  const container = document.getElementById("coal-dashboard-panels");
  if (payload.tab === "table") {
    container.innerHTML = dashboardTable(payload, true);
    bindCoalTableSearch(container);
    return;
  }
  container.innerHTML = trendPanel + coveragePanel + (payload.charts || []).map((chart, index) =>
    `<article class="coal-dashboard-card ${index === 0 ? "coal-dashboard-card-wide" : ""}">` +
    `<header><div><span>${escapeHtml(payload.tab.toUpperCase())}</span><h3>${escapeHtml(chart.title)}</h3><p>${escapeHtml(chart.subtitle || "")}</p></div>` +
    `<small>${escapeHtml(chart.y_label)}</small></header>` +
    `<div class="coal-dashboard-chart" id="coal-dynamic-chart-${index}"></div></article>`
  ).join("") + dashboardTable(payload, false) + dashboardSources(payload);
  container.insertAdjacentHTML("beforeend", '<details class="broker-source-details"><summary>India official sources and automatic updates</summary><div id="india-source-monitor">Loading source coverage…</div></details>');
  fetch('/api/india/sources').then(response=>response.json()).then(payload=>{
    const panel=document.getElementById('india-source-monitor');
    if(panel) panel.innerHTML=(payload.sources||[]).map(source=>`<p><a href="${escapeAttr(source.url)}" target="_blank" rel="noopener">${escapeHtml(source.label)}</a> · ${escapeHtml(source.status)}<br><small>${escapeHtml(source.integration)} · checked daily${source.refresh_result?.latest_observation ? ` · latest observation ${escapeHtml(formatMonthYear(source.refresh_result.latest_observation))}` : ''}</small>${(source.reports||[]).slice(0,3).map(report=>`<br><a href="${escapeAttr(report.url)}" target="_blank" rel="noopener">${escapeHtml(report.title)}</a>`).join('')}</p>`).join('');
  }).catch(()=>{const panel=document.getElementById('india-source-monitor');if(panel)panel.textContent='Source status unavailable.';});
  (payload.charts || []).forEach((chart, index) => renderDynamicCoalChart(
    `coal-dynamic-chart-${index}`,
    Array.isArray(chart.rows) ? chart.rows : payload.rows,
    chart
  ));
  bindCoalTableSearch(container);
}

function renderCoalActiveFilters(payload) {
  const focus = (payload.focus_options || []).find(option => option.id === payload.focus)?.label || "All measures";
  const compareLabels = { previous_period: "vs previous period", previous_year: "vs previous year", none: "no comparison" };
  const chips = [
    labelize(payload.tab),
    `${formatCoalPeriod(payload.filters.from)} – ${formatCoalPeriod(payload.filters.to)}`,
    labelize(payload.frequency),
    focus,
    compareLabels[payload.comparison] || "no comparison"
  ];
  document.getElementById("coal-active-filters").innerHTML = chips.map((chip, index) =>
    `<span class="${index === 0 ? "primary" : ""}">${escapeHtml(chip)}</span>`
  ).join("");
}

function coalKpiComparison(kpi, payload) {
  if (payload.comparison === "none" || !payload.rows?.length) return null;
  const keyByLabel = {
    "Latest production": "production_mt", "Latest dispatch": "dispatch_mt",
    "Latest imports": "total_coal_mt", "Coking coal": "coking_coal_mt",
    "Non-coking coal": "non_coking_coal_mt", "FY2025-26 imports": "total_imports_mt",
    "Coal generation": "coal_generation_gwh", "Coal share of all generation": "coal_share_pct",
    "Renewables incl. large hydro": "renewables_share_pct", "Solar generation": "solar_generation_gwh",
    "Pit-head closing stock": "closing_stock_mt", "Annual off-take": "offtake_mt", "Annual production": "production_mt"
  };
  const key = keyByLabel[kpi.label];
  if (!key) return null;
  const values = payload.rows.map(row => Number(row[key])).filter(Number.isFinite);
  const lag = payload.comparison === "previous_year"
    ? (payload.frequency === "monthly" ? 12 : payload.frequency === "quarterly" ? 4 : 1)
    : 1;
  if (values.length <= lag) return null;
  const current = values[values.length - 1], prior = values[values.length - 1 - lag];
  if (!Number.isFinite(current) || !Number.isFinite(prior) || prior === 0) return null;
  const delta = (current / prior - 1) * 100;
  return { direction: delta > 0 ? "up" : delta < 0 ? "down" : "flat", label: `${delta >= 0 ? "+" : ""}${formatNumber(delta, 1)}% ${payload.comparison === "previous_year" ? "YoY" : "vs prior"}` };
}

function dashboardTable(payload, expanded) {
  const columns = payload.columns || [];
  const rows = payload.rows || [];
  return `<article class="coal-dashboard-card coal-dashboard-card-wide coal-dashboard-table-card ${expanded ? "expanded" : ""}">` +
    `<header><div><span>FILTERED DATA</span><h3>${expanded ? "Data explorer" : "Exact values behind this view"}</h3>` +
    `<p>${rows.length} rows · export uses this exact tab, range, focus and frequency</p></div>` +
    `<label class="coal-table-search"><span>Search rows</span><input type="search" placeholder="Filter visible records…" /></label></header>` +
    `<div class="coal-dashboard-table"><table><thead><tr>${columns.map(column => `<th>${escapeHtml(labelize(column))}</th>`).join("")}</tr></thead>` +
    `<tbody>${rows.map(row => `<tr>${columns.map(column => `<td>${formatDashboardCell(row[column], column)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></article>`;
}

function bindCoalTableSearch(container) {
  container.querySelectorAll(".coal-table-search input").forEach(input => {
    input.addEventListener("input", () => {
      const query = input.value.trim().toLowerCase();
      const table = input.closest("article").querySelector("tbody");
      table.querySelectorAll("tr").forEach(row => {
        row.hidden = Boolean(query) && !row.textContent.toLowerCase().includes(query);
      });
    });
  });
}

function dashboardSources(payload) {
  return `<article class="coal-dashboard-card coal-dashboard-card-wide coal-dashboard-sources"><header><div><span>LINEAGE &amp; QUALITY</span><h3>Official sources</h3></div></header>` +
    `<div>${(payload.sources || []).map(source => `<a href="${escapeAttr(source.url)}" target="_blank" rel="noopener">${escapeHtml(source.title)}</a>`).join("")}</div>` +
    `<p>${escapeHtml(payload.quality?.note || "")}</p></article>`;
}

function formatDashboardCell(value, column) {
  if (value === null || value === undefined || value === "") return "<span class=\"coal-null\">—</span>";
  if (typeof value === "number") return escapeHtml(formatNumber(value, column.includes("pct") ? 1 : 2));
  if (column.includes("url")) return `<a href="${escapeAttr(value)}" target="_blank" rel="noopener">Source</a>`;
  if (column === "financial_year") return escapeHtml(`FY ${value}`);
  return escapeHtml(formatCoalDateLabel(value));
}

function renderDynamicCoalChart(id, rows, chart) {
  if (typeof renderBrokerChart === "function" && renderBrokerChart(id, rows, chart)) return;
  const container = document.getElementById(id);
  const series = chart.series || [];
  const chartNumber = value => {
    if (value === null || value === undefined || value === "") return NaN;
    const result = Number(value);
    return Number.isFinite(result) ? result : NaN;
  };
  const validValues = rows.flatMap(row => series.map(item => chartNumber(row[item.key])).filter(Number.isFinite));
  if (!rows.length || !validValues.length) {
    container.innerHTML = `<div class="coal-dashboard-empty">No verified observations for these filters.</div>`;
    return;
  }
  const width = 780, height = 300, pad = { left: 66, right: 22, top: 28, bottom: 62 };
  const minValue = chart.y_label.includes("Change") ? Math.min(0, ...validValues) : 0;
  const stackedTotals = chart.type === "stacked_column"
    ? rows.map(row => series.reduce((sum, item) => {
        const value = chartNumber(row[item.key]);
        return sum + (Number.isFinite(value) ? Math.max(0, value) : 0);
      }, 0))
    : [];
  const maxValue = Math.max(...validValues, ...stackedTotals, 1);
  const span = Math.max(maxValue - minValue, 1);
  const x = index => pad.left + (rows.length === 1 ? 0.5 : index / (rows.length - 1)) * (width - pad.left - pad.right);
  const y = value => pad.top + (maxValue - Number(value)) / span * (height - pad.top - pad.bottom);
  const ticks = Array.from({ length: 5 }, (_, index) => minValue + span * index / 4);
  const grid = ticks.map(value => `<line x1="${pad.left}" y1="${y(value)}" x2="${width - pad.right}" y2="${y(value)}"></line><text x="${pad.left - 10}" y="${y(value) + 4}" text-anchor="end">${escapeHtml(formatNumber(value, 0))}</text>`).join("");
  const maxAxisLabels = 8;
  const labelIndexes = rows.length <= maxAxisLabels
    ? new Set(rows.map((_, index) => index))
    : new Set(Array.from({ length: maxAxisLabels }, (_, index) =>
        Math.round(index * (rows.length - 1) / (maxAxisLabels - 1))
      ));
  const labels = rows.map((row, index) => labelIndexes.has(index)
    ? `<text x="${x(index)}" y="${height - 35}" text-anchor="middle">${escapeHtml(formatMonthYear(row.period))}</text>`
    : "").join("");
  const marks = series.map(item => {
    if (chart.type === "stacked_column") {
      const barWidth = Math.max(16, Math.min(72, (width - pad.left - pad.right) / Math.max(rows.length, 1) * 0.55));
      return rows.map((row, index) => {
        const seriesIndex = series.indexOf(item);
        const previous = series.slice(0, seriesIndex).reduce((sum, prior) => {
          const priorValue = chartNumber(row[prior.key]);
          return sum + (Number.isFinite(priorValue) ? Math.max(0, priorValue) : 0);
        }, 0);
        const value = chartNumber(row[item.key]);
        if (!Number.isFinite(value)) return "";
        const top = y(previous + Math.max(0, value));
        const bottom = y(previous);
        return `<rect x="${x(index) - barWidth / 2}" y="${top}" width="${barWidth}" height="${Math.max(0, bottom - top)}" fill="${item.color}"><title>${escapeHtml(`${item.label} · ${row.period}: ${formatNumber(value, 2)} GWh`)}</title></rect>`;
      }).join("");
    }
    if (chart.type === "column") {
      const groupWidth = Math.max(4, (width - pad.left - pad.right) / Math.max(rows.length, 1) * 0.65);
      const barWidth = groupWidth / series.length;
      return rows.map((row, index) => {
        const value = chartNumber(row[item.key]);
        if (!Number.isFinite(value)) return "";
        const seriesIndex = series.indexOf(item);
        const baseline = y(0);
        const top = Math.min(y(value), baseline);
        return `<rect x="${x(index) - groupWidth / 2 + seriesIndex * barWidth}" y="${top}" width="${Math.max(2, barWidth - 1)}" height="${Math.abs(baseline - y(value))}" fill="${item.color}"><title>${escapeHtml(`${item.label} · ${row.period}: ${formatNumber(value, 2)}`)}</title></rect>`;
      }).join("");
    }
    let output = "", segment = [];
    const flush = () => { if (segment.length > 1) output += `<polyline points="${segment.join(" ")}" fill="none" stroke="${item.color}" stroke-width="3"></polyline>`; segment = []; };
    rows.forEach((row, index) => {
      const value = chartNumber(row[item.key]);
      if (!Number.isFinite(value)) { flush(); return; }
      segment.push(`${x(index)},${y(value)}`);
      output += `<circle cx="${x(index)}" cy="${y(value)}" r="4" fill="#fff" stroke="${item.color}" stroke-width="2"><title>${escapeHtml(`${item.label} · ${row.period}: ${formatNumber(value, 2)}`)}</title></circle>`;
    });
    flush();
    return output;
  }).join("");
  container.innerHTML = `<div class="coal-chart-legend">${series.map(item => `<span><i style="background:${item.color}"></i>${escapeHtml(item.label)}</span>`).join("")}</div>` +
    `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeAttr(chart.title)}">${grid}${labels}${marks}` +
    `<text class="axis-title" x="${width / 2}" y="${height - 5}" text-anchor="middle">${escapeHtml(chart.x_label)}</text>` +
    `<text class="axis-title" transform="translate(15 ${height / 2}) rotate(-90)" text-anchor="middle">${escapeHtml(chart.y_label)}</text></svg>`;
}

function selectedCoalAnalysisRows() {
  const rows = state.coalAnalysis?.annual || [];
  const from = document.getElementById("coal-analysis-from").value;
  const to = document.getElementById("coal-analysis-to").value;
  const start = Math.min(rows.findIndex(row => row.period === from), rows.findIndex(row => row.period === to));
  const end = Math.max(rows.findIndex(row => row.period === from), rows.findIndex(row => row.period === to));
  return rows.slice(Math.max(0, start), end + 1);
}

function renderCoalAnalysis() {
  const rows = selectedCoalAnalysisRows();
  if (!rows.length) return;
  const latest = rows[rows.length - 1];
  setText("coal-kpi-production", `${formatNumber(latest.production_mt, 1)} MT`);
  setText("coal-kpi-imports", `${formatNumber(latest.total_imports_mt, 1)} MT`);
  setText("coal-kpi-offtake", `${formatNumber(latest.offtake_mt, 1)} MT`);
  setText("coal-kpi-stock", `${formatNumber(latest.closing_stock_mt, 1)} MT`);
  setText("coal-kpi-dependency", `${formatNumber(latest.import_dependency_pct, 1)}%`);
  setText("coal-kpi-production-change", `${latest.period} · ${signedPercent(latest.production_yoy_pct)} YoY`);
  setText("coal-kpi-imports-change", `${latest.period} · ${signedPercent(latest.imports_yoy_pct)} YoY`);
  setText("coal-kpi-offtake-detail", `${latest.period} · ${formatNumber(latest.offtake_mt / latest.production_mt * 100, 1)}% of production`);
  setText("coal-kpi-stock-detail", `${latest.period} · pit-head closing inventory`);
  setText("coal-kpi-dependency-detail", `${latest.period} · imports ÷ available supply`);
  setCoalKpiBar("coal-kpi-production-bar", latest.production_mt, 1100);
  setCoalKpiBar("coal-kpi-imports-bar", latest.total_imports_mt, 300);
  setCoalKpiBar("coal-kpi-offtake-bar", latest.offtake_mt, 1100);
  setCoalKpiBar("coal-kpi-stock-bar", latest.closing_stock_mt, 130);
  setCoalKpiBar("coal-kpi-dependency-bar", latest.import_dependency_pct, 30);

  renderCoalLineChart("coal-production-imports-chart", rows, [
    ["Production", "production_mt", "#003671"],
    ["Imports", "total_imports_mt", "#db2f34"]
  ], "MT");
  renderCoalLineChart("coal-yoy-chart", rows.slice(1), [
    ["Production YoY", "production_yoy_pct", "#003671"],
    ["Imports YoY", "imports_yoy_pct", "#db2f34"]
  ], "%", true);
  renderCoalLineChart("coal-stock-offtake-chart", rows, [
    ["Off-take", "offtake_mt", "#2e6d92"],
    ["Pit-head stock", "closing_stock_mt", "#d8902f"]
  ], "MT");
  renderCoalImportMix(rows);
  renderCoalFindings(rows);
  renderCoalAnalysisTable(rows);
  applyCoalAnalysisView();
}

function setCoalKpiBar(id, value, maximum) {
  const element = document.getElementById(id);
  if (element) element.style.setProperty("--value", `${Math.min(100, Math.max(2, Number(value || 0) / maximum * 100))}%`);
}

function renderCoalLineChart(id, rows, series, unit, includeZero = false) {
  const container = document.getElementById(id);
  if (!container || rows.length < 2) {
    if (container) container.innerHTML = `<div class="coal-empty">At least two periods are required.</div>`;
    return;
  }
  const width = 720;
  const height = 250;
  const pad = { left: 52, right: 18, top: 18, bottom: 42 };
  const values = rows.flatMap(row => series.map(item => Number(row[item[1]])).filter(Number.isFinite));
  let min = includeZero ? Math.min(0, ...values) : 0;
  let max = Math.max(...values, 1);
  if (includeZero) {
    const span = Math.max(max - min, 1);
    min -= span * 0.08;
    max += span * 0.08;
  } else {
    max *= 1.08;
  }
  const x = index => pad.left + index / (rows.length - 1) * (width - pad.left - pad.right);
  const y = value => pad.top + (max - Number(value)) / (max - min) * (height - pad.top - pad.bottom);
  const ticks = Array.from({ length: 5 }, (_, index) => min + (max - min) * index / 4);
  const grid = ticks.map(value =>
    `<line x1="${pad.left}" y1="${y(value).toFixed(1)}" x2="${width - pad.right}" y2="${y(value).toFixed(1)}" stroke="#e6eaed"></line>` +
    `<text x="${pad.left - 8}" y="${(y(value) + 4).toFixed(1)}" text-anchor="end">${formatNumber(value, unit === "%" ? 0 : 0)}</text>`
  ).join("");
  const xLabels = rows.map((row, index) =>
    `<text x="${x(index).toFixed(1)}" y="${height - 17}" text-anchor="middle">${escapeHtml(row.period.slice(2))}</text>`
  ).join("");
  const lines = series.map(item => {
    const points = rows.map((row, index) => `${x(index).toFixed(1)},${y(row[item[1]]).toFixed(1)}`).join(" ");
    const marks = rows.map((row, index) =>
      `<circle class="coal-chart-point" cx="${x(index).toFixed(1)}" cy="${y(row[item[1]]).toFixed(1)}" r="4" fill="#fff" stroke="${item[2]}" stroke-width="2.3">` +
      `<title>${escapeHtml(`${item[0]} · ${row.period}: ${formatNumber(row[item[1]], 1)} ${unit}`)}</title></circle>`
    ).join("");
    return `<polyline points="${points}" fill="none" stroke="${item[2]}" stroke-width="3"></polyline>${marks}`;
  }).join("");
  container.innerHTML =
    `<div class="coal-chart-legend">${series.map(item => `<span><i style="background:${item[2]}"></i>${escapeHtml(item[0])}</span>`).join("")}</div>` +
    `<svg viewBox="0 0 ${width} ${height}" role="img">${grid}${includeZero && min < 0 ? `<line x1="${pad.left}" y1="${y(0)}" x2="${width - pad.right}" y2="${y(0)}" stroke="#7f8991" stroke-width="1.3"></line>` : ""}${xLabels}${lines}</svg>`;
}

function renderCoalImportMix(rows) {
  const container = document.getElementById("coal-import-mix-chart");
  const max = Math.max(...rows.map(row => Number(row.total_imports_mt || 0)), 1);
  container.innerHTML = `<div class="coal-chart-legend"><span><i style="background:#8c2e3d"></i>Coking</span><span><i style="background:#d8902f"></i>Non-coking</span></div>` +
    `<div class="coal-stacked-bars">${rows.map(row => {
      const coking = Number(row.coking_imports_mt || 0);
      const nonCoking = Number(row.non_coking_imports_mt || 0);
      return `<div class="coal-stacked-row"><span>${escapeHtml(row.period)}</span><div title="${escapeAttr(`${row.period}: ${formatNumber(coking, 1)} MT coking; ${formatNumber(nonCoking, 1)} MT non-coking`)}"><i style="width:${coking / max * 100}%;background:#8c2e3d"></i><i style="width:${nonCoking / max * 100}%;background:#d8902f"></i></div><strong>${formatNumber(row.total_imports_mt, 1)}</strong></div>`;
    }).join("")}</div>`;
}

function renderCoalFindings(rows) {
  const first = rows[0];
  const latest = rows[rows.length - 1];
  const productionChange = latest.production_mt - first.production_mt;
  const importsChange = latest.total_imports_mt - first.total_imports_mt;
  const dependencyChange = latest.import_dependency_pct - first.import_dependency_pct;
  const pairs = rows.filter(row => Number.isFinite(row.production_mt) && Number.isFinite(row.total_imports_mt));
  const corr = pearson(
    pairs.map(row => row.production_mt),
    pairs.map(row => row.total_imports_mt)
  );
  document.getElementById("coal-analysis-findings").innerHTML = [
    ["Production change", `${signedNumber(productionChange)} MT`, `${first.period} to ${latest.period}`],
    ["Import change", `${signedNumber(importsChange)} MT`, `${first.period} to ${latest.period}`],
    ["Import-dependency change", `${signedNumber(dependencyChange)} pp`, `${formatNumber(first.import_dependency_pct, 1)}% to ${formatNumber(latest.import_dependency_pct, 1)}%`],
    ["Production/import correlation", Number.isFinite(corr) ? corr.toFixed(2) : "n/a", `${pairs.length} aligned financial years`]
  ].map(item => `<div><span>${escapeHtml(item[0])}</span><strong>${escapeHtml(item[1])}</strong><small>${escapeHtml(item[2])}</small></div>`).join("") +
    `<p>Correlation describes co-movement only. Pit-head closing stock is not the same as power-station stock-cover days.</p>`;
}

function renderCoalAnalysisTable(rows) {
  document.getElementById("coal-analysis-table").innerHTML =
    `<table><thead><tr><th>FY</th><th>Production MT</th><th>Imports MT</th><th>Off-take MT</th><th>Stock MT</th><th>Import dependency</th></tr></thead><tbody>` +
    rows.map(row => `<tr><td><strong>${escapeHtml(row.period)}</strong></td><td>${formatNumber(row.production_mt, 1)}</td><td>${formatNumber(row.total_imports_mt, 1)}</td><td>${formatNumber(row.offtake_mt, 1)}</td><td>${formatNumber(row.closing_stock_mt, 1)}</td><td>${formatNumber(row.import_dependency_pct, 1)}%</td></tr>`).join("") +
    `</tbody></table>`;
}

function applyCoalAnalysisView() {
  document.querySelectorAll("[data-analysis-panel]").forEach(panel => {
    panel.hidden = false;
  });
}

function pearson(left, right) {
  if (left.length < 3 || left.length !== right.length) return NaN;
  const leftMean = left.reduce((sum, value) => sum + value, 0) / left.length;
  const rightMean = right.reduce((sum, value) => sum + value, 0) / right.length;
  const numerator = left.reduce((sum, value, index) => sum + (value - leftMean) * (right[index] - rightMean), 0);
  const leftSq = left.reduce((sum, value) => sum + (value - leftMean) ** 2, 0);
  const rightSq = right.reduce((sum, value) => sum + (value - rightMean) ** 2, 0);
  return numerator / Math.sqrt(leftSq * rightSq);
}

function signedPercent(value) {
  return `${Number(value) >= 0 ? "+" : ""}${formatNumber(value, 1)}%`;
}

function signedNumber(value) {
  return `${Number(value) >= 0 ? "+" : ""}${formatNumber(value, 1)}`;
}

async function loadCoalMasterCatalog() {
  if (state.coalMaster) return state.coalMaster;
  const response = await fetch("/api/coal/master");
  if (!response.ok) throw new Error("Official coal master could not be loaded");
  state.coalMaster = await response.json();
  return state.coalMaster;
}

function renderCoalMasterOverview(summaryMaster) {
  const master = state.coalMaster || null;
  const coverage = master?.coverage || summaryMaster || {};
  const generatedAt = master?.generated_at || summaryMaster?.generated_at;
  setText("coal-kpi-sources", Number(coverage.source_file_count || summaryMaster?.source_file_count || 0).toLocaleString());
  setText("coal-kpi-files", Number(coverage.extracted_file_count || summaryMaster?.extracted_file_count || 0).toLocaleString());
  setText("coal-kpi-rows", Number(coverage.normalized_row_count || summaryMaster?.normalized_row_count || 0).toLocaleString());
  setText("coal-kpi-tables", Number((master?.source_tables || []).length || summaryMaster?.source_table_count || 0).toLocaleString());
  setText("coal-kpi-fetched", generatedAt ? humanDate(generatedAt) : "-");

  const coverageBox = document.getElementById("coal-master-coverage");
  if (coverageBox) {
    coverageBox.innerHTML = [
      ["Country", coverage.country || "India"],
      ["Requested period", coverage.years_requested || "FY2016-17 to latest official"],
      ["Extract mode", coverage.current_extract_mode || "Official source-backed"],
      ["Quality status", labelize(master?.quality?.status || summaryMaster?.status || "source catalogued")]
    ].map(([label, value]) =>
      `<div><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`
    ).join("");
  }

  if (!master) {
    loadCoalMasterCatalog()
      .then(payload => {
        state.coalMaster = payload;
        renderCoalMasterOverview(summaryMaster);
      })
      .catch(error => {
        const catalog = document.getElementById("coal-source-catalog");
        if (catalog) catalog.innerHTML = `<div class="coal-empty">${escapeHtml(error.message)}</div>`;
      });
    return;
  }

  renderCoalDatasetMix(master.source_tables || []);
  renderCoalSourceCatalog(master.source_tables || []);
}

function renderCoalDatasetMix(tables) {
  const container = document.getElementById("coal-dataset-mix");
  if (!container) return;
  const grouped = {};
  tables.forEach(item => {
    const key = item.dataset_type || "source_reference";
    grouped[key] = (grouped[key] || 0) + Number(item.rows || 0);
  });
  const rows = Object.entries(grouped)
    .sort((left, right) => right[1] - left[1])
    .slice(0, 8);
  if (!rows.length) {
    container.innerHTML = `<div class="coal-empty">Run the official coal fetcher to populate source-backed tables.</div>`;
    return;
  }
  const max = Math.max(...rows.map(([, value]) => value), 1);
  container.innerHTML = rows.map(([key, value]) =>
    `<div class="coal-master-bar"><div><span>${escapeHtml(labelize(key))}</span><strong>${Number(value).toLocaleString()} rows</strong></div>` +
    `<div><i style="width:${Math.max(1, value / max * 100)}%"></i></div></div>`
  ).join("");
}

function renderCoalSourceCatalog(tables) {
  const container = document.getElementById("coal-source-catalog");
  if (!container) return;
  if (!tables.length) {
    container.innerHTML = `<div class="coal-empty">No official source tables have been extracted yet.</div>`;
    return;
  }
  const rows = tables.slice(0, 12);
  container.innerHTML =
    `<table><thead><tr><th>Dataset</th><th>Sheet</th><th>Rows</th></tr></thead><tbody>` +
    rows.map(item =>
      `<tr><td><strong>${escapeHtml(item.source_title || "Official source")}</strong><small>${escapeHtml(labelize(item.dataset_type || "source_reference"))}</small></td>` +
      `<td>${escapeHtml(item.sheet_name || "-")}</td><td>${Number(item.rows || 0).toLocaleString()}</td></tr>`
    ).join("") +
    `</tbody></table>${tables.length > rows.length ? `<p class="table-limit">Showing ${rows.length} of ${tables.length} official source tables. Download the catalog for the full list.</p>` : ""}`;
}

function setText(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = value;
}

function refreshCoalActionState() {
  const available = new Set(state.coalSummary?.available_dataset_types || []);
  ["production", "imports", "power_use", "renewables"].forEach(item => available.add(item));
  const selected = document.getElementById("coal-metric").value;
  document.getElementById("coal-export").disabled = !available.has(selected);
  document.getElementById("coal-run-analysis").disabled = false;
}

function selectedCoalKinds() {
  return new Set(
    Array.from(document.querySelectorAll("#coal-workspace-layers input:checked, #coal-consumer-layers input:checked"))
      .map(input => input.value)
  );
}

function renderCoalLayers() {
  state.coalLayer.clearLayers();
  if (state.mode !== "coal" || state.coalView !== "map") {
    updateMapStatus();
    return;
  }
  const selected = selectedCoalKinds();
  const renderer = L.canvas({ padding: 0.5 });
  state.coalAssets.forEach(point => {
    if (!selected.has(point.asset_kind)) return;
    const config = COAL_ASSET_CONFIG[point.asset_kind];
    const lat = Number(point.lat);
    const lon = Number(point.lon);
    if (!config || !Number.isFinite(lat) || !Number.isFinite(lon)) return;
    const marker = L.circleMarker([lat, lon], {
      renderer,
      radius: config.radius,
      color: "#ffffff",
      weight: 0.55,
      fillColor: config.color,
      fillOpacity: 0.9
    });
    marker.bindTooltip(assetTooltip(config, point), {
      className: "asset-tooltip", direction: "top", opacity: 1
    });
    marker.on("click", event => {
      if (event.originalEvent) L.DomEvent.stopPropagation(event.originalEvent);
      showAssetCard(config, point);
    });
    marker.addTo(state.coalLayer);
  });
  state.coalLayer._pointCount = state.coalLayer.getLayers().length;
  renderCoalAssetViews();
  updateMapStatus();
}

function setCoalView(view) {
  state.coalView = view;
  document.querySelectorAll("[data-coal-view]").forEach(button => {
    button.classList.toggle("active", button.dataset.coalView === view);
  });
  const dataSurface = document.getElementById("coal-data-surface");
  const nppSurface = document.getElementById("npp-power-surface");
  const mapElement = document.getElementById("map");
  const isAnalytics = view === "analytics";
  const isMap = view === "map";
  const isPower = view === "power";
  dataSurface.hidden = isMap || isPower || state.mode !== "coal";
  nppSurface.hidden = !isPower || state.mode !== "coal";
  mapElement.hidden = !isMap && state.mode === "coal";
  document.querySelector(".map-topbar").hidden = !isMap && state.mode === "coal";
  document.querySelector(".map-key").hidden = !isMap && state.mode === "coal";
  document.getElementById("coal-assets-table").hidden = view !== "table";
  document.getElementById("coal-assets-cards").hidden = view !== "cards";
  document.querySelector(".coal-surface-heading").hidden = isAnalytics;
  if (isAnalytics && !dataSurface.hidden) dataSurface.scrollTop = 0;
  document.getElementById("coal-surface-title").textContent =
    view === "cards" ? "India coal asset cards" : "India coal asset table";
  if (isPower && state.mode === "coal") loadNppPower();
  if (isMap) {
    setTimeout(() => {
      state.map.invalidateSize();
      state.map.fitBounds([[6, 68], [37, 98]], { padding: [25, 25] });
      renderCoalLayers();
    }, 0);
  } else {
    state.coalLayer.clearLayers();
    renderCoalAssetViews();
  }
}

function filteredCoalAssets() {
  const selected = selectedCoalKinds();
  return state.coalAssets.filter(item => selected.has(item.asset_kind));
}

function renderCoalAssetViews() {
  const rows = filteredCoalAssets();
  const table = document.getElementById("coal-assets-table");
  const cards = document.getElementById("coal-assets-cards");
  const visibleRows = rows.slice(0, 1000);
  const cardRows = rows
    .filter(item => !["coal_mines", "iron_ore_mines"].includes(item.asset_kind))
    .sort((left, right) =>
    Number(right.asset_kind === "coal_trade_terminals") -
    Number(left.asset_kind === "coal_trade_terminals")
  );
  table.innerHTML = visibleRows.length
    ? `<table><thead><tr><th>Asset</th><th>Type</th><th>Status / role</th><th>Capacity</th><th>Source</th></tr></thead><tbody>` +
      visibleRows.map(item => `<tr><td><strong>${escapeHtml(item.name || "Unnamed")}</strong><small>${escapeHtml(item.country || "India")}</small></td>` +
        `<td>${escapeHtml(item.asset_label || labelize(item.asset_kind))}</td>` +
        `<td>${escapeHtml(item.status || item.asset_type || "Unknown")}${item.project_status && item.project_status !== item.status ? `<small>${escapeHtml(item.project_status)}</small>` : ""}</td>` +
        `<td>${item.capacity == null ? "Unknown" : escapeHtml(Number(item.capacity).toLocaleString() + " " + (item.capacity_unit || ""))}${item.expansion_capacity == null ? "" : `<small>Expansion +${escapeHtml(Number(item.expansion_capacity).toLocaleString() + " " + (item.capacity_unit || "Mtpa"))}</small>`}</td>` +
        `<td>${escapeHtml(item.source_text || "GEM / WPI")}</td></tr>`).join("") +
      `</tbody></table>${rows.length > visibleRows.length ? `<p class="table-limit">Showing first ${visibleRows.length.toLocaleString()} of ${rows.length.toLocaleString()} assets.</p>` : ""}`
    : `<div class="coal-empty">Select at least one verified map layer.</div>`;
  cards.innerHTML = cardRows.length
    ? cardRows.slice(0, 120).map(item => `<article class="${item.port_specification_available ? "coal-port-card" : ""}"><span>${escapeHtml(item.asset_label || labelize(item.asset_kind))}</span>` +
        `<h3>${escapeHtml(item.name || "Unnamed asset")}</h3>` +
        `<p>${escapeHtml(item.status || item.asset_type || "Status unknown")}</p>` +
        `<small>${item.capacity == null ? "Capacity unknown" : escapeHtml(Number(item.capacity).toLocaleString() + " " + (item.capacity_unit || ""))}${item.expansion_capacity == null ? "" : `<br>Expansion +${escapeHtml(Number(item.expansion_capacity).toLocaleString() + " " + (item.capacity_unit || "Mtpa"))}`}</small>` +
        (item.port_specification_available
          ? `<button type="button" class="coal-card-action" data-port-spec-id="${escapeAttr(item.id)}">View port details</button>`
          : item.asset_kind === "power_consumers"
            ? `<button type="button" class="coal-card-action" data-plant-spec-id="${escapeAttr(item.id)}">View plant details</button>`
          : "") +
        `</article>`).join("")
    : `<div class="coal-empty">Mine assets are available in map and table views. Select a terminal or consuming-industry layer to use card view.</div>`;
  cards.querySelectorAll("[data-port-spec-id]").forEach(button => {
    button.addEventListener("click", () => {
      const asset = state.coalAssets.find(item => item.id === button.dataset.portSpecId);
      if (asset) showCoalPortDetails(asset);
    });
  });
  cards.querySelectorAll("[data-plant-spec-id]").forEach(button => {
    button.addEventListener("click", () => {
      const asset = state.coalAssets.find(item => item.id === button.dataset.plantSpecId);
      if (asset) showAssetCard(COAL_ASSET_CONFIG.power_consumers, asset);
    });
  });
}

async function uploadCoalDataset() {
  const input = document.getElementById("coal-upload-input");
  const file = input.files?.[0];
  if (!file) return;
  const message = document.getElementById("coal-upload-message");
  const datasetType = document.getElementById("coal-metric").value;
  const form = new FormData();
  form.append("file", file);
  message.textContent = `Uploading ${file.name}…`;
  try {
    const response = await fetch(`/api/coal/upload?dataset_type=${encodeURIComponent(datasetType)}`, {
      method: "POST", body: form
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.detail || "Upload failed");
    message.textContent = `${payload.dataset_label}: ${Number(payload.rows).toLocaleString()} rows uploaded. Quality status: ${labelize(payload.quality_status)}.`;
    await loadCoalWorkspace();
  } catch (error) {
    message.textContent = error.message;
  } finally {
    input.value = "";
  }
}

async function runCoalResearch() {
  const input = document.getElementById("coal-research-question");
  const message = document.getElementById("coal-research-message");
  const question = input.value.trim();
  if (question.length < 4) {
    message.textContent = "Write a specific question first.";
    input.focus();
    return;
  }
  const button = document.getElementById("coal-research-run");
  button.disabled = true;
  message.textContent = "Matching your question to official datasets…";
  try {
    const response = await fetch("/api/coal/research/query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question })
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.detail || "Analysis failed");
    state.coalResearch = payload;
    renderCoalResearch(payload);
    message.textContent = `${payload.rows.length} official observations returned. Ctrl+Enter runs another question.`;
  } catch (error) {
    message.textContent = error.message;
  } finally {
    button.disabled = false;
  }
}

function renderCoalResearch(payload) {
  const panel = document.getElementById("coal-research-result");
  panel.hidden = false;
  setText("coal-research-title", payload.title);
  setText("coal-research-status", payload.status.toUpperCase());
  setText("coal-research-unit", payload.unit);
  setText("coal-research-answer", payload.answer);
  renderCoalResearchChart(payload);
  const columns = payload.columns || [];
  const rows = (payload.rows || []).slice(0, 20);
  document.getElementById("coal-research-table").innerHTML =
    `<table><thead><tr>${columns.map(column => `<th>${escapeHtml(labelize(column))}</th>`).join("")}</tr></thead><tbody>` +
    rows.map(row => `<tr>${columns.map(column => `<td>${formatResearchValue(row[column])}</td>`).join("")}</tr>`).join("") +
    `</tbody></table>${payload.rows.length > rows.length ? `<p class="table-limit">Top ${rows.length} shown; the download contains the complete filtered result.</p>` : ""}`;
  document.getElementById("coal-research-sources").innerHTML =
    `<small>${escapeHtml(payload.guardrail)}</small>` +
    payload.sources.map(source => `<a href="${escapeAttr(source.url)}" target="_blank" rel="noopener">${escapeHtml(source.title)}</a>`).join("");
  const encoded = encodeURIComponent(payload.question);
  document.getElementById("coal-research-csv").href = `/api/coal/research/export?format=csv&q=${encoded}`;
  document.getElementById("coal-research-xlsx").href = `/api/coal/research/export?format=xlsx&q=${encoded}`;
  panel.scrollIntoView({ behavior: "smooth", block: "start" });
}

function formatResearchValue(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "number") return escapeHtml(formatNumber(value, Math.abs(value) < 100 ? 2 : 1));
  return escapeHtml(String(value));
}

function renderCoalResearchChart(payload) {
  const container = document.getElementById("coal-research-chart");
  const rows = payload.rows || [];
  const series = payload.chart?.series || [];
  const category = payload.chart?.category || "period";
  if (!rows.length || !series.length) {
    container.innerHTML = `<div class="coal-empty">No chartable observations.</div>`;
    return;
  }
  if (payload.chart.type !== "bar") {
    renderCoalLineChart(container.id, rows, series.map(item => [item.label, item.key, item.color]), payload.unit.includes("%") ? "%" : payload.unit);
    return;
  }
  const chartRows = rows.slice(0, 15);
  const max = Math.max(...chartRows.flatMap(row => series.map(item => Number(row[item.key] || 0))), 1);
  container.innerHTML = `<div class="coal-chart-legend">${series.map(item => `<span><i style="background:${item.color}"></i>${escapeHtml(item.label)}</span>`).join("")}</div>` +
    `<div class="coal-research-bars">${chartRows.map(row =>
      `<div><span title="${escapeAttr(String(row[category] || ""))}">${escapeHtml(String(row[category] || ""))}</span><section>${series.map(item => `<i style="width:${Math.max(1, Number(row[item.key] || 0) / max * 100)}%;background:${item.color}" title="${escapeAttr(`${item.label}: ${formatNumber(row[item.key], 2)} ${payload.unit}`)}"></i>`).join("")}</section><strong>${formatNumber(row[series[0].key], 2)}</strong></div>`
    ).join("")}</div>`;
}

async function exportCoalData() {
  const datasetType = document.getElementById("coal-metric").value;
  const frequency = document.getElementById("coal-frequency").value;
  const coalType = document.getElementById("coal-grade").value;
  const period = document.getElementById("coal-period").value;
  const params = new URLSearchParams({ dataset_type: datasetType, frequency, coal_type: coalType, period });
  const response = await fetch(`/api/coal/export?${params}`);
  if (!response.ok) {
    const payload = await response.json();
    document.getElementById("coal-upload-message").textContent = payload.detail || "Export failed";
    return;
  }
  const blob = await response.blob();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `india_coal_${datasetType}_${frequency}.xlsx`;
  link.click();
  URL.revokeObjectURL(link.href);
}

async function loadNppPower(force = false) {
  const refreshButton = document.getElementById("npp-refresh");
  const freshness = document.getElementById("npp-freshness");
  refreshButton.disabled = true;
  freshness.textContent = force ? "Refreshing from official NPP source…" : "Loading latest validated NPP snapshot…";
  try {
    const response = await fetch(`/api/npp/power-dashboard${force ? "?force=true" : ""}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "NPP data is unavailable");
    document.getElementById("npp-installed-capacity").textContent =
      `${formatNumber(data.installed_capacity_mw / 1000, 1)} GW`;
    document.getElementById("npp-reported-date").textContent =
      `NPP source date ${humanDate(data.source_reported_date)}`;
    const demand = data.daily_demand?.[0];
    document.getElementById("npp-demand-met").textContent = demand
      ? `${formatNumber(demand.demand_met_mw / 1000, 1)} GW`
      : "Unavailable";
    document.getElementById("npp-demand-date").textContent = demand
      ? `Reported ${escapeHtml(demand.date || "")}`
      : "No daily-demand row supplied";
    const status = data.all_india_status || {};
    renderNppBars("npp-status-chart", [
      { label: "Online", value: status.online_capacity_mw, color: "#2c8a63" },
      { label: "Under maintenance", value: status.under_maintenance_capacity_mw, color: "#e9a823" },
      { label: "Shutdown", value: status.shutdown_capacity_mw, color: "#db2f34" },
      { label: "Unscheduled", value: status.unscheduled_capacity_mw, color: "#8b65b6" }
    ], "MW");
    const categoryColors = ["#6f7782", "#296fba", "#8b65b6", "#629c4d"];
    renderNppBars(
      "npp-category-chart",
      (data.category_capacity || []).map((item, index) => ({
        label: item.label, value: item.mw, color: categoryColors[index] || "#003671"
      })),
      "MW"
    );
    const sectorColors = ["#003671", "#55a6c8", "#db2f34"];
    renderNppBars(
      "npp-sector-chart",
      (data.sector_capacity || []).map((item, index) => ({
        label: item.label, value: item.mw, color: sectorColors[index] || "#003671"
      })),
      "MW"
    );
    renderNppBars("npp-demand-chart", demand ? [
      { label: "Peak requirement", value: demand.peak_requirement_mw, color: "#1c294a" },
      { label: "Demand met", value: demand.demand_met_mw, color: "#2c8a63" },
      { label: "Reported deficit", value: Math.abs(demand.deficit_mw), color: "#db2f34" }
    ] : [], "MW");
    const generation = data.daily_generation || {};
    renderNppBars("npp-daily-generation-chart", generation.date ? [
      { label: `Actual · ${humanDate(generation.date)}`, value: generation.actual_mu, color: "#2c8a63" },
      { label: "Programme", value: generation.program_mu, color: "#003671" },
      { label: `Prior year · ${humanDate(generation.prior_year_date)}`, value: generation.prior_year_actual_mu, color: "#8b65b6" }
    ] : [], "MU", 1);
    document.getElementById("npp-generation-period").textContent = generation.date
      ? `${humanDate(generation.date)} · ${formatNumber(generation.deviation_percent, 1)}% vs programme`
      : "Official daily-generation row unavailable";
    const stock = data.coal_stock_availability || {};
    const stockColors = { "Non-pithead stations": "#db2f34", "Pithead stations": "#e9a823" };
    renderNppBars(
      "npp-coal-stock-chart",
      (stock.rows || []).map(row => ({
        label: `${row.stock_cover_band} · ${row.station_type}`,
        value: row.station_count,
        color: stockColors[row.station_type] || "#6f7782"
      })),
      "stations"
    );
    document.getElementById("npp-coal-stock-period").textContent = stock.date
      ? `As on ${humanDate(stock.date)} · counts by stock-cover band`
      : "Official coal-stock row unavailable";
    const cumulative = data.cumulative_generation || {};
    renderNppBars("npp-cumulative-generation-chart", cumulative.period_end ? [
      { label: `${humanDate(cumulative.period_start)} – ${humanDate(cumulative.period_end)}`, value: cumulative.actual_mu, color: "#2c8a63" },
      { label: "Programme for current period", value: cumulative.program_mu, color: "#003671" },
      { label: `${humanDate(cumulative.prior_period_start)} – ${humanDate(cumulative.prior_period_end)}`, value: cumulative.prior_year_actual_mu, color: "#8b65b6" }
    ] : [], "MU", 1);
    document.getElementById("npp-cumulative-period").textContent = cumulative.period_end
      ? `${formatNumber(cumulative.deviation_percent, 1)}% vs programme`
      : "Official cumulative-generation row unavailable";
    const thermalPlf = data.sector_plf?.thermal_current;
    const nuclearPlf = data.sector_plf?.nuclear_current;
    const plfRows = thermalPlf ? [
      { label: "Thermal · All India", value: thermalPlf.all_india_percent, color: "#db2f34" },
      { label: "Thermal · Central", value: thermalPlf.central_percent, color: "#003671" },
      { label: "Thermal · State", value: thermalPlf.state_percent, color: "#55a6c8" },
      { label: "Thermal · Private", value: thermalPlf.private_percent, color: "#e9a823" }
    ] : [];
    if (nuclearPlf) {
      plfRows.push(
        { label: "Nuclear · All India", value: nuclearPlf.all_india_percent, color: "#8b65b6" },
        { label: "Nuclear · Central", value: nuclearPlf.central_percent, color: "#66508d" }
      );
    }
    renderNppBars("npp-sector-plf-chart", plfRows, "%", 1);
    document.getElementById("npp-plf-period").textContent = thermalPlf
      ? `${thermalPlf.category} ${thermalPlf.report_type || ""} · FY ${thermalPlf.financial_year || "unavailable"}`
      : "Official PLF row unavailable";
    renderNppHistory(data.historical_installed_capacity || []);
    const fetchedAt = data.fetched_at ? new Date(data.fetched_at).toLocaleString() : "unknown";
    freshness.textContent = data.stale
      ? `Showing last validated cache · refresh failed · fetched ${fetchedAt}`
      : `Validated from NPP · fetched ${fetchedAt} · auto-refresh every ${formatRefreshInterval(data.refresh_interval_seconds || 43200)}`;
    freshness.classList.toggle("stale", Boolean(data.stale));
    document.getElementById("npp-quality-note").textContent =
      "Category and sector totals reconcile to the NPP installed-capacity headline. Shutdown and unscheduled values are supporting status measures and are not added to the capacity total.";
    state.nppLoaded = true;
    if (!state.nppRefreshTimer) {
      state.nppRefreshTimer = setInterval(
        () => loadNppPower(false),
        Math.max(60, Number(data.refresh_interval_seconds || 43200)) * 1000
      );
    }
  } catch (error) {
    freshness.textContent = error.message;
    freshness.classList.add("stale");
    document.getElementById("npp-quality-note").textContent =
      "No unvalidated fallback values are displayed. Retry when the official NPP source is available.";
  } finally {
    refreshButton.disabled = false;
  }
}

function renderNppBars(id, rows, unit, digits = 0) {
  const container = document.getElementById(id);
  if (!rows.length) {
    container.innerHTML = `<div class="coal-empty">Official source row unavailable.</div>`;
    return;
  }
  const max = Math.max(...rows.map(row => Number(row.value || 0)), 1);
  container.innerHTML = rows.map(row =>
    `<div class="npp-bar-row"><div><span>${escapeHtml(row.label)}</span><strong>${formatNumber(row.value, digits)} ${escapeHtml(unit)}</strong></div>` +
    `<div class="npp-bar-track"><i style="width:${Math.max(0.5, Number(row.value || 0) / max * 100)}%;background:${escapeAttr(row.color)}"></i></div></div>`
  ).join("");
}

function renderNppHistory(rows) {
  const container = document.getElementById("npp-history-chart");
  if (rows.length < 2) {
    container.innerHTML = `<div class="coal-empty">Historical installed-capacity series unavailable.</div>`;
    return;
  }
  const width = 920;
  const height = 270;
  const pad = { left: 56, right: 16, top: 16, bottom: 42 };
  const series = [
    ["Thermal", "thermal_mw", "#6f7782", ""],
    ["Hydro", "hydro_mw", "#296fba", "7 3"],
    ["Nuclear", "nuclear_mw", "#8b65b6", "2 3"],
    ["Renewables", "renewables_mw", "#629c4d", "10 3 2 3"]
  ];
  const max = Math.max(...rows.flatMap(row => series.map(item => Number(row[item[1]] || 0))), 1);
  const x = index => pad.left + index / (rows.length - 1) * (width - pad.left - pad.right);
  const y = value => height - pad.bottom - Number(value || 0) / max * (height - pad.top - pad.bottom);
  const yTicks = [0, max / 2, max];
  const grid = yTicks.map(value =>
    `<line x1="${pad.left}" y1="${y(value).toFixed(1)}" x2="${width - pad.right}" y2="${y(value).toFixed(1)}" stroke="#e4e8eb"></line>` +
    `<text x="${pad.left - 8}" y="${(y(value) + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="#6c7883">${formatNumber(value / 1000, 0)}</text>`
  ).join("");
  const tickCount = Math.min(7, rows.length);
  const tickIndexes = [...new Set(Array.from({ length: tickCount }, (_, index) =>
    Math.round(index * (rows.length - 1) / Math.max(tickCount - 1, 1))
  ))];
  const xTicks = tickIndexes.map(index => {
    const year = rows[index].date?.slice(0, 4) || "";
    return `<line x1="${x(index).toFixed(1)}" y1="${height - pad.bottom}" x2="${x(index).toFixed(1)}" y2="${height - pad.bottom + 5}" stroke="#aeb8c0"></line>` +
      `<text x="${x(index).toFixed(1)}" y="${height - 18}" text-anchor="middle" font-size="10" fill="#6c7883">${escapeHtml(year)}</text>`;
  }).join("");
  const polylines = series.map(item => {
    const points = rows.map((row, index) => `${x(index).toFixed(1)},${y(row[item[1]]).toFixed(1)}`).join(" ");
    const circles = rows.map((row, index) =>
      `<circle class="npp-history-point" cx="${x(index).toFixed(1)}" cy="${y(row[item[1]]).toFixed(1)}" r="3.2" fill="#fff" stroke="${item[2]}" stroke-width="2" tabindex="0" role="img" aria-label="${escapeAttr(`${item[0]}, ${row.date}, ${formatNumber(row[item[1]], 0)} MW`)}" data-series="${escapeAttr(item[0])}" data-date="${escapeAttr(row.date || "")}" data-value="${Number(row[item[1]] || 0)}"></circle>`
    ).join("");
    return `<polyline points="${points}" fill="none" stroke="${item[2]}" stroke-width="2.5" stroke-dasharray="${item[3]}" vector-effect="non-scaling-stroke"></polyline>${circles}`;
  }).join("");
  container.innerHTML =
    `<div class="npp-history-legend">${series.map(item => `<span><i style="background:${item[2]}"></i>${item[0]}</span>`).join("")}<span>Y-axis: GW</span></div>` +
    `<div class="npp-history-plot">` +
    `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Historical growth of installed capacity">` +
    grid + xTicks + polylines +
    `</svg><div class="npp-history-tooltip" hidden><strong></strong><span></span></div></div>`;
  const plot = container.querySelector(".npp-history-plot");
  const tooltip = container.querySelector(".npp-history-tooltip");
  const showTooltip = (point, event) => {
    const value = Number(point.dataset.value || 0);
    tooltip.querySelector("strong").textContent =
      `${point.dataset.series} · ${humanDate(point.dataset.date)}`;
    tooltip.querySelector("span").textContent =
      `${formatNumber(value / 1000, 1)} GW · ${formatNumber(value, 0)} MW`;
    tooltip.hidden = false;
    const bounds = plot.getBoundingClientRect();
    const pointBounds = point.getBoundingClientRect();
    const px = event?.clientX ?? pointBounds.left + pointBounds.width / 2;
    const py = event?.clientY ?? pointBounds.top;
    tooltip.style.left = `${Math.min(bounds.width - 75, Math.max(75, px - bounds.left))}px`;
    tooltip.style.top = `${Math.max(55, py - bounds.top)}px`;
  };
  container.querySelectorAll(".npp-history-point").forEach(point => {
    point.addEventListener("mouseenter", event => showTooltip(point, event));
    point.addEventListener("mousemove", event => showTooltip(point, event));
    point.addEventListener("mouseleave", () => { tooltip.hidden = true; });
    point.addEventListener("focus", () => showTooltip(point));
    point.addEventListener("blur", () => { tooltip.hidden = true; });
  });
}

function formatRefreshInterval(seconds) {
  const hours = Number(seconds || 0) / 3600;
  return hours >= 1
    ? `${formatNumber(hours, Number.isInteger(hours) ? 0 : 1)} hr`
    : `${formatNumber(Number(seconds || 0) / 60, 0)} min`;
}

function formatNumber(value, digits = 0) {
  return Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  });
}

function humanDate(value) {
  if (!value) return "unavailable";
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function populateSelect(id, defaultLabel, items) {
  const select = document.getElementById(id);
  const current = select.value;
  select.innerHTML = `<option value="">${defaultLabel}</option>` +
    items.map(item => `<option value="${escapeAttr(item.id)}">${escapeHtml(item.label)} (${Number(item.count).toLocaleString()})</option>`).join("");
  select.value = current;
}

const PORT_SECTOR_COLORS = {
  container: "#1d70b8",
  tanker: "#0f766e",
  lng: "#6b21a8",
  breakbulk: "#334155",
  roro: "#4338ca"
};

function selectedPortCommodities() {
  return Array.from(
    document.querySelectorAll('#port-commodities input[type="checkbox"]:checked')
  ).map(el => el.value).filter(Boolean);
}

function portIncludeSecondary() {
  return Boolean(document.getElementById("port-include-secondary")?.checked);
}

function hasActivePortFilter() {
  const country = document.getElementById("port-country")?.value || "";
  const category = document.getElementById("port-category")?.value || "";
  return Boolean(country || category || selectedPortCommodities().length);
}

function portParams() {
  const params = new URLSearchParams({ limit: "10000" });
  const country = document.getElementById("port-country")?.value || "";
  const portCategory = document.getElementById("port-category")?.value || "";
  const commodities = selectedPortCommodities();
  if (country) params.set("countries", country);
  if (portCategory) params.set("port_category", portCategory);
  if (commodities.length) params.set("commodities", commodities.join(","));
  if (commodities.length && portIncludeSecondary()) params.set("include_secondary", "true");
  return params;
}

function onPortFilterChanged() {
  const showPorts = document.getElementById("show-ports");
  if (showPorts && !showPorts.checked) showPorts.checked = true;
  if (state.mode === "ports") {
    const voyageSection = document.querySelector(".voyage-section");
    if (voyageSection?.open) voyageSection.open = false;
    state.routeMode = false;
    state.routePickIndex = 0;
  }
  loadPorts({ fitResults: true });
}

function matchingSecondaryCommodityPorts() {
  const commodities = selectedPortCommodities().map(c => c.toLowerCase());
  if (!commodities.length) return [];
  const commoditySet = new Set(commodities);
  const country = (document.getElementById("port-country")?.value || "").trim().toLowerCase();
  const portCategory = (document.getElementById("port-category")?.value || "").trim().toLowerCase();
  return (state.ports || []).filter(port => {
    if (portCategory && portCategory !== "all" && String(port.port_category || "").toLowerCase() !== portCategory) {
      return false;
    }
    if (country) {
      const c = String(port.country || "").toLowerCase();
      const cn = String(port.country_name || "").toLowerCase();
      if (c !== country && cn !== country) return false;
    }
    const primary = String(port.primary_commodity || "").toLowerCase();
    if (commoditySet.has(primary)) return false;
    return (port.secondary_commodities || []).some(item => {
      const slug = typeof item === "string" ? item : item?.id || "";
      return commoditySet.has(String(slug || "").trim().toLowerCase());
    });
  });
}

async function loadPorts(options = {}) {
  const requestSeq = (state.portLoadSeq = (state.portLoadSeq || 0) + 1);
  setLoading(true, "Loading ports…");
  try {
    const response = await fetch("/api/map/world_ports?" + portParams());
    if (!response.ok) throw new Error("Could not load ports");
    const loadedPorts = await response.json();
    if (requestSeq !== state.portLoadSeq) return;
    state.filteredPorts = loadedPorts;
    if (!hasActivePortFilter() || !state.ports.length) {
      state.ports = loadedPorts;
    }
    state.weatherPortTierCache.clear();
    if (!state.routePortCatalog.length) {
      state.routePortCatalog = [...state.ports].sort((left, right) =>
        String(left.name || "").localeCompare(String(right.name || "")) ||
        String(left.country || "").localeCompare(String(right.country || ""))
      );
      populateRoutePortSearch();
    }
    renderPorts();
    if (options.fitResults && hasActivePortFilter() && loadedPorts.length > 0 && state.map) {
      const country = document.getElementById("port-country")?.value || "";
      const coords = loadedPorts
        .map(p => [Number(p.lat), Number(p.lon)])
        .filter(([lat, lon]) => Number.isFinite(lat) && Number.isFinite(lon));
      if (coords.length > 0) {
        const lons = coords.map(c => c[1]);
        const lonSpan = Math.max(...lons) - Math.min(...lons);
        if (Boolean(country) || (coords.length <= 12 && lonSpan < 120)) {
          state.map.fitBounds(coords, { padding: [48, 48], maxZoom: 6, animate: false });
        }
      }
    }
  } catch (error) {
    setStatus(error.message);
  } finally {
    setLoading(false);
  }
}

function portDisplayTier(port) {
  const size = String(port.harbor_size || "").toLowerCase();
  const capacity = Number(port.terminal_capacity_mtpa || 0);
  const largeVessel = String(port.max_vessel || "").toLowerCase().includes("over 500");
  if (size === "large" || capacity >= 20 || largeVessel) return 1;
  if (size === "medium" || capacity >= 5 || port.specialist_terminal) return 2;
  if (size === "small") return 3;
  return 4;
}

function portVisibleAtZoom(port, zoom) {
  if (hasActivePortFilter()) return true;
  const tier = portDisplayTier(port);
  if (zoom <= 3) return tier === 1;
  if (zoom === 4) return tier <= 2;
  if (zoom === 5) return tier <= 3;
  return true;
}

function weatherPortMatchName(value) {
  return normalizedPortQuery(value)
    .replace(/\b(?:port|harbour|harbor|pelabuhan|terminal)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function weatherPortTradingTier(row) {
  const declaredTier = Number(row.port_visibility_tier);
  if ([1, 2, 3, 4].includes(declaredTier)) return declaredTier;
  const cacheKey = row.location_id || `${row.location_name}:${row.latitude}:${row.longitude}`;
  if (state.weatherPortTierCache.has(cacheKey)) return state.weatherPortTierCache.get(cacheKey);
  const weatherName = weatherPortMatchName(row.location_name || row.zone_name);
  let match = null;
  if (weatherName) {
    match = state.ports.find(port => {
      const names = [port.name, ...(port.search_aliases || [])]
        .map(weatherPortMatchName)
        .filter(Boolean);
      return names.some(name => name === weatherName || (
        Math.min(name.length, weatherName.length) >= 5 &&
        (name.includes(weatherName) || weatherName.includes(name))
      ));
    });
  }
  if (!match && row.latitude != null && row.longitude != null) {
    const lat = Number(row.latitude);
    const lon = Number(row.longitude);
    let nearestDistance = Infinity;
    state.ports.forEach(port => {
      const portLat = Number(port.lat);
      const portLon = Number(port.lon);
      if (!Number.isFinite(portLat) || !Number.isFinite(portLon)) return;
      const latDelta = portLat - lat;
      const lonDelta = (portLon - lon) * Math.cos(lat * Math.PI / 180);
      const distance = latDelta * latDelta + lonDelta * lonDelta;
      if (distance < nearestDistance) {
        nearestDistance = distance;
        match = port;
      }
    });
    // Roughly 25 km at the equator: close enough to treat a BMKG forecast
    // point as belonging to the matched trading port, without merging cities.
    if (nearestDistance > 0.05) match = null;
  }
  const tier = match ? portDisplayTier(match) : 4;
  state.weatherPortTierCache.set(cacheKey, tier);
  return tier;
}

function weatherPortVisibleAtZoom(row, zoom) {
  const tier = weatherPortTradingTier(row);
  if (zoom <= 5) return tier === 1;
  if (zoom === 6) return tier <= 2;
  if (zoom === 7) return tier <= 3;
  return true;
}

function renderPorts() {
  state.portLayer.clearLayers();
  state.renderedPortCount = 0;
  if (!portsAllowedForMode()) {
    document.getElementById("port-visible-count").textContent = state.mode === "ports" ? "hidden" : "overlay off";
    updateMapStatus();
    return;
  }
  const renderer = state.portRenderer || (state.portRenderer = L.canvas({ padding: 0.5, tolerance: 14 }));
  const zoom = state.map.getZoom();
  const isFiltered = hasActivePortFilter();
  const visiblePorts = state.filteredPorts.filter(port =>
    portVisibleAtZoom(port, zoom)
  );
  visiblePorts.forEach(port => {
    const lat = Number(port.lat);
    const lon = Number(port.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
    const tier = portDisplayTier(port);
    const radius = isFiltered
      ? (tier === 1 ? 6 : tier === 2 ? 5.2 : 4.6)
      : (tier === 1 ? 3.2 : tier === 2 ? 2.7 : 2.25);
    const marker = L.circleMarker([lat, lon], {
      renderer,
      radius,
      color: "#ffffff",
      weight: isFiltered ? 1.4 : (tier === 1 ? 0.9 : 0.5),
      fillColor: state.coastalWeatherEnabled ? "#2c91b4" : portColor(port),
      fillOpacity: tier === 1 || isFiltered ? 0.94 : 0.82
    });
    marker.bindTooltip(portTooltip(port), { className: "port-tooltip", direction: "top", opacity: 1 });
    marker.on("click", () => handlePortClick(port));
    marker.addTo(state.portLayer);
  });
  state.renderedPortCount = visiblePorts.length;
  const visibilityLabel = isFiltered
    ? "filtered"
    : zoom <= 3
      ? "major"
      : zoom === 4
        ? "major + regional"
        : zoom === 5
          ? "expanded"
          : "all";
  document.getElementById("port-visible-count").textContent =
    `${visiblePorts.length.toLocaleString()} ${visibilityLabel}`;
  renderPortResults();
  renderPortMapLegend();
  updateMapStatus();
}

function renderPortResults() {
  const container = document.getElementById("port-results");
  if (!container) return;
  if (!hasActivePortFilter()) {
    container.hidden = true;
    container.innerHTML = "";
    return;
  }
  const primaryMatches = state.filteredPorts || [];
  const includeSecondary = portIncludeSecondary();
  const secondaryOnly = includeSecondary ? [] : matchingSecondaryCommodityPorts();
  const displayPorts = (primaryMatches.length ? primaryMatches : secondaryOnly).slice(0, 40);
  container.hidden = false;
  container.innerHTML = "";

  const head = document.createElement("div");
  head.className = "port-results-head";
  const summary = document.createElement("span");
  summary.textContent = primaryMatches.length
    ? `${primaryMatches.length.toLocaleString()} matching port${primaryMatches.length === 1 ? "" : "s"}`
    : (secondaryOnly.length
      ? `0 primary-cargo matches (${secondaryOnly.length.toLocaleString()} handle as secondary)`
      : "0 matching ports");
  head.appendChild(summary);
  if (primaryMatches.length > 40) {
    const cap = document.createElement("span");
    cap.textContent = "Top 40";
    head.appendChild(cap);
  }
  container.appendChild(head);

  if (secondaryOnly.length > 0) {
    const cta = document.createElement("button");
    cta.type = "button";
    cta.className = "port-secondary-cta";
    cta.textContent = primaryMatches.length
      ? `+ ${secondaryOnly.length.toLocaleString()} also handle selected cargo — Show on map`
      : `Show ${secondaryOnly.length.toLocaleString()} secondary-cargo port${secondaryOnly.length === 1 ? "" : "s"} on map`;
    cta.addEventListener("click", () => {
      const toggle = document.getElementById("port-include-secondary");
      if (toggle) toggle.checked = true;
      onPortFilterChanged();
    });
    container.appendChild(cta);
  }

  if (!displayPorts.length) return;
  const list = document.createElement("div");
  list.className = "port-results-list";
  displayPorts.forEach(port => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "port-result-item";
    const main = document.createElement("span");
    main.className = "port-result-main";
    const dot = document.createElement("i");
    dot.className = "commodity-dot";
    dot.style.background = portColor(port);
    const name = document.createElement("span");
    name.className = "port-result-name";
    name.textContent = port.name || "Port";
    main.appendChild(dot);
    main.appendChild(name);
    const meta = document.createElement("span");
    meta.className = "port-result-meta";
    const cargoLabel = port.primary_commodity_label || port.port_category_label || "Port";
    meta.textContent = `${port.country || ""} · ${cargoLabel}`.replace(/^ · /, "");
    btn.appendChild(main);
    btn.appendChild(meta);
    btn.addEventListener("click", () => {
      const voyageSection = document.querySelector(".voyage-section");
      if (voyageSection?.open) voyageSection.open = false;
      state.routeMode = false;
      const lat = Number(port.lat);
      const lon = Number(port.lon);
      if (state.map && Number.isFinite(lat) && Number.isFinite(lon)) {
        state.map.setView([lat, lon], Math.max(state.map.getZoom(), 7), { animate: false });
      }
      showPortCard(port);
    });
    list.appendChild(btn);
  });
  container.appendChild(list);
}

function portColor(port) {
  if (!port || typeof port !== "object" || Array.isArray(port)) return "#003671";
  const commodityId = port.primary_commodity;
  if (commodityId) {
    return (
      port.primary_commodity_color
      || state.portCommodityPalette?.[commodityId]
      || "#8c7a6b"
    );
  }
  const sector = String(port.port_category || "").toLowerCase();
  if (PORT_SECTOR_COLORS[sector]) return PORT_SECTOR_COLORS[sector];
  return "#003671";
}

function renderPortMapLegend() {
  const mapKey = document.querySelector(".map-key");
  if (!mapKey) return;
  const selectedIds = selectedPortCommodities();
  const facetMap = new Map(
    (state.portCommodityFacets || []).map(item => [item.id, item])
  );
  const coreOrder = [
    "thermal_coal",
    "coking_coal",
    "coal_unsplit",
    "iron_ore",
    "logs_timber",
    "salt",
    "slag",
    "grain",
    "bauxite_alumina",
    "fertiliser"
  ];
  let legendCommodities = [];
  if (selectedIds.length) {
    legendCommodities = selectedIds.map(id => facetMap.get(id) || {
      id,
      label: state.portCommodityLabels?.[id] || labelize(id),
      color: state.portCommodityPalette?.[id] || "#8c7a6b"
    });
  } else {
    const seen = new Set();
    coreOrder.forEach(id => {
      const item = facetMap.get(id);
      if (item && !seen.has(item.id)) {
        seen.add(item.id);
        legendCommodities.push(item);
      }
    });
    (state.portCommodityFacets || []).forEach(item => {
      if (!seen.has(item.id) && legendCommodities.length < 10) {
        seen.add(item.id);
        legendCommodities.push(item);
      }
    });
  }
  if (!legendCommodities.length) return;
  mapKey.querySelectorAll(".commodity-key-item").forEach(node => node.remove());
  const anchor = mapKey.querySelector("span:has(.asset-key)") || mapKey.children[1] || null;
  const seenLabels = new Set();
  Array.from(mapKey.children).forEach(el => {
    const txt = (el.textContent || "").trim();
    if (txt) seenLabels.add(txt.toLowerCase());
  });
  legendCommodities.forEach(item => {
    const label = String(item.label || item.id || "").trim();
    if (!label || seenLabels.has(label.toLowerCase())) return;
    seenLabels.add(label.toLowerCase());
    const span = document.createElement("span");
    span.className = "commodity-key-item";
    const dot = document.createElement("i");
    dot.style.background = /^#[0-9a-fA-F]{6}$/.test(String(item.color || ""))
      ? item.color
      : "#8c7a6b";
    span.appendChild(dot);
    span.appendChild(document.createTextNode(label));
    if (anchor && anchor.parentNode === mapKey) {
      mapKey.insertBefore(span, anchor);
    } else {
      mapKey.appendChild(span);
    }
  });
}

function portTooltip(port) {
  if (!port || typeof port !== "object") return "World port";
  const sectorLabel = port.port_category_label
    || (port.port_category && port.port_category !== "unclassified" ? labelize(port.port_category) : "World port");
  const lines = [`<strong>${escapeHtml(port.name || "Port")}</strong>${port.country ? " · " + escapeHtml(port.country) : ""}`];
  const primary = port.primary_commodity_label;
  if (primary) {
    const dotColor = /^#[0-9a-fA-F]{6}$/.test(String(port.primary_commodity_color || ""))
      ? port.primary_commodity_color
      : portColor(port);
    lines.push(`<i class="commodity-dot" style="background:${escapeAttr(dotColor)}"></i> ${escapeHtml(sectorLabel)} · <b>${escapeHtml(primary)}</b>`);
  } else {
    lines.push(escapeHtml(sectorLabel));
  }
  if (port.commodity_basis) {
    const basisText = String(port.commodity_basis).slice(0, 110);
    lines.push(`<small>${escapeHtml(basisText)}</small>`);
  }
  return lines.join("<br>");
}

function layerUrl(id) {
  const mode = LAYER_CONFIG[id].mode;
  const prefix = mode === "energy" ? "energy" : "commodity";
  const filters = {
    country: document.getElementById(`${prefix}-country`).value,
    status: document.getElementById(`${prefix}-status`).value
  };
  const params = new URLSearchParams({ limit: "150000" });
  if (filters.country) params.set("country", filters.country);
  if (filters.status) params.set("status", filters.status);
  return `/api/map/${encodeURIComponent(id)}?${params}`;
}

function layerCacheKey(id) {
  const role = id === "coal_trade_terminals"
    ? document.getElementById("coal-terminal-role").value
    : id === "iron_ore_terminals"
      ? document.getElementById("iron-terminal-role").value
      : "";
  return `${layerUrl(id)}|${role}`;
}

async function applyWorkspaceFilters(mode) {
  const prefix = mode === "energy" ? "energy" : "commodity";
  state.filters[mode] = {
    country: document.getElementById(`${prefix}-country`).value,
    status: document.getElementById(`${prefix}-status`).value
  };
  WORKSPACE_LAYERS[mode].forEach(id => {
    state.layerEpoch.set(id, (state.layerEpoch.get(id) || 0) + 1);
    const layer = state.assetLayers.get(id);
    if (layer && state.map.hasLayer(layer)) state.map.removeLayer(layer);
    state.assetLayers.delete(id);
  });
  const checked = WORKSPACE_LAYERS[mode]
    .map(id => workspaceInput(mode, id))
    .filter(input => input?.checked);
  for (const input of checked) await toggleAssetLayer(input);
  updateMapStatus();
}

async function toggleAssetLayer(input) {
  const id = input.value;
  const config = LAYER_CONFIG[id];
  const layer = state.assetLayers.get(id);
  if (!input.checked || config.mode !== state.mode) {
    if (layer && state.map.hasLayer(layer)) state.map.removeLayer(layer);
    updateActiveCounts();
    updateMapStatus();
    return;
  }
  setLoading(true, `Loading ${config.label.toLowerCase()}…`);
  try {
    const epoch = state.layerEpoch.get(id) || 0;
    const cacheKey = layerCacheKey(id);
    let points = state.assetCache.get(cacheKey);
    if (!points) {
      const response = await fetch(layerUrl(id));
      if (!response.ok) throw new Error(`Could not load ${config.label}`);
      points = await response.json();
      if (id === "coal_trade_terminals" || id === "iron_ore_terminals") {
        const role = document.getElementById(
          id === "coal_trade_terminals" ? "coal-terminal-role" : "iron-terminal-role"
        ).value;
        if (role) points = points.filter(point => String(point.asset_type || "").includes(role));
      }
      state.assetCache.set(cacheKey, points);
    }
    if (
      epoch !== (state.layerEpoch.get(id) || 0) ||
      !input.checked ||
      config.mode !== state.mode ||
      cacheKey !== layerCacheKey(id)
    ) return;
    let currentLayer = state.assetLayers.get(id);
    if (!currentLayer) {
      currentLayer = buildAssetLayer(id, points);
      currentLayer._pointCount = points.length;
      state.assetLayers.set(id, currentLayer);
    }
    currentLayer.addTo(state.map);
  } catch (error) {
    input.checked = false;
    setStatus(error.message);
  } finally {
    setLoading(false);
    updateActiveCounts();
    updateMapStatus();
  }
}

function buildAssetLayer(id, points) {
  const config = LAYER_CONFIG[id];
  const group = L.layerGroup();
  const renderer = L.canvas({ padding: 0.5 });
  points.forEach(point => {
    const lat = Number(point.lat);
    const lon = Number(point.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
    const marker = L.circleMarker([lat, lon], {
      renderer,
      radius: config.mode === "commodities" ? Math.max(config.radius, 4.5) : config.radius,
      color: "#ffffff",
      weight: config.mode === "commodities" ? 1 : 0.45,
      fillColor: config.color,
      fillOpacity: 0.88,
      interactive: true,
      bubblingMouseEvents: false
    });
    marker.bindTooltip(assetTooltip(config, point), {
      className: "asset-tooltip",
      direction: "top",
      opacity: 1,
      sticky: true
    });
    marker.on("mouseover", () => {
      marker.setStyle({ weight: 2, fillOpacity: 1 });
      marker.openTooltip();
    });
    marker.on("mouseout", () => {
      marker.setStyle({ weight: config.mode === "commodities" ? 1 : 0.45, fillOpacity: 0.88 });
    });
    marker.on("click", event => {
      if (event.originalEvent) L.DomEvent.stopPropagation(event.originalEvent);
      if (["iron_ore_mines", "iron_ore_terminals", "steel_plants"].includes(id)) {
        showCommodityAssetCard(config, { ...point, asset_kind: point.asset_kind || point.layer || id });
      } else {
        showAssetCard(config, point);
      }
    });
    marker.addTo(group);
  });
  return group;
}

function assetTooltip(config, point) {
  const displayedCapacity = point.plant_capacity ?? point.capacity;
  const capacity = displayedCapacity == null ? "" :
    `<br>${Number(displayedCapacity).toLocaleString()} ${escapeHtml(point.capacity_unit || "MW")}`;
  const units = point.unit_count == null ? "" :
    `<br>${Number(point.unit_count).toLocaleString()} unit${Number(point.unit_count) === 1 ? "" : "s"}`;
  const expansion = point.expansion_capacity == null ? "" :
    `<br>Expansion: +${Number(point.expansion_capacity).toLocaleString()} ${escapeHtml(point.capacity_unit || "Mtpa")} (${escapeHtml((point.expansion_status || []).join(" + "))})`;
  const role = point.asset_type ? `<br>${escapeHtml(point.asset_type)}` : "";
  return `<strong>${escapeHtml(point.name || config.label)}</strong>` +
    `${escapeHtml(point.country || "")}${point.status ? " · " + escapeHtml(point.status) : ""}${role}${capacity}${units}${expansion}`;
}

function commodityQuantity(value, unit = "ktpa") {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return null;
  if (String(unit).toLowerCase() === "ktpa") {
    return `${formatNumber(numeric / 1000, 2)} Mtpa`;
  }
  if (String(unit).toLowerCase() === "kt") {
    return `${formatNumber(numeric / 1000, 2)} Mt`;
  }
  return `${formatNumber(numeric, 1)} ${unit}`;
}

function commodityLocation(point) {
  return [point.location_address, point.municipality, point.subnational_unit, point.region]
    .map(presentPlantValue)
    .filter(Boolean)
    .join(" · ");
}

function showCommodityAssetCard(config, point) {
  const card = document.getElementById("port-card");
  card.classList.remove("port-spec-card");
  const kind = point.asset_kind || point.layer;
  const capacity = commodityQuantity(point.capacity, point.capacity_unit || "ktpa");
  const coordinates = Number.isFinite(Number(point.lat)) && Number.isFinite(Number(point.lon))
    ? `${formatNumber(point.lat, 5)}, ${formatNumber(point.lon, 5)}`
    : null;
  const sourceLink = point.source_url
    ? `<a class="detail-source-link" href="${escapeAttr(point.source_url)}" target="_blank" rel="noopener">Open GEM source record</a>`
    : "";
  const mineDetails = kind === "iron_ore_mines"
    ? optionalDetailCell("2024 production", commodityQuantity(point.production_2024_ktpa)) +
      optionalDetailCell("2023 production", commodityQuantity(point.production_2023_ktpa)) +
      optionalDetailCell("2022 production", commodityQuantity(point.production_2022_ktpa)) +
      optionalDetailCell("Proven + probable reserves", commodityQuantity(point.reserves_kt, "kt")) +
      optionalDetailCell("Total resources", commodityQuantity(point.resources_kt, "kt"))
    : "";
  const steelDetails = kind === "steel_plants"
    ? optionalDetailCell("Crude steel capacity", capacity) +
      optionalDetailCell("Iron capacity", commodityQuantity(point.iron_capacity_ktpa)) +
      optionalDetailCell("Blast-furnace capacity", commodityQuantity(point.bf_capacity_ktpa)) +
      optionalDetailCell("DRI capacity", commodityQuantity(point.dri_capacity_ktpa)) +
      optionalDetailCell("Pellet capacity", commodityQuantity(point.pellet_capacity_ktpa)) +
      optionalDetailCell("Coking capacity", commodityQuantity(point.coking_capacity_ktpa)) +
      optionalDetailCell("Main equipment", point.main_equipment) +
      optionalDetailCell("Power source", point.power_source) +
      optionalDetailCell("Iron ore source", point.iron_ore_source) +
      optionalDetailCell("Met coal source", point.met_coal_source) +
      optionalDetailCell("Steel products", point.product_type) +
      optionalDetailCell("End users", point.steel_end_users) +
      optionalDetailCell("Workforce", point.workforce_size)
    : "";
  const terminalDetails = kind === "iron_ore_terminals"
    ? optionalDetailCell("Trade direction", point.asset_type) +
      optionalDetailCell("Parent port", point.parent_port) +
      optionalDetailCell("Product", point.product_type) +
      optionalDetailCell("Evidence", point.evidence_level) +
      optionalDetailCell("Source review", point.source_date)
    : "";
  const note = kind === "iron_ore_mines"
    ? "Mine production, capacity, resources, ownership and location fields are from the GEM Global Iron Ore Mines Tracker. Unpublished values are omitted."
    : kind === "steel_plants"
      ? "Plant capacity, equipment, raw-material sourcing and ownership fields are from the GEM Global Iron and Steel Plant Tracker. Unpublished values are omitted."
      : point.coverage_note || "Major iron-ore terminal catalogue; not exhaustive.";
  document.getElementById("port-card-content").innerHTML =
    `<span class="detail-eyebrow">${escapeHtml(config.label)}</span>` +
    `<h2>${escapeHtml(point.name || config.label)}</h2>` +
    `<p class="detail-meta">${escapeHtml(point.country || "Country unknown")}</p>` +
    `<div class="detail-grid">` +
    optionalDetailCell("Status", point.status) +
    optionalDetailCell("Asset ID", point.id) +
    (kind === "steel_plants" ? "" : optionalDetailCell("Capacity", capacity)) +
    mineDetails + steelDetails + terminalDetails +
    optionalDetailCell("Owner", point.owner) +
    optionalDetailCell("Parent company", point.parent_company) +
    optionalDetailCell("Start date", point.start_date) +
    optionalDetailCell("Stop date", point.stop_date) +
    optionalDetailCell("Plant age", point.plant_age) +
    optionalDetailCell("Location", commodityLocation(point)) +
    optionalDetailCell("Coordinate accuracy", point.coordinate_accuracy) +
    optionalDetailCell("Coordinates", coordinates) +
    `</div>` +
    (sourceLink ? `<div class="detail-source-links">${sourceLink}</div>` : "") +
    `<p class="detail-note">${escapeHtml(note)}${point.source_text ? ` Source: ${escapeHtml(point.source_text)}${point.source_date ? ` (${escapeHtml(point.source_date)})` : ""}.` : ""}</p>`;
  card.classList.add("open");
  card.setAttribute("aria-hidden", "false");
}

function handlePortClick(port) {
  const voyageActive = document.querySelector(".voyage-section").open;
  if (!state.routeMode && !voyageActive) {
    showPortCard(port);
    return;
  }
  if (!state.routeMode) {
    state.routeMode = true;
    state.routePickIndex = 0;
  }
  state.routePorts[state.routePickIndex] = port;
  state.routePickIndex += 1;
  updateRouteSelection();
  if (state.routePickIndex >= 2) {
    state.routeMode = false;
    state.routePickIndex = 0;
    document.getElementById("route-pick").classList.remove("active");
    document.getElementById("route-pick").textContent = "Select two ports on map";
    renderPorts();
    calculateRoute();
  }
}

function routePortLabel(port) {
  return `${port.name}${port.country ? " · " + port.country : ""}`;
}

function populateRoutePortSearch() {
  document.getElementById("route-port-options").innerHTML = state.routePortCatalog.flatMap(port => [
    `<option value="${escapeAttr(routePortLabel(port))}"></option>`,
    ...(port.search_aliases || []).map(alias =>
      `<option value="${escapeAttr(alias)}">${escapeHtml(port.name)} · ${escapeHtml(port.country || "")}</option>`
    )
  ]).join("");
}

function normalizedPortQuery(value) {
  return String(value || "").trim().toLocaleLowerCase();
}

function routePortFromQuery(query) {
  const normalized = normalizedPortQuery(query);
  if (!normalized) return null;
  const exactLabel = state.routePortCatalog.find(port =>
    normalizedPortQuery(routePortLabel(port)) === normalized
  );
  if (exactLabel) return exactLabel;
  const exactName = state.routePortCatalog.find(port =>
    normalizedPortQuery(port.name) === normalized
  );
  if (exactName) return exactName;
  const exactAliasMatches = state.routePortCatalog.filter(port =>
    (port.search_aliases || []).some(alias =>
      normalizedPortQuery(alias) === normalized
    )
  );
  if (exactAliasMatches.length) {
    return exactAliasMatches.find(port => port.specialist_terminal)
      || exactAliasMatches[0];
  }
  return state.routePortCatalog.find(port =>
    normalizedPortQuery(port.name).startsWith(normalized)
  ) || state.routePortCatalog.find(port =>
    normalizedPortQuery(routePortLabel(port)).includes(normalized)
  ) || state.routePortCatalog.find(port =>
    (port.search_aliases || []).some(alias =>
      normalizedPortQuery(alias).includes(normalized)
    )
  ) || null;
}

function selectRoutePortFromInput(index, input) {
  const query = input.value.trim();
  if (!query) {
    clearRoutePort(index);
    return;
  }
  const port = routePortFromQuery(query);
  if (!port) {
    delete state.routePorts[index];
    state.routeLayer.clearLayers();
    document.getElementById(index === 0 ? "route-from-name" : "route-to-name").textContent =
      index === 0 ? "Select origin" : "Select destination";
    document.getElementById("route-result").textContent =
      "No matching port found. Continue typing or choose a port from the suggestions.";
    input.setCustomValidity("No matching port found. Choose a port from the suggestions.");
    input.reportValidity();
    return;
  }
  input.setCustomValidity("");
  selectRoutePort(index, port.id);
}

function clearRoutePort(index) {
  delete state.routePorts[index];
  state.routeLayer.clearLayers();
  updateRouteSelection();
  renderPorts();
  document.getElementById("route-result").textContent =
    "Type both port names or select them directly on the map.";
}

function selectRoutePort(index, portId) {
  const port = state.routePortCatalog.find(item => String(item.id) === String(portId));
  if (port) state.routePorts[index] = port;
  else delete state.routePorts[index];
  state.routeMode = false;
  document.getElementById("route-pick").classList.remove("active");
  document.getElementById("route-pick").textContent = "Select two ports on map";
  updateRouteSelection();
  renderPorts();
  if (state.routePorts[0] && state.routePorts[1]) calculateRoute();
  else {
    state.routeLayer.clearLayers();
    document.getElementById("route-result").textContent =
      "Choose both ports or select them directly on the map.";
  }
}

function startRoutePicking() {
  state.routeMode = true;
  state.routePickIndex = 0;
  renderPorts();
  closePortCard();
  const button = document.getElementById("route-pick");
  button.classList.add("active");
  button.textContent = "Click origin port…";
  document.getElementById("route-result").textContent = "Click a port dot for the origin, then another for the destination.";
}

function updateRouteSelection() {
  const from = state.routePorts[0];
  const to = state.routePorts[1];
  const fromInput = document.getElementById("route-from-input");
  const toInput = document.getElementById("route-to-input");
  fromInput.value = from ? routePortLabel(from) : "";
  toInput.value = to ? routePortLabel(to) : "";
  fromInput.setCustomValidity("");
  toInput.setCustomValidity("");
  document.getElementById("route-from-name").textContent = from ? from.name : "Select origin";
  document.getElementById("route-to-name").textContent = to ? to.name : "Select destination";
  const button = document.getElementById("route-pick");
  if (state.routeMode) {
    button.textContent = state.routePickIndex === 0
      ? "Click origin port…"
      : "Click destination port…";
  }
}

function resetRoute(clearText = true) {
  state.routeLayer.clearLayers();
  state.routePorts = [];
  state.routeMode = false;
  state.routePickIndex = 0;
  const button = document.getElementById("route-pick");
  button.classList.remove("active");
  button.textContent = "Select two ports on map";
  updateRouteSelection();
  renderPorts();
  if (clearText) document.getElementById("route-result").textContent = "Click the button, then choose two port dots.";
}

function formatVoyageHours(value) {
  const hours = Math.max(0, Math.round(Number(value || 0)));
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
}

async function calculateRoute() {
  if (!state.routePorts[0] || !state.routePorts[1]) return;
  const [from, to] = state.routePorts;
  const speed = Number(document.getElementById("route-speed").value) || 12;
  const seaMargin = Number(document.getElementById("route-sea-margin").value) || 0;
  const portHours = Number(document.getElementById("route-port-hours").value) || 0;
  const canalHours = Number(document.getElementById("route-canal-hours").value) || 0;
  const avoid = Array.from(
    document.querySelectorAll(".route-restrictions input:checked")
  ).map(input => input.value);
  const avoidPiracy = document.getElementById("avoid-piracy")?.checked !== false;
  const avoidJwc = document.getElementById("avoid-jwc")?.checked === true;
  const result = document.getElementById("route-result");
  result.textContent = "Calculating sea route…";
  try {
    const response = await fetch("/api/route", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from_lon: from.lon, from_lat: from.lat, to_lon: to.lon, to_lat: to.lat,
        from_port_id: String(from.id), to_port_id: String(to.id),
        speed_knots: speed, sea_margin_pct: seaMargin,
        port_time_hours: portHours, canal_delay_hours: canalHours,
        avoid,
        avoid_piracy: avoidPiracy,
        avoid_jwc: avoidJwc,
        from_name: from.name, to_name: to.name
      })
    });
    const route = await response.json();
    if (!response.ok) throw new Error(route.detail || "Route calculation failed");
    const coordinates = (route.coordinates || []).map(item => [item[1], item[0]]);
    state.routeLayer.clearLayers();
    if (coordinates.length) {
      const routeSegments = Array.isArray(route.eca_segments) ? route.eca_segments : [];
      const ecaNames = new Map((route.zones?.eca_zones || []).map(zone => [String(zone.id), String(zone.name || zone.id)]));
      if (routeSegments.length) {
        routeSegments.forEach(segment => {
          const points = (segment.coordinates || []).map(item => [item[1], item[0]]);
          if (points.length < 2) return;
          const names = (segment.zone_ids || []).map(id => ecaNames.get(String(id)) || String(id));
          L.polyline(points, {
            color: segment.in_eca ? "#168a4b" : "#db2f34",
            weight: 3.8, opacity: 0.96,
            dashArray: segment.boundary_status === "unverified" ? "5 5" : undefined
          }).bindTooltip(segment.in_eca
            ? `ECA / SECA · ${escapeHtml(names.join(", "))} · ${formatNumber(segment.distance_nm, 1)} nm`
            : segment.boundary_status === "unverified"
              ? `ECA boundary unverified · ${formatNumber(segment.distance_nm, 1)} nm`
              : `Outside ECA / SECA · ${formatNumber(segment.distance_nm, 1)} nm`
          ).addTo(state.routeLayer);
        });
      } else {
        L.polyline(coordinates, { color: "#db2f34", weight: 3.2, opacity: 0.92 }).addTo(state.routeLayer);
      }
      L.circleMarker(coordinates[0], { radius: 6, color: "#fff", weight: 2, fillColor: "#003671", fillOpacity: 1 }).addTo(state.routeLayer);
      L.circleMarker(coordinates[coordinates.length - 1], { radius: 6, color: "#fff", weight: 2, fillColor: "#db2f34", fillOpacity: 1 }).addTo(state.routeLayer);
      (route.route_ports || []).forEach((port, index) => {
        const marker = L.circleMarker([Number(port.lat), Number(port.lon)], {
          radius: 3,
          color: "#1c294a",
          weight: 0.8,
          opacity: 0.28,
          fillColor: "#ffffff",
          fillOpacity: 0.2
        }).addTo(state.routeLayer);
        marker.bindTooltip(
          escapeHtml(port.name || "Route port"),
          {
            className: "route-port-label",
            permanent: true,
            direction: index % 2 ? "bottom" : "top",
            offset: [0, index % 2 ? 5 : -5],
            opacity: 1
          }
        );
        marker.bindPopup(
          `<strong>${escapeHtml(port.name || "Route port")}</strong>` +
          `<br>${escapeHtml(port.country || "")}` +
          `<br>${formatNumber(port.distance_from_route_nm, 0)} nm from calculated track`
        );
      });
      state.map.fitBounds(coordinates, { padding: [50, 50] });
    }
    const nm = route.distance_nm != null ? route.distance_nm : route.distance_km / 1.852;
    const confidence = String(route.route_confidence || "estimated").toLowerCase();
    const confidenceLabel = route.routing_profile === "verified-approach-dense-corridor"
      ? "verified approaches"
      : `${confidence} confidence`;
    const alternate = route.alternate_cape_nm
      ? `<div><span>Alternative avoiding Suez</span><b>${formatNumber(route.alternate_cape_nm, 0)} nm · ${formatVoyageHours(Number(route.alternate_cape_days) * 24)}</b></div>`
      : "";
    const routePorts = (route.route_ports || []).length
      ? `<p class="route-port-summary"><b>Ports along the way</b><br>` +
        `${(route.route_ports || []).map(port =>
          `${escapeHtml(port.name || "Port")} (${formatNumber(port.distance_from_route_nm, 0)} nm)`
        ).join(" · ")}</p>`
      : "";
    result.innerHTML =
      `<div class="route-result-head"><div><span>Routed distance</span><strong>${formatNumber(nm, 0)} nm</strong></div>` +
      `<em class="route-confidence ${escapeAttr(confidence)}">${escapeHtml(confidenceLabel)}</em></div>` +
      `<div class="route-eca-legend" aria-label="Voyage route ECA colour key"><span><i class="outside"></i>Outside ECA / SECA</span><span><i class="inside"></i>Inside ECA / SECA</span></div>` +
      `<div class="route-result-grid">` +
      `<div><span>Calm-sea time</span><b>${formatVoyageHours(route.calm_sea_hours)}</b></div>` +
      `<div><span>Total elapsed</span><b>${formatVoyageHours(route.total_duration_hours)}</b></div>` +
      `${alternate}</div>` +
      `<p><b>${escapeHtml(route.via ? "Via " + route.via : "Open-sea network route")}</b><br>` +
      `${formatNumber(speed, 1)} kn + ${formatNumber(route.sea_margin_pct, 1)}% sea margin` +
      `${Number(route.port_time_hours) ? ` + ${formatNumber(route.port_time_hours, 0)} hr port time` : ""}` +
      `${Number(route.canal_delay_hours) ? ` + ${formatNumber(route.canal_delay_hours, 0)} hr canal delay` : ""}</p>` +
      routePorts +
      `${route.corridor_preference ? `<p><b>Routing preference</b><br>${escapeHtml(String(route.corridor_preference).replaceAll("_", " "))}</p>` : ""}` +
      `${route.zones?.eca_zones?.length ? `<p><b>ECA exposure</b> · ${formatNumber(route.zones.eca_distance_nm || route.zones.eca_zones.reduce((sum, zone) => sum + Number(zone.distance_nm || 0), 0), 0)} nm · ${route.zones.requires_mgo ? "MGO review required" : "No MGO flag"}</p>` : ""}` +
      `${route.zones?.eca_boundary_status === "unverified" ? `<p class="route-eca-warning">ECA boundary status is unverified on part of this route; red segments there do not confirm that the vessel is outside an ECA.</p>` : ""}` +
      `<small>${escapeHtml(route.coordinate_source || "Selected port coordinates")} · ` +
      `${Number(route.waypoint_count || 0).toLocaleString()} route points · analytical estimate, not for navigation.</small>`;
  } catch (error) {
    result.textContent = error.message;
  }
}

function safeExternalHttpUrl(rawUrl) {
  const text = String(rawUrl || "").trim();
  if (!text) return null;
  try {
    const parsed = new URL(text, window.location.origin);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : null;
  } catch (_) {
    return null;
  }
}

function renderPortCardContent(port, detail) {
  const card = document.getElementById("port-card");
  card.classList.toggle("port-spec-card", Boolean(detail.berth_detail));
  const sectorLabel = detail.port_category_label
    || (detail.port_category && detail.port_category !== "unclassified" ? labelize(detail.port_category) : "Unclassified");
  const primaryLabel = detail.primary_commodity_label || "";
  const primaryColor = /^#[0-9a-fA-F]{6}$/.test(String(detail.primary_commodity_color || ""))
    ? detail.primary_commodity_color
    : portColor(detail);
  const secondaryList = Array.isArray(detail.secondary_commodities)
    ? detail.secondary_commodities
        .map(item => (typeof item === "string" ? item : item?.label || item?.id || ""))
        .map(s => String(s || "").trim())
        .filter(Boolean)
    : [];
  const safeSourceHref = safeExternalHttpUrl(detail.commodity_source_url);
  const commoditySourceText = detail.commodity_source ? escapeHtml(detail.commodity_source) : "";
  const sourceLinkHtml = safeSourceHref
    ? ` · <a href="${escapeAttr(safeSourceHref)}" target="_blank" rel="noopener noreferrer">${commoditySourceText || "Source"} ↗</a>`
    : (commoditySourceText ? ` · ${commoditySourceText}` : "");
  const commodityBadgeHtml = primaryLabel
    ? `<span class="port-card-commodity-pill"><i class="commodity-dot" style="background:${escapeAttr(primaryColor)}"></i>${escapeHtml(primaryLabel)}</span>`
    : "";
  const secondaryHtml = secondaryList.length
    ? `<p class="port-commodity-secondary"><strong>Also handles:</strong> ${secondaryList.map(escapeHtml).join(" · ")}</p>`
    : "";
  const basisHtml = detail.commodity_basis || sourceLinkHtml
    ? `<div class="port-commodity-basis"><strong>Commodity basis:</strong> ${escapeHtml(detail.commodity_basis || "Port classification")}${sourceLinkHtml}</div>`
    : "";
  document.getElementById("port-card-content").innerHTML =
    `<span class="detail-eyebrow">Port</span><h2>${escapeHtml(detail.name || "Port")}</h2>` +
    `<p class="detail-meta">${escapeHtml(detail.country || "Country unknown")}${detail.unlocode ? " · " + escapeHtml(detail.unlocode) : ""}</p>` +
    `<div class="port-card-sector-row"><span class="port-sector-badge">${escapeHtml(sectorLabel)}</span>${commodityBadgeHtml}</div>` +
    secondaryHtml +
    basisHtml +
    `<div class="detail-grid">` +
    detailCell("Port category", sectorLabel) + detailCell("Most traded", primaryLabel || "—") +
    detailCell("Harbor size", detail.harbor_size) + detailCell("Harbor type", detail.harbor_type) +
    detailCell("Channel depth", detail.channel_depth) + detailCell("Cargo pier", detail.cargo_depth) +
    detailCell("Anchorage", detail.anchorage_depth) + detailCell("Max vessel", detail.max_vessel) +
    `</div>${renderPortBerthDetails(detail.berth_detail)}<section id="port-outlook-card" data-port-id="${escapeAttr(String(port.id))}"><p>Loading disruption outlook…</p></section>`;
  card.classList.add("open");
  card.setAttribute("aria-hidden", "false");
  const newsButton = document.createElement("button");
  newsButton.textContent = "Related news and reports";
  newsButton.className = "secondary-button";
  newsButton.hidden = !window.hrpCan?.('news');
  newsButton.addEventListener("click", () => {
    if (window.openNewsIntelligence) window.openNewsIntelligence(detail.name);
  });
  document.getElementById("port-card-content").appendChild(newsButton);
  if (window.hrpCan?.('berthing_status')) {
    const berthButton = document.createElement("button");
    berthButton.textContent = "Open Vessel Berthing Status";
    berthButton.className = "secondary-button";
    berthButton.addEventListener("click", () => {
      document.getElementById("berthing-port").value = detail.name || "";
      activateMode("berthing-status");
      closePortCard();
    });
    document.getElementById("port-card-content").appendChild(berthButton);
  }
}

async function showPortCard(port) {
  if (window.hrpCan && !window.hrpCan('ports')) return;
  const card = document.getElementById("port-card");
  card.dataset.activePortId = String(port.id);
  renderPortCardContent(port, port);
  const response = await fetch("/api/ports/" + encodeURIComponent(port.id));
  const detail = response.ok ? await response.json() : port;
  if (card.dataset.activePortId !== String(port.id)) return;
  renderPortCardContent(port, detail);
  if (window.hrpCan?.('weather')) loadPortCardOutlook(port.id);
  else document.getElementById('port-outlook-card').hidden=true;
}

function renderPortBerthDetails(info) {
  if (!info) return `<p class="detail-note">Berth count and berth use have not been verified for this port.</p>`;
  const count = info.total_berths == null ? "Not reported" : formatNumber(info.total_berths, 0);
  const dryCount = info.dry_bulk_berths == null ? "Not separately reported" : formatNumber(info.dry_bulk_berths, 0);
  const rows = info.berths || [];
  return `<section class="port-spec-section port-berth-section" aria-label="Berth use">` +
    `<h3>Berths and dry bulk use</h3>` +
    `<p class="port-berth-scope">${escapeHtml(info.scope || "Port")} · ${escapeHtml(info.scope_type || "port")} scope · source snapshot ${escapeHtml(info.source_as_of || "date unavailable")}</p>` +
    `<div class="detail-grid port-berth-counts">${detailCell("Documented berths", count)}${detailCell("Documented dry bulk berths", dryCount)}</div>` +
    (rows.length ? `<div class="port-berth-table-wrap"><table class="port-berth-table"><thead><tr><th>Berth or group</th><th>Reported use</th><th>Draft</th><th>Source</th></tr></thead><tbody>` +
      rows.map(row => `<tr><th scope="row">${escapeHtml(row.name || "Unnamed berth")}</th><td>${escapeHtml(row.use || "Use not reported")}</td>` +
        `<td>${row.draft_m == null ? "—" : `${escapeHtml(formatNumber(row.draft_m, 1))} m`}</td>` +
        `<td>${row.source_url ? `<a href="${escapeAttr(row.source_url)}" target="_blank" rel="noopener noreferrer">Source ↗</a>` : "—"}</td></tr>`).join("") +
      `</tbody></table></div>` : `<p class="port-spec-note">No named dry bulk berth has been verified in the loaded source.</p>`) +
    `<p class="detail-note">${escapeHtml(info.coverage_note || "Berth assignments can change; check the port authority for current operations.")}</p></section>`;
}

function showAssetCard(config, point) {
  if (point.asset_kind === "coal_trade_terminals" && point.port_specification_available) {
    showCoalPortDetails(point);
    return;
  }
  if (
    point.asset_kind === "power_consumers" ||
    point.gem_location_id ||
    String(config.label || "").toLowerCase() === "coal plant"
  ) {
    showCoalPlantCard(config, point);
    return;
  }
  const card = document.getElementById("port-card");
  card.classList.remove("port-spec-card");
  const sourceLink = point.source_url
    ? `<a class="detail-source-link" href="${escapeAttr(point.source_url)}" target="_blank" rel="noopener">Open source</a>`
    : "";
  document.getElementById("port-card-content").innerHTML =
    `<span class="detail-eyebrow">${escapeHtml(config.label)}</span><h2>${escapeHtml(point.name || config.label)}</h2>` +
    `<p class="detail-meta">${escapeHtml(point.country || "Country unknown")}</p>` +
    `<div class="detail-grid">` +
    detailCell("Status", point.status) +
    detailCell("Capacity", point.capacity == null ? "Unknown" : Number(point.capacity).toLocaleString() + " " + (point.capacity_unit || "MW")) +
    detailCell("Trade role", point.asset_type) +
    detailCell("Parent port", point.parent_port) +
    detailCell("Project status", point.project_status) +
    detailCell(
      "Expansion",
      point.expansion_capacity == null
        ? null
        : `+${Number(point.expansion_capacity).toLocaleString()} ${point.capacity_unit || "Mtpa"} · ${(point.expansion_status || []).join(" + ")}`
    ) +
    detailCell(
      "Potential capacity",
      point.potential_capacity == null
        ? null
        : `${Number(point.potential_capacity).toLocaleString()} ${point.capacity_unit || "Mtpa"}`
    ) +
    detailCell("Product", point.product_type) +
    detailCell("Supply source", point.source_text) +
    detailCell("Evidence", point.evidence_level) +
    detailCell("Source review", point.source_date) +
    `</div>${sourceLink}<p class="detail-note">${escapeHtml(point.coverage_note || "Source: Global Energy Monitor workbook layer.")}</p>`;
  card.classList.add("open");
  card.setAttribute("aria-hidden", "false");
}

function presentPlantValue(value) {
  if (value == null) return null;
  const text = String(value).trim();
  return text && !["nan", "null", "unknown"].includes(text.toLowerCase())
    ? text
    : null;
}

function finitePlantNumber(value) {
  return presentPlantValue(value) == null ? Number.NaN : Number(value);
}

function optionalDetailCell(label, value) {
  const displayed = presentPlantValue(value);
  return displayed ? detailCell(label, displayed) : "";
}

function plantCommissioning(point) {
  const start = Number(point.commissioning_start_year || point.unit_start_year);
  const end = Number(point.commissioning_end_year || point.unit_start_year);
  if (!Number.isFinite(start)) return null;
  return Number.isFinite(end) && end !== start ? `${start}–${end}` : String(start);
}

function showCoalPlantCard(config, point) {
  const card = document.getElementById("port-card");
  card.classList.remove("port-spec-card");
  const capacity = finitePlantNumber(point.plant_capacity ?? point.capacity);
  const unitCapacity = finitePlantNumber(point.capacity);
  const unitCount = finitePlantNumber(point.unit_count);
  const location = [
    presentPlantValue(point.location),
    presentPlantValue(point.district),
    presentPlantValue(point.state)
  ].filter(Boolean).join(" · ");
  const unitSummary = Number.isFinite(unitCount)
    ? `${unitCount.toLocaleString()} unit${unitCount === 1 ? "" : "s"}`
      + (Number.isFinite(unitCapacity) ? ` · selected unit ${unitCapacity.toLocaleString()} MW` : "")
    : presentPlantValue(point.unit);
  const factor = finitePlantNumber(point.capacity_factor);
  const co2 = finitePlantNumber(point.annual_co2_mtpa);
  const ceaSummary = point.cea_verified
    ? `${point.cea_unit_count} × ${Number(point.cea_capacity_mw / point.cea_unit_count).toLocaleString()} MW · commissioned ${point.cea_commissioning}`
    : null;
  const sourceLinks = [
    point.source_url
      ? `<a class="detail-source-link" href="${escapeAttr(point.source_url)}" target="_blank" rel="noopener">GEM plant record</a>`
      : "",
    point.cea_source_url
      ? `<a class="detail-source-link" href="${escapeAttr(point.cea_source_url)}" target="_blank" rel="noopener">CEA station register</a>`
      : "",
    point.npp_source_url
      ? `<a class="detail-source-link" href="${escapeAttr(point.npp_source_url)}" target="_blank" rel="noopener">NPP current reports</a>`
      : "",
    point.ministry_coal_source_url
      ? `<a class="detail-source-link" href="${escapeAttr(point.ministry_coal_source_url)}" target="_blank" rel="noopener">Coal-linkage records</a>`
      : ""
  ].filter(Boolean).join("");
  document.getElementById("port-card-content").innerHTML =
    `<span class="detail-eyebrow">${escapeHtml(config.label || "Coal-fired power plant")}</span>` +
    `<h2>${escapeHtml(point.name || "Coal-fired power plant")}</h2>` +
    `<p class="detail-meta">${escapeHtml(point.country || "Country unknown")}${point.state ? " · " + escapeHtml(point.state) : ""}</p>` +
    `<div class="detail-grid">` +
    optionalDetailCell("Status", point.status) +
    optionalDetailCell(
      "Plant capacity",
      Number.isFinite(capacity) ? `${capacity.toLocaleString()} MW` : null
    ) +
    optionalDetailCell("Unit configuration", unitSummary) +
    optionalDetailCell("Commissioned", plantCommissioning(point)) +
    optionalDetailCell("Owner", point.owner) +
    optionalDetailCell("Parent company", point.parent_company) +
    optionalDetailCell("Technology", point.combustion_technology) +
    optionalDetailCell("Coal type", point.coal_type) +
    optionalDetailCell("Coal source", point.coal_source) +
    optionalDetailCell("Captive industry use", point.captive_use) +
    optionalDetailCell("Location", location) +
    optionalDetailCell("Location accuracy", point.location_accuracy) +
    optionalDetailCell(
      "Capacity factor",
      Number.isFinite(factor) ? `${formatNumber(factor * 100, 1)}%` : null
    ) +
    optionalDetailCell(
      "Annual CO₂",
      Number.isFinite(co2) ? `${formatNumber(co2, 2)} Mt/year` : null
    ) +
    optionalDetailCell("CEA verification", ceaSummary) +
    optionalDetailCell(
      "CEA organisation / sector",
      point.cea_verified ? `${point.cea_organisation} · ${point.cea_sector}` : null
    ) +
    optionalDetailCell("Environmental permits", point.permits) +
    `</div>` +
    (sourceLinks ? `<div class="detail-source-links">${sourceLinks}</div>` : "") +
    `<p class="detail-note">${escapeHtml(
      point.cea_verified
        ? `CEA station details verified against the register dated ${point.cea_source_as_of}. Other technical, ownership and coal-supply fields are from the GEM plant record.`
        : point.coverage_note || "Plant attributes are from the Global Energy Monitor coal plant tracker."
    )}</p>`;
  card.classList.add("open");
  card.setAttribute("aria-hidden", "false");
}

async function showCoalPortDetails(point) {
  const card = document.getElementById("port-card");
  const content = document.getElementById("port-card-content");
  card.classList.add("port-spec-card", "open");
  card.setAttribute("aria-hidden", "false");
  content.innerHTML =
    `<span class="detail-eyebrow">India coal port</span>` +
    `<h2>${escapeHtml(point.name || "Port")}</h2>` +
    `<p class="detail-meta">Loading consolidated port specifications…</p>`;
  try {
    const response = await fetch(
      `/api/coal/port-specifications/${encodeURIComponent(point.id)}`
    );
    const detail = await response.json();
    if (!response.ok) throw new Error(detail.detail || "Port specifications are unavailable");
    const draft = detail.max_documented_draft_m == null
      ? "Not published"
      : `${formatNumber(detail.max_documented_draft_m, 1)} m`;
    const berthCount = detail.documented_berth_count == null
      ? "Not published"
      : formatNumber(detail.documented_berth_count, 0);
    const dryBulkCount = detail.documented_dry_bulk_berth_count == null
      ? "Not classified"
      : formatNumber(detail.documented_dry_bulk_berth_count, 0);
    const portCapacity = detail.port_capacity_mtpa == null
      ? "Not published"
      : `${formatNumber(detail.port_capacity_mtpa, 1)} MTPA`;
    const traffic = detail.latest_traffic_mt == null
      ? "Not available"
      : `${formatNumber(detail.latest_traffic_mt, 3)} MT`;
    const facilityRows = (detail.dry_bulk_facilities?.length
      ? detail.dry_bulk_facilities
      : detail.berth_facilities || []).slice(0, 14);
    const commodities = (detail.dry_bulk_commodities || []).slice(0, 8);
    const commodityFlows = (detail.commodity_flows || []).slice(0, 16);
    const sources = detail.sources || [];
    const lat = Number(detail.latitude);
    const lon = Number(detail.longitude);
    const satelliteViews = Number.isFinite(lat) && Number.isFinite(lon)
      ? (detail.satellite_context?.views || []).map(view =>
          `<figure><img loading="lazy" alt="${escapeAttr(`${view.label} satellite view of ${detail.asset_name}`)}" src="${escapeAttr(satelliteImageUrl(lat, lon, Number(view.span_degrees)))}">` +
          `<figcaption>${escapeHtml(view.label)}</figcaption></figure>`
        ).join("")
      : `<div class="coal-empty">Coordinates unavailable for satellite context.</div>`;
    content.innerHTML =
      `<span class="detail-eyebrow">India coal port</span>` +
      `<h2>${escapeHtml(detail.asset_name)}</h2>` +
      `<p class="detail-meta">${escapeHtml(detail.official_port_name || "Official port match unavailable")} · ${escapeHtml(detail.state_ut || "India")} · ${escapeHtml(detail.port_class || "Port class unavailable")}</p>` +
      `<div class="detail-grid port-spec-grid">` +
      detailCell("Max documented draft", draft) +
      detailCell("Documented berths", berthCount) +
      detailCell("Dry-bulk facilities", dryBulkCount) +
      detailCell("Port capacity", portCapacity) +
      detailCell("Latest port traffic", traffic) +
      detailCell("Traffic period", detail.latest_traffic_period) +
      detailCell("Terminal operating capacity", detail.terminal_operating_capacity_mtpa == null ? null : `${formatNumber(detail.terminal_operating_capacity_mtpa, 1)} MTPA`) +
      detailCell("Terminal expansion", detail.terminal_expansion_capacity_mtpa == null ? null : `+${formatNumber(detail.terminal_expansion_capacity_mtpa, 1)} MTPA`) +
      `</div>` +
      (detail.specification_note ? `<p class="port-spec-note">${escapeHtml(detail.specification_note)}</p>` : "") +
      `<section class="port-spec-section"><h3>Satellite context</h3><div class="satellite-grid">${satelliteViews}</div>` +
      `<small>Imagery: <a href="${escapeAttr(detail.satellite_context?.attribution_url || "https://www.arcgis.com/")}" target="_blank" rel="noopener noreferrer">Esri World Imagery</a>. Images provide geographic context and are not navigational charts.</small></section>` +
      `<section class="port-spec-section"><h3>Berths and terminal facilities</h3>` +
      (facilityRows.length
        ? `<ul class="facility-list">${facilityRows.map(item =>
            `<li><strong>${escapeHtml(item.name || "Documented facility")}</strong>` +
            `<span>${escapeHtml(formatFacilityPrimaryLine(item))}</span>` +
            (formatFacilitySecondaryLine(item)
              ? `<small>${escapeHtml(formatFacilitySecondaryLine(item))}</small>`
              : "") +
            (item.draft_conditions
              ? `<em>${escapeHtml(item.draft_conditions)}</em>`
              : "") +
            `</li>`
          ).join("")}</ul>`
        : `<div class="coal-empty">No berth-level specification was safely flattenable from the supplied workbook or current official source.</div>`) +
      (detail.berth_facilities?.length > facilityRows.length
        ? `<p class="port-spec-more">Showing ${facilityRows.length} dry-bulk-relevant records from ${detail.berth_facilities.length} documented berth/facility rows.</p>`
        : "") +
      `</section>` +
      (commodityFlows.length
        ? `<section class="port-spec-section"><h3>Coal flows by direction</h3><div class="commodity-chips">${commodityFlows.map(item =>
            `<span><strong>${escapeHtml(labelize(item.trade_direction || "reported flow"))}</strong>` +
            `${escapeHtml(labelize(item.commodity || "coal"))} · ${formatNumber(item.quantity_mt, 3)} MT · ${escapeHtml(item.period || "")}</span>`
          ).join("")}</div></section>`
        : "") +
      (commodities.length
        ? `<section class="port-spec-section"><h3>Latest documented dry-bulk flows</h3><div class="commodity-chips">${commodities.map(item =>
            `<span><strong>${escapeHtml(item.commodity)}</strong>${formatNumber(item.total_mt, 3)} MT · FY ${escapeHtml(item.fy || "")}</span>`
          ).join("")}</div></section>`
        : "") +
      `<section class="port-spec-section"><h3>Sources and verification</h3>` +
      (detail.official_website
        ? `<a class="official-port-link" href="${escapeAttr(detail.official_website)}" target="_blank" rel="noopener noreferrer">Open official port website ↗</a>`
        : "") +
      `<a class="official-port-link secondary" href="/api/coal/port-specifications/export">Download consolidated CSV</a>` +
      `<ul class="source-list">${sources.map(source =>
        `<li><a href="${escapeAttr(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.title)}</a>` +
        `<span>${escapeHtml(source.scope || "")}${source.as_of ? ` · ${escapeHtml(String(source.as_of))}` : ""}</span></li>`
      ).join("")}</ul></section>` +
      `<p class="detail-note">${escapeHtml(detail.data_caveat || "Confirm current marine restrictions with the port or vessel agent.")}</p>`;
  } catch (error) {
    content.innerHTML =
      `<span class="detail-eyebrow">India coal port</span><h2>${escapeHtml(point.name || "Port")}</h2>` +
      `<p class="detail-note">${escapeHtml(error.message)}</p>`;
  }
}

function formatFacilityPrimaryLine(item) {
  const type = labelize(item.facility_type || "facility");
  const role = item.import_export_role && item.import_export_role !== "unknown"
    ? ` · ${labelize(item.import_export_role)}`
    : "";
  let draft = "Draft not published";
  if (item.draft_m != null) {
    if (item.facility_type === "anchorage") {
      draft = `${formatNumber(item.draft_m, 1)} m anchorage figure`;
    } else if (item.draft_type && item.draft_type !== "unknown") {
      draft = `${formatNumber(item.draft_m, 1)} m ${labelize(item.draft_type)} draft`;
    } else {
      draft = `${formatNumber(item.draft_m, 1)} m documented figure`;
    }
  }
  return `${type}${role} · ${draft} · as of ${item.as_of || "source date unavailable"}`;
}

function formatFacilitySecondaryLine(item) {
  const facts = [];
  if (item.quay_length_m != null) facts.push(`${formatNumber(item.quay_length_m, 0)} m quay`);
  if (item.max_dwt != null) facts.push(`${formatNumber(item.max_dwt, 0)} DWT`);
  if (item.annual_capacity_mtpa != null) facts.push(`${formatNumber(item.annual_capacity_mtpa, 1)} MTPA`);
  if (item.loading_rate_tph != null) facts.push(`${formatNumber(item.loading_rate_tph, 0)} TPH loading`);
  if (item.unloading_rate_tph != null) facts.push(`${formatNumber(item.unloading_rate_tph, 0)} TPH unloading`);
  if (item.handling_system) facts.push(item.handling_system);
  return facts.join(" · ");
}

function satelliteImageUrl(lat, lon, span) {
  const latitudeSpan = span * 0.7;
  const params = new URLSearchParams({
    bbox: `${lon - span},${lat - latitudeSpan},${lon + span},${lat + latitudeSpan}`,
    bboxSR: "4326",
    imageSR: "4326",
    size: "520,260",
    format: "jpg",
    f: "image"
  });
  return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?${params}`;
}

function closePortCard() {
  const card = document.getElementById("port-card");
  card.classList.remove("open");
  card.classList.remove("port-spec-card");
  card.classList.remove("weather-detail-card");
  card.classList.remove("river-detail-card");
  card.setAttribute("aria-hidden", "true");
}

function detailCell(label, value) {
  return `<div><span>${escapeHtml(label)}</span><strong>${escapeHtml(value || "Unknown")}</strong></div>`;
}

function updateActiveCounts() {
  const energy = WORKSPACE_LAYERS.energy.filter(
    id => workspaceInput("energy", id)?.checked
  ).length;
  const commodities = WORKSPACE_LAYERS.commodities.filter(
    id => workspaceInput("commodities", id)?.checked
  ).length;
  document.getElementById("energy-active-count").textContent = `${energy} active`;
  document.getElementById("commodity-active-count").textContent = `${commodities} active`;
}

function updateMapStatus() {
  const ports = portsAllowedForMode() ? state.renderedPortCount : 0;
  let assets = 0;
  state.assetLayers.forEach(layer => {
    if (state.map.hasLayer(layer)) assets += Number(layer._pointCount || 0);
  });
  if (state.mode === "coal" && state.map.hasLayer(state.coalLayer)) {
    assets += Number(state.coalLayer._pointCount || 0);
  }
  const parts = [];
  if (ports) parts.push(`${ports.toLocaleString()} ports`);
  if (assets) parts.push(`${assets.toLocaleString()} assets`);
  if (state.aisEnabled && state.aisVessels.length) {
    parts.push(`${displayedAisVessels().length.toLocaleString()} AIS vessels`);
  }
  setStatus(parts.length ? parts.join(" · ") : "No layers selected");
}

function setStatus(text) {
  document.getElementById("map-status").textContent = text;
}

function setLoading(active, text = "Loading layer…") {
  const indicator = document.getElementById("loading-indicator");
  indicator.hidden = !active;
  indicator.textContent = text;
}

function labelize(value) {
  return String(value || "").replaceAll("_", " ").replace(/\b\w/g, char => char.toUpperCase());
}

function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}
