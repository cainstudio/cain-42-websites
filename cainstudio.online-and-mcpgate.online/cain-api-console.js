/* CAIN-42 API reference: the request console on each operation page, the code tabs, and the operation filter.
   The request goes from the visitor's browser to this same origin with the key they typed. The key is kept only when
   they tick "remember", and then only in sessionStorage (this tab); it is never put in a URL, a log line or the curl copy. */
(function () {
  "use strict";
  var STORE = "cain.api.key";
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function sget() { try { return sessionStorage.getItem(STORE) || ""; } catch (e) { return ""; } }
  function sset(v) { try { if (v) sessionStorage.setItem(STORE, v); else sessionStorage.removeItem(STORE); } catch (e) { /* storage blocked */ } }

  function build(box) {
    var method = box.getAttribute("data-method").toUpperCase(), tmpl = box.getAttribute("data-path");
    // recipe pages have one key box for every panel (data-key-global); API pages have one per console
    var key = box.querySelector("[data-key]") || document.querySelector("[data-key-global]");
    var remember = box.querySelector("[data-remember]") || document.querySelector("[data-remember-global]");
    var bodyEl = box.querySelector("[data-body]"), out = box.querySelector(".ca-out");
    var send = box.querySelector("[data-send]"), curlBtn = box.querySelector("[data-curl]");
    var saved = sget();
    if (saved) { key.value = saved; remember.checked = true; }
    remember.addEventListener("change", function () { sset(remember.checked ? key.value.trim() : ""); });
    key.addEventListener("change", function () { if (remember.checked) sset(key.value.trim()); });

    function request() {
      var path = tmpl, q = [], headers = {}, missing = [];
      Array.prototype.forEach.call(box.querySelectorAll("input[data-in]"), function (i) {
        var v = i.value.trim(), n = i.getAttribute("data-name"), where = i.getAttribute("data-in");
        if (!v) { if (i.required || where === "path") missing.push(n); return; }
        if (where === "path") path = path.replace("{" + n + "}", encodeURIComponent(v));
        else if (where === "query") q.push(encodeURIComponent(n) + "=" + encodeURIComponent(v));
        else headers[n] = v;
      });
      var body = null;
      if (bodyEl) {
        body = bodyEl.value.trim();
        if (body) { try { JSON.parse(body); } catch (e) { return { error: "The request body is not valid JSON: " + e.message }; } headers["Content-Type"] = "application/json"; }
        else body = null;
      }
      if (missing.length) return { error: "Fill in: " + missing.join(", ") };
      return { url: path + (q.length ? "?" + q.join("&") : ""), headers: headers, body: body };
    }

    function shq(s) { return "'" + String(s).replace(/'/g, "'\\''") + "'"; }
    curlBtn.addEventListener("click", function () {
      var r = request();
      if (r.error) { show("cl-bad", r.error); return; }
      var lines = ["curl -sS -X " + method + " " + shq(location.origin + r.url)];
      if (key.value.trim()) lines.push('  -H "X-API-Key: $CAIN_API_KEY"');
      Object.keys(r.headers).forEach(function (h) { lines.push("  -H " + shq(h + ": " + r.headers[h])); });
      if (r.body) lines.push("  -d " + shq(JSON.stringify(JSON.parse(r.body))));
      var txt = lines.join(" \\\n");
      var done = function () { curlBtn.textContent = "Copied"; setTimeout(function () { curlBtn.textContent = "Copy as curl"; }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, function () { show(null, txt); });
      else show(null, txt);
    });

    function show(cls, text) { out.textContent = ""; var p = el("pre", cls); p.appendChild(el("code", null, text)); out.appendChild(p); }

    send.addEventListener("click", function () {
      var r = request();
      if (r.error) { show("cl-bad", r.error); return; }
      if (method === "DELETE" && !confirm("Send DELETE " + r.url + "? This removes data from the account the key belongs to.")) return;
      var h = {}; Object.keys(r.headers).forEach(function (k) { h[k] = r.headers[k]; });
      var k = key.value.trim(); if (k) h["X-API-Key"] = k;
      if (remember.checked) sset(k);
      send.disabled = true; out.textContent = ""; out.appendChild(el("p", "cl-dim", "Sending " + method + " " + r.url + " …"));
      var t0 = performance.now();
      fetch(r.url, { method: method, headers: h, body: r.body, credentials: "omit", cache: "no-store" })
        .then(function (res) {
          return res.text().then(function (txt) { render(res, txt, Math.round(performance.now() - t0)); });
        })
        .catch(function (e) { show("cl-bad", "The request did not complete: " + (e && e.message || e)); })
        .then(function () { send.disabled = false; });
    });

    function render(res, txt, ms) {
      out.textContent = "";
      var cls = res.status < 300 ? "cl-ok" : res.status < 500 ? "cl-warn" : "cl-bad";
      var head = el("p", "ca-status"); head.appendChild(el("b", cls, res.status + " " + (res.statusText || "")));
      head.appendChild(document.createTextNode(" · " + ms + " ms in your browser"));
      out.appendChild(head);
      var facts = el("dl", "cl-facts");
      ["server-timing", "x-request-id", "retry-after", "x-ratelimit-remaining", "content-type"].forEach(function (n) {
        var v = res.headers.get(n); if (v) { facts.appendChild(el("dt", null, n)); facts.appendChild(el("dd", null, v)); }
      });
      if (facts.children.length) out.appendChild(facts);
      var pretty = txt;
      try { var d = JSON.parse(txt); pretty = JSON.stringify(d, null, 2); hint(d, res.status); } catch (e) { /* not JSON */ }
      var pre = el("pre", "ca-resp"); pre.appendChild(el("code", null, pretty.length > 200000 ? pretty.slice(0, 200000) + "\n… (cut)" : pretty));
      out.appendChild(pre);
    }

    function hint(d, status) {
      var msg = null;
      if (status === 401) msg = "No key, or the key is not valid. A free key comes from /signup; agent keys from the console.";
      else if (status === 429) msg = "Your plan's rate limit was reached. Wait for Retry-After and send again.";
      else if (d && d.draft && "effect" in d) msg = d.effect ? "This draft rule would decide the call: " + d.effect + " (" + (d.rule && d.rule.name || "rule") + "). Nothing was saved." : "No rule in the draft matches this call, so your default effect would apply. Nothing was saved.";
      else if (d && /^ALLOWED/.test(d.verdict || "") && d.blocked === false) msg = "Allowed: the tool would run with these arguments.";
      else if (d && d.verdict === "REQUIRE_APPROVAL") msg = "Held for a human. New agents have no trust history, so their first actions are usually held; approve it in the console.";
      else if (d && (d.verdict === "DENY" || d.verdict === "BLOCKED")) {
        var st = (d.stages || []).filter(function (s) { return s.verdict === "deny" && s.stage !== "execution"; })[0];
        msg = "Refused" + (st ? " by the " + st.stage + " stage: " + st.detail : d.denied_by ? " by " + JSON.stringify(d.denied_by) : "") +
          ". A refusal is the platform working: nothing ran. Allow a destination under Egress in the console, or add a tool rule.";
      }
      if (msg) out.appendChild(el("p", "ca-hint", msg));
    }
  }

  function tabs(bar) {
    var root = bar.parentNode;
    bar.addEventListener("click", function (e) {
      var b = e.target.closest("[data-tab]"); if (!b) return;
      Array.prototype.forEach.call(bar.children, function (x) { x.setAttribute("aria-selected", x === b ? "true" : "false"); });
      Array.prototype.forEach.call(root.querySelectorAll("[data-pane]"), function (p) { p.hidden = p.getAttribute("data-pane") !== b.getAttribute("data-tab"); });
    });
  }

  function filter(input) {
    var rows = document.querySelectorAll(".ca-ops tbody tr[data-q]");
    input.addEventListener("input", function () {
      var t = input.value.toLowerCase().split(/\s+/).filter(Boolean);
      Array.prototype.forEach.call(rows, function (r) {
        var q = r.getAttribute("data-q");
        r.hidden = !t.every(function (w) { return q.indexOf(w) >= 0; });
      });
    });
  }

  /* a code block wider than its box can be scrolled from the keyboard (WCAG 2.1.1); hidden tabs are checked when shown */
  function focusable() {
    Array.prototype.forEach.call(document.querySelectorAll("pre"), function (p) {
      if (p.scrollWidth > p.clientWidth + 1 && !p.hasAttribute("tabindex")) {
        p.setAttribute("tabindex", "0"); p.setAttribute("aria-label", "Code sample (scrolls sideways)");
      }
    });
  }

  function boot() {
    focusable(); document.addEventListener("click", function () { setTimeout(focusable, 0); });
    Array.prototype.forEach.call(document.querySelectorAll(".ca-console[data-method]"), build);
    Array.prototype.forEach.call(document.querySelectorAll(".ca-tabs"), tabs);
    Array.prototype.forEach.call(document.querySelectorAll(".ca-filter"), filter);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
