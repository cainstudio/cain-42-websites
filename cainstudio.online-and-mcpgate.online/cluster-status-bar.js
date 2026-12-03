/* CAIN-42 live PBFT status bar (cainstudio.online, mcpgate.online, clawx.click).
   Also renders the AGI-RSI organism heartbeat drop-down from /agi-rsi-heartbeat.json.
   Every figure in the feed is real: live cluster, /metrics, signed evidence log, evidence
   registry, OMEGA seals, RSI claims/record, history, replication and rank. A failed source is
   shown as "—", never invented. AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL. */
(function () {
  "use strict";
  if (window.__cainClusterBar) return;
  window.__cainClusterBar = 1;
  var CLUSTER = "cain-mr-03", POLL_MS = 15000, TICK_MS = 100;
  var HB_URL = "/agi-rsi-heartbeat.json", HB_OPEN_MS = 5000, HB_IDLE_MS = 30000;
  var API = "/api/v1/live-cluster";
  var started = Date.now(), lastOk = 0, nextAt = Date.now() + 1200, open = false;
  var hbData = null, hbAt = 0, hbBeatSeen = null;
  var root = document.createElement("div");
  root.className = "c42sb";
  root.setAttribute("role", "region");
  root.setAttribute("aria-label", "Live CAIN-42 Byzantine cluster status");
  root.innerHTML =
    '<div class="c42sb-in"><button class="c42sb-main" type="button" aria-expanded="false" aria-controls="c42sb-panel">' +
      '<span class="c42sb-live"><i></i>LIVE</span><b class="c42sb-brand">CAIN-42 PBFT</b><span class="c42sb-cluster">cain-mr-03</span>' +
      '<span class="c42sb-verdict" data-k="verdict">checking…</span><span class="c42sb-fact">quorum <b>3 / 4</b></span>' +
      '<span class="c42sb-fact">height <b data-k="height">—</b></span><span class="c42sb-fact c42sb-views">views <b data-k="views">—</b></span>' +
      '<span class="c42sb-fact c42sb-beat">beat <b data-k="beat">—</b></span>' +
      '<span class="c42sb-clock">seen <b data-k="age">—</b> ago · watch <b data-k="watch">00:00:00</b> · next <b data-k="next">—</b></span>' +
      '<span class="c42sb-hb"><span class="c42sb-heart" aria-hidden="true">❤️</span> live heartbeat</span>' +
      '<span class="c42sb-more">AGI–RSI organism heartbeat ▾</span></button>' +'<span class="c42sb-sites">' +'<a class="c42sb-site" href="https://mcpgate.online/" title="mcpgate.online" aria-label="Open mcpgate.online">MCPGate</a>' +'<a class="c42sb-site cx" href="https://clawx.click/" title="clawx.click" aria-label="Open clawx.click">ClawX</a>' +'</span></div>' +
    '<div class="c42sb-panel" id="c42sb-panel" hidden>' +
      /* ---- AGI-RSI organism heartbeat ---- */
      '<div class="c42hb">' +
        '<div class="c42hb-head">' +
          '<span class="c42hb-dot" aria-hidden="true"></span>' +
          '<b class="c42hb-title">AGI–RSI ORGANISM</b><span class="c42hb-tag">LIVE HEARTBEAT</span>' +
          '<span class="c42hb-state" data-k="hbstate">waiting for the first beat…</span>' +
          '<span class="c42hb-clock"><b data-k="hbclock">—</b> UTC · beat <b data-k="hbbeat">—</b> · last <b data-k="hbage">—</b> ago</span>' +
        '</div>' +
        '<div class="c42hb-tiles" data-k="hbtiles"></div>' +
        '<div class="c42hb-row">' +
          '<div class="c42hb-card c42hb-sparkwrap"><span class="c42hb-lbl">ledger height · recent beats</span><div class="c42hb-spark" data-k="hbspark"></div></div>' +
          '<div class="c42hb-card c42hb-rsi" data-k="hbrsi"></div>' +
        '</div>' +
        '<div class="c42hb-card"><span class="c42hb-lbl">latest evolutions · sealed evidence</span><div class="c42hb-latest" data-k="hblatest"></div></div>' +
        '<div class="c42hb-card"><span class="c42hb-lbl">for AGI–RSI engineers · live endpoints and artifacts</span><div class="c42hb-links" data-k="hbeng"></div></div>' +
        '<div class="c42hb-card"><span class="c42hb-lbl">live links</span><div class="c42hb-links" data-k="hblinks"></div></div>' +
        '<div class="c42hb-agents" data-k="hbagents"></div>' +
        '<div class="c42hb-honesty" data-k="hbhonesty"></div>' +
      '</div>' +
      /* ---- Byzantine cluster (existing) ---- */
      '<div class="c42sb-sect"><span class="c42sb-sectlbl">BYZANTINE CLUSTER · cain-mr-03 · 3 of 4 must agree</span></div>' +
      '<div class="c42sb-grid" data-k="replicas"></div>' +
      '<p class="c42sb-note" data-k="note">Reading the four replicas…</p>' +
      '<div class="c42sb-actions"><button type="button" class="c42sb-btn" data-k="refresh">↻ Check now</button><a class="c42sb-btn" href="/live-cluster.html">Full cluster proof →</a><a class="c42sb-btn" href="/rsi-claims.json">RSI claims JSON →</a><a class="c42sb-btn" href="/agi-evidence-index.html">AGI–RSI evidence →</a><span class="c42sb-stamp">Updated <b data-k="at">—</b> · cluster every 15 s</span></div>' +
    '</div>';
  function q(k) { return root.querySelector('[data-k="' + k + '"]'); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function fmtH(n) { return n == null ? "—" : Number(n).toLocaleString("en-US"); }
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function hms(ms) { var t = Math.floor(ms / 1000); return pad(Math.floor(t / 3600)) + ":" + pad(Math.floor(t / 60) % 60) + ":" + pad(t % 60); }
  function age(ms) { return ms < 1000 ? Math.round(ms) + " ms" : (ms < 60000 ? Math.round(ms / 1000) + " s" : Math.floor(ms / 60000) + " m " + Math.round((ms % 60000) / 1000) + " s"); }
  function dur(s) { if (s == null) return "—"; s = Math.floor(s); if (s < 60) return s + "s"; if (s < 3600) return Math.floor(s / 60) + "m " + (s % 60) + "s"; return Math.floor(s / 3600) + "h " + Math.floor((s % 3600) / 60) + "m"; }
  function cls(v) { return v === "HEALTHY" ? "ok" : v === "DEGRADED" ? "warn" : "bad"; }
  function setVerdict(v) { root.setAttribute("data-state", v); var b = q("verdict"); b.textContent = v; b.className = "c42sb-verdict " + cls(v); }

  /* ---------------------------------------------------------------- cluster */
  function render(s, h) {
    var up = s.replicas.filter(function (r) { return r.reachable; });
    var views = Array.from(new Set(up.map(function (r) { return r.view; })));
    var heights = up.map(function (r) { return r.commit_index || 0; });
    var verdict = (h && h.verdict) || (up.length < 3 ? "HALTED" : (up.length < 4 || views.length > 1 || (Math.max.apply(null, heights) - Math.min.apply(null, heights)) > 2 ? "DEGRADED" : "HEALTHY"));
    setVerdict(verdict);
    q("height").textContent = fmtH(Math.max.apply(null, heights.concat([0])));
    q("views").textContent = views.length ? views.join(" / ") : "—";
    q("replicas").innerHTML = s.replicas.map(function (r) {
      var c = !r.reachable ? "down" : (verdict === "HALTED" ? "warn" : "ok");
      return '<div class="c42sb-rep ' + c + '"><span class="dot"></span><b>' + esc(r.node_id.replace("cain-mr2-", "")) + '</b><small>' + esc((r.region || "").toUpperCase()) + '</small><span class="h">' + (r.reachable ? fmtH(r.commit_index) : "unreachable") + '</span><small>' + (r.reachable ? "view " + esc(r.view) + " · " + (r.gateway_rtt_ms || "?") + " ms" : "no answer") + '</small></div>';
    }).join("");
    var why = (h && h.reasons && h.reasons.length) ? h.reasons.join(" · ") : "All four replicas agree.";
    q("note").textContent = (verdict === "HEALTHY" ? "Quorum healthy: " : verdict === "DEGRADED" ? "Quorum alive, not in lockstep: " : "No quorum: ") + why;
    q("at").textContent = new Date().toLocaleTimeString(); lastOk = Date.now();
  }
  function fetchJSON(url) { return fetch(url, { cache: "no-store", credentials: "same-origin" }).then(function (r) { return r.json(); }); }
  function check() { nextAt = Date.now() + POLL_MS; Promise.all([fetchJSON(API + "/status?cluster=" + CLUSTER), fetchJSON(API + "/health?cluster=" + CLUSTER).catch(function () { return null; })]).then(function (a) { render(a[0], a[1]); }).catch(function () { setVerdict("UNREACHABLE"); q("note").textContent = "The status route did not answer. The page is still up; the cluster view is unknown right now."; }); }

  /* -------------------------------------------------------- heartbeat drop-down */
  function tile(k, v, extra) {
    return '<div class="c42hb-t' + (extra ? " " + extra : "") + '"><span class="c42hb-k">' + esc(k) + '</span><b>' + esc(v) + '</b></div>';
  }
  function renderHB(d) {
    hbData = d; hbAt = Date.now();
    root.setAttribute("data-hb", "ok");
    var c = d.cluster || {}, m = d.metrics || {}, cp = d.checkpoint || {}, reg = d.registry || {},
        se = d.seals || {}, cl = d.claims || {}, rk = d.rank || {}, rp = d.replication || {}, hi = d.history || {};
    var at = d.attestation || {};
    q("hbstate").textContent = (d.status_line || "AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL") + (at.attested ? " · ATTESTED" : " · UNATTESTED");
    q("hbbeat").textContent = fmtH(d.heartbeat);
    q("beat").textContent = fmtH(d.heartbeat);
    if (hbBeatSeen !== null && hbBeatSeen !== d.heartbeat) {
      root.classList.remove("hb-beat");
      void root.offsetWidth;
      root.classList.add("hb-beat");
    }
    hbBeatSeen = d.heartbeat;
    var tiles = [
      tile("cluster", (c.verdict || "—") + (c.height != null ? " · h " + fmtH(c.height) : ""), "wide"),
      tile("decisions", fmtH(m.decisions), "live"),
      tile("signed evidence", fmtH(cp.evidence_records), "live"),
      tile("p50 latency", m.p50_ms != null ? m.p50_ms + " ms" : "—"),
      tile("replicas / quorum", (c.reachable != null ? c.reachable : "—") + " / " + (c.quorum != null ? c.quorum : "—")),
      tile("evidence bundles", fmtH(reg.bundles)),
      tile("bundle files", fmtH(reg.files)),
      tile("pinned claims", (fmtH(reg.pinned_claims)) + (reg.pinned_match != null ? " · " + fmtH(reg.pinned_match) + " match" : "")),
      tile("OMEGA seals", (fmtH(se.allowed)) + " / " + (fmtH(se.count)) + " allowed"),
      tile("RSI claims", fmtH(cl.total) + " · " + ((cl.counts && cl.counts.pos) || 0) + " pos / " + ((cl.counts && cl.counts.neg) || 0) + " neg"),
      tile("history chapters", fmtH(hi.chapters)),
      tile("replication kit", (rp.all_pass ? "ALL PASS · " : "") + fmtH(rp.bundles) + " bundles"),
      tile("SWE-bench rank", (rk.rank != null ? "#" + rk.rank + " / " + rk.of : "—") + (rk.resolved != null ? " · " + fmtH(rk.resolved) + " resolved" : "")),
      tile("latest evolution", (d.latest && d.latest[0]) ? d.latest[0].id + " · " + d.latest[0].status : "—", "wide"),
      tile("beacon uptime", dur(d.beacon_uptime_s)),
      tile("beat interval", (d.beat_interval_s || "—") + " s"),
      tile("state attestation", at.attested ? "ATTESTED" : "UNATTESTED", at.attested ? "live" : "bad"),
      tile("state digest", at.state_digest ? String(at.state_digest).slice(0, 16) + "…" : "—")
    ];
    q("hbtiles").innerHTML = tiles.join("");
    renderSpark(d.series || []);
    renderRSI(d.rsi || {});
    q("hblatest").innerHTML = (d.latest || []).map(function (r) {
      return '<div class="c42hb-ev"><a class="c42hb-eid" href="' + esc(r.page || "#") + '">' + esc(r.id) + '</a>' +
        '<span class="c42hb-v ' + esc(r.class || "part") + '">' + esc(r.status) + '</span>' +
        '<span class="c42hb-seal">' + esc(r.seal || "") + '</span>' +
        (r.evidence ? '<a class="c42hb-ext" href="' + esc(r.evidence) + '" target="_blank" rel="noopener">evidence ↗</a>' : '') + '</div>';
    }).join("") || '<p class="c42sb-note">No claims read yet.</p>';
    function chips(list) {
      return (list || []).map(function (l) {
        return '<a class="c42hb-link ' + esc(l.kind || "") + '" href="' + esc(l.href) + '">' + esc(l.label) + '</a>';
      }).join("");
    }
    q("hbeng").innerHTML = chips(d.engineer_links);
    q("hblinks").innerHTML = chips(d.links);
    q("hbagents").innerHTML = '<span class="c42hb-lbl">collector agents</span>' + (d.agents || []).map(function (a) {
      return '<span class="c42hb-agent ' + (a.ok ? "ok" : "bad") + '">' + esc(a.label || a.agent) + ' · ' + (a.ok ? a.ms + " ms" : "source down") + '</span>';
    }).join("");
    q("hbhonesty").innerHTML = (d.honesty || []).map(function (h) { return '<span>' + esc(h) + '</span>'; }).join("");
  }
  function renderSpark(series) {
    var pts = series.filter(function (p) { return p.height != null; });
    if (pts.length < 2) { q("hbspark").innerHTML = '<span class="c42hb-empty">collecting beats…</span>'; return; }
    var vals = pts.map(function (p) { return p.height; });
    var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals), span = Math.max(1, max - min);
    var w = 600, h = 64, n = pts.length;
    var path = pts.map(function (p, i) { return (i / (n - 1) * w).toFixed(1) + "," + (h - 6 - (p.height - min) / span * (h - 12)).toFixed(1); }).join(" ");
    q("hbspark").innerHTML = '<svg viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" role="img" aria-label="ledger height, last ' + n + ' beats">' +
      '<polyline points="' + path + '" fill="none" stroke="#39ff9c" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" opacity="0.95"/>' +
      '<polyline points="0,' + h + ' ' + path + ' ' + w + ',' + h + '" fill="rgba(57,255,156,0.10)" stroke="none"/></svg>' +
      '<span class="c42hb-sparknote">' + fmtH(min) + " → " + fmtH(max) + " over " + n + " beats</span>";
  }
  function renderRSI(r) {
    var s = r.summary;
    var head = "";
    var parts = [];
    if (s && typeof s === "object") {
      if (s.bounded_positives != null) parts.push(tile("bounded positives", s.bounded_positives, "mini"));
      if (s.negatives != null) parts.push(tile("negative / partial", s.negatives, "mini"));
      if (s.inconclusive != null) parts.push(tile("inconclusive", s.inconclusive, "mini"));
    } else if (typeof s === "string" && s) {
      head = '<p class="c42hb-rsi-sum">' + esc(s) + '</p>';
    }
    var rows = (r.rows || []).map(function (x) {
      return '<div class="c42hb-rsirow"><a href="' + esc(x.url || "#") + '" target="_blank" rel="noopener">' + esc(x.evolution || "") + '</a>' +
        '<span class="c42hb-v ' + (/NOT|CONTRA|FAIL/i.test(x.verdict || "") ? "neg" : /SUPPORT|POSITIVE/i.test(x.verdict || "") ? "pos" : "part") + '">' + esc(x.verdict || "") + '</span>' +
        '<small>' + esc(x.kind || "") + '</small></div>';
    }).join("");
    q("hbrsi").innerHTML = '<span class="c42hb-lbl">RSI record · ' + esc(r.generated_at || "") + '</span>' + head +
      (parts.length ? '<div class="c42hb-tiles mini">' + parts.join("") + '</div>' : '') +
      (rows || '<span class="c42hb-empty">No RSI rows read yet.</span>');
  }
  function hbFetch() {
    return fetchJSON(HB_URL + "?t=" + Date.now()).then(function (d) { if (d && d.schema) renderHB(d); })
      .catch(function () { if (!hbData) q("hbstate").textContent = "heartbeat feed unreachable — showing cluster only"; });
  }
  function hbTick() {
    var now = Date.now();
    if (hbData) {
      var t = Date.parse(hbData.generated_at || "");
      if (!isNaN(t)) q("hbage").textContent = age(Math.max(0, now - t));
    }
    var d = new Date();
    q("hbclock").textContent = pad(d.getUTCHours()) + ":" + pad(d.getUTCMinutes()) + ":" + pad(d.getUTCSeconds());
    if (open && now - hbAt > HB_OPEN_MS) hbFetch();
    else if (now - hbAt > HB_IDLE_MS) hbFetch();
  }

  function tick() { var now = Date.now(); q("age").textContent = lastOk ? age(now - lastOk) : "—"; q("watch").textContent = hms(now - started); q("next").textContent = Math.max(0, Math.ceil((nextAt - now) / 1000)) + "s"; if (now >= nextAt) check(); }
  function boot() {
    var spin = document.createElement("img");          /* spinning CAIN-42 mark, pinned to the bar's top-right corner */
    spin.className = "c42sb-corner"; spin.src = "/icon/cain-v5.svg"; spin.alt = ""; spin.setAttribute("aria-hidden", "true");
    spin.width = 28; spin.height = 28;
    root.appendChild(spin);
    document.body.insertBefore(root, document.body.firstChild);
    var main = root.querySelector(".c42sb-main"), panel = root.querySelector(".c42sb-panel");
    main.addEventListener("click", function () {
      open = !open; panel.hidden = !open; main.setAttribute("aria-expanded", String(open)); root.classList.toggle("open", open);
      if (open) { hbFetch(); check(); }
    });
    q("refresh").addEventListener("click", function (e) { e.stopPropagation(); check(); hbFetch(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && open) { open = false; panel.hidden = true; main.setAttribute("aria-expanded", "false"); root.classList.remove("open"); } });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) { check(); hbFetch(); } });
    setInterval(tick, TICK_MS); setInterval(hbTick, 1000);
    check(); hbFetch();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  window.cainClusterBar = { refresh: check, heartbeat: hbFetch, state: function () { return root.getAttribute("data-state"); } };
})();
