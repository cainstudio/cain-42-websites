/* SPEND GOVERNOR KEYSTONE live demo: each visitor gets a private budget tree on the production governor
   (/api/v1/governor-keystone/session) and drives a simulated agent against it: normal work, a retry storm, a loop,
   salami spending. Every charge is a real request; the tree, gauges and chart redraw from /status after each one.
   Styles: governor-keystone-demo.css (self-hosted). */
(function () {
  "use strict";
  var root = document.getElementById("governor-keystone");
  if (!root) return;
  var API = "/api/v1/governor-keystone";
  if (!document.getElementById("gk-style")) {
    var me = document.querySelector('script[src*="governor-keystone-demo.js"]');
    var lk = document.createElement("link"); lk.id = "gk-style"; lk.rel = "stylesheet";
    lk.href = "/governor-keystone-demo.css" + (me && me.src.indexOf("?") > 0 ? me.src.slice(me.src.indexOf("?")) : "");
    document.head.appendChild(lk);
  }
  function $(s) { return root.querySelector(s); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function call(method, path, body) {
    return fetch(API + path, { method: method, credentials: "omit", headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) { return { status: r.status, body: d }; }); })
      .catch(function () { return { status: 0, body: null }; });
  }
  var tree = $(".gk-tree"), log = $(".gk-log"), live = $(".gk-livebadge"), canvas = $(".gk-chart"), agentSel = $(".gk-agent");
  var ns = null, timer = null, series = [], counts = { ALLOW: 0, DENY: 0, TRIP: 0 }, lastTrip = null;

  function money(c) { return "$" + (c / 100).toFixed(2); }
  function addLog(cls, text, sub) {
    var row = el("div", "gk-ev gk-" + cls); row.appendChild(el("b", null, text)); if (sub) row.appendChild(el("small", null, sub));
    log.insertBefore(row, log.firstChild);
    while (log.children.length > 60) log.removeChild(log.lastChild);
  }
  function bar(label, val, max, cls) {
    var w = el("div", "gk-bar"); var f = el("i", cls); f.style.width = Math.min(100, max ? val / max * 100 : 0).toFixed(1) + "%"; w.appendChild(f);
    var box = el("div", "gk-barwrap"); box.appendChild(el("span", null, label)); box.appendChild(w); return box;
  }
  function draw() {
    var ctx = canvas.getContext("2d"), w = canvas.width = canvas.clientWidth * (window.devicePixelRatio || 1), h = canvas.height = 120 * (window.devicePixelRatio || 1);
    ctx.clearRect(0, 0, w, h);
    var pts = series.slice(-90), max = Math.max(60, Math.max.apply(null, pts.map(function (p) { return p.v; }).concat([0])) * 1.2);
    ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, h - 1); ctx.lineTo(w, h - 1); ctx.stroke();
    pts.forEach(function (p, i) {
      var x = i / 90 * w, bh = p.v / max * (h - 8);
      ctx.fillStyle = p.k === "TRIP" ? "#ff5c6c" : p.k === "DENY" ? "#ffb300" : "#22d3ee";
      ctx.fillRect(x, h - bh - 1, Math.max(2, w / 90 - 2), bh);
    });
  }
  function render(nodes) {
    tree.textContent = "";
    nodes.forEach(function (n) {
      var depth = n.kind === "tenant" ? 0 : n.kind === "workflow" ? 1 : 2;
      var card = el("div", "gk-node gk-d" + depth + (n.state === "TRIPPED" ? " gk-tripped" : ""));
      var hd = el("div", "gk-node-h"); hd.appendChild(el("b", null, n.id)); hd.appendChild(el("span", "gk-kind", n.kind));
      hd.appendChild(el("span", "gk-state gk-s-" + n.state.toLowerCase(), n.state === "TRIPPED" ? "⛔ BREAKER TRIPPED" : "● running"));
      card.appendChild(hd);
      card.appendChild(bar("spent " + money(n.spent_cents) + " of " + money(n.limit_cents), n.spent_cents, n.limit_cents, "gk-fill-spend"));
      if (n.rate_limit) card.appendChild(bar("rate " + money(n.rate_cents) + " of " + money(n.rate_limit) + " / " + n.rate_window_s + " s", n.rate_cents, n.rate_limit, n.rate_cents / n.rate_limit > 0.8 ? "gk-fill-hot" : "gk-fill-rate"));
      var meta = [];
      if (n.loop_max) meta.push("loop guard: " + n.loop_max + " identical calls");
      if (n.seconds_to_exhaustion != null) meta.push("at this burn rate, empty in " + (n.seconds_to_exhaustion > 3600 ? (n.seconds_to_exhaustion / 3600).toFixed(1) + " h" : Math.round(n.seconds_to_exhaustion) + " s"));
      if (n.trip_reason) meta.push("why: " + n.trip_reason);
      if (meta.length) card.appendChild(el("small", "gk-meta", meta.join(" · ")));
      tree.appendChild(card);
    });
    $(".gk-counts").textContent = "allowed " + counts.ALLOW + " · denied " + counts.DENY + " · trips " + counts.TRIP;
  }
  function refresh() { if (!ns) return Promise.resolve(); return call("GET", "/status/" + ns).then(function (r) { if (r.body && r.body.nodes) render(r.body.nodes); }); }
  function stop() { clearInterval(timer); timer = null; Array.prototype.forEach.call(root.querySelectorAll(".gk-mode"), function (b) { b.setAttribute("aria-pressed", "false"); }); }
  var MODES = {
    normal: { every: 900, cents: function () { return 6 + Math.round(Math.random() * 6); }, tool: "llm.call", args: function (i) { return { task: "doc-" + i }; }, label: "normal work" },
    storm: { every: 220, cents: function () { return 35; }, tool: "llm.call", args: function (i) { return { retry: i }; }, label: "retry storm" },
    loop: { every: 500, cents: function () { return 3; }, tool: "web.search", args: function () { return { q: "latest price of X" }; }, label: "stuck in a loop" },
    salami: { every: 150, cents: function () { return 4; }, tool: "embed", args: function (i) { return { chunk: i }; }, label: "salami spending" }
  };
  function run(mode, btn) {
    if (!ns) { start().then(function () { if (ns) run(mode, btn); }); return; }  // the private budget tree opens on first use
    stop(); btn.setAttribute("aria-pressed", "true");
    var m = MODES[mode], i = 0, agent = agentSel.value;
    addLog("info", "▶ " + agent + ": " + m.label);
    timer = setInterval(function () {
      var cents = m.cents(), my = ++i;
      call("POST", "/charge", { ns: ns, agent: agent, cents: cents, tool: m.tool, args: m.args(my) }).then(function (r) {
        var d = r.body || {}, k = d.decision || "DENY";
        counts[k] = (counts[k] || 0) + 1; series.push({ v: cents, k: k }); draw();
        if (k === "TRIP") { lastTrip = { agent: agent }; addLog("trip", "⛔ TRIPPED (" + d.cause + "): " + agent, d.detail + " · signed receipt " + String(d.receipt).slice(0, 16) + "…"); stop(); }
        else if (k === "DENY") { addLog("deny", "✗ " + money(cents) + " " + m.tool + " denied: " + d.reason, d.detail || ""); stop(); }
        else if (my % 4 === 1) addLog("ok", "✓ " + money(cents) + " " + m.tool);
        refresh();
      });
    }, m.every);
  }
  Array.prototype.forEach.call(root.querySelectorAll(".gk-mode"), function (b) { b.onclick = function () { run(b.getAttribute("data-mode"), b); }; });
  $(".gk-stop").onclick = stop;
  $(".gk-selfreset").onclick = function () {
    var agent = agentSel.value;
    var fake = btoa(JSON.stringify({ alg: "EdDSA", kid: "agent" })) + "." + btoa(JSON.stringify({ typ: "governor-reset", ns: ns, agent: agent, trip_id: "any", exp: 9999999999 })) + ".AAAA";
    call("POST", "/reset-token", { token: fake }).then(function (r) { addLog("deny", "✗ " + agent + " tries to reset its own breaker: " + ((r.body || {}).error || r.status), (r.body || {}).detail || ""); });
  };
  $(".gk-reset").onclick = function () {
    var agent = agentSel.value;
    call("POST", "/reset", { ns: ns, agent: agent }).then(function (r) {
      var d = r.body || {};
      if (r.status === 200) addLog("ok", "✓ operator reset " + agent + " (CAIN-signed, for that trip only)", "receipt " + String(d.receipt).slice(0, 16) + "…");
      else addLog("deny", "✗ reset refused: " + (d.error || r.status), d.detail || "");
      refresh();
    });
  };
  $(".gk-new").onclick = function () { start(); };
  function start() {
    stop(); series = []; counts = { ALLOW: 0, DENY: 0, TRIP: 0 }; log.textContent = ""; draw();
    return call("POST", "/session").then(function (r) {
      if (r.status !== 200 || !r.body) { live.className = "gk-livebadge gk-caution"; live.textContent = "● not confirmed live"; addLog("deny", "Could not open a demo session (HTTP " + r.status + ")"); return; }
      live.className = "gk-livebadge gk-live"; live.textContent = "● LIVE"; live.title = "The production governor answered your browser just now";
      ns = r.body.ns; refresh();
    });
  }
  window.addEventListener("resize", draw);
  draw(); addLog("info", "Pick a scenario above: your own private budget tree opens on the production governor.");
  call("GET", "/ledger/latest").then(function (r) {  // read-only liveness check
    if (r.status === 200) { live.className = "gk-livebadge gk-live"; live.textContent = "● LIVE"; live.title = "The production governor answered your browser just now"; }
    else { live.className = "gk-livebadge gk-caution"; live.textContent = "● not confirmed live"; }
  });
})();
