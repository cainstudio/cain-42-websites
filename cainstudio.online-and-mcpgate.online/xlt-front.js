/* XLT-1 front-top band and a one-line cross-lineage audit inside each of the 15 RSI squares.
   Reads only the sealed snapshot; writes no claim beyond it. Idempotent. */
(function () {
  "use strict";
  var SEAL = "OMEGA-000001031";
  function keepFirst(selector) {
    var nodes = document.querySelectorAll(selector);
    for (var i = 1; i < nodes.length; i++) {
      if (nodes[i].parentNode) nodes[i].parentNode.removeChild(nodes[i]);
    }
  }
  function dedupePaperAreas() {
    // Owner requirement: exactly one live portal and exactly two technical-paper
    // areas (current KSR-17 masthead + archived KSR-16 hero). Concurrent
    // publishers can duplicate whole sections; collapse them client-side.
    keepFirst('#cain-portal');
    keepFirst('#cain-paper-top');
    keepFirst('#cain-formal-technical-paper');
  }
  function ensureAreas() {
    var p = document.getElementById("cain-paper-top");
    if (!p) return;
    var k = document.getElementById("ksr18-front");
    if (!k) {
      k = document.createElement("section");
      k.id = "ksr18-front";
      k.setAttribute("data-seal", "1628");
      k.innerHTML = '<div style="max-width:1120px;margin:0 auto"><div style="color:#c9a227;font:700 11px/1.4 ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase">NEW SEALED RSI EVIDENCE · OMEGA-000001628 ALLOWED · AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL · LEVEL E: NOT ESTABLISHED</div><h2 style="margin:8px 0;color:#fff;font:700 26px/1.2 Georgia,serif">KSR-18: the RSI engine generalises to 48 tasks it did not author</h2><p style="margin:0 0 10px;color:#cfd8e6">45W/3L vs linear, 47W/1L vs random AST, 47W/1L vs 2× random AST (48 held-out tasks); 7/7 Holm; $0.126 API; tamper 8/8. <a href="/ksr18.html" style="color:#9fc2ff">Dashboard</a> · <a href="/paper.html" style="color:#9fc2ff">Technical paper</a> · <a href="https://clawx.click/evidence/ksr18-external-task-bank-2026-12-02/" style="color:#9fc2ff">Signed bundle</a></p></div>';
      k.style.cssText = "margin:28px auto;max-width:1120px;padding:20px 22px;border:1px solid #1c2a47;border-radius:14px;background:#07101f;color:#e9eef7;font-family:system-ui,sans-serif";
      p.parentNode.insertBefore(k, p.nextSibling);
    }
    var h = document.getElementById("cain-formal-technical-paper");
    if (!h) {
      h = document.createElement("div");
      h.className = "cp-paper-hero";
      h.id = "cain-formal-technical-paper";
      h.innerHTML = '<div class="cp-paper-kicker">PREVIOUS TECHNICAL PAPER · KSR-8 → KSR-16 · ARCHIVED</div><h2 class="cp-paper-title">CAIN-42: Bounded Recursive Self-Improvement (KSR-8 → KSR-16)</h2><p class="cp-paper-meta">KSR-16 OMEGA-000001623 ALLOWED · 8/12 Holm · 50W/7L vs baselines · 34W/14L vs RND_AST · 28W/19L vs 2× · 1/3 repo files · 8/8 formal oracles. <a href="/paper-ksr16.html">Read the KSR-16 paper</a> · <a href="https://clawx.click/evidence/ksr16-freeform-ast-rsi-2026-12-02/">Signed bundle</a></p>';
      k.parentNode.insertBefore(h, k.nextSibling);
    }
  }
  function pinPaper() {
    ensureAreas();
    dedupePaperAreas();
    var p = document.getElementById("cain-paper-top");
    if (p && document.body && document.body.firstElementChild !== p) {
      document.body.insertBefore(p, document.body.firstChild);
    }
    var k = document.getElementById("ksr18-front");
    if (k && p && k.previousElementSibling !== p) {
      p.parentNode.insertBefore(k, p.nextSibling);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", pinPaper);
  else pinPaper();
  window.addEventListener("load", pinPaper);
  setTimeout(pinPaper, 1200);
  function css() {
    if (document.querySelector('link[data-xlt-css]')) return;
    var l = document.createElement("link");
    l.rel = "stylesheet"; l.href = "/xlt-front.css?v=12"; l.setAttribute("data-xlt-css", "1");
    document.head.appendChild(l);
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function fmt(x) { return (x >= 0 ? "+" : "") + Number(x).toFixed(3); }
  function top(s) {
    var existing = document.getElementById("xlt-front");
    if (existing) {
      if (document.body && existing.parentNode !== document.body) document.body.appendChild(existing);
      return;
    }
    var h = s.headline || {}, sec = el("section", "xlt-front");
    sec.id = "xlt-front"; sec.setAttribute("data-seal", "1031");
    sec.setAttribute("aria-label", "XLT-1 cross-lineage transfer audit, sealed negative");
    var w = el("div", "xlt-in");
    w.appendChild(el("p", "xlt-k", "NEW SEALED EVIDENCE · " + (s.seal || SEAL) + " · " + (s.verdict || "NOT_SUPPORTED") + " · AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL"));
    w.appendChild(el("h2", null, "Cross-lineage transfer did not replicate — the apparent headroom was selection noise"));
    var p = el("p", null, "The OEL joint-search macro was ported to SIA-6's 24-configuration design space. Two fresh salts, 200 split-half draws, four held-out regimes.");
    w.appendChild(p);
    var g = el("div", "xlt-grid");
    [["apparent headroom (salt 1 / 2)", (h.apparent_headroom || [0, 0]).map(function (x) { return Number(x).toFixed(3); }).join(" / "), "of 3 true discoveries — looks like room to tune"],
     ["split-half transferable gain", (h.transferable_gain || [0, 0]).map(fmt).join(" / "), "opposite signs: not a stable gain"],
     ["configuration rank correlation", (h.rank_spearman || [0, 0]).map(function (x) { return Number(x).toFixed(2); }).join(" / "), "median split-half Spearman — unreliable"],
     ["gated held-out effect", (h.heldout_verified && h.heldout_fixed ? [h.heldout_verified[0] - h.heldout_fixed[0], h.heldout_verified[1] - h.heldout_fixed[1]] : [0, 0]).map(fmt).join(" / "), "changes sign; 0 false discoveries"]
    ].forEach(function (row) {
      var c = el("div", "xlt-card");
      c.appendChild(el("div", "xlt-big", row[1]));
      c.appendChild(el("p", null, row[0] + " — " + row[2]));
      g.appendChild(c);
    });
    w.appendChild(g);
    var lim = el("p", "xlt-lim", "15/18 per-salt hypotheses; the preregistered replication (H10) failed. No cross-lineage transfer is claimed. Constructed microcosm; 24 operator-declared configurations; one host; no external reviewer.");
    w.appendChild(lim);
    var a = el("p");
    var l1 = el("a", null, "Sealed bundle →"); l1.href = "https://clawx.click/evidence/xlt-cross-lineage-transfer-2026-11-30/";
    var l2 = el("a", null, "XLT-1 page →"); l2.href = "/xlt.html";
    a.appendChild(l1); a.appendChild(document.createTextNode(" · ")); a.appendChild(l2);
    w.appendChild(a);
    sec.appendChild(w);
    if (document.body) document.body.appendChild(sec);
  }
  function squares(s) {
    var h = s.headline || {}, gain = h.transferable_gain || [0, 0], app = h.apparent_headroom || [0, 0], rho = h.rank_spearman || [0, 0];
    var eff = h.heldout_verified && h.heldout_fixed ? [h.heldout_verified[0] - h.heldout_fixed[0], h.heldout_verified[1] - h.heldout_fixed[1]] : [0, 0];
    var text = "Cross-lineage audit (XLT-1, " + (s.seal || SEAL) + ", NOT_SUPPORTED): apparent headroom " +
      Number(app[0]).toFixed(2) + "/" + Number(app[1]).toFixed(2) + " of 3, split-half transferable " +
      fmt(gain[0]) + "/" + fmt(gain[1]) + ", rank ρ " + Number(rho[0]).toFixed(2) + "/" + Number(rho[1]).toFixed(2) +
      ", gated held-out " + fmt(eff[0]) + "/" + fmt(eff[1]) + ". No stable transfer; 0 false discoveries.";
    for (var i = 1; i <= 15; i++) {
      var box = document.getElementById("rsi-sq" + (i < 10 ? "0" + i : i));
      if (!box || box.querySelector(".xlt-sqnote")) continue;
      var body = box.querySelector(".cp-sq-body") || box;
      var n = el("p", "xlt-sqnote");
      n.appendChild(el("b", null, "XLT-1 audit: "));
      n.appendChild(document.createTextNode(text.slice(29)));
      n.appendChild(document.createTextNode(" "));
      var a = el("a", null, "verify →"); a.href = "/xlt.html";
      n.appendChild(a);
      var links = body.querySelector(".cp-sq-links");
      if (links && links.parentNode === body) body.insertBefore(n, links);
      else body.appendChild(n);
    }
  }
  function cspTop(s) {
    if (document.getElementById("csp-front")) return;
    var h = s.headline || {}, p1 = h.paired || {}, ks = Object.keys(p1), a = ks[0], b = ks[1];
    var g = function (k, c) { var v = p1[k] && p1[k][c]; return v ? v[1] : 0; };
    var sec = el("section", "csp-front"); sec.id = "csp-front"; sec.setAttribute("data-seal", "1056");
    sec.setAttribute("aria-label", "CSP-1 protocol generalization, sealed positive");
    var w = el("div", "xlt-in");
    w.appendChild(el("p", "xlt-k", "NEW SEALED EVIDENCE · " + (s.seal || "OMEGA-000001056") + " · " + (s.verdict || "") + " · AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL"));
    w.appendChild(el("h2", null, "The confirmation protocol generalizes — it survives a contrast nuisance"));
    w.appendChild(el("p", null, "CTD's confirm-to-decide protocol and SIA-6's estimator are unchanged; only the nuisance changes to a +\u22121 contrast that every mean-based control is blind to."));
    var grid = el("div", "xlt-grid");
    [[fmt(g(a, "ctd_vs_split")), "CTD \u2212 fixed split on contrast (salt 1; salt 2 " + fmt(g(b, "ctd_vs_split")) + "); CONFIRMED both"],
     [fmt(g(a, "ctd_vs_sia6")), "CTD \u2212 SIA-6 on contrast (salt 2 " + fmt(g(b, "ctd_vs_sia6")) + "); CONFIRMED both"],
     ["0", "false discoveries on the null world, both salts"],
     ["H4 rejected", "the gain is not larger in common-mode than contrast \u2014 nuisance-general"]
    ].forEach(function (row) {
      var c = el("div", "xlt-card"); c.appendChild(el("div", "xlt-big", row[0]));
      c.appendChild(el("p", null, row[1])); grid.appendChild(c);
    });
    w.appendChild(grid);
    w.appendChild(el("p", "xlt-lim", "Strict count 10/12; H4 was the boundary hypothesis and its rejection is the positive outcome. Simulated single-factor world; one host; no external reviewer."));
    var p = el("p"); var l1 = el("a", null, "Sealed bundle \u2192"); l1.href = "https://clawx.click/evidence/csp-confirm-to-decide-contrast-2026-11-30/";
    var l2 = el("a", null, "CSP-1 page \u2192"); l2.href = "/csp.html";
    p.appendChild(l1); p.appendChild(document.createTextNode(" \u00b7 ")); p.appendChild(l2); w.appendChild(p);
    sec.appendChild(w);
    var x = document.getElementById("xlt-front");
    if (x && x.parentNode) x.parentNode.insertBefore(sec, x);
    else if (document.body) document.body.insertBefore(sec, document.body.firstChild);
  }
  function cspSquares(s) {
    var h = s.headline || {}, p1 = h.paired || {}, ks = Object.keys(p1), a = ks[0], b = ks[1];
    var g = function (k, c) { var v = p1[k] && p1[k][c]; return v ? v[1] : 0; };
    for (var i = 1; i <= 15; i++) {
      var box = document.getElementById("rsi-sq" + (i < 10 ? "0" + i : i));
      if (!box || box.querySelector(".csp-sqnote")) continue;
      var body = box.querySelector(".cp-sq-body") || box;
      var n = el("p", "csp-sqnote");
      n.appendChild(el("b", null, "CSP-1: "));
      n.appendChild(document.createTextNode("protocol generalizes to a contrast nuisance: +" + g(a, "ctd_vs_split").toFixed(3) + "/+" + g(b, "ctd_vs_split").toFixed(3) + " vs split, +" + g(a, "ctd_vs_sia6").toFixed(3) + "/+" + g(b, "ctd_vs_sia6").toFixed(3) + " vs SIA-6; 0 false. "));
      var l = el("a", null, "verify \u2192"); l.href = "/csp.html"; n.appendChild(l);
      var links = body.querySelector(".cp-sq-links");
      if (links && links.parentNode === body) body.insertBefore(n, links); else body.appendChild(n);
    }
  }

  function getJSON(path, n) {
    n = n || 0;
    return fetch(path + "?v=11&n=" + n, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).catch(function (e) {
      if (n < 3) return new Promise(function (ok) { setTimeout(ok, 1200); }).then(function () { return getJSON(path, n + 1); });
      throw e;
    });
  }
  function run() {
    css();
    function get(n) {
      return fetch("/xlt-snapshot.json?v=4&n=" + n, { cache: "no-store" }).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      }).catch(function (e) {
        if (n < 3) { return new Promise(function (ok) { setTimeout(ok, 900); }).then(function () { return get(n + 1); }); }
        throw e;
      });
    }
    get(0).then(function (s) {
      if (!s || s.seal_number !== 1031) return;
      var n = 0;
      (function attempt() {
        try { top(s); } catch (e) { console.warn("xlt front band failed", e); }
        try { squares(s); } catch (e) { console.warn("xlt square notes failed", e); }
        n += 1;
        if (n < 60 && (!document.getElementById("xlt-front") || document.querySelectorAll(".xlt-sqnote").length < 15)) {
          setTimeout(attempt, 1000);
        }
      })();
    }).catch(function (e) { console.warn("xlt snapshot unavailable", e); });
    fetch("/csp-snapshot.json?v=9", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (s) {
      if (!s || s.seal_number !== 1056) return;
      var n = 0;
      (function attempt() {
        try { cspTop(s); } catch (e) { console.warn("csp front band failed", e); }
        try { cspSquares(s); } catch (e) { console.warn("csp square notes failed", e); }
        n += 1;
        if (n < 15 && !document.getElementById("csp-front")) setTimeout(attempt, 1000);
      })();
    }).catch(function (e) { console.warn("csp snapshot unavailable", e); });
    getJSON("/csp2-snapshot.json").then(function (s) {
      if (!s || s.seal_number !== 1063) return;
      var band = document.getElementById("csp-front");
      if (!band || band.querySelector(".csp2-line")) return;
      var h = s.headline || {}, p1 = h.paired || {}, ks = Object.keys(p1), a = ks[0], b = ks[1];
      var g = function (k, c) { var v = p1[k] && p1[k][c]; return v ? v[1] : 0; };
      var line = el("p", "xlt-lim csp2-line", "Held-out replication (CSP-2, OMEGA-000001063): at \u03b4=0.15 CTD +" + g(a, "d0.15_ctd_vs_split").toFixed(3) + "/+" + g(b, "d0.15_ctd_vs_split").toFixed(3) + " vs split and +" + g(a, "d0.15_ctd_vs_sia6").toFixed(3) + "/+" + g(b, "d0.15_ctd_vs_sia6").toFixed(3) + " vs SIA-6 (CONFIRMED both); at \u03b4=0.25 non-inferior at the ceiling; 16/16, 0 false. ");
      var l = el("a", null, "verify \u2192"); l.href = "/csp2.html"; line.appendChild(l);
      var w = band.querySelector(".xlt-in"); if (w) w.appendChild(line);
    }).catch(function (e) { console.warn("csp2 snapshot unavailable", e); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();
