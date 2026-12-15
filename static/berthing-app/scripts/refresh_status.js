/* Cloud refresh schedules and report-age checks, independent of the dashboard DOM. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PortRefreshStatus = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const IST_OFFSET_MS = 330 * 60000;
  const MAX_REPORT_AGE_MS = 36 * 3600000;
  // 05:47, 08:00, 08:17, 11:47, 17:47 and 23:47 IST active cron slots.
  const DAILY_SLOTS = [347, 480, 497, 707, 1067, 1427];

  function parseCheckTime(value) {
    if (!value) return null;
    const text = String(value).trim();
    const indian = text.match(/^(\d{2})-(\d{2})-(\d{4})\s+(\d{2}):(\d{2})(?::(\d{2}))?$/);
    const normalized = indian
      ? `${indian[3]}-${indian[2]}-${indian[1]}T${indian[4]}:${indian[5]}:${indian[6] || '00'}+05:30`
      : text;
    const ms = Date.parse(normalized);
    return Number.isFinite(ms) ? ms : null;
  }

  function reportTime(reportDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(reportDate || ''))) return null;
    const ms = Date.parse(`${reportDate}T00:00:00+05:30`);
    return Number.isFinite(ms) ? ms : null;
  }

  function nextCheck(cadence, nowMs) {
    if (cadence !== 'hourly' && cadence !== 'daily') return null;
    const istMs = nowMs + IST_OFFSET_MS;
    const dayStart = Math.floor(istMs / 86400000) * 86400000;
    const slots = cadence === 'hourly'
      ? Array.from({ length: 24 }, (_, h) => h * 60 + 47)
      : DAILY_SLOTS;
    const next = slots.map(minute => dayStart + minute * 60000)
      .find(slot => slot > istMs);
    return (next === undefined ? dayStart + 86400000 + slots[0] * 60000 : next) - IST_OFFSET_MS;
  }

  function classify(reportDate, sourceStatus, nowMs) {
    const reportMs = reportTime(reportDate);
    if (reportMs !== null && nowMs - reportMs > MAX_REPORT_AGE_MS)
      return { label: 'Failed · over 36h', kind: 'failed' };
    if (reportMs !== null && reportMs > nowMs)
      return { label: 'Future report date', kind: 'warning' };
    if (['source-unavailable', 'source_unavailable', 'error', 'failed'].includes(sourceStatus))
      return { label: 'Check issue', kind: 'warning' };
    if (reportMs === null)
      return { label: sourceStatus === 'loaded' || sourceStatus === 'empty' ? 'Date unverified' : 'No dated report', kind: 'unknown' };
    return { label: 'Within 36h', kind: 'good' };
  }

  function overdueOfficialPorts(ports, nowMs) {
    return (ports || []).filter(port => {
      if (port.refresh_adapter_status !== 'active') return false;
      const evidence = reportTime(port.report_date) ?? parseCheckTime(port.last_successful_check);
      return evidence === null || nowMs - evidence > MAX_REPORT_AGE_MS;
    }).map(port => port.port_name);
  }

  function cadenceFor(registryPort, feed) {
    if (String(feed?.source_type || '').startsWith('third-party')) return 'hourly';
    if (/adaniports\.com/i.test(String(feed?.source_url || '')) || registryPort.adapter === 'adani-html') return 'hourly';
    const active = new Set(['paradip-pdf', 'deendayal-api-pdf-and-adani', 'mormugao-official-pdf',
      'kamarajar-three-section-html', 'voc-public-api-pdf', 'kakinada-schedule-image',
      'visakhapatnam-berthing-pdf', 'new-mangalore-dated-pdf']);
    return active.has(registryPort.adapter) ? 'daily' : null;
  }

  return { parseCheckTime, reportTime, nextCheck, classify, cadenceFor, overdueOfficialPorts };
});
