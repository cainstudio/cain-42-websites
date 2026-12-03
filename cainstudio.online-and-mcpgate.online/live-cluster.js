"use strict";
// CAIN-42 live multi-region cluster page. Needs cain-verify-lib.js (parse, H, verifyQC, membership, tampers, qcDec, genesis, N, esc, clone).
// Everything is verified here in the browser against the membership's Ed25519 public keys; the server is not trusted.
const API = "/api/v1/live-cluster";
const $ = id => document.getElementById(id);
let MB = null, CFGH = null, PLACE = {}, HEIGHT = 0, LASTQC = null;
// Replicas the last /status reported unreachable. The cluster tolerates f = 1 of 4 down, so a down replica is shown as
// such and skipped, instead of turning every check FAIL (and logging a 502 per request) while a quorum still agrees.
let DOWN = new Set();

async function getJSON(path) {
  for (let attempt = 0; ; attempt++) {           // retry transient upstream errors (502/503/504), never 4xx
    const r = await fetch(API + path, { cache: "no-store" });
    if (r.ok) return parse(await r.text());
    if (r.status < 500 || attempt >= 3) throw new Error(path + " -> HTTP " + r.status);
    await new Promise(res => setTimeout(res, 800 * (attempt + 1)));
  }
}
const short = s => s ? String(s).slice(0, 12) + "…" : "—";
const who = id => esc(id) + " <span class='mut'>(" + esc(PLACE[id] || "?") + ")</span>";

async function loadMembership() {
  if (MB) return;
  const m = await getJSON("/membership");
  MB = membership(m.membership); CFGH = await H(m.membership); PLACE = {};
  for (const k of Object.keys(m.placement)) PLACE[k] = m.placement[k];
  const same = CFGH === m.configuration_hash;
  $("mem").innerHTML = "<table><tr><th>member</th><th>region</th><th>Ed25519 public key</th></tr>" +
    m.membership.members.map(x => "<tr><td>" + esc(x.node_id) + "</td><td>" + esc(PLACE[x.node_id]) + "</td><td><code>" + esc(x.public_key_b64) + "</code></td></tr>").join("") +
    "</table><p>Configuration hash recomputed in your browser: <code>" + CFGH + "</code> " +
    (same ? "<span class='ok'>matches</span>" : "<span class='bad'>DOES NOT MATCH the server's</span>") +
    ". Replicas reporting this exact hash: " + m.replicas_reporting_same_hash.length + "/4.</p>";
}

async function refreshStatus() {
  try {
    const s = await getJSON("/status");
    const reps = s.replicas;
    HEIGHT = Math.max(0, ...reps.filter(r => r.reachable).map(r => N(r.commit_index)));
    DOWN = new Set(reps.filter(r => !r.reachable).map(r => r.node_id));
    const a = s.agreement;
    $("stat").innerHTML = "<table><tr><th>replica</th><th>region</th><th>up</th><th>view</th><th>height</th><th>state hash</th><th>quorum</th><th>gateway→replica</th></tr>" +
      reps.map(r => "<tr><td>" + esc(r.node_id) + "</td><td>" + esc(r.region) + "</td><td>" + (r.reachable ? "<span class='ok'>yes</span>" : "<span class='bad'>no</span>") +
        "</td><td>" + (r.reachable ? N(r.view) : "—") + "</td><td>" + (r.reachable ? N(r.commit_index) : "—") + "</td><td><code>" + short(r.application_state_hash) +
        "</code></td><td>" + esc(r.quorum_state || "—") + "</td><td>" + N(r.gateway_rtt_ms) + " ms</td></tr>").join("") + "</table>" +
      "<p>" + N(s.replicas_reachable) + "/4 reachable · same height " + flag(a.same_height) + " · same state " + flag(a.same_state) + " · same view " + flag(a.same_view) +
      " · build <code>" + esc(String(s.git_commit).slice(0, 7)) + "</code> · measured " + esc(s.measured_at) + "</p>";
    $("seq").max = HEIGHT; if (!$("seq").value) $("seq").value = HEIGHT;
  } catch (e) { $("stat").innerHTML = "<span class='bad'>" + esc(e.message) + "</span>"; }
}
const flag = b => b ? "<span class='ok'>yes</span>" : "<span class='bad'>no</span>";

