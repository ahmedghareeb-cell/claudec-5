// Connects the app to the PowBan Supabase project using the publishable key served by /config.json.
// Read-only: it only calls the Auth health endpoint. No tables are read or written.
(function () {
  'use strict';
  // Connection state is exposed as an attribute for debugging only. Nothing is shown to employees.
  var badge = function (text, ok) {
    document.documentElement.setAttribute('data-supabase', ok ? 'connected' : 'offline');
  };

  var client = { ready: false, url: null, key: null };
  window.phSupabase = client;

  // Minimal REST helper for future use, e.g. phSupabase.rest('some_table?select=*').
  client.rest = function (path, init) {
    if (!client.ready) return Promise.reject(new Error('Supabase is not connected'));
    init = init || {};
    var headers = Object.assign({ apikey: client.key, Authorization: 'Bearer ' + client.key }, init.headers || {});
    return fetch(client.url + '/rest/v1/' + path, Object.assign({}, init, { headers: headers }));
  };

  // Relative path so it works both at the site root and under a GitHub Pages subpath.
  fetch('config.json', { cache: 'no-store' })
    .then(function (r) { if (!r.ok) throw new Error('config ' + r.status); return r.json(); })
    .then(function (cfg) {
      client.url = cfg.supabaseUrl;
      client.key = cfg.supabaseKey;
      return fetch(client.url + '/auth/v1/health', { headers: { apikey: client.key } });
    })
    .then(function (r) {
      if (!r.ok) throw new Error('health ' + r.status);
      client.ready = true;
      badge('Supabase: connected to PowBan', true);
    })
    .catch(function () {
      badge('Supabase: not connected', false);
    });
})();
