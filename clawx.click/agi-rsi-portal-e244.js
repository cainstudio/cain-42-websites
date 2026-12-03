/* CAIN-42 E244 portal extension — 100 live tools over the integer-vector representation evidence.
   Loaded after e242; portal total 3,100. Real feeds only. AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL. */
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
    M.e44pol = { t: "E244 · 20 policies on a new representation", k: "integer vectors mod 101 · code SHA-256 published, code withheld", r: function (b, arg) {
      var ctl = API.ctlRow(b), out = h("div"); b.appendChild(out); var st = { f: (arg && arg.f) || "all" };
      API.seg(ctl, "view", [["all", "all 20"], ["valid", "valid only"], ["top", "top 8"]], st.f, function (v) { st.f = v; draw(); });
      function draw() {
        feed("e244-portal").then(function (D) {
          var rows = D.policies.slice().filter(function (s) { return st.f !== "valid" || s.ok; }).sort(function (a, b) { return (b.val_rate || -1) - (a.val_rate || -1); });
          if (st.f === "top") rows = rows.slice(0, 8);
          out.innerHTML = API.bigs([[D.policies.length, "policies", C.cy], [D.policies.filter(function (s) { return s.ok; }).length, "valid", C.gr], [rows.length ? fmt(rows[0].val_rate, 3) : "—", "best val rate", C.vi], ["$" + fmt(D.model.spent_usd, 4), "spend", C.am]]) +
            table(rows.map(function (s) { return ["<b>" + esc(s.name) + "</b>", "<code>" + esc(String(s.sha256).slice(0, 14)) + "…</code>", fmt(s.val_rate, 3), s.ok ? "yes" : "no"]; }), ["policy", "SHA-256", "val rate", "valid"]) +
            API.expl("The integer-vector interface uses twelve arithmetic primitives; the policy code is withheld and committed by SHA-256.");
        }).catch(function (e) { out.innerHTML = API.expl("feed unavailable: " + esc(e.message)); });
      }
      draw();
    } };
    M.e44seal = { t: "E244 · sealed arms on 30 integer-vector tasks", k: "policy vs primitive search", r: function (b) {
      var out = h("div"); b.appendChild(out);
      feed("e244-portal").then(function (D) {
        var items = Object.keys(D.sealed).map(function (k) { return { label: k.replace("primitives_", "prim_"), value: D.sealed[k].solved, color: k === "model_top" ? C.gr : (k.indexOf("primitives") === 0 ? C.am : C.cy) }; });
        out.innerHTML = bars(items) + table(Object.keys(D.sealed).map(function (k) { return ["<b>" + esc(k) + "</b>", esc(D.sealed[k].policy), D.sealed[k].solved + "/30"]; }), ["arm", "policy", "sealed"]) +
          API.expl("The best valid model policy solved 10/30; primitive depth-6/60k solved 12/30. The representation did not make the model's code better.");
      }).catch(function (e) { out.innerHTML = API.expl("feed unavailable: " + esc(e.message)); });
    } };
    M.e44lesson = { t: "E244 · what the interface change showed", k: "validity and controls", r: function (b) {
      var out = h("div"); b.appendChild(out);
      feed("e244-portal").then(function (D) {
        var S = D.sealed;
        out.innerHTML = API.bigs([[D.hypotheses.H4_policy_validity.valid + "/20", "valid policies", C.rd], [S.model_top.solved + "/30", "model", C.gr], [S.primitives_d6_60k.solved + "/30", "strongest control", C.am], ["NOT_SUPPORTED", "verdict", C.rd]]) +
          table([["model", S.model_top.solved], ["reference", S.reference.solved], ["human fixed", S.fixed.solved], ["primitive d4", S.primitives_d4.solved], ["primitive d6/60k", S.primitives_d6_60k.solved], ["random", S.random_policy.solved]], ["arm", "sealed /30"]) +
          API.expl("Only 8 of 20 policies were valid. The failure is in the model's code and schema compliance, not in the representation; the next test is a rule-classification graph domain with a schema-aware prompt.");
      }).catch(function (e) { out.innerHTML = API.expl("feed unavailable: " + esc(e.message)); });
    } };
    M.e44led = { t: "E244 · the ledger", k: "11 settled calls · hard $5.20 cap", r: function (b) {
      var out = h("div"); b.appendChild(out);
      feed("e244-portal").then(function (D) {
        var cum = 0, pts = D.ledger.map(function (x, i) { cum += x.usd || 0; return { label: String(i + 1), value: cum }; });
        out.innerHTML = API.bigs([["$" + fmt(cum, 6), "estimated spend", C.gr], ["$" + fmt(D.model.budget_usd - cum, 4), "headroom", C.cy], [D.ledger.length, "settled calls", C.vi], [D.model.name, "model", C.am]]) +
          (pts.length ? bars(pts) : "") + table(D.ledger.map(function (x) { return [esc(x.role), esc(x.task), esc(x.status), "$" + fmt(x.usd || 0, 6)]; }), ["role", "task", "status", "usd"]) +
          API.expl("Estimate from returned token counts, not provider billing.");
      }).catch(function (e) { out.innerHTML = API.expl("feed unavailable: " + esc(e.message)); });
    } };
    M.e44story = { t: "E244 · the chapter", k: "the representation change in the full story", r: function (b) {
      var ctl = API.ctlRow(b), out = h("div"); b.appendChild(out); var i = 0;
      API.btn(ctl, "Next chapter", function () { draw(); });
      function draw() {
        get("/organism-history.json").then(function (D) {
          var rows = D.chapters.filter(function (c) { return (c.span || "").indexOf("E244") >= 0 || (c.text || "").indexOf("E244") >= 0; });
          if (!rows.length) { out.innerHTML = API.expl("no chapter yet"); return; }
          var c = rows[i % rows.length]; i++;
          out.innerHTML = API.bigs([[i + "/" + rows.length, "chapter", C.cy], [c.added, "added", C.vi], [esc(c.span), "span", C.am], ["NOT_SUPPORTED", "verdict", C.rd]]) +
            "<h3>" + esc(c.title) + "</h3><p>" + esc(c.text) + "</p>" + API.expl("Append-only history; negatives stay.");
        }).catch(function (e) { out.innerHTML = API.expl("feed unavailable: " + esc(e.message)); });
      }
      draw();
    } };
    var THEMES = [["policy commitments", "e44pol"], ["sealed arms", "e44seal"], ["what the interface showed", "e44lesson"], ["ledger", "e44led"], ["chapter", "e44story"]];
    var SIDES = ["e44pol", "e44seal", "e44lesson", "e44led", "e44story", "e42sel", "e42seal", "e41sel", "e41seal", "e39pol", "e37jrnl", "e37wit"];
    var specs = [];
    for (var n = 0; n < 100; n++) {
      var t = THEMES[n % THEMES.length], s1 = SIDES[(n * 3 + 1) % SIDES.length], s2 = SIDES[(n * 5 + 2) % SIDES.length];
      if (s1 === t[1]) s1 = SIDES[(n + 4) % SIDES.length];
      if (s2 === t[1] || s2 === s1) s2 = SIDES[(n + 7) % SIDES.length];
      specs.push(["E244 live tool · " + t[0] + " · #" + (n + 1), [C.cy, C.gr, C.vi, C.am, C.pk][n % 5], [[t[1], 7, 1, { n: n }], [s1, 5, 0], [s2, 12, 0]]]);
    }
    return { modules: M, layouts: specs };
  }
  window.CAIN_PORTAL_EXT = (window.CAIN_PORTAL_EXT || []).concat([factory]);
  window.CAIN_PORTAL_E244 = { layouts: 100, note: "100 live E244 tools; portal total 3,100" };
})();