// Verify one sequence as held by every replica, independently.
async function verifySeq(seq, out) {
  await loadMembership();
  const rows = [], digests = new Set(), decs = new Set();
  let sigs = 0, ok = true;
  let verified = 0;
  for (const node of MB.members) {
    if (DOWN.has(node)) { rows.push([node, null, "not reachable right now; skipped (the cluster tolerates 1 of 4 replicas down)"]); continue; }
    let res;
    try { res = await getJSON("/qc/" + seq + "?node=" + encodeURIComponent(node)); }
    catch (e) { rows.push([node, false, "unreachable: " + e.message]); ok = false; continue; }
    let [c, wc] = await verifyQC(res.commit_qc, MB, CFGH), [p, wp] = await verifyQC(res.prepare_qc, MB, CFGH);
    // every type verifies on its own: a PREPARE_QC in the commit slot proves only that a quorum prepared it
    if (c && !DECIDING.includes(res.commit_qc.certificate_type)) { c = false; wc = res.commit_qc.certificate_type + " is not a commit certificate"; }
    const signers = Object.keys(res.commit_qc.bundle.individual_signatures).sort();
    sigs += signers.length + Object.keys(res.prepare_qc.bundle.individual_signatures).length + 1;
    digests.add(res.commit_qc.proposal_digest); decs.add(res.commit_qc.decision_hash);
    const regions = new Set(signers.map(s => PLACE[s]));
    rows.push([node, c && p, (c && p) ? "COMMIT votes by " + signers.map(who).join(", ") + " · " + regions.size + " regions · view " + N(res.commit_qc.view) : (wc || wp)]);
    ok = ok && c && p;
    if (c && p) verified++;
    LASTQC = res.commit_qc;
  }
  const agree = digests.size === 1 && decs.size === 1;
  ok = ok && verified >= 3;   // quorum 2f + 1 = 3 replicas must hold and verify the same certificate
  if (out) out.innerHTML = "<table>" + rows.map(r => "<tr><td class='" + (r[1] === null ? "" : r[1] ? "ok" : "bad") + "'>" + (r[1] === null ? "DOWN" : r[1] ? "PASS" : "FAIL") + "</td><td>" + who(r[0]) + "</td><td>" + r[2] + "</td></tr>").join("") +
    "<tr><td class='" + (agree ? "ok" : "bad") + "'>" + (agree ? "PASS" : "FAIL") + "</td><td>all replicas</td><td>same decision digest and decision hash for sequence " + seq + ": <code>" + short([...decs][0]) + "</code></td></tr></table>";
  if (LASTQC) $("tamperbox").value = JSON.stringify(plain(LASTQC), null, 1);
  return { ok: ok && agree, sigs };
}
function plain(o) { if (o instanceof Num) return o.v; if (Array.isArray(o)) return o.map(plain); if (o && typeof o === "object") { const r = {}; for (const k of Object.keys(o)) r[k] = plain(o[k]); return r } return o }

async function onVerify(latest) {
  const btns = document.querySelectorAll("#verifycard button"); btns.forEach(b => b.disabled = true);
  try {
    await refreshStatus();
    const seq = latest ? HEIGHT : Math.max(1, Math.min(HEIGHT, parseInt($("seq").value || "1", 10)));
    $("vsum").textContent = "verifying sequence " + seq + " on 4 replicas…";
    const t0 = performance.now(), r = await verifySeq(seq, $("vout"));
    $("vsum").innerHTML = (r.ok ? "<span class='ok'>VERIFIED</span>" : "<span class='bad'>FAILED</span>") + " sequence " + seq + " · " + r.sigs + " Ed25519 signatures checked in " + ((performance.now() - t0) / 1000).toFixed(1) + " s";
  } catch (e) { $("vsum").innerHTML = "<span class='bad'>" + esc(e.message) + "</span>"; }
  btns.forEach(b => b.disabled = false);
}

// Continuous audit: random sequences, every replica, forever (until stopped).
let auditing = false;
async function audit() {
  if (auditing) { auditing = false; $("aud").textContent = "Start continuous audit"; return; }
  auditing = true; $("aud").textContent = "Stop";
  let n = 0, bad = 0, sigs = 0; const t0 = performance.now();
  while (auditing) {
    try {
      if (n % 10 === 0) await refreshStatus();
      const seq = 1 + Math.floor(Math.random() * Math.max(1, HEIGHT));
      const r = await verifySeq(seq, null); n++; sigs += r.sigs; if (!r.ok) bad++;
      const mins = (performance.now() - t0) / 60000;
      $("asum").innerHTML = n + " decisions audited · " + sigs + " signatures · " + (bad ? "<span class='bad'>" + bad + " failures</span>" : "<span class='ok'>0 failures</span>") + " · last: sequence " + seq + " · " + mins.toFixed(1) + " min";
    } catch (e) { $("asum").innerHTML = "<span class='bad'>" + esc(e.message) + "</span> (retrying)"; await new Promise(r => setTimeout(r, 3000)); }
    await new Promise(r => setTimeout(r, 400));
  }
}

