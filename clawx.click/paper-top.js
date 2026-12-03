/* Owner directive 2026-12-02: the formal technical paper is the first thing a visitor reads.
   Enforced client-side so server-side publishers cannot put anything above it. */
(function () {
  "use strict";
  function go() {
    var p = document.getElementById("cain-paper-top");
    if (!p || !document.body) return;
    if (document.body.firstElementChild !== p) {
      document.body.insertBefore(p, document.body.firstChild);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go);
  else go();
  window.addEventListener("load", go);
})();
