/* Browser-local charterparty vessel selection and live-feed reconciliation. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.OpsList = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function normalizedName(value) {
    return String(value || '').toUpperCase().replace(/^(?:M\.?V\.?|M\.?T\.?)\s+/i, '')
      .replace(/[^A-Z0-9]/g, '');
  }

  function identity(vessel) {
    const imo = String(vessel?.imo || '').replace(/\D/g, '');
    if (imo.length === 7) return `IMO:${imo}`;
    const name = normalizedName(vessel?.vessel_name);
    return name ? `NAME:${name}` : `RECORD:${String(vessel?.record_id || '')}`;
  }

  function findCurrent(entry, vessels) {
    const snapshot = entry.snapshot || {};
    const imo = String(snapshot.imo || '').replace(/\D/g, '');
    const name = normalizedName(snapshot.vessel_name);
    const candidates = vessels.filter(vessel => {
      const candidateImo = String(vessel.imo || '').replace(/\D/g, '');
      return imo.length === 7 && candidateImo === imo ||
        name && normalizedName(vessel.vessel_name) === name;
    });
    return candidates.sort((a, b) =>
      Number(b.port_name === snapshot.port_name) - Number(a.port_name === snapshot.port_name) ||
      String(b.source_retrieved_at || '').localeCompare(String(a.source_retrieved_at || '')))[0] || null;
  }

  function reconcile(entries, vessels) {
    return entries.map(entry => {
      const live = findCurrent(entry, vessels);
      return { ...entry, snapshot: live || entry.snapshot, current: !!live };
    });
  }

  return { identity, findCurrent, reconcile };
});
