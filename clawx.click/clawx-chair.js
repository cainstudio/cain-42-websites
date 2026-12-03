/* clawx.click auditor console (owner directive 2026-11-11): CAIN-42 in production, live.
   Same-origin only (CSP connect-src 'self'): clawx.click routes /api/ and /fabric/ to the live gateway.
   Uses /cain-verify-lib.js (parse, canon, H, edOk, membership, verifyQC, tampers). Every result goes into a session
   audit log that the auditor can download. A check that cannot run is NOT CHECKED, never PASS. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var X = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var short = function (h, n) { h = String(h || ""); n = n || 10; return h.length > n * 2 ? h.slice(0, n) + "…" : h; };
  var V = function (x) { return (x && typeof x === "object" && "s" in x && "v" in x) ? x.v : x; };
  function cls(s) { s = String(s).toUpperCase(); if (/^(PASS|HEALTHY|OPERATIONAL|VERIFIED|REJECTED|LIVE|ALLOW|MATCH)$/.test(s)) return "ok";
    if (/FAIL|ACCEPTED|UNREACHABLE|NOT_OPERATIONAL|MISMATCH|DENY|BLOCKED/.test(s)) return "bad"; if (/DEGRADED|STALE|REQUIRE|PENDING|LAGGING/.test(s)) return "warn"; return "na"; }
  var badge = function (s) { return '<span class="cxr-st ' + cls(s) + '">' + X(s) + "</span>"; };
  var now = function () { return new Date().toISOString().replace(/\.\d+Z$/, "Z"); };
  async function jget(u) { var r = await fetch(u, { cache: "no-store" }); if (!r.ok) throw new Error("HTTP " + r.status + " " + u); return r.json(); }
  async function xget(u) { var r = await fetch(u, { cache: "no-store" }); if (!r.ok) throw new Error("HTTP " + r.status + " " + u); return parse(await r.text()); }
  async function sha(text) { return Array.prototype.map.call(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))), function (x) { return x.toString(16).padStart(2, "0"); }).join(""); }

  /* ---------------- session audit log ---------------- */
  var LOG = [], started = now();
  async function log(kind, subject, result, detail, payload) {
    var e = { at: now(), kind: kind, subject: subject, result: result, detail: detail || "" };
    if (payload !== undefined) e.payload_sha256 = await sha(typeof payload === "string" ? payload : canon(payload));
    LOG.push(e);
    $("#cxr-session").textContent = "session: " + LOG.length + " checks, " + LOG.filter(function (x) { return /FAIL|ACCEPTED/.test(x.result); }).length + " failed";
    var tl = $("#cxr-timeline");
    if (tl.firstElementChild && tl.firstElementChild.classList.contains("cxr-lim")) tl.innerHTML = "";
    tl.insertAdjacentHTML("afterbegin", "<li><code>" + X(e.at.slice(11, 19)) + "</code> " + badge(result) + " <b>" + X(kind) + "</b> " + X(subject) + (detail ? " <span class=cxr-lim>" + X(detail) + "</span>" : "") + "</li>");
    while (tl.children.length > 60) tl.lastElementChild.remove();
  }
  window.CXR_LOG = log;   // the customer panel (clawx-yours.js) adds its results to the same audit log
  $("#cxr-dl").onclick = async function () {
    var doc = { schema: "CAIN42/AUDITOR-SESSION-LOG/v1", site: location.origin, page_loaded_at: started, exported_at: now(),
      user_agent: navigator.userAgent, note: "Produced in the auditor's browser by clawx-chair.js; results marked as browser-verified were computed locally from the downloaded data.",
      entries: LOG };
    var text = JSON.stringify(doc, null, 1), digest = await sha(text);
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    a.download = "cain42-audit-session-" + started.replace(/[:]/g, "") + ".json"; document.body.appendChild(a); a.click(); a.remove();
    $("#cxr-dl").textContent = "Downloaded · SHA-256 " + digest.slice(0, 16) + "…";
  };

  /* ---------------- pinned memberships (from the signed proof indexes) ---------------- */
  var MB = {};
  async function loadMembership(cluster) {
    if (MB[cluster]) return MB[cluster];
    var dir = cluster === "cain-mr-02" ? "hourly-proof-mr02" : "hourly-proof";
    var idx = await xget("/evidence/" + dir + "/index.json");
    MB[cluster] = { mb: membership(idx.membership), cfg: idx.configuration_hash, idx: idx };
    return MB[cluster];
  }

  /* ---------------- quorum certificate verification ---------------- */
  var LAST_QC = null;
  async function verifySeq(cluster, seq) {
    var m = await loadMembership(cluster);
    var q = cluster === "cain-mr-02" ? "?cluster=cain-mr-02" : "";
    var raw = await (await fetch("/api/v1/live-cluster/qc/" + encodeURIComponent(seq) + q, { cache: "no-store" })).text();
    var d = parse(raw);
    if (!d || !d.commit_qc) throw new Error("no certificate returned for sequence " + seq);
    var r1 = await verifyQC(d.commit_qc, m.mb, m.cfg), r2 = d.prepare_qc ? await verifyQC(d.prepare_qc, m.mb, m.cfg) : [false, "no PREPARE certificate"];
    var same = d.prepare_qc && d.prepare_qc.proposal_digest === d.commit_qc.proposal_digest && V(d.prepare_qc.sequence) === V(d.commit_qc.sequence);
    var ok = r1[0] && r2[0] && same && V(d.commit_qc.sequence) === Number(seq);
    if (r1[0]) LAST_QC = { q: d.commit_qc, m: m, cluster: cluster, seq: seq };
    var signers = Object.keys(d.commit_qc.bundle.individual_signatures).sort();
    await log("quorum certificate", cluster + " #" + seq, ok ? "PASS" : "FAIL",
      ok ? signers.length + " valid member signatures (quorum " + m.mb.quorum + "), served by " + d.served_by : (r1[1] || r2[1] || "PREPARE and COMMIT disagree"), raw);
    return { ok: ok, d: d, r1: r1, r2: r2, signers: signers };
  }
  $("#cxr-qc-go").onclick = async function () {
    var c = $("#cxr-qc-cluster").value, s = $("#cxr-qc-seq").value.trim(), out = $("#cxr-qc-out");
    out.textContent = "fetching…";
    try {
      if (!s) s = String((await jget("/api/v1/live-cluster/health" + (c === "cain-mr-02" ? "?cluster=cain-mr-02" : "?cluster=cain-mr-01"))).height);
      if (!/^\d{1,12}$/.test(s)) throw new Error("sequence must be a number");
      var r = await verifySeq(c, s), q = r.d.commit_qc;
      out.innerHTML = "<p>" + badge(r.ok ? "PASS" : "FAIL") + " <b>" + X(c) + " sequence " + X(s) + "</b> verified in this browser</p><table class=cxr-files><tbody>" +
        "<tr><td>COMMIT certificate</td><td>" + badge(r.r1[0] ? "PASS" : "FAIL") + " " + X(r.r1[1]) + "</td></tr>" +
        "<tr><td>PREPARE certificate</td><td>" + badge(r.r2[0] ? "PASS" : "FAIL") + " " + X(r.r2[1]) + "</td></tr>" +
        "<tr><td>Signers</td><td>" + r.signers.map(X).join(", ") + "</td></tr>" +
        "<tr><td>View / epoch</td><td>" + X(V(q.view)) + " / " + X(V(q.epoch)) + "</td></tr>" +
        "<tr><td>Decided proposal</td><td><code>" + X(q.proposal_digest) + "</code></td></tr>" +
        "<tr><td>Decision hash (chained to parent)</td><td><code>" + X(q.decision_hash) + "</code><br><span class=cxr-lim>parent <code>" + X(q.parent_decision_hash) + "</code></span></td></tr>" +
        "<tr><td>Certificate hash</td><td><code>" + X(q.certificate_hash) + "</code></td></tr></tbody></table>";
    } catch (e) { out.innerHTML = badge("NOT CHECKED") + " " + X(e.message); await log("quorum certificate", c + " #" + s, "NOT CHECKED", e.message); }
  };

  /* ---------------- tamper lab ---------------- */
  $("#cxr-tamper-go").onclick = async function () {
    var out = $("#cxr-tamper-out");
    if (!LAST_QC) { out.innerHTML = "<p class=cxr-lim>Verifying a certificate first…</p>"; try { await verifySeq("cain-mr-02", String((await jget("/api/v1/live-cluster/health?cluster=cain-mr-02")).height)); } catch (e) { out.innerHTML = badge("NOT CHECKED") + " " + X(e.message); return; } }
    var L = LAST_QC, list = await tampers(L.q, L.m.mb), rows = [], rejected = 0;
    for (var t of list) {
      var r = await verifyQC(t[1], L.m.mb, L.m.cfg), ok = !r[0];
      if (ok) rejected++;
      rows.push("<tr><td>" + X(t[0]) + "</td><td>" + badge(ok ? "REJECTED" : "ACCEPTED") + "</td><td class=cxr-lim>" + X(r[1] || "verifier accepted a forgery") + "</td></tr>");
    }
    var all = rejected === list.length;
    out.innerHTML = "<p>" + badge(all ? "PASS" : "FAIL") + " " + rejected + "/" + list.length + " forgeries rejected (" + X(L.cluster) + " #" + X(L.seq) + ")</p><table class=cxr-files><tbody>" + rows.join("") + "</tbody></table>";
    await log("tamper lab", L.cluster + " #" + L.seq, all ? "PASS" : "FAIL", rejected + "/" + list.length + " forgeries rejected");
  };

  /* ---------------- live decisions ---------------- */
  async function loadScenarios() {
    try { var d = await jget("/fabric/try"); $("#cxr-try-s").innerHTML = (d.scenarios || []).map(function (s) { return "<option value='" + X(s.id) + "'>" + X(s.title) + "</option>"; }).join(""); }
    catch (e) { $("#cxr-try-s").innerHTML = "<option value='safe-read'>A reasonable action</option>"; }
  }
  $("#cxr-try-go").onclick = async function () {
    var s = $("#cxr-try-s").value, out = $("#cxr-try-out"); out.textContent = "sending…";
    try {
      var r = await fetch("/fabric/try?scenario=" + encodeURIComponent(s), { method: "POST", cache: "no-store" }), raw = await r.text(), d = JSON.parse(raw);
      if (!r.ok) throw new Error("HTTP " + r.status + " " + (d.detail || d.error || ""));
      var ig = (d.evidence || {}).integrity || {};
      out.innerHTML = "<p>" + badge(d.verdict) + " <b>" + X((d.scenario || {}).title) + "</b> · decision <code>" + X(d.decision_id) + "</code> · mode " + X(d.mode) + "</p>" +
        "<p class=cxr-lim>" + X(d.why) + "</p><table class=cxr-files><tbody>" + (d.chain || []).map(function (c) { return "<tr><td>" + X(c.stage) + "</td><td>" + badge(String(c.verdict).toUpperCase()) + "</td><td class=cxr-lim>" + X(c.detail) + "</td></tr>"; }).join("") + "</tbody></table>" +
        "<p class=cxr-lim><b>Reported by the gateway:</b> record digest recomputed " + X(ig.digest_matches) + ", record signature valid " + X((ig.record_signature || {}).signature_valid) + ", consensus " + X((d.consensus || {}).mode) +
        " (commitment <code>" + X(short((d.consensus || {}).commitment_sha256, 16)) + "</code>). <a href='/fabric/decisions/" + X(d.decision_id) + "/integrity'>Re-check this record later</a>.</p>";
      await log("live decision", s + " → " + d.verdict, "LIVE", "decision " + d.decision_id + "; integrity reported by the gateway: " + ig.intact, raw);
    } catch (e) { out.innerHTML = badge("NOT CHECKED") + " " + X(e.message); await log("live decision", s, "NOT CHECKED", e.message); }
  };

  /* ---------------- keys ---------------- */
  async function checkKeys() {
    try {
      var k = await jget("/.well-known/cain-keys.json"), rows = [], ok = true;
      for (var c of ["cain-mr-01", "cain-mr-02"]) {
        var m = await loadMembership(c), pub = {};
        if (k.cluster_id === c) (k.keys || []).forEach(function (x) { pub[x.node_id] = x.public_key_b64; });
        (Array.isArray(k.clusters) ? k.clusters : []).filter(function (x) { return x.cluster_id === c; }).forEach(function (x) { (x.keys || []).forEach(function (y) { pub[y.node_id] = y.public_key_b64; }); });
        m.mb.members.forEach(function (n) {
          var st = !(n in pub) ? "NOT PUBLISHED HERE" : (pub[n] === m.mb.keys[n] ? "MATCH" : "MISMATCH");
          if (st === "MISMATCH") ok = false;
          rows.push("<tr><td>" + X(c) + "</td><td>" + X(n) + "</td><td><code>" + X(short(m.mb.keys[n], 10)) + "</code></td><td>" + badge(st) + "</td></tr>");
        });
      }
      $("#cxr-keys").innerHTML = "<p class=cxr-lim>Member keys pinned in the signed proof indexes, compared with the live <a href='/.well-known/cain-keys.json'>/.well-known/cain-keys.json</a> (which lists cluster " + X(k.cluster_id) + "). Any mismatch is a red flag.</p><table class=cxr-files><tbody>" + rows.join("") + "</tbody></table>";
      await log("key pinning", "pinned vs published member keys", ok ? "PASS" : "FAIL", rows.length + " member keys compared");
    } catch (e) { $("#cxr-keys").textContent = e.message; }
  }

  /* ---------------- live cluster panels ---------------- */
  var SAMPLES = {}, LAST_TL = {};
  async function refreshCluster(panel) {
    var c = panel.dataset.live, body = $(".cxr-live-body", panel), qs = "?cluster=" + c;
    try {
      var hs = await jget("/api/v1/live-cluster/health" + qs), st = await jget("/api/v1/live-cluster/status" + qs), t = Date.now();
      var s = (SAMPLES[c] = (SAMPLES[c] || []).concat([[t, hs.height]]).slice(-60)), rate = "";
      if (s.length > 1 && s[s.length - 1][0] > s[0][0]) rate = ((s[s.length - 1][1] - s[0][1]) / ((s[s.length - 1][0] - s[0][0]) / 60000)).toFixed(1) + " commits/min (measured in this browser)";
      body.innerHTML = "<p>" + badge(hs.verdict) + " height <b>" + Number(hs.height).toLocaleString() + "</b> · " + hs.replicas_reachable + "/" + st.n + " replicas reachable · quorum " + st.quorum + " · f=" + st.f + (hs.reasons && hs.reasons.length ? " · " + X(hs.reasons.join("; ")) : "") + "</p>" +
        "<p class=cxr-lim>" + X(rate || "commit rate: needs two samples") + " · measured by the gateway at " + X(hs.measured_at) + " · deployed code <code>" + X(short(st.git_commit, 10)) + "</code> image <code>" + X(short(st.image_id, 14)) + "</code></p>" +
        "<table class=cxr-files><tbody><tr><td><b>Replica</b></td><td><b>Region</b></td><td><b>State</b></td><td><b>View</b></td><td><b>Commit index</b></td><td><b>RTT</b></td><td><b>State hash</b></td></tr>" +
        st.replicas.map(function (r) { return "<tr><td>" + X(r.node_id) + "</td><td>" + X(r.region) + "</td><td>" + badge(r.reachable ? (r.quorum_state || "REACHABLE") : "UNREACHABLE") + "</td><td>" + X(r.view) + "</td><td class=num>" + X(r.commit_index) + "</td><td class=num>" + X(r.gateway_rtt_ms) + " ms</td><td><code>" + X(short(r.application_state_hash, 8)) + "</code></td></tr>"; }).join("") +
        "</tbody></table><p class=cxr-lim>Cluster health and replica state are <b>reported by the gateway</b>. The certificate below is <b>verified in your browser</b>.</p><div class=cxr-live-qc></div>";
      if (LAST_TL[c] !== hs.verdict) { LAST_TL[c] = hs.verdict; await log("cluster health", c, hs.verdict, "height " + hs.height + ", reported by the gateway"); }
      if ($("#cxr-autoqc").checked) {
        try { var r = await verifySeq(c, String(hs.height));
          $(".cxr-live-qc", body).innerHTML = badge(r.ok ? "PASS" : "FAIL") + " certificate for sequence " + X(hs.height) + " verified in this browser: " + r.signers.length + " member signatures (" + X(r.signers.join(", ")) + ")" + (r.ok ? "" : " · " + X(r.r1[1] || r.r2[1])); }
        catch (e) { $(".cxr-live-qc", body).innerHTML = badge("NOT CHECKED") + " " + X(e.message); }
      }
      return true;
    } catch (e) { body.innerHTML = badge("UNREACHABLE") + " " + X(e.message); await log("cluster health", c, "NOT CHECKED", e.message); return false; }
  }
  var timer = null, busy = false;
  async function tick() {
    if (busy) return; busy = true;
    var panels = document.querySelectorAll("[data-live]"), ok = 0;
    for (var p of panels) if (await refreshCluster(p)) ok++;
    var dot = $("#cxr-live-dot"); dot.className = "cxr-st " + (ok === panels.length ? "ok" : "warn"); dot.textContent = (ok === panels.length ? "LIVE " : "PARTIAL ") + now().slice(11, 19) + " UTC";
    await pollProofs();
    busy = false;
  }
  function schedule() { if (timer) clearInterval(timer); var s = Number($("#cxr-rate").value); if (s > 0) timer = setInterval(tick, s * 1000); }
  $("#cxr-rate").onchange = schedule;

  /* ---------------- new proofs arriving + other live feeds ---------------- */
  var SEEN = {};
  async function pollProofs() {
    for (var dir of ["hourly-proof", "hourly-proof-mr02"]) {
      try { var idx = await jget("/evidence/" + dir + "/index.json"), l = idx.proofs[idx.proofs.length - 1];
        if (SEEN[dir] && SEEN[dir] !== l.file) await log("new signed proof", idx.cluster_id + " " + l.file, l.verdict, "hash " + l.proof_hash.slice(0, 16) + "…");
        SEEN[dir] = l.file; } catch (e) { /* next tick */ }
    }
    try { var e = await jget("/etcd-live.json"); if (SEEN.etcd !== e.checked_at) { if (SEEN.etcd) await log("etcd snapshot", "server check at " + e.checked_at, e.server_verdict, "re-checked in the browser in the etcd section"); SEEN.etcd = e.checked_at; } } catch (x) { }
    try { var cv = await jget("/continuous-verification.json"); if (SEEN.cv !== cv.latest.at) { if (SEEN.cv) await log("continuous verification", cv.latest.at, cv.latest.status, cv.latest.passed + "/" + cv.latest.total + " checks (reported by the monitor)"); SEEN.cv = cv.latest.at; } } catch (x) { }
  }

  /* ---------------- 24/7 day grid from every proof ---------------- */
  async function dayGrid() {
    var html = "";
    for (var c of ["cain-mr-01", "cain-mr-02"]) {
      try {
        var m = await loadMembership(c), days = {}, first = null;
        m.idx.proofs.forEach(function (p) { var d = String(p.at).slice(0, 10); first = first || d; var x = days[d] = days[d] || [0, 0]; x[1]++; if (p.verdict === "OPERATIONAL") x[0]++; });
        var cells = [], d = new Date(first + "T00:00:00Z"), end = new Date(), tot = [0, 0], gap = 0;
        while (d <= end) { var k = d.toISOString().slice(0, 10), v = days[k];
          if (v) { tot[0] += v[0]; tot[1] += v[1]; } else gap++;
          var pct = v ? v[0] / v[1] : null, cl = pct === null ? "gap" : pct >= 0.99 ? "g4" : pct >= 0.9 ? "g3" : pct >= 0.5 ? "g2" : pct > 0 ? "g1" : "g0";
          cells.push('<span class="cxr-day ' + cl + '" title="' + X(k + ": " + (v ? v[0] + "/" + v[1] + " proofs OPERATIONAL" : "no proof written")) + '"></span>');
          d.setUTCDate(d.getUTCDate() + 1); }
        html += "<div class=cxr-dayrow><b>" + X(c) + "</b> <span class=cxr-lim>since " + X(first) + " · " + tot[1].toLocaleString() + " signed proofs · " + (tot[1] ? (100 * tot[0] / tot[1]).toFixed(1) : "0") + "% OPERATIONAL · " + gap + " day(s) with no proof</span><div class=cxr-days>" + cells.join("") + "</div></div>";
      } catch (e) { html += "<p>" + X(c) + ": " + X(e.message) + "</p>"; }
    }
    $("#cxr-days").innerHTML = html + "<p class=cxr-lim><span class='cxr-day g4'></span> ≥99% <span class='cxr-day g3'></span> ≥90% <span class='cxr-day g2'></span> ≥50% <span class='cxr-day g1'></span> &lt;50% <span class='cxr-day g0'></span> 0% <span class='cxr-day gap'></span> no proof</p>";
  }

  /* ---------------- Rekor anchors: check the anchored head is in our chain ---------------- */
  async function rekor() {
    try {
      var r = await jget("/evidence/hourly-proof/rekor-anchors.json"), m = await loadMembership("cain-mr-01"), byFile = {};
      m.idx.proofs.forEach(function (p) { byFile[p.file] = p.proof_hash; });
      var rows = (r.anchors || []).slice().reverse().map(function (a) {
        var st = byFile[a.head_file] === undefined ? "NOT IN INDEX" : (byFile[a.head_file] === a.head_proof_hash ? "MATCH" : "MISMATCH");
        var link = a.entry_url ? "<a href='" + X(a.entry_url) + "' rel=noopener>Rekor entry ↗</a>" : "";
        return "<tr><td>" + X(String(a.head_at || "").slice(0, 16)) + "</td><td>" + X(a.head_file) + "</td><td>" + badge(st) + "</td><td>" + link + "</td></tr>";
      });
      $("#cxr-rekor").innerHTML = "<p class=cxr-lim>Each day the head of the cain-mr-01 proof chain is written to Sigstore's public transparency log, which CAIN does not run. Your browser checks that each anchored hash is the hash in our chain. Open the Rekor entry to see the same hash on Sigstore's server. This site's security policy stops the page from fetching Rekor itself.</p><table class=cxr-files><tbody>" + rows.join("") + "</tbody></table>";
      await log("Rekor anchors", (r.anchors || []).length + " daily anchors", rows.every(function (x) { return x.indexOf("MATCH") >= 0 && x.indexOf("MISMATCH") < 0; }) ? "PASS" : "FAIL", "anchored chain heads compared with the signed index");
    } catch (e) { $("#cxr-rekor").textContent = e.message; }
  }

  async function main() {
    loadScenarios();
    await tick(); schedule();
    checkKeys(); dayGrid(); rekor();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", main); else main();
})();
