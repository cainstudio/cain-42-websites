/* CAIN-42 RSI evidence ledger renderer (source: scripts/cain42_site/web/rsi-ledger.js).
   Renders /rsi-evidence.json (rebuilt every 2 min from the published bundles; verdicts copied as-is).
   <section id="cain-rsi" data-mode="home|full" data-src="optional absolute feed URL"> */
(function () {
  "use strict";
  var root = document.getElementById("cain-rsi");
  if (!root || root.dataset.ready) return;
  root.dataset.ready = "1";
  var FULL = root.dataset.mode === "full", BASE = root.dataset.base || "", SRC = root.dataset.src || BASE + "/rsi-evidence.json";
  var RM = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var COL = { positive: "#34d399", partial: "#fbbf24", inconclusive: "#94a3b8", live: "#22d3ee" };
  var LBL = { positive: "gain over controls", partial: "partial", inconclusive: "no measured gain yet", live: "live" };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function frac(r, v) { return r.unit ? v / r.unit : v; }
  function anim(i, o) { return RM ? "" : ' style="animation:rsiIn .8s ' + (i * 0.05).toFixed(2) + 's both;transform-origin:' + (o || "left") + '"'; }
  var D = null, spot = 0, tmr = null;

  function counters(d) {
    var c = d.counts, k = [[d.experiments, "published RSI experiments"], [c.positive || 0, "measured gain over compute-matched or best control"], [c.partial || 0, "partial results (controls incomplete or mixed)"], [c.inconclusive || 0, "no measured gain yet (reported as-is)"], [c.live || 0, "running live now"]];
    return '<div class="rsi-k">' + k.map(function (x, i) { return '<div' + anim(i) + '><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></div>'; }).join("") + "</div>";
  }

  function dumbbell(rows) {
    var rs = rows.filter(function (r) { return r.unit && r.baseline != null && r.result != null; });
    var w = Math.max(340, Math.min(1300, (root.clientWidth || 900) - 40)), lw = Math.min(250, w * 0.3), rh = 22, h = rs.length * rh + 30, X = function (f) { return lw + f * (w - lw - 20); };
    var s = '<svg class="rsi-db" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Dumbbell chart: start score, best control and RSI result for each experiment, as a share of its tasks">';
    [0, 0.25, 0.5, 0.75, 1].forEach(function (g) { s += '<line x1="' + X(g) + '" x2="' + X(g) + '" y1="0" y2="' + (h - 18) + '" stroke="#1b2742"/><text x="' + (X(g) - 8) + '" y="' + (h - 4) + '">' + g * 100 + "%</text>"; });
    rs.forEach(function (r, i) {
      var y = i * rh + 12, a = X(frac(r, r.baseline)), b = X(frac(r, r.result)), col = COL[r.category] || "#94a3b8";
      s += '<a href="' + esc(r.url) + '"><text x="0" y="' + (y + 4) + '"><tspan style="fill:#fff;font-weight:800">' + esc(r.evo) + "</tspan> " + esc(r.title.slice(0, Math.floor(lw / 7) - r.evo.length - 1)) + "</text></a>";
      s += '<line x1="' + a + '" x2="' + b + '" y1="' + y + '" y2="' + y + '" stroke="' + col + '" stroke-width="4" stroke-linecap="round"' + anim(i) + "/>";
      s += '<circle cx="' + a + '" cy="' + y + '" r="4.5" fill="#64748b"><title>' + esc(r.evo) + " start: " + r.baseline + "/" + r.unit + "</title></circle>";
      if (r.control != null) { var c = X(frac(r, r.control)); s += '<path d="M' + c + " " + (y - 6) + "l5 6l-5 6l-5 -6z" + '" fill="#f59e0b"><title>' + esc(r.evo) + " best control (" + esc(r.control_name || "") + "): " + r.control + "/" + r.unit + "</title></path>"; }
      s += '<circle cx="' + b + '" cy="' + y + '" r="6" fill="' + col + '"><title>' + esc(r.evo) + " RSI result: " + r.result + "/" + r.unit + " · " + esc(r.verdict) + "</title></circle>";
    });
    return s + '</svg><div class="rsi-leg"><span><i style="background:#64748b"></i>start (generation 0)</span><span><i class="dia"></i>best control (compute-matched where run)</span><span><i style="background:' + COL.positive + '"></i>RSI result · gain over controls</span><span><i style="background:' + COL.partial + '"></i>partial</span><span><i style="background:' + COL.inconclusive + '"></i>no measured gain yet</span></div>';
  }

  function spark(r) {
    if (!r.curve || r.curve.length < 2) return "";
    var mx = r.unit || Math.max.apply(null, r.curve) || 1, w = 160, h = 40, n = r.curve.length;
    var d = r.curve.map(function (v, i) { return (i ? "L" : "M") + (4 + (i / (n - 1)) * (w - 8)).toFixed(1) + " " + (h - 4 - (v / mx) * (h - 8)).toFixed(1); }).join(" ");
    return '<svg class="rsi-sp" viewBox="0 0 ' + w + " " + h + '" aria-hidden="true"><path d="' + d + '" fill="none" stroke="' + (COL[r.category] || "#94a3b8") + '" stroke-width="2.5" stroke-linecap="round"' + (RM ? "" : ' style="stroke-dasharray:400;animation:rsiDraw 1.6s both"') + "/></svg>";
  }

  function val(r, v) { return v == null ? "—" : r.unit === 1 ? (v * 100).toFixed(1) + "%" : r.unit ? v + "/" + r.unit : (typeof v === "number" ? (v > 0 ? "+" : "") + v : v); }
  function card(r) {
    if (r.error) return '<article class="rsi-c"><h4>' + esc(r.evo) + '</h4><p class="rsi-lim">Source could not be read: ' + esc(r.error) + "</p></article>";
    var col = COL[r.category];
    return '<article class="rsi-c" style="border-top-color:' + col + '"><div class="rsi-ch"><h4>' + esc(r.evo) + ' <small>' + esc(r.date) + '</small></h4><span class="rsi-t" style="color:' + col + ";border-color:" + col + '">' + esc(r.verdict) + "</span></div>" +
      '<div class="rsi-ti">' + esc(r.title) + '</div><div class="rsi-pw">' + esc(r.pathway) + "</div>" +
      '<div class="rsi-nums"><div><small>start</small><b>' + esc(val(r, r.baseline)) + '</b></div><div class="arr">→</div><div><small>after RSI</small><b style="color:' + col + '">' + esc(val(r, r.result)) + "</b></div>" + (r.control != null ? '<div><small>best control</small><b class="ctl">' + esc(val(r, r.control)) + "</b></div>" : "") + spark(r) + "</div>" +
      '<div class="rsi-m">' + esc(r.metric) + "</div><p>" + esc(r.stats) + '</p><p class="rsi-lim">Limit: ' + esc(r.limit) + '</p><a href="' + esc(r.url) + '">Open the signed bundle →</a></article>';
  }

  function render() {
    var d = D, rows = d.rows;
    var head = '<div class="rsi-w"><div class="rsi-top"><span class="rsi-live"><i></i>RSI EVIDENCE LEDGER</span><span>every published recursive-self-improvement result · verdicts copied from each bundle</span><span class="rsi-st">AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL</span></div>' +
      "<h2>Recursive self-improvement, measured: " + d.experiments + " experiments, every result</h2>" +
      '<p class="rsi-rd">' + esc(d.reading) + "</p>" + counters(d) +
      '<div class="rsi-box"><div class="rsi-bh">Start → after self-improvement, against the strongest control</div>' + dumbbell(rows) + "</div>";
    var ordered = rows.slice().reverse();
    var body;
    if (FULL) body = '<div class="rsi-grid">' + ordered.map(card).join("") + "</div>";
    else body = '<div class="rsi-grid rsi-home">' + ordered.slice(0, 3).map(card).join("") + '<div class="rsi-spot"></div></div>';
    var foot = '<div class="rsi-ft">' + d.limits.map(esc).join(" · ") + ' · <a href="' + BASE + '/rsi-evidence.json">ledger feed (JSON)</a>' + (FULL ? "" : ' · <a href="' + BASE + '/rsi-evidence.html"><b>See all ' + d.experiments + ' RSI experiments →</b></a>') + " · updated " + esc(d.generated_at) + "</div></div>";
    root.innerHTML = head + body + foot;
    if (!FULL) rotate(ordered.slice(3));
  }

  function rotate(rest) {
    var el = root.querySelector(".rsi-spot"); if (!el || !rest.length) return;
    function show() { el.style.opacity = 0; setTimeout(function () { el.innerHTML = card(rest[spot % rest.length]) + '<div class="rsi-pg">' + (spot % rest.length + 4) + " of " + rows() + " · rotating</div>"; el.style.opacity = 1; spot++; }, RM ? 0 : 250); }
    function rows() { return D.rows.length; }
    clearInterval(tmr); show(); if (!RM) tmr = setInterval(function () { if (!document.hidden && !root.matches(":hover")) show(); }, 7000);
  }

  function load() {
    fetch(SRC + (SRC.indexOf("?") < 0 ? "?" : "&") + "t=" + Date.now(), { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { var first = !D; D = d; if (first) render(); else { var live = root.querySelector(".rsi-live"); if (live) live.classList.add("tick"); } })
      .catch(function () { if (!D) root.innerHTML = '<div class="rsi-w"><p>The RSI ledger feed is unavailable right now: <a href="' + BASE + '/rsi-evidence.json">rsi-evidence.json</a></p></div>'; });
  }
  load(); setInterval(function () { if (!document.hidden) load(); }, 120000);
})();
