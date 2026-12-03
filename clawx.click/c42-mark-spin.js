/* The big CAIN-42 mark spins its five arms each time it comes into view (owner, 2026-11-10/11).
   The hero now sits below other sections, so a spin that started on page load had finished before anyone scrolled
   to it. Loading a fresh copy of the SVG whenever the mark enters the viewport restarts its one-turn spin there.
   The SVG itself still honours prefers-reduced-motion. */
(function () {
  "use strict";
  function respin(img) {
    var base = img.getAttribute("src").split("?")[0];
    img.src = base + "?spin=" + Date.now();
  }
  function start() {
    var marks = document.querySelectorAll("img.c42-mark");
    if (!marks.length) return;
    if (!("IntersectionObserver" in window)) { marks.forEach(respin); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && !e.target.dataset.c42Seen) { e.target.dataset.c42Seen = "1"; respin(e.target); }
        if (!e.isIntersecting) delete e.target.dataset.c42Seen;   // spin again the next time it comes into view
      });
    }, { threshold: 0.4 });
    marks.forEach(function (m) { io.observe(m); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) document.querySelectorAll("img.c42-mark").forEach(function (m) { delete m.dataset.c42Seen; });
  });
})();
