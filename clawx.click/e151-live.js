/* CAIN-42 E151 block (source: scripts/evolution151/web/e151-live.js). Renders ONLY /e151-snapshot.json and files
   from the signed public bundle (candidates_public.jsonl, MERKLE_ROOT.txt, MANIFEST.json). No number is written here. */
(function () {
  "use strict";
  var root = document.getElementById("cain-e151"); if (!root || root.dataset.ready) return; root.dataset.ready = "1";
  var BASE = root.dataset.base || "", BUNDLE = root.dataset.bundle || "";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function get(u, txt) { return fetch(u + (u.indexOf("?") < 0 ? "?" : "&") + "t=" + Date.now(), { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(r.status); return txt ? r.text() : r.json(); }); }
  function pct(x) { return x == null ? "—" : (x * 100).toFixed(1) + "%"; }
  function tag(v) { var c = /SUPPORTED$|PASS|PROMOTED$/.test(v) && !/NOT_/.test(v) ? "g" : /NOT_TESTABLE|UNRESOLVED|BLOCKED/.test(v) ? "m" : "r"; return '<span class="e151-t ' + c + '">' + esc(v) + "</span>"; }
  function hex(b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }
  var S = null, CANDS = null, st = { arm: "ALL", gen: "ALL", cls: "ALL", sel: null };

  function card(k, v, sub) { return '<div class="e151-c"><small>' + esc(k) + "</small><b>" + v + "</b>" + (sub ? "<p>" + sub + "</p>" : "") + "</div>"; }
  function render(merkle) {
    var H = S.hypotheses, D = S.development, C = S.confirmation_summary, acc = D.accepted_generations, rej = D.rejected_generations;
    var lin = S.lineage || [], lastAcc = lin.filter(function (d) { return d.accepted; }).slice(-1)[0];
    var A = C.A ? C.A.bool : null, Df = C.D_final ? C.D_final.bool : null, Ef = C.E_final ? C.E_final.bool : null;
    var cpd = function (x) { return x && x.discoveries ? Math.round(x.research_used / x.discoveries).toLocaleString() : "—"; };
    var ret = H.H4_D_final || {}, h1 = H.H1 || {}, h2 = H.H2 || {}, h5 = H.H5 || {};
    root.innerHTML = '<div class="e151-w"><div class="e151-k">CAIN-42 is an AGI–RSI superorganism · <b>CURRENT EVOLUTION: E151</b> · AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL</div>' +
      '<h2>E151 · The self-writing research organism: CAIN-42 writes and tests the source code of its own research procedure</h2>' +
      '<p class="e151-q">' + esc(S.question) + " Promotion: " + tag(S.promotion) + ". Preregistered <code>" + esc(S.preregistration_hash.slice(0, 16)) + "…</code> before any run.</p>" +
      '<div class="e151-g">' +
      card("Latest accepted research-code change", lastAcc ? esc(lastAcc.arm + lastAcc.generation) : "none accepted", lastAcc ? "child " + esc(String(lastAcc.child_sha256).slice(0, 12)) + "… · changed " + esc((lastAcc.functions_changed_vs_parent || []).join(", ") || "—") + " · selection " + lastAcc.selection.a_only + " vs " + lastAcc.selection.b_only + " problems" : "every generation was rejected and kept its parent") +
      card("Current generation", "D: " + esc(D.final_parent.D) + " · E: " + esc(D.final_parent.E), "accepted D " + esc(JSON.stringify(acc.D)) + " · E " + esc(JSON.stringify(acc.E)) + "<br>rejected D " + esc(JSON.stringify(rej.D)) + " · E " + esc(JSON.stringify(rej.E))) +
      card("Code proposals written by the model", (D.proposals_ok || 0).toLocaleString(), "of " + D.proposals_requested + " requested · classes " + esc(Object.keys(D.behaviour_classes).map(function (k) { return k + " " + D.behaviour_classes[k]; }).join(", "))) +
      card("Verified discoveries (400 sealed problems)", "G0 " + (A ? A.discoveries : "—") + " · D " + (Df ? Df.discoveries : "—") + " · E " + (Ef ? Ef.discoveries : "—"), "H1 code-level vs G0 " + tag(h1.verdict || "—") + (h1.p_a_better != null ? " p " + Number(h1.p_a_better).toPrecision(3) : "")) +
      card("Capability retention · new capability gain", ret.retention != null ? pct(ret.retention) : "—", "lost " + (ret.lost != null ? ret.lost : "—") + " · gained " + (ret.gained != null ? ret.gained : "—") + " · " + tag(ret.verdict || "—")) +
      card("Cost per verified discovery (task-evaluations)", "G0 " + cpd(A) + " · D " + cpd(Df), "cost-aware H8 " + tag((H.H8 || {}).verdict || "—")) +
      card("Memory on vs memory off", "E " + (Ef ? Ef.discoveries : "—") + " vs D " + (Df ? Df.discoveries : "—"), "H2 " + tag(h2.verdict || "—")) +
      card("Fresh-seed replication (160 new problems)", tag(h5.verdict || "—"), esc(JSON.stringify(S.replication_summary))) +
      card("Model spend", "$" + Number(D.api.usd).toFixed(2), D.api.calls + " calls · " + esc(D.api.models.join(", ")) + " · " + (D.api.input_tokens + D.api.output_tokens).toLocaleString() + " tokens") +
      card("External benchmarks", "BLOCKED", esc(S.external_benchmarks)) +
      card("Independence", "same host", esc(S.independence)) +
      card("Latest evidence root", "<code>" + esc((merkle || "").slice(0, 16)) + "…</code>", '<a href="' + esc(BUNDLE) + '">signed bundle</a> · <a href="' + esc(BUNDLE) + 'MANIFEST.json">manifest</a> · <code>' + esc(S.bundle.verify) + "</code>") +
      "</div>" + hypTable() + '<div class="e151-lin"></div><div class="e151-cb"></div>' +
      '<p class="e151-f">' + esc(S.source_publication) + ". Constructed research problems; same team wrote the engine, evaluator and verifier; 0 outside reviewers. AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL.</p></div>";
    lineage(); browser();
  }
  function hypTable() {
    var H = S.hypotheses, rows = Object.keys(H).sort(function (a, b) { return parseInt(a.slice(1)) - parseInt(b.slice(1)) || a.localeCompare(b); });
    return '<details class="e151-d" open><summary>All preregistered hypotheses (' + rows.length + ")</summary><table><tr><th>Test</th><th>Verdict</th><th>Detail</th></tr>" +
      rows.map(function (k) { var h = H[k]; return "<tr><td>" + esc(k) + "</td><td>" + tag(h.verdict) + "</td><td>" + esc(h.why || (h.a_only != null ? h.a_only + " vs " + h.b_only + " discordant problems, rate diff " + h.rate_diff + (h.p_a_better != null ? ", p " + Number(h.p_a_better).toPrecision(3) : "") + (h.holm_p != null ? ", Holm " + Number(h.holm_p).toPrecision(3) : "") : (h.retention != null ? "retention " + pct(h.retention) + ", lost " + h.lost + ", gained " + h.gained : ""))) + "</td></tr>"; }).join("") + "</table></details>";
  }
  function lineage() {
    var box = root.querySelector(".e151-lin"), lin = S.lineage || [];
    var arms = ["D", "E"].map(function (a) {
      var gens = lin.filter(function (d) { return d.arm === a; });
      return '<div class="e151-arm"><b>Arm ' + a + (a === "E" ? " (with self-improvement memory)" : " (no memory)") + '</b><div class="e151-chain"><span class="e151-n g0">G0<small>frozen E150</small></span>' +
        gens.map(function (d) { var s = d.selection || {}; return '<span class="e151-arr">→</span><button type="button" class="e151-n ' + (d.accepted ? "acc" : "rej") + '" data-a="' + a + '" data-g="' + d.generation + '">G' + d.generation + "<small>" + (d.accepted ? "ACCEPTED" : "rejected · parent kept") + "</small><small>sel " + (s.a_only != null ? s.a_only + "/" + s.b_only : "—") + "</small></button>"; }).join("") + "</div></div>";
    }).join("");
    box.innerHTML = '<h3>Recursive lineage explorer</h3><p class="e151-x">Each generation is a code-writing attempt on its actual parent. Rejected generations keep the parent\'s source (same SHA-256). Click a generation to inspect it.</p>' + arms + '<div class="e151-det"></div>';
    [].forEach.call(box.querySelectorAll("button.e151-n"), function (b) { b.addEventListener("click", function () {
      var d = lin.filter(function (x) { return x.arm === b.dataset.a && String(x.generation) === b.dataset.g; })[0]; st.arm = d.arm; st.gen = String(d.generation); st.sel = d.champion;
      box.querySelector(".e151-det").innerHTML = "<pre>" + esc(JSON.stringify(d, null, 1)) + "</pre>"; browser();
    }); });
  }
  function browser() {
    var box = root.querySelector(".e151-cb"); if (!box) return;
    if (!CANDS) { box.innerHTML = '<p class="e151-x">Loading every code proposal from the signed bundle…</p>'; return; }
    var xs = CANDS.filter(function (c) { return (st.arm === "ALL" || c.arm === st.arm) && (st.gen === "ALL" || String(c.generation) === st.gen) && (st.cls === "ALL" || c.behaviour_class === st.cls); });
    var classes = ["ALL"].concat(Object.keys(CANDS.reduce(function (o, c) { o[c.behaviour_class] = 1; return o; }, {})).sort());
    var opt = function (n, vals, cur) { return '<label>' + n + ' <select data-k="' + n + '">' + vals.map(function (v) { return "<option" + (String(v) === cur ? " selected" : "") + ">" + esc(v) + "</option>"; }).join("") + "</select></label>"; };
    var gens = ["ALL"].concat(Object.keys(CANDS.reduce(function (o, c) { o[c.generation] = 1; return o; }, {})).sort());
    box.innerHTML = '<h3>Every code proposal (' + CANDS.length + ')</h3><div class="e151-ctl">' + opt("arm", ["ALL", "D", "E"], st.arm) + opt("gen", gens, st.gen) + opt("class", classes, st.cls) + "<span>" + xs.length + " shown</span></div>" +
      '<div class="e151-list">' + xs.map(function (c) { return '<button type="button" class="e151-p ' + (c.promotion_decision === "ACCEPTED" ? "acc" : "") + (st.sel === c.id ? " on" : "") + '" data-id="' + esc(c.id) + '"><b>' + esc(c.id) + "</b> " + esc(c.behaviour_class) + " · " + esc(c.promotion_decision) + "<small>" + esc(c.focus) + " · " + c.diff_lines + " changed lines · stage 1 " + (c.stage1 ? c.stage1.discoveries + " disc" : "—") + "</small></button>"; }).join("") + '</div><div class="e151-pd"></div>';
    [].forEach.call(box.querySelectorAll("select"), function (s) { s.addEventListener("change", function () { var k = s.dataset.k; st[k === "class" ? "cls" : k] = s.value; browser(); }); });
    [].forEach.call(box.querySelectorAll(".e151-p"), function (b) { b.addEventListener("click", function () { st.sel = b.dataset.id; show(); [].forEach.call(box.querySelectorAll(".e151-p"), function (x) { x.classList.toggle("on", x === b); }); }); });
    show();
  }
  function show() {
    var box = root.querySelector(".e151-pd"), c = CANDS && CANDS.filter(function (x) { return x.id === st.sel; })[0]; if (!box) return;
    if (!c) { box.innerHTML = '<p class="e151-x">Pick a proposal to see what the model tried, what it predicted, and what the evaluator measured.</p>'; return; }
    box.innerHTML = "<h4>" + esc(c.id) + "</h4><p><b>Focus</b> " + esc(c.focus) + " · <b>class</b> " + esc(c.behaviour_class) + " · <b>decision</b> " + esc(c.promotion_decision) + "</p>" +
      "<p><b>Model's rationale.</b> " + esc(c.rationale) + "</p><p><b>Predicted.</b> " + esc(c.predicted_effect) + " (p success " + esc(c.predicted_success_probability) + ")</p>" +
      "<p><b>Code.</b> parent <code>" + esc(String(c.parent_sha256).slice(0, 12)) + "…</code> → child <code>" + esc(String(c.child_sha256).slice(0, 12)) + "…</code> · " + c.diff_lines + " lines · functions changed " + esc((c.functions_changed || []).join(", ") || "—") + (c.functions_added && c.functions_added.length ? " · added " + esc(c.functions_added.join(", ")) : "") + "</p>" +
      "<p><b>Measured.</b> " + esc(JSON.stringify({ stage1: c.stage1 && { n: c.stage1.n, discoveries: c.stage1.discoveries, false_promotions: c.stage1.false_promotions }, stage2: c.stage2 && { n: c.stage2.n, discoveries: c.stage2.discoveries }, selection: c.selection && { child_only: c.selection.a_only, parent_only: c.selection.b_only, p: c.selection.p_a_better, retention: c.selection.retention } })) + "</p>" +
      (c.security_review && !c.security_review.ok ? "<p><b>Refused by security review:</b> " + esc(c.security_review.findings.join("; ")) + "</p>" : "") +
      '<p class="e151-x">Source bytes are not published (owner directive); the SHA-256 commitments above bind the private record.</p>';
  }
  get(BASE + "/e151-snapshot.json").then(function (s) { S = s; return get(BUNDLE + "MERKLE_ROOT.txt", true).catch(function () { return ""; }); })
    .then(function (m) { render(m.trim()); return get(BUNDLE + "development/candidates_public.jsonl", true); })
    .then(function (t) { CANDS = t.split("\n").filter(Boolean).map(JSON.parse); browser(); })
    .catch(function (e) { if (!S) root.innerHTML = '<div class="e151-w"><p>E151 snapshot unavailable (' + esc(e.message) + ').</p></div>'; });
})();
