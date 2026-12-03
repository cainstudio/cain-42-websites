/* CAIN-42 E150 live verification portal (source: scripts/evolution150/web/e150-verify.js).
   Re-verifies the published E150 bundle in the visitor's browser (WebCrypto SHA-256 + Ed25519; verdicts recomputed from
   signed raw rows). Decorative page animation is paused while it runs. <div id="e150-verify" data-bundle="..."> */
(function () {
  "use strict";
  var host = document.getElementById("e150-verify");
  if (!host || host.dataset.ready) return;
  host.dataset.ready = "1";
  var BUNDLE = host.dataset.bundle, TE = new TextEncoder();
  function parseRaw(s) {
    var i = 0;
    function ws() { while (i < s.length && " \t\n\r".indexOf(s[i]) >= 0) i++; }
    function str() { var j = i++; while (s[i] !== '"') i += s[i] === "\\" ? 2 : 1; i++; return { t: "s", raw: s.slice(j, i), v: JSON.parse(s.slice(j, i)) }; }
    function val() { ws(); var c = s[i];
      if (c === "{") { i++; var o = []; ws(); if (s[i] === "}") { i++; return { t: "o", v: o }; } for (;;) { ws(); var k = str(); ws(); i++; o.push([k, val()]); ws(); if (s[i] === ",") { i++; continue; } i++; return { t: "o", v: o }; } }
      if (c === "[") { i++; var a = []; ws(); if (s[i] === "]") { i++; return { t: "a", v: a }; } for (;;) { a.push(val()); ws(); if (s[i] === ",") { i++; continue; } i++; return { t: "a", v: a }; } }
      if (c === '"') return str();
      var j = i; while (i < s.length && ",]} \t\n\r".indexOf(s[i]) < 0) i++; return { t: "n", raw: s.slice(j, i) }; }
    return val();
  }
  function canon(n, drop) {
    if (n.t === "o") return "{" + n.v.filter(function (kv) { return !drop || drop.indexOf(kv[0].v) < 0; }).sort(function (a, b) { return a[0].v < b[0].v ? -1 : a[0].v > b[0].v ? 1 : 0; }).map(function (kv) { return kv[0].raw + ":" + canon(kv[1]); }).join(",") + "}";
    if (n.t === "a") return "[" + n.v.map(function (x) { return canon(x); }).join(",") + "]";
    return n.raw;
  }
  function child(n, key) { for (var i = 0; i < n.v.length; i++) if (n.v[i][0].v === key) return n.v[i][1]; return null; }
  function hex(b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }
  function unhex(h) { var a = new Uint8Array(h.length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(h.substr(2 * i, 2), 16); return a; }
  function sha(d) { return crypto.subtle.digest("SHA-256", typeof d === "string" ? TE.encode(d) : d).then(hex); }
  function edKey(p) { return crypto.subtle.importKey("raw", unhex(p), { name: "Ed25519" }, false, ["verify"]); }
  function edV(k, s, m) { return crypto.subtle.verify({ name: "Ed25519" }, k, unhex(s), TE.encode(m)); }
  var edOK = null;
  function edSupported() { if (edOK !== null) return Promise.resolve(edOK); return crypto.subtle.importKey("raw", new Uint8Array(32).fill(1), { name: "Ed25519" }, false, ["verify"]).then(function () { return (edOK = true); }, function (e) { return (edOK = !!e && e.name === "DataError"); }); }
  var LF = [0]; function lf(n) { while (LF.length <= n) LF.push(LF[LF.length - 1] + Math.log(LF.length)); return LF[n]; }
  function mcn(b, c) { var n = b + c; if (!n) return 1; var m = -Infinity, t = []; for (var k = b; k <= n; k++) { var x = lf(n) - lf(k) - lf(n - k) - n * Math.LN2; t.push(x); if (x > m) m = x; } return Math.min(1, Math.exp(m) * t.reduce(function (s, x) { return s + Math.exp(x - m); }, 0)); }
  function holm(ps) { var o = ps.map(function (p, i) { return i; }).sort(function (a, b) { return ps[a] - ps[b]; }), adj = [], run = 0; o.forEach(function (i, r) { run = Math.max(run, Math.min(1, (ps.length - r) * ps[i])); adj[i] = run; }); return adj; }
  function yieldNow() { return new Promise(function (r) { setTimeout(r, 0); }); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  host.innerHTML = '<div class="e150v-h"><b>Verify E150 yourself — live, in your browser</b><span>WebCrypto checks the signed bundle and recomputes every verdict from raw rows. Decorative animation pauses while it runs.</span></div>' +
    '<div class="e150v-g"><div><ol class="e150v-l" aria-live="polite"></ol><div class="e150v-a"><button type="button" class="e150v-b">Run full re-verification (all signed rows, lineage and verdicts)</button><span class="e150v-s"></span></div></div>' +
    '<div><div class="e150v-c">Signed result rows verified by your browser</div><div class="e150v-bar"><i></i></div><div class="e150v-n"></div><table class="e150v-t"><thead><tr><th>Decision</th><th>Published</th><th>Your browser</th></tr></thead><tbody></tbody></table></div></div>';
  var list = host.querySelector(".e150v-l"), btn = host.querySelector(".e150v-b"), sumEl = host.querySelector(".e150v-s"), bar = host.querySelector(".e150v-bar i"), cnt = host.querySelector(".e150v-n"), tab = host.querySelector(".e150v-t tbody");
  var passed = 0, total = 0, S = {};
  function step(label) { var li = document.createElement("li"); li.className = "run"; li.innerHTML = '<span class="st">…</span><span class="lb">' + esc(label) + '</span><span class="dt"></span>'; list.appendChild(li); var t0 = performance.now(); total++;
    return function (ok, d) { li.className = ok === null ? "na" : ok ? "ok" : "bad"; passed += ok ? 1 : 0; li.querySelector(".st").textContent = ok === null ? "N/A" : ok ? "✓" : "✗"; li.querySelector(".dt").textContent = (d ? d + " · " : "") + Math.round(performance.now() - t0) + " ms"; sumEl.textContent = passed + " of " + total + " checks verified"; return ok; }; }
  function cmp(n, a, b) { var tr = document.createElement("tr"); tr.innerHTML = "<td>" + esc(n) + "</td><td>" + esc(a) + "</td><td>" + esc(b) + (String(a) === String(b) ? " ✓" : " ✗") + "</td>"; tab.appendChild(tr); }
  function get(p, buf) { return fetch(BUNDLE + p + "?t=" + Date.now(), { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(p + " HTTP " + r.status); return buf ? r.arrayBuffer() : r.text(); }); }
  function merkle(files) { var names = Object.keys(files).sort();
    return Promise.all(names.map(function (f) { return sha(f + ":" + files[f]).then(unhex); })).then(function lvl(ls) { if (ls.length === 1) return hex(ls[0]);
      var ps = []; for (var i = 0; i < ls.length; i += 2) { var c = new Uint8Array(64); c.set(ls[i]); c.set(ls[i + 1] || ls[i], 32); ps.push(crypto.subtle.digest("SHA-256", c).then(function (x) { return new Uint8Array(x); })); } return Promise.all(ps).then(lvl); }); }
  function rowsOf(text) { var lines = text.split("\n").filter(Boolean); return { lines: lines, rows: lines.map(function (l) { return JSON.parse(l); }) }; }
  // Signature checks run in a Web Worker (own thread + own WebCrypto) so page animation cannot slow them down.
  var WURL = (document.currentScript && document.currentScript.src) ? new URL("e150-sigworker.js", document.currentScript.src).href : "/e150-sigworker.js";
  function verifyRows(pub, key, R, from, total, label) {
    var items = R.rows.map(function (r, j) { return [r.signature, R.lines[j].replace(',"signature":"' + r.signature + '"', "")]; });
    function show(n) { bar.style.width = (100 * (from + n) / total).toFixed(1) + "%"; cnt.textContent = (from + n) + " / " + total + " signatures (" + label + ")"; }
    var w = null;
    try { w = new Worker(WURL); } catch (e) { w = null; }
    if (w) return new Promise(function (res) {
      w.onmessage = function (e) { if (e.data.done) { w.terminate(); show(items.length); res(e.data.ok); } else show(e.data.progress); };
      w.onerror = function () { w.terminate(); res(mainThread()); };
      w.postMessage({ pub: pub, items: items });
    });
    return mainThread();
    function mainThread() { var ok = 0, i = 0;
      function more() { if (i >= items.length) return Promise.resolve(ok); var b = items.slice(i, i + 128); i += b.length;
        return Promise.all(b.map(function (x) { return edV(key, x[0], x[1]); })).then(function (r) { ok += r.filter(Boolean).length; show(i); return yieldNow(); }).then(more); }
      return more(); }
  }
  function T(rows) { var t = {}; rows.forEach(function (r) { var k = r.family + "|" + r.problem; (t[k] = t[k] || {})[r.arm] = r; }); return t; }
  function pair(t, a, b, fams, key) { key = key || "discovery"; var bb = 0, cc = 0, n = 0, sa = 0, sb = 0;
    Object.keys(t).forEach(function (k) { if (fams.indexOf(k.split("|")[0]) < 0 || !t[k][a] || !t[k][b]) return; var x = !!t[k][a][key], y = !!t[k][b][key]; n++; sa += x; sb += y; if (x && !y) bb++; if (y && !x) cc++; });
    return { n: n, diff: n ? (sa - sb) / n : null, b: bb, c: cc, p: mcn(bb, cc), prev: mcn(cc, bb) }; }

  function quick() {
    if (!window.crypto || !crypto.subtle) { step("WebCrypto available")(false, "needs HTTPS and a modern browser"); return Promise.resolve(); }
    return Promise.all([get("MANIFEST.json"), get("e150-snapshot.json"), get("MERKLE_ROOT.txt"), get("preregistration.json"), get("timeline.json"), get("raw/salt_commitment.json"), get("raw/run.json"), get("chains/chains.json"), get("chains/freeze_record.json"), edSupported()]).then(function (r) {
      S.manT = r[0]; S.man = JSON.parse(r[0]); S.snapT = r[1]; S.snap = JSON.parse(r[1]); S.root = r[2].trim(); S.preT = r[3]; S.pre = JSON.parse(r[3]); S.tl = JSON.parse(r[4]); S.com = JSON.parse(r[5]); S.runT = r[6]; S.run = JSON.parse(r[6]); S.chT = r[7]; S.ch = JSON.parse(r[7]); S.fr = JSON.parse(r[8]); var ed = r[9];
      var a = step("Public snapshot is the one signed in the manifest");
      return sha(S.snapT).then(function (h) { a(h === S.man.snapshot_sha256, h.slice(0, 16) + "…"); })
        .then(function () { var b = step("Manifest signature (Ed25519)"); if (!ed) return b(null, "no WebCrypto Ed25519 in this browser"); return edKey(S.man.bundle_pubkey_ed25519).then(function (k) { return edV(k, S.man.signature, canon(parseRaw(S.manT), ["signature"])); }).then(b); })
        .then(function () { var c = step("Merkle root recomputed"); return merkle(S.man.files).then(function (m) { c(m === S.root && m === S.snap.merkle_root, m.slice(0, 16) + "…"); }); })
        .then(function () { var d = step("Preregistration hash recomputed"); return sha(canon(parseRaw(S.preT), ["preregistration_hash"])).then(function (h) { d(h === S.pre.preregistration_hash, h.slice(0, 16) + "…"); }); })
        .then(function () { var o = S.tl; step("Order: preregistered → chains built → treatments frozen → confirmatory salt")(o.prereg_commit_time < o.chains_finished_at && o.chains_finished_at < o.freeze_commit_time && o.freeze_commit_time < o.confirmatory_salt_committed_at, o.prereg_commit_time.slice(11, 19) + " < " + o.chains_finished_at.slice(11, 19) + " < " + o.freeze_commit_time.slice(11, 19) + " < " + o.confirmatory_salt_committed_at.slice(11, 19) + " UTC"); })
        .then(function () { var e = step("Frozen researchers: chains.json hash = freeze record"); return sha(S.chT).then(function (h) { e(h === S.fr.chains_sha256, h.slice(0, 16) + "…"); }); })
        .then(function () { var f = step("Genome hashes recomputed and lineage linked (each child = accepted successor)"); var raw = child(parseRaw(S.chT), "researchers"), names = Object.keys(S.ch.researchers);
          return Promise.all(names.map(function (k) { return sha(canon(child(raw, k))); })).then(function (hs) { var H = {}; names.forEach(function (k, i) { H[k] = hs[i]; });
            var ok = names.every(function (k) { return H[k] === S.ch.researcher_hashes[k]; }), links = [];
            ["C", "D", "B"].forEach(function (arm) { var prev = "G0"; S.ch.generations.filter(function (g) { return g.arm === arm; }).sort(function (x, y) { return x.generation - y.generation; }).forEach(function (g) { var me = arm + g.generation;
              var l = g.parent_hash === H[prev] && g.child_hash === H[me] && (g.accepted || H[me] === H[prev]) && g.meta_used <= g.meta_cap; ok = ok && l; links.push(me + (g.accepted ? "✓" : "=")); prev = me; }); });
            f(ok, links.join(" ")); }); })
        .then(function () { var g = step("Confirmatory salt commitment = SHA-256(revealed salt)"); return sha(unhex(S.run.salt_hex_revealed_after_signing)).then(function (h) { g(h === S.com.salt_sha256 && h === S.run.salt_sha256 && S.run.chains_sha256 === S.fr.chains_sha256); }); })
        .then(function () { var h2 = step("Evaluator's signed run record"); if (!ed) return h2(null, "no Ed25519"); return edKey(S.run.evaluator_pubkey_ed25519).then(function (k) { S.k = k; return edV(k, S.run.signature, canon(parseRaw(S.runT), ["signature"])); }).then(h2); });
    }).catch(function (e) { step("Download the signed bundle")(false, e.message); });
  }

  function full() {
    btn.disabled = true; btn.textContent = "Verifying…"; document.documentElement.dataset.cainVerifying = "1";
    var R1, R2, totalSig;
    return Promise.all([get("raw/rows.jsonl", true), get("raw_replication/rows.jsonl", true), get("raw_replication/run.json"), get("analysis.json"), get("gates.json")]).then(function (r) {
      S.rr = JSON.parse(r[2]); S.rrT = r[2]; S.an = JSON.parse(r[3]); S.g = JSON.parse(r[4]);
      return Promise.all([sha(r[0]), sha(r[1])]).then(function (h) { step("Raw result rows match the signed hashes")(h[0] === S.run.rows_sha256 && h[1] === S.rr.rows_sha256, (r[0].byteLength / 1e6).toFixed(2) + " MB + " + (r[1].byteLength / 1e6).toFixed(2) + " MB");
        R1 = rowsOf(new TextDecoder().decode(r[0])); R2 = rowsOf(new TextDecoder().decode(r[1])); totalSig = R1.lines.length + R2.lines.length; });
    }).then(function () { var s = step("Verify every evaluator signature (confirmatory)"); if (!edOK) return s(null, "no Ed25519");
      return verifyRows(S.run.evaluator_pubkey_ed25519, S.k, R1, 0, totalSig, "confirmatory").then(function (ok) { s(ok === R1.lines.length, ok + "/" + R1.lines.length); }); })
    .then(function () { var s = step("Verify the replication run (separate host) and its signatures"); if (!edOK) return s(null, "no Ed25519");
      return edKey(S.rr.evaluator_pubkey_ed25519).then(function (k) { return edV(k, S.rr.signature, canon(parseRaw(S.rrT), ["signature"])).then(function (v) { return verifyRows(S.rr.evaluator_pubkey_ed25519, k, R2, R1.lines.length, totalSig, "replication").then(function (ok) { s(v && ok === R2.lines.length, ok + "/" + R2.lines.length + " on " + S.rr.host); }); }); }); })
    .then(function () {
      var t = T(R1.rows), cap = S.pre.budgets.research_cap;
      step("Every research run stayed within its budget cap")(R1.rows.every(function (r) { return r.research_used <= cap; }), "cap " + cap + " task-evaluations");
      var h1 = pair(t, "C3", "G0", ["bool"]), v1 = h1.p < 0.05 && h1.diff >= 0.05 ? "SUPPORTED" : h1.prev < 0.05 ? "CONTRADICTED" : "INCONCLUSIVE";
      cmp("H1 C3 vs G0", S.snap.H1.verdict, v1); cmp("H1 C3-only / G0-only", S.snap.H1.C3_only + " / " + S.snap.H1.G0_only, h1.b + " / " + h1.c);
      step("H1 recomputed: exact McNemar + minimum effect")(v1 === S.snap.H1.verdict, v1 + ", diff " + (h1.diff * 100).toFixed(1) + " pts, p " + h1.p.toPrecision(3));
      var U = ["bool_F4", "thr"], F = { H2: pair(t, "C3", "B3", ["bool"]), H3a: pair(t, "C2", "C1", U), H3b: pair(t, "C3", "C2", U), H8: pair(t, "C3", "G0", U), HR: pair(t, "C2", "X2", ["bool"]) };
      var dl = 0, gl = 0; Object.keys(t).forEach(function (k) { if (k.indexOf("bool|") !== 0 || !t[k].D3 || !t[k].G0) return; if (t[k].D3.research_used < t[k].G0.research_used) dl++; if (t[k].D3.research_used > t[k].G0.research_used) gl++; });
      var h4d = pair(t, "D3", "G0", ["bool"]); F.H4 = { p: mcn(dl, gl), noninf: h4d.diff >= -0.05 };
      var names = Object.keys(F), adj = holm(names.map(function (n) { return F[n].p; })), agree = true;
      names.forEach(function (n, i) { var ok = adj[i] < 0.05 && (n === "H4" ? F[n].noninf : F[n].diff > 0), v = ok ? "SUPPORTED" : (n !== "H4" && F[n].prev < 0.05 ? "CONTRADICTED" : "NOT_SUPPORTED"); cmp(n, S.snap.holm_family[n].verdict, v); agree = agree && v === S.snap.holm_family[n].verdict; });
      step("Holm family recomputed (compute-matched search, recursion, cost, transfer)")(agree);
      var h5 = pair(T(R2.rows), "C3", "G0", ["bool"]), v5 = h5.p < 0.05 && h5.diff > 0 ? "SUPPORTED" : h5.prev < 0.05 ? "CONTRADICTED" : "NOT_SUPPORTED";
      cmp("H5 replication", S.snap.H5_replication.verdict, v5); step("Replication verdict recomputed")(v5 === S.snap.H5_replication.verdict, v5);
      var promo = Object.keys(S.g.gates).every(function (k) { return S.g.gates[k].status === "PASS" || S.g.gates[k].status === "NOT_APPLICABLE"; }) ? "PROMOTED" : "NOT_PROMOTED";
      cmp("promotion", S.snap.promotion, promo); step("Promotion recomputed from the gate matrix")(promo === S.snap.promotion, promo);
    }).catch(function (e) { step("Full re-verification")(false, e.message); }).then(function () { delete document.documentElement.dataset.cainVerifying; btn.disabled = false; btn.textContent = "Run again"; });
  }
  btn.addEventListener("click", function () { list.innerHTML = ""; tab.innerHTML = ""; passed = total = 0; bar.style.width = "0"; quick().then(full); });
  quick();
})();
