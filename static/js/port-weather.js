/* Global Maritime Port Weather & Delay Intelligence (Open-Meteo + NOAA NHC / JTWC / GDACS).
 * Integrated into Coastal weather -> Port weather using the Howe Robinson Partners theme.
 */
const PW_ARCGIS_CYCLONE_BASE =
  "https://services9.arcgis.com/RHVPKKiFTONKtxq3/arcgis/rest/services/Active_Hurricanes_v1/FeatureServer";
const PW_CACHE_KEY = "hrp_port_weather_cache_v1";
const PW_COOLDOWN_KEY = "hrp_port_weather_cooldown_v1";
const PW_CACHE_TTL_MS = 90 * 60 * 1000;
const PW_AUTO_POLL_MS = 60 * 60 * 1000;
const PW_COOLDOWN_MS = 10 * 60 * 1000;
const PW_RISK_PRIORITY = { clear: 1, caution: 2, delay: 3 };
const PW_STATUS_LABEL = {
  clear: "Clear",
  caution: "Caution",
  delay: "Delay Likely",
  loading: "Loading…"
};
const PW_BADGE_CLASS = {
  clear: "pw-badge-clear",
  caution: "pw-badge-caution",
  delay: "pw-badge-delay",
  loading: "pw-badge-loading"
};

const portWeatherState = {
  initialized: false,
  loading: false,
  ports: (typeof PW_PORTS !== "undefined" ? PW_PORTS : []).map(port => ({
    ...port,
    weather: null,
    marine: null,
    risk: null
  })),
  map: null,
  baseLayer: null,
  markers: {},
  cycloneLayerGroup: null,
  windRadiiLayerGroup: null,
  showCyclones: true,
  showWindRadii: true,
  activeCyclones: [],
  threatenedPortMap: {},
  activeFilter: "all",
  riskFilter: "all",
  searchQuery: "",
  visibleCardLimit: 48,
  lastUpdatedText: "",
  refreshTimer: null,
  selectedPortId: null
};

function pwEscape(value) {
  if (typeof escapeHtml === "function") return escapeHtml(value);
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function pwEscapeAttr(value) {
  if (typeof escapeAttr === "function") return escapeAttr(value);
  return pwEscape(value);
}

function pwRiskLevel(value, cautionThresh, delayThresh) {
  if (value == null || !Number.isFinite(Number(value))) return "clear";
  const num = Number(value);
  if (num > delayThresh) return "delay";
  if (num > cautionThresh) return "caution";
  return "clear";
}

function pwGetCurrentHourIndex(port) {
  const times = port.weather?.hourly?.time;
  if (!times || !times.length) return 0;
  const now = Date.now();
  let idx = 0;
  for (let i = 0; i < times.length; i++) {
    const t = Date.parse(times[i]);
    if (Number.isFinite(t) && t <= now) idx = i;
    else if (Number.isFinite(t)) break;
  }
  return idx;
}

function pwCalculateRisk(port) {
  const c = port.weather?.current;
  const m = port.marine?.current;
  let visibility = null;
  if (port.weather?.hourly?.visibility) {
    const hIdx = pwGetCurrentHourIndex(port);
    visibility = port.weather.hourly.visibility[hIdx];
  }
  const visKm = visibility != null ? visibility / 1000 : null;
  const factors = {
    wind: pwRiskLevel(c?.wind_speed_10m, 20, 30),
    gusts: pwRiskLevel(c?.wind_gusts_10m, 30, 40),
    waves: pwRiskLevel(m?.wave_height, 1.5, 2.5),
    swell: pwRiskLevel(m?.swell_wave_height, 2.0, 3.0),
    precip: pwRiskLevel(c?.precipitation, 0, 5),
    visibility: visKm != null ? (visKm < 1 ? "delay" : visKm < 5 ? "caution" : "clear") : "clear"
  };
  const code = c?.weather_code ?? 0;
  if (code >= 95) factors.thunderstorm = "delay";
  let overall = "clear";
  for (const status of Object.values(factors)) {
    if (PW_RISK_PRIORITY[status] > PW_RISK_PRIORITY[overall]) overall = status;
  }
  return { factors, overall };
}

function pwCalculateHourlyRisk(port, hourIdx) {
  const h = port.weather?.hourly;
  const mh = port.marine?.hourly;
  if (!h) return "clear";
  const wind = h.wind_speed_10m?.[hourIdx] ?? 0;
  const gusts = h.wind_gusts_10m?.[hourIdx] ?? 0;
  const precip = h.precipitation?.[hourIdx] ?? 0;
  const vis = (h.visibility?.[hourIdx] ?? 50000) / 1000;
  const wave = mh?.wave_height?.[hourIdx] ?? 0;
  const swell = mh?.swell_wave_height?.[hourIdx] ?? 0;
  const code = h.weather_code?.[hourIdx] ?? 0;
  if (wind > 30 || gusts > 40 || wave > 2.5 || swell > 3.0 || precip > 5 || vis < 1 || code >= 95) {
    return "delay";
  }
  if (wind > 20 || gusts > 30 || wave > 1.5 || swell > 2.0 || precip > 0 || vis < 5) {
    return "caution";
  }
  return "clear";
}

function pwGetWindDir(deg) {
  if (deg == null || !Number.isFinite(Number(deg))) return "";
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round(Number(deg) / 45) % 8];
}

function pwWmoInfo(code, isDay) {
  const dict = typeof PW_WMO !== "undefined" ? PW_WMO : {};
  const w = dict[code] || { d: "Unknown", i: "❓", n: "❓" };
  return { desc: w.d, icon: isDay !== 0 ? w.i : w.n };
}

function pwMatchesAllFilters(port) {
  if (typeof pwMatchesPortFilter === "function") {
    if (!pwMatchesPortFilter(port, portWeatherState.activeFilter, portWeatherState.searchQuery)) {
      return false;
    }
  }
  if (portWeatherState.riskFilter !== "all") {
    const overall = port.risk?.overall || "loading";
    if (overall !== portWeatherState.riskFilter) return false;
  }
  return true;
}

function pwWeatherUrl(ports, days = 7) {
  const lats = ports.map(p => p.lat).join(",");
  const lons = ports.map(p => p.lon).join(",");
  return (
    `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m` +
    `&hourly=temperature_2m,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,visibility` +
    `&wind_speed_unit=kn&forecast_days=${days}&timezone=auto`
  );
}

function pwMarineUrl(ports, days = 7) {
  const lats = ports.map(p => p.lat).join(",");
  const lons = ports.map(p => p.lon).join(",");
  return (
    `https://marine-api.open-meteo.com/v1/marine?latitude=${lats}&longitude=${lons}` +
    `&current=wave_height,swell_wave_height` +
    `&hourly=wave_height,swell_wave_height` +
    `&forecast_days=${days}&timezone=auto`
  );
}

function pwGetCooldownUntil() {
  try {
    const raw = window.localStorage.getItem(PW_COOLDOWN_KEY);
    const ts = raw ? Number(raw) : 0;
    return Number.isFinite(ts) && ts > Date.now() ? ts : 0;
  } catch {
    return 0;
  }
}

function pwSetCooldown(ms = PW_COOLDOWN_MS) {
  const until = Date.now() + Math.max(60 * 1000, Math.min(ms, 60 * 60 * 1000));
  try {
    window.localStorage.setItem(PW_COOLDOWN_KEY, String(until));
  } catch {
    // Ignore storage quota issues
  }
  return until;
}

function pwClearCooldown() {
  try {
    window.localStorage.removeItem(PW_COOLDOWN_KEY);
  } catch {
    // Ignore storage issues
  }
}

