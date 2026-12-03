/* Cookie-free interaction counters for the plain-language pages. Aggregate only. */
(function () {
  "use strict";
  var page = (location.hostname || "unknown") + (location.pathname || "/");
  var sent = {};
  function send(target) {
    if (sent[target]) return;
    sent[target] = 1;
    var body = JSON.stringify({ kind: "click", page: page, target: String(target).slice(0, 120) });
    try {
      if (navigator.sendBeacon) { navigator.sendBeacon("/api/metrics/event", new Blob([body], { type: "application/json" })); return; }
    } catch (e) {}
    try { fetch("/api/metrics/event", { method: "POST", headers: { "Content-Type": "application/json" }, body: body, keepalive: true }); } catch (e) {}
  }
  window.cainTrack = send;
  // one-time scroll-depth milestones
  var marks = [25, 50, 75, 100], done = {};
  function onScroll() {
    var h = document.documentElement;
    var max = (h.scrollHeight - h.clientHeight) || 1;
    var pct = Math.min(100, Math.round((h.scrollTop / max) * 100));
    marks.forEach(function (m) {
      if (!done[m] && pct >= m) { done[m] = 1; send("scroll:" + m); }
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  setTimeout(onScroll, 1200);
  // delegate clicks for our named controls
  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var demo = t.closest("[data-scenario]"); if (demo) send("demo:" + demo.getAttribute("data-scenario"));
    var brk = t.closest("[data-break]"); if (brk) send("break:" + brk.getAttribute("data-scenario"));
    var reel = t.closest("[data-reel-play]"); if (reel) send("reel:play");
    var share = t.closest("[data-eli-share],[data-download],[data-copy],[data-vl-share],[data-score-share],[data-score-card]"); if (share) send("share:click");
    var opt = t.closest(".cfh-opt"); if (opt) send("quiz:answer");
  });
  // quiz completion is signalled by friendly-home.js through a custom event
  document.addEventListener("cain:quiz", function (e) { send("quiz:complete:" + ((e.detail && e.detail.score) || 0)); });
})();
