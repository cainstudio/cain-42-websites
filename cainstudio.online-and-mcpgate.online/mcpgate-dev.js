/* mcpgate.online developer homepage. Every panel calls a live route on this origin; nothing is simulated here.
   Quorum certificates are verified in the browser with /cain-verify-lib.js (parse, membership, verifyQC). */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var X = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  function cls(s) { s = String(s).toUpperCase(); if (/^(ALLOW|ALLOWED|PASS|VERIFIED|HEALTHY|OPERATIONAL|TESTED|BENCHMARKED|LOW|NONE)$/.test(s)) return "ok";
    if (/BLOCK|DENY|FAIL|CRITICAL|HIGH|UNREACHABLE|NOT_OPERATIONAL/.test(s)) return "bad"; if (/REQUIRE|HOLD|DEGRADED|MEDIUM|SIMULATED|UNVERIFIED|NOT_IMPLEMENTED|STOP/.test(s)) return "warn"; return "na"; }
  var badge = function (s) { return '<span class="mg-st ' + cls(s) + '">' + X(s) + "</span>"; };
  async function jget(u) { var r = await fetch(u, { cache: "no-store" }); if (!r.ok) throw new Error("HTTP " + r.status + " " + u); return r.json(); }
  async function jpost(u, body) { var r = await fetch(u, { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" }, body: body == null ? undefined : JSON.stringify(body) }); var t = await r.text(), j; try { j = JSON.parse(t); } catch (e) { j = { detail: t.slice(0, 300) }; } if (!r.ok) throw new Error((j && (j.detail && (typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail)))) || "HTTP " + r.status); return j; }
  var busy = function (b, on) { b.disabled = on; };

  /* tabs */
  $$(".mg-tabs button").forEach(function (b) {
    b.addEventListener("click", function () {
      $$(".mg-tabs button").forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); });
      $$(".mg-panel").forEach(function (p) { p.hidden = p.dataset.panel !== b.dataset.tab; });
    });
  });

  /* copy buttons */
  $$(".mg-copy").forEach(function (b) { b.addEventListener("click", function () { var t = document.getElementById(b.dataset.copy).textContent; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { b.textContent = "copied"; setTimeout(function () { b.textContent = "copy"; }, 1500); }, function () { b.textContent = "select + copy"; }); }); });

  /* 1. scan a tool definition */
  var SAMPLES = [];
  jget("/mcpgate-keystone/samples").then(function (d) {
    SAMPLES = d.samples || [];
    $("#mg-sample").insertAdjacentHTML("beforeend", SAMPLES.map(function (s, i) { return "<option value='" + i + "'>" + X(s.title) + "</option>"; }).join(""));
  }).catch(function () { });
  $("#mg-sample").addEventListener("change", function () { var s = SAMPLES[this.value]; if (s) $("#mg-tool").value = JSON.stringify(s.tool, null, 1); });
  $("#mg-scan-go").addEventListener("click", async function () {
    var b = this, out = $("#mg-scan-out"), tool;
    try { tool = JSON.parse($("#mg-tool").value); } catch (e) { out.innerHTML = badge("INVALID JSON") + " " + X(e.message); return; }
    busy(b, true); out.textContent = "scanning…";
    try {
      var d = await jpost("/mcpgate-keystone/scan-source", { tool: tool });
      out.innerHTML = "<p>" + badge(d.risk_level || "?") + " risk score <b>" + X(d.risk_score) + "</b> · <b>" + X(d.finding_count) + "</b> finding(s) in " + X(d.scanned_ms) + " ms · engine " + X(d.engine) + "</p>" +
        (d.findings && d.findings.length ? "<table><tbody><tr><th>Severity</th><th>Type</th><th>Where</th><th>Detail</th></tr>" + d.findings.map(function (f) { return "<tr><td>" + badge(f.severity) + "</td><td><code>" + X(f.type) + "</code></td><td><code>" + X(f.location) + "</code></td><td>" + X(f.detail) + "</td></tr>"; }).join("") + "</tbody></table>" : "<p>No findings. The scanner is heuristic, so a clean scan is not a guarantee.</p>");
    } catch (e) { out.innerHTML = badge("ERROR") + " " + X(e.message); }
    busy(b, false);
  });

  /* 2. guard stack */
  var PRESETS = {};
  jget("/api/v1/mcpgate/guard-stack/presets").then(function (d) {
    PRESETS = d.presets || {};
    $("#mg-preset").innerHTML = Object.keys(PRESETS).map(function (k) { return "<option value='" + X(k) + "'>" + X(PRESETS[k].title || k) + "</option>"; }).join("");
    $("#mg-preset").dispatchEvent(new Event("change"));
  }).catch(function (e) { $("#mg-preset-about").textContent = "presets unavailable: " + e.message; });
  $("#mg-preset").addEventListener("change", function () { var p = PRESETS[this.value]; $("#mg-preset-about").textContent = p ? p.about || "" : ""; });
  $("#mg-stack-go").addEventListener("click", async function () {
    var b = this, out = $("#mg-stack-out"); busy(b, true); out.textContent = "running…";
    try {
      var d = await jpost("/api/v1/mcpgate/guard-stack/run", { preset: $("#mg-preset").value || Object.keys(PRESETS)[0] });
      out.innerHTML = "<p>" + badge(d.verdict) + " · " + (d.calls || []).length + " call(s) · " + (d.stopped_steps || []).length + " stopped · " + X(d.run_ms) + " ms</p><table><tbody><tr><th>#</th><th>Tool</th><th>Verdict</th><th>Executed</th><th>Stages</th></tr>" +
        (d.calls || []).map(function (c) {
          var st = (c.stages || []).map(function (s) { return "<span title='" + X((s.rule || "") + " " + (s.reason || "")) + "'>" + X(s.stage) + " " + badge(s.verdict) + "</span>"; }).join(" ");
          var why = (c.stages || []).filter(function (s) { return s.verdict !== "ALLOW"; }).map(function (s) { return X(s.reason || s.rule); }).join("; ");
          return "<tr><td>" + X(c.step) + "</td><td><code>" + X(c.tool) + "</code></td><td>" + badge(c.verdict) + "</td><td>" + (c.executed ? "yes" : "<b>no</b>") + "</td><td>" + st + (why ? "<span class=mg-lim>" + why + "</span>" : "") + "</td></tr>"; }).join("") + "</tbody></table>" +
        (d.note ? "<p class=mg-fine>" + X(d.note) + "</p>" : "");
    } catch (e) { out.innerHTML = badge("ERROR") + " " + X(e.message); }
    busy(b, false);
  });

  /* 3. real decision */
  jget("/fabric/try").then(function (d) { $("#mg-scn").innerHTML = (d.scenarios || []).map(function (s) { return "<option value='" + X(s.id) + "'>" + X(s.title) + "</option>"; }).join(""); })
    .catch(function () { $("#mg-scn").innerHTML = "<option value='prompt-injection'>A prompt-injection payload</option>"; });
  $("#mg-decide-go").addEventListener("click", async function () {
    var b = this, out = $("#mg-decide-out"); busy(b, true); out.textContent = "deciding…";
    try {
      var d = await jpost("/fabric/try?scenario=" + encodeURIComponent($("#mg-scn").value));
      var ig = (d.evidence || {}).integrity || {};
      out.innerHTML = "<p>" + badge(d.verdict) + " <b>" + X((d.scenario || {}).title) + "</b> · decision <code>" + X(d.decision_id) + "</code> · mode " + X(d.mode) + "</p><p>" + X(d.why) + "</p><table><tbody><tr><th>Stage</th><th>Verdict</th><th>Detail</th></tr>" +
        (d.chain || []).map(function (c) { return "<tr><td><code>" + X(c.stage) + "</code></td><td>" + badge(String(c.verdict).toUpperCase()) + "</td><td>" + X(c.detail) + "</td></tr>"; }).join("") + "</tbody></table>" +
        "<p class=mg-fine>Record integrity, as reported by the gateway: digest recomputed " + X(ig.digest_matches) + ", signature valid " + X((ig.record_signature || {}).signature_valid) + ". Check it yourself at <a href='/fabric/decisions/" + X(d.decision_id) + "/integrity'>/fabric/decisions/" + X(d.decision_id) + "/integrity</a>.</p>";
    } catch (e) { out.innerHTML = badge("ERROR") + " " + X(e.message); }
    busy(b, false);
  });

  /* 4. verify the quorum, and the cluster pill */
  var MB = null, CLUSTER = "cain-mr-03", PROOF = "/proof/bundle/hourly-proof-mr03/";
  // Member keys are pinned from the published proof index, and the newest proof in it must verify here, in this
  // browser, against the evidence-root key before any of those keys are used. No CAIN code, no server trust.
  async function pinnedMembership() {
    if (MB) return MB;
    var idx = parse(await (await fetch(PROOF + "index.json", { cache: "no-store" })).text());
    var proof = parse(await (await fetch(PROOF + idx.latest, { cache: "no-store" })).text());
    var digest = await H(proof.body);
    var signed = digest === proof.proof_hash && await edOk(idx.evidence_root_public_key_b64, proof.evidence_root_signature_b64, digest);
    if (!signed) throw new Error("the newest proof is not signed by the evidence-root key in this index");
    var cfgHash = await H(idx.membership);
    if (cfgHash !== idx.configuration_hash) throw new Error("the index membership does not hash to the configuration its index states");
    if (cfgHash !== proof.body.configuration_hash) throw new Error("the signed proof commits to a different membership than this index");
    if (idx.cluster_id !== CLUSTER || proof.body.cluster_id !== CLUSTER) throw new Error("the proof index is for " + X(idx.cluster_id) + ", not " + CLUSTER);
    return (MB = { mb: membership(idx.membership), cfg: cfgHash,
      proof: proof.body, root: idx.evidence_root_public_key_b64 });
  }
  $("#mg-qc-go").addEventListener("click", async function () {
    var b = this, out = $("#mg-qc-out"); busy(b, true); out.textContent = "fetching…";
    try {
      var h = await jget("/api/v1/live-cluster/health?cluster=" + CLUSTER), m = await pinnedMembership();
      var raw = "/api/v1/live-cluster/qc/" + encodeURIComponent(h.height) + "?cluster=" + CLUSTER;
      var d = parse(await (await fetch(raw, { cache: "no-store" })).text());
      var r1 = await verifyQC(d.commit_qc, m.mb, m.cfg), r2 = await verifyQC(d.prepare_qc, m.mb, m.cfg), ok = r1[0] && r2[0];
      var signers = Object.keys(d.commit_qc.bundle.individual_signatures).sort();
      var regions = [];
      signers.forEach(function (s) { var i = s.indexOf("-node-"); if (i > 0) regions.push(s.slice(i + 6)); });
      out.innerHTML = "<p>" + badge(ok ? "PASS" : "FAIL") + " sequence <b>" + X(h.height) + "</b> on " + CLUSTER + ", verified in your browser: COMMIT " + badge(r1[0] ? "PASS" : "FAIL") + " PREPARE " + badge(r2[0] ? "PASS" : "FAIL") + "</p>" +
        "<p>" + signers.length + " of " + m.mb.members.length + " member signatures (quorum " + m.mb.quorum + "): " + signers.map(X).join(", ") + (ok ? "" : " · " + X(r1[1] || r2[1])) + "</p>" +
        "<p>Free to keep: <a href='" + raw + "' download='cain-mr-03-qc-" + X(h.height) + ".json' target='_blank' rel='noopener'>download this certificate as JSON</a> — the COMMIT and PREPARE certificates, every member signature, and the sequence they commit. Nothing here needs a key or an account.</p>" +
        "<p class=mg-fine>Member keys are pinned from the signed proof index <a href='" + PROOF + "index.json' target='_blank' rel='noopener'>hourly-proof-mr03</a>: this browser re-checked proof " + N(m.proof.n) + " (" + X(String(m.proof.verdict).toLowerCase()) + ", " + X(m.proof.at) + ") against the evidence-root key <code>" + X(m.root) + "</code> before using them. Every validator is run by FIRME AI CORPORATION (vendor-operated), so independence comes from outside anchors and from you re-checking this. Want to forge one? Try the tamper lab at <a href='https://clawx.click/#chair'>clawx.click</a>.</p>";
    } catch (e) { out.innerHTML = badge("NOT CHECKED") + " " + X(e.message); }
    busy(b, false);
  });
  async function pill() {
    var p = $("#mg-pill");
    try { var h = await jget("/api/v1/live-cluster/health?cluster=" + CLUSTER); p.textContent = CLUSTER + " · " + h.verdict.toLowerCase() + " · " + (h.replicas_reachable == null ? "?" : h.replicas_reachable) + "/4 · h " + Number(h.height).toLocaleString(); p.title = "Live PBFT cluster · quorum 3/4" + (h.reasons && h.reasons.length ? " · " + h.reasons.join(" · ") : " · all replicas agree"); p.className = "mg-pill " + cls(h.verdict); }
    catch (e) { p.textContent = "cluster: unreachable"; p.className = "mg-pill bad"; }
  }
  pill(); setInterval(pill, 15000);


  /* 5. scan a whole MCP server (tools/list) */
  function toolsOf(j) {
    if (Array.isArray(j)) return j;
    if (j && j.result && Array.isArray(j.result.tools)) return j.result.tools;
    if (j && Array.isArray(j.tools)) return j.tools;
    if (j && j.name) return [j];
    throw new Error("expected {\"tools\": [...]}, a JSON-RPC tools/list response, or an array of tools");
  }
  function norm(t) { return { name: t.name, description: t.description || "", input_schema: t.input_schema || t.inputSchema || {} }; }
  $("#mg-server-demo").addEventListener("click", function () { $("#mg-tools").value = JSON.stringify({ tools: SAMPLES.map(function (s) { return s.tool; }) }, null, 1); });
  $("#mg-server-go").addEventListener("click", async function () {
    var b = this, out = $("#mg-server-out"), tools;
    try { tools = toolsOf(JSON.parse($("#mg-tools").value)).slice(0, 50).map(norm); } catch (e) { out.innerHTML = badge("INVALID INPUT") + " " + X(e.message); return; }
    if (!tools.length) { out.textContent = "no tools found"; return; }
    busy(b, true); var rows = [], worst = 0, total = 0, limited = 0;
    for (var i = 0; i < tools.length; i++) {
      out.textContent = "scanning " + (i + 1) + " of " + tools.length + "…";
      try { var d = await jpost("/mcpgate-keystone/scan-source", { tool: tools[i] }); total += d.finding_count || 0; worst = Math.max(worst, d.risk_score || 0);
        rows.push("<tr><td><code>" + X(tools[i].name) + "</code></td><td>" + badge(d.risk_level) + "</td><td class=num>" + X(d.risk_score) + "</td><td>" + (d.findings || []).map(function (f) { return badge(f.severity) + " <code>" + X(f.type) + "</code>"; }).join(" ") + "</td></tr>"); }
      catch (e) { if (/429|limit/i.test(e.message)) limited++; rows.push("<tr><td><code>" + X(tools[i].name) + "</code></td><td>" + badge("NOT SCANNED") + "</td><td></td><td>" + X(e.message) + "</td></tr>"); }
    }
    out.innerHTML = "<p><b>" + tools.length + "</b> tool(s) · <b>" + total + "</b> finding(s) · worst risk score <b>" + worst + "</b>" + (limited ? " · " + badge("RATE LIMITED") + " " + limited + " not scanned (60 scans per visitor per hour)" : "") + "</p><table><tbody><tr><th>Tool</th><th>Risk</th><th>Score</th><th>Findings</th></tr>" + rows.join("") + "</tbody></table><p class=mg-fine>Heuristic and deterministic: a clean scan is not a guarantee. For a reviewed audit, see the <a href='https://cainstudio.online/assessment/'>MCP security assessment</a>.</p>";
    busy(b, false);
  });

  /* 6. API console: send with your key, then verify the signed record in the browser */
  var DOMAIN = "cain.fabric.decision-record.v1";
  var FIELDS = ["decision_id", "tenant", "principal_id", "agent_id", "service", "path", "verdict", "stages", "created_at", "chain_id", "parent_decision_id", "outcome"];
  var enc = new TextEncoder();
  var hexb = function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, "0"); }).join(""); };
  var b64u = function (s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); };
  async function sha(u8) { return hexb(await crypto.subtle.digest("SHA-256", u8)); }
  async function edv(pub, sig, msg) { try { var k = await crypto.subtle.importKey("raw", b64u(pub), { name: "Ed25519" }, false, ["verify"]); return await crypto.subtle.verify({ name: "Ed25519" }, k, b64u(sig), msg); } catch (e) { return null; } }
  function payloadOf(r) { var t = function (v) { return v == null ? "" : String(v); };
    return [r.decision_id, r.tenant, t(r.principal_id), t(r.agent_id), t(r.service), t(r.path), r.verdict, r.blocked ? "1" : "0", r.enforcing ? "1" : "0", r.stages, r.created_at, t(r.chain_id), t(r.parent_decision_id), "3", t(r.outcome)].join("\x1f"); }
  async function checkRecord(rec) {
    var k = await jget("/fabric/decision-signing-key"), out = [];
    out.push(["ENCODING", !FIELDS.some(function (f) { return String(rec[f] == null ? "" : rec[f]).indexOf("\x1f") >= 0; })]);
    out.push(["DIGEST", (await sha(enc.encode(payloadOf(rec)))) === rec.digest]);
    var e = (k.history || []).concat([k]).find(function (h) { return h.key_id === rec.record_key_id; });
    out.push(["KEY", !!e && (await sha(b64u(e.public_key_b64))).slice(0, 16) === rec.record_key_id]);
    out.push(["SIGNATURE", e && rec.record_signature ? await edv(e.public_key_b64, rec.record_signature, enc.encode(DOMAIN + "\x1f" + rec.digest)) : false]);
    return out;
  }
  $("#mg-console-curl").addEventListener("click", function () {
    var t = "curl -s https://mcpgate.online/fabric/decisions -H \"X-API-Key: $CAIN_API_KEY\" -H \"Content-Type: application/json\" -d '" + $("#mg-body").value.replace(/'/g, "'\\''").replace(/\s*\n\s*/g, " ") + "'";
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { $("#mg-console-curl").textContent = "copied"; }, function () { $("#mg-console-out").innerHTML = "<pre>" + X(t) + "</pre>"; });
  });
  $("#mg-console-go").addEventListener("click", async function () {
    var b = this, out = $("#mg-console-out"), key = $("#mg-key").value.trim(), body;
    if (!key) { out.innerHTML = "Paste your API key first. No key? <a href='https://cainstudio.online/signup'>Get one free</a>."; return; }
    try { body = JSON.parse($("#mg-body").value); } catch (e) { out.innerHTML = badge("INVALID JSON") + " " + X(e.message); return; }
    busy(b, true); out.textContent = "deciding…";
    try {
      var r = await fetch("/fabric/decisions", { method: "POST", headers: { "X-API-Key": key, "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store", credentials: "omit" });
      var t = await r.text(), d; try { d = JSON.parse(t); } catch (e) { d = { detail: t.slice(0, 300) }; }
      if (!r.ok) throw new Error((typeof d.detail === "string" ? d.detail : JSON.stringify(d.detail || d)) + " (HTTP " + r.status + ")");
      var html = "<p>" + badge(d.verdict) + " decision <code>" + X(d.decision_id) + "</code>" + (d.verdict === "ALLOWED" ? " · run the tool" : " · do not run the tool") + "</p>";
      if (Array.isArray(d.chain)) html += "<table><tbody><tr><th>Stage</th><th>Verdict</th><th>Detail</th></tr>" + d.chain.map(function (c) { return "<tr><td><code>" + X(c.stage) + "</code></td><td>" + badge(String(c.verdict).toUpperCase()) + "</td><td>" + X(c.detail) + "</td></tr>"; }).join("") + "</tbody></table>";
      out.innerHTML = html + "<p class=mg-fine>verifying the signed record…</p>";
      var sr = await fetch("/fabric/decisions/" + encodeURIComponent(d.decision_id) + "/signed-record", { headers: { "X-API-Key": key }, cache: "no-store", credentials: "omit" });
      if (sr.ok) {
        var checks = await checkRecord(await sr.json()), ok = checks.every(function (c) { return c[1] === true; });
        html += "<p>" + badge(ok ? "PASS" : "FAIL") + " signed record, verified in your browser: " + checks.map(function (c) { return c[0] + " " + badge(c[1] === null ? "NOT CHECKED" : c[1] ? "PASS" : "FAIL"); }).join(" ") + "</p>";
      } else html += "<p>" + badge("NOT CHECKED") + " signed record not available yet (HTTP " + sr.status + ")</p>";
      out.innerHTML = html + "<details><summary class=mg-fine>raw response</summary><pre>" + X(JSON.stringify(d, null, 1).slice(0, 6000)) + "</pre></details>";
    } catch (e) { out.innerHTML = badge("ERROR") + " " + X(e.message); }
    busy(b, false);
  });

  /* status & limits from the signed register */
  jget("/proof/bundle/claims/CAIN42_FINAL_PUBLIC_CLAIMS.json").then(function (reg) {
    var rows = (reg.claims || []).filter(function (c) { return /MCPGATE|MCP|CAG-L5|HYPERVISOR/i.test(c.claim_id + " " + (c.statement || "")); });
    $("#mg-claims").innerHTML = "<p class=mg-fine>Register issued " + X(reg.issued_at) + ", digest <code>" + X(String(reg.registry_digest).slice(0, 16)) + "…</code>. To verify the signature, use <a href='https://clawx.click/#verify'>clawx.click</a> or <code>verify_claims.py</code>.</p><table><tbody><tr><th>Claim</th><th>Status</th><th>Statement · limits</th></tr>" +
      rows.map(function (c) { return "<tr><td><code>" + X(c.claim_id) + "</code></td><td>" + badge(c.status) + "</td><td>" + X(c.statement) + (c.limits ? "<span class=mg-lim><b>Limits:</b> " + X(c.limits) + "</span>" : "") + "</td></tr>"; }).join("") + "</tbody></table>";
  }).catch(function (e) { $("#mg-claims").textContent = "Could not load the register: " + e.message; });

  /* sidebar scroll-spy */
  var links = $$(".mg-side a"), secs = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { var i = secs.indexOf(e.target); links.forEach(function (l, j) { l.classList.toggle("on", j === i); }); } }); }, { rootMargin: "-40% 0px -55% 0px" });
    secs.forEach(function (s) { if (s) io.observe(s); });
  }
})();
