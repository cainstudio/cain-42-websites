// CAIN-42 E128 Interactive Public Research Observatory (ClawX)
(async function() {
  const freshEl = document.getElementById('freshness-badge');
  const tbody = document.getElementById('exp-tbody');
  const countEl = document.getElementById('exp-count');
  const workersEl = document.getElementById('workers-grid');
  const failedEl = document.getElementById('failed-list');
  let DATA = null;

  // Try live API first; fall back transparently to static HISTORICAL_SNAPSHOT (never claim stale data is live!)
  try {
    const h = await fetch('/api/v1/research/health', {cache: 'no-store'});
    if (h.ok) {
      const hj = await h.json();
      freshEl.textContent = 'STATUS: ' + (hj.freshness || 'RECENTLY_UPDATED') + ' (API CONNECTED)';
      freshEl.dataset.state = hj.freshness || 'RECENTLY_UPDATED';
    } else {
      freshEl.textContent = 'STATUS: HISTORICAL_SNAPSHOT (STATIC BUNDLE · LIVE API OFFLINE/404)';
      freshEl.dataset.state = 'HISTORICAL_SNAPSHOT';
    }
  } catch (e) {
    freshEl.textContent = 'STATUS: HISTORICAL_SNAPSHOT (STATIC BUNDLE · OFFLINE MODE)';
    freshEl.dataset.state = 'OFFLINE';
  }

  try {
    const r = await fetch('/e128-observatory-data.json');
    DATA = await r.json();
  } catch (e) {
    tbody.innerHTML = '<tr><td colspan="9">Failed to load E128 dataset.</td></tr>';
    return;
  }

  // Render 8 Worker Profiles
  workersEl.innerHTML = DATA.workers.map(w => `
    <div class="card">
      <div class="row"><strong>${w.worker_id}</strong><span class="pill">${w.lifecycle_state}</span></div>
      <div class="muted">${w.name} · Registry ID ${w.registry_agent_id}</div>
      <div class="meta">Model: <code>${w.model_id || 'none'}</code> (${w.model_provider})</div>
      <div class="meta">Trials: <b>${w.execution_stats.trials_completed}</b> (${w.execution_stats.llm_trials_completed} LLM, ${w.execution_stats.total_tokens} tok, $${w.execution_stats.total_cost_usd.toFixed(2)})</div>
      <div class="meta">${w.primary_question}</div>
    </div>
  `).join('');

  // Populate filter dropdowns
  const fill = (id, vals) => {
    const el = document.getElementById(id);
    [...new Set(vals)].sort().forEach(v => {
      const o = document.createElement('option'); o.value = v; o.textContent = v; el.appendChild(o);
    });
  };
  fill('f-domain', DATA.experiments.map(x => x.domain));
  fill('f-worker', DATA.experiments.map(x => x.worker));
  fill('f-model', DATA.experiments.map(x => x.model));
  fill('f-status', DATA.experiments.map(x => x.status));
  fill('f-sci', DATA.experiments.map(x => x.scientific_verdict));
  fill('f-int', DATA.experiments.map(x => x.integrity_verdict));
  fill('f-rep', DATA.experiments.map(x => x.reproduction_status));
  fill('f-evo', DATA.experiments.map(x => x.evolution));

  function render() {
    const q = {
      domain: document.getElementById('f-domain').value,
      worker: document.getElementById('f-worker').value,
      model: document.getElementById('f-model').value,
      status: document.getElementById('f-status').value,
      sci: document.getElementById('f-sci').value,
      integ: document.getElementById('f-int').value,
      rep: document.getElementById('f-rep').value,
      evo: document.getElementById('f-evo').value,
    };
    const rows = DATA.experiments.filter(x =>
      (!q.domain || x.domain === q.domain) &&
      (!q.worker || x.worker === q.worker) &&
      (!q.model || x.model === q.model) &&
      (!q.status || x.status === q.status) &&
      (!q.sci || x.scientific_verdict === q.sci) &&
      (!q.integ || x.integrity_verdict === q.integ) &&
      (!q.rep || x.reproduction_status === q.rep) &&
      (!q.evo || x.evolution === q.evo)
    );
    countEl.textContent = `Showing ${Math.min(rows.length, 100)} of ${rows.length} matching experiments (total ${DATA.experiments.length})`;
    tbody.innerHTML = rows.slice(0, 100).map(x => `
      <tr>
        <td><code>${x.id}</code></td>
        <td>${x.domain}</td>
        <td>${x.worker}</td>
        <td><code>${x.model}</code></td>
        <td>${x.task_family}</td>
        <td class="v-${x.scientific_verdict}">${x.scientific_verdict}</td>
        <td class="v-${x.integrity_verdict}">${x.integrity_verdict}</td>
        <td>${x.reproduction_status}</td>
        <td><code>${x.sha256}</code></td>
      </tr>
    `).join('');
  }

  ['f-domain','f-worker','f-model','f-status','f-sci','f-int','f-rep','f-evo'].forEach(id => {
    document.getElementById(id).addEventListener('change', render);
  });
  render();

  const failed = DATA.experiments.filter(x => x.scientific_verdict === 'FAIL');
  failedEl.innerHTML = `<p><strong>${failed.length}</strong> individual trial failures preserved verbatim (failures are never deleted). Examples: ` +
    failed.slice(0, 12).map(x => `<code>${x.id} (${x.task_family})</code>`).join(', ') + '</p>';
})();
