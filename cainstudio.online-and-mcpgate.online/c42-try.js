/* "Try it now": scan pasted code with FALSEWORK on this server (POST /keystone/scan-source). Runs only when the
   visitor presses Scan; nothing is sent on page load. The code is scanned, never executed. 2026-11-11. */
(function () {
  "use strict";
  var SAMPLE = "import random\n\n\ndef measure_latency_ms(url: str) -> float:\n    # looks like a measurement...\n" +
    "    return random.uniform(8.0, 12.0)\n\n\ndef verify_signature(data: bytes, sig: bytes) -> bool:\n    try:\n" +
    "        return check(data, sig)\n    except Exception:\n        return True\n";
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function init() {
    var box = document.getElementById("op-try"); if (!box) return;
    var ta = box.querySelector("textarea"), out = box.querySelector(".op-out"), btn = box.querySelector("[data-scan]"),
        lang = box.querySelector("select");
    box.querySelector("[data-sample]").addEventListener("click", function () { ta.value = SAMPLE; lang.value = "py"; ta.focus(); });
    btn.addEventListener("click", function () {
      var src = ta.value.trim();
      if (!src) { out.innerHTML = "Paste some Python or JavaScript first, or load the example."; return; }
      if (src.length > 20000) { out.innerHTML = "That is over 20,000 characters. For whole repositories, use the free command-line tool below."; return; }
      btn.disabled = true; out.textContent = "Scanning…";
      fetch("/keystone/scan-source", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ source: src, name: "your_code." + lang.value }) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (x) {
          if (!x.ok) { out.textContent = (x.j && (x.j.detail || x.j.error)) || "The scan could not run. Try again in a minute."; return; }
          var j = x.j, f = j.findings || [];
          var h = '<p><span class="g ' + esc(j.grade) + '">' + esc(j.grade) + "</span> &middot; " + f.length + " finding" +
            (f.length === 1 ? "" : "s") + " &middot; scanned in " + esc(j.scanned_ms) + " ms by FALSEWORK (deterministic, no AI model)</p>";
          if (f.length) {
            h += "<ul>" + f.slice(0, 12).map(function (x) {
              return '<li><span class="sev">' + esc(x.severity) + "</span>line " + esc(x.line) + ": " + esc(x.detail) +
                (x.snippet ? "<br><code>" + esc(x.snippet) + "</code>" : "") + "</li>"; }).join("") + "</ul>";
          } else {
            h += "<p>None of FALSEWORK's checks fired. That is not proof the code is correct, only that it shows none of these fabrication patterns.</p>";
          }
          out.innerHTML = h;
        })
        .catch(function () { out.textContent = "The scan could not reach the server. Try again in a minute."; })
        .then(function () { btn.disabled = false; });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
/* Homepage demo forms (.cpa-form) are driven by script: never let Enter submit and reload the page. Replaces the
   inline onsubmit="return false" that a strict Content-Security-Policy rejects. */
document.addEventListener("submit", function (e) { if (e.target && e.target.matches && e.target.matches("form.cpa-form")) e.preventDefault(); }, true);
