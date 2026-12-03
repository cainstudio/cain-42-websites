/* AGENTIC 75 "try it": run a live product engine's published rules on a record, in the browser, against the live route.
 * Mounts into every element with [data-a75-try] (cainstudio.online, mcpgate.online, clawx.click) and exposes
 * window.CAIN42_A75_TRY.mount(el, {api}) for the CAIN-42 Hugging Face Space. Results are UNSIGNED trials of the rules on
 * the visitor's input; signed deliveries and offline verifiers are linked from each result. No cookies, no storage of input. */
(function () {
  "use strict";
  var HOSTS = /(^|\.)(cainstudio\.online|mcpgate\.online|clawx\.click)$/;
  function defaultApi() { return HOSTS.test(location.hostname) ? "" : "https://cainstudio.online"; }
  function el(t, c, txt) { var e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.appendChild(arguments[i]); return p; }
  function css(api) {  // a stylesheet file, not an inline <style>, so pages with a strict style-src 'self' CSP render it
    if (document.getElementById("a75t-css") || document.querySelector("link[href*='agentic-try.css']")) return;
    var l = el("link"); l.id = "a75t-css"; l.rel = "stylesheet"; l.href = api + "/agentic-try.css?v=1"; document.head.appendChild(l);
  }
  function getJ(url) { return fetch(url, { credentials: "omit" }).then(function (r) { return r.json().then(function (b) { return { s: r.status, b: b }; }); }); }
  function postJ(url, body) {
    return fetch(url, { method: "POST", credentials: "omit", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (b) { return { s: r.status, b: b }; }, function () { return { s: r.status, b: {} }; }); });
  }

  function mount(root, opt) {
    if (!root || root.getAttribute("data-a75-mounted")) return;
    root.setAttribute("data-a75-mounted", "1");
    var api = (opt && opt.api != null) ? opt.api : (root.getAttribute("data-api") || defaultApi());
    css((opt && opt.css != null) ? opt.css : (root.getAttribute("data-css") || api));
    var box = el("div", "a75t");
    var prodSel = el("select"), caseSel = el("select"), ta = el("textarea"), run = el("button", null, "Run the live engine"),
        reset = el("button", "g", "Reset to this case"), status = el("p", "m", "Loading the live products…"), out = el("div");
    prodSel.setAttribute("aria-label", "Agentic 75 product"); caseSel.setAttribute("aria-label", "Sample or failure case");
    ta.setAttribute("aria-label", "Record to review (JSON)"); ta.spellcheck = false;
    add(box, el("h3", null, "Try a live Agentic 75 engine"),
        el("p", null, "Pick a product, pick the honest sample or one of its failure cases, edit the record if you like, and run it. " +
          "The live route runs the product's published rules, the same file its offline verifier embeds."),
        add(el("div", "row"), prodSel), add(el("div", "row"), caseSel), ta, add(el("div", "row"), run, reset), status, out);
    root.appendChild(box);
    var prods = [], cur = null, cases = {};

    function loadCase() {
      var name = caseSel.value, c = cases[name];
      if (!c) return;
      if (c.record !== undefined) { ta.value = JSON.stringify(c.record, null, 2); run.disabled = false; return; }
      // Never let Run send the previous case's record while this one loads.
      ta.value = ""; run.disabled = true; status.textContent = "Loading case…";
      getJ(api + "/api/v1/agentic-products/" + cur.sku + "/try/" + encodeURIComponent(name)).then(function (r) {
        if (caseSel.value !== name) return;
        c.record = r.b.record; ta.value = JSON.stringify(c.record, null, 2); status.textContent = ""; run.disabled = false;
      }, function () { status.textContent = "This case could not be loaded."; });
    }
    function loadProduct() {
      var sku = prodSel.value; out.textContent = ""; ta.value = ""; run.disabled = true; status.textContent = "Loading " + sku + "…";
      getJ(api + "/api/v1/agentic-products/" + sku + "/try").then(function (r) {
        if (prodSel.value !== sku) return;  // a newer selection is loading
        if (r.s !== 200) { status.textContent = "This product could not be loaded (" + r.s + ")."; return; }
        cur = r.b; cases = {}; caseSel.textContent = "";
        (cur.case_list || []).forEach(function (c, i) {
          cases[c.name] = { expected: c.expected };
          var o = el("option", null, (i === 0 ? "Honest sample · " : "Failure case · ") + c.name.replace(/_/g, " ") + " (expected " + c.expected + ")");
          o.value = c.name; caseSel.appendChild(o);
        });
        cases[cur.sample_case].record = cur.sample; caseSel.value = cur.sample_case;
        ta.value = JSON.stringify(cur.sample, null, 2); run.disabled = false;
        status.textContent = (cur.display_name || cur.name) + " · " + cur.cases + " cases · rules SHA-256 " + String(cur.rules_sha256).slice(0, 16) + "…";
      }, function () { status.textContent = "The live route did not answer. Open https://cainstudio.online/agentic-products."; });
    }
    function show(b, http) {
      out.textContent = "";
      if (http !== 200) { add(out, el("p", "err", (b && b.detail) || ("The route answered " + http))); return; }
      var pass = b.failed.length === 0, head = el("p");
      add(head, el("span", "v " + (pass ? "ok" : "no"), b.verdict), document.createTextNode(b.passed + " of " + b.total + " checks passed"));
      out.appendChild(head);
      if (b.case) {
        var exp = cases[b.case] && cases[b.case].expected, edited = cases[b.case] && JSON.stringify(cases[b.case].record) !== JSON.stringify(JSON.parse(ta.value));
        add(out, el("p", "m", edited ? "You edited the case record; the expected verdict no longer applies." :
          (b.verdict === exp ? "Matches the expected verdict for this case (" + exp + ")." : "Expected " + exp + ".")));
      }
      if (b.failed.length) {
        var ul = el("ul");
        b.failed.slice(0, 40).forEach(function (c) { var li = el("li"); add(li, el("code", null, c.id), document.createTextNode(" — " + (c.detail || "failed"))); ul.appendChild(li); });
        add(out, el("p", null, "Failing checks:"), ul);
      }
      var all = el("details"), ul2 = el("ul");
      add(all, el("summary", null, "All " + b.total + " checks"));
      b.checks.forEach(function (c) { var li = el("li"); add(li, el("span", null, c.ok ? "✓ " : "✗ "), el("code", null, c.id), document.createTextNode(" " + (c.detail || ""))); ul2.appendChild(li); });
      all.appendChild(ul2); out.appendChild(all);
      var m = el("p", "m");
      m.textContent = "Unsigned trial · " + b.evaluation_ms + " ms in an isolated process · record SHA-256 " + b.subject_sha256.slice(0, 16) +
        "… · rules SHA-256 " + b.rules_sha256.slice(0, 16) + "…";
      out.appendChild(m);
      if (b.evidence_url) {
        var ev = el("p", "m"), a = el("a", null, "signed sample + offline verifier on clawx.click");
        a.href = b.evidence_url; a.target = "_blank"; a.rel = "noopener";
        add(ev, document.createTextNode("Signed evidence: "), a, document.createTextNode(" · " + (b.limits || "")));
        out.appendChild(ev);
      }
    }
    run.onclick = function () {
      if (!cur) return;
      var rec;
      try { rec = JSON.parse(ta.value); } catch (e) { out.textContent = ""; add(out, el("p", "err", "The record is not valid JSON: " + e.message)); return; }
      var c = cases[caseSel.value], body = (c && c.record !== undefined && JSON.stringify(c.record) === JSON.stringify(rec)) ? { case: caseSel.value } : { record: rec };
      run.disabled = true; status.textContent = "Running " + cur.sku + " on the live route…";
      postJ(api + "/api/v1/agentic-products/" + cur.sku + "/review", body).then(function (r) { status.textContent = ""; show(r.b, r.s); },
        function () { status.textContent = "The live route did not answer."; }).then(function () { run.disabled = false; });
    };
    reset.onclick = loadCase;
    caseSel.onchange = function () { out.textContent = ""; loadCase(); };
    prodSel.onchange = loadProduct;
    getJ(api + "/api/v1/agentic-products/try").then(function (r) {
      prods = (r.b && r.b.products) || [];
      if (!prods.length) { status.textContent = "No products loaded."; return; }
      prods.forEach(function (p, i) {
        var o = el("option", null, (i === 0 ? "NEWEST · " : "") + "#" + p.rank + " · " + p.sku + " · " + (p.display_name || p.name)); o.value = p.sku; prodSel.appendChild(o);
      });
      var want = root.getAttribute("data-sku");
      if (want && prods.some(function (p) { return p.sku === want; })) prodSel.value = want;
      loadProduct();
    }, function () { status.textContent = "The live route did not answer. Open https://cainstudio.online/agentic-products."; });
  }

  window.CAIN42_A75_TRY = { mount: mount };
  // Load-on-demand. Mounting this widget during page load inserted DOM into a 110,000-pixel homepage and woke
  // several MutationObservers at once, which livelocked the renderer in Chrome. The widget is now created only
  // after a visitor asks for it; no fetch and no widget DOM exists until then.
  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-a75-try]"), function (root) {
      if (root.getAttribute("data-a75-mounted")) return;
      var btn = el("button", "a75t-load", "Run a live Agentic 75 engine");
      btn.type = "button";
      var note = el("p", "m", "Runs the product's published rules in an isolated process. Loads only when you click.");
      btn.onclick = function () {
        if (btn.parentNode) btn.parentNode.removeChild(btn);
        if (note.parentNode) note.parentNode.removeChild(note);
        mount(root);
      };
      root.appendChild(btn);
      root.appendChild(note);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
