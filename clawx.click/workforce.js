/* ClawX workforce view. Read-only projection of the durable evidence store. */
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const state = { token: sessionStorage.getItem('wf_token') || '', publicMode: false, tenant: '' };
  const fmt = (n) => (n == null ? '—' : Number(n).toLocaleString());
  const hours = (n) => (n == null ? '—' : Number(n).toLocaleString(undefined, {maximumFractionDigits: 2}));

  async function get(path, token) {
    const headers = {};
    if (token) headers['X-CAIN-Read-Token'] = token;
    if (state.tenant) headers['X-CAIN-Tenant'] = state.tenant;
    const r = await fetch(path, {headers, cache: 'no-store'});
    let body = null;
    try { body = await r.json(); } catch (e) {}
    return {status: r.status, body};
  }

  function setStatus(text, cls) {
    const el = $('wf-status');
    el.textContent = text;
    el.className = 'wf-status' + (cls ? ' ' + cls : '');
  }

  function card(k, v, s) {
    return `<div class="card"><div class="k">${esc(k)}</div><div class="v">${esc(v)}</div><div class="s">${esc(s || '')}</div></div>`;
  }

  function render(o) {
    const a = o.agents || {}, t = o.tasks || {}, mc = o.model_calls || {}, en = o.endurance || {}, mem = o.memory || {};
    $('wf-cards').innerHTML = [
      card('Missions', fmt(o.mission_count), 'durable, tenant-scoped'),
      card('Agent identities', fmt(a.total), `${fmt(a.live)} live now`),
      card('Verified tasks', fmt(t.verified), `${fmt(t.total)} total`),
      card('Cross-field verified', fmt(o.cross_field_verified), 'producer and verifier in different fields'),
      card('Model calls', fmt(mc.calls), `${fmt(mc.real_provider_calls)} real provider`),
      card('Token spend', fmt((mc.tokens_in || 0) + (mc.tokens_out || 0)), `$${Number(mc.cost_usd || 0).toFixed(4)}`),
      card('AETHER-33 memory', fmt(mem.events), `${fmt(mem.reads)} reads · ${fmt(mem.writes)} writes · no authority`),
      card('Aggregate agent-hours', hours(en.aggregate_worker_hours), `${fmt(en.runs)} recorded runs`),
    ].join('');

    const fields = a.by_field || [];
    $('wf-fields').innerHTML = fields.length ? `<table><thead><tr><th>Field</th><th>Agents</th><th></th></tr></thead><tbody>` +
      fields.map(f => `<tr><td>${esc(f.field)}</td><td>${fmt(f.agents)}</td><td><div class="bar"><i style="width:${Math.min(100, (f.agents / Math.max(1, fields[0].agents)) * 100)}%"></i></div></td></tr>`).join('') +
      `</tbody></table>` : '<p class="wf-muted">No field records yet.</p>';

    const dec = o.decisions || {};
    const decRows = Object.keys(dec).sort().map(k => `<tr><td><span class="pill ${k === 'ALLOW' ? 'ok' : (k === 'DENY' ? 'bad' : 'warn')}">${esc(k)}</span></td><td>${fmt(dec[k])}</td></tr>`).join('');
    $('wf-gov').innerHTML = `<table><thead><tr><th>Authorization outcome</th><th>Decisions</th></tr></thead><tbody>${decRows || '<tr><td colspan="2" class="wf-muted">No decisions recorded.</td></tr>'}</tbody></table>
      <p class="wf-muted">Only ALLOW produces a ticket. Every executed task must have an ALLOW decision in its evidence bundle.</p>`;

    const ms = o.missions || [];
    $('wf-missions').innerHTML = ms.length ? `<table><thead><tr><th>Mission</th><th>State</th><th>Determination</th><th>Fields</th><th>Tasks</th><th>Verified</th><th>Bundle</th></tr></thead><tbody>` +
      ms.map(m => `<tr><td><a class="m" data-mission="${esc(m.mission_id)}">${esc(m.mission_id)}</a></td><td>${esc(m.state)}</td><td>${esc(m.determination)}</td><td>${esc((m.fields || []).join(', '))}</td><td>${fmt(m.tasks)}</td><td>${fmt(m.verified_tasks)}</td><td>${m.verified ? '<span class="pill ok">verified</span>' : '<span class="pill warn">unverified</span>'}</td></tr>`).join('') +
      `</tbody></table>` : '<p class="wf-muted">No missions ingested.</p>';
    document.querySelectorAll('[data-mission]').forEach(el => el.addEventListener('click', () => loadMission(el.dataset.mission)));

    const bs = o.bundles || [];
    $('wf-bundles').innerHTML = bs.length ? `<table><thead><tr><th>Bundle</th><th>Mission</th><th>Manifest digest</th><th>Verified</th></tr></thead><tbody>` +
      bs.map(b => `<tr><td>${esc(b.bundle_id)}</td><td>${esc(b.mission_id)}</td><td><code>${esc(String(b.manifest_digest).slice(0, 24))}…</code></td><td>${b.verified ? '<span class="pill ok">offline verified</span>' : '<span class="pill warn">not verified</span>'}</td></tr>`).join('') +
      `</tbody></table>` : '<p class="wf-muted">No bundles ingested.</p>';
  }

  async function loadMission(id) {
    const base = state.publicMode ? '/api/workforce/public' : '/api/workforce';
    const r = await get(`${base}/missions/${encodeURIComponent(id)}`, state.token);
    const box = $('wf-detail');
    if (r.status !== 200 || !r.body || !r.body.ok) { box.innerHTML = `<p class="wf-muted">Cannot load mission (${r.status}).</p>`; return; }
    const m = r.body.mission;
    const agents = m.agents || [], tasks = m.tasks || [];
    box.innerHTML = `<h3>${esc(m.mission_id)}</h3><p class="wf-muted">${esc(m.objective || '')}</p>
      <p>State <span class="pill">${esc(m.state)}</span> determination <span class="pill ${m.determination === 'COMPLETED' ? 'ok' : 'warn'}">${esc(m.determination)}</span>
      fields ${esc((m.fields || []).join(', '))}</p>
      <p class="wf-muted">Agents ${agents.length} · tasks ${tasks.length} · cross-field verified ${fmt(m.cross_field_verified)}</p>
      <h4>Agents</h4><table><thead><tr><th>Agent</th><th>Field</th><th>Role</th><th>Depth</th><th>State</th><th>Tasks</th></tr></thead><tbody>` +
      agents.map(a => `<tr><td><code>${esc(a.worker_id)}</code></td><td>${esc(a.field)}</td><td>${esc(a.role)}</td><td>${esc(a.depth)}</td><td>${esc(a.state)}</td><td>${fmt(a.tasks_done)}</td></tr>`).join('') +
      `</tbody></table>
      <h4>Evidence</h4><button id="wf-verify">Verify event chain</button> <span id="wf-verify-out" class="wf-muted"></span>
      <pre id="wf-bundle">${esc(JSON.stringify(m.bundle || {}, null, 2))}</pre>`;
    $('wf-verify').addEventListener('click', async () => {
      const v = await get(`${base}/verify/${encodeURIComponent(id)}`, state.token);
      $('wf-verify-out').textContent = v.body ? (v.body.ok ? `chain OK (${v.body.events} events)` : `chain FAILED: ${(v.body.problems || []).join(', ')}`) : `HTTP ${v.status}`;
    });
  }

  async function load() {
    let r = await get('/api/workforce/public/overview', '');
    if (r.status === 200) {
      state.publicMode = true;
      state.tenant = r.body.tenant;
      $('wf-auth').hidden = true;
      setStatus('Public demo tenant · read-only', 'ok');
      render(r.body);
      return;
    }
    if (!state.token) {
      $('wf-auth').hidden = false;
      setStatus('Authenticated view · read token required');
      return;
    }
    r = await get('/api/workforce/overview', state.token);
    if (r.status === 200) {
      state.publicMode = false;
      state.tenant = r.body.tenant;
      $('wf-auth').hidden = true;
      setStatus(`Tenant ${r.body.tenant} · read-only projection`, 'ok');
      render(r.body);
    } else {
      $('wf-auth').hidden = false;
      $('wf-auth-msg').textContent = `HTTP ${r.status} ${(r.body && r.body.error) || ''}`;
      setStatus('Not authorized');
    }
  }

  $('wf-connect').addEventListener('click', () => {
    state.token = $('wf-token').value.trim();
    state.tenant = '';
    sessionStorage.setItem('wf_token', state.token);
    load();
  });
  load();
  setInterval(load, 20000);
})();
