(function (root) {
  'use strict';
  const dayNumber = value => /^\d{4}-\d{2}-\d{2}$/.test(String(value || '').slice(0, 10))
    ? Date.parse(String(value).slice(0, 10) + 'T00:00:00Z') / 86400000 : NaN;
  const vesselKeys = vessel => {
    const imo = String(vessel.imo || '').replace(/\D/g, '');
    const name = String(vessel.vessel_name || '').toUpperCase()
      .replace(/^\s*M\s*\.?\s*[VT]\s*\.?\s*/, '').replace(/[^A-Z0-9]/g, '');
    const port = String(vessel.port_name || '') + '|';
    return [port + 'NAME:' + name, ...(imo ? [port + 'IMO:' + imo] : [])];
  };
  function mergeThirdPartyVessels(vessels, officialSources, thirdPartyPayload, today, staleAfterDays) {
    const merged = vessels.filter(v => !String(v.record_id || '').startsWith('VO-') &&
      !String(v.source_type || '').startsWith('third-party'));
    const keys = new Set(merged.flatMap(vesselKeys));
    const decisions = [];
    const todayNumber = dayNumber(today);
    for (const source of thirdPartyPayload.sources || []) {
      const reportNumber = dayNumber(source.report_date);
      const age = todayNumber - reportNumber;
      const usableSource = source.status === 'loaded' && Number.isFinite(age) && age >= 0 && age <= staleAfterDays;
      const officials = officialSources.filter(meta => {
        if (meta.port_name !== source.port_name || !['loaded', 'empty', 'partial'].includes(meta.status || 'loaded')) return false;
        const reportDay = dayNumber(meta.report_date);
        if (Number.isFinite(reportDay)) return todayNumber - reportDay >= 0 && todayNumber - reportDay <= staleAfterDays;
        return meta.freshness_status !== 'stale' && meta.freshness_status !== 'error';
      });
      const sameDate = officials.some(meta => String(meta.report_date || '').slice(0, 10) === source.report_date);
      const role = usableSource && sameDate ? 'addition' : usableSource && !officials.length && age === 0 ? 'fallback' : '';
      const reason = !usableSource ? (source.note || source.status || 'undated or stale sheet')
        : !role && officials.length ? 'report date does not match usable official feed'
        : !role ? 'fallback requires today’s IST report date' : '';
      let accepted = 0, duplicates = 0;
      const candidates = (thirdPartyPayload.vessels || []).filter(v => v.port_name === source.port_name && v.source_scope === source.source_scope);
      if (role) for (const candidate of candidates) {
        const candidateKeys = vesselKeys(candidate);
        if (candidateKeys.some(key => keys.has(key))) { duplicates++; continue; }
        candidateKeys.forEach(key => keys.add(key));
        merged.push({ ...candidate, source_type: 'third-party-' + role,
          source_name: 'Third-party ' + role + ' — V-Ocean',
          position_confidence: 'Third-party ' + role,
          fallback_reason: role === 'fallback' ? 'No usable official vessel report for this port and date.' : '',
          third_party_role: role });
        accepted++;
      }
      decisions.push({ ...source, decision: role || 'rejected', accepted_count: accepted,
        duplicate_count: duplicates, rejected_count: Math.max(source.rejected_count || 0, candidates.length - accepted - duplicates),
        decision_reason: reason });
    }
    return { vessels: merged, sources: decisions };
  }
  root.mergeThirdPartyVessels = mergeThirdPartyVessels;
  if (typeof module !== 'undefined' && module.exports) module.exports = { mergeThirdPartyVessels, vesselKeys };
})(typeof window !== 'undefined' ? window : globalThis);
