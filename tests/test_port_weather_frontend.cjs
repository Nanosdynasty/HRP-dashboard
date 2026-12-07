const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

function createHarness() {
  const nodes = new Map();
  const makeNode = id => ({
    id,
    innerHTML: '',
    textContent: '',
    value: '',
    hidden: false,
    disabled: false,
    dataset: {},
    classList: {
      _set: new Set(),
      add(c) { this._set.add(c); },
      remove(c) { this._set.delete(c); },
      toggle(c, f) { if (f === undefined) { if (this._set.has(c)) this._set.delete(c); else this._set.add(c); } else if (f) this._set.add(c); else this._set.delete(c); },
      contains(c) { return this._set.has(c); }
    },
    addEventListener() {},
    querySelectorAll() { return []; },
    querySelector() { return null; },
    scrollIntoView() {},
    closest() { return null; }
  });
  const get = id => {
    if (!nodes.has(id)) nodes.set(id, makeNode(id));
    return nodes.get(id);
  };
  const context = vm.createContext({
    Date,
    Math,
    Number,
    String,
    Array,
    Set,
    Map,
    Object,
    JSON,
    URL,
    Blob,
    AbortController,
    setTimeout,
    clearTimeout,
    setInterval: () => 1,
    clearInterval() {},
    console,
    fetch: async () => ({ ok: false, status: 503, json: async () => ({}) }),
    window: {
      localStorage: { getItem: () => null, setItem() {} },
      setInterval: () => 1,
      clearInterval() {}
    },
    document: {
      hidden: false,
      getElementById: get,
      querySelectorAll: () => [],
      addEventListener() {},
      createElement: () => ({ click() {} })
    },
    escapeHtml: v => String(v ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;'),
    escapeAttr: v => String(v ?? '').replaceAll('"', '&quot;')
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../static/js/port-weather-data.js'), 'utf8'), context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../static/js/port-weather.js'), 'utf8'), context);
  return { context, get };
}

test('port catalog contains 439 ports across 101 countries with valid coordinates', () => {
  const { context } = createHarness();
  const counts = vm.runInContext('({ ports: PW_PORTS.length, countries: new Set(PW_PORTS.map(p => p.country)).size, invalid: PW_PORTS.filter(p => !Number.isFinite(p.lat) || !Number.isFinite(p.lon)).length })', context);
  assert.equal(counts.ports, 439);
  assert.equal(counts.countries, 101);
  assert.equal(counts.invalid, 0);
});

test('delay risk engine classifies clear, caution, delay, and thunderstorm overrides', () => {
  const { context } = createHarness();
  const clear = context.pwCalculateRisk({
    weather: { current: { wind_speed_10m: 12, wind_gusts_10m: 18, precipitation: 0, weather_code: 1 }, hourly: { time: ['2026-12-02T00:00'], visibility: [20000] } },
    marine: { current: { wave_height: 0.8, swell_wave_height: 0.5 } }
  });
  assert.equal(clear.overall, 'clear');

  const caution = context.pwCalculateRisk({
    weather: { current: { wind_speed_10m: 24, wind_gusts_10m: 28, precipitation: 0, weather_code: 2 }, hourly: { time: ['2026-12-02T00:00'], visibility: [12000] } },
    marine: { current: { wave_height: 1.2, swell_wave_height: 1.0 } }
  });
  assert.equal(caution.overall, 'caution');
  assert.equal(caution.factors.wind, 'caution');

  const delay = context.pwCalculateRisk({
    weather: { current: { wind_speed_10m: 15, wind_gusts_10m: 22, precipitation: 0.2, weather_code: 95 }, hourly: { time: ['2026-12-02T00:00'], visibility: [800] } },
    marine: { current: { wave_height: 2.8, swell_wave_height: 1.5 } }
  });
  assert.equal(delay.overall, 'delay');
  assert.equal(delay.factors.waves, 'delay');
  assert.equal(delay.factors.visibility, 'delay');
  assert.equal(delay.factors.thunderstorm, 'delay');
});

