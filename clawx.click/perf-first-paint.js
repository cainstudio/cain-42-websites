/* CAIN-42 fast first paint + progressive boot (v8, 2026-11-28).
   The homepage carries ~75 widget scripts. Booting them all at once froze the
   main thread for seconds; booting them only on scroll moved the freeze into
   the scroll.

   This loader does three things:
   1. A tiny eager set (pinned mark + top chrome) boots immediately.
   2. Everything else is pumped in small chunks (2 scripts every ~120 ms) during
      idle time after `load`, so by the time a visitor scrolls, the widgets are
      already initialised and scrolling never waits for a script.
   3. If a section approaches the viewport before its turn, its scripts jump the
      queue and load immediately (IntersectionObserver, 900 px margin).

   Nothing is removed; window.__cainBootNow() still forces everything.
   AGI: NOT ESTABLISHED. RSI: EXPERIMENTAL. */
(function () {
  "use strict";
  if (window.__cainFastBoot) return;
  window.__cainFastBoot = 1;
  window.__cainStart = 1;

  var dclFired = document.readyState !== "loading";
  var loadFired = document.readyState === "complete";

  function patch(target, isWindow) {
    var orig = target.addEventListener;
    if (!orig) return;
    target.addEventListener = function (type, fn, opts) {
      if (typeof fn === "function") {
        try {
          if (type === "DOMContentLoaded" && (dclFired || document.readyState !== "loading")) {
            fn.call(this, new Event("DOMContentLoaded")); return;
          }
          if (isWindow && type === "load" && (loadFired || document.readyState === "complete")) {
            fn.call(this, new Event("load")); return;
          }
        } catch (e) { setTimeout(function () { throw e; }, 0); }
      }
      return orig.call(this, type, fn, opts);
    };
  }
  window.addEventListener("DOMContentLoaded", function () { dclFired = true; });
  window.addEventListener("load", function () { loadFired = true; });
  patch(document, false);
  patch(window, true);

  var SEL = 'script[type="text/x-cain-src"]';
  function srcOf(n) { return n.getAttribute("data-src") || ""; }

  function load(n) {
    if (!n || n.__cainLoaded) return;
    n.__cainLoaded = 1;
    var tries = n.__cainTries || 0;
    var s = document.createElement("script");
    var src = srcOf(n);
    if (src) s.src = src; else s.text = n.textContent || "";
    s.async = false;
    // Retry a transient network failure instead of leaving a dead widget.
    s.onerror = function () {
      if (tries >= 2) return;
      n.__cainTries = tries + 1;
      n.__cainLoaded = 0;
      setTimeout(function () { load(n); }, 1200 * (tries + 1));
    };
    if (n.parentNode) n.parentNode.replaceChild(s, n);
  }

  function all() { return [].slice.call(document.querySelectorAll(SEL)); }

  /* Which section owns this placeholder (for on-approach priority). */
  function bucketOf(n) {
    var node = n, guard = 0;
    while (node && guard++ < 60) {
      var prev = node.previousElementSibling;
      while (prev) {
        if (prev.tagName === "SECTION") return prev;
        if (prev.querySelector) {
          var inner = prev.querySelector("section");
          if (inner) return inner;
        }
        prev = prev.previousElementSibling;
      }
      node = node.parentElement;
      if (!node || node === document.body) break;
      if (node.tagName === "SECTION") return node;
    }
    return null;
  }

  // Tiny set that must exist before first paint finishes.
  var EAGER = /(cain-top-mark|cluster-status-bar|c42-trustbar|visitor-layer|friendly-home|home-no-names|c42-metrics|live-badges)/;
  // The portal's JavaScript is large; its content is already server-rendered,
  // so it goes first in the progressive queue rather than blocking paint.
  var PORTAL = /(agi-rsi-portal\.js|agi-rsi-portal-ext\.js|omega-portal-ext\.js|agi-rsi-tools-ext\.js|agi-rsi-portal-e\d+\.js)/;

  var eager = [], byBucket = new Map(), loose = [];

  try {
    all().forEach(function (n) {
      var src = srcOf(n);
      if (EAGER.test(src)) { eager.push(n); return; }
      var b = bucketOf(n);
      if (!b) { loose.push(n); return; }
      if (!byBucket.has(b)) byBucket.set(b, []);
      byBucket.get(b).push(n);
    });
  } catch (e) {
    // Never leave the page without its widgets: fall back to the global queue.
    window.__cainErr = String(e);
    loose = all();
  }

  var __p = document.getElementById("cain-portal"); window.__cainDbg = { eager: eager.length, buckets: byBucket.size, loose: loose.length, ph: all().length, rs: document.readyState, portal: !!__p, portalBucketed: !!(__p && byBucket.has(__p)) };
  eager.forEach(load);

  // The live portal at the top is the product. Boot its client explicitly,
  // independent of geometry/observer timing, so it can never be missed.
  var PORTAL = /(?:agi-rsi-portal\.js|omega-portal-ext\.js)/;
  all().forEach(function (n) { if (PORTAL.test(srcOf(n))) load(n); });

  var io = null;
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (!entries[i].isIntersecting) continue;
        var s = entries[i].target;
        io.unobserve(s);
        var list = byBucket.get(s);
        if (list) { byBucket.delete(s); list.forEach(load); }
      }
    }, { rootMargin: "900px 0px 900px 0px" });
    byBucket.forEach(function (_v, s) { io.observe(s); });
  }

  // Synchronous above-the-fold pass: IntersectionObserver callbacks are
  // asynchronous and can be delayed on a busy page. Anything already within
  // one viewport of the top must boot immediately (this is the live portal).
  (function loadAboveFold() {
    var vh = window.innerHeight || 900;
    byBucket.forEach(function (list, s) {
      var r;
      try { r = s.getBoundingClientRect(); } catch (e) { return; }
      if (r.bottom > -900 && r.top < vh + 900) {
        byBucket.delete(s);
        if (io) io.unobserve(s);
        list.forEach(load);
      }
    });
  })();

  // Body-level / global scripts: load after paint, two at a time.
  var looseIdx = 0;
  function loosePump() {
    var n = 0;
    while (looseIdx < loose.length && n < 2) { load(loose[looseIdx++]); n++; }
    if (looseIdx < loose.length) setTimeout(loosePump, 150);
  }

  function afterLoad() {
    if (window.requestIdleCallback) requestIdleCallback(loosePump, { timeout: 1500 });
    else setTimeout(loosePump, 300);
  }

  window.__cainBootNow = function () {
    eager.forEach(load);
    loose.forEach(load); loose = [];
    byBucket.forEach(function (list) { list.forEach(load); });
    byBucket.clear();
  };

  if (document.readyState === "complete") afterLoad();
  else window.addEventListener("load", afterLoad, { once: true });
  setTimeout(function () { if (document.readyState === "complete") afterLoad(); }, 15000);

  // Portal watchdog: the evidence portal at the top is the product, so if its
  // client has not painted the KPIs after 7 s, load its scripts again.
  setTimeout(function () {
    if (document.querySelector(".cp-k")) return;
    var again = all();
    for (var i = 0; i < again.length; i++) {
      if (/agi-rsi-portal\.js|omega-portal-ext\.js/.test(srcOf(again[i]))) load(again[i]);
    }
    if (window.requestIdleCallback) requestIdleCallback(function () {
      if (!document.querySelector(".cp-k")) {
        var s = document.createElement("script");
        s.src = "/agi-rsi-portal.js?v=" + Date.now();
        s.async = false;
        document.body.appendChild(s);
      }
    }, { timeout: 2500 });
  }, 7000);

  /* Deep links: jump the queue for the target section. */
  function bootHash() {
    var h = location.hash; if (!h || h.length < 2) return;
    var el; try { el = document.querySelector(h); } catch (e) { return; }
    if (!el || !el.closest) return;
    var sec = el.closest("section") || el;
    byBucket.forEach(function (list, s) { if (s === sec || s.contains(el)) { byBucket.delete(s); list.forEach(load); } });
    var own = byBucket.get(sec); if (own) { byBucket.delete(sec); own.forEach(load); }
  }
  window.addEventListener("hashchange", bootHash);
  bootHash();
})();
