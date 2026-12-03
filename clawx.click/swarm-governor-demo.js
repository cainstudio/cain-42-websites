/* clawx.click copy of the swarm demo. Replaced 2026-11-04: the earlier file produced its quorum, signatures and timings in the
   browser and named AWS, GCP and Azure nodes that do not exist. The live version calls real routes on cainstudio.online. */
(function () {
  "use strict";
  var LIVE = "https://cainstudio.online/#cain-swarm-governor";
  function init() {
    var box = document.getElementById("cain-swarm-terminal");
    if (box) box.textContent = "This demo runs on live routes at cainstudio.online. Press any button to open it there.";
    ["cain-swarm-btn-benign", "cain-swarm-btn-attack", "cain-swarm-btn-salami"].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.addEventListener("click", function () { window.location.href = LIVE; });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
