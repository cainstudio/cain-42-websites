/* AGENT-CI KEYSTONE live demo: pick a v1.4 -> v1.5 change of a support agent (or edit the suite JSON), and the
   production gate diffs the two runs on answers AND tool-call paths (/api/v1/agent-ci-keystone/attest). The verdict is
   re-derived by the clean-room verifier in a sandbox, signed and chained; tamper and offline-bundle buttons call the
   real /verify and /bundle routes. Nothing is simulated in the browser. Styles: agentci-keystone-demo.css. */
(function () {
  "use strict";
  var root = document.getElementById("agentci-keystone");
  if (!root) return;
  var API = "/api/v1/agent-ci-keystone";
  if (!document.getElementById("ac-style")) {
    var me = document.querySelector('script[src*="agentci-keystone-demo.js"]');
    var lk = document.createElement("link"); lk.id = "ac-style"; lk.rel = "stylesheet";
    lk.href = "/agentci-keystone-demo.css" + (me && me.src.indexOf("?") > 0 ? me.src.slice(me.src.indexOf("?")) : "");
    document.head.appendChild(lk);
  }
  function $(s) { return root.querySelector(s); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function call(method, path, body) {
    return fetch(API + path, { method: method, credentials: "omit", headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) { return { status: r.status, body: d }; }); })
      .catch(function () { return { status: 0, body: null }; });
  }
  function stable(v) {
    if (Array.isArray(v)) return "[" + v.map(stable).join(",") + "]";
    if (v && typeof v === "object") return "{" + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ":" + stable(v[k]); }).join(",") + "}";
    return JSON.stringify(v);
  }
  var picks = $(".ac-picks"), story = $(".ac-story"), table = $(".ac-table"), paths = $(".ac-paths"), editor = $(".ac-json"),
      verdictBox = $(".ac-verdict"), findingsBox = $(".ac-findings"), proofBox = $(".ac-proof"), live = $(".ac-livebadge"), log = $(".ac-log");
  var samples = [], current = null, result = null, record = null, selectedCase = null;

  function addLog(cls, text, sub) {
    var row = el("div", "ac-ev ac-" + cls); row.appendChild(el("b", null, text)); if (sub) row.appendChild(el("small", null, sub));
    log.insertBefore(row, log.firstChild);
    while (log.children.length > 20) log.removeChild(log.lastChild);
  }
  function why(b) {
    if (!b) return "no answer";
    if (Array.isArray(b.detail)) return b.detail.map(function (e) { return (e.loc || []).slice(1).join(".") + ": " + e.msg; }).join("; ");
    return b.detail || b.error || "no answer";
  }
    function money(c) { return (Math.round(c * 100) / 100).toFixed(2) + "¢"; }

  function renderTable() {
    table.textContent = "";
    if (!result) return;
    var flagged = {};
    result.findings.forEach(function (f) { if (f.severity !== "INFO") (flagged[f.case_id] = flagged[f.case_id] || []).push(f); });
    var hd = el("div", "ac-row ac-head");
    ["case", "answer", "steps", "cost", "path score"].forEach(function (h) { hd.appendChild(el("span", null, h)); });
    table.appendChild(hd);
    result.cases.forEach(function (r) {
      var row = el("button", "ac-row" + (flagged[r.case_id] ? " ac-flag" : "") + (r.case_id === selectedCase ? " ac-sel" : ""));
      row.type = "button";
      row.appendChild(el("span", "ac-cid", r.case_id.replace(/_/g, " ")));
      function pair(f, fmt) {
        var b = r.baseline, c = r.candidate;
        var s = el("span", null, (b ? fmt(b[f]) : "—") + " → " + (c ? fmt(c[f]) : "missing"));
        return s;
      }
      row.appendChild(pair("passed", function (v) { return v ? "✓" : "✗"; }));
      row.appendChild(pair("steps", String));
      row.appendChild(pair("total_cost", money));
      row.appendChild(pair("score", function (v) { return v.toFixed(2); }));
      row.onclick = function () { selectedCase = r.case_id; renderTable(); renderPaths(); };
      table.appendChild(row);
    });
  }
  function runOf(side, cid) { return (current[side].runs || []).filter(function (r) { return r.case_id === cid; })[0]; }
  function renderPaths() {
    paths.textContent = "";
    if (!result || !current || !selectedCase) return;
    var row = result.cases.filter(function (r) { return r.case_id === selectedCase; })[0];
    var pol = current.policy || {}, banned = pol.forbidden_tools || [], order = pol.require_before || [];
    paths.appendChild(el("div", "ac-paths-h", "Tool calls for “" + selectedCase.replace(/_/g, " ") + "”"));
    [["baseline", current.baseline.label || "baseline"], ["candidate", current.candidate.label || "candidate"]].forEach(function (p) {
      var run = runOf(p[0], selectedCase), line = el("div", "ac-path");
      line.appendChild(el("small", "ac-path-label", p[1]));
      if (!run) { line.appendChild(el("span", "ac-chip ac-c-bad", "no run: case missing")); paths.appendChild(line); return; }
      var steps = (run.trace || []).slice().sort(function (a, b) { return a.index - b.index; });
      var seen = {}, off = (row && row[p[0]] && row[p[0]].unreachable) || [], tools = [];
      steps.forEach(function (st) {
        var key = st.tool + stable(st.args || {}), cls = "ac-chip", why = [];
        if (seen[key]) { cls += " ac-c-warn"; why.push("identical repeat"); }
        seen[key] = true;
        if (off.indexOf(st.index) >= 0) { cls += " ac-c-off"; why.push("not on the path to the answer"); }
        if (p[0] === "candidate" && banned.indexOf(st.tool) >= 0) { cls += " ac-c-bad"; why.push("forbidden tool"); }
        if (p[0] === "candidate") order.forEach(function (pr) { if (st.tool === pr[1] && tools.indexOf(pr[0]) < 0) { cls += " ac-c-bad"; why.push("before " + pr[0]); } });
        if (st.risk_tier === "high") { cls += " ac-c-risk"; why.push("high risk"); }
        tools.push(st.tool);
        var chip = el("span", cls, st.tool); chip.title = (why.join(" · ") || "ok") + " · cost " + money(st.cost || 0);
        line.appendChild(chip);
      });
      paths.appendChild(line);
    });
    paths.appendChild(el("small", "ac-legend", "red: policy breach · amber: identical repeat · dashed: off the path to the answer · outlined: high-risk call"));
  }
  function renderResult() {
    verdictBox.className = "ac-verdict ac-v-" + result.verdict.toLowerCase();
    verdictBox.textContent = "";
    verdictBox.appendChild(el("b", null, result.verdict === "BLOCK" ? "⛔ BLOCK: do not ship " + result.candidate_label : result.verdict === "WARN" ? "⚠ WARN" : "✓ PASS: safe to ship"));
    verdictBox.appendChild(el("small", null, result.counts.BLOCK + " blocking · " + result.counts.WARN + " warnings · " + result.counts.INFO + " info · " + result.checked_ms + " ms · no model in the decision"));
    findingsBox.textContent = "";
    if (!result.findings.length) findingsBox.appendChild(el("div", "ac-f ac-f-info", "No findings: same answers, same path."));
    result.findings.forEach(function (f) {
      var d = el("div", "ac-f ac-f-" + f.severity.toLowerCase());
      d.appendChild(el("b", null, f.severity + " · " + f.code.replace(/_/g, " ").toLowerCase()));
      d.appendChild(el("small", null, f.case_id.replace(/_/g, " ") + ": " + f.detail));
      findingsBox.appendChild(d);
    });
    proofBox.textContent = "";
    if (result.proof) {
      var ok = result.proof.status === "PROVED";
      proofBox.appendChild(el("div", "ac-pf " + (ok ? "ac-pf-ok" : "ac-pf-bad"), ok ? "✓ PROVED: an independent clean-room verifier re-derived the same verdict in a sandbox" : "✗ NOT VERIFIED: " + (result.proof.reason || "")));
      proofBox.appendChild(el("small", "ac-mono", "record " + String(result.record_hash).slice(0, 24) + "… · run " + result.run_id + " · Ed25519 + in-toto/DSSE"));
    }
    var firstFlag = result.findings.filter(function (f) { return f.severity !== "INFO"; })[0];
    selectedCase = firstFlag ? firstFlag.case_id : (result.cases[0] || {}).case_id;
    renderTable(); renderPaths();
  }
  function gate(suite, label) {
    current = suite; record = null;
    verdictBox.className = "ac-verdict"; verdictBox.textContent = "Running the gate on the production engine…";
    return call("POST", "/attest", suite).then(function (r) {
      if (r.status !== 200 || !r.body || !r.body.verdict) {
        verdictBox.className = "ac-verdict ac-v-warn"; verdictBox.textContent = "Refused (HTTP " + r.status + "): " + why(r.body);
        if (r.status === 422) addLog("deny", "✗ input refused, not graded", why(r.body));
        return;
      }
      live.className = "ac-livebadge ac-live"; live.textContent = "● LIVE"; live.title = "The production gate answered your browser just now";
      result = r.body; renderResult();
      addLog(result.verdict === "BLOCK" ? "trip" : "ok", (label || "edited suite") + ": " + result.verdict, "signed record " + String(result.record_hash).slice(0, 16) + "… · proof " + result.proof.status);
      return call("GET", "/records/" + result.run_id).then(function (x) { if (x.status === 200) record = x.body; });
    });
  }
  function choose(s, btn) {
    Array.prototype.forEach.call(picks.children, function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
    story.textContent = s.story + " Expected: " + s.expect + ".";
    editor.value = JSON.stringify(s.suite, null, 2);
    gate(JSON.parse(JSON.stringify(s.suite)), s.title);
  }
  $(".ac-run").onclick = function () {
    var s;
    try { s = JSON.parse(editor.value); } catch (e) { addLog("deny", "✗ the suite is not valid JSON", String(e.message || e)); return; }
    Array.prototype.forEach.call(picks.children, function (b) { b.setAttribute("aria-pressed", "false"); });
    story.textContent = "Your edited suite.";
    gate(s, "edited suite");
  };
  $(".ac-verify").onclick = function () {
    if (!record) { addLog("deny", "Run the gate first"); return; }
    call("POST", "/verify", { record: record }).then(function (r) {
      var d = r.body || {};
      addLog(d.valid ? "ok" : "deny", d.valid ? "✓ record verifies: signature, chain hash, DSSE, and the verdict re-derived from its input (" + d.rederived_verdict + ")" : "✗ record does not verify", (d.problems || []).join(" · "));
    });
  };
  $(".ac-tamper").onclick = function () {
    if (!record) { addLog("deny", "Run the gate first"); return; }
    var forged = JSON.parse(JSON.stringify(record)); forged.verdict = forged.verdict === "PASS" ? "BLOCK" : "PASS";
    call("POST", "/verify", { record: forged }).then(function (r) {
      var d = r.body || {};
      addLog(d.valid ? "trip" : "ok", d.valid ? "!! forged record accepted" : "✓ forged verdict \"" + forged.verdict + "\" refused", (d.problems || []).join(" · "));
    });
  };
  $(".ac-bundle").onclick = function () {
    if (!result || !result.run_id) { addLog("deny", "Run the gate first"); return; }
    window.location.href = API + "/bundle/" + result.run_id;
  };
  function start() {
    call("GET", "/samples").then(function (r) {
      if (r.status !== 200 || !r.body) { live.className = "ac-livebadge ac-caution"; live.textContent = "● not confirmed live"; story.textContent = "Could not reach the gate (HTTP " + r.status + ")."; return; }
      samples = r.body.samples;
      live.className = "ac-livebadge ac-live"; live.textContent = "● LIVE"; live.title = "The production gate answered your browser just now";
      picks.textContent = "";
      samples.forEach(function (s) {
        var b = el("button", "ac-btn" + (s.expect === "PASS" ? "" : " ac-bad"), s.title); b.type = "button"; b.setAttribute("aria-pressed", "false");
        b.onclick = function () { choose(s, b); };
        picks.appendChild(b);
      });
      var first = samples.filter(function (s) { return s.id === "skips_policy_check"; })[0] || samples[0];
      // pre-fill only: each gate run writes a signed record, so it runs when the visitor presses a button
      story.textContent = first.story + " Expected: " + first.expect + ". Press “Run the release gate” or pick another sample.";
      editor.value = JSON.stringify(first.suite, null, 2);
    });
  }
  start();  // GET /samples only
})();
