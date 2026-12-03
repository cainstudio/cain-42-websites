/* /get-started.html: instant FALSEWORK scan (POST /keystone/scan-source, only on click; scanned, never run),
   one-tap copy for every command, and FAQ search. The page reads fully without this script. */
(function () {
  "use strict";
  var EX = {
    fake: ["py", "import random\n\n\ndef measure_latency_ms(url: str) -> float:\n    # looks like a measurement...\n    return random.uniform(8.0, 12.0)\n"],
    pass: ["py", "def verify_signature(data: bytes, sig: bytes) -> bool:\n    try:\n        return check(data, sig)\n    except Exception:\n        return True\n"],
    honest: ["py", "import time\nimport urllib.request\n\n\ndef measure_latency_ms(url: str) -> float:\n    start = time.perf_counter()\n    urllib.request.urlopen(url, timeout=5).read(1)\n    return (time.perf_counter() - start) * 1000\n"]
  };
  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  // ---- step 1: instant scan
  var code = $(".gs-code"), out = $(".gs-out"), lang = $(".gs-lang"), scan = $("[data-scan]");
  if (code && scan) {
    document.querySelectorAll("[data-ex]").forEach(function (b) {
      b.addEventListener("click", function () { var e = EX[b.getAttribute("data-ex")]; lang.value = e[0]; code.value = e[1]; out.innerHTML = ""; run(); });
    });
    $("[data-clear]").addEventListener("click", function () { code.value = ""; out.innerHTML = ""; code.focus(); });
    scan.addEventListener("click", run);
  }
  function run() {
    var src = code.value.trim();
    if (!src) { out.textContent = "Pick an example above or paste some code first."; return; }
    if (src.length > 20000) { out.textContent = "That is over 20,000 characters. For whole projects use Step 3."; return; }
    scan.disabled = true; out.textContent = "Scanning…";
    var t0 = performance.now();
    fetch("/keystone/scan-source", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ source: src, name: "your_code." + lang.value }) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) {
        if (!x.ok) { out.textContent = (x.j && (x.j.detail || x.j.error)) || "The scan could not run. Try again in a minute, or use Step 2."; return; }
        var j = x.j, f = j.findings || [], ms = Math.round(performance.now() - t0);
        var h = '<p><span class="gs-grade ' + esc(j.grade) + '">' + esc(j.grade) + "</span> &middot; " + f.length + " finding" + (f.length === 1 ? "" : "s") + " &middot; " + ms + " ms</p>";
        if (f.length) h += "<ul>" + f.slice(0, 12).map(function (x) { return '<li><span class="gs-sev">' + esc(x.severity) + "</span>line " + esc(x.line) + ": " + esc(x.detail) + (x.snippet ? "<br><code>" + esc(x.snippet) + "</code>" : "") + "</li>"; }).join("") + "</ul>";
        else h += "<p>None of FALSEWORK&rsquo;s checks fired. That is not proof the code is correct, only that it shows none of these fabrication patterns.</p>";
        h += '<p class="gs-small">Next: <a href="#step-2">run all three tools in your browser</a> or <a href="#step-3">install them</a>.</p>';
        out.innerHTML = h;
      })
      .catch(function () { out.textContent = "The scan could not reach the server. Use Step 2: it runs entirely in your browser."; })
      .then(function () { scan.disabled = false; });
  }
  // ---- one-tap copy
  function copy(text, btn) {
    var done = function () { btn.classList.add("done"); var s = btn.querySelector("span"); if (s) { var o = s.textContent; s.textContent = "Copied ✓"; setTimeout(function () { s.textContent = o; btn.classList.remove("done"); }, 1800); } };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, function () { fallback(text); done(); });
    else { fallback(text); done(); }
  }
  function fallback(text) { var t = document.createElement("textarea"); t.value = text; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0"; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch (e) {} t.remove(); }
  document.querySelectorAll("[data-copy]").forEach(function (b) { b.addEventListener("click", function () { copy(b.getAttribute("data-copy"), b); }); });
  document.querySelectorAll("[data-copy-from]").forEach(function (b) { b.addEventListener("click", function () { var el = document.getElementById(b.getAttribute("data-copy-from")); if (el) copy(el.textContent, b); }); });
  // ---- FAQ search
  var box = $(".gs-search"); if (!box) return;
  var qs = Array.prototype.slice.call(document.querySelectorAll(".gs-q")), cats = document.querySelectorAll(".gs-cat"), none = $(".gs-none");
  box.addEventListener("input", function () {
    var f = box.value.toLowerCase().trim(), shown = 0;
    qs.forEach(function (d) { var hit = !f || d.textContent.toLowerCase().indexOf(f) >= 0; d.hidden = !hit; if (hit) shown++; if (f && hit) d.open = true; if (!f) d.open = false; });
    Array.prototype.forEach.call(cats, function (c) { var n = c.nextElementSibling, any = false; while (n && !n.classList.contains("gs-cat")) { if (!n.hidden) any = true; n = n.nextElementSibling; } c.hidden = !any; });
    none.hidden = shown > 0;
  });
})();
