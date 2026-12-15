/* Read-only daily vessel-position archive. The public key is restricted by RLS. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PortArchive = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const normal = value => String(value || '').toUpperCase().replace(/^(MV|MT|M V|M T)[. ]+/, '').replace(/[^A-Z0-9]/g, '');
  const day = value => String(value || '').slice(0, 10);
  const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const statusOrder = {'Sailed': 4, 'Working at Berth': 3, 'Waiting at Anchorage': 2, 'Expected Vessel': 1};
  const priorDay = value => new Date(Date.parse(`${value}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
  function positionDate(vessel, snap) {
    const stated = day(vessel.source_report_date || vessel.report_date);
    if (/^\d{4}-\d{2}-\d{2}$/.test(stated)) return stated;
    const source = (snap.payload?.sources || []).find(item => item.port_name === vessel.port_name);
    return day(vessel.source_retrieved_at || source?.last_successful_check || source?.retrieved_at);
  }
  function combine(snapshots, archiveDate) {
    const dedicated = new Set();
    const officialDates = new Map();
    const primary = snapshots.find(snap => snap.feed_name === 'vessels.json')?.payload?.source;
    if (primary?.report_date) officialDates.set('Paradip Port', new Set([day(primary.report_date)]));
    for (const snap of snapshots) {
      if (snap.feed_name === 'vessels.json' || snap.feed_name === 'v-ocean-ports.json') continue;
      for (const source of snap.payload?.sources || []) if (source.port_name) {
        const checked = day(source.report_date || source.last_successful_check || source.retrieved_at);
        if (archiveDate && (checked < priorDay(archiveDate) || checked > archiveDate)) continue;
        dedicated.add(source.port_name);
        if (source.report_date) {
          if (!officialDates.has(source.port_name)) officialDates.set(source.port_name, new Set());
          officialDates.get(source.port_name).add(day(source.report_date));
        }
      }
    }
    const chosen = new Map();
    for (const snap of snapshots) {
      const thirdParty = snap.feed_name === 'v-ocean-ports.json';
      for (const vessel of snap.payload?.vessels || []) {
        if (!vessel.port_name || !vessel.vessel_name) continue;
        const evidenceDate = positionDate(vessel, snap);
        if (archiveDate && (evidenceDate < priorDay(archiveDate) || evidenceDate > archiveDate)) continue;
        if (snap.feed_name === 'vessels.json' && dedicated.has(vessel.port_name)) continue;
        if (thirdParty) {
          const stated = day(vessel.source_report_date || vessel.report_date);
          const dates = officialDates.get(vessel.port_name);
          if (!stated || !(dates?.size ? dates.has(stated) : stated === archiveDate)) continue;
        }
        const key = `${vessel.port_name}|${normal(vessel.vessel_name)}`;
        const rank = (thirdParty ? 0 : snap.feed_name === 'vessels.json' ? 1 : 2) * 1000000000 +
          (Number(day(vessel.source_report_date || vessel.report_date).replaceAll('-', '')) || 0) * 10 +
          (statusOrder[vessel.vessel_status] || 0);
        if (!chosen.has(key) || chosen.get(key).rank < rank) chosen.set(key, { vessel, rank });
      }
    }
    return [...chosen.values()].map(item => item.vessel).sort((a, b) =>
      a.port_name.localeCompare(b.port_name) || a.vessel_name.localeCompare(b.vessel_name));
  }

  let config, dates = [], allRows = [], viewRows = [], page = 0;
  const PAGE_SIZE = 25;
  const el = id => document.getElementById(id);
  async function api(path) {
    if (!['localhost', '127.0.0.1'].includes(window.location.hostname)) {
      const match = /^archive_date=eq\.(\d{4}-\d{2}-\d{2})&/.exec(path);
      const endpoint = match
        ? `/api/berthing-status/archive?day=${encodeURIComponent(match[1])}`
        : '/api/berthing-status/archive/dates';
      const response = await fetch(endpoint, { cache: 'no-store', credentials: 'same-origin' });
      if (!response.ok) throw new Error(`Private archive HTTP ${response.status}`);
      return response.json();
    }
    if (!config) {
      const response = await fetch('data/supabase-config.json', {cache:'no-store'});
      if (!response.ok) throw new Error('Archive configuration unavailable');
      config = await response.json();
    }
    const response = await fetch(`${config.url}/rest/v1/port_feed_archive?${path}`, {
      cache:'no-store', headers:{apikey:config.publishable_key, Accept:'application/json'}
    });
    if (!response.ok) throw new Error(`Archive HTTP ${response.status}`);
    return response.json();
  }
  function filter() {
    const port = el('archivePort').value, status = el('archiveStatus').value;
    const search = el('archiveSearch').value.trim().toLowerCase();
    viewRows = allRows.filter(v => (port === 'ALL' || v.port_name === port) &&
      (status === 'ALL' || v.vessel_status === status) &&
      (!search || [v.vessel_name, v.berth_no, v.cargo_name, v.agent].some(x => String(x || '').toLowerCase().includes(search))));
    page = Math.min(page, Math.max(0, Math.ceil(viewRows.length / PAGE_SIZE) - 1));
    const working = viewRows.filter(v => v.vessel_status === 'Working at Berth').length;
    const waiting = viewRows.filter(v => v.vessel_status === 'Waiting at Anchorage').length;
    const expected = viewRows.filter(v => v.vessel_status === 'Expected Vessel').length;
    const sailed = viewRows.filter(v => v.vessel_status === 'Sailed').length;
    el('archiveCount').textContent = `${viewRows.length} vessels · ${working} working · ${waiting} anchorage · ${expected} expected${sailed ? ` · ${sailed} sailed` : ''}`;
    el('archivePage').textContent = viewRows.length ? `${page * PAGE_SIZE + 1}–${Math.min((page + 1) * PAGE_SIZE, viewRows.length)} of ${viewRows.length}` : 'No vessel rows';
    el('archivePrev').disabled = page === 0;
    el('archiveNext').disabled = (page + 1) * PAGE_SIZE >= viewRows.length;
    el('archiveRows').innerHTML = viewRows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map(v => {
      const url = /^https:\/\//i.test(v.source_url || '') ? v.source_url : '';
      return `<tr class="border-t border-slate-700/60"><td class="p-2">${safe(v.port_name)}</td><td class="p-2 font-semibold">${safe(v.vessel_name)}</td><td class="p-2">${safe(v.vessel_status)}</td><td class="p-2">${safe(v.berth_no || '—')}</td><td class="p-2">${safe(v.cargo_name || '—')}</td><td class="p-2">${safe(day(v.source_report_date || v.report_date) || 'Undated')}</td><td class="p-2">${url ? `<a href="${safe(url)}" target="_blank" rel="noopener noreferrer" class="text-sky-400 underline">Report ↗</a>` : '—'}</td></tr>`;
    }).join('') || '<tr><td colspan="7" class="p-5 text-center">No saved vessel positions match these filters.</td></tr>';
  }
  async function loadDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return;
    el('archiveMessage').textContent = 'Loading saved positions…';
    try {
      const snapshots = await api(`archive_date=eq.${value}&select=feed_name,payload,report_date,recorded_at&limit=30`);
      allRows = combine(snapshots, value);
      const sourceDates = [...new Set(allRows.map(v => day(v.source_report_date || v.report_date)).filter(Boolean))].sort();
      const notes = [...new Set(snapshots.map(s => s.payload?.archive_note).filter(Boolean))];
      const rawCount = snapshots.reduce((sum, snap) => sum + (snap.payload?.vessels?.length || 0), 0);
      el('archiveMessage').textContent = `Saved on ${value} IST · ${snapshots.length} feed snapshots · source report dates: ${sourceDates.join(', ') || 'not published'}. ${rawCount - allRows.length} older or duplicate source rows omitted. Positions reflect the latest saved check on that date.${notes.length ? ' ' + notes.join(' ') : ''}`;
      page = 0; filter();
    } catch (error) {
      allRows = []; filter(); el('archiveMessage').textContent = `Archive unavailable: ${error.message}`;
    }
  }
  async function init() {
    if (!el('archiveDate')) return;
    try {
      const values = await api('feed_name=eq.vessels.json&select=archive_date&order=archive_date.desc&limit=1000');
      dates = [...new Set(values.map(item => item.archive_date))];
      el('archiveDate').innerHTML = dates.map(value => `<option value="${safe(value)}">${safe(value)}</option>`).join('');
      if (!dates.length) throw new Error('No archived days yet');
      const registry = await fetch('data/source-registry.json', {cache:'no-store'}).then(r => r.json());
      el('archivePort').innerHTML = '<option value="ALL">All ports combined</option>' +
        registry.ports.map(p => `<option value="${safe(p.port_name)}">${safe(p.port_name)}</option>`).join('');
      await loadDate(dates[0]);
    } catch (error) { el('archiveMessage').textContent = `Archive unavailable: ${error.message}`; }
    el('archiveDate').addEventListener('change', event => loadDate(event.target.value));
    for (const id of ['archivePort','archiveStatus','archiveSearch']) el(id).addEventListener('input', () => { page = 0; filter(); });
    el('archivePrev').addEventListener('click', () => { page--; filter(); });
    el('archiveNext').addEventListener('click', () => { page++; filter(); });
    el('archiveExport').addEventListener('click', () => {
      const cols = ['port_name','vessel_name','vessel_status','berth_no','cargo_name','quantity_mt','source_report_date','source_url'];
      const csv = [cols.map(CsvSafe.cell).join(','), ...viewRows.map(v => cols.map(c => CsvSafe.cell(v[c])).join(','))].join('\r\n');
      const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([csv], {type:'text/csv'}));
      link.download = `port-berthing-archive-${el('archiveDate').value}.csv`; link.click(); URL.revokeObjectURL(link.href);
    });
  }
  return {combine, init};
});
