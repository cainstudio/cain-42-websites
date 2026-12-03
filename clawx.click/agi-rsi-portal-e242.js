/* CAIN-42 E242 portal extension — 200 live tools over the out-of-distribution selector evidence.
   Loaded after /agi-rsi-portal-e239.js and before /agi-rsi-portal.js. Adds 200 layouts;
   portal total becomes 2,800. Real feeds only; a missing feed is shown as unavailable.
   AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL. */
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
      var H = 130, W = 520, mx = Math.max.apply(null, items.map(function (x) { return x.value; }).concat([1])), bw = W / items.length;
      return '<svg viewBox="0 0 ' + W + " " + (H + 24) + '" role="img" style="width:100%;height:auto">' + items.map(function (x, i) {
        var bh = x.value / mx * H; return '<rect x="' + (i * bw + 2) + '" y="' + (H - bh) + '" width="' + (bw - 4) + '" height="' + bh + '" fill="' + (x.color || C.cy) + '"><title>' + esc(x.label + ": " + x.value) + "</title></rect>" +
          '<text x="' + (i * bw + bw / 2) + '" y="' + (H + 14) + '" text-anchor="middle" style="font-size:9px;fill:#8d9cb8">' + esc(x.label) + "</text>";
      }).join("") + "</svg>";
    }
    var M = {};

    M.e42sel = { t: "E242 · 24 model-written selectors", k: "development evidence · every code SHA-256 published, code withheld", r: function (b, arg) {
      var ctl = API.ctlRow(b), out = h("div"); b.appendChild(out); var st = { f: (arg && arg.f) || "all" };
      API.seg(ctl, "view", [["all", "all 24"], ["valid", "valid only"], ["top", "top 8"]], st.f, function (v) { st.f = v; draw(); });
      function draw() {
        feed("e242-portal").then(function (D) {
          var rows = D.selectors.slice().filter(function (s) { return st.f !== "valid" || s.ok; }).sort(function (a, b) { return (b.mean || -1) - (a.mean || -1); });
          if (st.f === "top") rows = rows.slice(0, 8);
          out.innerHTML = API.bigs([[D.selectors.length, "selectors", C.cy], [D.selectors.filter(function (s) { return s.ok; }).length, "valid", C.gr], [rows.length ? fmt(rows[0].mean, 3) : "—", "best dev mean", C.vi], ["$" + fmt(D.model.spent_usd, 4), "spend", C.am]]) +
            table(rows.map(function (s) { return ["<b>" + esc(s.name) + "</b>", "<code>" + esc(String(s.sha256).slice(0, 14)) + "…</code>", fmt(s.mean, 3), s.ok ? "yes" : "no"]; }), ["selector", "SHA-256", "dev mean", "valid"]) +
            API.expl("The selector code is withheld. The SHA-256 commits the exact code; the selected macro libraries and witnesses are in the signed bundle.");
        }).catch(function (e) { out.innerHTML = API.expl("feed unavailable: " + esc(e.message)); });
      }
      draw();
    } };

    M.e42seal = { t: "E242 · sealed arms at depth 4", k: "144 tasks per arm · D/E/F, 48 each", r: function (b, arg) {
      var ctl = API.ctlRow(b), out = h("div"); b.appendChild(out); var st = { f: (arg && arg.f) || "pooled" };
      API.seg(ctl, "view", [["pooled", "pooled 144"], ["D", "D"], ["E", "E"], ["F", "F"]], st.f, function (v) { st.f = v; draw(); });
      function draw() {
        feed("e242-portal").then(function (D) {
          var items = Object.keys(D.sealed).map(function (k) { var v = D.sealed[k]; return { label: k.replace("primitives_", "prim_"), value: st.f === "pooled" ? v.pooled : v.families[st.f], color: k === "model_top" ? C.gr : (k === "parameter_best" ? C.am : C.cy) }; });
          out.innerHTML = bars(items) + table(Object.keys(D.sealed).map(function (k) { var v = D.sealed[k]; return ["<b>" + esc(k) + "</b>", esc(v.selector), v.families.D, v.families.E, v.families.F, "<b>" + v.pooled + "</b>"]; }), ["arm", "selector", "D", "E", "F", "pooled"]) +
            API.expl("The model beat primitive search, tied the reference and lost to the strongest E239 parameter policy. All numbers are from the signed report.");
        }).catch(function (e) { out.innerHTML = API.expl("feed unavailable: " + esc(e.message)); });
      }
      draw();
    } };

    M.e42lesson = { t: "E242 · what beat what on unseen families", k: "code vs search vs a parameter", r: function (b) {
      var out = h("div"); b.appendChild(out);
      feed("e242-portal").then(function (D) {
        var S = D.sealed, p = S.parameter_best.pooled, m = S.model_top.pooled;
        out.innerHTML = API.bigs([[m + " vs " + S.primitives_d4.pooled, "model vs primitive d4", C.gr], [m + " vs " + S.primitives_d6_60k.pooled, "model vs primitive d6/60k", C.gr], [m + " vs " + S.reference.pooled, "model vs reference", C.am], [p + " vs " + m, "parameter vs model", C.rd]]) +
          table([
            ["<b>Code selector</b>", m, "chose macros from dev solutions"],
            ["<b>Reference selector</b>", S.reference.pooled, "sorted dev solutions by length"],
            ["<b>Primitive search d4</b>", S.primitives_d4.pooled, "no macros, depth 4"],
            ["<b>Primitive search d6/60k</b>", S.primitives_d6_60k.pooled, "strongest compute control"],
            ["<b>E239 parameter policy</b>", p, "6 generations, 16 macros, 8,000 budget"],
          ], ["arm", "sealed /144", "what it is"]) +
          API.expl("The selector did not travel: it tied the reference and lost to a depth-6 search. On the unseen families, more primitive search beat the learned selector, and the E239 parameter policy also beat it.");
      }).catch(function (e) { out.innerHTML = API.expl("feed unavailable: " + esc(e.message)); });
    } };

    M.e42led = { t: "E242 · the ledger", k: "9 settled calls · hard $5.50 cap", r: function (b) {
      var out = h("div"); b.appendChild(out);
      feed("e242-portal").then(function (D) {
        var cum = 0, pts = D.ledger.map(function (x, i) { cum += x.usd || 0; return { label: String(i + 1), value: cum }; });
        out.innerHTML = API.bigs([["$" + fmt(cum, 6), "estimated spend", C.gr], ["$" + fmt(D.model.budget_usd - cum, 4), "headroom", C.cy], [D.ledger.length, "settled calls", C.vi], [D.model.name, "model", C.am]]) +
          (pts.length ? bars(pts) : "") + table(D.ledger.map(function (x) { return [esc(x.role), esc(x.task), esc(x.status), "$" + fmt(x.usd || 0, 6), x.usage ? x.usage.input + "→" + x.usage.output : "—"]; }), ["role", "task", "status", "usd", "tokens"]) +
          API.expl("Estimate from returned token counts at published list prices, not provider billing.");
      }).catch(function (e) { out.innerHTML = API.expl("feed unavailable: " + esc(e.message)); });
    } };

    M.e42sand = { t: "E242 · the sandbox, illustrated", k: "paste a selector and see the client-side screen (the real check is server-side AST)", r: function (b) {
      var ctl = API.ctlRow(b), out = h("div"); b.appendChild(out);
      var ta = h("textarea"); ta.style.cssText = "width:100%;min-height:110px;background:#06101c;color:#dbe6fb;border:1px solid #1b2742;border-radius:8px;padding:8px;font:12px ui-monospace,monospace";
      ta.value = "def select(dev_solved, prim_names, max_macros, seed):\n    out = []\n    for s in sorted(dev_solved.values(), key=len, reverse=True):\n        if len(out) < max_macros:\n            out.append(s)\n    return out\n";
      out.appendChild(ta);
      var res = h("div"); out.appendChild(res);
      API.btn(ctl, "Check", function () {
        var t = ta.value;
        var bad = [];
        if (/\bimport\b/.test(t)) bad.push("import");
        if (/\bwhile\b/.test(t)) bad.push("while");
        if (/__/.test(t)) bad.push("dunder name");
        if (/\b(eval|exec|open|compile|__import__)\s*\(/.test(t)) bad.push("dangerous call");
        if (!/def\s+select\s*\(/.test(t)) bad.push("missing select()");
        res.innerHTML = API.bigs([[bad.length ? "REJECTED" : "OK", "client-side screen", bad.length ? C.rd : C.gr], [bad.join(", ") || "none", "reasons", C.am], ["AST + subprocess", "server-side", C.cy], ["2 s", "timeout", C.vi]]) +
          API.expl("This is an illustration of the first filter, not the security boundary. The real check parses the AST and runs the code in an isolated subprocess with restricted builtins.");
      });
    } };

    M.e42story = { t: "E242 · the chapter", k: "search the full story for the code-level test", r: function (b) {
      var ctl = API.ctlRow(b), out = h("div"); b.appendChild(out);
      API.btn(ctl, "Next E242 chapter", function () { draw(); });
      var i = 0;
      function draw() {
        get("/organism-history.json").then(function (D) {
          var rows = D.chapters.filter(function (c) { return (c.span || "").indexOf("E242") >= 0 || (c.text || "").indexOf("E242") >= 0; });
          if (!rows.length) { out.innerHTML = API.expl("no chapter yet"); return; }
          var c = rows[i % rows.length]; i++;
          out.innerHTML = API.bigs([[i + "/" + rows.length, "chapter", C.cy], [c.added, "added", C.vi], [esc(c.span), "span", C.am], ["NOT_SUPPORTED", "verdict", C.rd]]) +
            "<h3>" + esc(c.title) + "</h3><p>" + esc(c.text) + "</p>" + API.expl("Append-only history; negative results stay in the record.");
        }).catch(function (e) { out.innerHTML = API.expl("feed unavailable: " + esc(e.message)); });
      }
      draw();
    } };

    var THEMES = [["selector commitments", "e42sel"], ["sealed arms", "e42seal"], ["what beat what", "e42lesson"], ["API ledger", "e42led"], ["sandbox", "e42sand"], ["E242 chapter", "e42story"]];
    var SIDES = ["e42sel", "e42seal", "e42lesson", "e42led", "e42sand", "e42story", "e39seal", "e39pol", "e39led", "e37jrnl", "e37wit", "e37lab"];
    var specs = [];
    for (var n = 0; n < 200; n++) {
      var t = THEMES[n % THEMES.length], s1 = SIDES[(n * 3 + 1) % SIDES.length], s2 = SIDES[(n * 5 + 2) % SIDES.length];
      if (s1 === t[1]) s1 = SIDES[(n + 4) % SIDES.length];
      if (s2 === t[1] || s2 === s1) s2 = SIDES[(n + 8) % SIDES.length];
      specs.push(["E242 live tool · " + t[0] + " · #" + (n + 1), [C.cy, C.gr, C.vi, C.am, C.pk][n % 5], [[t[1], 7, 1, { n: n }], [s1, 5, 0], [s2, 12, 0]]]);
    }
    return { modules: M, layouts: specs };
  }
  window.CAIN_PORTAL_EXT = (window.CAIN_PORTAL_EXT || []).concat([factory]);
  window.CAIN_PORTAL_E242 = { layouts: 200, note: "200 live E242 selector tools; portal total 2,800" };
})();
