/* AGENTIC 75 live showcase (cainstudio.online, mcpgate.online, clawx.click, Hugging Face).
   Reads the live catalog and renders: the live count, the newest product, and the 75 public product names.
   Every name links to its product page, which carries the live try-it engine and the signed-sample verifier.
   Nothing is typed into the page, so it never goes stale. */
(function () {
  "use strict";
  var boxes = document.querySelectorAll("[data-a75-live]");
  if (!boxes.length) return;
  var HOSTS = /(^|\.)(cainstudio\.online|mcpgate\.online|clawx\.click)$/;
  var API = HOSTS.test(location.hostname) ? "" : "https://cainstudio.online";
  var X = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };
  fetch(API + "/agentic-products.json", { cache: "no-store" }).then(function (r) {
    if (!r.ok) throw new Error(r.status); return r.json();
  }).then(function (d) {
    var all = (d.products || []).slice().sort(function (a, b) { return a.rank - b.rank; });
    var live = all.filter(function (p) { return p.live_seq; }).sort(function (a, b) { return b.live_seq - a.live_seq; });
    var k = d.counts || {}, n = k.DELIVERABLE || live.length, newest = live[0];
    var html = '<div class="a75l-top"><span class="a75l-kick">AGENTIC 75 · LIVE IN PRODUCTION</span>' +
      '<b class="a75l-n">' + n + ' of 75</b><span class="a75l-sub">the top 75 agentic-AI developments of 2026, ' +
      'each turned into a CAIN-42 product with a real engine, a public try-it and a signed sample.</span></div>' +
      '<div class="a75l-bar" role="img" aria-label="' + n + ' of 75 live"><i style="width:' + (100 * n / 75).toFixed(1) + '%"></i></div>' +
      '<p class="a75l-mix">' + n + ' live · ' + (k.PILOT || 0) + ' pilot · ' + (k.ADVISORY || 0) + ' advisory · ' +
      (k.DESIGN || 0) + ' design (every status published)</p>';
    if (newest) {
      var dn = newest.display_name || newest.name;
      html += '<div class="a75l-new"><span class="a75l-tag">NEWEST · #' + X(newest.rank) + ' of the Top 75</span>' +
        '<h3><a href="https://cainstudio.online/agentic-products/' + X(newest.sku) + '">' + X(dn) + '</a></h3>' +
        '<p><b>' + X(newest.name) + '</b> — ' + X(newest.tagline) + '. ' + X(newest.outcome) + '</p>' +
        '<p class="a75l-links"><a href="https://cainstudio.online/agentic-products/' + X(newest.sku) + '">Run it live + verify it</a>' +
        (newest.evidence_url ? ' · <a href="' + X(newest.evidence_url) + '">Signed sample on clawx.click</a>' : '') +
        ' · <a href="https://cainstudio.online' + X(newest.development_url) + '">The 2026 development</a></p></div>';
    }
    html += '<h2 class="a75l-h2">The 75 products. Click any name to run it live.</h2>' +
      '<div class="a75l-grid">' + all.map(function (p) {
        var name = p.display_name || p.name;
        return '<a class="a75l-card" href="https://cainstudio.online/agentic-products/' + X(p.sku) + '" ' +
          'title="' + X(p.name) + '">' +
          '<b>' + X(name) + '</b><span>' + X(p.name) + '</span>' +
          '<em>#' + X(p.rank) + ' · ' + (p.live_seq ? 'LIVE ENGINE' : X(p.status)) + ' · try it &rarr;</em></a>';
      }).join("") + '</div>';
    for (var i = 0; i < boxes.length; i++) boxes[i].innerHTML = html;
  }).catch(function () {
    for (var i = 0; i < boxes.length; i++) boxes[i].innerHTML =
      '<p class="a75l-sub">The Agentic 75 catalog is at <a href="https://cainstudio.online/agentic-products">cainstudio.online/agentic-products</a>.</p>';
  });
})();
