/* Read berth feeds through the dashboard's permission-checked same-origin API. */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.SupabasePortFeeds = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  const state = { source: 'dashboard', error: '', lastReadAt: null, files: {} };

  async function init() { return true; }

  async function get(fileName) {
    if (!/^[a-z0-9-]+\.json$/.test(fileName)) throw new Error('Invalid feed name');
    if (fileName === 'da-tariffs.json' || ['localhost', '127.0.0.1'].includes(root.location?.hostname)) {
      state.source = fileName === 'da-tariffs.json' && !['localhost', '127.0.0.1'].includes(root.location?.hostname) ? 'dashboard' : 'local';
      state.files[fileName] = state.source;
      return fetch(`data/${fileName}?ts=${Date.now()}`, { cache: 'no-store' });
    }
    try {
      const response = await fetch(`/api/berthing-status/feed/${encodeURIComponent(fileName)}`, {
        cache: 'no-store', credentials: 'same-origin', headers: { Accept: 'application/json' }
      });
      if (!response.ok) throw new Error(`Dashboard feed HTTP ${response.status}`);
      state.source = 'dashboard';
      state.files[fileName] = 'dashboard';
      state.lastReadAt = new Date().toISOString();
      state.error = '';
      return response;
    } catch (error) {
      state.error = String(error);
      state.source = 'static-fallback';
      state.files[fileName] = 'static-fallback';
      return fetch(`data/${fileName}?ts=${Date.now()}`, { cache: 'no-store' });
    }
  }

  return { init, get, state };
});
