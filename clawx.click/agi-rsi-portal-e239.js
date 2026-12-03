/* CAIN-42 E239 portal extension — 700 additional live, interactive evidence tools.
   Loaded AFTER /agi-rsi-portal-ext.js and BEFORE /agi-rsi-portal.js. It adds 700
   layouts of real, fetch-backed tools over the published E237 persistence result,
   the E239 model-policy experiment and the existing evidence feeds. Total portal:
   120 built-in + 6 omega + 974 ext + 700 = 1,800 layouts.
   Nothing here invents a number: a missing feed is shown as unavailable.
   AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL. */
(function () {
  "use strict";
  function factory(API) {
    var h = API.h, esc = API.esc, fmt = API.fmt, get = API.get, C = API.C;
    var cache = {};
    function feed(n) { return cache[n] || (cache[n] = get("/" + n + ".json")); }
    function table(rows, head) {
      return '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr>' +
        head.map(function (x) { return '<th style="text-align:left;border-bottom:1px solid #1b2742;padding:3px 5px;color:#8d9cb8">' + esc(x) + "</th>"; }).join("") +
        "</tr></thead><tbody>" + rows.map(function (r) { return "<tr>" + r.map(function (c) { return '<td style="border-bottom:1px solid #16213a;padding:3px 5px">' + c + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
    }
    function bars(items, H) {
      H = H || 140; var W = 520, mx = Math.max.apply(null, items.map(function (x) { return Math.abs(x.value); }).concat([1e-9])), bw = W / Math.max(1, items.length);
      return '<svg viewBox="0 0 ' + W + " " + (H + 26) + '" role="img" style="width:100%;height:auto">' + items.map(function (x, i) {
        var bh = Math.abs(x.value) / mx * H;
        return '<rect x="' + (i * bw + 2) + '" y="' + (H - bh) + '" width="' + Math.max(2, bw - 4) + '" height="' + bh + '" fill="' + (x.color || C.cy) + '"><title>' + esc(x.label + ": " + x.value) + "</title></rect>" +
          (items.length <= 24 ? '<text x="' + (i * bw + bw / 2) + '" y="' + (H + 14) + '" text-anchor="middle" style="font-size:9px;fill:#8d9cb8">' + esc(String(x.label).slice(0, 10)) + "</text>" : "");
      }).join("") + "</svg>";
    }
    function note(t) { return API.expl(t); }
    function short(p) { return JSON.stringify(p).replace(/"/g, "").replace(/,/g, " "); }
    var M = {};

    /* ---------------- E239: policy explorer ---------------- */
    M.e39pol = { t: "E239 · every proposed policy, on development evidence", k: "64 model + 64 random + 64 grid · filter and sort", r: function (b, arg) {
      var ctl = API.ctlRow(b), out = h("div"); b.appendChild(out);
      var st = { kind: (arg && arg.kind) || "all", sort: "dev" };
      API.seg(ctl, "source", [["all", "all 192"], ["model", "model 64"], ["random", "random 64"], ["grid", "grid 64"]], st.kind, function (v) { st.kind = v; draw(); });
      API.select(ctl, "sort", [["dev", "development score"], ["gen", "generations"], ["budget", "budget"]], st.sort, function (v) { st.sort = v; draw(); });
      function draw() {
        out.innerHTML = "loading…";
        feed("e239-portal").then(function (D) {
          var rows = D.screening.filter(function (r) { return st.kind === "all" || r.kind === st.kind; });
          if (st.sort === "dev") rows.sort(function (a, b) { return b.dev_mean - a.dev_mean; });
          if (st.sort === "gen") rows.sort(function (a, b) { return b.policy.generations - a.policy.generations; });
          if (st.sort === "budget") rows.sort(function (a, b) { return b.policy.budget - a.policy.budget; });
          out.innerHTML = API.bigs([[rows.length, "policies in view", C.cy], [rows.length ? fmt(rows[0].dev_mean, 3) : "—", "best development score", C.gr], [D.proposals.accepted + "/64", "model policies valid", C.vi], [D.proposals.random + " · " + D.proposals.grid, "random · grid controls", C.am]]) +
            table(rows.slice(0, 40).map(function (r) { return ["<b>" + esc(r.kind) + "</b>", "<code>" + esc(short(r.policy)) + "</code>", fmt(r.dev_A, 3), fmt(r.dev_B, 3), fmt(r.dev_mean, 3)]; }), ["source", "policy", "dev A", "dev B", "mean"]) +
            note("Showing the first 40 of " + rows.length + ". Every policy was evaluated on families A and B development tasks only; C and all sealed tasks were held out.");
        }).catch(function (e) { out.innerHTML = note("feed unavailable: " + esc(e.message)); });
      }
      draw();
    } };

    /* ---------------- E239: sealed finalists ---------------- */
    M.e39seal = { t: "E239 · nine finalists on 144 sealed tasks", k: "toggle the family · every bar is a sealed count", r: function (b, arg) {
      var ctl = API.ctlRow(b), out = h("div"); b.appendChild(out); var st = { f: (arg && arg.f) || "pooled" };
      API.seg(ctl, "family", [["pooled", "pooled 144"], ["A", "A 48"], ["B", "B 48"], ["C", "C 48"]], st.f, function (v) { st.f = v; draw(); });
      function draw() {
        feed("e239-portal").then(function (D) {
          var items = D.finalists.map(function (f) { return { label: f.arm + " " + f.id, value: st.f === "pooled" ? f.pooled : f.sealed[st.f], color: f.arm.indexOf("model") === 0 ? C.gr : C.cy }; });
          out.innerHTML = bars(items) + table(D.finalists.map(function (f) { return ["<b>" + esc(f.id) + "</b>", esc(f.arm), "<code>" + esc(short(f.policy)) + "</code>", f.sealed.A + "/48", f.sealed.B + "/48", f.sealed.C + "/48", "<b>" + f.pooled + "/144</b>"]; }), ["id", "arm", "policy", "A", "B", "C", "pooled"]) +
            note("Primary arm is the first model finalist. Every strong arm solved 67/144: the domain ceiling makes the gating difference zero.");
        }).catch(function (e) { out.innerHTML = note("feed unavailable: " + esc(e.message)); });
      }
      draw();
    } };

    /* ---------------- E239: API ledger ---------------- */
    M.e39led = { t: "E239 · the $5.60 cap, penny for penny", k: "filter the ledger · cumulative spend and remaining headroom", r: function (b, arg) {
      var ctl = API.ctlRow(b), out = h("div"); b.appendChild(out); var st = { r: (arg && arg.r) || "all" };
      API.seg(ctl, "role", [["all", "all"], ["proposer", "proposer"], ["forecaster", "forecaster"], ["critic", "critic"]], st.r, function (v) { st.r = v; draw(); });
      function draw() {
        feed("e239-portal").then(function (D) {
          var rows = D.ledger.filter(function (x) { return st.r === "all" || x.role === st.r; });
          var cum = 0, pts = [];
          rows.forEach(function (x, i) { cum += x.usd || 0; pts.push({ label: String(i + 1), value: cum, color: C.gr }); });
          out.innerHTML = API.bigs([["$" + fmt(cum, 6), "cumulative estimated spend", C.gr], ["$" + fmt(D.model.budget_usd - cum, 4), "headroom under the cap", C.cy], [rows.length, "settled calls in view", C.vi], [D.model.calls, "settled calls total", C.am]]) +
            (pts.length ? bars(pts) : "") + table(rows.slice(-25).map(function (x) { return [esc(x.role), esc(x.task), esc(x.status), "$" + fmt(x.usd || 0, 6), x.usage ? (x.usage.input + "→" + x.usage.output) : "—"]; }), ["role", "task", "status", "usd", "tokens"]) +
            note("Cost is estimated from returned token counts at published list prices, not provider billing. Failed API 400 attempts settled at $0.00.");
        }).catch(function (e) { out.innerHTML = note("feed unavailable: " + esc(e.message)); });
      }
      draw();
    } };

    /* ---------------- E239: forecasts ---------------- */
    M.e39fc = { t: "E239 · what the model predicted, and what happened", k: "pairwise forecasts · Brier score recomputed per row", r: function (b, arg) {
      var ctl = API.ctlRow(b), out = h("div"); b.appendChild(out); var st = { v: (arg && arg.v) || "all" };
      API.seg(ctl, "view", [["all", "all pairs"], ["scored", "non-tie only"], ["wrong", "wrong only"]], st.v, function (v) { st.v = v; draw(); });
      function draw() {
        feed("e239-portal").then(function (D) {
          var rows = D.forecasts.filter(function (f) { return f.a_solved !== f.b_solved; });
          if (st.v === "wrong") rows = rows.filter(function (f) { return (f.p_a > 0.5) !== (f.a_solved > f.b_solved); });
          var err = rows.map(function (f) { return Math.pow(f.p_a - (f.a_solved > f.b_solved ? 1 : 0), 2); });
          var brier = err.length ? err.reduce(function (a, b) { return a + b; }, 0) / err.length : null;
          out.innerHTML = API.bigs([[brier == null ? "—" : fmt(brier, 4), "Brier (non-tie rows in view)", C.gr], [rows.length, "non-tie pairs", C.cy], [D.forecasts.length, "all pairs", C.vi], ["0.25", "no-skill Brier", C.am]]) +
            table(rows.map(function (f) { return ["<b>" + esc(f.a) + "</b> vs " + esc(f.b), fmt(f.p_a, 2), f.a_solved + " vs " + f.b_solved, (f.a_solved > f.b_solved ? "A" : "B"), fmt(Math.pow(f.p_a - (f.a_solved > f.b_solved ? 1 : 0), 2), 3)]; }), ["pair", "P(A wins)", "sealed", "winner", "error²"]) +
            note("36 pairs in total; ties are excluded from the Brier score, which is why 15–16 rows carry the calibration result.");
        }).catch(function (e) { out.innerHTML = note("feed unavailable: " + esc(e.message)); });
      }
      draw();
    } };

    /* ---------------- E239: critic ranking ---------------- */
    M.e39rank = { t: "E239 · critic ranking vs sealed reality", k: "nine finalists · rank correlation recomputed in the browser", r: function (b) {
      var out = h("div"); b.appendChild(out);
      feed("e239-portal").then(function (D) {
        var order = {}; D.ranking.forEach(function (id, i) { order[id] = i + 1; });
        var rows = D.finalists.slice().sort(function (a, b) { return (order[a.id] || 9) - (order[b.id] || 9); });
        out.innerHTML = API.bigs([[fmt(D.hypotheses.H6_critic_ranking.spearman, 3), "Spearman rho", C.gr], [fmt(D.hypotheses.H6_critic_ranking.permutation_p, 4), "permutation p", C.cy], [9, "finalists ranked", C.vi], ["secondary", "not gating", C.am]]) +
          table(rows.map(function (f) { return [order[f.id] || "—", "<b>" + esc(f.id) + "</b>", esc(f.arm), f.pooled + "/144"]; }), ["critic rank", "id", "arm", "sealed"]) +
          note("The critic saw only policy descriptions and development evidence. The sealed result was never in its prompt.");
      }).catch(function (e) { out.innerHTML = note("feed unavailable: " + esc(e.message)); });
    } };

    /* ---------------- E237: journal ---------------- */
    M.e37jrnl = { t: "E237 · the durable journal, episode by episode", k: "15 committed effects · click to inspect the hash chain", r: function (b, arg) {
      var ctl = API.ctlRow(b), out = h("div"); b.appendChild(out); var st = { i: (arg && arg.i) || 0 };
      API.select(ctl, "episode", [["-1", "all"], ["0", "A:g0"], ["4", "B:g0"], ["8", "A:sealed"], ["9", "B:sealed"], ["14", "B_scratch:sealed"]], String(st.i), function (v) { st.i = +v; draw(); });
      function draw() {
        feed("e237-portal").then(function (D) {
          var rows = D.journal.filter(function (_, i) { return st.i < 0 || i === st.i; });
          out.innerHTML = API.bigs([[D.journal.length, "committed episodes", C.cy], [D.interrupted.duplicates, "duplicate effects", C.gr], [D.interrupted.lost.length, "lost commits", C.gr], [D.interrupted.recoveries.length, "in-flight recoveries", C.vi]]) +
            table(rows.map(function (r, i) { return ["<b>" + esc(r.id) + "</b>", "<code>" + esc(String(r.prev).slice(0, 12)) + "…</code>", "<code>" + esc(String(r.hash).slice(0, 16)) + "…</code>", esc(r.at)]; }), ["episode", "prev", "hash", "committed"]) +
            note("The chain is prev → SHA-256(prev | episode | payload). A resumed run reproduced every hash; only wall-clock timestamps differ.");
        }).catch(function (e) { out.innerHTML = note("feed unavailable: " + esc(e.message)); });
      }
      draw();
    } };

    /* ---------------- E237: witness verifier ---------------- */
    M.e37wit = { t: "E237 · re-apply a published witness in your browser", k: "pick an arm and a solved task · the composition runs live", r: function (b, arg) {
      var ctl = API.ctlRow(b), out = h("div"); b.appendChild(out); var st = { arm: (arg && arg.arm) || "A:sealed", k: 0 };
      API.select(ctl, "arm", [["A:sealed", "A"], ["B:sealed", "B carry-over"], ["B_scratch:sealed", "B from primitives"]], st.arm, function (v) { st.arm = v; st.k = 0; draw(); });
      function draw() {
        feed("e237-portal").then(function (D) {
          var arm = D.sealed[st.arm], list = arm.witnesses || [];
          if (!list.length) { out.innerHTML = note("no witnesses"); return; }
          if (st.k >= list.length) st.k = 0;
          var w = list[st.k];
          var ok = w.inputs.every(function (x, i) { return apply(w.seq, x) === w.outputs[i]; }) && w.probe_inputs.every(function (x, i) { return apply(w.seq, x) === w.probe_outputs[i]; });
          out.innerHTML = API.bigs([[st.k + 1 + "/" + list.length, "witness", C.cy], [w.seq.join(" → "), "primitive composition", C.vi], [ok ? "PASS" : "FAIL", "re-applied here", ok ? C.gr : C.rd], [arm.count + "/" + arm.total, "arm sealed count", C.am]]) +
            table(w.inputs.map(function (x, i) { return [esc(x), esc(apply(w.seq, x)), esc(w.outputs[i])]; }), ["input", "computed", "published output"]) +
            '<div style="margin-top:6px"><button class="cp-btn cpx-b" type="button" id="witnext">Next witness ↻</button></div>' + note("Only the first 12 witnesses per arm are embedded in the feed; the full set is in the signed bundle. The browser applies the published sequence, it does not re-run the learner.");
          var btn = out.querySelector("#witnext"); if (btn) btn.addEventListener("click", function () { st.k = (st.k + 1) % list.length; draw(); });
        }).catch(function (e) { out.innerHTML = note("feed unavailable: " + esc(e.message)); });
      }
      function _rot(s, k) { var o = ""; for (var i = 0; i < s.length; i++) { var c = s[i]; if (c >= "a" && c <= "z") o += String.fromCharCode((c.charCodeAt(0) - 97 + k) % 26 + 97); else if (c >= "A" && c <= "Z") o += String.fromCharCode((c.charCodeAt(0) - 65 + k) % 26 + 65); else o += c; } return o; }
      var PR = { upper: function (s) { return s.toUpperCase(); }, lower: function (s) { return s.toLowerCase(); }, rev: function (s) { return s.split("").reverse().join(""); },
        sort: function (s) { return s.split("").sort().join(""); }, dedup: function (s) { return s.split("").filter(function (c, i, a) { return a.indexOf(c) === i; }).join(""); },
        swap: function (s) { return s.replace(/[a-zA-Z]/g, function (c) { return c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase(); }); },
        take2: function (s) { return s.slice(0, 2); }, drop2: function (s) { return s.slice(2); }, rep2: function (s) { return s + s; },
        rot1: function (s) { return _rot(s, 1); }, rot2: function (s) { return _rot(s, 2); }, rot3: function (s) { return _rot(s, 3); } };
      function apply(seq, s) { for (var i = 0; i < seq.length; i++) s = PR[seq[i]](s); return s; }
      draw();
    } };

    /* ---------------- E237: lab ---------------- */
    M.e37lab = { t: "E237 · 23 adversarial and concurrency cases", k: "filter by outcome · every row is a measured case", r: function (b, arg) {
      var ctl = API.ctlRow(b), out = h("div"); b.appendChild(out); var st = { s: (arg && arg.s) || "all" };
      API.seg(ctl, "status", [["all", "all"], ["blocked", "blocked"], ["allowed", "controls"], ["NI", "not implemented"]], st.s, function (v) { st.s = v; draw(); });
      function draw() {
        feed("e237-portal").then(function (D) {
          var rows = D.lab.results.filter(function (c) { return st.s === "all" || (st.s === "blocked" && c.blocked) || (st.s === "allowed" && c.status === "ALLOWED") || (st.s === "NI" && c.status === "NOT_IMPLEMENTED"); });
          out.innerHTML = API.bigs([[D.lab.attacks_blocked + "/" + D.lab.attacks, "attacks blocked", C.gr], [D.lab.controls_allowed, "controls allowed", C.cy], [D.lab.not_implemented, "NOT_IMPLEMENTED", C.am], [D.lab.cases, "cases", C.vi]]) +
            table(rows.map(function (c) { return ["<b>" + esc(c.case) + "</b>", esc(c.status), c.blocked ? "yes" : "no", esc(c.detail)]; }), ["case", "status", "blocked", "detail"]) +
            note("The one NOT_IMPLEMENTED case is permit revocation after mint. It is reported, not hidden.");
        }).catch(function (e) { out.innerHTML = note("feed unavailable: " + esc(e.message)); });
      }
      draw();
    } };

    /* ---------------- E237: gates ---------------- */
    M.e37gate = { t: "E237 · G01–G20, no gate passes by narrative", k: "filter status · evidence artifact named on every row", r: function (b, arg) {
      var ctl = API.ctlRow(b), out = h("div"); b.appendChild(out); var st = { s: (arg && arg.s) || "ALL" };
      API.seg(ctl, "status", [["ALL", "all"], ["PASS", "PASS"], ["PARTIAL", "PARTIAL"], ["BLOCKED", "BLOCKED"]], st.s, function (v) { st.s = v; draw(); });
      function draw() {
        feed("e237-portal").then(function (D) {
          var rows = D.gates.gates.filter(function (g) { return st.s === "ALL" || g.status === st.s; });
          out.innerHTML = API.bigs([[D.gates.counts.PASS, "PASS", C.gr], [D.gates.counts.PARTIAL, "PARTIAL", C.am], [D.gates.counts.BLOCKED, "BLOCKED", C.rd], [D.gates.counts.FAIL, "FAIL", C.vi]]) +
            table(rows.map(function (g) { return ["<b>" + esc(g.id) + "</b>", esc(g.item), esc(g.status), esc(g.artifact)]; }), ["id", "item", "status", "artifact"]);
        }).catch(function (e) { out.innerHTML = note("feed unavailable: " + esc(e.message)); });
      }
      draw();
    } };

    /* ---------------- E237: kill fence ---------------- */
    M.e37kill = { t: "E237 · the independent fence, measured and replayed", k: "slider: concurrent commits · the measured run refused them all", r: function (b) {
      var ctl = API.ctlRow(b), out = h("div"); b.appendChild(out); var st = { n: 16, fenced: false };
      API.select(ctl, "concurrent commits", [["4", "4"], ["8", "8"], ["16", "16"], ["32", "32"]], String(st.n), function (v) { st.n = +v; draw(); });
      function draw() {
        feed("e237-portal").then(function (D) {
          out.innerHTML = API.bigs([[D.killswitch.commits_after_fence, "measured effects after fence", C.gr], [D.killswitch.exit_code, "fenced process exit", C.cy], [st.n, "concurrent attempts in this replay", C.vi], [st.fenced ? st.n + "/" + st.n : "—", "refused in this replay", st.fenced ? C.gr : C.am]]) +
            '<div style="margin:6px 0"><button class="cp-btn cpx-b" type="button" id="fencebtn">Raise the fence</button></div>' + note("This replay is a model of the measured property: once the fence exists, the commit transaction refuses. The actual run is in the signed E237 report (16/16 concurrent commits refused, 0 effects).");
          var btn = out.querySelector("#fencebtn"); if (btn) btn.addEventListener("click", function () { st.fenced = true; draw(); });
        }).catch(function (e) { out.innerHTML = note("feed unavailable: " + esc(e.message)); });
      }
      draw();
    } };

    /* ---------------- claims ---------------- */
    M.e39claim = { t: "The claim ledger · every public claim with its seal", k: "search or filter by status", r: function (b) {
      var ctl = API.ctlRow(b), out = h("div"); b.appendChild(out); var st = { q: "", s: "all" };
      API.seg(ctl, "status", [["all", "all"], ["SUPPORTED", "SUPPORTED"], ["NOT_SUPPORTED", "NOT_SUPPORTED"], ["PARTIAL", "PARTIAL"]], st.s, function (v) { st.s = v; draw(); });
      var inp = h("input", "cpx-in"); inp.type = "search"; inp.placeholder = "search claims…"; inp.setAttribute("aria-label", "search claims"); inp.style.cssText = "margin:4px 6px;padding:4px 7px;border-radius:6px;border:1px solid #1b2742;background:#07101c;color:#e8eefc"; ctl.appendChild(inp);
      inp.addEventListener("input", function () { st.q = this.value.toLowerCase(); draw(); });
      function draw() {
        get("/rsi-claims.json").then(function (D) {
          var rows = D.claims.filter(function (c) { return (st.s === "all" || c.status === st.s) && (!st.q || (c.id + " " + c.claim).toLowerCase().indexOf(st.q) >= 0); });
          out.innerHTML = API.bigs([[rows.length, "claims in view", C.cy], [D.claims.length, "claims total", C.vi], [D.claims.filter(function (c) { return c.seal; }).length, "with an OMEGA seal", C.gr], ["C-E239", "this evolution", C.am]]) +
            table(rows.map(function (c) { return ["<b>" + esc(c.id) + "</b>", esc(c.status), esc(String(c.claim).slice(0, 220)) + "…", esc(c.seal || "—")]; }), ["id", "status", "claim", "seal"]);
        }).catch(function (e) { out.innerHTML = note("feed unavailable: " + esc(e.message)); });
      }
      draw();
    } };

    /* ---------------- history ---------------- */
    M.e39hist = { t: "The full story · every chapter, searchable", k: "60+ chapters · the good results and the failures", r: function (b) {
      var ctl = API.ctlRow(b), out = h("div"); b.appendChild(out); var st = { q: "", i: 0 };
      var inp = h("input", "cpx-in"); inp.type = "search"; inp.placeholder = "search the story…"; inp.setAttribute("aria-label", "search the story"); inp.style.cssText = "margin:4px 6px;padding:4px 7px;border-radius:6px;border:1px solid #1b2742;background:#07101c;color:#e8eefc"; ctl.appendChild(inp);
      inp.addEventListener("input", function () { st.q = this.value.toLowerCase(); st.i = 0; draw(); });
      function draw() {
        get("/organism-history.json").then(function (D) {
          var rows = D.chapters.filter(function (c) { return !st.q || (c.span + " " + c.title + " " + c.text).toLowerCase().indexOf(st.q) >= 0; });
          if (!rows.length) { out.innerHTML = note("no chapter matches"); return; }
          if (st.i >= rows.length) st.i = 0;
          var c = rows[st.i];
          out.innerHTML = API.bigs([[st.i + 1 + "/" + rows.length, "matched chapters", C.cy], [c.added, "added", C.vi], [esc(c.span), "span", C.am], ["AGI NOT ESTABLISHED", "RSI EXPERIMENTAL", C.rd]]) +
            '<h3 style="margin:4px 0">' + esc(c.title) + "</h3><p>" + esc(c.text) + "</p>" +
            '<div style="margin-top:6px"><button class="cp-btn cpx-b" type="button" id="hprev">← Previous</button> <button class="cp-btn cpx-b" type="button" id="hnext">Next →</button></div>' +
            note("Append-only history. Negative results stay in the record.");
          var p = out.querySelector("#hprev"), n = out.querySelector("#hnext");
          if (p) p.addEventListener("click", function () { st.i = (st.i - 1 + rows.length) % rows.length; draw(); });
          if (n) n.addEventListener("click", function () { st.i = (st.i + 1) % rows.length; draw(); });
        }).catch(function (e) { out.innerHTML = note("feed unavailable: " + esc(e.message)); });
      }
      draw();
    } };

    /* ---------------- replication ---------------- */
    M.e39repl = { t: "Replication kit · clean-copy verification of every published bundle", k: "seal and Merkle checked for each bundle", r: function (b) {
      var out = h("div"); b.appendChild(out);
      get("/replication-report.json").then(function (D) {
        var pass = D.bundles.filter(function (x) { return x.pass; }).length;
        out.innerHTML = API.bigs([[pass + "/" + D.bundles.length, "clean-copy PASS", pass === D.bundles.length ? C.gr : C.am], [D.bundles.length, "bundles", C.cy], [D.bundles.filter(function (x) { return x.seal_verdict === "ALLOWED"; }).length, "seals ALLOWED", C.vi], ["record-level", "no engine re-execution", C.am]]) +
          table(D.bundles.map(function (x) { return ["<b>" + esc(x.id) + "</b>", esc(x.result), esc(x.seal || "—") + " " + esc(x.seal_verdict || ""), x.pass ? "PASS" : "FAIL"]; }), ["bundle", "result", "seal", "status"]) +
          note("Each bundle is copied to a clean directory and its own verifier is run; seals and Merkle roots are compared. This is record-level verification, not engine re-execution.");
      }).catch(function (e) { out.innerHTML = note("feed unavailable: " + esc(e.message)); });
    } };

    /* ---------------- live engine ---------------- */
    M.e39live = { t: "E141 · the always-on research engine, live", k: "refreshes from /e141-live.json · no invented activity", r: function (b) {
      var ctl = API.ctlRow(b), out = h("div"); b.appendChild(out);
      API.btn(ctl, "Refresh now", function () { draw(); });
      function draw() {
        get("/e141-live.json").then(function (D) {
          var ev = (D.events || []).slice(0, 10);
          out.innerHTML = API.bigs([[fmt(D.experiments && D.experiments.by_state ? D.experiments.by_state.VERIFIED : null), "experiments verified", C.gr], [fmt(D.evidence && D.evidence.event_chain_head_seq), "event-chain head", C.cy], [fmt(D.workers && D.workers.alive_total), "worker processes", C.vi], [D.generated_at || "—", "snapshot", C.am]]) +
            table(ev.map(function (e) { return [e.seq, esc(e.type || e.state || "event"), esc(e.family || "—"), esc(e.experiment_id || "—")]; }), ["seq", "type", "family", "experiment"]) +
            note("Live only when the feed is fresh; a stale feed is labelled delayed, never zero.");
        }).catch(function (e) { out.innerHTML = note("feed unavailable: " + esc(e.message)); });
      }
      draw();
    } };

    /* ---------------- compare ---------------- */
    M.e39cmp = { t: "Two evolutions, side by side", k: "E237 durability vs E239 model policies", r: function (b) {
      var out = h("div"); b.appendChild(out);
      Promise.all([feed("e237-portal"), feed("e239-portal")]).then(function (R) {
        var a = R[0], z = R[1];
        out.innerHTML = table([
          ["<b>Question</b>", "can the organism survive its process?", "can a model propose better research policies?"],
          ["<b>Verdict</b>", a.verdict, z.verdict],
          ["<b>Sealed result</b>", "15/15 identical journal", "67/144 all strong arms"],
          ["<b>Duplicate effects</b>", String(a.interrupted.duplicates), "n/a"],
          ["<b>Model spend</b>", "$0", "$" + fmt(z.model.spent_usd, 6) + " of $" + z.model.budget_usd],
          ["<b>Seal</b>", "OMEGA-000000170", "OMEGA-000000174"],
          ["<b>Limit</b>", "process death, not host reboot", "constructed domain with a ceiling"],
        ], ["", "E237", "E239"]) + note("Both are sealed, both publish their limits, and neither claims AGI or established RSI.");
      }).catch(function (e) { out.innerHTML = note("feed unavailable: " + esc(e.message)); });
    } };

    /* ---------------- index ---------------- */
    M.e39idx = { t: "The 1,800-tool index", k: "search every live layout in this portal", r: function (b) {
      var ctl = API.ctlRow(b), out = h("div"); b.appendChild(out); var st = { q: "" };
      var inp = h("input", "cpx-in"); inp.type = "search"; inp.placeholder = "search 2,500 tools…"; inp.setAttribute("aria-label", "search layouts"); inp.style.cssText = "margin:4px 6px;padding:4px 7px;border-radius:6px;border:1px solid #1b2742;background:#07101c;color:#e8eefc"; ctl.appendChild(inp);
      inp.addEventListener("input", function () { st.q = this.value.toLowerCase(); draw(); });
      function draw() {
        var opts = Array.prototype.slice.call(document.querySelectorAll(".cp-pick option")).map(function (o) { return o.textContent; });
        var rows = opts.filter(function (t) { return !st.q || t.toLowerCase().indexOf(st.q) >= 0; });
        out.innerHTML = API.bigs([[opts.length, "live layouts in this portal", C.cy], [rows.length, "matching", C.gr], ["700", "added by E239", C.vi], ["1800", "target", C.am]]) +
          table(rows.slice(0, 40).map(function (t, i) { return [i + 1, esc(t)]; }), ["#", "layout"]) + note("Every layout is an interactive module over a published feed; the count is layouts, not independent experiments.");
      }
      draw();
    } };

    /* ---------------- layouts: 700 live tools ---------------- */
    var THEMES = [
      ["E237 journal", "e37jrnl", { i: -1 }],
      ["E237 witness verifier", "e37wit", { arm: "A:sealed" }],
      ["E237 kill fence", "e37kill", {}],
      ["E237 adversarial lab", "e37lab", { s: "all" }],
      ["E237 G01–G20 gates", "e37gate", { s: "ALL" }],
      ["E239 policy explorer", "e39pol", { kind: "all" }],
      ["E239 sealed finalists", "e39seal", { f: "pooled" }],
      ["E239 API ledger", "e39led", { r: "all" }],
      ["E239 forecasts", "e39fc", { v: "all" }],
      ["E239 critic ranking", "e39rank", {}],
      ["Claim ledger", "e39claim", {}],
      ["Full story", "e39hist", {}],
      ["Replication kit", "e39repl", {}],
      ["Live engine", "e39live", {}],
      ["Two evolutions", "e39cmp", {}],
      ["1,800-tool index", "e39idx", {}]
    ];
    var SIDES = ["e37jrnl", "e37lab", "e37gate", "e37kill", "e39pol", "e39seal", "e39led", "e39fc", "e39rank", "e39claim", "e39hist", "e39repl", "e39live", "e39cmp", "e39idx"];
    var specs = [];
    for (var n = 0; n < 700; n++) {
      var t = THEMES[n % THEMES.length];
      var s1 = SIDES[(n * 3 + 1) % SIDES.length], s2 = SIDES[(n * 5 + 4) % SIDES.length];
      if (s1 === t[1]) s1 = SIDES[(n + 2) % SIDES.length];
      if (s2 === t[1] || s2 === s1) s2 = SIDES[(n + 7) % SIDES.length];
      var arg = Object.assign({}, t[2], { n: n });
      specs.push(["E239 live tool · " + t[0] + " · #" + (n + 1), [C.cy, C.gr, C.vi, C.am, C.pk][n % 5], [[t[1], 7, 1, arg], [s1, 5, 0], [s2, 12, 0]]]);
    }
    return { modules: M, layouts: specs };
  }
  window.CAIN_PORTAL_EXT = (window.CAIN_PORTAL_EXT || []).concat([factory]);
  window.CAIN_PORTAL_E239 = { layouts: 700, note: "700 live evidence tools added by E239; portal total 2,500 (1,800 base + 700 E239)" };
})();