async function pwFetchJsonWithRetry(url, timeoutMs = 10000) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (res.ok) return await res.json();
      if (res.status === 429) {
        const retryHeader = res.headers?.get?.("Retry-After");
        const retryAfterSec = retryHeader && /^\d+$/.test(retryHeader.trim()) ? Number(retryHeader.trim()) : 0;
        const retryAfterMs = retryAfterSec > 0 ? retryAfterSec * 1000 : PW_COOLDOWN_MS;
        if (attempt === 0 && retryAfterSec > 0 && retryAfterSec <= 3) {
          await new Promise(r => setTimeout(r, retryAfterSec * 1000));
          continue;
        }
        const err = new Error("HTTP 429");
        err.status = 429;
        err.retryAfterMs = retryAfterMs;
        throw err;
      }
      if (res.status >= 500 && attempt === 0) {
        await new Promise(r => setTimeout(r, 1200));
        continue;
      }
      const err = new Error(`HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

async function pwFetchBatchWithFallback(batch, buildUrl, days = 3) {
  try {
    const json = await pwFetchJsonWithRetry(buildUrl(batch, days));
    const arr = Array.isArray(json) ? json : [json];
    if (arr.length === batch.length) return { data: arr, rateLimited: false, retryAfterMs: 0 };
  } catch (err) {
    if (err?.status === 429) {
      return { data: batch.map(() => null), rateLimited: true, retryAfterMs: err.retryAfterMs || PW_COOLDOWN_MS };
    }
    if (err?.name === "AbortError") {
      return { data: batch.map(() => null), rateLimited: false, retryAfterMs: 0 };
    }
  }
  const results = [];
  const subSize = 10;
  for (let j = 0; j < batch.length; j += subSize) {
    const sub = batch.slice(j, j + subSize);
    try {
      const json = await pwFetchJsonWithRetry(buildUrl(sub, days));
      const arr = Array.isArray(json) ? json : [json];
      if (arr.length === sub.length) {
        results.push(...arr);
        await new Promise(r => setTimeout(r, 350));
        continue;
      }
    } catch (err) {
      if (err?.status === 429) {
        while (results.length < batch.length) results.push(null);
        return { data: results.slice(0, batch.length), rateLimited: true, retryAfterMs: err.retryAfterMs || PW_COOLDOWN_MS };
      }
    }
    results.push(...sub.map(() => null));
  }
  return { data: results, rateLimited: false, retryAfterMs: 0 };
}

function pwLoadCache() {
  try {
    const raw = window.localStorage.getItem(PW_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function pwSaveCache(cacheObj) {
  try {
    window.localStorage.setItem(PW_CACHE_KEY, JSON.stringify(cacheObj));
  } catch {
    // Ignore storage quota issues
  }
}

function pwProp(obj, ...keys) {
  if (!obj) return undefined;
  for (const key of keys) {
    if (obj[key] !== undefined && obj[key] !== null && obj[key] !== "") return obj[key];
    const lower = key.toLowerCase();
    for (const ok of Object.keys(obj)) {
      if (ok.toLowerCase() === lower && obj[ok] !== undefined && obj[ok] !== null && obj[ok] !== "") {
        return obj[ok];
      }
    }
  }
  return undefined;
}

function pwCycloneColor(windKt) {
  if (windKt >= 113) return "#c93036";
  if (windKt >= 64) return "#d95f18";
  if (windKt >= 34) return "#d68a1d";
  return "#2c91b4";
}

function pwFormatStormType(windKt, rawType) {
  if (windKt >= 130) return "Super Typhoon / Cat 4–5";
  if (windKt >= 96) return "Major Cyclone / Cat 3+";
  if (windKt >= 64) return "Typhoon / Hurricane";
  if (windKt >= 34) return "Tropical Storm";
  if (rawType) return String(rawType);
  return "Tropical Depression";
}

function pwGeoCoordsToLatLngs(coords) {
  return coords.map(c => [c[1], c[0]]);
}

function pwExtractLineLatLngs(geom) {
  if (!geom) return [];
  if (geom.type === "LineString") return [pwGeoCoordsToLatLngs(geom.coordinates)];
  if (geom.type === "MultiLineString") return geom.coordinates.map(pwGeoCoordsToLatLngs);
  return [];
}

function pwExtractPolyLatLngs(geom) {
  if (!geom) return [];
  if (geom.type === "Polygon") return [pwGeoCoordsToLatLngs(geom.coordinates[0])];
  if (geom.type === "MultiPolygon") return geom.coordinates.map(poly => pwGeoCoordsToLatLngs(poly[0]));
  return [];
}

async function pwFetchArcgisLayer(layerId) {
  const url = `${PW_ARCGIS_CYCLONE_BASE}/${layerId}/query?where=1%3D1&outFields=*&outSR=4326&f=geojson`;
  const data = await pwFetchJsonWithRetry(url, 7000);
  return data?.features || [];
}

async function pwFetchCyclones() {
  const layerIds = [0, 1, 2, 3, 4, 7, 8, 9];
  const [arcgisSettled, gdacsSettled] = await Promise.all([
    Promise.allSettled(layerIds.map(id => pwFetchArcgisLayer(id))),
    fetch("/api/weather/cyclones")
      .then(res => (res.ok ? res.json() : null))
      .then(data => ({ ok: Boolean(data), data }))
      .catch(() => ({ ok: false }))
  ]);

  const layers = {};
  layerIds.forEach((id, idx) => {
    layers[id] = arcgisSettled[idx].status === "fulfilled" ? arcgisSettled[idx].value : [];
  });

  const stormsByName = {};
  function getOrCreateStorm(rawName, props, source) {
    const clean = String(rawName || "UNNAMED").trim().toUpperCase();
    if (!stormsByName[clean]) {
      stormsByName[clean] = {
        id: `tc-${clean.replace(/[^a-z0-9]/gi, "-").toLowerCase()}`,
        name: clean,
        type: pwProp(props, "STORMTYPE", "INTENSITY", "TYPE") || "",
        basin: pwProp(props, "BASIN", "SUBBASIN") || "Global Tropics",
        maxWindKt: Number(pwProp(props, "MAXWIND", "INTENSITY", "WIND") || 0),
        pressureHpa: Number(pwProp(props, "MSLP", "PRESSURE", "MIN_PRES") || 0),
        advDate: pwProp(props, "DATELBL", "ADVDATE", "DTG") || "",
        source,
        obsPos: null,
        fcstPoints: [],
        obsTracks: [],
        fcstTracks: [],
        cones: [],
        swaths34: [],
        swaths50: [],
        swaths64: []
      };
    }
    return stormsByName[clean];
  }

  layers[1].forEach(f => {
    const p = f.properties || {};
    const st = getOrCreateStorm(pwProp(p, "STORMNAME", "NAME", "STORMID"), p, "NOAA NHC / JTWC");
    if (f.geometry?.type === "Point") {
      st.obsPos = { lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0] };
    }
    const w = Number(pwProp(p, "MAXWIND", "INTENSITY") || 0);
    if (w > st.maxWindKt) st.maxWindKt = w;
    const pres = Number(pwProp(p, "MSLP", "PRESSURE") || 0);
    if (pres > 0) st.pressureHpa = pres;
    st.advDate = pwProp(p, "DATELBL", "ADVDATE", "DTG") || st.advDate;
    st.type = pwProp(p, "STORMTYPE", "TYPE") || st.type;
  });

  layers[0].forEach(f => {
    const p = f.properties || {};
    const st = getOrCreateStorm(pwProp(p, "STORMNAME", "NAME", "STORMID"), p, "NOAA NHC / JTWC");
    if (f.geometry?.type === "Point") {
      st.fcstPoints.push({
        lat: f.geometry.coordinates[1],
        lon: f.geometry.coordinates[0],
        tau: Number(pwProp(p, "TAU", "FCSTPRD") || 0),
        windKt: Number(pwProp(p, "MAXWIND", "INTENSITY") || st.maxWindKt || 0),
        label: pwProp(p, "DATELBL", "DTG") || `+${pwProp(p, "TAU", "FCSTPRD") || "?"}h`
      });
    }
  });

  layers[2].forEach(f => {
    const p = f.properties || {};
    const st = getOrCreateStorm(pwProp(p, "STORMNAME", "NAME", "STORMID"), p, "NOAA NHC / JTWC");
    st.fcstTracks.push(...pwExtractLineLatLngs(f.geometry));
  });
  layers[3].forEach(f => {
    const p = f.properties || {};
    const st = getOrCreateStorm(pwProp(p, "STORMNAME", "NAME", "STORMID"), p, "NOAA NHC / JTWC");
    st.obsTracks.push(...pwExtractLineLatLngs(f.geometry));
  });
  layers[4].forEach(f => {
    const p = f.properties || {};
    const st = getOrCreateStorm(pwProp(p, "STORMNAME", "NAME", "STORMID"), p, "NOAA NHC / JTWC");
    st.cones.push(...pwExtractPolyLatLngs(f.geometry));
  });
  layers[7].forEach(f => {
    const p = f.properties || {};
    const st = getOrCreateStorm(pwProp(p, "STORMNAME", "NAME", "STORMID"), p, "NOAA NHC / JTWC");
    st.swaths34.push(...pwExtractPolyLatLngs(f.geometry));
  });
  layers[8].forEach(f => {
    const p = f.properties || {};
    const st = getOrCreateStorm(pwProp(p, "STORMNAME", "NAME", "STORMID"), p, "NOAA NHC / JTWC");
    st.swaths50.push(...pwExtractPolyLatLngs(f.geometry));
  });
  layers[9].forEach(f => {
    const p = f.properties || {};
    const st = getOrCreateStorm(pwProp(p, "STORMNAME", "NAME", "STORMID"), p, "NOAA NHC / JTWC");
    st.swaths64.push(...pwExtractPolyLatLngs(f.geometry));
  });

  if (gdacsSettled.ok && Array.isArray(gdacsSettled.data?.rows)) {
    gdacsSettled.data.rows
      .filter(r => r.location_type === "storm" && r.freshness_status !== "stale")
      .forEach(row => {
        const rawName = String(row.storm_name || row.location_name || "")
          .replace(/^(?:Tropical\s+)?Cyclone\s+/i, "")
          .trim();
        if (!rawName) return;
        const key = rawName.toUpperCase();
        if (stormsByName[key]) return;
        const st = getOrCreateStorm(key, {}, "GDACS");
        st.basin = [row.basin, row.ocean_or_sea].filter(Boolean).join(" · ") || "GDACS Global";
        st.maxWindKt = Number(row.max_wind_kn || 0);
        st.type = row.weather_condition || "Tropical Cyclone";
        st.advDate = row.source_last_observed_at || row.issued_at || "Active";
        if (row.latitude != null && row.longitude != null) {
          st.obsPos = { lat: Number(row.latitude), lon: Number(row.longitude) };
        }
        if (Array.isArray(row.observed_track) && row.observed_track.length > 1) {
          st.obsTracks.push(row.observed_track);
        }
        if (Array.isArray(row.forecast_track) && row.forecast_track.length > 1) {
          st.fcstTracks.push(row.forecast_track);
        }
        if (row.forecast_cone) {
          st.cones.push(...pwExtractPolyLatLngs(row.forecast_cone));
        }
      });
  }

  portWeatherState.activeCyclones = Object.values(stormsByName).map(st => {
    st.fcstPoints.sort((a, b) => a.tau - b.tau);
    if (!st.obsPos && st.fcstPoints.length) {
      st.obsPos = { lat: st.fcstPoints[0].lat, lon: st.fcstPoints[0].lon };
    }
    return st;
  });
}

function pwHaversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function pwDistToSegmentKm(pLat, pLon, aLat, aLon, bLat, bLon) {
  const cosLat = Math.cos((((aLat + bLat) / 2) * Math.PI) / 180);
  const px = pLon * cosLat;
  const py = pLat;
  const ax = aLon * cosLat;
  const ay = aLat;
  const bx = bLon * cosLat;
  const by = bLat;
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  const t = lenSq === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const cLat = aLat + t * (bLat - aLat);
  const cLon = aLon + t * (bLon - aLon);
  return pwHaversineKm(pLat, pLon, cLat, cLon);
}

function pwPointInRing(lat, lon, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const yi = ring[i][0];
    const xi = ring[i][1];
    const yj = ring[j][0];
    const xj = ring[j][1];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi || 1e-9) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function pwAnalyzeStormImpacts(storm, ports = portWeatherState.ports) {
  const threatened = [];
  const fcstSegs = [];
  (storm.fcstTracks || []).forEach(line => {
    for (let i = 0; i < line.length - 1; i++) fcstSegs.push([line[i], line[i + 1]]);
  });

  ports.forEach(port => {
    let minKm = Infinity;
    if (storm.obsPos) {
      minKm = Math.min(minKm, pwHaversineKm(port.lat, port.lon, storm.obsPos.lat, storm.obsPos.lon));
    }
    (storm.fcstPoints || []).forEach(pt => {
      minKm = Math.min(minKm, pwHaversineKm(port.lat, port.lon, pt.lat, pt.lon));
    });
    fcstSegs.forEach(([a, b]) => {
      minKm = Math.min(minKm, pwDistToSegmentKm(port.lat, port.lon, a[0], a[1], b[0], b[1]));
    });
    const inCone = (storm.cones || []).some(ring => pwPointInRing(port.lat, port.lon, ring));
    if (inCone || minKm <= 280) {
      threatened.push({
        port,
        distKm: Math.round(minKm),
        distNm: Math.round(minKm / 1.852),
        inCone
      });
    }
  });

  threatened.sort((a, b) => (a.inCone === b.inCone ? a.distKm - b.distKm : a.inCone ? -1 : 1));

  let landfall = null;
  if ((storm.fcstPoints || []).length > 0 && threatened.length > 0) {
    const primaryPort = threatened[0].port;
    let bestPt = storm.fcstPoints[0];
    let bestD = Infinity;
    storm.fcstPoints.forEach(pt => {
      const d = pwHaversineKm(pt.lat, pt.lon, primaryPort.lat, primaryPort.lon);
      if (d < bestD) {
        bestD = d;
        bestPt = pt;
      }
    });
    landfall = {
      lat: bestPt.lat,
      lon: bestPt.lon,
      label: bestPt.label,
      windKt: bestPt.windKt || storm.maxWindKt,
      nearPort: primaryPort.name,
      distNm: Math.round(bestD / 1.852)
    };
  } else if ((storm.fcstPoints || []).length > 0) {
    const lastPt = storm.fcstPoints[storm.fcstPoints.length - 1];
    landfall = {
      lat: lastPt.lat,
      lon: lastPt.lon,
      label: lastPt.label,
      windKt: lastPt.windKt || storm.maxWindKt,
      nearPort: null,
      distNm: null
    };
  }
  return { threatened, landfall };
}

function pwCreateSparkline(data, width = 140, height = 28, color = "#003671", uid = "") {
  if (!data || data.length < 2) return `<div style="height:${height}px"></div>`;
  const vals = data.filter(v => v != null && Number.isFinite(Number(v)));
  if (vals.length < 2) return `<div style="height:${height}px"></div>`;
  const max = Math.max(...vals);
  const min = Math.min(...vals);
  const range = max - min || 1;
  const step = width / (vals.length - 1);
  let d = "";
  vals.forEach((v, i) => {
    const x = i * step;
    const y = height - 2 - ((v - min) / range) * (height - 4);
    d += `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)} `;
  });
  const area = d + `L${width},${height} L0,${height} Z`;
  const gid = `pw-sg-${uid}`;
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="display:block;width:100%;height:${height}px" aria-hidden="true">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${color}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="${color}" stop-opacity="0.02"/>
    </linearGradient></defs>
    <path d="${area}" fill="url(#${gid})"/>
    <path d="${d}" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

function pwMostFrequent(arr) {
  if (!arr.length) return 0;
  const freq = {};
  arr.forEach(v => {
    freq[v] = (freq[v] || 0) + 1;
  });
  return +Object.keys(freq).reduce((a, b) => (freq[a] >= freq[b] ? a : b));
}

function pwGetDailyForecast(port) {
  const h = port.weather?.hourly;
  const mh = port.marine?.hourly;
  if (!h?.time) return [];
  const dayMap = {};
  const days = [];
  h.time.forEach((time, idx) => {
    const dateStr = String(time).split("T")[0];
    if (!dayMap[dateStr]) {
      dayMap[dateStr] = { date: dateStr, temps: [], winds: [], precips: [], codes: [], waves: [] };
      days.push(dayMap[dateStr]);
    }
    if (h.temperature_2m?.[idx] != null) dayMap[dateStr].temps.push(h.temperature_2m[idx]);
    if (h.wind_speed_10m?.[idx] != null) dayMap[dateStr].winds.push(h.wind_speed_10m[idx]);
    dayMap[dateStr].precips.push(h.precipitation?.[idx] || 0);
    if (h.weather_code?.[idx] != null) dayMap[dateStr].codes.push(h.weather_code[idx]);
    dayMap[dateStr].waves.push(mh?.wave_height?.[idx] || 0);
  });
  return days.map(day => ({
    date: day.date,
    tempMax: day.temps.length ? Math.round(Math.max(...day.temps)) : "--",
    tempMin: day.temps.length ? Math.round(Math.min(...day.temps)) : "--",
    maxWind: day.winds.length ? Math.round(Math.max(...day.winds)) : "--",
    totalPrecip: day.precips.reduce((a, b) => a + b, 0).toFixed(1),
    maxWave: Math.max(...day.waves).toFixed(1),
    code: pwMostFrequent(day.codes)
  }));
}

function pwBuildWorkspaceMarkup() {
  const regions = [
    { key: "se_asia", label: "Southeast Asia" },
    { key: "east_asia", label: "East Asia" },
    { key: "africa", label: "All Africa" },
    { key: "mediterranean", label: "Mediterranean" },
    { key: "black_sea", label: "Black Sea" },
    { key: "gulf", label: "Gulf Countries" },
    { key: "north_america", label: "North & Central America" },
    { key: "south_america", label: "South America" },
    { key: "north_europe", label: "N. Europe & Baltic" },
    { key: "oceania", label: "Oceania" },
    { key: "north_africa", label: "North Africa" },
    { key: "west_africa", label: "West & Central Africa" },
    { key: "east_africa", label: "East Africa & Islands" }
  ];
  const flagFor = c => portWeatherState.ports.find(p => p.country === c)?.flag || "";
  const countFor = c => portWeatherState.ports.filter(p => pwMatchesPortFilter(p, c)).length;
  const groups = [
    ["East Asia", ["china", "japan", "south_korea", "taiwan"]],
    ["South & SE Asia", ["india", "indonesia", "vietnam", "malaysia", "philippines", "thailand", "myanmar", "cambodia", "singapore", "brunei"]],
    ["North & Central America", ["usa", "canada", "mexico", "panama", "jamaica", "dominican_rep", "trinidad"]],
    ["South America", ["brazil", "chile", "argentina", "peru", "colombia", "venezuela", "uruguay", "ecuador", "guyana", "suriname"]],
    ["Northern & Western Europe", ["netherlands", "belgium", "germany", "uk", "poland", "portugal", "sweden", "norway", "finland", "denmark", "latvia", "lithuania", "estonia"]],
    ["Med & Black Sea", ["turkey", "italy", "spain", "greece", "ukraine", "russia", "romania", "bulgaria", "georgia", "france", "israel", "slovenia", "croatia", "malta", "cyprus", "lebanon"]],
    ["Gulf Countries", ["uae", "saudi_arabia", "oman", "qatar", "bahrain", "kuwait", "iraq", "iran"]],
    ["Africa", Array.from(PW_REGION_SETS.africa).sort((a, b) => PW_COUNTRY_NAMES[a].localeCompare(PW_COUNTRY_NAMES[b]))],
    ["Oceania", ["australia", "new_zealand", "papua_new_guinea", "new_caledonia", "fiji", "nauru"]]
  ];
  const totalCountries = new Set(portWeatherState.ports.map(p => p.country)).size;
  let countryOptions = `<option value="">All Countries (${totalCountries})…</option>`;
  countryOptions +=
    `<optgroup label="Regions">` +
    regions.map(r => `<option value="${r.key}">${pwEscape(r.label)} (${countFor(r.key)})</option>`).join("") +
    `</optgroup>`;
  groups.forEach(([label, codes]) => {
    countryOptions +=
      `<optgroup label="${pwEscapeAttr(label)} (${codes.length})">` +
      codes
        .map(c => `<option value="${c}">${flagFor(c)} ${pwEscape(PW_COUNTRY_NAMES[c] || c)} (${countFor(c)})</option>`)
        .join("") +
      `</optgroup>`;
  });

  const quickButtons = [
    ["all", "All Ports"],
    ["se_asia", "SE Asia"],
    ["east_asia", "East Asia"],
    ["africa", "Africa"],
    ["mediterranean", "Mediterranean"],
    ["black_sea", "Black Sea"],
    ["gulf", "Gulf"],
    ["north_america", "N. America"],
    ["south_america", "S. America"],
    ["north_europe", "N. Europe"],
    ["oceania", "Oceania"],
    ["china", "China"],
    ["india", "India"],
    ["usa", "USA"],
    ["japan", "Japan"],
    ["australia", "Australia"]
  ];

  return `
    <div class="pw-toolbar">
      <div class="pw-toolbar-top">
        <div class="pw-filter-bar" id="pw-filter-bar">
          ${quickButtons
            .map(([key, label]) => {
              const cnt = countFor(key);
              return `<button type="button" class="pw-filter-btn${key === portWeatherState.activeFilter ? " active" : ""}" data-pw-filter="${key}">${pwEscape(label)} (${cnt})</button>`;
            })
            .join("")}
        </div>
      </div>
      <div class="pw-controls-row">
        <div class="pw-control-inputs">
          <label class="pw-field">Country or region
            <select id="pw-country-select" aria-label="Filter by country or region">${countryOptions}</select>
          </label>
          <label class="pw-field">Delay risk filter
            <select id="pw-risk-filter" aria-label="Filter by weather delay risk">
              <option value="all">All statuses</option>
              <option value="delay">Delay Likely only</option>
              <option value="caution">Caution only</option>
              <option value="clear">Clear only</option>
            </select>
          </label>
          <label class="pw-field">Search port or cargo
            <input id="pw-search-input" type="search" placeholder="Port, cargo or country…" />
          </label>
        </div>
        <div class="pw-actions">
          <span id="pw-status-line" class="pw-status-line">Ready to load Open-Meteo port forecasts</span>
          <button type="button" id="pw-export-csv" class="pw-btn">Export CSV</button>
          <button type="button" id="pw-refresh-btn" class="pw-btn pw-btn-primary"><span class="pw-spin-icon">↻</span> Refresh</button>
        </div>
      </div>
    </div>

    <div class="pw-stats-bar">
      <div class="pw-stat-card">
        <span class="pw-stat-label">Ports</span>
        <strong id="pw-stat-total" class="pw-stat-count">${portWeatherState.ports.length}</strong>
      </div>
      <div class="pw-stat-card stat-clear">
        <span class="pw-stat-label"><i class="pw-stat-dot pw-dot-clear"></i>Clear</span>
        <strong id="pw-stat-clear" class="pw-stat-count">—</strong>
      </div>
      <div class="pw-stat-card stat-caution">
        <span class="pw-stat-label"><i class="pw-stat-dot pw-dot-caution"></i>Caution</span>
        <strong id="pw-stat-caution" class="pw-stat-count">—</strong>
      </div>
      <div class="pw-stat-card stat-delay">
        <span class="pw-stat-label"><i class="pw-stat-dot pw-dot-delay"></i>Delay Risk</span>
        <strong id="pw-stat-delay" class="pw-stat-count">—</strong>
      </div>
      <div class="pw-stat-card stat-cyclone" id="pw-stat-cyclone-card" title="Scroll to active tropical cyclones">
        <span class="pw-stat-label"><i class="pw-stat-dot pw-dot-cyclone"></i>Cyclones</span>
        <strong id="pw-stat-cyclones" class="pw-stat-count">0</strong>
      </div>
    </div>

    <div class="pw-map-panel">
      <div class="pw-map-controls">
        <div class="pw-layer-toggles">
          <button type="button" id="pw-toggle-cyclones" class="pw-layer-toggle active">Cyclone Tracks &amp; Cones</button>
          <button type="button" id="pw-toggle-wind" class="pw-layer-toggle active-wind">Wind Swaths (34/50/64 kt)</button>
          <button type="button" id="pw-world-view" class="pw-layer-toggle">World view</button>
        </div>
        <span id="pw-cyclone-status-note" class="pw-source-note">Sources: Open-Meteo Weather &amp; Marine · NOAA NHC · JTWC · GDACS</span>
      </div>
      <div id="pw-map" class="pw-map" aria-label="Global dry bulk port weather and cyclone map"></div>
    </div>

    <div id="pw-cyclone-panel" class="pw-cyclone-panel"></div>

    <div class="pw-cards-header">
      <div>
        <h2 id="pw-section-title">Port Conditions</h2>
        <span id="pw-cards-subtitle" class="pw-cards-subtitle">439 global dry-bulk ports · Open-Meteo Weather &amp; Marine APIs</span>
      </div>
    </div>
    <div id="pw-cards-container" class="pw-cards-grid"></div>

    <div id="pw-modal-overlay" class="pw-modal-overlay" hidden>
      <div class="pw-modal-content" role="dialog" aria-modal="true" aria-labelledby="pw-modal-title">
        <button type="button" id="pw-modal-close" class="pw-modal-close" aria-label="Close forecast details">×</button>
        <div id="pw-modal-body"></div>
      </div>
    </div>
  `;
}

function pwInitMap() {
  const mapEl = document.getElementById("pw-map");
  if (!mapEl || typeof L === "undefined") return;
  if (portWeatherState.map) {
    setTimeout(() => portWeatherState.map.invalidateSize(), 50);
    return;
  }
  const map = L.map(mapEl, {
    center: [12, 55],
    zoom: 2,
    minZoom: 2,
    maxZoom: 11,
    zoomControl: true,
    preferCanvas: true
  });
  const skinKey = typeof state !== "undefined" && state?.mapSkin ? state.mapSkin : "light";
  const tileFactory = typeof MAP_SKINS !== "undefined" && MAP_SKINS[skinKey] ? MAP_SKINS[skinKey] : null;
  const baseLayer = tileFactory
    ? tileFactory()
    : L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", {
        maxZoom: 16,
        attribution: "Tiles &copy; Esri"
      });
  baseLayer.addTo(map);
  portWeatherState.baseLayer = baseLayer;
  portWeatherState.windRadiiLayerGroup = L.layerGroup().addTo(map);
  portWeatherState.cycloneLayerGroup = L.layerGroup().addTo(map);

  portWeatherState.ports.forEach(port => {
    const marker = L.circleMarker([port.lat, port.lon], pwMarkerStyle("loading")).addTo(map);
    marker.bindTooltip(`${port.flag} ${port.name}`, { direction: "top" });
    marker.bindPopup(() => pwCreatePopup(port), { maxWidth: 230, closeButton: true });
    portWeatherState.markers[port.id] = marker;
  });
  map.on("popupopen", event => {
    const el = event.popup?.getElement?.();
    if (!el) return;
    el.querySelectorAll("[data-pw-open-port]").forEach(btn => {
      btn.addEventListener("click", () => openPortWeatherModal(btn.dataset.pwOpenPort));
    });
  });
  portWeatherState.map = map;
}

function pwMarkerStyle(status) {
  const fillColor =
    status === "delay" ? "#c93036" : status === "caution" ? "#d68a1d" : status === "clear" ? "#1b7a57" : "#8a95a0";
  return {
    radius: status === "delay" ? 6.5 : 5,
    color: "#ffffff",
    weight: 1.5,
    fillColor,
    fillOpacity: 0.92
  };
}

function pwCreatePopup(port) {
  const c = port.weather?.current;
  const m = port.marine?.current;
  const risk = port.risk?.overall || "loading";
  const wi = pwWmoInfo(c?.weather_code, c?.is_day);
  const badgeColor = risk === "delay" ? "#c93036" : risk === "caution" ? "#d68a1d" : "#1b7a57";
  return `<div class="pw-popup">
    <div class="pw-popup-title">${port.flag} ${pwEscape(port.name)}</div>
    <div class="pw-popup-status" style="color:${badgeColor}">${PW_STATUS_LABEL[risk]}</div>
    <div class="pw-popup-info">${wi.icon} ${c ? Math.round(c.temperature_2m) : "--"}°C · Wind ${c ? Math.round(c.wind_speed_10m) : "--"} kn · Waves ${m?.wave_height != null ? m.wave_height.toFixed(1) : "N/A"} m</div>
    <button type="button" class="pw-popup-btn" data-pw-open-port="${pwEscapeAttr(port.id)}">View 48h &amp; 7d Forecast →</button>
  </div>`;
}

function pwUpdateMarkers() {
  if (!portWeatherState.map) return;
  portWeatherState.ports.forEach(port => {
    const marker = portWeatherState.markers[port.id];
    if (!marker) return;
    const status = port.risk?.overall || "loading";
    marker.setStyle(pwMarkerStyle(status));
    const visible = pwMatchesAllFilters(port);
    if (visible && !portWeatherState.map.hasLayer(marker)) marker.addTo(portWeatherState.map);
    else if (!visible && portWeatherState.map.hasLayer(marker)) portWeatherState.map.removeLayer(marker);
  });
}

function pwUpdateStats() {
  const regionPorts = portWeatherState.ports.filter(p =>
    typeof pwMatchesPortFilter === "function"
      ? pwMatchesPortFilter(p, portWeatherState.activeFilter, portWeatherState.searchQuery)
      : true
  );
  const counts = { clear: 0, caution: 0, delay: 0 };
  regionPorts.forEach(p => {
    if (p.risk) counts[p.risk.overall]++;
  });
  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  setTxt("pw-stat-total", regionPorts.length);
  setTxt("pw-stat-clear", counts.clear);
  setTxt("pw-stat-caution", counts.caution);
  setTxt("pw-stat-delay", counts.delay);
}

function pwRenderSkeletons() {
  const container = document.getElementById("pw-cards-container");
  if (!container) return;
  let html = "";
  for (let i = 0; i < 8; i++) {
    html += `<div class="pw-skeleton-card">
      <div class="pw-skeleton-line w60"></div>
      <div class="pw-skeleton-line w40"></div>
      <div class="pw-skeleton-line h36 w80"></div>
      <div class="pw-skeleton-line w60"></div>
      <div class="pw-skeleton-line w80"></div>
    </div>`;
  }
  container.innerHTML = html;
}

function pwRenderCards() {
  const container = document.getElementById("pw-cards-container");
  if (!container) return;
  const filtered = portWeatherState.ports.filter(pwMatchesAllFilters);
  const subtitleEl = document.getElementById("pw-cards-subtitle");
  if (!filtered.length) {
    if (subtitleEl) subtitleEl.textContent = "0 matching ports";
    container.innerHTML = `<div class="weather-empty-state" style="grid-column:1/-1">No maritime ports match the selected region, risk status, or search query.</div>`;
    return;
  }
  const hasAnyLoaded = filtered.some(p => p.weather?.current);
  if (!hasAnyLoaded && portWeatherState.loading) {
    pwRenderSkeletons();
    return;
  }
  const visibleSlice = filtered.slice(0, portWeatherState.visibleCardLimit);
  if (subtitleEl) {
    subtitleEl.textContent =
      filtered.length > visibleSlice.length
        ? `Showing ${visibleSlice.length} of ${filtered.length} matching ports · Open-Meteo Weather & Marine APIs`
        : `${filtered.length} matching ports · Open-Meteo Weather & Marine APIs`;
  }
  let html = visibleSlice
    .map(port => {
      const c = port.weather?.current;
      const m = port.marine?.current;
      const risk = port.risk?.overall || "loading";
      const wi = pwWmoInfo(c?.weather_code, c?.is_day);
      const windData = port.weather?.hourly?.wind_speed_10m?.slice(0, 24) || [];
      const sparkColor = risk === "delay" ? "#c93036" : risk === "caution" ? "#d68a1d" : "#003671";
      const threat = portWeatherState.threatenedPortMap[port.id];
      const countryName = (typeof PW_COUNTRY_NAMES !== "undefined" && PW_COUNTRY_NAMES[port.country]) || port.country;
      return `
        <article class="pw-port-card risk-${risk}" data-pw-port-id="${pwEscapeAttr(port.id)}">
          <div class="pw-card-header">
            <div class="pw-card-title">
              <span class="pw-card-flag">${port.flag}</span>
              <div>
                <div class="pw-card-name">${pwEscape(port.name)}</div>
                <div class="pw-card-cargo">${pwEscape(port.cargo)}</div>
                ${threat ? `<div class="pw-cyclone-watch">🌀 ${pwEscape(threat.stormName)} · ${threat.distNm} nm</div>` : ""}
              </div>
            </div>
            <span class="pw-status-badge ${PW_BADGE_CLASS[risk]}">${PW_STATUS_LABEL[risk]}</span>
          </div>
          <div class="pw-card-weather">
            <span class="pw-weather-icon">${wi.icon}</span>
            <span class="pw-temp-value">${c ? Math.round(c.temperature_2m) : "--"}°C</span>
            <span class="pw-weather-desc">${pwEscape(wi.desc)}</span>
          </div>
          <div class="pw-card-metrics">
            <div class="pw-metric-cell">
              <span class="pw-metric-label">Wind</span>
              <span class="pw-metric-value">${c ? Math.round(c.wind_speed_10m) : "--"} kn ${pwGetWindDir(c?.wind_direction_10m)}</span>
            </div>
            <div class="pw-metric-cell">
              <span class="pw-metric-label">Gusts</span>
              <span class="pw-metric-value">${c ? Math.round(c.wind_gusts_10m) : "--"} kn</span>
            </div>
            <div class="pw-metric-cell">
              <span class="pw-metric-label">Waves</span>
              <span class="pw-metric-value">${m?.wave_height != null ? m.wave_height.toFixed(1) : "N/A"} m</span>
            </div>
            <div class="pw-metric-cell">
              <span class="pw-metric-label">Precip</span>
              <span class="pw-metric-value">${c ? c.precipitation.toFixed(1) : "--"} mm/h</span>
            </div>
          </div>
          <div class="pw-sparkline-wrap">
            <span class="pw-sparkline-label">24h Wind Forecast (kn)</span>
            ${pwCreateSparkline(windData, 140, 28, sparkColor, port.id)}
          </div>
          <div class="pw-card-footer">
            <span class="pw-card-country">${pwEscape(countryName)}</span>
            <span class="pw-card-link">Open 48h &amp; 7d Forecast →</span>
          </div>
        </article>`;
    })
    .join("");
  if (filtered.length > visibleSlice.length) {
    html += `<div class="pw-load-more-wrap"><button type="button" id="pw-show-more-btn" class="pw-btn">Show more ports (${filtered.length - visibleSlice.length} remaining)</button></div>`;
  }
  container.innerHTML = html;
}

function pwRenderCyclones() {
  const { map, cycloneLayerGroup, windRadiiLayerGroup } = portWeatherState;
  if (cycloneLayerGroup) cycloneLayerGroup.clearLayers();
  if (windRadiiLayerGroup) windRadiiLayerGroup.clearLayers();
  portWeatherState.threatenedPortMap = {};

  const storms = portWeatherState.activeCyclones;
  const analyzed = storms.map(s => ({ storm: s, ...pwAnalyzeStormImpacts(s) }));

  analyzed.forEach(({ storm, threatened }) => {
    threatened.forEach(t => {
      if (
        !portWeatherState.threatenedPortMap[t.port.id] ||
        t.distNm < portWeatherState.threatenedPortMap[t.port.id].distNm
      ) {
        portWeatherState.threatenedPortMap[t.port.id] = {
          stormName: storm.name,
          distNm: t.distNm,
          inCone: t.inCone
        };
      }
    });
  });

  if (map && cycloneLayerGroup && windRadiiLayerGroup && portWeatherState.showCyclones) {
    analyzed.forEach(({ storm, threatened, landfall }) => {
      const color = pwCycloneColor(storm.maxWindKt);

      if (portWeatherState.showWindRadii) {
        storm.swaths34.forEach(ring =>
          L.polygon(ring, {
            color: "#d68a1d",
            weight: 1,
            fillColor: "#d68a1d",
            fillOpacity: 0.12,
            interactive: false
          }).addTo(windRadiiLayerGroup)
        );
        storm.swaths50.forEach(ring =>
          L.polygon(ring, {
            color: "#d95f18",
            weight: 1,
            fillColor: "#d95f18",
            fillOpacity: 0.16,
            interactive: false
          }).addTo(windRadiiLayerGroup)
        );
        storm.swaths64.forEach(ring =>
          L.polygon(ring, {
            color: "#c93036",
            weight: 1.2,
            fillColor: "#c93036",
            fillOpacity: 0.2,
            interactive: false
          }).addTo(windRadiiLayerGroup)
        );
      }

      storm.cones.forEach(ring => {
        L.polygon(ring, {
          color: "#c93036",
          weight: 1.4,
          dashArray: "5, 5",
          fillColor: "#c93036",
          fillOpacity: 0.1
        })
          .bindPopup(`<strong>🌀 ${pwEscape(storm.name)}</strong><br>Forecast Error Cone<br>Max Wind: ${storm.maxWindKt} kt`)
          .addTo(cycloneLayerGroup);
      });

      storm.obsTracks.forEach(line => {
        L.polyline(line, { color: "#2c91b4", weight: 2.5, opacity: 0.9 }).addTo(cycloneLayerGroup);
      });

      storm.fcstTracks.forEach(line => {
        L.polyline(line, { color, weight: 3, dashArray: "8, 6", opacity: 0.95 }).addTo(cycloneLayerGroup);
      });

      storm.fcstPoints.forEach(pt => {
        L.circleMarker([pt.lat, pt.lon], {
          radius: 5,
          color: "#fff",
          weight: 1.5,
          fillColor: pwCycloneColor(pt.windKt),
          fillOpacity: 1
        })
          .bindPopup(`<strong>🌀 ${pwEscape(storm.name)}</strong><br>Forecast: ${pwEscape(pt.label)}<br>Expected Wind: <strong>${pt.windKt} kt</strong>`)
          .addTo(cycloneLayerGroup);
      });

      if (landfall) {
        const lfIcon = L.divIcon({
          className: "pw-landfall-marker",
          html: `<div class="pw-landfall-pin">🎯 ${landfall.nearPort ? `Approach: ${pwEscape(landfall.nearPort)}` : "Forecast End"} (${landfall.windKt} kt)</div>`,
          iconSize: [180, 22],
          iconAnchor: [90, -8]
        });
        L.marker([landfall.lat, landfall.lon], { icon: lfIcon })
          .bindPopup(
            `<strong>🎯 Possible Landfall / Coastal Approach</strong><br>${pwEscape(storm.name)}<br>Window: ${pwEscape(landfall.label)}<br>Forecast Wind: ${landfall.windKt} kt` +
              (landfall.nearPort ? `<br>Closest Port: <strong>${pwEscape(landfall.nearPort)}</strong> (~${landfall.distNm} nm)` : "")
          )
          .addTo(cycloneLayerGroup);
      }

      threatened.forEach(t => {
        L.circleMarker([t.port.lat, t.port.lon], {
          radius: 12,
          color: "#c93036",
          weight: 2,
          dashArray: "3, 3",
          fillColor: "#c93036",
          fillOpacity: 0.14,
          interactive: false
        }).addTo(cycloneLayerGroup);
      });

      if (storm.obsPos) {
        const eyeIcon = L.divIcon({
          className: "pw-cyclone-marker",
          html: `<div class="pw-cyclone-eye-wrap">
            <div class="pw-cyclone-spin">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="4" fill="${color}"/>
                <path d="M12 2C16.5 2 20 5.5 20 10C18 7 15 6 12 6M12 22C7.5 22 4 18.5 4 14C6 17 9 18 12 18" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/>
              </svg>
            </div>
            <span class="pw-cyclone-label">${pwEscape(storm.name)} · ${storm.maxWindKt || "--"} kt</span>
          </div>`,
          iconSize: [160, 26],
          iconAnchor: [12, 13]
        });
        L.marker([storm.obsPos.lat, storm.obsPos.lon], { icon: eyeIcon, zIndexOffset: 900 })
          .bindPopup(
            `<div class="pw-popup">
              <div class="pw-popup-title">🌀 ${pwEscape(storm.name)}</div>
              <div class="pw-popup-status">${pwEscape(pwFormatStormType(storm.maxWindKt, storm.type))} · ${pwEscape(storm.basin)}</div>
              <div class="pw-popup-info">Max Wind: <strong>${storm.maxWindKt || "--"} kt</strong>${storm.pressureHpa ? ` · ${storm.pressureHpa} hPa` : ""}<br>Advisory: ${pwEscape(storm.advDate || "Live")}<br>Threatened Ports: <strong>${threatened.length}</strong></div>
            </div>`
          )
          .addTo(cycloneLayerGroup);
      }
    });
  }

  const statEl = document.getElementById("pw-stat-cyclones");
  if (statEl) statEl.textContent = storms.length;

  const noteEl = document.getElementById("pw-cyclone-status-note");
  if (noteEl) {
    noteEl.textContent =
      storms.length > 0
        ? `Live: ${storms.length} Active Tropical Cyclones (NOAA NHC / JTWC / GDACS)`
        : "Live Feed (NOAA NHC · JTWC · GDACS): 0 Active Tropical Cyclones";
  }

  const panel = document.getElementById("pw-cyclone-panel");
  if (!panel) return;
  if (analyzed.length === 0) {
    const delayPorts = portWeatherState.ports.filter(p => p.risk?.overall === "delay");
    const delayPills = delayPorts.length
      ? `<div class="pw-threat-ports-wrap">${delayPorts
          .slice(0, 14)
          .map(p => {
            const w = Math.round(p.weather?.current?.wind_speed_10m || 0);
            const wv = p.marine?.current?.wave_height != null ? ` · ${p.marine.current.wave_height.toFixed(1)} m` : "";
            return `<button type="button" class="pw-threat-pill" data-pw-open-port="${pwEscapeAttr(p.id)}">${p.flag} ${pwEscape(p.name)} (${w} kn${wv})</button>`;
          })
          .join("")}${delayPorts.length > 14 ? `<span class="pw-source-note">+${delayPorts.length - 14} more</span>` : ""}</div>`
      : "";
    panel.innerHTML = `<div class="pw-cyclone-empty-bar">
      <strong>Live Tropical Cyclone Feed (NOAA NHC / JTWC / GDACS):</strong> No active named tropical cyclones or typhoons worldwide right now.${delayPorts.length ? ` Live severe-weather delay screening alerts at <strong>${delayPorts.length}</strong> ports:` : ""}
      ${delayPills}
    </div>`;
    return;
  }

  panel.innerHTML = `<div class="pw-cyclone-grid">${analyzed
    .map(
      ({ storm, threatened, landfall }) => `
    <article class="pw-storm-card">
      <div class="pw-storm-header">
        <div class="pw-storm-title">
          🌀 ${pwEscape(storm.name)}
          <span class="pw-storm-badge">${pwEscape(pwFormatStormType(storm.maxWindKt, storm.type))}</span>
        </div>
        <button type="button" class="pw-btn" data-pw-focus-cyclone="${pwEscapeAttr(storm.id)}">Focus Map →</button>
      </div>
      <div class="pw-storm-meta">
        Basin: <strong>${pwEscape(storm.basin)}</strong> · Max Wind: <strong>${storm.maxWindKt || "--"} kt</strong>${storm.pressureHpa ? ` · Pressure: <strong>${storm.pressureHpa} hPa</strong>` : ""} · Source: ${pwEscape(storm.source)}
      </div>
      <div class="pw-storm-landfall">
        ${
          landfall
            ? `🎯 <strong>Possible Path / Landfall:</strong> ${pwEscape(landfall.label)} (~${landfall.windKt} kt)${landfall.nearPort ? ` near <strong>${pwEscape(landfall.nearPort)}</strong> (${landfall.distNm} nm)` : ""}`
            : "🎯 <strong>Track:</strong> Monitoring active cyclone trajectory"
        }
        ${
          threatened.length
            ? `<div class="pw-threat-ports-wrap">${threatened
                .slice(0, 8)
                .map(
                  t =>
                    `<button type="button" class="pw-threat-pill" data-pw-open-port="${pwEscapeAttr(t.port.id)}">${t.port.flag} ${pwEscape(t.port.name)} (${t.inCone ? "In Cone · " : ""}${t.distNm} nm)</button>`
                )
                .join("")}${threatened.length > 8 ? `<span class="pw-source-note">+${threatened.length - 8} more</span>` : ""}</div>`
            : `<div class="pw-source-note" style="margin-top:6px">No tracked dry bulk ports within 150 nm of forecast path.</div>`
        }
      </div>
    </article>`
    )
    .join("")}</div>`;
}

function pwFocusCyclone(stormId) {
  const storm = portWeatherState.activeCyclones.find(s => s.id === stormId);
  if (!storm || !portWeatherState.map) return;
  const pts = [];
  if (storm.obsPos) pts.push([storm.obsPos.lat, storm.obsPos.lon]);
  storm.fcstPoints.forEach(p => pts.push([p.lat, p.lon]));
  storm.obsTracks.forEach(l => l.forEach(pt => pts.push(pt)));
  storm.fcstTracks.forEach(l => l.forEach(pt => pts.push(pt)));
  if (pts.length > 1) portWeatherState.map.flyToBounds(L.latLngBounds(pts).pad(0.35), { duration: 1.0 });
  else if (pts.length === 1) portWeatherState.map.flyTo(pts[0], 5, { duration: 1.0 });
  document.getElementById("pw-map")?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function pwBuild48hSvgChart(port, startIdx) {
  const h = port.weather?.hourly;
  const mh = port.marine?.hourly;
  if (!h?.time?.length) return `<p class="pw-source-note">Hourly forecast data unavailable.</p>`;

  const pts = [];
  for (let i = 0; i < 48; i++) {
    const idx = startIdx + i;
    if (idx >= h.time.length) break;
    const dt = new Date(h.time[idx]);
    pts.push({
      label: `${String(dt.getHours()).padStart(2, "0")}:00`,
      fullLabel: dt.toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }),
      wind: Number(h.wind_speed_10m?.[idx] ?? 0),
      gust: Number(h.wind_gusts_10m?.[idx] ?? 0),
      wave: Number(mh?.wave_height?.[idx] ?? 0),
      precip: Number(h.precipitation?.[idx] ?? 0)
    });
  }
  if (!pts.length) return `<p class="pw-source-note">Hourly forecast data unavailable.</p>`;

  const W = 820;
  const H = 220;
  const L = 44;
  const R = 44;
  const T = 16;
  const B = 28;
  const pw = W - L - R;
  const ph = H - T - B;
  const maxWind = Math.max(30, ...pts.map(p => Math.max(p.wind, p.gust)));
  const maxWave = Math.max(3, ...pts.map(p => p.wave));
  const maxPrecip = Math.max(5, ...pts.map(p => p.precip));
  const xAt = i => L + (i / Math.max(1, pts.length - 1)) * pw;
  const yWind = v => T + ph - (v / maxWind) * ph;
  const yWave = v => T + ph - (v / maxWave) * ph;
  const yPrecipH = v => (v / maxPrecip) * (ph * 0.45);

  let marks = "";
  for (let k = 0; k <= 4; k++) {
    const y = T + (k / 4) * ph;
    const wVal = Math.round(maxWind * (1 - k / 4));
    const wvVal = (maxWave * (1 - k / 4)).toFixed(1);
    marks += `<line x1="${L}" y1="${y.toFixed(1)}" x2="${W - R}" y2="${y.toFixed(1)}" stroke="#e5eaed" stroke-width="1"/>`;
    marks += `<text x="${L - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" fill="#6c7883" font-size="10">${wVal}</text>`;
    marks += `<text x="${W - R + 6}" y="${(y + 3).toFixed(1)}" text-anchor="start" fill="#2c91b4" font-size="10">${wvVal}</text>`;
  }

  // Caution wind threshold line (20 kn)
  if (20 <= maxWind) {
    const y20 = yWind(20);
    marks += `<line x1="${L}" y1="${y20.toFixed(1)}" x2="${W - R}" y2="${y20.toFixed(1)}" stroke="#d68a1d" stroke-dasharray="4,4" stroke-width="1"/>`;
  }

  // Precip bars
  const barW = Math.max(4, pw / pts.length - 3);
  pts.forEach((p, i) => {
    if (p.precip <= 0) return;
    const bh = yPrecipH(p.precip);
    marks += `<rect x="${(xAt(i) - barW / 2).toFixed(1)}" y="${(T + ph - bh).toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" fill="rgba(44,145,180,0.28)" rx="1"/>`;
  });

  const linePath = fn =>
    pts.map((p, i) => `${i === 0 ? "M" : "L"}${xAt(i).toFixed(1)},${fn(p).toFixed(1)}`).join(" ");

  marks += `<path d="${linePath(p => yWind(p.wind))}" fill="none" stroke="#003671" stroke-width="2.2"/>`;
  marks += `<path d="${linePath(p => yWind(p.gust))}" fill="none" stroke="#6d7c9b" stroke-width="1.6" stroke-dasharray="5,3"/>`;
  marks += `<path d="${linePath(p => yWave(p.wave))}" fill="none" stroke="#2c91b4" stroke-width="2"/>`;

  pts.forEach((p, i) => {
    if (i % 6 === 0) {
      marks += `<text x="${xAt(i).toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="#6c7883" font-size="10">${p.label}</text>`;
    }
    const cx = xAt(i).toFixed(1);
    marks += `<rect class="pw-chart-hover-col" data-pw-idx="${i}" x="${(xAt(i) - pw / pts.length / 2).toFixed(1)}" y="${T}" width="${(pw / pts.length).toFixed(1)}" height="${ph}" fill="transparent" style="cursor:crosshair"/>`;
    marks += `<circle cx="${cx}" cy="${yWind(p.wind).toFixed(1)}" r="2.2" fill="#003671" pointer-events="none"/>`;
  });

  return `
    <div class="pw-chart-box" id="pw-chart-box" data-pw-chart='${pwEscapeAttr(JSON.stringify(pts))}'>
      <div class="pw-chart-legend">
        <span><i style="background:#003671"></i>Wind (kn)</span>
        <span><i style="background:#6d7c9b"></i>Gusts (kn)</span>
        <span><i style="background:#2c91b4"></i>Waves (m, right axis)</span>
        <span><i style="background:rgba(44,145,180,0.45);height:8px"></i>Precip (mm/h)</span>
      </div>
      <svg class="pw-chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${marks}</svg>
      <div id="pw-chart-tooltip" class="pw-chart-tooltip" hidden></div>
    </div>`;
}

