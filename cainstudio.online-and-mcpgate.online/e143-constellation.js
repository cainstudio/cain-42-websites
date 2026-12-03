/* CAIN-42 E143 · 30-view evidence constellation (renderer).
   Data: /e143-constellation.json (signed snapshot, republished every 120 s from verified evidence only).
   Privacy: no cookies, no identifier, no fingerprinting, nothing sent anywhere. One small record
   (a view order and a position) is kept in this browser's localStorage; "Reset" deletes it and
   "Don't remember" stops writing it. */
(function () {
  "use strict";
  var root = document.getElementById("cain-e143");
  if (!root) return;
  var SITE = root.getAttribute("data-site") || "studio";
  var SRC = root.getAttribute("data-src") || "/e143-constellation.json";
  var KEY = "cain42.e143.views.v1";
  var N = 30;
  var snap = null, cur = null;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function num(v, f) {
    if (v == null || v === "" || isNaN(v)) return v == null ? "—" : esc(v);
    v = +v;
    if (f === "+0.000") return (v >= 0 ? "+" : "") + v.toFixed(3);
    if (f === "0.0%") return (v * 100).toFixed(1) + "%";
    if (f === "0.00") return v.toFixed(2);
    return Math.abs(v) < 10 ? v.toFixed(3) : String(Math.round(v));
  }
  function store() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function forget() { try { localStorage.removeItem(KEY); } catch (e) {} }

  // site-specific first view: registry/reproducibility on clawx, governance on mcpgate, overview on studio
  var FIRST = { clawx: 27, mcpgate: 26, studio: 0 };
  function shuffle(first) {
    var a = [], i, j, t;
    for (i = 0; i < N; i++) if (i !== first) a.push(i);
    for (i = a.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; }
    return [first].concat(a);
  }
  function pickView() {
    var q = new URLSearchParams(location.search).get("e143view");
    var h = (location.hash || "").match(/^#e143-(.+)$/);
    var want = q || (h && h[1]);
    if (want) {
      for (var i = 0; i < snap.views.length; i++) {
        if (snap.views[i].slug === want || String(i + 1) === String(want)) return i;
      }
    }
    var st = store();
    if (st && st.optout) return snap.featured_view % N;
    if (!st || !st.order || st.order.length !== N) st = { order: shuffle(FIRST[SITE] || 0), pos: -1 };
    st.pos += 1;
    if (st.pos >= N) { st = { order: shuffle(st.order[N - 1] === 0 ? 1 : 0), pos: 0 }; }   // a new cycle, reshuffled
    save(st);
    return st.order[st.pos];
  }

  // ------------------------------------------------------------ charts (inline SVG)
  function provHTML(p) {
    if (!p) return "";
    var r = [["Source", p.source], ["Measured", p.measured], ["Sample", p.n], ["Baseline", p.baseline],
             ["Method", p.method], ["Interval", p.ci], ["Verification", p.verification], ["Experiments", p.experiment_ids]];
    var s = r.filter(function (x) { return x[1] != null && x[1] !== ""; }).map(function (x) {
      return "<span><b>" + esc(x[0]) + ":</b> " + esc(x[1]) + "</span>";
    }).join(" ");
    return '<div class="pv">' + s + (p.evidence ? ' <a href="' + esc(p.evidence) + '" rel="noopener">evidence ↗</a>' : "") + "</div>";
  }
  function fig(b, inner) {
    return '<figure class="fg"><figcaption>' + esc(b.title || "") + "</figcaption>" + inner + provHTML(b.prov) + "</figure>";
  }
  function forest(b) {
    var rows = b.rows || [], lo = 0, hi = 0;
    rows.forEach(function (r) {
      var c = r.ci || [r.mean, r.mean];
      lo = Math.min(lo, c[0] == null ? 0 : c[0], r.mean || 0); hi = Math.max(hi, c[1] == null ? 0 : c[1], r.mean || 0);
    });
    var pad = (hi - lo) * 0.1 || 0.01; lo -= pad; hi += pad;
    var W = 560, L = 150, R = 120, rh = 26, H = rows.length * rh + 30;
    var x = function (v) { return L + (v - lo) / (hi - lo) * (W - L - R); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(b.title) + '">';
    s += '<line x1="' + x(0) + '" y1="4" x2="' + x(0) + '" y2="' + (H - 22) + '" class="ax"/>';
    if (b.practical) s += '<line x1="' + x(b.practical) + '" y1="4" x2="' + x(b.practical) + '" y2="' + (H - 22) + '" class="pr"/>';
    rows.forEach(function (r, i) {
      var y = 16 + i * rh, c = r.ci || [r.mean, r.mean];
      var ok = /^SUPPORTED/.test(r.verdict || ""), cls = ok ? "ok" : (/UNDERPOWERED|secondary/.test(r.verdict || "") ? "na" : "no");
      s += '<text x="4" y="' + (y + 4) + '" class="lb">' + esc(r.id + " " + (r.treatment || "")).slice(0, 24) + "</text>";
      if (c[0] != null) s += '<line x1="' + x(c[0]) + '" y1="' + y + '" x2="' + x(c[1]) + '" y2="' + y + '" class="ci ' + cls + '"/>';
      s += '<circle cx="' + x(r.mean || 0) + '" cy="' + y + '" r="5" class="pt ' + cls + '"/>';
      s += '<text x="' + (W - R + 6) + '" y="' + (y + 4) + '" class="lb">' + num(r.mean, "+0.000") + " · " + esc((r.verdict || "").replace("NOT SUPPORTED", "NOT SUPP.").slice(0, 16)) + "</text>";
    });
    s += '<text x="' + (x(0) - 4) + '" y="' + (H - 6) + '" class="tk" text-anchor="end">0</text>';
    if (b.practical) s += '<text x="' + (x(b.practical) + 4) + '" y="' + (H - 6) + '" class="tk">+0.02 practical</text>';
    s += "</svg>";
    var tbl = '<div class="sc"><table><tr><th>Test</th><th>Treatment vs control</th><th>n</th><th>W/L/T</th><th>p</th><th>Verdict</th></tr>' +
      rows.map(function (r) {
        return "<tr><td>" + esc(r.id) + "</td><td>" + esc(r.treatment) + " vs " + esc(r.control) + "</td><td>" + esc(r.n) + "</td><td>" +
          esc((r.wlt || []).join("/")) + "</td><td>" + esc(r.p || "—") + "</td><td>" + esc(r.verdict) + "</td></tr>";
      }).join("") + "</table></div>";
    return fig(b, s + tbl);
  }
  function bars(b) {
    var it = b.items || [], mx = 0, mn = 0;
    it.forEach(function (d) { mx = Math.max(mx, d.value); mn = Math.min(mn, d.value); });
    if (b.ref != null) { mx = Math.max(mx, b.ref); mn = Math.min(mn, b.ref); }
    var W = 560, L = 150, R = 70, rh = 22, H = it.length * rh + 12, span = (mx - mn) || 1;
    var x = function (v) { return L + (v - mn) / span * (W - L - R); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(b.title) + '">';
    it.forEach(function (d, i) {
      var y = 6 + i * rh, x0 = x(Math.max(0, mn)), x1 = x(d.value);
      s += '<text x="4" y="' + (y + 13) + '" class="lb">' + esc(d.label).slice(0, 24) + "</text>";
      s += '<rect x="' + Math.min(x0, x1) + '" y="' + (y + 2) + '" width="' + Math.max(1, Math.abs(x1 - x0)) + '" height="' + (rh - 8) + '" class="br' + (d.value < 0 ? " neg" : "") + '"/>';
      s += '<text x="' + (W - R + 6) + '" y="' + (y + 13) + '" class="lb">' + num(d.value, b.fmt) + "</text>";
    });
    if (b.ref != null) s += '<line x1="' + x(b.ref) + '" y1="0" x2="' + x(b.ref) + '" y2="' + H + '" class="pr"/>';
    return fig(b, s + "</svg>");
  }
  function wlt(b) {
    var W = 560, L = 150, rh = 22, H = b.rows.length * rh + 12;
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(b.title) + '">';
    b.rows.forEach(function (r, i) {
      var y = 6 + i * rh, t = (r.w + r.l + r.t) || 1, w = W - L - 70, a = r.w / t * w, c = r.l / t * w;
      s += '<text x="4" y="' + (y + 13) + '" class="lb">' + esc(r.label).slice(0, 24) + "</text>";
      s += '<rect x="' + L + '" y="' + (y + 2) + '" width="' + a + '" height="14" class="w"/>';
      s += '<rect x="' + (L + a) + '" y="' + (y + 2) + '" width="' + c + '" height="14" class="l"/>';
      s += '<rect x="' + (L + a + c) + '" y="' + (y + 2) + '" width="' + (w - a - c) + '" height="14" class="t"/>';
      s += '<text x="' + (W - 64) + '" y="' + (y + 13) + '" class="lb">' + r.w + "/" + r.l + "/" + r.t + "</text>";
    });
    return fig(b, s + '</svg><div class="lg"><i class="w"></i>won <i class="l"></i>lost <i class="t"></i>tied</div>');
  }
  function heat(b) {
    var flat = [];
    b.values.forEach(function (r) { r.forEach(function (v) { if (v != null) flat.push(v); }); });
    var mn = Math.min.apply(null, flat), mx = Math.max.apply(null, flat), sp = (mx - mn) || 1;
    var h = '<div class="sc"><table class="hm"><tr><th></th>' + b.cols.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr>";
    b.rows.forEach(function (r, i) {
      h += "<tr><th>" + esc(r) + "</th>" + b.values[i].map(function (v) {
        if (v == null) return "<td>—</td>";
        var a = 0.15 + 0.75 * (v - mn) / sp;
        return '<td style="background:rgba(56,189,248,' + a.toFixed(2) + ')">' + num(v, b.fmt) + "</td>";
      }).join("") + "</tr>";
    });
    return fig(b, h + "</table></div>");
  }
  function linec(b) {
    var W = 560, H = 200, L = 46, B = 26, all = [];
    b.series.forEach(function (s) { all = all.concat(s.values); });
    var mn = Math.min.apply(null, all), mx = Math.max.apply(null, all), pad = (mx - mn) * 0.15 || 0.01; mn -= pad; mx += pad;
    var n = b.x.length, xs = function (i) { return L + i * (W - L - 20) / Math.max(1, n - 1); }, ys = function (v) { return 10 + (mx - v) / (mx - mn) * (H - B - 10); };
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(b.title) + '">';
    s += '<line x1="' + L + '" y1="' + (H - B) + '" x2="' + (W - 10) + '" y2="' + (H - B) + '" class="ax"/>';
    b.x.forEach(function (lab, i) { s += '<text x="' + xs(i) + '" y="' + (H - 8) + '" class="tk" text-anchor="middle">' + esc(lab) + "</text>"; });
    [mn + pad, mx - pad].forEach(function (v) { s += '<text x="4" y="' + (ys(v) + 4) + '" class="tk">' + v.toFixed(3) + "</text>"; });
    b.series.forEach(function (sr) {
      s += '<polyline class="ln" points="' + sr.values.map(function (v, i) { return xs(i) + "," + ys(v); }).join(" ") + '"/>';
      sr.values.forEach(function (v, i) { s += '<circle cx="' + xs(i) + '" cy="' + ys(v) + '" r="4" class="pt ok"/>'; });
    });
    return fig(b, s + "</svg>");
  }
  function table(b) {
    return fig(b, '<div class="sc"><table><tr>' + b.cols.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr>" +
      b.rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + (typeof c === "number" ? num(c) : esc(c)) + "</td>"; }).join("") + "</tr>"; }).join("") + "</table></div>");
  }
  function tiles(b) {
    return '<div class="tl">' + b.items.map(function (t) {
      return '<div class="t1"><div class="tv">' + esc(t.value) + '</div><div class="tn">' + esc(t.label) + '</div><div class="tc">' + esc(t.note) + "</div></div>";
    }).join("") + "</div>";
  }
  function list(b) { return '<div class="ls"><h4>' + esc(b.title) + "</h4><ol>" + b.items.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol></div>"; }
  var R = { forest: forest, bars: bars, wlt: wlt, heat: heat, line: linec, table: table, tiles: tiles, list: list };
  function block(b) { return (R[b.type] || function () { return ""; })(b); }

  // ------------------------------------------------------------ 30 layout recipes
  // cols = grid columns; areas = grid-template-areas; hv = header variant; a = accent hue
  var LAY = [
    ["1.4fr 1fr", '"h h" "k k" "b0 b1" "i l" "s s"', "banner", 205],
    ["1fr 1fr", '"h b0" "k b0" "i b1" "l s"', "split", 160],
    ["2fr 1fr", '"h h" "b0 k" "b0 i" "b1 b1" "l s"', "numeral", 30],
    ["1fr 2fr", '"h b0" "k b0" "i b1" "l b1" "s s"', "rail", 260],
    ["1fr", '"h" "k" "b0" "b1" "i" "l" "s"', "quote", 330],
    ["1fr 1fr 1fr", '"h h h" "k k i" "b0 b0 b1" "l s s"', "ticker", 190],
    ["3fr 2fr", '"h k" "b0 b1" "i l" "s s"', "card", 120],
    ["1fr 1fr", '"h h" "b0 b0" "k i" "b1 l" "s s"', "banner", 15],
    ["2fr 3fr", '"h b0" "k b0" "i b0" "b1 b1" "l s"', "split", 280],
    ["1fr 1fr", '"h h" "k k" "b1 b0" "l i" "s s"', "numeral", 50],
    ["1fr 1fr 1fr", '"h h h" "b0 b0 b0" "k i l" "b1 b1 s"', "rail", 175],
    ["1fr", '"h" "b0" "k" "i" "b1" "l" "s"', "card", 300],
    ["1.6fr 1fr", '"h h" "b0 k" "b0 l" "b1 i" "s s"', "quote", 95],
    ["1fr 1.6fr", '"h h" "k b0" "i b0" "l b1" "s b1"', "ticker", 220],
    ["1fr 1fr", '"h k" "b0 b0" "b1 b1" "i l" "s s"', "banner", 140],
    ["2fr 1fr", '"h h" "k k" "b0 b1" "b0 i" "l s"', "split", 350],
    ["1fr 1fr 1fr", '"h h k" "b0 b0 b0" "i l s" "b1 b1 b1"', "numeral", 65],
    ["1fr 2fr", '"h h" "k b0" "l b0" "i b1" "s s"', "card", 240],
    ["1fr", '"h" "i" "b0" "k" "b1" "l" "s"', "rail", 0],
    ["1fr 1fr", '"h h" "k b1" "b0 b0" "i l" "s s"', "quote", 185],
    ["3fr 1fr", '"h h" "b0 k" "b1 i" "l s"', "ticker", 110],
    ["1fr 1fr 1fr", '"h h h" "k b0 b0" "i b0 b0" "l b1 b1" "s s s"', "banner", 315],
    ["1fr 1fr", '"h i" "k k" "b0 b1" "l s"', "split", 40],
    ["1fr 3fr", '"h b0" "k b0" "l b0" "i b1" "s b1"', "numeral", 270],
    ["1fr", '"h" "k" "l" "b0" "i" "b1" "s"', "card", 10],
    ["1.3fr 1fr", '"h h" "b0 k" "b1 i" "b1 l" "s s"', "rail", 150],
    ["1fr 1fr", '"h h" "b0 i" "b0 k" "b1 b1" "l s"', "quote", 200],
    ["1fr 1fr 1fr", '"h h h" "k k k" "b0 b0 b1" "i l s"', "ticker", 80],
    ["2fr 1fr", '"h s" "k k" "b0 b1" "i l"', "banner", 290],
    ["1fr 1fr", '"h h" "k i" "b0 b0" "b1 b1" "l s"', "split", 230]
  ];

  function statusStrip() {
    var st = snap.status || {};
    var cc = (snap.change_class || []).join(" + ");
    return '<div class="ss"><span class="b agi">AGI: ' + esc(st.agi) + '</span><span class="b rsi">RSI: ' + esc(st.rsi) +
      '</span><span class="b">Neural weights modified: ' + (st.neural_weights_modified ? "YES" : "NO") +
      '</span><span class="b">Independent reproductions: ' + esc(st.independent_reproductions) +
      '</span><span class="b">Official benchmarks run since E140: ' + esc(st.official_benchmarks_run_since_e140) +
      '</span><span class="b">Paid API spend: $' + (+st.paid_api_usd || 0).toFixed(2) + "</span></div>" +
      '<div class="pub">Publication #' + esc(snap.publication_seq) + " · " + esc(snap.published_at) + " · " + esc(cc) +
      " · snapshot " + esc((snap.snapshot_id || "").slice(0, 12)) + "… · last new evidence " + esc(snap.last_new_evidence_at || "—") +
      ' · <a href="' + esc(SRC.replace("e143-constellation.json", "e143-publication-log.json")) + '">signed publication log</a></div>';
  }
  function header(v, hv) {
    var badge = '<span class="es es-' + esc((v.evidence_status || "").replace(/\s+/g, "-").toLowerCase()) + '">' + esc(v.evidence_status) + "</span>";
    var t = "<h2>" + esc(v.title) + "</h2>";
    var k = '<div class="kk">' + esc(v.kicker) + " " + badge + "</div>";
    if (hv === "rail") return '<div class="hd rail">' + k + t + '<div class="vn">' + (v.index + 1) + "/30</div></div>";
    if (hv === "numeral") return '<div class="hd numeral"><div class="big">' + (v.index + 1) + "</div>" + k + t + "</div>";
    if (hv === "quote") return '<div class="hd quote">' + k + t + "</div>";
    if (hv === "ticker") return '<div class="hd ticker">' + k + '<div class="tk2">' + esc(v.title) + "</div></div>";
    if (hv === "card") return '<div class="hd card">' + t + k + "</div>";
    if (hv === "split") return '<div class="hd split"><div>' + k + t + '</div><div class="vn">' + (v.index + 1) + "/30</div></div>";
    return '<div class="hd banner">' + k + t + "</div>";
  }
  function srcHTML(v) {
    return '<div class="src"><h4>Evidence</h4>' + (v.sources || []).map(function (s) {
      var st = s.verified === true ? "verified" : (s.verified === false ? "NOT VERIFIED" : "derived");
      return '<div><a href="' + esc(s.url) + '" rel="noopener">' + esc(s.label) + "</a> · " + st + (s.sha256 ? " · manifest " + esc(s.sha256.slice(0, 12)) + "…" : "") + "</div>";
    }).join("") + "</div>";
  }
  function render(i) {
    cur = i;
    var v = snap.views[i], L = LAY[i % LAY.length], bl = v.blocks || [];
    var area = function (name, html) { return '<div class="ar" style="grid-area:' + name + '">' + html + "</div>"; };
    var body = area("h", header(v, L[2])) +
      area("k", '<p class="hl">' + esc(v.headline) + "</p>") +
      area("b0", bl[0] ? block(bl[0]) : "") +
      area("b1", bl.slice(1).map(block).join("")) +
      area("i", '<div class="ip"><h4>Interpretation</h4><p>' + esc(v.interpretation) + "</p>" +
        (v.hypotheses && v.hypotheses.length ? "<h4>Hypotheses (not findings)</h4><ul>" + v.hypotheses.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") +
        (v.open_questions && v.open_questions.length ? "<h4>Unresolved</h4><ul>" + v.open_questions.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") + "</div>") +
      area("l", '<div class="lm"><h4>Limitations</h4><ul>' + (v.limitations || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>") +
      area("s", srcHTML(v));
    var opts = snap.views.map(function (x, j) { return '<option value="' + j + '"' + (j === i ? " selected" : "") + ">" + (j + 1) + ". " + esc(x.title) + "</option>"; }).join("");
    var st = store() || {};
    root.style.setProperty("--ac", "hsl(" + L[3] + ",80%,62%)");
    root.innerHTML = '<div class="w">' + statusStrip() +
      '<div class="nav"><button type="button" data-a="prev" aria-label="previous view">◀</button><select aria-label="choose evidence view">' + opts +
      '</select><button type="button" data-a="next" aria-label="next view">▶</button><a class="lnk" href="?e143view=' + esc(v.slug) + '#cain-e143">link to this view</a>' +
      '<button type="button" data-a="reset">Reset my sequence</button><label><input type="checkbox" data-a="optout"' + (st.optout ? " checked" : "") +
      "> Don't remember my views</label></div>" +
      '<div class="gd">' + body + "</div>" +
      '<p class="pn">Same evidence in every view; only the presentation changes. Your position in the 30 views is kept only in this browser (localStorage, no cookie, nothing sent). Layout ' +
      esc(v.layout) + ".</p></div>";
    var gd = root.querySelector(".gd");
    gd.style.gridTemplateColumns = L[0];
    gd.style.gridTemplateAreas = L[1];
  }
  root.addEventListener("click", function (e) {
    var a = e.target && e.target.getAttribute && e.target.getAttribute("data-a");
    if (a === "prev") render((cur + N - 1) % N);
    if (a === "next") render((cur + 1) % N);
    if (a === "reset") { forget(); render(FIRST[SITE] || 0); }
  });
  root.addEventListener("change", function (e) {
    var t = e.target;
    if (t.tagName === "SELECT") render(+t.value);
    if (t.getAttribute && t.getAttribute("data-a") === "optout") {
      if (t.checked) { forget(); save({ optout: true }); } else { forget(); }
    }
  });
  function load(first) {
    fetch(SRC, { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) {
      if (!j.views || j.views.length !== N) throw new Error("bad snapshot");
      snap = j;
      render(first ? pickView() : cur);
    }).catch(function () { if (first) root.querySelector(".w") && (root.querySelector(".w").insertAdjacentHTML("beforeend", '<p class="pn">Live evidence snapshot unavailable; the static summary above is the last verified state.</p>')); });
  }
  load(true);
  setInterval(function () { if (document.visibilityState === "visible") load(false); }, 120000);
})();
