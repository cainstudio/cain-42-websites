/* CAIN-42 E149 live verification portal (source: scripts/evolution149/web/e149-verify.js).
   Re-verifies the published E149 evidence bundle inside the visitor's browser: SHA-256 and Ed25519 via WebCrypto,
   statistics recomputed from the signed raw rows. Nothing is taken from our summary that the browser can check.
   <div id="e149-verify" data-bundle="/evidence/e149-replication-2026-11-22/"> */
(function () {
  "use strict";
  var host = document.getElementById("e149-verify");
  if (!host || host.dataset.ready) return;
  host.dataset.ready = "1";
  var BUNDLE = host.dataset.bundle;
  var TE = new TextEncoder();
  var RM = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- raw-lexeme JSON: re-canonicalise exactly like Python json.dumps(sort_keys, (",",":"), ensure_ascii) ---------- */
  function parseRaw(s) {
    var i = 0;
    function ws() { while (i < s.length && " \t\n\r".indexOf(s[i]) >= 0) i++; }
    function str() { var j = i++; while (s[i] !== '"') i += s[i] === "\\" ? 2 : 1; i++; return { t: "s", raw: s.slice(j, i), v: JSON.parse(s.slice(j, i)) }; }
    function val() {
      ws(); var c = s[i];
      if (c === "{") { i++; var o = []; ws(); if (s[i] === "}") { i++; return { t: "o", v: o }; }
        for (;;) { ws(); var k = str(); ws(); i++; var v = val(); o.push([k, v]); ws(); if (s[i] === ",") { i++; continue; } i++; return { t: "o", v: o }; } }
      if (c === "[") { i++; var a = []; ws(); if (s[i] === "]") { i++; return { t: "a", v: a }; }
        for (;;) { a.push(val()); ws(); if (s[i] === ",") { i++; continue; } i++; return { t: "a", v: a }; } }
      if (c === '"') return str();
      var j = i; while (i < s.length && ",]} \t\n\r".indexOf(s[i]) < 0) i++; return { t: "n", raw: s.slice(j, i) };
    }
    return val();
  }
  function canon(n, drop) {
    if (n.t === "o") return "{" + n.v.filter(function (kv) { return !drop || drop.indexOf(kv[0].v) < 0; })
      .sort(function (a, b) { return a[0].v < b[0].v ? -1 : a[0].v > b[0].v ? 1 : 0; })
      .map(function (kv) { return kv[0].raw + ":" + canon(kv[1]); }).join(",") + "}";
    if (n.t === "a") return "[" + n.v.map(function (x) { return canon(x); }).join(",") + "]";
    return n.raw;
  }

  /* ---------- crypto ---------- */
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); }
  function unhex(h) { var a = new Uint8Array(h.length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(h.substr(2 * i, 2), 16); return a; }
  function sha(data) { return crypto.subtle.digest("SHA-256", typeof data === "string" ? TE.encode(data) : data).then(hex); }
  var edOK = null;
  function edKey(pubHex) { return crypto.subtle.importKey("raw", unhex(pubHex), { name: "Ed25519" }, false, ["verify"]); }
  function edVerify(key, sigHex, msg) { return crypto.subtle.verify({ name: "Ed25519" }, key, unhex(sigHex), TE.encode(msg)); }
  function edSupported() {
    if (edOK !== null) return Promise.resolve(edOK);
    return crypto.subtle.importKey("raw", new Uint8Array(32).fill(1), { name: "Ed25519" }, false, ["verify"]).then(function () { return (edOK = true); }, function (e) { return (edOK = e && e.name === "DataError"); });
  }

  /* ---------- statistics (same rules as the preregistration) ---------- */
  var LF = [0]; function lf(n) { while (LF.length <= n) LF.push(LF[LF.length - 1] + Math.log(LF.length)); return LF[n]; }
  function signTail(w, l) { var n = w + l; if (!n) return 1; var m = -Infinity, t = [];
    for (var k = w; k <= n; k++) { var x = lf(n) - lf(k) - lf(n - k) - n * Math.LN2; t.push(x); if (x > m) m = x; }
    return Math.exp(m) * t.reduce(function (s, x) { return s + Math.exp(x - m); }, 0); }
  function t975(df) { var a = 1 / (df - 0.5), b = 48 / (a * a), c = ((20700 * a / b - 98) * a - 16) * a + 96.36,
      d = ((94.5 / (b + c) - 3) / b + 1) * Math.sqrt(a * Math.PI / 2) * df, x = d * 0.05, y = Math.pow(x, 2 / df);
    if (y > 0.05 + a) { var z = -1.959963985; y = z * z; c = (((0.05 * d * z - 5) * y - 7) * y - 2) * y + b + c;
      y = (((((0.4 * y + 6.3) * y + 36) * y + 94.5) / c - y - 3) / b + 1) * z; y = a * y * y; y = Math.expm1(y); }
    else y = ((1 / (((df + 6) / (df * y) - 0.089 * d - 0.822) * (df + 2) * 3) + 0.5 / (df + 4)) * y - 1) * (df + 1) / (df + 2) + 1 / y;
    return Math.sqrt(df * y); }
  function stats(d) { var n = d.length, m = d.reduce(function (s, x) { return s + x; }, 0) / n,
      sd = Math.sqrt(d.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / (n - 1)), se = sd / Math.sqrt(n), q = t975(n - 1),
      w = d.filter(function (x) { return x > 0; }).length, l = d.filter(function (x) { return x < 0; }).length;
    return { n: n, mean: m, lo: m - q * se, hi: m + q * se, w: w, l: l, t: n - w - l, p: signTail(w, l), prev: signTail(l, w) }; }
  function holm(ps) { var o = ps.map(function (p, i) { return i; }).sort(function (a, b) { return ps[a] - ps[b]; }), adj = [], run = 0;
    o.forEach(function (i, r) { run = Math.max(run, Math.min(1, (ps.length - r) * ps[i])); adj[i] = run; }); return adj; }
  function close(a, b, rel) { return Math.abs(a - b) <= (rel || 1e-9) * Math.max(1e-300, Math.abs(a), Math.abs(b)); }

  /* ---------- UI ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  host.innerHTML = '<div class="e149v-h"><b>Verify it yourself — live, in your browser</b><span>Your browser downloads the signed evidence and checks it with WebCrypto. No CAIN server computes these results.</span></div>' +
    '<div class="e149v-grid"><div><ol class="e149v-list" aria-live="polite"></ol><div class="e149v-act"><button type="button" class="e149v-btn">Run full re-verification (384 signed blocks · 10,240 tasks · ~3 MB)</button><span class="e149v-sum"></span></div></div>' +
    '<div><div class="e149v-cap">Signed blocks verified by your browser</div><div class="e149v-blocks" aria-hidden="true"></div>' +
    '<div class="e149v-cap">Per-block gain G148 − G147, recomputed here (256 primary blocks)</div><canvas class="e149v-hist" width="520" height="150" role="img" aria-label="Histogram of per-block differences, drawn as your browser recomputes them"></canvas>' +
    '<table class="e149v-tab"><thead><tr><th>Quantity</th><th>Published</th><th>Your browser</th></tr></thead><tbody></tbody></table></div></div>';
  var list = host.querySelector(".e149v-list"), btn = host.querySelector(".e149v-btn"), sum = host.querySelector(".e149v-sum"),
      bgrid = host.querySelector(".e149v-blocks"), tab = host.querySelector(".e149v-tab tbody"), hist = host.querySelector(".e149v-hist");
  for (var i = 0; i < 384; i++) bgrid.appendChild(document.createElement("i"));
  var passed = 0, total = 0;
  function step(label) {
    var li = document.createElement("li"); li.className = "run"; li.innerHTML = '<span class="st">…</span><span class="lb">' + esc(label) + '</span><span class="dt"></span>'; list.appendChild(li);
    var t0 = performance.now(); total++;
    return function (ok, detail) { li.className = ok === null ? "na" : ok ? "ok" : "bad"; passed += ok ? 1 : 0;
      li.querySelector(".st").textContent = ok === null ? "N/A" : ok ? "✓" : "✗";
      li.querySelector(".dt").textContent = (detail ? detail + " · " : "") + Math.round(performance.now() - t0) + " ms";
      sum.textContent = passed + " of " + total + " checks verified"; return ok; };
  }
  function cmp(name, pub, mine) { var tr = document.createElement("tr"); tr.innerHTML = "<td>" + esc(name) + "</td><td>" + esc(pub) + "</td><td>" + esc(mine) + (String(pub) === String(mine) ? " ✓" : " ✗") + "</td>"; tab.appendChild(tr); }
  function getText(path) { return fetch(BUNDLE + path + "?t=" + Date.now(), { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(path + " HTTP " + r.status); return r.text(); }); }
  function getBuf(path) { return fetch(BUNDLE + path + "?t=" + Date.now(), { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(path + " HTTP " + r.status); return r.arrayBuffer(); }); }
  function merkle(files) {
    var names = Object.keys(files).sort();
    return Promise.all(names.map(function (f) { return sha(f + ":" + files[f]).then(unhex); })).then(function (leaves) {
      function level(ls) { if (ls.length === 1) return Promise.resolve(hex(ls[0]));
        var ps = []; for (var i = 0; i < ls.length; i += 2) { var a = ls[i], b = ls[i + 1] || ls[i], c = new Uint8Array(64); c.set(a); c.set(b, 32); ps.push(crypto.subtle.digest("SHA-256", c).then(function (x) { return new Uint8Array(x); })); }
        return Promise.all(ps).then(level); }
      return level(leaves);
    });
  }
  function drawHist(diffs) {
    var g = hist.getContext("2d"), W = hist.width, H = hist.height, lo = -12, hi = 14, bins = {}, mx = 1;
    diffs.forEach(function (d) { bins[d] = (bins[d] || 0) + 1; mx = Math.max(mx, bins[d]); });
    g.clearRect(0, 0, W, H); var bw = W / (hi - lo + 1);
    for (var v = lo; v <= hi; v++) { var c = bins[v] || 0, h = (c / mx) * (H - 22); g.fillStyle = v > 0 ? "#34d399" : v < 0 ? "#f87171" : "#64748b"; g.fillRect((v - lo) * bw + 1, H - 16 - h, bw - 2, h); }
    g.fillStyle = "#8d9cb8"; g.font = "10px system-ui"; [lo, -6, 0, 6, hi].forEach(function (v) { g.fillText(String(v), (v - lo) * bw + 2, H - 3); });
    g.fillText("blocks: " + diffs.length, W - 80, 12);
  }

  var S = {};
  function quick() {
    if (!window.crypto || !crypto.subtle) { step("WebCrypto available")(false, "needs HTTPS and a modern browser"); return Promise.resolve(); }
    return Promise.all([getText("MANIFEST.json"), getText("e149-snapshot.json"), getText("MERKLE_ROOT.txt"), getText("preregistration.json"),
      getText("prereg_commit.json"), getText("raw/salt_commitment.json"), getText("raw/run.json"), edSupported()]).then(function (r) {
      S.manT = r[0]; S.man = JSON.parse(r[0]); S.snapT = r[1]; S.snap = JSON.parse(r[1]); S.root = r[2].trim(); S.preT = r[3]; S.pre = JSON.parse(r[3]);
      S.pc = JSON.parse(r[4]); S.com = JSON.parse(r[5]); S.runT = r[6]; S.run = JSON.parse(r[6]); var ed = r[7];
      var a = step("Public snapshot is the one signed in the manifest (SHA-256)");
      return sha(S.snapT).then(function (h) { a(h === S.man.snapshot_sha256, h.slice(0, 16) + "…"); })
        .then(function () { var b = step("Manifest signature (Ed25519, bundle key " + S.man.bundle_pubkey_ed25519.slice(0, 10) + "…)");
          if (!ed) return b(null, "this browser has no WebCrypto Ed25519; use the offline verifier");
          return edKey(S.man.bundle_pubkey_ed25519).then(function (k) { return edVerify(k, S.man.signature, canon(parseRaw(S.manT), ["signature"])); }).then(function (v) { b(v); }); })
        .then(function () { var c = step("Merkle root recomputed from the manifest's file hashes"); return merkle(S.man.files).then(function (m) { c(m === S.root && m === S.man.merkle_root && m === S.snap.merkle_root, m.slice(0, 16) + "…"); }); })
        .then(function () { var d = step("Preregistration hash recomputed"); return sha(canon(parseRaw(S.preT), ["preregistration_hash"])).then(function (h) { d(h === S.pre.preregistration_hash, h.slice(0, 16) + "…"); }); })
        .then(function () { step("Preregistered (commit " + S.pc.commit.slice(0, 9) + ") before the salt existed")(S.pc.commit_time_utc < S.com.committed_at, S.pc.commit_time_utc + " < " + S.com.committed_at); })
        .then(function () { var e = step("Unpredictable salt: commitment = SHA-256(revealed salt)"); return sha(unhex(S.run.salt_hex_revealed_after_signing)).then(function (h) { e(h === S.com.salt_sha256 && h === S.run.salt_sha256, h.slice(0, 16) + "…"); }); })
        .then(function () { var f = step("Evaluator's signed run record (replica " + S.run.host + ", uid " + S.run.uid + ")");
          if (!ed) return f(null, "no Ed25519 in this browser");
          return edKey(S.run.evaluator_pubkey_ed25519).then(function (k) { S.evKey = k; return edVerify(k, S.run.signature, canon(parseRaw(S.runT), ["signature"])); }).then(function (v) { f(v); }); });
    }).catch(function (e) { step("Download the signed bundle")(false, e.message); });
  }

  function full() {
    btn.disabled = true; btn.textContent = "Verifying…";
    var ed = edOK;
    var g = step("Download raw/blocks.jsonl and match the signed hash");
    return getBuf("raw/blocks.jsonl").then(function (buf) {
      return sha(buf).then(function (h) { g(h === S.run.blocks_sha256 && h === S.man.files["raw/blocks.jsonl"], (buf.byteLength / 1e6).toFixed(2) + " MB · " + h.slice(0, 12) + "…");
        S.lines = new TextDecoder().decode(buf).split("\n").filter(Boolean); S.rows = S.lines.map(function (l) { return JSON.parse(l); }); });
    }).then(function () {
      var h2 = step("Verify all " + S.rows.length + " evaluator signatures, streaming");
      if (!ed) return h2(null, "no Ed25519 in this browser");
      var cells = bgrid.children, okN = 0, idx = 0;
      function next() {
        if (idx >= S.lines.length) return Promise.resolve(h2(okN === S.lines.length, okN + "/" + S.lines.length));
        var batch = [];
        for (var b = 0; b < 64 && idx < S.lines.length; b++, idx++) (function (j) {
          var line = S.lines[j], sig = S.rows[j].signature, msg = line.replace(',"signature":"' + sig + '"', "");
          batch.push(edVerify(S.evKey, sig, msg).then(function (v) { if (v) okN++; cells[j].className = v ? "ok" : "bad"; }));
        })(idx);
        return Promise.all(batch).then(function () { return new Promise(function (r) { (RM ? setTimeout : requestAnimationFrame)(r); }); }).then(next);
      }
      return next();
    }).then(function () {
      var an = step("Recompute the replication verdict from the raw rows (preregistered rule)");
      var P = S.rows.filter(function (r) { return r.tag === "e149-primary"; }).sort(function (a, b) { return a.block - b.block; }),
          H = S.rows.filter(function (r) { return r.tag === "e149-heldout"; }).sort(function (a, b) { return a.block - b.block; });
      var dv = function (r, a, f) { return r.arms[a][f || "verified_discoveries"]; };
      var d = P.map(function (r) { return dv(r, "candidate") - dv(r, "parent"); }), s = stats(d);
      var shown = []; (function grow(k) { shown = d.slice(0, k); drawHist(shown); if (k < d.length) (RM ? setTimeout : requestAnimationFrame)(function () { grow(Math.min(d.length, k + 8)); }); })(8);
      var verdict = s.p < 0.05 && s.lo > 0 ? "REPLICATION_SUPPORTED" : s.mean <= 0 || s.prev < 0.05 ? "REPLICATION_NOT_SUPPORTED" : "REPLICATION_INCONCLUSIVE";
      var ta = S.snap.track_a;
      cmp("verdict", ta.verdict, verdict); cmp("mean gain / block", ta.mean_diff.toFixed(4), s.mean.toFixed(4));
      cmp("wins / losses / ties", ta.wins + "/" + ta.losses + "/" + ta.ties, s.w + "/" + s.l + "/" + s.t);
      cmp("95% CI lower", Number(ta.ci95[0]).toFixed(3), s.lo.toFixed(3)); cmp("sign test p", Number(ta.sign_p).toPrecision(3), s.p.toPrecision(3));
      an(verdict === ta.verdict && close(s.p, ta.sign_p, 1e-6) && Math.abs(s.mean - ta.mean_diff) < 1e-4, verdict);
      var c1 = step("Cost-aware reward (E145–E147 objective) recomputed");
      var s1 = stats(P.map(function (r) { return dv(r, "candidate", "efficiency_mean") - dv(r, "parent", "efficiency_mean"); }));
      cmp("cost-aware reward diff", Number(ta.cost_aware_reward_diff).toFixed(5), s1.mean.toFixed(5));
      c1(Math.abs(s1.mean - ta.cost_aware_reward_diff) < 1e-6, (s1.mean > 0 ? "+" : "") + s1.mean.toFixed(4) + " (G148 less efficient)");
      var c2 = step("Unfamiliar-domain non-inferiority recomputed (margin −0.8/block)");
      var hs = stats(H.map(function (r) { return dv(r, "candidate") - dv(r, "parent"); })), hv = hs.lo > -0.8 ? "NON_INFERIOR" : "NON_INFERIORITY_NOT_DEMONSTRATED";
      cmp("held-out verdict", ta.held_out.verdict, hv); c2(hv === ta.held_out.verdict, (hs.mean > 0 ? "+" : "") + hs.mean.toFixed(3) + ", CI low " + hs.lo.toFixed(3));
      var c3 = step("Mechanism verdict recomputed (Holm over 3 interventions)");
      var A = ["p_stop", "p_temper", "p_both"], ms = A.map(function (a) { return stats(P.map(function (r) { return dv(r, a) - dv(r, "parent"); })); }), adj = holm(ms.map(function (m) { return m.p; })),
          sig = A.map(function (a, i) { return adj[i] < 0.05 && ms[i].lo > 0; });
      var mv = sig[0] && sig[1] ? "STOPPING_AND_TEMPERING" : sig[0] ? "STOPPING_THRESHOLD" : sig[1] ? "TEMPERING" : sig[2] ? "INTERACTION" : "MECHANISM_UNRESOLVED";
      cmp("mechanism", S.snap.track_d.verdict, mv); cmp("tempering share of gain", S.snap.track_d.share_of_candidate_gain.p_temper, (ms[1].mean / s.mean).toFixed(4));
      c3(mv === S.snap.track_d.verdict, mv);
    }).then(function () {
      var r = step("Download every other bundle file and match the manifest");
      var names = Object.keys(S.man.files).filter(function (f) { return f !== "raw/blocks.jsonl"; }), bad = [];
      return Promise.all(names.map(function (f) { return getBuf(f).then(sha).then(function (h) { if (h !== S.man.files[f]) bad.push(f); }, function () { bad.push(f); }); }))
        .then(function () { r(!bad.length, (names.length - bad.length) + "/" + names.length + " files" + (bad.length ? " · mismatched: " + bad.join(", ") : "")); });
    }).then(function () {
      var x = step("Clean re-run on a second host gives identical block content");
      return getText("raw/reproduction_blocks.jsonl").then(function (t) {
        var strip = function (l) { var o = JSON.parse(l); var sig = o.signature; return l.replace(',"signature":"' + sig + '"', ""); };
        var a = S.lines.map(strip), b = t.split("\n").filter(Boolean).map(strip), same = a.length === b.length && a.every(function (v, i) { return v === b[i]; });
        x(same, same ? a.length + " blocks identical (signatures excluded)" : "content differs");
      });
    }).catch(function (e) { step("Full re-verification")(false, e.message); }).then(function () {
      btn.textContent = "Run again"; btn.disabled = false;
    });
  }
  btn.addEventListener("click", function () { list.innerHTML = ""; tab.innerHTML = ""; passed = total = 0; [].forEach.call(bgrid.children, function (c) { c.className = ""; }); quick().then(full); });
  quick();
})();
