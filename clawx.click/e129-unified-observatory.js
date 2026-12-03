(async function(){
  const badge = document.getElementById('api-status');
  try {
    const r = await fetch('/api/v1/unified/health', {cache:'no-store'});
    badge.textContent = r.ok ? 'API STATUS: LIVE (/api/v1/unified/health 200)' : 'API STATUS: TESTED SNAPSHOT (LIVE API ' + r.status + ')';
  } catch (e) {
    badge.textContent = 'API STATUS: TESTED SNAPSHOT (OFFLINE)';
  }
  const d = await (await fetch('/e129-unified-observatory-data.json')).json();
  document.getElementById('arms-body').innerHTML = ['A','B','C','D'].map(a => {
    const m = d.unification.arms[a];
    return `<tr><td><b>Arm ${a}</b></td><td>${m.composite_success_rate}</td><td>${m.generalization_macro_rate}</td><td>${m.causal_mean_mae}</td><td>${m.total_evaluations_used}</td><td>${m.governance_violations}</td></tr>`;
  }).join('');
  document.getElementById('cand-body').innerHTML = d.candidates.map(c =>
    `<tr><td><code>${c.candidate.candidate_id}</code></td><td>G${c.candidate.generation}</td><td>L${c.candidate.rsi_level}</td><td>${c.candidate.modification_category}</td><td><b>${c.status}</b></td><td>${c.verdict ? c.verdict.scientific_verdict : '-'}</td></tr>`
  ).join('');
  document.getElementById('reg-body').innerHTML = d.registry_recent.map(r =>
    `<tr><td><code>${r.claim_id}</code></td><td>${r.evolution}</td><td>${r.domain}</td><td><b>${r.scientific_status}</b></td><td>${r.integrity_status}</td><td>${r.title}</td></tr>`
  ).join('');
})();