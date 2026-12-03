/* /cain-42.html live tiles: every figure is read at load time from this site's public routes and evidence files.
   Values are inserted with textContent; no third-party scripts. */
(function () {
  "use strict";
  function get(u, json) {
    return fetch(u, { cache: "no-store", credentials: "omit", headers: json ? { accept: "application/json" } : {} })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  function set(id, big, small, ok) {
    var b = document.getElementById(id);
    if (!b) return;
    b.querySelector("b").textContent = big;
    if (small) b.querySelector("span").textContent = small;
    b.classList.toggle("on", !!ok);
  }
  function fmt(n) { return typeof n === "number" ? n.toLocaleString("en-US") : "—"; }

  var inventionsLoaded = false;
  function load() {
    get("/api/v1/quorum/status").then(function (d) {
      if (d && d.health) set("lv-quorum", d.health === "HALTED" ? "HALTED" : "LIVE", "PBFT cluster " + d.cluster_id + ": " + d.n + " replicas, " + d.quorum + " must agree", d.health !== "HALTED");
    });
    get("/catalog", true).then(function (d) {
      var a = d && d.availability;
      if (a) set("lv-services", fmt(a.available) + " / " + fmt(a.total), "hosted AI services answering right now", a.available > 0);
    });
    get("/evidence/keystone-codebase-scan-live.json").then(function (d) {
      if (!d) return;
      var fresh = (Date.now() - Date.parse(d.last_checked_at)) < 3 * (d.interval_s || 42) * 1000;
      set("lv-check", "#" + fmt(d.tick_n), "self-checks of its own code, one every " + d.interval_s + " s", fresh);
    });
    get("/api/v1/ledgers/keystone/verify").then(function (d) {
      if (d && typeof d.valid === "boolean") set("lv-ledger", d.valid ? fmt(d.records) + " ✓" : "BROKEN", "KEYSTONE signed fix records, chain re-verified now", d.valid);
    });
    get("/cain-ecosystem.json").then(function (d) {
      var c = d && d.counts;
      if (c) {
        set("st-products", fmt(c.products), "products and features, " + fmt(c.live) + " of them live", true);
        set("st-services", fmt(c.hosted_services), "hosted AI services, one API key", true);
      }
      if (d && d.library && d.library.pages_total) set("st-library", fmt(d.library.pages_total), "pages in the evidence library", true);
    });
    if (!inventionsLoaded) get("/invention-atlas.json").then(function (d) {      // large file: read once
      var s = d && d.summary;
      if (!s || !s.by_tier) return;
      inventionsLoaded = true;
      var n = Object.keys(s.by_tier).reduce(function (a, k) { return a + s.by_tier[k]; }, 0);
      set("st-inventions", fmt(n), "inventions catalogued from the code, " + fmt(s.tested_count) + " with tests", true);
    });
    get("/top100-products.json").then(function (d) {
      var n = d && d.products ? d.products.length : 0;
      if (n) { set("lv-top100", fmt(n), "products in the Top 100, each with a live demo", true); set("st-top100", fmt(n), "Top 100 products with live demos", true); }
    });
  }

  var url = location.origin + "/cain-42.html";
  var text = "CAIN-42 is a Byzantine trust fabric for autonomous AI: the CAIN-42 Studio platform and its suite of hundreds of products, services and inventions, with live proof, on one page.";
  var share = {
    "sh-x": "https://twitter.com/intent/tweet?text=" + encodeURIComponent(text) + "&url=" + encodeURIComponent(url),
    "sh-li": "https://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent(url),
    "sh-hn": "https://news.ycombinator.com/submitlink?u=" + encodeURIComponent(url) + "&t=" + encodeURIComponent("CAIN-42: a Byzantine trust fabric for autonomous AI"),
    "sh-mail": "mailto:?subject=" + encodeURIComponent("CAIN-42: a Byzantine trust fabric for autonomous AI") + "&body=" + encodeURIComponent(text + "\n\n" + url)
  };
  Object.keys(share).forEach(function (id) { var a = document.getElementById(id); if (a) a.href = share[id]; });
  var cp = document.getElementById("sh-copy");
  if (cp) cp.addEventListener("click", function () {
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () {
      cp.textContent = "Link copied ✓"; setTimeout(function () { cp.textContent = "Copy link"; }, 1600);
    }).catch(function () { window.prompt("Copy this link:", url); });
  });

  load();
  setInterval(function () { if (!document.hidden) load(); }, 42000);
})();
