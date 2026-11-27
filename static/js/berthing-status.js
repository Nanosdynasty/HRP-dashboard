(() => {
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '—').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const load = async () => {
    const params = new URLSearchParams({port:$('berthing-port')?.value || '', q:$('berthing-search')?.value || '', status:$('berthing-status')?.value || '', evidence:$('berthing-evidence')?.value || ''});
    const response = await fetch('/api/berthing-status?' + params); if(!response.ok) throw new Error('Berthing status is unavailable');
    const payload = await response.json(); const rows = payload.rows || [];
    $('berthing-summary').textContent = `${rows.length} line-up rows · ${payload.coverage?.official_rows || 0} official rows · ${payload.coverage?.supplemental_rows || 0} supplemental rows`;
    $('berthing-kpi-vessels').textContent = rows.length.toLocaleString();
    $('berthing-kpi-working').textContent = rows.filter(row => /working at berth/i.test(row.vessel_status || '')).length.toLocaleString();
    $('berthing-kpi-waiting').textContent = rows.filter(row => /waiting at anchorage/i.test(row.vessel_status || '')).length.toLocaleString();
    $('berthing-kpi-ports').textContent = new Set(rows.map(row => row.port_name).filter(Boolean)).size.toLocaleString();
    $('berthing-table-wrap').innerHTML = rows.length ? `<table class="berthing-table"><thead><tr><th>Port / terminal</th><th>Vessel</th><th>Status</th><th>Berth</th><th>ETA / ETC</th><th>Evidence</th><th>Source</th></tr></thead><tbody>${rows.map(row => `<tr><td>${esc(row.port_name)}<small>${esc(row.terminal)}</small></td><td><strong>${esc(row.vessel_name)}</strong><small>IMO ${esc(row.imo)} · MMSI ${esc(row.mmsi)}</small></td><td>${esc(row.vessel_status)}</td><td>${esc(row.berth)}</td><td>${esc(row.eta)}<small>${esc(row.etc)}</small></td><td><span class="berthing-evidence">${esc(row.evidence_type)}</span></td><td>${row.source_url ? `<a href="${esc(row.source_url)}" target="_blank" rel="noopener">${esc(row.source_name || 'Open source')} ↗</a>` : '—'}</td></tr>`).join('')}</tbody></table>` : '<p class="detail-note">No matching line-up rows. Check the filters or source freshness panel.</p>';
    $('berthing-source-status').innerHTML = (payload.ports || []).map(source => `<p><strong>${esc(source.port_name)}</strong> · ${esc(source.status || source.freshness || 'Status not reported')} · ${esc(source.report_date || source.checked_at || 'Date not published')}</p>`).join('') || '<p class="detail-note">No source status rows available.</p>';
    const exportUrl = '/api/berthing-status/export?' + params; $('berthing-export').href = exportUrl;
  };
  window.loadBerthingStatus = () => load().catch(error => { $('berthing-summary').textContent = error.message; $('berthing-table-wrap').innerHTML = ''; });
  document.addEventListener('DOMContentLoaded', () => { $('berthing-apply')?.addEventListener('click', loadBerthingStatus); ['berthing-port','berthing-search'].forEach(id => $(id)?.addEventListener('keydown', event => { if(event.key === 'Enter') loadBerthingStatus(); })); });
})();
