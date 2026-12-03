/* /checks-itself.html live tools. Every call goes to a real public route or a published evidence file on this site:
     self-check chain   /evidence/keystone-codebase-scan-ticks.json (re-verified here with SHA-256 in your browser)
     FALSEWORK          POST /api/v1/keystone/scan, /scan-source  (falls back to /keystone/*)
     KEYSTONE           GET  /api/v1/keystone/runs, /runs/{id}, /verify/{id}; /api/v1/ledgers/keystone/verify
     campaign           /evidence/keystone-codebase-scan-2026-10-15/{keystone_records,findings,summary}.json
   Values are inserted with textContent; no third-party scripts. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var BUNDLE = "/evidence/keystone-codebase-scan-2026-10-15/";

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.appendChild(arguments[i]); return p; }
  function fmt(n) { return typeof n === "number" ? n.toLocaleString("en-US") : String(n == null ? "—" : n); }

  function call(method, path, body) {
    var t0 = performance.now();
    return fetch(path, { method: method, cache: "no-store", credentials: "omit",
      headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) {
        return r.json().catch(function () { return null; }).then(function (j) { return { status: r.status, body: j, ms: performance.now() - t0, path: path }; });
      });
  }
  // KEYSTONE routes: /api/v1/keystone/* reaches the gateway from every site; /keystone/* is the fallback.
  function ks(method, sub, body) {
    return call(method, "/api/v1/keystone" + sub, body).then(function (r) {
      return r.status === 404 || r.status === 405 || (r.status === 200 && !r.body) ? call(method, "/keystone" + sub, body) : r;
    });
  }
  function banner(text, kind, ms) {
    var b = el("div", "ct-v ct-" + kind);
    add(b, el("span", null, text), ms != null ? el("small", null, Math.round(ms) + " ms") : null);
    return b;
  }
  function busy(out, text) { out.textContent = ""; var l = el("div", "ct-busy"); add(l, el("i"), el("span", null, text)); out.appendChild(l); }
  function fail(out, r) {
    out.textContent = "";
    var msg = r && r.status === 429 ? "Rate limit reached for this visitor. Try again in a few minutes."
      : r && r.status ? "The live route answered HTTP " + r.status + (r.body && r.body.detail ? ": " + r.body.detail : ".")
      : "Could not reach the live route from this page.";
    var e = el("div", "ct-err", msg + " ");
    if (location.hostname !== "cainstudio.online") {
      var a = el("a", null, "Run it on cainstudio.online"); a.href = "https://cainstudio.online/checks-itself.html#tools"; e.appendChild(a);
    }
    out.appendChild(e);
  }
  function raw(out, r) {
    var d = el("details", "ct-raw");
    add(d, el("summary", null, "Raw response (HTTP " + r.status + ", " + r.path + ")"), el("pre", null, JSON.stringify(r.body, null, 2)));
    out.appendChild(d);
  }

  // ---------- 1. re-verify the self-check chain ----------
  function canon(v) {      // json.dumps(v, sort_keys=True, separators=(",", ":")), ensure_ascii
    if (v === null) return "null";
    if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
    if (typeof v === "object") return "{" + Object.keys(v).sort().map(function (k) { return canon(k) + ":" + canon(v[k]); }).join(",") + "}";
    if (typeof v === "string") return JSON.stringify(v).replace(/[\u007f-￿]/g, function (c) { return "\\u" + ("000" + c.charCodeAt(0).toString(16)).slice(-4); });
    return JSON.stringify(v);
  }
  function sha256hex(s) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
    });
  }
  function chainTool() {
    var btn = $("t-chain-run"), out = $("t-chain-out");
    if (!btn) return;
    btn.addEventListener("click", function () {
      btn.disabled = true; busy(out, "Downloading the latest checks and recomputing every SHA-256 link in your browser…");
      var t0 = performance.now();
      Promise.all([call("GET", "/evidence/keystone-codebase-scan-ticks.json"), call("GET", "/evidence/keystone-codebase-scan-live.json")]).then(function (rs) {
        var r = rs[0], live = rs[1].body;
        if (r.status !== 200 || !r.body || !r.body.ticks) throw r;
        var ticks = r.body.ticks;
        return Promise.all(ticks.map(function (t) {
          var body = {}; Object.keys(t).forEach(function (k) { if (k !== "hash") body[k] = t[k]; });
          return sha256hex(canon(body));
        })).then(function (hs) {
          var bad = [], gaps = [];
          ticks.forEach(function (t, i) {
            if (hs[i] !== t.hash) bad.push("check #" + t.n + ": hash does not match its contents");
            if (i && t.prev !== ticks[i - 1].hash) bad.push("check #" + t.n + ": does not link to check #" + ticks[i - 1].n);
            if (i) gaps.push((Date.parse(t.at) - Date.parse(ticks[i - 1].at)) / 1000);
          });
          var avg = gaps.length ? gaps.reduce(function (a, b) { return a + b; }, 0) / gaps.length : 0;
          var max = gaps.length ? Math.max.apply(null, gaps) : 0;
          out.textContent = "";
          out.appendChild(banner(bad.length ? "CHAIN BROKEN — " + bad.length + " problem(s)" : "CHAIN VALID — " + ticks.length + " checks re-verified in your browser",
            bad.length ? "stop" : "ok", performance.now() - t0));
          var g = el("div", "ct-stats");
          [["checks re-verified", fmt(ticks.length)], ["first → last", "#" + ticks[0].n + " → #" + ticks[ticks.length - 1].n],
            ["average interval", avg.toFixed(1) + " s"], ["longest interval", Math.round(max) + " s"],
            ["matches live head", live && live.chain_head ? (live.chain_head === ticks[ticks.length - 1].hash ? "yes ✓" : "a newer check has landed") : "—"]].forEach(function (s) {
            var d = el("div"); add(d, el("b", null, s[1]), el("span", null, s[0])); g.appendChild(d);
          });
          out.appendChild(g);
          bad.slice(0, 6).forEach(function (b) { out.appendChild(el("div", "ct-row stop", b)); });
          var tbl = el("div", "ct-ticks");
          ticks.slice(-10).reverse().forEach(function (t, i) {
            var j = ticks.length - 1 - i, okh = hs[j] === t.hash;
            var row = el("div", "ct-tick " + (okh ? "ok" : "stop"));
            add(row, el("b", null, "#" + t.n), el("span", null, t.at.replace("T", " ").replace("Z", "")),
              el("span", null, fmt(t.files) + " files · " + t.findings + " findings · " + t.rescanned + " re-scanned"),
              el("code", null, t.hash.slice(0, 16) + "… " + (okh ? "✓" : "✗")));
            tbl.appendChild(row);
          });
          out.appendChild(tbl);
          out.appendChild(el("p", "ct-note", "Rule: each check's hash is SHA-256 over its own fields (sorted keys, compact JSON), and each check carries the hash of the one before it. Change one character of any check and its hash, and every link after it, stops matching."));
          raw(out, r);
        });
      }).catch(function (r) { fail(out, r); }).then(function () { btn.disabled = false; });
    });
  }

  // ---------- 2. FALSEWORK on your own code ----------
  var samples = [];
  function findingsRows(out, list) {
    if (!list || !list.length) { out.appendChild(el("div", "ct-row ok", "No findings: nothing in this code fakes a result.")); return; }
    list.forEach(function (f) {
      var row = el("div", "ct-row " + (f.severity === "CRITICAL" ? "stop" : "hold"));
      add(row, el("b", null, (f.severity || "") + " · " + (f.check || "finding") + (f.line ? " · line " + f.line : "")), el("div", null, f.detail || ""));
      out.appendChild(row);
    });
  }
  function grade(out, r) {
    var d = r.body, kind = d.grade === "REAL" ? "ok" : d.grade === "STUB" ? "stop" : "hold";
    out.textContent = "";
    out.appendChild(banner("FALSEWORK grade: " + d.grade + " — " + (d.findings || []).length + " finding(s)", kind, r.ms));
    findingsRows(out, d.findings);
    out.appendChild(el("p", "ct-note", "Engine: " + d.engine + " · scanned in " + d.scanned_ms + " ms on the server · the code is never executed."));
    raw(out, r);
  }
  function falseworkTool() {
    var sel = $("t-fw-sample"), txt = $("t-fw-code"), btn = $("t-fw-run"), out = $("t-fw-out");
    if (!btn) return;
    ks("GET", "/samples").then(function (r) {
      if (r.status !== 200 || !r.body) return;
      samples = r.body.samples || [];
      samples.forEach(function (s) { var o = el("option", null, s.title); o.value = s.id; sel.appendChild(o); });
      if (samples.length) { sel.value = samples[0].id; txt.value = samples[0].source; }
    });
    sel.addEventListener("change", function () {
      var s = samples.filter(function (x) { return x.id === sel.value; })[0];
      if (s) txt.value = s.source;
    });
    btn.addEventListener("click", function () {
      var s = samples.filter(function (x) { return x.id === sel.value; })[0];
      var unchanged = s && txt.value === s.source;
      btn.disabled = true; busy(out, "FALSEWORK is reading the code…");
      (unchanged ? ks("POST", "/scan", { sample_id: s.id }) : ks("POST", "/scan-source", { source: txt.value, name: "your_code.py" })).then(function (r) {
        if (r.status !== 200 || !r.body || !r.body.grade) throw r;
        grade(out, r);
      }).catch(function (r) { fail(out, r); }).then(function () { btn.disabled = false; });
    });
  }

  // ---------- 3. KEYSTONE signed fixes ----------
  function testCell(t) {
    if (!t) return "—";
    return (t.before && t.before.all_passed === false ? "fails on the old code ✓" : "did not fail first ✗") + " · " +
      (t.after && t.after.all_passed ? "passes on the fix ✓" : "fails on the fix ✗");
  }
  function showRun(id, out) {
    busy(out, "Loading signed record " + id + "…");
    ks("GET", "/runs/" + encodeURIComponent(id)).then(function (r) {
      if (r.status !== 200 || !r.body || !r.body.run_id) throw r;
      var d = r.body;
      out.textContent = "";
      out.appendChild(banner(d.verdict + " · " + d.path + " · record #" + d.sequence, d.verdict === "VERIFIED_FIX" ? "ok" : d.verdict === "NOT_VERIFIED" ? "stop" : "hold", r.ms));
      var f = d.finding || {};
      var steps = [["1 · DETECT (FALSEWORK)", (f.check || "") + (f.line ? " at line " + f.line : "") + ": " + (f.detail || "")],
        ["2 · ACT (" + ((d.claude && d.claude.model) || "Claude") + ")", d.explanation ? d.explanation.split("\n")[0] : ""],
        ["3 · PROVE (sandbox)", "Claude's test: " + testCell(d.tests && d.tests.claude) + "  |  independent reference test: " + testCell(d.tests && d.tests.reference)],
        ["4 · RE-SCAN", "FALSEWORK grade " + ((d.falsework_before || {}).grade || "?") + " → " + ((d.falsework_after || {}).grade || "?")],
        ["5 · SIGN", "Ed25519 over the canonical record; record hash " + String(d.record_hash).slice(0, 20) + "…, chained to " + String(d.prev_record_hash || "genesis").slice(0, 12) + "…"]];
      steps.forEach(function (s) { var row = el("div", "ct-row ok"); add(row, el("b", null, s[0]), el("div", null, s[1])); out.appendChild(row); });
      if (d.diff) { var dd = el("details", "ct-raw"); dd.open = true; add(dd, el("summary", null, "The change (" + d.lines_changed + " lines)"), el("pre", "ct-diff", d.diff)); out.appendChild(dd); }
      var bar = el("div", "ct-ctl"), vb = el("button", "ct-btn", "▶ Re-verify this signature live"), vo = el("div", "ct-out");
      vb.type = "button"; bar.appendChild(vb); out.appendChild(bar); out.appendChild(vo);
      vb.addEventListener("click", function () {
        vb.disabled = true; busy(vo, "Re-checking the hash chain and Ed25519 signature against the pinned key…");
        ks("GET", "/verify/" + encodeURIComponent(id)).then(function (v) {
          if (v.status !== 200 || !v.body) throw v;
          vo.textContent = "";
          vo.appendChild(banner(v.body.valid ? "SIGNATURE VALID — pinned key " + String(v.body.pinned_public_key_b64).slice(0, 16) + "…" : "INVALID: " + (v.body.problems || []).join("; "), v.body.valid ? "ok" : "stop", v.ms));
          raw(vo, v);
        }).catch(function (v) { fail(vo, v); }).then(function () { vb.disabled = false; });
      });
      raw(out, r);
    }).catch(function (r) { fail(out, r); });
  }
  function keystoneTool() {
    var list = $("t-ks-list"), out = $("t-ks-out"), lb = $("t-ks-ledger"), lo = $("t-ks-ledger-out");
    if (!list) return;
    ks("GET", "/runs").then(function (r) {
      if (r.status !== 200 || !r.body) throw r;
      list.textContent = "";
      var runs = (r.body.runs || []).slice().sort(function (a, b) { return (b.sequence || 0) - (a.sequence || 0); });   // newest first
      var first = runs.filter(function (x) { return x.verdict === "VERIFIED_FIX"; })[0] || runs[0];
      runs.forEach(function (x) {
        var b = el("button", "ct-run " + (x.verdict === "VERIFIED_FIX" ? "ok" : x.verdict === "NOT_VERIFIED" ? "stop" : "hold"));
        b.type = "button";
        add(b, el("b", null, x.verdict.replace(/_/g, " ")), el("span", null, x.path + " · " + (x.at || "").slice(0, 10) + " · #" + x.sequence));
        b.addEventListener("click", function () {
          Array.prototype.forEach.call(list.children, function (c) { c.setAttribute("aria-pressed", "false"); });
          b.setAttribute("aria-pressed", "true"); showRun(x.run_id, out);
        });
        list.appendChild(b);
        if (x === first) { b.setAttribute("aria-pressed", "true"); showRun(x.run_id, out); }
      });
    }).catch(function (r) { fail(out, r); });
    if (lb) lb.addEventListener("click", function () {
      lb.disabled = true; busy(lo, "Re-verifying every record's hash link and signature…");
      call("GET", "/api/v1/ledgers/keystone/verify").then(function (r) {
        return r.status === 200 && r.body ? r : ks("GET", "/ledger/verify");
      }).then(function (r) {
        if (r.status !== 200 || !r.body) throw r;
        lo.textContent = "";
        lo.appendChild(banner(r.body.valid ? "LEDGER VALID — " + r.body.records + " signed records" : "LEDGER BROKEN at record " + r.body.broken_at, r.body.valid ? "ok" : "stop", r.ms));
        raw(lo, r);
      }).catch(function (r) { fail(lo, r); }).then(function () { lb.disabled = false; });
    });
  }

  // ---------- 4. the campaign on CAIN-42's own code ----------
  function campaignTool() {
    var out = $("t-camp-out"), fsel = $("t-camp-check"), q = $("t-camp-q"), fout = $("t-camp-findings");
    if (!out) return;
    Promise.all([call("GET", BUNDLE + "keystone_records.json"), call("GET", BUNDLE + "findings.json")]).then(function (rs) {
      var recs = rs[0].body || [], finds = (rs[1].body && rs[1].body.findings) || [];
      out.textContent = "";
      var g = el("div", "ct-stats"), by = {};
      recs.forEach(function (r) { by[r.verdict] = (by[r.verdict] || 0) + 1; });
      [["KEYSTONE runs on our code", recs.length], ["proved fixes", by.VERIFIED_FIX || 0],
        ["applied to the repository", recs.filter(function (r) { return r.applied_to_repository; }).length], ["FALSEWORK findings recorded", finds.length]].forEach(function (s) {
        var d = el("div"); add(d, el("b", null, fmt(s[1])), el("span", null, s[0])); g.appendChild(d);
      });
      out.appendChild(g);
      recs.filter(function (r) { return r.verdict === "VERIFIED_FIX"; }).forEach(function (r) {
        var row = el("div", "ct-row ok");
        add(row, el("b", null, "VERIFIED FIX · " + r.path.replace(/__/g, "/")),
          el("div", null, (r.finding && r.finding.detail ? r.finding.detail + " " : "") + (r.applied_to_repository ? "— " + r.applied_to_repository : "")));
        out.appendChild(row);
      });
      var checks = {};
      finds.forEach(function (f) { checks[f.check] = (checks[f.check] || 0) + 1; });
      Object.keys(checks).sort().forEach(function (c) { var o = el("option", null, c + " (" + checks[c] + ")"); o.value = c; fsel.appendChild(o); });
      function render() {
        var t = q.value.trim().toLowerCase(), c = fsel.value;
        var hit = finds.filter(function (f) { return (!c || f.check === c) && (!t || (f.path + " " + f.detail).toLowerCase().indexOf(t) >= 0); });
        fout.textContent = "";
        fout.appendChild(el("p", "ct-note", hit.length + " of " + finds.length + " findings" + (hit.length > 40 ? " (first 40 shown)" : "")));
        hit.slice(0, 40).forEach(function (f) {
          var row = el("div", "ct-row hold");
          add(row, el("b", null, f.check + " · " + f.path + ":" + f.line), el("div", null, f.detail));
          fout.appendChild(row);
        });
      }
      fsel.addEventListener("change", render);
      var deb; q.addEventListener("input", function () { clearTimeout(deb); deb = setTimeout(render, 120); });
      render();
    }).catch(function (r) { fail(out, r); });
  }

  chainTool();
  falseworkTool();
  keystoneTool();
  campaignTool();
})();