async function pwFetchSinglePort(port) {
  if (pwGetCooldownUntil() > Date.now() && port.weather?.current) return;
  try {
    const weatherJson = await pwFetchJsonWithRetry(pwWeatherUrl([port], 7)).catch(err => {
      if (err?.status === 429) pwSetCooldown(err.retryAfterMs || PW_COOLDOWN_MS);
      return null;
    });
    const marineJson = pwGetCooldownUntil() > Date.now()
      ? null
      : await pwFetchJsonWithRetry(pwMarineUrl([port], 7)).catch(err => {
          if (err?.status === 429) pwSetCooldown(err.retryAfterMs || PW_COOLDOWN_MS);
          return null;
        });
    if (weatherJson) port.weather = Array.isArray(weatherJson) ? weatherJson[0] : weatherJson;
    if (marineJson) port.marine = Array.isArray(marineJson) ? marineJson[0] : marineJson;
    if (port.weather?.current || port.marine?.current) {
      port.risk = pwCalculateRisk(port);
      const cache = pwLoadCache();
      if (port.weather?.current) {
        cache[port.id] = { ts: Date.now(), weather: port.weather, marine: port.marine };
        pwSaveCache(cache);
      }
      pwUpdateStats();
      pwUpdateMarkers();
      pwRenderCards();
    }
  } catch {
    // Keep partial modal state if Open-Meteo is temporarily unavailable
  }
}

