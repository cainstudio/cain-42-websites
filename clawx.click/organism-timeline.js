/* CAIN-42 organism timeline + preregistered-results chart. Data: /organism-timeline.json (built from published evidence
   only). CSP-safe: classes and SVG presentation attributes, no inline style attributes. Adds to the page; hides nothing. */
(function () {
  "use strict";
  var mount = document.getElementById("organism-timeline");
  if (!mount) return;
  var SVGNS = "http://www.w3.org/2000/svg";
  var SRC = mount.getAttribute("data-src") || "/organism-timeline.json";
  var ICON = mount.getAttribute("data-icon") || "/omega-seal.svg";
  var COLORS = { positive: "#22c55e", negative: "#ef4444", inconclusive: "#f59e0b", progress: "#60a5fa" };
  var LABEL = { positive: "bounded positive", negative: "negative", inconclusive: "inconclusive / mixed", progress: "in progress" };

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function svg(tag, attrs) { var e = document.createElementNS(SVGNS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
  function verdictClass(v) {
    v = String(v || "").toUpperCase();
    if (v === "SUPPORTED" || v === "REPLICATED" || v.indexOf("SUPPORTED") === 0 || v === "REPLICATION_SUPPORTED") return "positive";
    if (/CONTRADICTED|FAIL|NOT_SUPPORTED/.test(v)) return "negative";
    return "inconclusive";
  }

  function render(d) {
    mount.innerHTML = "";
    var wrap = el("div", "otl-wrap");
    wrap.appendChild(el("p", "otl-kicker", d.identity + " · " + d.status + " · built " + d.generated_at));
    wrap.appendChild(el("h2", "otl-title", "The CAIN-42 organism, evolution by evolution"));
    wrap.appendChild(el("p", "otl-sub", "Every preregistered experiment, including the ones that failed. Click an evolution for its result; filter the chart to see where self-improvement holds up and where it does not."));
    var chips = el("div", "otl-chips");
    var oc = d.outcome_counts;
    [["positive", oc.positive], ["negative", oc.negative], ["inconclusive", oc.inconclusive], ["progress", oc.progress]].forEach(function (p) {
      var c = el("span", "otl-chip otl-" + p[0]); c.appendChild(el("b", null, String(p[1] || 0))); c.appendChild(document.createTextNode(" " + LABEL[p[0]])); chips.appendChild(c);
    });
    var rt = d.results_tally;
    chips.appendChild(el("span", "otl-chip otl-neutral", d.results.length + " preregistered results with confidence intervals: " + rt.supported + " supported · " + rt.against + " against · " + rt.open + " open"));
    wrap.appendChild(chips);

    // ---------------------------------------------------------------- timeline
    var track = el("div", "otl-track");
    track.setAttribute("role", "tablist");
    track.setAttribute("aria-label", "Evolutions");
    var detail = el("div", "otl-detail");
    detail.setAttribute("aria-live", "polite");
    var buttons = [];
    function show(i) {
      var e = d.evolutions[i];
      buttons.forEach(function (b, k) { b.setAttribute("aria-selected", String(k === i)); b.classList.toggle("on", k === i); });
      detail.innerHTML = "";
      var head = el("div", "otl-dhead");
      head.appendChild(el("span", "otl-dot otl-" + e.outcome));
      head.appendChild(el("b", "otl-devo", e.evo));
      head.appendChild(el("span", "otl-dout", LABEL[e.outcome] + (e.verdict ? " · " + e.verdict : "")));
      detail.appendChild(head);
      if (e.kind) detail.appendChild(el("p", "otl-dkind", e.kind));
      if (e.headline) detail.appendChild(el("p", "otl-dtext", String(e.headline).slice(0, 700)));
      if (e.tally) detail.appendChild(el("p", "otl-dtally", "Preregistered verdicts: " + e.tally.supported + " supported · " + e.tally.against + " against · " + e.tally.open + " open"));
      if (e.limit) detail.appendChild(el("p", "otl-dlimit", "Limit: " + e.limit));
      var links = el("p", "otl-dlinks");
      if (e.seal) {
        var img = document.createElement("img"); img.src = ICON; img.alt = "OMEGA seal"; img.width = 16; img.height = 16; img.className = "om-sealicon";
        links.appendChild(img); links.appendChild(document.createTextNode(e.seal + "  "));
      }
      if (e.url) { var a = el("a", null, "evidence bundle"); a.href = e.url; links.appendChild(a); }
      detail.appendChild(links);
      if (e.outcome_rule) detail.appendChild(el("p", "otl-dlimit", "Colour: " + e.outcome_rule));
    }
    d.evolutions.forEach(function (e, i) {
      var b = el("button", "otl-node otl-" + e.outcome);
      b.type = "button"; b.setAttribute("role", "tab"); b.title = e.evo + " — " + LABEL[e.outcome];
      b.appendChild(el("span", "otl-ndot"));
      b.appendChild(el("span", "otl-nlab", e.evo));
      b.addEventListener("click", function () { show(i); });
      b.addEventListener("keydown", function (ev) {
        if (ev.key === "ArrowRight" && i + 1 < buttons.length) { buttons[i + 1].focus(); show(i + 1); }
        if (ev.key === "ArrowLeft" && i > 0) { buttons[i - 1].focus(); show(i - 1); }
      });
      buttons.push(b); track.appendChild(b);
    });
    wrap.appendChild(track);
    wrap.appendChild(detail);
    show(d.evolutions.length - 1);
    requestAnimationFrame(function () { track.scrollLeft = track.scrollWidth; });   /* open on the latest evolutions */

    // ---------------------------------------------------------------- results chart
    wrap.appendChild(el("h3", "otl-h3", "Every preregistered result with a confidence interval"));
    wrap.appendChild(el("p", "otl-sub", "Dot = measured effect of the change being tested; bar = 95% confidence interval; right of the zero line = the change helped. Hover or tap a row for the exact claim and its source file."));
    var cats = ["all"]; d.results.forEach(function (r) { if (cats.indexOf(r.category) < 0) cats.push(r.category); });
    var fbar = el("div", "otl-filters");
    var chartBox = el("div", "otl-chart");
    var info = el("p", "otl-rowinfo", "Select a row to see its claim, numbers and source.");
    var current = "all";
    cats.forEach(function (c) {
      var b = el("button", "otl-filter" + (c === "all" ? " on" : ""), c);
      b.type = "button";
      b.addEventListener("click", function () { current = c; Array.prototype.forEach.call(fbar.children, function (x) { x.classList.toggle("on", x === b); }); draw(); });
      fbar.appendChild(b);
    });
    wrap.appendChild(fbar);
    wrap.appendChild(chartBox);
    wrap.appendChild(info);

    function draw() {
      chartBox.innerHTML = "";
      var rows = d.results.filter(function (r) { return current === "all" || r.category === current; });
      var LIM = 0.35, W = 820, LW = 150, RH = 22, top = 22, H = top + rows.length * RH + 26;
      var s = svg("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Preregistered results: effect and 95% confidence interval" });
      s.setAttribute("class", "otl-svg");
      var x = function (v) { return LW + (Math.max(-LIM, Math.min(LIM, v)) + LIM) / (2 * LIM) * (W - LW - 80); };
      [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3].forEach(function (t) {
        s.appendChild(svg("line", { x1: x(t), x2: x(t), y1: top - 6, y2: H - 22, stroke: t === 0 ? "#e5e7eb" : "#334155", "stroke-width": t === 0 ? 1.5 : 1, "stroke-dasharray": t === 0 ? "" : "2 3" }));
        var lab = svg("text", { x: x(t), y: H - 8, "text-anchor": "middle", fill: "#94a3b8", "font-size": 10 }); lab.textContent = (t > 0 ? "+" : "") + t.toFixed(1); s.appendChild(lab);
      });
      var hl = svg("text", { x: x(LIM), y: 12, "text-anchor": "end", fill: "#94a3b8", "font-size": 10 }); hl.textContent = "helped →"; s.appendChild(hl);
      var hr = svg("text", { x: x(-LIM), y: 12, "text-anchor": "start", fill: "#94a3b8", "font-size": 10 }); hr.textContent = "← hurt"; s.appendChild(hr);
      rows.forEach(function (r, i) {
        var y = top + i * RH + RH / 2, col = COLORS[verdictClass(r.verdict)];
        var g = svg("g", { tabindex: 0, "class": "otl-row" });
        var t = svg("title", {}); t.textContent = r.evo + " " + r.hyp + ": " + r.claim + " — effect " + (r.mean >= 0 ? "+" : "") + r.mean.toFixed(3) + " [" + r.lo.toFixed(3) + ", " + r.hi.toFixed(3) + "] n=" + r.n + " · " + r.verdict + " · " + r.source; g.appendChild(t);
        g.appendChild(svg("rect", { x: 0, y: y - RH / 2, width: W, height: RH, fill: i % 2 ? "#0b1424" : "#0e1a2e" }));
        var lab = svg("text", { x: 6, y: y + 4, fill: "#cbd5e1", "font-size": 11 }); lab.textContent = r.evo + " " + r.hyp + " · " + r.category; g.appendChild(lab);
        g.appendChild(svg("line", { x1: x(r.lo), x2: x(r.hi), y1: y, y2: y, stroke: col, "stroke-width": 2.5 }));
        g.appendChild(svg("circle", { cx: x(r.mean), cy: y, r: 4.5, fill: col }));
        if (r.hi > LIM || r.mean > LIM) { var a = svg("text", { x: x(LIM) + 4, y: y + 4, fill: col, "font-size": 11 }); a.textContent = "▸ " + r.mean.toFixed(2) + (r.unit ? " " + r.unit : ""); g.appendChild(a); }
        if (r.lo < -LIM || r.mean < -LIM) { var b = svg("text", { x: x(-LIM) - 4, y: y + 4, "text-anchor": "end", fill: col, "font-size": 11 }); b.textContent = r.mean.toFixed(2) + " ◂"; g.appendChild(b); }
        function pick() { info.textContent = r.evo + " " + r.hyp + " — " + r.claim + " | effect " + (r.mean >= 0 ? "+" : "") + r.mean.toFixed(4) + ", 95% CI [" + r.lo.toFixed(4) + ", " + r.hi.toFixed(4) + "], n=" + r.n + " | verdict " + r.verdict + " | source " + r.source; }
        g.addEventListener("click", pick); g.addEventListener("focus", pick); g.addEventListener("mouseenter", pick);
        s.appendChild(g);
      });
      chartBox.appendChild(s);
    }
    draw();
    var foot = el("p", "otl-foot", d.note + " Data: ");
    var dl = el("a", null, "organism-timeline.json"); dl.href = SRC; foot.appendChild(dl);
    wrap.appendChild(foot);
    mount.appendChild(wrap);
  }

  fetch(SRC, { cache: "no-store" }).then(function (r) { return r.json(); }).then(render).catch(function () {
    mount.textContent = "The organism timeline could not load; the evidence below is unaffected.";
  });
})();
