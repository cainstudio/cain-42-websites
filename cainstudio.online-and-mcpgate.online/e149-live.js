/* CAIN-42 E149 first-screen block (source: scripts/evolution149/web/e149-live.js). Renders /e149-snapshot.json only. */
(function () {
  "use strict";
  var root = document.getElementById("cain-e149");
  if (!root || root.dataset.ready) return;
  root.dataset.ready = "1";
  var BASE = root.dataset.base || "";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function f(x, d) { return (x > 0 ? "+" : "") + Number(x).toFixed(d == null ? 2 : d); }
  function p(x) { return x < 0.001 ? Number(x).toExponential(1) : Number(x).toFixed(3); }
  var HUMAN = { REPLICATION_SUPPORTED: "Replicated", REPLICATION_NOT_SUPPORTED: "Did not replicate", REPLICATION_INCONCLUSIVE: "Inconclusive", REPLICATION_INVALID: "Invalid run" };
  fetch(BASE + "/e149-snapshot.json?t=" + Date.now(), { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (s) {
    var a = s.track_a, d = s.track_d, L = s.labels;
    root.innerHTML = '<div class="e149-w"><div class="e149-k">CAIN-42 · RSI research lab · Evolution E149 · ' + esc(s.status.AGI === "NOT ESTABLISHED" ? "AGI: NOT ESTABLISHED" : "") + " · RSI: " + esc(s.status.RSI) + "</div>" +
      "<h2>E149 · " + esc(HUMAN[a.verdict] || a.verdict) + ": E148's self-generated improvement re-tested on " + Number(a.tasks).toLocaleString("en-US") + " new tasks on a separate host</h2>" +
      '<p class="e149-q">' + esc(s.testing) + "</p>" +
      '<div class="e149-g">' +
      '<div class="e149-c"><small>Did the E148 candidate replicate?</small><b>' + esc(a.verdict) + "</b><p>" + f(a.mean_diff) + " verified discoveries per 40-task block, 95% CI [" + f(a.ci95[0]) + ", " + f(a.ci95[1]) + "], " + a.wins + " wins / " + a.losses + " losses / " + a.ties + " ties over " + a.K + " paired blocks; sign test p " + p(a.sign_p) + ".</p></div>" +
      '<div class="e149-c"><small>At what cost?</small><b>' + (a.cost_aware_reward_holm_p < 0.05 && a.cost_aware_reward_diff < 0 ? "Less efficient" : "Not significantly less efficient") + "</b><p>Queries " + Number(a.queries.parent).toLocaleString("en-US") + " → " + Number(a.queries.candidate).toLocaleString("en-US") + ". Cost-aware reward " + f(a.cost_aware_reward_diff, 4) + " (Holm p " + p(a.cost_aware_reward_holm_p) + ").</p></div>" +
      '<div class="e149-c"><small>Why does it win?</small><b>' + esc(d.verdict) + "</b><p>Stopping change alone " + f(d.contrasts.p_stop.mean) + ", tempering alone " + f(d.contrasts.p_temper.mean) + ", both " + f(d.contrasts.p_both.mean) + " per block.</p></div>" +
      '<div class="e149-c"><small>Unfamiliar domain</small><b>' + esc(a.held_out.verdict) + "</b><p>" + f(a.held_out.mean_diff) + " per block, CI [" + f(a.held_out.ci95[0]) + ", " + f(a.held_out.ci95[1]) + "] (same thr family as E148).</p></div>" +
      '<div class="e149-c"><small>Did the improvement process improve?</small><b>Not tested in E149</b><p>' + esc(s.track_b) + "</p></div>" +
      '<div class="e149-c"><small>Promotion decision</small><b>' + esc(s.promotion) + "</b><p>" + esc(s.e148_record) + ".</p></div></div>" +
      '<div class="e149-l"><span>Scientific: <b>' + esc(L.scientific) + "</b></span><span>Engineering: <b>" + esc(L.engineering) + "</b></span><span>Operational: <b>" + esc(L.operational) + "</b></span><span>Independence: <b>" + esc(L.independence) + "</b></span><span>Promotion: <b>" + esc(L.promotion) + "</b></span></div>" +
      '<div class="e149-f">Signed bundle: <a href="' + esc(s.bundle.clawx) + '">clawx.click</a> · <a href="' + esc(s.bundle.studio) + '">cainstudio.online</a> · Merkle <code>' + esc(s.merkle_root.slice(0, 16)) + "…</code> · Verify: <code>" + esc(s.bundle.verify) + "</code> · " + esc(s.reproduce) + ' · <a href="' + BASE + '/e149-snapshot.json">snapshot JSON</a></div></div>';
  }).catch(function () { root.innerHTML = '<div class="e149-w"><div class="e149-k">CAIN-42 · E149</div><p>The E149 snapshot is unavailable right now: <a href="' + BASE + '/e149-snapshot.json">e149-snapshot.json</a></p></div>'; });
})();
