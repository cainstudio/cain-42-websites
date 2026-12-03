/* CAIN-42 E150 first screen + recursive lineage explorer (source: scripts/evolution150/web/e150-live.js). Renders /e150-snapshot.json only. */
(function () {
  "use strict";
  var root = document.getElementById("cain-e150");
  if (!root || root.dataset.ready) return;
  root.dataset.ready = "1";
  var BASE = root.dataset.base || "";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pct(x) { return x == null ? "—" : (100 * x).toFixed(1) + "%"; }
  function pp(x) { return x == null ? "—" : (x > 0 ? "+" : "") + (100 * x).toFixed(1) + " pts"; }
  function pv(x) { return x < 0.001 ? Number(x).toExponential(1) : Number(x).toFixed(3); }
  var LBL = { SUPPORTED: "SUPPORTED", INCONCLUSIVE: "INCONCLUSIVE", NOT_SUPPORTED: "INCONCLUSIVE", CONTRADICTED: "REJECTED" };
  function tag(v) { var c = v === "SUPPORTED" || v === "PROMOTED" || v === "PASS" ? "ok" : v === "CONTRADICTED" || v === "REJECTED" ? "bad" : "mid"; return '<span class="e150-tag ' + c + '">' + esc(LBL[v] || v) + "</span>"; }
  function lineage(s) {
    var W = 860, rowY = { C: 46, D: 116, B: 186 }, x = function (g) { return 70 + g * 190; }, out = '<svg viewBox="0 0 ' + W + ' 250" role="img" aria-label="Recursive lineage: G0 and three generations for the C, D and B chains; accepted generations solid, rejected generations dashed">';
    out += '<circle cx="' + x(0) + '" cy="116" r="22" class="n0"/><text x="' + x(0) + '" y="120" text-anchor="middle" class="nt">G0</text>';
    ["C", "D", "B"].forEach(function (arm) {
      var prevX = x(0), prevY = 116;
      s.lineage.filter(function (g) { return g.arm === arm; }).sort(function (a, b) { return a.generation - b.generation; }).forEach(function (g) {
        var cx = x(g.generation), cy = rowY[arm], acc = g.accepted;
        var diff = Object.keys(g.diff || {}).map(function (k) { return k + " " + g.diff[k][0] + "→" + g.diff[k][1]; }).join("; ");
        out += '<line x1="' + (prevX + 22) + '" y1="' + prevY + '" x2="' + (cx - 22) + '" y2="' + cy + '" class="' + (acc ? "ea" : "er") + '"/>';
        out += '<g tabindex="0"><title>' + esc(arm + g.generation + " · " + g.outcome + " · parent " + g.parent_hash + " → child " + g.child_hash + " · meta evaluations " + g.meta_used + (diff ? " · changed: " + diff : " · no change")) + "</title>" +
          '<circle cx="' + cx + '" cy="' + cy + '" r="22" class="' + (acc ? "na" : "nr") + '"/><text x="' + cx + '" y="' + (cy + 4) + '" text-anchor="middle" class="nt">' + arm + g.generation + "</text>" +
          '<text x="' + cx + '" y="' + (cy + 38) + '" text-anchor="middle" class="ns">' + esc(acc ? "accepted" : "rejected · kept parent") + "</text></g>";
        prevX = cx; prevY = cy;
      });
      out += '<text x="' + (W - 6) + '" y="' + (rowY[arm] + 4) + '" text-anchor="end" class="nl">' + { C: "C · self-improving", D: "D · cost-aware", B: "B · random search" }[arm] + "</text>";
    });
    return out + "</svg>";
  }
  fetch(BASE + "/e150-snapshot.json?t=" + Date.now(), { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (s) {
    var h = s.H1, F = s.holm_family, A = s.arms_bool, c = s.counts;
    var less = A.D3 && A.G0 ? Math.round(100 * (1 - (A.D3.discoveries / A.D3.discoveries_per_1000_research_evals) / (A.G0.discoveries / A.G0.discoveries_per_1000_research_evals))) : 0;
    var eff = A.D3 && A.G0 ? Math.round(100 * (A.D3.discoveries_per_1000_research_evals / A.G0.discoveries_per_1000_research_evals - 1)) : 0;
    function cost(a) { return A[a] && A[a].research_evals_per_discovery ? Math.round(A[a].research_evals_per_discovery).toLocaleString("en-US") : "—"; }
    root.innerHTML = '<div class="e150-w"><div class="e150-k">CAIN-42 — AGI–RSI research organism · AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL · current evolution E150</div>' +
      "<h2>E150 · CAIN changed its own research process: " + less + "% less research compute, with fewer raw discoveries (14 vs 19; 95% CI −7.2 to +0.9 points)</h2><p class=\"e150-q\">" + esc(s.question) + "</p>" +
      '<div class="e150-g">' +
      '<div class="e150-c"><small>Self-improved research process (cost-aware chain G0 → D1 → D2)</small><b>' + tag(F.H4.verdict) + " " + less + "% less compute</b><p>On " + h.n + " sealed hidden problems D3 used " + Number(A.D3 ? A.D3.discoveries : 0) + " vs " + Number(A.G0 ? A.G0.discoveries : 0) + " discoveries. The preregistered H4 rule used the point estimate (−3.1 points vs a −5 margin); the 95% CI −7.2 to +0.9 points does not exclude a larger loss. " + eff + "% more discoveries per unit of research compute, " + (A.G0.false_promotions - A.D3.false_promotions) + " fewer false promotions. The saving follows from its smaller settings (G0 always spends 1,072). Not more discoveries; not promoted.</p></div>" +
      '<div class="e150-c"><small>Primary hypothesis (quality chain C)</small><b>' + tag(h.verdict) + "</b><p>Self-improved researcher C3 found verified discoveries on " + pct(h.rate_C3) + " of " + h.n + " hidden problems vs " + pct(h.rate_G0) + " for the frozen G0 (" + pp(h.diff) + "; " + h.C3_only + " vs " + h.G0_only + " discordant; p " + pv(h.p) + ").</p></div>" +
      '<div class="e150-c"><small>Current recursive generation</small><b>' + esc(s.current_generation.C) + "</b><p>Each generation was produced by its parent improving itself. " + c.rejected_generations + " generations rejected and kept visible.</p></div>" +
      '<div class="e150-c"><small>Better at finding its own successor?</small><b>' + tag(F.HR.verdict) + "</b><p>C1 improving itself vs frozen G0 improving C1 (same budget): " + pp(F.HR.diff) + ".</p></div>" +
      '<div class="e150-c"><small>Compute-matched baseline</small><b>' + tag(F.H2.verdict) + "</b><p>C3 vs random search over researcher designs with the same budget: " + pp(F.H2.diff) + ".</p></div>" +
      '<div class="e150-c"><small>Cost per verified discovery</small><b>' + cost("C3") + " vs " + cost("G0") + "</b><p>Research task-evaluations per discovery, C3 vs G0. Cost-aware D3: " + cost("D3") + " (" + esc((LBL[F.H4.verdict] || F.H4.verdict).toLowerCase()) + ").</p></div>" +
      '<div class="e150-c"><small>Generalization (unseen task families)</small><b>' + tag(F.H8.verdict) + "</b><p>Transfer " + pp(F.H8.diff) + "; later generation vs parent " + esc((LBL[F.H3a.verdict] || F.H3a.verdict).toLowerCase()) + " / " + esc((LBL[F.H3b.verdict] || F.H3b.verdict).toLowerCase()) + ". External benchmarks blocked.</p></div>" +
      '<div class="e150-c"><small>Replication (separate host)</small><b>' + tag(s.H5_replication.verdict) + "</b><p>" + pct(s.H5_replication.rate_a) + " vs " + pct(s.H5_replication.rate_b) + " on " + s.H5_replication.n + " fresh problems.</p></div>" +
      '<div class="e150-c"><small>Promotion decision</small><b>' + tag(s.promotion) + "</b><p>" + esc(Object.keys(s.gates_tally).map(function (k) { return s.gates_tally[k] + " " + k.toLowerCase().replace("fail", "not met"); }).join(" · ")) + " of 24 gates.</p></div></div>" +
      '<div class="e150-cnt"><span><b>' + c.verified_experiments.toLocaleString("en-US") + "</b> verified experiments</span><span><b>" + c.hidden_research_problems + "</b> hidden research problems</span><span><b>" + c.verified_discoveries_all_arms + "</b> verified discoveries (all arms)</span><span><b>" + c.rejected_generations + "</b> rejected generations</span><span><b>" + c.inconclusive_hypotheses + "</b> inconclusive hypotheses</span><span>Independence: " + esc(s.independence) + "</span></div>" +
      '<div class="e150-lin"><div class="e150-cap">Recursive lineage — hover or focus a node for its parent/child hashes and the exact change</div>' + lineage(s) + "</div>" +
      '<div class="e150-f">Signed bundle: <a href="' + esc(s.bundle.clawx) + '">clawx.click</a> · <a href="' + esc(s.bundle.studio) + '">cainstudio.online</a> · Merkle <code>' + esc(s.merkle_root.slice(0, 16)) + "…</code> · offline: <code>" + esc(s.bundle.verify) + '</code> · <a href="' + BASE + '/e150-snapshot.json">snapshot</a> · Historical corrections carried forward: ' + s.historical_disclosures.length + "</div></div>";
  }).catch(function () { root.innerHTML = '<div class="e150-w"><div class="e150-k">CAIN-42 · E150</div><p>The E150 snapshot is unavailable: <a href="' + BASE + '/e150-snapshot.json">e150-snapshot.json</a></p></div>'; });
})();
