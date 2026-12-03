/* Measure the top mark's height and expose it as --ctm-h.
   Kept for compatibility (other surfaces may read it); since the 2026-11-26 scroll fix the mark
   is in normal flow and the site header no longer uses this value for its sticky offset. */
(function () {
  "use strict";
  function sync() {
    var el = document.getElementById("cain-top-mark");
    if (!el) return;
    document.documentElement.style.setProperty("--ctm-h", Math.round(el.offsetHeight) + "px");
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", sync);
  } else {
    sync();
  }
  window.addEventListener("resize", sync);
  window.addEventListener("load", sync);
})();