function openPortWeatherModal(portId) {
  const port = portWeatherState.ports.find(p => p.id === portId);
  const overlay = document.getElementById("pw-modal-overlay");
  const body = document.getElementById("pw-modal-body");
  if (!port || !overlay || !body) return;

  portWeatherState.selectedPortId = portId;
  const hourlyCount = port.weather?.hourly?.time?.length || 0;
  if ((!port.weather?.current || hourlyCount < 120) && !port._singleFetchPending && pwGetCooldownUntil() <= Date.now()) {
    port._singleFetchPending = true;
    pwFetchSinglePort(port).finally(() => {
      port._singleFetchPending = false;
      if (portWeatherState.selectedPortId === port.id && !overlay.hidden) {
        openPortWeatherModal(port.id);
      }
    });
  }
  const c = port.weather?.current;
  const m = port.marine?.current;
  const risk = port.risk || { overall: "loading", factors: {} };
  const hIdx = pwGetCurrentHourIndex(port);
  const visM = port.weather?.hourly?.visibility?.[hIdx];
  const visKm = visM != null ? (visM / 1000).toFixed(1) : "N/A";
  const countryName = (typeof PW_COUNTRY_NAMES !== "undefined" && PW_COUNTRY_NAMES[port.country]) || port.country;

  const riskRows = [
    { label: "Wind Speed (>20 / >30 kn)", val: `${c ? Math.round(c.wind_speed_10m) : "--"} kn`, s: risk.factors.wind || "clear" },
    { label: "Wind Gusts (>30 / >40 kn)", val: `${c ? Math.round(c.wind_gusts_10m) : "--"} kn`, s: risk.factors.gusts || "clear" },
    { label: "Wave Height (>1.5 / >2.5 m)", val: `${m?.wave_height != null ? m.wave_height.toFixed(1) : "N/A"} m`, s: risk.factors.waves || "clear" },
    { label: "Swell Height (>2.0 / >3.0 m)", val: `${m?.swell_wave_height != null ? m.swell_wave_height.toFixed(1) : "N/A"} m`, s: risk.factors.swell || "clear" },
    { label: "Precipitation (>0 / >5 mm/h)", val: `${c ? c.precipitation.toFixed(1) : "--"} mm/h`, s: risk.factors.precip || "clear" },
    { label: "Visibility (<5 / <1 km)", val: `${visKm} km`, s: risk.factors.visibility || "clear" }
  ];
  if (risk.factors.thunderstorm) {
    riskRows.push({ label: "Thunderstorm (WMO ≥95)", val: "Active", s: "delay" });
  }

  let timelineHTML = "";
  for (let i = 0; i < 48; i++) {
    const idx = hIdx + i;
    if (idx >= (port.weather?.hourly?.time?.length || 0)) break;
    const hr = pwCalculateHourlyRisk(port, idx);
    const t = new Date(port.weather.hourly.time[idx]);
    const lbl = String(t.getHours()).padStart(2, "0");
    timelineHTML += `<div class="pw-timeline-block" title="${lbl}:00 — ${PW_STATUS_LABEL[hr]}">
      <div class="pw-timeline-bar tl-${hr}"></div>
      ${i % 6 === 0 ? `<span class="pw-timeline-label">${lbl}</span>` : ""}
    </div>`;
  }

  const daily = pwGetDailyForecast(port);
  const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const dailyHTML = daily
    .slice(0, 7)
    .map((d, i) => {
      const dt = new Date(d.date + "T12:00:00");
      const dayName = i === 0 ? "Today" : daysOfWeek[dt.getDay()];
      const dw = pwWmoInfo(d.code, 1);
      return `<div class="pw-daily-card">
        <div class="pw-daily-day">${dayName}</div>
        <div class="pw-daily-icon">${dw.icon}</div>
        <div class="pw-daily-temps"><span class="pw-daily-high">${d.tempMax}°</span> / <span class="pw-daily-low">${d.tempMin}°</span></div>
        <div class="pw-daily-detail">${d.maxWind} kn · ${d.maxWave} m</div>
      </div>`;
    })
    .join("");

  body.innerHTML = `
    <div class="pw-modal-header">
      <span class="pw-modal-flag">${port.flag}</span>
      <div>
        <div id="pw-modal-title" class="pw-modal-title">${pwEscape(port.name)}</div>
        <div class="pw-modal-sub">${pwEscape(countryName)} · ${pwEscape(port.cargo)} · ${port.lat.toFixed(2)}°, ${port.lon.toFixed(2)}°</div>
      </div>
      <span class="pw-status-badge ${PW_BADGE_CLASS[risk.overall]}" style="margin-left:auto">${PW_STATUS_LABEL[risk.overall]}</span>
    </div>

    <div class="pw-modal-section">
      <div class="pw-modal-section-title">Current Conditions (Open-Meteo)</div>
      <div class="pw-current-grid">
        <div class="pw-current-item"><div class="pw-current-label">Temperature</div><div class="pw-current-val">${c ? Math.round(c.temperature_2m) : "--"} °C</div></div>
        <div class="pw-current-item"><div class="pw-current-label">Feels Like</div><div class="pw-current-val">${c ? Math.round(c.apparent_temperature) : "--"} °C</div></div>
        <div class="pw-current-item"><div class="pw-current-label">Wind</div><div class="pw-current-val">${c ? Math.round(c.wind_speed_10m) : "--"} kn ${pwGetWindDir(c?.wind_direction_10m)}</div></div>
        <div class="pw-current-item"><div class="pw-current-label">Gusts</div><div class="pw-current-val">${c ? Math.round(c.wind_gusts_10m) : "--"} kn</div></div>
        <div class="pw-current-item"><div class="pw-current-label">Waves</div><div class="pw-current-val">${m?.wave_height != null ? m.wave_height.toFixed(1) : "N/A"} m</div></div>
        <div class="pw-current-item"><div class="pw-current-label">Swell</div><div class="pw-current-val">${m?.swell_wave_height != null ? m.swell_wave_height.toFixed(1) : "N/A"} m</div></div>
        <div class="pw-current-item"><div class="pw-current-label">Humidity</div><div class="pw-current-val">${c ? c.relative_humidity_2m : "--"}%</div></div>
        <div class="pw-current-item"><div class="pw-current-label">Visibility</div><div class="pw-current-val">${visKm} km</div></div>
      </div>
    </div>

    <div class="pw-modal-section">
      <div class="pw-modal-section-title">Operational Delay Risk Screening</div>
      <table class="pw-risk-table">
        <thead><tr><th>Factor</th><th>Value</th><th>Status</th></tr></thead>
        <tbody>
          ${riskRows
            .map(
              r => `<tr>
            <td>${pwEscape(r.label)}</td>
            <td>${pwEscape(r.val)}</td>
            <td><span class="pw-risk-dot r-${r.s}"></span>${PW_STATUS_LABEL[r.s]}</td>
          </tr>`
            )
            .join("")}
        </tbody>
      </table>
    </div>

    <div class="pw-modal-section">
      <div class="pw-modal-section-title">48-Hour Weather &amp; Wave Forecast</div>
      ${pwBuild48hSvgChart(port, hIdx)}
    </div>

    <div class="pw-modal-section">
      <div class="pw-modal-section-title">48-Hour Delay Risk Timeline</div>
      <div class="pw-timeline-container">${timelineHTML}</div>
      <div class="pw-timeline-legend">
        <span class="pw-timeline-legend-item"><i class="pw-tl-dot" style="background:#1b7a57"></i>Clear</span>
        <span class="pw-timeline-legend-item"><i class="pw-tl-dot" style="background:#d68a1d"></i>Caution</span>
        <span class="pw-timeline-legend-item"><i class="pw-tl-dot" style="background:#c93036"></i>Delay Likely</span>
      </div>
    </div>

    <div class="pw-modal-section">
      <div class="pw-modal-section-title">7-Day Outlook</div>
      <div class="pw-daily-grid">${dailyHTML}</div>
    </div>

    <p class="pw-disclaimer">
      Weather and marine data sourced live from Open-Meteo Forecast &amp; Marine APIs; cyclone intelligence from NOAA NHC / JTWC / GDACS.
      Delay risk tiers are screening thresholds (not official port closures or navigational advice).
    </p>
  `;

  overlay.hidden = false;
  const chartBox = document.getElementById("pw-chart-box");
  const tooltip = document.getElementById("pw-chart-tooltip");
  if (chartBox && tooltip) {
    let pts = [];
    try {
      pts = JSON.parse(chartBox.dataset.pwChart || "[]");
    } catch {
      pts = [];
    }
    chartBox.querySelectorAll(".pw-chart-hover-col").forEach(col => {
      col.addEventListener("mouseenter", () => {
        const pt = pts[Number(col.dataset.pwIdx)];
        if (!pt) return;
        tooltip.innerHTML = `<strong>${pwEscape(pt.fullLabel)}</strong><br>Wind: ${Math.round(pt.wind)} kn · Gusts: ${Math.round(pt.gust)} kn<br>Waves: ${pt.wave.toFixed(1)} m · Precip: ${pt.precip.toFixed(1)} mm/h`;
        tooltip.hidden = false;
      });
    });
    chartBox.addEventListener("mouseleave", () => {
      tooltip.hidden = true;
    });
  }
}

