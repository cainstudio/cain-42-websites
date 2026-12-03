/* /checks-itself.html: live counter for the 42-second self-check, read from this site's published status JSON.
   Values are inserted with textContent; no third-party scripts, no trackers. */
(function () {
  "use strict";
  var LIVE = "/evidence/keystone-codebase-scan-live.json";
  var $ = function (id) { return document.getElementById(id); };
  var last = null;

  function fmt(n) { return typeof n === "number" ? n.toLocaleString("en-US") : "—"; }
  function secs(iso) { return Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000)); }

  function paint() {
    if (!last) return;
    var age = secs(last.last_checked_at), iv = last.interval_s || 42;
    var fresh = age < 3 * iv;
    $("ci-dot").className = "ci-dot" + (fresh ? " on" : "");
    $("ci-state").textContent = fresh ? "Live" : "Self-check paused";
    $("ci-n").textContent = fmt(last.tick_n);
    $("ci-ago").textContent = age < 90 ? age + " s ago" : Math.round(age / 60) + " min ago";
    $("ci-next").textContent = fresh ? (age < iv ? (iv - age) + " s" : "now") : "—";
    var bar = $("ci-bar");
    if (bar) bar.style.width = Math.min(100, Math.round(100 * Math.min(age, iv) / iv)) + "%";
  }

  function load() {
    fetch(LIVE, { cache: "no-store", credentials: "omit" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d) return;
        last = d;
        $("ci-files").textContent = fmt(d.files_tracked);
        $("ci-head").textContent = d.chain_head ? String(d.chain_head).slice(0, 16) + "…" : "—";
        $("ci-head").title = d.chain_head || "";
        $("ci-since").textContent = d.first_tick_at ? d.first_tick_at.replace("T", " ").replace("Z", " UTC") : "—";
        paint();
      })
      .catch(function () {});
  }

  // share links carry this page's own URL; plain links, nothing loads from the networks until a visitor clicks
  var url = location.origin + "/checks-itself.html";
  var text = "CAIN-42 checks its own code every 42 seconds, and publishes every check, hash-chained, live.";
  var share = {
    "sh-x": "https://twitter.com/intent/tweet?text=" + encodeURIComponent(text) + "&url=" + encodeURIComponent(url),
    "sh-li": "https://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent(url),
    "sh-hn": "https://news.ycombinator.com/submitlink?u=" + encodeURIComponent(url) + "&t=" + encodeURIComponent("CAIN-42 checks its own code every 42 seconds"),
    "sh-mail": "mailto:?subject=" + encodeURIComponent("CAIN-42 checks its own code every 42 seconds") + "&body=" + encodeURIComponent(text + "\n\n" + url)
  };
  Object.keys(share).forEach(function (id) { var a = $(id); if (a) a.href = share[id]; });
  var cp = $("sh-copy");
  if (cp) cp.addEventListener("click", function () {
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () {
      cp.textContent = "Link copied ✓"; setTimeout(function () { cp.textContent = "Copy link"; }, 1600);
    }).catch(function () { window.prompt("Copy this link:", url); });
  });
  var cu = $("ci-curl");
  if (cu) cu.textContent = "curl -s " + location.origin + LIVE;

  load();
  setInterval(function () { if (!document.hidden) load(); }, 10000);
  setInterval(paint, 1000);
})();
