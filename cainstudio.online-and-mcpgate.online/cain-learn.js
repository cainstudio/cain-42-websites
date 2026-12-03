/* Checklist on /learn-<slug>.html: ticks stay in this browser only. The page works without it. No inline styles (clawx.click CSP). */
(function () {
  "use strict";
  var boxes = Array.prototype.slice.call(document.querySelectorAll("input.cl-check"));
  if (!boxes.length) return;
  function read(k) { try { return localStorage.getItem("cain-learn:" + k) === "1"; } catch (e) { return false; } }
  function write(k, v) { try { if (v) localStorage.setItem("cain-learn:" + k, "1"); else localStorage.removeItem("cain-learn:" + k); } catch (e) { /* private window: ticks just don't persist */ } }
  var bar = document.querySelector(".cl-bar"), count = document.querySelector(".cl-count");
  if (bar) {
    var meter = document.createElement("progress");
    meter.max = boxes.length; meter.value = 0; meter.setAttribute("aria-label", "Your progress");
    bar.appendChild(meter);
  }
  function update() {
    var n = boxes.filter(function (b) { return b.checked; }).length;
    if (bar) bar.firstChild.value = n;
    if (count) count.textContent = n + " of " + boxes.length + " done";
  }
  boxes.forEach(function (b) {
    b.checked = read(b.getAttribute("data-key"));
    b.addEventListener("change", function () { write(b.getAttribute("data-key"), b.checked); update(); });
  });
  update();
})();
