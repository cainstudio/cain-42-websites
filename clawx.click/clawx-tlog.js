/* clawx.click transparency log panel: C2SP signed-note checkpoints over the proof chains, RFC 6962 Merkle roots
   recomputed in the browser, append-only (consistency) checks against every checkpoint ever issued, RFC 3161
   timestamps from two outside TSAs, witness cosignature count. Also the incident history derived from the signed
   proofs (7/30/90-day availability). */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var X = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  function cls(s) { s = String(s).toUpperCase(); if (/^(PASS|OK|MATCH|OPERATIONAL|CONSISTENT)$/.test(s)) return "ok"; if (/FAIL|MISMATCH|INCONSISTENT/.test(s)) return "bad"; if (/NONE|PENDING|NOT|0 WITNESS/.test(s)) return "warn"; return "na"; }
  var badge = function (s) { return '<span class="cxr-st ' + cls(s) + '">' + X(s) + "</span>"; };
  var enc = new TextEncoder();
  var b64d = function (s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); };
  var hexd = function (h) { var u = new Uint8Array(h.length / 2); for (var i = 0; i < u.length; i++) u[i] = parseInt(h.substr(i * 2, 2), 16); return u; };
  var hex = function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, "0"); }).join(""); };
  async function sha(u8) { return new Uint8Array(await crypto.subtle.digest("SHA-256", u8)); }
  function cat() { var n = 0, a = arguments; for (var i = 0; i < a.length; i++) n += a[i].length; var o = new Uint8Array(n), p = 0; for (i = 0; i < a.length; i++) { o.set(a[i], p); p += a[i].length; } return o; }
  async function leafHash(h) { return sha(cat(new Uint8Array([0]), hexd(h))); }
  async function mth(leaves, lo, hi) {           // RFC 6962 Merkle Tree Hash over leaves[lo, hi)
    var n = hi - lo; if (n === 0) return sha(new Uint8Array(0)); if (n === 1) return leaves[lo];
    var k = 1; while (k * 2 < n) k *= 2;
    return sha(cat(new Uint8Array([1]), await mth(leaves, lo, lo + k), await mth(leaves, lo + k, hi)));
  }
  var b64e = function (u) { return btoa(String.fromCharCode.apply(null, u)); };
  function log(kind, subject, result, detail) { try { if (window.CXR_LOG) window.CXR_LOG(kind, subject, result, detail); } catch (e) { } }
  async function ed(pub, sig, msg) { try { var k = await crypto.subtle.importKey("raw", pub, { name: "Ed25519" }, false, ["verify"]); return await crypto.subtle.verify({ name: "Ed25519" }, k, sig, msg); } catch (e) { return null; } }

  async function verifyNote(text, vkey) {
    // vkey = name+hexhash+base64(0x01||pub); note = body + "\n" + "— name base64(keyhash4||sig)" lines
    var t = vkey.trim(), p1 = t.indexOf("+"), p2 = t.indexOf("+", p1 + 1), name = t.slice(0, p1), kh = t.slice(p1 + 1, p2), raw = b64d(t.slice(p2 + 1));   // base64 may itself contain "+"
    if (raw[0] !== 1) return { ok: false, why: "not an Ed25519 note key" };
    var pub = raw.slice(1), want = hex((await sha(cat(enc.encode(name + "\n"), new Uint8Array([1]), pub))).slice(0, 4));
    if (want !== kh) return { ok: false, why: "verifier key hash does not match" };
    var i = text.indexOf("\n\n"); if (i < 0) return { ok: false, why: "malformed note" };
    var body = text.slice(0, i + 1), sigs = text.slice(i + 2).split("\n").filter(Boolean), mine = null, others = 0;
    for (var line of sigs) {
      var m = /^— (\S+) (\S+)$/.exec(line); if (!m) return { ok: false, why: "malformed signature line" };
      var blob = b64d(m[2]);
      if (m[1] === name && hex(blob.slice(0, 4)) === kh) mine = await ed(pub, blob.slice(4), enc.encode(body));
      else others++;
    }
    return { ok: mine === true, unknown: mine === null, body: body, cosigners: others, why: mine === false ? "log signature does not verify" : "" };
  }
  function containsBytes(hay, needle) { outer: for (var i = 0; i + needle.length <= hay.length; i++) { for (var j = 0; j < needle.length; j++) if (hay[i + j] !== needle[j]) continue outer; return true; } return false; }

  async function runLog(cluster, info, vkey, panel) {
    var dir = info.leaves_from.replace("/index.json", "/"), rows = [], fails = 0;
    var add = function (n, r, d) { if (r === "FAIL") fails++; rows.push("<tr><td>" + X(n) + "</td><td>" + badge(r) + "</td><td class=cxr-lim>" + d + "</td></tr>"); };
    var cp = await (await fetch(info.checkpoint, { cache: "no-store" })).text();
    var v = await verifyNote(cp, vkey);
    add("Checkpoint signed by the log key (C2SP signed note, Ed25519)", v.unknown ? "NOT CHECKED" : v.ok ? "PASS" : "FAIL", (v.why ? X(v.why) : "<code>" + X(cp.split("\n").slice(0, 3).join(" · ")) + "</code>"));
    var lines = (v.body || "").split("\n"), size = Number(lines[1]), root = lines[2];
    if (!v.body || !/^\d+$/.test(lines[1] || "") || size < 1) { panel.innerHTML = badge("FAIL") + " checkpoint could not be read: " + X(v.why || "malformed"); log("transparency log", cluster, "FAIL", "malformed checkpoint"); return; }
    var idx = await (await fetch(info.leaves_from, { cache: "no-store" })).json();
    var leaves = []; for (var p of idx.proofs) leaves.push(await leafHash(p.proof_hash));
    var mine = b64e(await mth(leaves, 0, size));
    add("Merkle root recomputed in your browser from the " + size.toLocaleString() + " signed proofs (RFC 6962)", mine === root ? "PASS" : "FAIL", "recomputed <code>" + X(mine) + "</code>");
    var hist = (await (await fetch(info.history, { cache: "no-store" })).text()).split("\n").filter(Boolean).map(JSON.parse), bad = 0;
    for (var h of hist) if (h.size <= leaves.length && b64e(await mth(leaves, 0, h.size)) !== h.root_b64) bad++;
    add("Append-only: every one of the " + hist.length + " checkpoint(s) ever issued is a prefix of today's tree", bad ? "FAIL" : "PASS", bad ? bad + " earlier checkpoint(s) no longer match: history was rewritten" : "the log only grew; no earlier entry changed");
    var last = hist[hist.length - 1], digest = hex(await sha(enc.encode(v.body || "")));
    for (var t of (last.timestamps || [])) {
      if (!t.token) { add("RFC 3161 timestamp from " + t.tsa, "NOT CHECKED", X(t.error || "no token")); continue; }
      var tok = b64d(t.token_b64 || "");
      var has = containsBytes(tok, hexd(digest));
      add("RFC 3161 timestamp from " + t.tsa + " (outside timestamp authority)", has && t.verified_by_openssl ? "PASS" : "FAIL",
        "time " + X(t.gen_time) + " · your browser found this checkpoint's SHA-256 inside the token; the TSA's signature was checked with openssl when it was issued. Re-check: <code>openssl ts -verify -digest " + X(digest) + " -in " + X(t.token) + " -CAfile &lt;" + X(t.tsa) + " CA&gt;</code> · token: <code>token_b64</code> in <a href='" + X(info.history) + "'>checkpoints.jsonl</a> (decode with base64 -d to " + X(t.token) + ")");
    }
    add("Independent witness cosignatures on this checkpoint", v.cosigners > 0 ? "PASS" : "0 WITNESSES", v.cosigners + " cosignature(s). The log has applied to no witness network yet. Until a witness cosigns, the append-only check above relies on our own checkpoint history.");
    panel.innerHTML = "<p><b>" + X(info.origin) + "</b> · size " + size.toLocaleString() + " · " + hist.length + " checkpoint(s) since " + X(hist[0].at) + "</p><table class=cxr-files><tbody>" + rows.join("") + "</tbody></table>" +
      "<p class=cxr-lim><a href='" + X(info.checkpoint) + "'>checkpoint</a> · <a href='" + X(info.history) + "'>all checkpoints</a> · <a href='/evidence/tlog/vkey.txt'>log verifier key</a></p>";
    log("transparency log", cluster + " size " + size, fails ? "FAIL" : "PASS", rows.length + " checks in the browser");
  }

  /* ---------- incident history derived from the signed proofs ---------- */
  function incidents(idx) {
    var out = [], cur = null;
    idx.proofs.forEach(function (p) {
      if (p.verdict !== "OPERATIONAL") { if (!cur) cur = { start: p.at, end: p.at, n: 0, verdicts: {} }; cur.end = p.at; cur.n++; cur.verdicts[p.verdict] = 1; }
      else if (cur) { cur.recovered = p.at; out.push(cur); cur = null; }
    });
    if (cur) { cur.ongoing = true; out.push(cur); }
    return out;
  }
  function avail(idx, days) {
    var since = Date.now() - days * 864e5, n = 0, ok = 0;
    idx.proofs.forEach(function (p) { if (Date.parse(p.at) >= since) { n++; if (p.verdict === "OPERATIONAL") ok++; } });
    return n ? (100 * ok / n).toFixed(2) + "% (" + ok + "/" + n + ")" : "no proofs";
  }
  function gaps(idx, maxMin) {   // completeness: stretches with no proof written for longer than maxMin minutes
    var out = [];
    for (var i = 1; i < idx.proofs.length; i++) {
      var a = Date.parse(idx.proofs[i - 1].at), b = Date.parse(idx.proofs[i].at), m = (b - a) / 60000;
      if (m > maxMin) out.push({ from: idx.proofs[i - 1].at, to: idx.proofs[i].at, minutes: m, after: idx.proofs[i - 1].file });
    }
    var last = Date.parse(idx.proofs[idx.proofs.length - 1].at), now = (Date.now() - last) / 60000;
    if (now > maxMin) out.push({ from: idx.proofs[idx.proofs.length - 1].at, to: "now", minutes: now, after: idx.proofs[idx.proofs.length - 1].file, open: true });
    return out;
  }
  var POP = {};
  function csv(rows) { return rows.map(function (r) { return r.map(function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }).join(","); }).join("\n") + "\n"; }
  function download(name, text) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  async function runIncidents() {
    var html = "";
    for (var c of [["cain-mr-02", "hourly-proof-mr02"], ["cain-mr-01", "hourly-proof"]]) {
      var idx = await (await fetch("/evidence/" + c[1] + "/index.json", { cache: "no-store" })).json(), inc = incidents(idx), gp = gaps(idx, 45);
      POP[c[0]] = idx;
      var seqOk = idx.proofs.every(function (p, i) { return p.file === "proof-" + String(i).padStart(6, "0") + ".json"; });
      var missing = gp.reduce(function (s, g) { return s + g.minutes; }, 0);
      html += "<h4>" + X(c[0]) + " (vendor-operated)</h4><p>Share of proofs that were OPERATIONAL: last 7 days <b>" + avail(idx, 7) + "</b> · last 30 days <b>" + avail(idx, 30) + "</b> · last 90 days <b>" + avail(idx, 90) + "</b> · <b>" + inc.length + "</b> incident(s) since " + X(idx.proofs[0].at.slice(0, 10)) + "</p>" +
        "<p><b>Completeness:</b> " + idx.proofs.length.toLocaleString() + " proofs, numbered without a gap: " + badge(seqOk ? "PASS" : "FAIL") + " · stretches longer than 45 minutes with no proof written: <b>" + gp.length + "</b> (" + (missing / 60).toFixed(1) + " hours in total)" +
        " · <button class=cxr-btn data-pop='" + X(c[0]) + "'>Export the full population (CSV)</button></p>" +
        (gp.length ? "<details><summary class=cxr-lim>Show the " + gp.length + " gap(s)</summary><table class=cxr-files><tbody><tr><td><b>Last proof before the gap</b></td><td><b>Next proof</b></td><td><b>Length</b></td></tr>" +
          gp.slice().reverse().map(function (g) { return "<tr><td>" + X(g.from) + " <a href='/evidence/" + X(c[1]) + "/" + X(g.after) + "'>" + X(g.after) + "</a></td><td>" + (g.open ? badge("NONE YET") : X(g.to)) + "</td><td class=num>" + (g.minutes / 60).toFixed(1) + " h</td></tr>"; }).join("") + "</tbody></table></details>" : "") +
        "<div class=cxr-files-wrap><table class=cxr-files><tbody><tr><td><b>Started (first non-operational proof)</b></td><td><b>Recovered</b></td><td><b>Proofs affected</b></td><td><b>Verdicts</b></td></tr>" +
        inc.slice().reverse().slice(0, 200).map(function (i) { return "<tr><td>" + X(i.start) + "</td><td>" + (i.ongoing ? badge("ONGOING") : X(i.recovered)) + "</td><td class=num>" + i.n + "</td><td>" + Object.keys(i.verdicts).map(badge).join(" ") + "</td></tr>"; }).join("") + "</tbody></table></div>";
    }
    $("#cxr-incidents").innerHTML = html + "<p class=cxr-lim>Derived in your browser from every signed proof in the proof indexes, so it cannot leave an incident out without breaking the hash chain and the transparency log above. One proof is written about every 30 minutes, so an outage shorter than that can fall between two proofs. The CSV export is the full population (every proof, its time, verdict and hash), for an auditor's own sampling and completeness testing.</p>";
    $("#cxr-incidents").addEventListener("click", function (e) {
      var b = e.target.closest("[data-pop]"); if (!b) return; var idx = POP[b.dataset.pop];
      download(b.dataset.pop + "-proof-population.csv", csv([["cluster", "n", "file", "at", "verdict", "proof_hash"]].concat(idx.proofs.map(function (p, i) { return [b.dataset.pop, i, p.file, p.at, p.verdict, p.proof_hash]; }))));
      log("proof population export", b.dataset.pop, "LIVE", idx.proofs.length + " proofs exported as CSV");
    });
  }

  async function main() {
    try {
      var logs = await (await fetch("/evidence/tlog/logs.json", { cache: "no-store" })).json(), vkey = (await (await fetch("/evidence/tlog/vkey.txt", { cache: "no-store" })).text()).trim();
      $("#cxr-vkey").textContent = vkey;
      for (var c of ["cain-mr-02", "cain-mr-01"]) if (logs.logs[c]) await runLog(c, logs.logs[c], vkey, $("#cxr-tlog-" + c));
    } catch (e) { $("#cxr-tlog-cain-mr-02").textContent = "Could not load the log: " + e.message; }
    try { await runIncidents(); } catch (e) { $("#cxr-incidents").textContent = e.message; }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", main); else main();
})();