function closePortWeatherModal() {
  const overlay = document.getElementById("pw-modal-overlay");
  if (overlay) overlay.hidden = true;
  portWeatherState.selectedPortId = null;
}

function pwFilterPorts(filterKey) {
  portWeatherState.activeFilter = filterKey || "all";
  portWeatherState.visibleCardLimit = 48;
  document.querySelectorAll("[data-pw-filter]").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.pwFilter === portWeatherState.activeFilter);
  });
  const sel = document.getElementById("pw-country-select");
  if (sel) {
    const hasOpt = Array.from(sel.options).some(o => o.value === portWeatherState.activeFilter);
    sel.value = hasOpt ? portWeatherState.activeFilter : "";
  }
  const titleEl = document.getElementById("pw-section-title");
  if (titleEl) {
    titleEl.textContent =
      portWeatherState.activeFilter === "all"
        ? "Port Conditions"
        : `${(typeof PW_COUNTRY_NAMES !== "undefined" && PW_COUNTRY_NAMES[portWeatherState.activeFilter]) || portWeatherState.activeFilter} — Port Conditions`;
  }
  pwUpdateMarkers();
  pwRenderCards();
  pwUpdateStats();

  if (portWeatherState.map) {
    if (portWeatherState.activeFilter === "all") {
      portWeatherState.map.flyTo([12, 55], 2, { duration: 1.0 });
    } else {
      const subset = portWeatherState.ports.filter(p => pwMatchesPortFilter(p, portWeatherState.activeFilter));
      if (subset.length === 1) {
        portWeatherState.map.flyTo([subset[0].lat, subset[0].lon], 8, { duration: 1.0 });
      } else if (subset.length > 1) {
        portWeatherState.map.flyToBounds(L.latLngBounds(subset.map(p => [p.lat, p.lon])).pad(0.45), { duration: 1.0 });
      }
    }
  }
}

