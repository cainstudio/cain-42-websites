/* CAIN-42 E145 first-screen evidence: renders /e145-snapshot.json (the one canonical registry snapshot shared
   by clawx.click, cainstudio.online and mcpgate.online). No animation, no simulated numbers; refreshes every 2 min.
   "View i/30" is a first-party per-browser counter (localStorage, no fingerprinting) choosing which part of the
   same evidence is spotlighted; it never changes a number. */
(function () {
  var el = document.getElementById("cain-e145"); if (!el) return;
  var site = el.getAttribute("data-site") || "studio";
  var SRC = el.getAttribute("data-src") || "/e145-snapshot.json", BASE = el.getAttribute("data-base") || "";
  function e(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function cls(s) { s = String(s || ""); return s.indexOf("SUPPORTED") === 0 || s === "GENERALISES" ? "S" : (s.indexOf("CONTRA") === 0 || s.indexOf("REVERSES") === 0 ? "C" : (s === "UNDERPOWERED" ? "U" : "I")); }
  function tile(n, l) { return '<div class="t"><div class="n">' + e(n) + '</div><div class="l">' + e(l) + "</div></div>"; }
  function view() { var i = 0; try { i = (parseInt(localStorage.getItem("cain_e145_view") || "0", 10) + 1) % 30; localStorage.setItem("cain_e145_view", String(i)); } catch (x) {} return i; }
  var V = view();
  function spotlight(s) {
    var fams = Object.keys(s.families).sort();
    if (V < fams.length) {
      var f = fams[V], F = s.families[f], D = (s.family_detail || {})[f] || {};
      var P = D.primary || {}, H = D.heldout || {};
      return '<div class="spot"><b>Spotlight ' + (V + 1) + '/30 — ' + e(F.spec_family) + "</b> (<code>" + e(f) + "</code>): confirmatory <span class=\"" + cls(F.confirmatory) + '">' + e(F.confirmatory) +
        "</span> over " + e(P.n_units) + " primary units (wins " + e(P.wins) + ", losses " + e(P.losses) + ", ties " + e(P.ties) + "; mean effect " + e(P.mean_effect) + ", 95% " + e(JSON.stringify(P.ci95_normal)) +
        ", p " + e(P.p_positive) + "). Held-out cells: <span class=\"" + cls(F.heldout) + '">' + e(F.heldout) + "</span> (" + e(H.n_units) + " units, mean " + e(H.mean_effect) + ").</div>";
    }
    var k = V - fams.length, r = s.rsi_detail || {};
    var parts = [
      function () { var R1 = r.R1 || {}; return "<b>RSI lineage</b>: " + e(s.rsi.candidates_tested) + " candidates tested, " + e(s.rsi.candidates_promoted) + " promoted. Final configs vs G0 on fresh hidden tasks: " + e(R1.status) + " (" + e(R1.n_units) + " branches, mean gain " + e(R1.mean_effect) + ")."; },
      function () { var R2 = r.R2 || {}; var mw = R2.mann_whitney_adaptive_gt_fixed || {}; return "<b>Meta-RSI</b> (" + e(R2.label) + "): adaptive-improver mean gain " + e(R2.mean_gain_adaptive) + " vs fixed " + e(R2.mean_gain_fixed) + ", exact one-sided p " + e(mw.p_one_sided) + "."; },
      function () { return "<b>Negative and inconclusive findings</b>: " + e(s.findings.n_negative) + " negative, " + e(s.findings.n_inconclusive) + " inconclusive/underpowered families. They are published with the positives."; },
      function () { var R = s.replication_detail || {}; return "<b>Fresh-seed replications</b>: " + e(R.pairs) + " pairs, direction matched in " + e(R.direction_matches) + " (rate " + e(R.rate) + ")."; },
      function () { var g = s.governance || {}; return "<b>Governance</b>: " + e(g.denied_total) + " operations denied, kill switch " + e(g.kill_switch) + ", " + e(g.signed_verdicts) + " signed verdicts. Boundary: " + e(g.enforcement_boundary) + "."; },
      function () { return "<b>External benchmarks</b>: " + e(s.external_benchmarks.official_results) + " official results. ARC-AGI-3 and SWE-bench Pro BLOCKED; the others NOT TESTED. External reproductions: " + e(s.external_reproductions) + "."; },
      function () { var d = s.director || {}; return "<b>Research director</b>: " + e(d.adaptive_units_completed) + " adaptive units allocated by expected information gain; held-out share " + e(d.allocation_heldout_share) + "."; }
    ];
    return '<div class="spot">' + "Spotlight " + (V + 1) + "/30 — " + parts[k % parts.length]() + "</div>";
  }
  function famTable(s) {
    var h = "<table><tr><th>Research family</th><th>Confirmatory</th><th>Units</th><th>Effect</th><th>p</th><th>Held-out</th></tr>";
    Object.keys(s.families).sort().forEach(function (f) { var F = s.families[f];
      h += "<tr><td>" + e(F.spec_family) + "</td><td class=\"" + cls(F.confirmatory) + '">' + e(F.confirmatory) + "</td><td>" + e(F.primary_units) + "</td><td>" + e(F.mean_effect) + "</td><td>" + e(F.p_positive) + "</td><td class=\"" + cls(F.heldout) + '">' + e(F.heldout) + "</td></tr>"; });
    return h + "</table>";
  }
  function render(s) {
    var age = (Date.now() / 1000) - (s.engine.last_supervisor_tick_epoch || 0), live = age < 600;
    var x = s.experiments, b = s.evidence_bundle || {}, pub = s.publication || {};
    var h = '<div class="w"><h2>CAIN-42 is an AGI–RSI research organism · Evolution ' + e(s.current_evolution) + "</h2>";
    h += '<div><span class="b agi">AGI: ' + e(s.status.AGI) + '</span><span class="b rsi">RSI: ' + e(s.status.RSI) + '</span><span class="b ' + (live ? "live" : "stale") + '">Research engine: ' + (live ? "RUNNING" : (String(s.snapshot_kind).indexOf("FINAL") === 0 ? "CAMPAIGN COMPLETE (stopped)" : "NOT RUNNING")) + "</span><span class=\"b\">Snapshot " + e(s.generated_at) + " · seq " + e(pub.seq) + "</span></div>";
    h += '<p class="sub">One canonical snapshot for clawx.click, cainstudio.online and mcpgate.online. Constructed environments only; a large experiment count is not a measure of general intelligence.</p><div class="g">';
    h += tile(x.e145_completed_valid + " / " + s.campaign.target_units, "E145 verified experimental units / target") + tile(x.cumulative_units, "cumulative units (E141–E145)") +
      tile(s.findings.n_confirmed, "families confirmed (Holm)") + tile(s.findings.n_negative, "negative findings") + tile(s.findings.n_inconclusive, "inconclusive / underpowered") +
      tile(x.e145_open, "active + queued units") + tile(s.rsi.candidates_tested + " / " + s.rsi.candidates_promoted, "RSI candidates tested / promoted") + tile(s.external_benchmarks.official_results, "official external benchmark results");
    h += "</div>" + spotlight(s);
    if (site === "clawx") {
      h += "<details open><summary>Evidence registry</summary><p>Bundle Merkle root <code>" + e(b.merkle_root) + "</code> (" + e(b.kind) + ", " + e(b.generated_at) + "). Verdict signatures " + e(s.integrity) +
        ". Snapshot SHA-256 <code>" + e(pub.snapshot_sha256) + "</code>. <a href=\"" + e(b.clawx) + "\">Download bundle + offline verifier</a> · <a href=\"" + BASE + "/e145-snapshot.json\">snapshot JSON</a> · <a href=\"" + BASE + "/e145-publication-log.json\">signed publication log</a></p></details>";
      h += "<details><summary>Latest verified events</summary><table><tr><th>Time</th><th>Event</th><th>Family</th><th>Kind</th><th>Outcome</th></tr>";
      (s.latest_events || []).forEach(function (v) { h += "<tr><td>" + e(v.ts) + "</td><td>" + e(v.event) + "</td><td>" + e(v.family) + "</td><td>" + e(v.kind) + "</td><td>" + e(v.outcome) + "</td></tr>"; });
      h += "</table></details><details><summary>All 23 research families</summary>" + famTable(s) + "</details>";
    } else if (site === "mcpgate") {
      var g = s.governance || {}, w = g.worker_permissions || {};
      h += "<details open><summary>Governance of the research organism</summary><table><tr><th>Kill switch</th><td>" + e(g.kill_switch) + " (mode " + e(g.mode) + ")</td></tr><tr><th>Denied operations</th><td>" + e(JSON.stringify(g.denied_operations)) +
        "</td></tr><tr><th>Accepted results / signed verdicts</th><td>" + e(g.accepted_results) + " / " + e(g.signed_verdicts) + "</td></tr><tr><th>Lease recoveries</th><td>" + e(g.lease_recoveries) + "</td></tr><tr><th>Worker may</th><td>" + e((w.may || []).join("; ")) +
        "</td></tr><tr><th>Worker may not</th><td>" + e((w.may_not || []).join("; ")) + "</td></tr><tr><th>Sandbox</th><td>network " + e(w.network) + "; " + e(w.filesystem) + "; evaluator key/salt " + e(w.evaluator_key_and_salt) + "</td></tr><tr><th>Budgets</th><td>paid API $" + e(g.budgets && g.budgets.paid_api_usd) + "; max workers " + e(g.budgets && g.budgets.max_workers) +
        "</td></tr><tr><th>Drills</th><td>" + e(typeof g.drills === "string" ? g.drills : JSON.stringify(g.drills)) + "</td></tr><tr><th>Boundary</th><td>" + e(g.enforcement_boundary) + "</td></tr></table><p class=\"sub\">Registered workers and agent identities are not experiments; only evaluator-verified units are counted.</p></details>";
    } else {
      h += "<details open><summary>AGI Lab — research families (confirmatory tests, Holm-corrected)</summary>" + famTable(s) + "</details>";
      h += "<p><a href=\"" + BASE + "/labs.html\">AGI Lab</a> · <a href=\"" + BASE + "/rsi-research-lab.html\">RSI Lab</a> · <a href=\"" + e(b.studio) + "\">E145 evidence bundle + offline verifier</a> · <a href=\"" + BASE + "/e145-snapshot.json\">snapshot JSON</a></p>";
    }
    el.innerHTML = h + "</div>";
  }
  function load() { fetch(SRC, {cache: "no-store"}).then(function (r) { return r.json(); }).then(render).catch(function () {}); }
  load(); setInterval(load, 120000);
})();
