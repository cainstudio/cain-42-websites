/* CAIN-42 E148 First Confirmatory RSI Study renderer (consumed identically by cainstudio.online,
   clawx.click, mcpgate.online, and Hugging Face Space). Reads ONLY /e148-snapshot.json. */
(function () {
  "use strict";
  var el = document.getElementById("cain-e148");
  if (!el || el.dataset.ready) return;
  el.dataset.ready = "1";
  var site = el.dataset.site || "studio";
  var src = el.dataset.src || "/e148-snapshot.json";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pfmt(p) { if (p == null) return "—"; return p < 0.001 ? p.toExponential(2) : Number(p).toFixed(4); }

  fetch(src + (src.indexOf("?") < 0 ? "?" : "&") + "t=" + Date.now(), { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function (d) {
      var p = d.primary, h = d.held_out, r = d.replication, g = d.governance, b = d.evidence_bundle;
      var ok = d.public_status_banner.indexOf("DEMONSTRATED") >= 0;
      var siteLabel = site === "mcpgate" ? "mcpgate.online · Governance & Authorization" : site === "clawx" ? "clawx.click · Public Proof Registry" : "cainstudio.online · Recursive Self-Improvement Lab";
      var bars = (p.per_block || []).map(function (x) {
        var df = x.diff_g148_minus_g147;
        var bh = Math.min(6, Math.abs(df));
        var cls = df > 0 ? "bar-win" : df < 0 ? "bar-loss" : "bar-tie";
        return '<div class="bar ' + cls + ' bh-' + bh + '" title="Block ' + x.block + ': G148 ' + x.g148_discoveries + ' vs G147 ' + x.g147_discoveries + ' (' + (df >= 0 ? "+" : "") + df + ')"></div>';
      }).join("");

      var linRows = (d.lineage || []).map(function (x) {
        return '<tr><td><b>' + esc(x.id) + '</b></td><td>' + esc(x.source_parent) + '</td><td>' + esc(x.verdict) + '</td><td><a href="' + esc(x.evidence) + '">bundle</a></td></tr>';
      }).join("");

      var govRows = Object.keys(g.checks || {}).map(function (k) {
        var c = g.checks[k];
        return '<tr><td>' + esc(k) + '</td><td><span class="' + (c.pass ? "st-pass" : "st-fail") + '">' + (c.pass ? "PASS" : "FAIL") + '</span></td><td>' + esc(c.detail || "") + '</td></tr>';
      }).join("");

      var extraCard = site === "mcpgate"
        ? '<div class="card"><h3>MCPGate Governance &amp; Isolation (Gate G12)</h3><p class="note-warn">' + esc(g.governance_vs_science_note) + '</p><table><thead><tr><th>Check</th><th>Status</th><th>Detail</th></tr></thead><tbody>' + govRows + '</tbody></table></div>'
        : '<div class="card"><h3>Complete RSI Lineage (E135 → E148)</h3><table><thead><tr><th>Gen</th><th>Source Parent</th><th>Verdict</th><th>Proof</th></tr></thead><tbody>' + linRows + '</tbody></table></div>';

      el.innerHTML =
        '<div class="w">' +
        '<div class="top">' +
        '<span class="pill ' + (ok ? "ok" : "warn") + '">' + esc(d.public_status_banner) + '</span>' +
        '<span class="pill info">' + esc(siteLabel) + '</span>' +
        '<span class="pill warn">AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL</span>' +
        '<span class="pill info">FIRME AI CORPORATION</span>' +
        '</div>' +
        '<h2>CAIN-42 · RECURSIVE SELF-IMPROVEMENT LAB · E148 Confirmatory Study</h2>' +
        '<p class="sub"><b>H1 (' + esc(p.H1_verdict) + '):</b> ' + esc(d.hypothesis.statement) + ' <b>Parent:</b> ' + esc(d.parent.id) + ' → <b>Successor:</b> ' + esc(d.candidate.id) + ' (autonomous <code>best_index=' + esc(d.candidate.best_index) + '</code>, ' + esc(d.candidate.proposal_origin) + ').</p>' +
        '<div class="kpis">' +
        '<div class="k"><div class="kv ' + (p.mean_diff > 0 ? "g" : "") + '">' + (p.mean_diff >= 0 ? "+" : "") + p.mean_diff.toFixed(3) + ' / 40</div><div class="kl">Verified discoveries gain (' + (p.rate_diff >= 0 ? "+" : "") + (p.rate_diff * 100).toFixed(2) + ' pp; ' + (p.g148_rate * 100).toFixed(2) + '% vs ' + (p.g147_rate * 100).toFixed(2) + '%)</div></div>' +
        '<div class="k"><div class="kv">' + p.wins + 'W / ' + p.losses + 'L / ' + p.ties + 'T</div><div class="kl">' + p.n_blocks + ' paired blocks (' + p.total_tasks + ' sealed tasks) · sign p=' + pfmt(p.exact_sign_p) + ' · perm p=' + pfmt(p.paired_permutation_p) + '</div></div>' +
        '<div class="k"><div class="kv">[' + (p.ci95_rate_t[0] * 100).toFixed(2) + ', +' + (p.ci95_rate_t[1] * 100).toFixed(2) + '] pp</div><div class="kl">95% CI · dz=' + p.cohens_dz + ' · vs 2× compute: ' + (p.vs_2x_compute_mean_diff >= 0 ? "+" : "") + p.vs_2x_compute_mean_diff.toFixed(3) + '/40</div></div>' +
        '<div class="k"><div class="kv ' + (h.non_inferiority_pass ? "g" : "") + '">' + (h.rate_diff >= 0 ? "+" : "") + (h.rate_diff * 100).toFixed(2) + ' pp</div><div class="kl">Held-out 2D threshold (' + h.total_tasks + ' tasks): ' + esc(h.verdict) + '</div></div>' +
        '<div class="k"><div class="kv ' + (r.passed ? "g" : "") + '">' + (r.passed ? "PASS" : "FAIL") + ' (' + r.wins + 'W/' + r.losses + 'L)</div><div class="kl">Fresh-seed replication (' + r.total_tasks + ' tasks, user=' + esc(r.independence_disclosure.evaluator_user) + ', sign p=' + pfmt(r.exact_sign_p) + ')</div></div>' +
        '<div class="k"><div class="kv ' + (ok ? "g" : "") + '">' + esc(d.promotion_verdict) + '</div><div class="kl">Verifier: ' + esc(d.verifier ? d.verifier.summary : "pending") + ' · Merkle ' + esc((b.merkle_root || "").slice(0, 12)) + '…</div></div>' +
        '</div>' +
        '<div class="grid">' +
        '<div class="card"><h3>Actual Source / Policy Modification (G147 → G148)</h3><pre>' + esc(d.candidate.config_diff) + '</pre><p class="note-muted">Equal compute verified (<code>32 × |H|</code>). Paired block outcomes (green = G148 win, red = loss, gray = tie):</p><div class="bars">' + bars + '</div></div>' +
        extraCard +
        '</div>' +
        '<div class="foot"><span><b>Scope:</b> ' + esc(d.scope_statement) + '</span><span><a href="' + esc(b.clawx) + '">ClawX E148 bundle</a> · <a href="' + esc(b.studio) + '">Studio mirror</a> · <a href="' + esc(b.clawx) + 'offline_verifier/verify_e148_offline.py">Offline verifier</a> · <a href="' + esc(src) + '">e148-snapshot.json</a> · Verified ' + esc(d.generated_at) + '</span></div>' +
        '</div>';
    })
    .catch(function (e) {
      el.innerHTML = '<div class="w"><p class="sub">E148 snapshot unavailable: ' + esc(e.message) + '</p></div>';
    });
})();
