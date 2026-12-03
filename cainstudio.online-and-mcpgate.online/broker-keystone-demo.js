/* BROKER KEYSTONE live demo: mints a real CAIN Action Credential (/api/v1/broker-keystone/mint), decodes it, counts
   down its life, and spends it against the demo downstream API, then replays it, changes the body, changes the
   path, delegates a narrower child and tries to widen it. Every step is a real request; the timeline shows the
   HTTP status and the API's own answer. Styles: broker-keystone-demo.css (self-hosted). */
(function () {
  "use strict";
  var root = document.getElementById("broker-keystone");
  if (!root) return;
  var API = "/api/v1/broker-keystone";
  if (!document.getElementById("bk-style")) {
    var me = document.querySelector('script[src*="broker-keystone-demo.js"]');
    var lk = document.createElement("link"); lk.id = "bk-style"; lk.rel = "stylesheet";
    lk.href = "/broker-keystone-demo.css" + (me && me.src.indexOf("?") > 0 ? me.src.slice(me.src.indexOf("?")) : "");
    document.head.appendChild(lk);
  }
  function $(s) { return root.querySelector(s); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function req(method, path, body, headers) {
    var t0 = performance.now(), h = headers || {};
    if (body != null && !h["content-type"]) h["content-type"] = "application/json";
    return fetch(API + path, { method: method, credentials: "omit", headers: h, body: body == null || method === "GET" ? undefined : body })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) { return { status: r.status, body: d, ms: performance.now() - t0 }; }); })
      .catch(function () { return { status: 0, body: null, ms: 0 }; });
  }
  function b64d(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; try { return decodeURIComponent(escape(atob(s))); } catch (e) { return atob(s); } }
  var agent = $(".bk-agent"), method = $(".bk-method"), path = $(".bk-path"), body = $(".bk-body"), chips = $(".bk-chips"),
      tokBox = $(".bk-token"), steps = $(".bk-steps"), log = $(".bk-log"), live = $(".bk-livebadge"), timer = null, cur = null;

  function addLog(label, r, expect) {
    var d = r.body || {}, ok = r.status >= 200 && r.status < 300 && !d.error;
    var good = expect === "ok" ? ok : !ok;
    var row = el("div", "bk-ev " + (ok ? "bk-ev-ok" : "bk-ev-no"));
    row.appendChild(el("b", null, (good ? "✓ " : "✗ ") + label));
    row.appendChild(el("span", "bk-code", "HTTP " + r.status + (d.error ? " · " + d.error : d.decision ? " · " + d.decision : "") + " · " + Math.round(r.ms) + " ms"));
    var detail = d.detail || d.reason || (d.result ? JSON.stringify(d.result) : "");
    if (detail) row.appendChild(el("small", null, String(detail)));
    log.insertBefore(row, log.firstChild);
  }
  function showToken(m, label) {
    clearInterval(timer); tokBox.textContent = "";
    if (!m.token) { tokBox.appendChild(el("div", "bk-none", "No credential. " + (m.reason || ""))); steps.hidden = true; return; }
    var parts = m.token.split("."), claims = JSON.parse(b64d(parts[1]));
    var head = el("div", "bk-tok-h"); head.appendChild(el("b", null, label || "CAIN Action Credential"));
    var cd = el("span", "bk-cd"); head.appendChild(cd); tokBox.appendChild(head);
    var raw = el("div", "bk-raw");
    [["bk-p0", parts[0]], ["bk-p1", parts[1]], ["bk-p2", parts[2]]].forEach(function (p, i) { if (i) raw.appendChild(document.createTextNode(".")); raw.appendChild(el("span", p[0], p[1])); });
    tokBox.appendChild(raw);
    var a = claims.act || {}, grid = el("dl", "bk-claims");
    [["agent (sub)", claims.sub], ["audience", claims.aud], ["action", a.method + " " + a.path], ["body sha256", String(a.body_sha256).slice(0, 24) + "…"],
     ["jti (single use)", claims.jti], ["parent", claims.parent_jti || "none"], ["signed with", JSON.parse(b64d(parts[0])).alg + " · kid " + JSON.parse(b64d(parts[0])).kid]].forEach(function (kv) {
      grid.appendChild(el("dt", null, kv[0])); grid.appendChild(el("dd", null, kv[1]));
    });
    tokBox.appendChild(grid);
    function tick() {
      var left = claims.exp - Math.floor(Date.now() / 1000);
      cd.textContent = left > 0 ? "expires in " + left + " s" : "expired";
      cd.className = "bk-cd" + (left <= 10 ? " bk-cd-low" : "");
      if (left <= 0) clearInterval(timer);
    }
    tick(); timer = setInterval(tick, 1000);
    steps.hidden = false;
  }
  function apiPath() { return path.value.trim() || "/"; }
  function callApi(token, m, p, b) {
    return req(m, "/demo-api" + p, m === "GET" || m === "DELETE" ? null : b, { authorization: "CAIN-Action " + token, "content-type": "application/json" });
  }
  function doMint() {
    log.textContent = "";
    req("POST", "/mint", JSON.stringify({ agent: agent.value.trim(), method: method.value, path: apiPath(), body: body.value })).then(function (r) {
      var d = r.body || {};
      addLog("Ask CAIN for a credential: " + method.value + " " + apiPath(), r, d.decision === "ALLOW" ? "ok" : "no");
      cur = d.token ? { token: d.token, method: method.value, path: d.claims.act.path, body: body.value } : null;
      showToken(d);
    });
  }
  $(".bk-mint").onclick = doMint;
  $(".bk-use").onclick = function () { if (cur) callApi(cur.token, cur.method, cur.path, cur.body).then(function (r) { addLog("Call the API with it", r, "ok"); }); };
  $(".bk-replay").onclick = function () { if (cur) callApi(cur.token, cur.method, cur.path, cur.body).then(function (r) { addLog("Replay the same credential", r, "no"); }); };
  $(".bk-tamper").onclick = function () {
    if (!cur) return;
    var b = /"amount_cents":\d+/.test(cur.body) ? cur.body.replace(/("amount_cents":)(\d+)/, function (_, k, n) { return k + String(+n * 100); })
      : cur.body ? cur.body + " " : '{"injected":true}';
    var m = cur.method === "GET" || cur.method === "DELETE" ? "POST" : cur.method;
    callApi(cur.token, m, cur.path, b).then(function (r) { addLog("Change the body (" + b.slice(0, 40) + ")", r, "no"); });
  };
  $(".bk-wrongpath").onclick = function () { if (cur) callApi(cur.token, cur.method, "/customers/C-77/export", cur.body).then(function (r) { addLog("Use it on another path", r, "no"); }); };
  $(".bk-narrow").onclick = function () {
    if (!cur) return;
    var child = cur.path.replace(/\/$/, "") + "/items";
    req("POST", "/attenuate", JSON.stringify({ token: cur.token, path: child, ttl: 20 })).then(function (r) {
      addLog("Delegate a narrower credential to a sub-agent (" + child + ", 20 s)", r, "ok");
      if (r.body && r.body.token) { cur = { token: r.body.token, method: cur.method, path: child, body: "" }; showToken(r.body, "Child credential (attenuated)"); }
    });
  };
  $(".bk-widen").onclick = function () {
    if (!cur) return;
    req("POST", "/attenuate", JSON.stringify({ token: cur.token, path: "/customers/" })).then(function (r) { addLog("Try to delegate a WIDER credential (/customers/)", r, "no"); });
  };
  req("GET", "/samples").then(function (r) {
    if (r.status !== 200 || !r.body) { live.className = "bk-livebadge bk-caution"; live.textContent = "● not confirmed live"; return; }
    live.className = "bk-livebadge bk-live"; live.textContent = "● LIVE"; live.title = "The production issuer answered your browser just now";
    var d = r.body; $(".bk-kid").textContent = d.kid + " · custody " + d.key_custody;
    (d.scenarios || []).forEach(function (s, i) {
      var b = el("button", "bk-chip", s.title); b.type = "button";
      b.onclick = function () { agent.value = s.agent; method.value = s.method; path.value = s.path; body.value = s.body; doMint(); };
      chips.appendChild(b);
      if (i === 1) { agent.value = s.agent; method.value = s.method; path.value = s.path; body.value = s.body; }  // pre-fill only: the visitor presses Mint
    });
    var g = $(".bk-grants");
    (d.grants || []).forEach(function (x) {
      g.appendChild(el("li", null, x.agent + ": " + x.methods.join("/") + " " + x.paths.join(", ") + (x.approval_methods && x.approval_methods.length ? " (" + x.approval_methods.join("/") + " needs a person)" : "") + " · max " + x.max_ttl + " s"));
    });
  });
})();
