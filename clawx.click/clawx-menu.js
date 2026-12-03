/* clawx.click enterprise menu: mega-menu dropdowns, mobile menu, live status pill, scroll-spy and a Ctrl/Cmd+K
   palette that searches every section, every signed claim, every evidence bundle and the key files. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var X = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  /* ---- mega menu ---- */
  var btns = $$(".cxr-mbtn");
  function closeAll(except) { btns.forEach(function (b) { if (b !== except) { b.setAttribute("aria-expanded", "false"); b.parentNode.classList.remove("open"); } }); }
  btns.forEach(function (b) {
    b.addEventListener("click", function (e) { e.stopPropagation(); var open = b.getAttribute("aria-expanded") !== "true"; closeAll(b); b.setAttribute("aria-expanded", String(open)); b.parentNode.classList.toggle("open", open); if (open) { var f = $("a", b.parentNode); if (f && e.detail === 0) f.focus(); } });
    b.parentNode.addEventListener("mouseenter", function () { if (window.matchMedia("(min-width: 1001px)").matches) { closeAll(b); b.setAttribute("aria-expanded", "true"); b.parentNode.classList.add("open"); } });
    b.parentNode.addEventListener("mouseleave", function () { if (window.matchMedia("(min-width: 1001px)").matches) { b.setAttribute("aria-expanded", "false"); b.parentNode.classList.remove("open"); } });
  });
  document.addEventListener("click", function (e) { if (!e.target.closest(".cxr-mi")) closeAll(); });
  $$(".cxr-mpanel a").forEach(function (a) { a.addEventListener("click", function () { closeAll(); document.body.classList.remove("cxr-menu-open"); $("#cxr-burger").setAttribute("aria-expanded", "false"); }); });
  $("#cxr-burger").addEventListener("click", function () { var o = !document.body.classList.contains("cxr-menu-open"); document.body.classList.toggle("cxr-menu-open", o); this.setAttribute("aria-expanded", String(o)); });

  /* ---- live pill mirrors the console's connection state ---- */
  var dot = $("#cxr-live-dot"), pill = $("#cxr-pill");
  function mirror() { if (!dot || !pill) return; pill.textContent = dot.textContent; pill.className = "cxr-pill " + (/LIVE/.test(dot.textContent) ? "ok" : /PARTIAL/.test(dot.textContent) ? "warn" : ""); }
  if (dot && "MutationObserver" in window) new MutationObserver(mirror).observe(dot, { childList: true, characterData: true, subtree: true, attributes: true });
  if (pill) pill.addEventListener("click", function () { location.hash = "#chair"; });

  /* ---- scroll-spy ---- */
  var links = $$(".cxr-subnav a"), secs = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { var i = secs.indexOf(e.target); links.forEach(function (l, j) { l.classList.toggle("on", j === i); if (j === i) l.setAttribute("aria-current", "true"); else l.removeAttribute("aria-current"); }); } }); }, { rootMargin: "-45% 0px -50% 0px" });
    secs.forEach(function (s) { if (s) io.observe(s); });
  }

  /* ---- command palette ---- */
  var pal = $("#cxr-palette"), q = $("#cxr-pal-q"), list = $("#cxr-pal-list"), INDEX = null, sel = 0, items = [];
  async function buildIndex() {
    if (INDEX) return INDEX;
    var out = [];
    $$(".cxr-mpanel a").forEach(function (a) { out.push({ k: "Page", t: $("b", a).textContent, d: $("span", a).textContent, h: a.getAttribute("href") }); });
    try { var idx = await (await fetch("/cain42-evidence-index.json", { cache: "no-store" })).json();
      idx.claims.forEach(function (c) { out.push({ k: "Claim · " + c.status, t: c.id, d: c.statement, h: "#claims", claim: c.id }); }); } catch (e) { }
    try { var cat = await (await fetch("/evidence-catalog.json", { cache: "no-store" })).json();
      cat.bundles.forEach(function (b) { out.push({ k: "Bundle · " + b.files + " files", t: b.bundle, d: b.title || b.kind, h: b.entry ? "/evidence/" + b.entry : (b.bundle === "(top-level)" ? "/evidence/" : "/evidence/" + b.bundle + "/") }); }); } catch (e) { }
    [["/now.json", "Deployed system state"], ["/continuous-verification.json", "Continuous verification feed"], ["/etcd-live.json", "etcd live snapshot"],
     ["/evidence/integrity-monitor/latest.json", "Signed integrity monitor report"], ["/evidence/claims/CAIN42_FINAL_PUBLIC_CLAIMS.json", "Signed claims register"],
     ["/.well-known/cain-keys.json", "Published validator keys"], ["/evidence/hourly-proof/index.json", "cain-mr-01 proof index"], ["/evidence/hourly-proof-mr02/index.json", "cain-mr-02 proof index"]
    ].forEach(function (f) { out.push({ k: "File", t: f[0], d: f[1], h: f[0] }); });
    return (INDEX = out);
  }
  function render() {
    var t = q.value.trim().toLowerCase(), words = t.split(/\s+/).filter(Boolean);
    items = (INDEX || []).filter(function (x) { var s = (x.t + " " + x.d + " " + x.k).toLowerCase(); return words.every(function (w) { return s.indexOf(w) >= 0; }); }).slice(0, 40);
    sel = Math.min(sel, Math.max(0, items.length - 1));
    list.innerHTML = items.length ? items.map(function (x, i) { return '<li role="option" data-i="' + i + '"' + (i === sel ? ' aria-selected="true" class="on"' : "") + '><span class="cxr-pal-k">' + X(x.k) + "</span><b>" + X(x.t) + "</b><span class=cxr-pal-d>" + X(String(x.d || "").slice(0, 120)) + "</span></li>"; }).join("")
      : '<li class="cxr-pal-empty">No match</li>';
  }
  function go(x) {
    if (!x) return; close();
    if (x.claim) { var f = $("#cxr-claim-q"); if (f) { f.value = x.claim; f.dispatchEvent(new Event("input")); } }
    if (x.h.charAt(0) === "#") location.hash = x.h; else location.href = x.h;
  }
  async function open() { pal.hidden = false; document.body.classList.add("cxr-pal-open"); q.value = ""; sel = 0; list.innerHTML = '<li class="cxr-pal-empty">Loading index…</li>'; q.focus(); await buildIndex(); render(); }
  function close() { pal.hidden = true; document.body.classList.remove("cxr-pal-open"); }
  $("#cxr-search-btn").addEventListener("click", open);
  q.addEventListener("input", function () { sel = 0; render(); });
  list.addEventListener("click", function (e) { var li = e.target.closest("[data-i]"); if (li) go(items[+li.dataset.i]); });
  pal.addEventListener("click", function (e) { if (e.target === pal) close(); });
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); pal.hidden ? open() : close(); return; }
    if (e.key === "/" && pal.hidden && !/INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName || "")) { e.preventDefault(); open(); return; }
    if (e.key === "Escape") { if (!pal.hidden) close(); closeAll(); }
    if (pal.hidden) return;
    if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(sel + 1, items.length - 1); render(); }
    if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(sel - 1, 0); render(); }
    if (e.key === "Enter") { e.preventDefault(); go(items[sel]); }
  });
})();
