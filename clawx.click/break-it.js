(function () {
  "use strict";
  function cls(v) {
    return (v.indexOf("BLOCK") === 0 || v.indexOf("DEN") === 0) ? "cfh-v-blocked"
      : (v === "REQUIRE_APPROVAL" ? "cfh-v-approval" : "cfh-v-allowed");
  }
  document.querySelectorAll("[data-break]").forEach(function (b) {
    b.addEventListener("click", function () {
      var out = b.parentElement.querySelector("[data-break-out]");
      b.disabled = true;
      out.innerHTML = '<span class="break-wait">Checking the live gate…</span>';
      var ctrl = window.AbortController ? new AbortController() : null;
      var t = ctrl ? setTimeout(function () { ctrl.abort(); }, 12000) : null;
      fetch("/fabric/try?scenario=" + encodeURIComponent(b.getAttribute("data-scenario")), { method: "POST", signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(function (d) {
          if (t) clearTimeout(t);
          var v = String(d.verdict || "UNKNOWN").toUpperCase();
          out.innerHTML = '<span class="cfh-verdict ' + cls(v) + '">' + v + '</span>' +
            '<div class="cfh-receipt">receipt: ' + d.decision_id + '</div>';
          b.disabled = false;
        })
        .catch(function () {
          if (t) clearTimeout(t);
          out.innerHTML = '<span class="break-wait">Gate busy — <a href="/eli15.html#try-cain">try here</a></span>';
          b.disabled = false;
        });
    });
  });
})();
