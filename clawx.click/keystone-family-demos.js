/* "New in the KEYSTONE family" live demos: each card runs that product's real engine route (/api/v1/<product>-keystone/...)
   on a curated scenario and shows the verdict and findings it returned. Styles: keystone-family-demos.css (self-hosted). */
(function () {
  "use strict";
  var root = document.getElementById("keystone-family-new");
  if (!root) return;
  if (!document.getElementById("kfd-style")) {
    var me = document.querySelector('script[src*="keystone-family-demos.js"]');
    var lk = document.createElement("link"); lk.id = "kfd-style"; lk.rel = "stylesheet";
    lk.href = "/keystone-family-demos.css" + (me && me.src.indexOf("?") > 0 ? me.src.slice(me.src.indexOf("?")) : "");
    document.head.appendChild(lk);
  }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function tone(v) {
    v = String(v || "").toUpperCase();
    if (/POISON|UNSAFE|COMPROMISED|CRITICAL|HIGH_RISK|HALT|BLOCK|STUB/.test(v)) return "stop";
    if (/ELEVATED|MODERATE|PARTIAL|SCOPED|GATED|AUDIT/.test(v)) return "hold";
    return "ok";
  }
  function post(path, body) {
    var t0 = performance.now();
    return fetch("/api/v1" + path, { method: "POST", credentials: "omit", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) { return { status: r.status, body: d, ms: performance.now() - t0 }; }); })
      .catch(function () { return { status: 0, body: null, ms: 0 }; });
  }
  var SPACE = "/hf-space.html#";
  var HF = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#FFD21E"/>' +
    '<circle cx="8.6" cy="10" r="1.5" fill="#3a3b45"/><circle cx="15.4" cy="10" r="1.5" fill="#3a3b45"/>' +
    '<path d="M7.4 13.8c1.2 2.3 2.8 3.4 4.6 3.4s3.4-1.1 4.6-3.4" stroke="#3a3b45" stroke-width="1.7" fill="none" stroke-linecap="round"/></svg>';
  // Green LIVE only when this product's production route answered this browser just now; otherwise the amber dot.
  function badge(h, live) {
    var old = h.querySelector(":scope > .c42-lb"); if (old) old.remove();
    var b = el("span", "c42-lb " + (live ? "c42-lb-live" : "c42-lb-caution")); b.appendChild(el("span", "c42-lb-dot"));
    if (live) { b.appendChild(el("span", "c42-lb-txt", "LIVE")); b.title = "Live: this product's production route answered your browser just now"; }
    else { b.title = "Caution: not confirmed live by a production check"; b.setAttribute("aria-label", "caution"); }
    var hf = h.querySelector(":scope > .c42-hf"); h.insertBefore(b, hf || null);
  }
  // Hugging Face icon: opens this product's own live tool in the CAIN-42 Space.
  function hfLink(h, tool) {
    var a = h.querySelector(":scope > .c42-hf");
    if (!a) { a = document.createElement("a"); a.className = "c42-hf"; a.innerHTML = HF; h.appendChild(a); }
    a.href = SPACE + tool; a.target = "_blank"; a.rel = "noopener";
    var label = "Try " + h.firstChild.textContent.trim() + " live on Hugging Face"; a.title = label; a.setAttribute("aria-label", label);
  }
  Array.prototype.forEach.call(root.querySelectorAll("[data-kfd]"), function (card) {
    var slug = card.getAttribute("data-kfd"), h3 = card.querySelector("h3");
    if (h3) hfLink(h3, slug.replace(/-keystone$/, ""));
    var box = el("div", "kfd"), sel = el("select"), btn = el("button", "kfd-run", "▶ Run live"), out = el("div", "kfd-out");
    sel.setAttribute("aria-label", "Scenario"); out.setAttribute("aria-live", "polite"); btn.type = "button"; btn.disabled = true;
    var bar = el("div", "kfd-bar"); bar.appendChild(sel); bar.appendChild(btn); box.appendChild(bar); box.appendChild(out); card.appendChild(box);
    fetch("/api/v1/" + slug + "/samples", { credentials: "omit", cache: "no-store" }).then(function (r) { if (!r.ok) throw r; return r.json(); }).then(function (d) {
      (d.samples || []).forEach(function (s) { var o = el("option", null, s.title); o.value = s.sample_id; sel.appendChild(o); });
      btn.disabled = !(d.samples || []).length;
      if (h3) badge(h3, (d.samples || []).length > 0);
    }).catch(function () { if (h3) badge(h3, false); out.appendChild(el("div", "kfd-err", "Scenarios could not load.")); });
    btn.onclick = function () {
      btn.disabled = true; out.textContent = ""; out.appendChild(el("div", "kfd-busy", "Running the engine…"));
      post("/" + slug + "/scan", { sample_id: sel.value }).then(function (r) {
        out.textContent = "";
        if (r.status !== 200 || !r.body) { out.appendChild(el("div", "kfd-err", r.status === 429 ? "Rate limit reached; try again shortly." : "The engine answered HTTP " + r.status + ".")); return; }
        var d = r.body, label = d.grade + (d.score != null ? " · score " + d.score + "/1000" : "");
        var v = el("div", "kfd-v kfd-" + tone(d.grade)); v.appendChild(el("span", null, String(label).replace(/_/g, " "))); v.appendChild(el("small", null, Math.round(r.ms) + " ms")); out.appendChild(v);
        (d.findings || []).slice(0, 4).forEach(function (f) { out.appendChild(el("div", "kfd-f", "• " + String(f.check || "").replace(/_/g, " ") + (f.detail ? ": " + f.detail : ""))); });
        if (!(d.findings || []).length) out.appendChild(el("div", "kfd-f", "No findings: nothing to harden."));
      }).then(function () { btn.disabled = false; });
    };
  });
})();
