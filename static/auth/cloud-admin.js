(() => {
  const $ = id => document.getElementById(id);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[char]);
  let csrf = '';
  async function request(url, body) {
    const response = await fetch(url, {
      method: body ? 'POST' : 'GET', credentials: 'same-origin', cache: 'no-store',
      headers: body ? {'Content-Type':'application/json', 'X-CSRF-Token':csrf} : {},
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.detail || 'Request failed');
    return data;
  }
  const message = text => { $('cloud-message').textContent = text; };
  async function render() {
    const data = await request('/api/admin/access');
    $('cloud-requests').innerHTML = `<h2>${data.pending_count} pending identity requests</h2>` +
      data.accounts.map(account => {
        const grants = Object.entries(data.sections).map(([key, label]) =>
          `<label>${escape(label)} <select name="${escape(key)}">` +
          ['hidden','view','edit'].map(level => `<option value="${level}" ${
            (account.permissions?.[key] || 'hidden') === level ? 'selected' : ''
          }>${level[0].toUpperCase()+level.slice(1)}</option>`).join('') + '</select></label>'
        ).join('');
        return `<article class="request-card"><h3>${escape(account.name || account.email)}</h3>` +
          `<p>${escape(account.email)} · ${escape(account.provider)} · ${escape(account.state)}</p>` +
          `<details><summary>Verified provider identity</summary><code>${escape(account.issuer)}</code><br><code>${escape(account.subject)}</code></details>` +
          (account.is_owner ? '<p>Owner account</p>' :
            `<form data-account="${escape(account.id)}"><div class="grants-grid">${grants}</div>` +
            `<button name="status" value="approved">Approve / save</button> ` +
            `<button name="status" value="rejected" type="submit">Reject</button> ` +
            `<button name="status" value="revoked" type="submit">Revoke</button></form>`) + '</article>';
      }).join('') +
      '<details><summary>Recent access audit</summary>' + data.audit.map(entry =>
        `<p>${escape(entry.occurred_at)} · ${escape(entry.action)} · ${escape(entry.target_account_id)}</p>`
      ).join('') + '</details>';
    $('cloud-requests').querySelectorAll('form[data-account]').forEach(form => {
      form.addEventListener('submit', async event => {
        event.preventDefault();
        const status = event.submitter?.value;
        const permissions = Object.fromEntries([...new FormData(form)].filter(([,level]) => level !== 'hidden'));
        try {
          await request('/api/admin/access/accounts/' + encodeURIComponent(form.dataset.account),
                        {status, permissions});
          message('Access updated. Existing sessions were revoked.');
          await render();
        } catch (error) { message(error.message); }
      });
    });
  }
  async function start() {
    try {
      const me = await request('/api/auth/me');
      csrf = me.csrf;
      await render();
    } catch (error) { message(error.message); }
    $('cloud-invite').addEventListener('submit', async event => {
      event.preventDefault();
      try {
        await request('/api/admin/access/invitations', Object.fromEntries(new FormData(event.currentTarget)));
        message('Invitation recorded. The person can now sign in and await your identity confirmation.');
        event.currentTarget.reset();
        await render();
      } catch (error) { message(error.message); }
    });
  }
  start();
})();
