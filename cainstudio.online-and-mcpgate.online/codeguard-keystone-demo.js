/* CODEGUARD KEYSTONE live gate: every check calls the production route /api/v1/codeguard-keystone/check (deterministic,
   no model) and shows the decision, the findings, the Claude Code hook answer and the signed receipt, which the
   "Verify receipt" button re-checks on the server. Styles: codeguard-keystone-demo.css (self-hosted). */
(function () {
  "use strict";
  var root = document.getElementById("codeguard-keystone");
  if (!root) return;
  var API = "/api/v1/codeguard-keystone";
  if (!document.getElementById("cgk-style")) {
    var me = document.querySelector('script[src*="codeguard-keystone-demo.js"]');
    var lk = document.createElement("link"); lk.id = "cgk-style"; lk.rel = "stylesheet";
    lk.href = "/codeguard-keystone-demo.css" + (me && me.src.indexOf("?") > 0 ? me.src.slice(me.src.indexOf("?")) : "");
    document.head.appendChild(lk);
  }
  function $(s) { return root.querySelector(s); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function post(path, body) {
    var t0 = performance.now();
    return fetch(API + path, { method: "POST", credentials: "omit", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) { return { status: r.status, body: d, ms: performance.now() - t0 }; }); })
      .catch(function () { return { status: 0, body: null, ms: 0 }; });
  }
  var tool = $(".cgk-tool"), cmd = $(".cgk-cmd"), path = $(".cgk-path"), content = $(".cgk-content"),
      chips = $(".cgk-chips"), out = $(".cgk-out"), live = $(".cgk-livebadge"), fileRow = $(".cgk-file");
  var last = null, seq = 0, timer = null;

  function syncTool() {
    var t = tool.value, isShell = t === "Bash";
    cmd.parentNode.hidden = !isShell; fileRow.hidden = isShell;
    content.parentNode.hidden = t === "Read";
  }
  function action() {
    var a = { tool: tool.value, cwd: "/home/dev/app" };
    if (tool.value === "Bash") a.command = cmd.value;
    else { a.file_path = path.value; if (tool.value === "Edit") a.new_string = content.value; else if (tool.value === "Write") a.content = content.value; }
    return a;
  }
  function fill(a) {
    tool.value = a.tool || "Bash"; cmd.value = a.command || ""; path.value = a.file_path || "";
    content.value = a.content || a.new_string || ""; syncTool();
  }
  function load(a) { fill(a); run(); }
  function render(r) {
    out.textContent = "";
    if (r.status !== 200 || !r.body) { out.appendChild(el("div", "cgk-err", r.status === 413 ? "That action is too large to check." : "The gate answered HTTP " + r.status + ".")); return; }
    var d = r.body; last = d;
    var tone = d.decision === "DENY" ? "stop" : d.decision === "REQUIRE_APPROVAL" ? "hold" : "ok";
    var v = el("div", "cgk-verdict cgk-" + tone);
    v.appendChild(el("b", null, d.decision === "REQUIRE_APPROVAL" ? "ASK A HUMAN" : d.decision));
    v.appendChild(el("span", null, d.decision === "DENY" ? "blocked before it runs" : d.decision === "REQUIRE_APPROVAL" ? "paused for a person to approve" : (d.findings.length ? "allowed, with a warning" : "allowed")));
    v.appendChild(el("small", null, "engine " + d.checked_ms + " ms · round trip " + Math.round(r.ms) + " ms"));
    out.appendChild(v);
    var fl = el("ul", "cgk-findings");
    (d.findings || []).forEach(function (f) {
      var li = el("li", "cgk-sev-" + f.severity.toLowerCase()); li.appendChild(el("b", null, f.severity));
      li.appendChild(el("code", null, f.check)); li.appendChild(el("span", null, f.detail)); fl.appendChild(li);
    });
    if (!(d.findings || []).length) fl.appendChild(el("li", "cgk-sev-none", "No rule matched. The gate adds nothing; your own permission settings still apply."));
    out.appendChild(fl);
    var hk = el("details", "cgk-detail"); hk.appendChild(el("summary", null, "What Claude Code receives from the hook"));
    hk.appendChild(el("pre", null, d.hook_output ? JSON.stringify(d.hook_output, null, 2) : "(nothing: ALLOW never grants more than your own settings)"));
    out.appendChild(hk);
    var rc = d.receipt || {}, rd = el("div", "cgk-receipt");
    rd.appendChild(el("span", null, "Signed receipt · action sha256 " + String(rc.action_sha256 || "").slice(0, 16) + "… · Ed25519 " + String(rc.signature_b64 || "").slice(0, 16) + "…"));
    var vb = el("button", "cgk-btn", "Verify receipt"); vb.type = "button";
    var tb = el("button", "cgk-btn cgk-ghost", "Tamper + verify"); tb.type = "button";
    var vr = el("span", "cgk-vr");
    function verify(tamper) {
      var r2 = JSON.parse(JSON.stringify(rc)); if (tamper) r2.decision = r2.decision === "ALLOW" ? "DENY" : "ALLOW";
      vr.textContent = "checking…";
      post("/verify-receipt", { receipt: r2 }).then(function (x) {
        var ok = x.body && x.body.valid; vr.className = "cgk-vr " + (ok ? "cgk-vr-ok" : "cgk-vr-bad");
        vr.textContent = ok ? "✓ signature valid" : "✗ rejected" + (tamper ? " (decision was changed to " + r2.decision + ")" : "");
      });
    }
    vb.onclick = function () { verify(false); }; tb.onclick = function () { verify(true); };
    rd.appendChild(vb); rd.appendChild(tb); rd.appendChild(vr); out.appendChild(rd);
  }
  function run() {
    var my = ++seq, a = action();
    if (a.tool === "Bash" && !a.command.trim()) { out.textContent = ""; return; }
    post("/check", { action: a }).then(function (r) { if (my === seq) render(r); });
  }
  function soon() { clearTimeout(timer); timer = setTimeout(run, 280); }
  [cmd, path, content].forEach(function (x) { x.addEventListener("input", soon); });
  tool.addEventListener("change", function () { syncTool(); run(); });
  $(".cgk-run").onclick = run;
  syncTool();

  fetch(API + "/samples", { credentials: "omit", cache: "no-store" }).then(function (r) { if (!r.ok) throw r; return r.json(); }).then(function (d) {
    live.className = "cgk-livebadge cgk-live"; live.textContent = "● LIVE"; live.title = "The production gate answered your browser just now";
    (d.samples || []).forEach(function (s, i) {
      var b = el("button", "cgk-chip", s.title); b.type = "button"; b.onclick = function () { load(s.action); }; chips.appendChild(b);
      if (i === 0) { fill(s.action); out.textContent = "Press Check, pick a sample, or type a command to ask the live gate."; }
    });
  }).catch(function () { live.className = "cgk-livebadge cgk-caution"; live.textContent = "● not confirmed live"; });

  Array.prototype.forEach.call(root.querySelectorAll(".cgk-copy"), function (b) {
    b.onclick = function () {
      var t = document.getElementById(b.getAttribute("data-for")).textContent;
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy"; }, 1400); }, function () {});
    };
  });
})();
