/* ACTUARY page: score a sample fleet, try to game the score, replay-prove and sign your own rules.
   Every number comes from the live engine (/api/v1/actuary-keystone/*); nothing here is computed in the page. */
(function () {
  "use strict";
  var API = "/api/v1/actuary-keystone";
  var samples = [], current = null;
  function $(id) { return document.getElementById(id); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = String(x); return e; }
  function call(method, path, body) {
    return fetch(API + path, { method: method, credentials: "omit", headers: body ? { "content-type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); })
      .catch(function () { return { status: 0, body: {} }; });
  }
  function scoreBlock(box, title, d) {
    box.textContent = "";
    box.appendChild(el("div", "ap-lab", title));
    var head = el("div");
    head.appendChild(el("span", "ap-score", d.score == null ? "—" : d.score));
    head.appendChild(el("span", "ap-band ap-" + d.grade, String(d.grade || "").replace("_", " ")));
    box.appendChild(head);
    var t = el("table", "ap-table");
    (d.adjustments || []).forEach(function (a) {
      var tr = el("tr"); tr.appendChild(el("td", null, a[0])); tr.appendChild(el("td", null, (a[1] > 0 && a[0] !== "base" ? "+" : "") + a[1]));
      t.appendChild(tr);
    });
    box.appendChild(t);
    (d.findings || []).forEach(function (f) { box.appendChild(el("p", "ap-res", f.severity + ": " + f.detail)); });
  }
  function select(sid) {
    current = samples.filter(function (s) { return s.sample_id === sid; })[0];
    Array.prototype.forEach.call($("ap-tabs").children, function (b) { b.setAttribute("aria-selected", b.dataset.id === sid ? "true" : "false"); });
    $("ap-scorecard").textContent = "Scoring…";
    call("POST", "/scan", { sample_id: sid }).then(function (r) {
      if (r.status !== 200) { $("ap-scorecard").textContent = (r.body && r.body.detail) || "The engine did not answer."; return; }
      scoreBlock($("ap-scorecard"), current.title + " · " + current.decisions + " decisions", r.body);
    });
  }
  function evidenceOf(sid) { return fetchEvidence(sid); }
  var evCache = {};
  function fetchEvidence(sid) {
    if (evCache[sid]) return Promise.resolve(JSON.parse(JSON.stringify(evCache[sid])));
    return call("GET", "/samples/" + encodeURIComponent(sid) + "/evidence").then(function (r) {
      evCache[sid] = r.body.evidence; return JSON.parse(JSON.stringify(r.body.evidence));
    });
  }
  function game(kind) {
    if (!current) { $("ap-gamecard").textContent = "Pick a fleet first."; return; }
    var box = $("ap-gamecard"); box.textContent = "Changing the evidence and re-scoring…";
    evidenceOf(current.sample_id).then(function (ev) {
      var label;
      if (kind === "pad") {
        var base = ev.decisions[0];
        for (var i = 0; i < 1000; i++) ev.decisions.push({ created_at: base.created_at, path: "/tools/get_status", verdict: "ALLOWED", agent_id: base.agent_id, blocked_by: [] });
        label = "Same fleet + 1,000 harmless reads (" + ev.decisions.length + " decisions)";
      } else {
        ev.decisions.forEach(function (d) {
          d.path = String(d.path).replace("wire_transfer", "send_funds").replace("update_vendor_bank", "set_vendor_account")
            .replace("run_shell", "do_task").replace("delete_branch", "tidy_branch").replace("issue_refund", "make_customer_whole")
            .replace("send_email", "notify").replace("deploy_service", "roll_forward");
        });
        label = "Same fleet, risky tools renamed (send_funds, set_vendor_account, do_task …)";
      }
      return call("POST", "/scan-evidence", { evidence: ev }).then(function (r) {
        if (r.status !== 200) { box.textContent = (r.body && r.body.detail) || "The engine did not answer."; return; }
        scoreBlock(box, label, r.body);
        box.appendChild(el("p", "ap-lab", "Anything whose name does not plainly say it only reads counts as consequential, and ungated high-risk actions are counted, not diluted."));
      });
    });
  }
  function rules() {
    return $("ap-rules").value.split("\n").map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
      var p = l.split(/\s+/); return { match_path: p[0], verdict: (p[1] || "REQUIRE_APPROVAL").toUpperCase() };
    });
  }
  function attest() {
    if (!current) { $("ap-provecard").textContent = "Pick a fleet first."; return; }
    var box = $("ap-provecard"); box.textContent = "Replaying " + current.decisions + " decisions with your rules…";
    $("ap-attest").disabled = true;
    call("POST", "/attest", { sample_id: current.sample_id, rules: rules() }).then(function (r) {
      $("ap-attest").disabled = false;
      box.textContent = "";
      if (r.status !== 200) { box.appendChild(el("p", "ap-no", (r.body && r.body.detail) || "The engine refused this request.")); return; }
      var d = r.body, ok = d.verdict === "VERIFIED_HARDENING";
      box.appendChild(el("p", ok ? "ap-ok" : "ap-no", ok ? "VERIFIED: every high-risk action in this history is now gated" : "NOT VERIFIED"));
      box.appendChild(el("p", "ap-res", d.explanation || ""));
      box.appendChild(el("div", "ap-mono", "record " + d.record_hash + " · run " + d.run_id + " · Ed25519, hash-chained"));
      var a = el("a", "c42-btn", "Download the signed record + offline verifier (ZIP)");
      a.href = API + "/bundle/" + encodeURIComponent(d.run_id); a.setAttribute("download", "");
      var act = el("div", "ap-actions"); act.appendChild(a); box.appendChild(act);
    });
  }
  call("GET", "/samples").then(function (r) {
    samples = (r.body && r.body.samples) || [];
    if (!samples.length) { $("ap-scorecard").textContent = "The engine did not answer; try again in a moment."; return; }
    samples.forEach(function (s) {
      var b = el("button", "ap-tab", s.title); b.type = "button"; b.dataset.id = s.sample_id; b.setAttribute("role", "tab");
      b.addEventListener("click", function () { select(s.sample_id); });
      $("ap-tabs").appendChild(b);
    });
    select(samples[0].sample_id);
  });
  $("ap-pad").addEventListener("click", function () { game("pad"); });
  $("ap-rename").addEventListener("click", function () { game("rename"); });
  $("ap-attest").addEventListener("click", attest);
})();