function pwExportFilteredCsv() {
  const rows = portWeatherState.ports.filter(pwMatchesAllFilters);
  const headers = [
    "port_id",
    "port_name",
    "country",
    "cargo",
    "latitude",
    "longitude",
    "delay_risk",
    "temperature_c",
    "wind_speed_kn",
    "wind_gusts_kn",
    "wave_height_m",
    "swell_height_m",
    "precipitation_mm_h",
    "cyclone_watch"
  ];
  const csvLines = [headers.join(",")];
  rows.forEach(p => {
    const c = p.weather?.current;
    const m = p.marine?.current;
    const threat = portWeatherState.threatenedPortMap[p.id];
    const countryName = (typeof PW_COUNTRY_NAMES !== "undefined" && PW_COUNTRY_NAMES[p.country]) || p.country;
    const values = [
      p.id,
      p.name,
      countryName,
      p.cargo,
      p.lat,
      p.lon,
      PW_STATUS_LABEL[p.risk?.overall || "loading"],
      c?.temperature_2m ?? "",
      c?.wind_speed_10m ?? "",
      c?.wind_gusts_10m ?? "",
      m?.wave_height ?? "",
      m?.swell_wave_height ?? "",
      c?.precipitation ?? "",
      threat ? `${threat.stormName} (${threat.distNm} nm)` : ""
    ].map(v => `"${String(v).replaceAll('"', '""')}"`);
    csvLines.push(values.join(","));
  });
  const blob = new Blob(["\ufeff" + csvLines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `hrp_maritime_port_weather_${portWeatherState.activeFilter || "all"}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function pwHydrateFromServerCache(forceRefresh = false) {
  try {
    const url = forceRefresh ? "/api/port-weather/refresh?force=false" : "/api/port-weather";
    const opts = forceRefresh
      ? { method: "POST", cache: "no-store", credentials: "same-origin" }
      : { cache: "no-store", credentials: "same-origin" };
    const res = await fetch(url, opts);
    if (!res.ok) return null;
    const payload = await res.json().catch(() => null);
    return payload && typeof payload === "object" ? payload : null;
  } catch {
    return null;
  }
}

async function pwFetchAllData(forceRefresh = false) {
  if (portWeatherState.loading) return;
  portWeatherState.loading = true;
  const refreshBtn = document.getElementById("pw-refresh-btn");
  const statusLine = document.getElementById("pw-status-line");
  if (refreshBtn) {
    refreshBtn.disabled = true;
    refreshBtn.classList.add("spinning");
  }

  const cache = pwLoadCache();
  const nowMs = Date.now();
  let cachedCount = 0;

  if (!forceRefresh) {
    portWeatherState.ports.forEach(port => {
      const entry = cache[port.id];
      if (entry && nowMs - entry.ts < PW_CACHE_TTL_MS && entry.weather?.current) {
        port.weather = entry.weather;
        if (entry.marine) port.marine = entry.marine;
        port.risk = pwCalculateRisk(port);
        cachedCount++;
      }
    });
  }

  // Hydrate missing (or server-fresh) ports from shared backend cache before touching Open-Meteo directly.
  const needServer = forceRefresh || cachedCount < portWeatherState.ports.length;
  let serverPayload = null;
  if (needServer) {
    serverPayload = await pwHydrateFromServerCache(forceRefresh);
    const serverPorts = serverPayload?.ports || {};
    let hydratedFromServer = 0;
    portWeatherState.ports.forEach(port => {
      const entry = serverPorts[port.id];
      if (!entry?.weather?.current) return;
      if (forceRefresh || !port.weather?.current) {
        port.weather = entry.weather;
        if (entry.marine) port.marine = entry.marine;
        port.risk = pwCalculateRisk(port);
        cache[port.id] = { ts: entry.ts || Date.now(), weather: port.weather, marine: port.marine };
        hydratedFromServer++;
      }
    });
    if (hydratedFromServer > 0) pwSaveCache(cache);
  }

  const cyclonePromise = pwFetchCyclones().then(() => {
    pwRenderCyclones();
    pwRenderCards();
  });

  // Prioritize currently visible/filtered ports first so active regions hydrate immediately.
  const rawTargets = portWeatherState.ports.filter(p => !p.weather?.current);
  const targets = [
    ...rawTargets.filter(p => pwMatchesPortFilter(p, portWeatherState.activeFilter, portWeatherState.searchQuery)),
    ...rawTargets.filter(p => !pwMatchesPortFilter(p, portWeatherState.activeFilter, portWeatherState.searchQuery))
  ];

  let cooldownUntil = pwGetCooldownUntil();
  if (serverPayload?.rate_limited && serverPayload?.cooldown_until) {
    const serverCd = Date.parse(serverPayload.cooldown_until);
    if (Number.isFinite(serverCd) && serverCd > cooldownUntil) {
      cooldownUntil = pwSetCooldown(serverCd - Date.now());
    }
  }

  let hitRateLimit = cooldownUntil > Date.now();
  if (targets.length === 0 || hitRateLimit) {
    pwUpdateMarkers();
    pwRenderCards();
    pwUpdateStats();
  } else {
    if (portWeatherState.ports.some(p => p.weather?.current)) {
      pwUpdateMarkers();
      pwRenderCards();
      pwUpdateStats();
    }
    const batchSize = 25;
    for (let i = 0; i < targets.length; i += batchSize) {
      const batch = targets.slice(i, i + batchSize);
      if (statusLine) {
        statusLine.textContent = `Loading Open-Meteo weather & marine data (${Math.min(i + batchSize, targets.length)}/${targets.length} remaining ports)…`;
      }
      const wRes = await pwFetchBatchWithFallback(batch, pwWeatherUrl, 3);
      if (wRes.rateLimited) {
        hitRateLimit = true;
        cooldownUntil = pwSetCooldown(wRes.retryAfterMs || PW_COOLDOWN_MS);
        break;
      }
      await new Promise(r => setTimeout(r, 650));
      const mRes = await pwFetchBatchWithFallback(batch, pwMarineUrl, 3);
      if (mRes.rateLimited) {
        hitRateLimit = true;
        cooldownUntil = pwSetCooldown(mRes.retryAfterMs || PW_COOLDOWN_MS);
      } else {
        pwClearCooldown();
      }

      batch.forEach((port, idx) => {
        if (wRes.data[idx]) port.weather = wRes.data[idx];
        if (mRes.data[idx]) port.marine = mRes.data[idx];
        if (port.weather?.current || port.marine?.current) {
          port.risk = pwCalculateRisk(port);
        }
        if (port.weather?.current) {
          cache[port.id] = { ts: Date.now(), weather: port.weather, marine: port.marine };
        }
      });

      pwUpdateStats();
      pwUpdateMarkers();
      if (i === 0) pwRenderCards();

      if (hitRateLimit) break;
      if (i + batchSize < targets.length) {
        await new Promise(r => setTimeout(r, 650));
      }
    }
    pwSaveCache(cache);
    pwRenderCards();
  }

  await cyclonePromise;
  portWeatherState.loading = false;
  if (refreshBtn) {
    refreshBtn.disabled = false;
    refreshBtn.classList.remove("spinning");
  }
  const nowStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const cdStr = cooldownUntil > Date.now()
    ? new Date(cooldownUntil).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : "";
  portWeatherState.lastUpdatedText = hitRateLimit
    ? `Cached forecast active (Open-Meteo cooldown until ${cdStr || "shortly"})`
    : targets.length === 0
      ? `Synced (${nowStr})`
      : `Updated ${nowStr}`;
  if (statusLine) statusLine.textContent = portWeatherState.lastUpdatedText;
}

function loadPortWeatherWorkspace(forceRefresh = false) {
  const container = document.getElementById("port-weather-workspace");
  if (!container) return;

  if (!portWeatherState.initialized) {
    container.innerHTML = pwBuildWorkspaceMarkup();
    portWeatherState.initialized = true;

    container.querySelectorAll("[data-pw-filter]").forEach(btn => {
      btn.addEventListener("click", () => pwFilterPorts(btn.dataset.pwFilter));
    });
    document.getElementById("pw-country-select")?.addEventListener("change", event => {
      pwFilterPorts(event.target.value || "all");
    });
    document.getElementById("pw-risk-filter")?.addEventListener("change", event => {
      portWeatherState.riskFilter = event.target.value || "all";
      pwUpdateMarkers();
      pwRenderCards();
      pwUpdateStats();
    });
    document.getElementById("pw-search-input")?.addEventListener("input", event => {
      portWeatherState.searchQuery = event.target.value.trim().toLowerCase();
      pwUpdateMarkers();
      pwRenderCards();
      pwUpdateStats();
    });
    document.getElementById("pw-refresh-btn")?.addEventListener("click", () => pwFetchAllData(true));
    document.getElementById("pw-export-csv")?.addEventListener("click", pwExportFilteredCsv);
    document.getElementById("pw-toggle-cyclones")?.addEventListener("click", event => {
      portWeatherState.showCyclones = !portWeatherState.showCyclones;
      event.currentTarget.classList.toggle("active", portWeatherState.showCyclones);
      pwRenderCyclones();
    });
    document.getElementById("pw-toggle-wind")?.addEventListener("click", event => {
      portWeatherState.showWindRadii = !portWeatherState.showWindRadii;
      event.currentTarget.classList.toggle("active-wind", portWeatherState.showWindRadii);
      pwRenderCyclones();
    });
    document.getElementById("pw-world-view")?.addEventListener("click", () => {
      portWeatherState.map?.flyTo([12, 55], 2, { duration: 1.0 });
    });
    document.getElementById("pw-stat-cyclone-card")?.addEventListener("click", () => {
      document.getElementById("pw-cyclone-panel")?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    container.addEventListener("click", event => {
      const openBtn = event.target.closest("[data-pw-open-port]");
      if (openBtn) {
        openPortWeatherModal(openBtn.dataset.pwOpenPort);
        return;
      }
      const focusBtn = event.target.closest("[data-pw-focus-cyclone]");
      if (focusBtn) {
        pwFocusCyclone(focusBtn.dataset.pwFocusCyclone);
        return;
      }
      if (event.target.closest("#pw-show-more-btn")) {
        portWeatherState.visibleCardLimit += 60;
        pwRenderCards();
        return;
      }
      const card = event.target.closest("[data-pw-port-id]");
      if (card) openPortWeatherModal(card.dataset.pwPortId);
    });
    document.getElementById("pw-modal-close")?.addEventListener("click", closePortWeatherModal);
    document.getElementById("pw-modal-overlay")?.addEventListener("click", event => {
      if (event.target === event.currentTarget) closePortWeatherModal();
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") closePortWeatherModal();
    });

    pwRenderSkeletons();
    pwInitMap();
    pwUpdateStats();
    pwFetchAllData(forceRefresh);

    if (!portWeatherState.refreshTimer) {
      portWeatherState.refreshTimer = window.setInterval(() => {
        if (!document.hidden && typeof state !== "undefined" && state?.coastalWeatherView === "port-weather") {
          pwFetchAllData(false);
        }
      }, PW_AUTO_POLL_MS);
    }
    return;
  }

  setTimeout(() => portWeatherState.map?.invalidateSize(), 40);
  if (forceRefresh) pwFetchAllData(true);
}