test('storm impact analyzer detects ports in forecast cone or within 150 nm of track', () => {
  const { context } = createHarness();
  const storm = {
    name: 'TEST STORM',
    maxWindKt: 90,
    obsPos: { lat: 20.0, lon: 88.0 },
    fcstPoints: [{ lat: 20.26, lon: 86.7, label: '+24h', windKt: 85 }],
    fcstTracks: [[[20.0, 88.0], [20.26, 86.7]]],
    cones: [[[19.5, 86.0], [21.0, 86.0], [21.0, 87.5], [19.5, 87.5], [19.5, 86.0]]]
  };
  const impact = context.pwAnalyzeStormImpacts(storm, [
    { id: 'paradip', name: 'Paradip', country: 'india', lat: 20.26, lon: 86.67 },
    { id: 'rotterdam', name: 'Rotterdam', country: 'netherlands', lat: 51.96, lon: 4.05 }
  ]);
  assert.equal(impact.threatened.length, 1);
  assert.equal(impact.threatened[0].port.id, 'paradip');
  assert.equal(impact.threatened[0].inCone, true);
  assert.equal(impact.landfall.nearPort, 'Paradip');
});

test('workspace builds markup and daily aggregation produces 7-day summary', () => {
  const { context } = createHarness();
  const html = context.pwBuildWorkspaceMarkup();
  assert.match(html, /pw-filter-bar/);
  assert.match(html, /pw-cards-container/);
  assert.match(html, /pw-map/);

  const daily = context.pwGetDailyForecast({
    weather: {
      hourly: {
        time: ['2026-12-02T00:00', '2026-12-02T06:00', '2026-12-03T00:00'],
        temperature_2m: [22, 28, 25],
        wind_speed_10m: [10, 18, 14],
        precipitation: [0, 1.5, 0],
        weather_code: [1, 61, 2]
      }
    },
    marine: { hourly: { wave_height: [0.8, 1.4, 1.0] } }
  });
  assert.equal(daily.length, 2);
  assert.equal(daily[0].tempMax, 28);
  assert.equal(daily[0].tempMin, 22);
  assert.equal(daily[0].maxWind, 18);
  assert.equal(daily[0].maxWave, '1.4');
});

test('port weather markup uses CSP-safe data attributes instead of inline onclick', () => {
  const src = fs.readFileSync(path.join(__dirname, '../static/js/port-weather.js'), 'utf8');
  assert.equal(/onclick\s*=/i.test(src), false);
  const { context } = createHarness();
  const popup = context.pwCreatePopup({ id: 'paradip', name: 'Paradip', flag: '🇮🇳' });
  assert.match(popup, /data-pw-open-port="paradip"/);
});

test('pwFetchAllData consumes shared /api/port-weather cache without calling Open-Meteo', async () => {
  const { context } = createHarness();
  const requestedUrls = [];
  const allPorts = vm.runInContext('PW_PORTS', context);
  const samplePortPayload = {
    ports: Object.fromEntries(
      allPorts.map(p => [
        p.id,
        { ts: Date.now(), weather: { current: { wind_speed_10m: 11, wind_gusts_10m: 15, precipitation: 0, weather_code: 1 } }, marine: { current: { wave_height: 0.7, swell_wave_height: 0.5 } } }
      ])
    )
  };
  context.fetch = async url => {
    requestedUrls.push(String(url));
    if (String(url).startsWith('/api/port-weather')) {
      return { ok: true, status: 200, json: async () => samplePortPayload };
    }
    if (String(url).startsWith('/api/weather/cyclones')) {
      return { ok: true, status: 200, json: async () => ({ rows: [] }) };
    }
    return { ok: false, status: 503, json: async () => ({}) };
  };
  vm.runInContext('portWeatherState.ports.splice(25)', context);
  await context.pwFetchAllData(false);
  assert.equal(requestedUrls.some(u => u.includes('open-meteo.com')), false);
  assert.ok(requestedUrls.some(u => u.startsWith('/api/port-weather')));
});

test('pwFetchAllData halts Open-Meteo batch loop on first HTTP 429 and sets cooldown', async () => {
  const store = new Map();
  const { context } = createHarness();
  context.window.localStorage = {
    getItem: k => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k)
  };
  let openMeteoCalls = 0;
  context.fetch = async url => {
    const text = String(url);
    if (text.includes('open-meteo.com')) {
      openMeteoCalls += 1;
      return { ok: false, status: 429, headers: { get: name => (name === 'Retry-After' ? '120' : null) } };
    }
    if (text.startsWith('/api/weather/cyclones')) {
      return { ok: true, status: 200, json: async () => ({ rows: [] }) };
    }
    return { ok: false, status: 503, json: async () => ({}) };
  };
  await context.pwFetchAllData(false);
  assert.equal(openMeteoCalls, 1);
  assert.ok(Number(store.get('hrp_port_weather_cooldown_v1')) > Date.now());
  await context.pwFetchAllData(false);
  assert.equal(openMeteoCalls, 1);
});
