/* Renders catalog-grades.json, written by scripts/grade/grade_catalog.py. Shows only what the run measured. */
(function () {
  "use strict";
  var COLORS = { "A+": "#39ff14", "A": "#39ff14", "A-": "#7dff5a", "B+": "#22d3ee", "B": "#22d3ee", "B-": "#5fb8d6",
                 "C": "#ffb300", "D": "#ff5c6c", "F": "#ff5c6c" };
  var ORDER = ["A+", "A", "A-", "B+", "B", "B-", "C", "D", "F"];
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  var data, sortKey = "score", sortDir = -1, open = {};

  function val(r, k) {
    if (k === "slug") return r.slug;
    if (k === "live") return r.points.live;
    if (k === "crash") return r.robustness.probes ? -r.robustness.crashes.length / r.robustness.probes : 1;
    if (k === "wall") return -r.wall_s;
    if (k === "tests") return r.test_files;
    return r.score;
  }

  function liveCell(r) {
    var map = { ok: ["gr-ok", "passes"], refused: ["gr-no", "answers, refuses"], failed: ["gr-bad", "fails"] };
    var m = map[r.live_status] || ["gr-bad", r.live_status];
    return el("span", m[0], m[1]);
  }

  function render() {
    var q = $("gr-q").value.trim().toLowerCase(), g = $("gr-g").value, body = $("gr-body");
    body.textContent = "";
    data.results.filter(function (r) { return (!q || r.slug.indexOf(q) >= 0) && (!g || r.grade === g); })
      .sort(function (a, b) {
        var x = val(a, sortKey), y = val(b, sortKey);
        return (x < y ? -1 : x > y ? 1 : 0) * sortDir || (a.slug < b.slug ? -1 : 1);
      })
      .forEach(function (r) {
        var tr = el("tr", "gr-row");
        tr.tabIndex = 0;
        tr.setAttribute("aria-expanded", open[r.slug] ? "true" : "false");
        var c1 = el("td"); c1.appendChild(el("code", null, r.slug)); tr.appendChild(c1);
        var c2 = el("td"); c2.appendChild(el("span", "gr-g gr-g" + r.grade[0], r.grade));
        c2.appendChild(document.createTextNode(" " + r.score)); tr.appendChild(c2);
        var c3 = el("td"); c3.appendChild(liveCell(r)); tr.appendChild(c3);
        var rb = r.robustness;
        tr.appendChild(el("td", rb.probes ? (rb.crashes.length ? "gr-bad" : "gr-ok") : null,
          rb.probes ? (rb.probes - rb.crashes.length) + "/" + rb.probes + " refused cleanly" : "not measured"));
        tr.appendChild(el("td", null, r.wall_s + " s"));
        tr.appendChild(el("td", r.test_files ? null : "gr-bad", r.test_files ? r.test_files + " file" + (r.test_files > 1 ? "s" : "") : "none"));
        tr.appendChild(el("td", null, r.language_model || "—"));
        function toggle() { open[r.slug] = !open[r.slug]; render(); }
        tr.addEventListener("click", toggle);
        tr.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
        body.appendChild(tr);
        if (open[r.slug]) {
          var d = el("tr", "gr-detail"), td = el("td");
          td.colSpan = 7;
          var pts = Object.keys(r.points).map(function (k) { return k + " " + (r.points[k] == null ? "not measured" : r.points[k]); });
          td.appendChild(el("div", null, "Points: " + pts.join(" · ") + "  (measured out of " + r.points_measured_of + ")"));
          r.steps.forEach(function (s) {
            td.appendChild(el("div", null, (s.status == null ? "—" : s.status) + "  " + s.call + (s.ms != null ? "  " + s.ms + " ms" : "") + (s.error ? "  " + s.error : "")));
          });
          rb.crashes.forEach(function (c) {
            td.appendChild(el("div", "gr-bad", "Malformed input not refused: " + c.op + " (" + c.probe + ") answered " + c.status));
          });
          if (r.contract.untyped && r.contract.untyped.length)
            td.appendChild(el("div", null, "No typed request schema: " + r.contract.untyped.join(", ")));
          var links = el("div");
          var a1 = el("a", null, "Run it live"); a1.href = "/#run=" + r.slug;
          var a2 = el("a", null, "API page"); a2.href = "/service/" + r.slug;
          links.appendChild(a1); links.appendChild(document.createTextNode("  ·  ")); links.appendChild(a2);
          td.appendChild(links);
          d.appendChild(td);
          body.appendChild(d);
        }
      });
  }

  fetch("/catalog-grades.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
    data = j;
    $("gr-meta").textContent = "Run at " + j.generated_at + " against the live services · " + j.services + " services";
    var ok = j.results.filter(function (r) { return r.live_status !== "failed"; }).length;
    var crashes = j.results.reduce(function (n, r) { return n + r.robustness.crashes.length; }, 0);
    var probes = j.results.reduce(function (n, r) { return n + r.robustness.probes; }, 0);
    [[j.mean_score, "mean score"], [ok + "/" + j.services, "scenarios answer live"],
     [(probes - crashes) + "/" + probes, "malformed requests refused cleanly"],
     [j.results.filter(function (r) { return r.test_files; }).length + "/" + j.services, "have tests in the repo"]]
      .forEach(function (c) {
        var d = el("div", "gr-card"); d.appendChild(el("b", null, String(c[0]))); d.appendChild(el("span", null, c[1]));
        $("gr-cards").appendChild(d);
      });
    var max = Math.max.apply(null, ORDER.map(function (g) { return j.distribution[g] || 0; }));
    ORDER.forEach(function (g) {
      var n = j.distribution[g] || 0;
      var row = el("div", "row"); row.appendChild(el("span", null, g));
      var bar = el("div", "gr-bar"), fill = el("i");
      fill.style.width = (max ? 100 * n / max : 0) + "%"; fill.style.background = COLORS[g];
      bar.appendChild(fill); row.appendChild(bar); row.appendChild(el("span", null, String(n)));
      $("gr-dist").appendChild(row);
      if (n) { var o = el("option", null, g + " (" + n + ")"); o.value = g; $("gr-g").appendChild(o); }
    });
    $("gr-method").textContent = j.method;
    render();
  }).catch(function () { $("gr-meta").textContent = "The grading results could not be loaded."; });

  // KEYSTONE family table (scripts/grade/grade_keystone.py)
  fetch("/keystone-grades.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (k) {
    $("ks-meta").textContent = "Run at " + k.generated_at + " · " + k.products + " products · mean " + k.mean_score;
    var body = $("ks-body");
    k.results.forEach(function (r) {
      var tr = el("tr");
      var c1 = el("td"), a = el("a", null, r.title); a.href = "/#" + r.anchor; c1.appendChild(a); tr.appendChild(c1);
      var c2 = el("td"); c2.appendChild(el("span", "gr-g gr-g" + r.grade[0], r.grade));
      c2.appendChild(document.createTextNode(" " + r.score)); tr.appendChild(c2);
      var c3 = el("td"); c3.appendChild(liveCell(r));
      c3.appendChild(document.createTextNode(" (" + r.steps.length + " calls)")); tr.appendChild(c3);
      var rb = r.robustness;
      tr.appendChild(el("td", rb.crashes.length ? "gr-bad" : "gr-ok", (rb.probes - rb.crashes.length) + "/" + rb.probes + " held"));
      var pf = r.offline_proof;
      tr.appendChild(el("td", pf.measured ? (pf.valid ? "gr-ok" : "gr-bad") : null,
        pf.measured ? (pf.valid ? "verifies" : "fails") : "not measured"));
      tr.appendChild(el("td", null, r.wall_s + " s"));
      tr.appendChild(el("td", null, r.test_files + " file" + (r.test_files === 1 ? "" : "s")));
      tr.title = pf.source ? "Offline proof: " + pf.source + " · " + (pf.verifier_said || "") : "";
      body.appendChild(tr);
    });
  }).catch(function () { $("ks-meta").textContent = "The KEYSTONE results could not be loaded."; });

  $("gr-q").addEventListener("input", render);
  $("gr-g").addEventListener("change", render);
  document.querySelectorAll(".gr-table th button").forEach(function (b) {
    b.addEventListener("click", function () {
      var k = b.getAttribute("data-k");
      if (sortKey === k) sortDir = -sortDir; else { sortKey = k; sortDir = k === "slug" ? 1 : -1; }
      render();
    });
  });
})();
