/* CAIN-42 evidence pulse — live behaviour (external file; CSP-safe). */
(function () {
  "use strict";
  var FEED = "/evidence-pulse.json";
  var lastGenerated = null;
  var lastCheck = Date.now();

  function rel(iso) {
    var t = Date.parse(iso || "");
    if (!isFinite(t)) return "unknown";
    var s = Math.max(0, Math.round((Date.now() - t) / 1000));
    if (s < 10) return "just now";
    if (s < 90) return s + "s ago";
    var m = Math.round(s / 60);
    if (m < 90) return m + "m ago";
    var h = Math.round(m / 60);
    if (h < 48) return h + "h ago";
    return Math.round(h / 24) + "d ago";
  }

  function flash(node) {
    if (!node) return;
    node.classList.remove("flash");
    void node.offsetWidth;
    node.classList.add("flash");
    setTimeout(function () { node.classList.remove("flash"); }, 2400);
  }

  function tick() {
    var el = document.getElementById("pulse-updated");
    if (el && lastGenerated) el.textContent = "updated " + rel(lastGenerated);
  }

  function refresh() {
    fetch(FEED, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d) return;
        var changed = lastGenerated && d.generated_at !== lastGenerated;
        lastGenerated = d.generated_at;
        var hubTime = document.getElementById("pulse-hub-time");
        if (hubTime) hubTime.textContent = d.generated_at;
        tick();
        if (changed) {
          document.querySelectorAll("#evidence-live .pulse-chip").forEach(flash);
          var chips = document.querySelectorAll("#evidence-live .pulse-chip");
          if (d.kpis && chips.length === d.kpis.length) {
            d.kpis.slice(0, chips.length).forEach(function (k, i) {
              var v = chips[i].querySelector(".pulse-v");
              var s = chips[i].querySelector(".pulse-sub");
              if (v) v.textContent = String(k.v);
              if (s) s.textContent = String(k.sub);
            });
          }
        }
      })
      .catch(function () { /* a failed refresh never hides the static record */ });
  }

  function initFilters() {
    var buttons = document.querySelectorAll(".pulse-filters button");
    if (!buttons.length) return;
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        var f = b.getAttribute("data-filter");
        buttons.forEach(function (x) { x.classList.toggle("on", x === b); });
        document.querySelectorAll(".pulse-cap").forEach(function (c) {
          var show = f === "ALL" || c.getAttribute("data-state") === f;
          c.classList.toggle("hide", !show);
        });
      });
    });
  }

  function initCopy() {
    document.querySelectorAll("[data-copy]").forEach(function (b) {
      b.addEventListener("click", function () {
        var t = b.getAttribute("data-copy");
        if (navigator.clipboard) navigator.clipboard.writeText(t);
      });
    });
  }

  function boot() {
    lastCheck = Date.now();
    lastGenerated = null;
    refresh();
    initFilters();
    initCopy();
    tick();
    setInterval(tick, 1000);
    setInterval(refresh, 30000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