// Walk the whole decision chain from genesis on one replica: every link must fold.
async function walk() {
  $("walk").disabled = true;
  try {
    await loadMembership(); await refreshStatus();
    let node = $("walknode").value;
    if (DOWN.has(node)) {   // walking a replica that is down fails at sequence 1; use one that answers
      const up = MB.members.find(m => !DOWN.has(m));
      if (up) { node = up; $("walknode").value = up; }
    }
    let parent = await genesis(MB.cluster, MB.epoch), sigs = 0;
    for (let s = 1; s <= HEIGHT; s++) {
      const res = await getJSON("/qc/" + s + "?node=" + encodeURIComponent(node));
      let [ok, why] = await verifyQC(res.commit_qc, MB, CFGH, parent);
      if (ok && !DECIDING.includes(res.commit_qc.certificate_type)) { ok = false; why = res.commit_qc.certificate_type + " is not a commit certificate"; }
      if (!ok) { $("wsum").innerHTML = "<span class='bad'>chain broken at sequence " + s + ": " + esc(why) + "</span>"; return; }
      sigs += Object.keys(res.commit_qc.bundle.individual_signatures).length;
      parent = await qcDec(res.commit_qc);
      $("wsum").textContent = "sequence " + s + "/" + HEIGHT + " · head " + parent.slice(0, 16) + "…";
    }
    $("wsum").innerHTML = "<span class='ok'>CHAIN INTACT</span> " + HEIGHT + " decisions from genesis on " + esc(node) + " · " + sigs + " COMMIT signatures · head <code>" + parent.slice(0, 16) + "…</code>";
  } catch (e) { $("wsum").innerHTML = "<span class='bad'>" + esc(e.message) + "</span>"; }
  finally { $("walk").disabled = false; }
}

// Tamper lab: edit a real certificate and watch verification reject it.
async function tamperLab(kind) {
  try {
    await loadMembership();
    if (!LASTQC) { await onVerify(true); }
    let q;
    if (kind === "edited") q = parse($("tamperbox").value);
    else { const all = await tampers(LASTQC, MB); const hit = all.find(t => t[0] === kind); q = hit ? hit[1] : LASTQC; $("tamperbox").value = JSON.stringify(plain(q), null, 1); }
    const [ok, why] = await verifyQC(q, MB, CFGH);
    $("tsum").innerHTML = ok ? "<span class='ok'>VALID</span> certificate (" + (kind === "edited" ? "your edit kept it valid, or you changed nothing that is signed" : "original") + ")" : "<span class='bad'>REJECTED</span> " + esc(why);
  } catch (e) { $("tsum").innerHTML = "<span class='bad'>not parseable: " + esc(e.message) + "</span>"; }
}

async function loadResilience() {
  try {
    const r = await (await fetch(API + "/resilience", { cache: "no-store" })).json();
    $("res").innerHTML = "<table><tr><th>domain</th><th>domains</th><th>losses survived (worst case)</th><th>single losses that stop progress</th><th>single losses survived</th></tr>" +
      Object.entries(r.liveness).map(([k, v]) => "<tr><td>" + esc(k) + "</td><td>" + v.domains + "</td><td>" + v.tolerated_worst_case +
        "</td><td>" + (v.single_points_of_failure.length ? esc(v.single_points_of_failure.join(", ")) : "none") +
        "</td><td>" + (v.survivable_single_losses.length ? esc(v.survivable_single_losses.join(", ")) : "none") + "</td></tr>").join("") +
      "</table><p>Byzantine replicas tolerated: " + r.byzantine_replicas_tolerated + " (protocol f) · quorum " + r.quorum + " of " + r.replicas + ".</p>";
  } catch (e) { $("res").innerHTML = "<span class='bad'>" + esc(e.message) + "</span>"; }
}

async function init() {
  loadResilience();
  if (/clawx\.click$/.test(location.hostname) || location.pathname.startsWith("/evidence")) {
    for (const a of document.querySelectorAll("a[href^='/proof/bundle/']")) a.href = a.getAttribute("href").replace("/proof/bundle/", "/evidence/");
  }
  $("latest").onclick = () => onVerify(true);
  $("pick").onclick = () => onVerify(false);
  $("aud").onclick = audit;
  $("walk").onclick = walk;
  $("tedit").onclick = () => tamperLab("edited");
  const kinds = ["forged signature", "below quorum (hash recomputed)", "COMMIT votes presented as PREPARE (domain separation)",
    "different decision digest (hash recomputed)", "cross-cluster replay", "cross-view replay (hash recomputed)", "vote content altered after signing"];
  $("tbtns").innerHTML = kinds.map((k, i) => "<button data-k='" + i + "'>" + esc(k) + "</button>").join("");
  document.querySelectorAll("#tbtns button").forEach(b => b.onclick = () => tamperLab(kinds[+b.dataset.k]));
  try { await loadMembership(); } catch (e) { $("mem").innerHTML = "<span class='bad'>" + esc(e.message) + "</span>"; }
  if (MB) $("walknode").innerHTML = MB.members.map(m => "<option>" + esc(m) + "</option>").join("");
  await refreshStatus();
  setInterval(() => { if (!document.hidden) refreshStatus(); }, 5000);
}
init();
