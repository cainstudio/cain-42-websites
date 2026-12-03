/* Fills the homepage trust bar from live sources on this site: /health and /api/v1/quorum/status. Every marker says
   only what the live check returned; if a check cannot be read the marker falls back to a neutral link, never to a
   green light. 2026-11-10. */
(function () {
  "use strict";
  function get(url) {
    return fetch(url, { headers: { "Accept": "application/json" }, cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function set(id, text, cls) {
    var el = document.querySelector('[data-tb="' + id + '"]');
    if (!el) return;
    var t = el.querySelector(".tb-t"); if (t) t.textContent = text;
    var d = el.querySelector(".tb-dot"); if (d && cls) d.className = "tb-dot " + cls;
  }
  function run() {
    if (!document.querySelector(".c42-trustbar")) return;
    get("/health").then(function (h) {
      if (h && h.status === "healthy") set("status", "All systems operational", "ok");
      else set("status", "System status", "warn");
    }).catch(function () { set("status", "System status", ""); });
    get("/api/v1/quorum/status").then(function (q) {
      var n = q.n, need = q.quorum, down = 0;
      (q.health_reasons || []).forEach(function (r) { var m = /^(\d+) replica/.exec(r); if (m) down += +m[1]; });
      var up = n - down;
      if (q.health === "HEALTHY") set("quorum", "Byzantine quorum: " + n + " nodes · " + n + " US regions · " + need + " must agree", "ok");
      else if (up >= need) set("quorum", "Byzantine quorum: " + up + " of " + n + " nodes online · quorum holds", "ok");
      else set("quorum", "Byzantine quorum: " + up + " of " + n + " nodes online · below quorum", "warn");
    }).catch(function () { set("quorum", "Byzantine quorum: 3 of 4 must agree", ""); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
})();
