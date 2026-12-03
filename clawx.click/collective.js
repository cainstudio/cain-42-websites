(() => {
  const $ = id => document.getElementById(id);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt = n => n == null ? '—' : Number(n).toLocaleString();
  const token = sessionStorage.getItem('wf_token') || '';
  async function get(path) {
    const r = await fetch(path, {headers: token ? {'X-CAIN-Read-Token': token} : {}, cache: 'no-store'});
    let b = null; try { b = await r.json(); } catch (e) {}
    return {status: r.status, body: b};
  }
  async function load() {
    let r = await get('/api/collective');
    if (r.status === 401 && !token) { $('cl-status').textContent = 'Read token required (open /workforce and connect).'; return; }
    if (r.status !== 200) { $('cl-status').textContent = `Collective API HTTP ${r.status}`; return; }
    const o = r.body, c = o.counts || {}, w = o.workforce || {};
    $('cl-status').textContent = `Tenant ${o.tenant} · durable projection`;
    $('cl-cards').innerHTML = [
      ['Profiles', fmt(c.profiles), 'earned from verified outcomes'],
      ['Experiments', fmt(c.experiments), 'governed, externally approved'],
      ['Benchmarks', fmt(c.benchmarks), 'E68 vs E69'],
      ['Decisions', fmt(c.decisions), 'ACCEPT / REJECT / ESCALATE'],
      ['Logical agents', fmt((w.agents || {}).total), `${fmt((w.agents || {}).live)} live`],
      ['Worker-hours', fmt((w.endurance || {}).aggregate_worker_hours), 'real process-alive'],
    ].map(([k,v,s]) => `<div class="card"><div class="k">${esc(k)}</div><div class="v">${esc(v)}</div><div class="s">${esc(s)}</div></div>`).join('');
    const b = o.benchmarks || [];
    $('cl-bench').innerHTML = b.length ? `<table><thead><tr><th>Mode</th><th>Accuracy</th><th>Correct</th><th>Tasks</th><th>Evidence</th></tr></thead><tbody>` +
      b.map(x => `<tr><td>${esc(x.mode)}</td><td>${(Number(x.accuracy)*100).toFixed(1)}%</td><td>${fmt(x.correct)}</td><td>${fmt(x.tasks)}</td><td>${x.evidence_verified ? '<span class="pill ok">verified</span>' : '<span class="pill warn">unverified</span>'}</td></tr>`).join('') + '</tbody></table>' : '<p class="wf-muted">No benchmarks ingested.</p>';
    const p = o.profiles || [];
    $('cl-profiles').innerHTML = p.length ? `<table><thead><tr><th>Agent</th><th>Field</th><th>Tasks</th><th>Verified</th><th>Confidence</th></tr></thead><tbody>` +
      p.slice(0,20).map(x => `<tr><td><code>${esc(x.agent_id)}</code></td><td>${esc(x.field)}</td><td>${fmt(x.tasks)}</td><td>${fmt(x.verified)}</td><td>${Number(x.confidence||0).toFixed(3)}</td></tr>`).join('') + '</tbody></table>' : '<p class="wf-muted">No profiles.</p>';
    const e = o.experiments || [];
    $('cl-exp').innerHTML = e.length ? `<table><thead><tr><th>Experiment</th><th>Target</th><th>Status</th><th>Delta</th><th>Approved by</th></tr></thead><tbody>` +
      e.map(x => `<tr><td><code>${esc(x.experiment_id)}</code></td><td>${esc(x.target)}</td><td>${esc(x.status)}</td><td>${Number(x.delta||0).toFixed(3)}</td><td>${esc(x.approved_by||'—')}</td></tr>`).join('') + '</tbody></table>' : '<p class="wf-muted">No experiments.</p>';
    const d = o.decisions || [];
    $('cl-dec').innerHTML = d.length ? `<table><thead><tr><th>Case</th><th>Plan</th><th>Outcome</th><th>Basis</th><th>Correct</th></tr></thead><tbody>` +
      d.slice(0,30).map(x => `<tr><td>${esc(x.case_id)}</td><td>${esc(x.plan)}</td><td><span class="pill ${x.outcome==='ACCEPT'?'ok':(x.outcome==='REJECT'?'bad':'warn')}">${esc(x.outcome)}</span></td><td>${esc(x.basis)}</td><td>${x.correct ? 'yes' : 'no'}</td></tr>`).join('') + '</tbody></table>' : '<p class="wf-muted">No collective decisions.</p>';
    const m = o.memory || [];
    $('cl-mem').innerHTML = m.length ? `<table><thead><tr><th>Record</th><th>Kind</th><th>Provenance</th><th>Status</th></tr></thead><tbody>` +
      m.slice(0,20).map(x => `<tr><td><code>${esc(x.memory_id)}</code></td><td>${esc(x.kind)}</td><td>${esc(x.provenance)}</td><td>${esc(x.status)}</td></tr>`).join('') + '</tbody></table>' : '<p class="wf-muted">No memory records.</p>';
  }
  load();
})();
