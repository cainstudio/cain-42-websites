/* CAIN-42 E246 portal extension — 100 live tools over the recursive research-policy evidence.
   Loaded after e244; portal total 3,200. AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL. */
(function () {
  "use strict";
  function factory(API) {
    var h = API.h, esc = API.esc, fmt = API.fmt, get = API.get, C = API.C, cache = {};
    function feed(n) { return cache[n] || (cache[n] = get("/" + n + ".json")); }
    function table(rows, head) {
      return '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr>' +
        head.map(function (x) { return '<th style="text-align:left;border-bottom:1px solid #1b2742;padding:3px 5px;color:#8d9cb8">' + esc(x) + "</th>"; }).join("") +
        "</tr></thead><tbody>" + rows.map(function (r) { return "<tr>" + r.map(function (c) { return '<td style="border-bottom:1px solid #16213a;padding:3px 5px">' + c + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
    }
    function bars(items) {
      var H = 130, W = 520, mx = Math.max.apply(null, items.map(function (x) { return x.value; }).concat([0.0001])), bw = W / items.length;
      return '<svg viewBox="0 0 ' + W + " " + (H + 24) + '" role="img" style="width:100%;height:auto">' + items.map(function (x, i) {
        var bh = x.value / mx * H; return '<rect x="' + (i * bw + 2) + '" y="' + (H - bh) + '" width="' + (bw - 4) + '" height="' + bh + '" fill="' + (x.color || C.cy) + '"><title>' + esc(x.label + ": " + x.value) + "</title></rect>" +
          '<text x="' + (i * bw + bw / 2) + '" y="' + (H + 14) + '" text-anchor="middle" style="font-size:9px;fill:#8d9cb8">' + esc(x.label) + "</text>";
      }).join("") + "</svg>";
    }
    var M = {};
    M.e46arms = { t: "E246 · sealed arms (lower MAE is better)", k: "16 fresh-salt causal worlds · 3 interventions each", r: function (b) {
      var out = h("div"); b.appendChild(out);
      feed("e246-portal").then(function (D) {
        var items = Object.keys(D.arms).map(function (k) { return { label: k, value: D.arms[k].sealed, color: k === "G3" ? C.gr : (k === "G0" ? C.am : C.cy) }; });
        out.innerHTML = bars(items) + table(Object.keys(D.arms).map(function (k) { return ["<b>" + esc(k) + "</b>", fmt(D.arms[k].dev, 4), "<b>" + fmt(D.arms[k].sealed, 4) + "</b>"]; }), ["arm", "dev MAE", "sealed MAE"]) +
          API.expl("G3 is the third evolved generation; G0 is the frozen strongest predecessor. Only the random contrast passed.");
      }).catch(function (e) { out.innerHTML = API.expl("feed unavailable: " + esc(e.message)); });
    } };
    M.e46gen = { t: "E246 · the three generations", k: "development MAE and selected weights", r: function (b) {
      var out = h("div"); b.appendChild(out);
      feed("e246-portal").then(function (D) {
        var G = D.generations;
        out.innerHTML = API.bigs([["G0", fmt(G.G0.dev_mean, 4), C.am], ["G1", fmt(G.G1.dev_mean, 4), C.cy], ["G2", fmt(G.G2.dev_mean, 4), C.vi], ["G3", fmt(G.G3.dev_mean, 4), C.gr]]) +
          table(Object.keys(G).map(function (k) { return ["<b>" + esc(k) + "</b>", fmt(G[k].dev_mean, 4), esc(JSON.stringify(G[k].weights))]; }), ["generation", "dev MAE", "weights [partial, marginal, variance, index]"]) +
          API.expl("Promotion used development worlds only. The sealed worlds were generated after the freeze and never used for selection.");
      }).catch(function (e) { out.innerHTML = API.expl("feed unavailable: " + esc(e.message)); });
    } };
    M.e46hyp = { t: "E246 · what passed and what did not", k: "five preregistered contrasts", r: function (b) {
      var out = h("div"); b.appendChild(out);
      feed("e246-portal").then(function (D) {
        out.innerHTML = API.bigs([[D.hypotheses.H4_gt_random.verdict, "vs random", C.gr], [D.hypotheses.H1_gt_predecessor.verdict, "vs predecessor", C.rd], [D.hypotheses.H2_gt_compute_matched.verdict, "vs compute-matched", C.am], ["NOT_SUPPORTED", "overall", C.rd]]) +
          table(Object.keys(D.hypotheses).map(function (k) { var x = D.hypotheses[k]; return ["<b>" + esc(k) + "</b>", esc(x.verdict), fmt(x.mean_diff, 4), "[" + fmt(x.ci95[0], 4) + ", " + fmt(x.ci95[1], 4) + "]"]; }), ["contrast", "verdict", "mean Δ", "95% CI"]) +
          API.expl("A genuine plateau: evolution beats random and marginal, but not the strongest predecessor or a compute-matched search.");
      }).catch(function (e) { out.innerHTML = API.expl("feed unavailable: " + esc(e.message)); });
    } };
    M.e46world = { t: "E246 · per-world sealed MAE", k: "16 worlds · compare any two arms", r: function (b, arg) {
      var ctl = API.ctlRow(b), out = h("div"); b.appendChild(out); var st = { a: (arg && arg.a) || "G3", b: "G0" };
      API.seg(ctl, "arm", [["G0", "G0"], ["G3", "G3"], ["compute192", "compute"], ["random", "random"]], st.a, function (v) { st.a = v; draw(); });
      API.seg(ctl, "against", [["G0", "G0"], ["compute192", "compute"], ["random", "random"]], st.b, function (v) { st.b = v; draw(); });
      function draw() {
        feed("e246-portal").then(function (D) {
          var a = D.arms[st.a].per_world, b2 = D.arms[st.b].per_world;
          out.innerHTML = table(a.map(function (v, i) { return [i + 1, fmt(v, 4), fmt(b2[i], 4), (v - b2[i] >= 0 ? "+" : "") + fmt(v - b2[i], 4)]; }), ["world", st.a, st.b, "Δ"]) +
            API.expl("Lower is better. Paired differences are the unit of the bootstrap in the signed report.");
        }).catch(function (e) { out.innerHTML = API.expl("feed unavailable: " + esc(e.message)); });
      }
      draw();
    } };
    M.e46story = { t: "E246 · the chapter", k: "the strongest-researcher test in the full story", r: function (b) {
      var ctl = API.ctlRow(b), out = h("div"); b.appendChild(out); var i = 0;
      API.btn(ctl, "Next chapter", function () { draw(); });
      function draw() {
        get("/organism-history.json").then(function (D) {
          var rows = D.chapters.filter(function (c) { return (c.span || "").indexOf("E246") >= 0 || (c.text || "").indexOf("E246") >= 0; });
          if (!rows.length) { out.innerHTML = API.expl("no chapter"); return; }
          var c = rows[i % rows.length]; i++;
          out.innerHTML = API.bigs([[i + "/" + rows.length, "chapter", C.cy], [c.added, "added", C.vi], [esc(c.span), "span", C.am], ["NOT_SUPPORTED", "verdict", C.rd]]) + "<h3>" + esc(c.title) + "</h3><p>" + esc(c.text) + "</p>";
        }).catch(function (e) { out.innerHTML = API.expl("feed unavailable: " + esc(e.message)); });
      }
      draw();
    } };
    var THEMES = [["sealed arms", "e46arms"], ["generations", "e46gen"], ["hypotheses", "e46hyp"], ["per-world", "e46world"], ["chapter", "e46story"]];
    var SIDES = ["e46arms", "e46gen", "e46hyp", "e46world", "e46story", "e44pol", "e44seal", "e42seal", "e41seal", "e39pol"];
    var specs = [];
    for (var n = 0; n < 100; n++) {
      var t = THEMES[n % THEMES.length], s1 = SIDES[(n * 3 + 1) % SIDES.length], s2 = SIDES[(n * 5 + 2) % SIDES.length];
      if (s1 === t[1]) s1 = SIDES[(n + 4) % SIDES.length];
      if (s2 === t[1] || s2 === s1) s2 = SIDES[(n + 7) % SIDES.length];
      specs.push(["E246 live tool · " + t[0] + " · #" + (n + 1), [C.cy, C.gr, C.vi, C.am, C.pk][n % 5], [[t[1], 7, 1, { n: n }], [s1, 5, 0], [s2, 12, 0]]]);
    }
    return { modules: M, layouts: specs };
  }
  window.CAIN_PORTAL_EXT = (window.CAIN_PORTAL_EXT || []).concat([factory]);
  window.CAIN_PORTAL_E246 = { layouts: 100, note: "100 live E246 tools; portal total 3,200" };
})();
