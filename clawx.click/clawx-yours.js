/* clawx.click "Verify your own evidence" (owner directive 2026-11-11): unlocked with the customer's CAIN-42 API key.
   The key is held in this closure only (no storage) and sent only to this origin's gateway in X-API-Key.
   Decision records: the browser verifies each record's Ed25519 signature against /fabric/decision-signing-key;
   digest-vs-content is reported by the gateway and labelled so. Evidence bundles: evidence.zip is unpacked and
   verified locally, never uploaded, with the same checks as the bundle's verify_keystone.py. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var X = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  function cls(s) { s = String(s).toUpperCase(); if (/^(PASS|VALID|MATCH|ALLOW|VERIFIED)$/.test(s)) return "ok"; if (/FAIL|INVALID|TAMPER|MISMATCH|DENY|BLOCK/.test(s)) return "bad"; if (/REQUIRE|UNSIGNED|NOT/.test(s)) return "warn"; return "na"; }
  var badge = function (s) { return '<span class="cxr-st ' + cls(s) + '">' + X(s) + "</span>"; };
  var enc = new TextEncoder();
  var hex = function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, "0"); }).join(""); };
  async function shaBytes(u8) { return hex(await crypto.subtle.digest("SHA-256", u8)); }
  async function shaText(t) { return shaBytes(enc.encode(t)); }
  var b64 = function (s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); };
  async function ed(pub, sig, msgBytes) {
    try { var k = await crypto.subtle.importKey("raw", b64(pub), { name: "Ed25519" }, false, ["verify"]); return await crypto.subtle.verify({ name: "Ed25519" }, k, b64(sig), msgBytes); }
    catch (e) { return null; }   // null = this browser cannot check Ed25519 (reported as NOT CHECKED)
  }
  function log(kind, subject, result, detail) { try { if (window.CXR_LOG) window.CXR_LOG(kind, subject, result, detail); } catch (e) { } }

  /* ---------------- key gate ---------------- */
  var KEY = null;
  async function api(path) {
    var r = await fetch(path, { headers: { "X-API-Key": KEY }, cache: "no-store", credentials: "omit" });
    var t = await r.text(), j = null; try { j = JSON.parse(t); } catch (e) { }
    return { status: r.status, json: j, text: t };
  }
  $("#cxr-unlock").onclick = async function () {
    var k = $("#cxr-key").value.trim(), msg = $("#cxr-gate-msg");
    if (!k) { msg.innerHTML = "Paste your key first. No key? <a href='https://cainstudio.online/signup'>Get one free</a>."; return; }
    KEY = k; $("#cxr-key").value = ""; msg.textContent = "checking your key with the gateway…";
    try {
      var x = await loadAll();
      msg.innerHTML = badge("UNLOCKED") + " key accepted by the gateway";
      $("#cxr-mine").hidden = false;
      $("#cxr-tenant").innerHTML = "Tenant <code>" + X(x.tenant) + "</code> · " + ROWS.length + " most recent decisions loaded";
      log("customer evidence", "tenant " + x.tenant, "UNLOCKED", ROWS.length + " decisions listed by the gateway");
    } catch (e) { KEY = null; msg.innerHTML = badge("NOT ACCEPTED") + " " + X(e.message) + " · <a href='https://cainstudio.online/signup'>Get a free key</a>"; }
  };
  $("#cxr-lock").onclick = function () { KEY = null; ROWS = []; RESULTS = {}; SUMMARY = null; NEXT = null; STOP = true; if (WATCH) { clearInterval(WATCH); WATCH = null; $("#cxr-watch").checked = false; } $("#cxr-mine").hidden = true; $("#cxr-mine-t tbody").innerHTML = ""; $("#cxr-did-out").innerHTML = ""; $("#cxr-gate-msg").textContent = "Locked. Your key has been forgotten by this page."; };

  /* ---------------- decision records: the four checks of verify_decision_record.py, in the browser ---------------- */
  var SIGNKEY = null, DOMAIN = "cain.fabric.decision-record.v1", SCHEMA = "3";
  var FIELDS = ["decision_id", "tenant", "principal_id", "agent_id", "service", "path", "verdict", "stages", "created_at", "chain_id", "parent_decision_id", "outcome"];
  async function signKey() { if (!SIGNKEY) SIGNKEY = await (await fetch("/fabric/decision-signing-key", { cache: "no-store" })).json(); return SIGNKEY; }
  function payloadOf(r) {
    var t = function (v) { return v == null ? "" : String(v); };
    return [r.decision_id, r.tenant, t(r.principal_id), t(r.agent_id), t(r.service), t(r.path), r.verdict, r.blocked ? "1" : "0", r.enforcing ? "1" : "0",
            r.stages, r.created_at, t(r.chain_id), t(r.parent_decision_id), SCHEMA, t(r.outcome)].join("\x1f");
  }
  var RESULTS = {};
  async function verifyDecision(id) {
    var r = await api("/fabric/decisions/" + encodeURIComponent(id) + "/signed-record");
    if (r.status !== 200 || !r.json) { var o = { id: id, result: "NOT CHECKED", detail: (r.json && r.json.detail) || "HTTP " + r.status }; RESULTS[id] = o; return o; }
    var rec = r.json, k = await signKey(), checks = [];
    var badF = FIELDS.filter(function (f) { return String(rec[f] == null ? "" : rec[f]).indexOf("\x1f") >= 0; });
    checks.push(["ENCODING", !badF.length]);
    var d = await shaText(payloadOf(rec)); checks.push(["DIGEST", d === rec.digest]);
    var entry = (k.history || []).concat([k]).find(function (h) { return h.key_id === rec.record_key_id; });
    var kid = entry ? (await shaBytes(b64(entry.public_key_b64))).slice(0, 16) : null;
    checks.push(["KEY", !!entry && kid === rec.record_key_id]);
    var sg = entry && rec.record_signature ? await ed(entry.public_key_b64, rec.record_signature, enc.encode(DOMAIN + "\x1f" + rec.digest)) : false;
    checks.push(["SIGNATURE", sg]);
    var result = sg === null ? "NOT CHECKED" : !rec.record_signature ? "UNSIGNED" : checks.every(function (c) { return c[1]; }) ? "PASS" : "FAIL";
    var detail = checks.map(function (c) { return c[0] + " " + (c[1] === null ? "?" : c[1] ? "ok" : "FAILED"); }).join(" · ") + " (computed in your browser)";
    var o2 = { id: id, result: result, detail: detail, rec: rec, digest: d };
    RESULTS[id] = o2; log("decision record", id, result, detail); return o2;
  }

  /* ---------------- many agents: group, filter, verify in bulk, export ---------------- */
  var ROWS = [];
  function agentOf(r) { return r.agent_id || "(no agent id)"; }
  var SUMMARY = null, NEXT = null, PAGED = false, STOP = false;
  function renderAgents() {
    var by = {};
    if (SUMMARY) SUMMARY.agents.forEach(function (x) { by[x.agent_id || "(no agent id)"] = { n: x.decisions, v: x.by_verdict, last: x.last_at }; });
    else ROWS.forEach(function (r) { var a = agentOf(r), x = by[a] = by[a] || { n: 0, v: {} }; x.n++; x.v[r.verdict] = (x.v[r.verdict] || 0) + 1; });
    var names = Object.keys(by).sort(function (a, b) { return by[b].n - by[a].n; });
    var sel = $("#cxr-f-agent"), cur = sel.value;
    sel.innerHTML = "<option value=''>All agents (" + names.length + ")</option>" + names.map(function (a) { return "<option value='" + X(a) + "'>" + X(a) + " (" + by[a].n + ")</option>"; }).join("");
    sel.value = cur;
    var vs = {}; names.forEach(function (a) { Object.keys(by[a].v).forEach(function (v) { vs[v] = 1; }); }); var vsel = $("#cxr-f-verdict"), vcur = vsel.value;
    vsel.innerHTML = "<option value=''>All verdicts</option>" + Object.keys(vs).sort().map(function (v) { return "<option>" + X(v) + "</option>"; }).join(""); vsel.value = vcur;
    var head = SUMMARY ? "<p class=cxr-lim><b>" + SUMMARY.agent_count.toLocaleString() + " agents</b>, " + SUMMARY.decision_count.toLocaleString() + " decisions in total (counted by the gateway for your tenant)" + (SUMMARY.truncated ? "; the list shows the most recently active " + SUMMARY.agents.length.toLocaleString() : "") + ".</p>"
                       : "<p class=cxr-lim>Agents seen in the decisions loaded so far. This gateway does not publish a per-agent summary yet.</p>";
    $("#cxr-agents").innerHTML = head + "<table class=cxr-files><tbody><tr><td><b>Agent</b></td><td><b>Decisions</b></td><td><b>Verdicts</b></td><td><b>Last seen</b></td><td></td></tr>" + names.slice(0, 1000).map(function (a) {
      return "<tr data-agent='" + X(a) + "'><td><code>" + X(a) + "</code></td><td class=num>" + by[a].n.toLocaleString() + "</td><td>" + Object.keys(by[a].v).map(function (v) { return badge(v) + " " + by[a].v[v]; }).join(" ") +
        "</td><td>" + X(String(by[a].last || "").slice(0, 19)) + "</td><td><button class=cxr-btn data-agent-only>Show</button> <button class=cxr-btn data-agent-verify>Verify all</button></td></tr>"; }).join("") + "</tbody></table>" + (names.length > 1000 ? "<p class=cxr-lim>Showing the 1,000 busiest of " + names.length.toLocaleString() + " agents. Use the agent filter for the rest.</p>" : "");
  }
  function filtered() {
    var a = $("#cxr-f-agent").value, v = $("#cxr-f-verdict").value, t = $("#cxr-f-q").value.trim().toLowerCase();
    return ROWS.filter(function (r) { return (!a || agentOf(r) === a) && (!v || r.verdict === v) && (!t || (r.decision_id + " " + agentOf(r) + " " + (r.service || "") + " " + (r.path || "") + " " + (r.chain_id || "")).toLowerCase().indexOf(t) >= 0); });
  }
  function renderMine() {
    var rows = filtered();
    $("#cxr-f-count").textContent = rows.length.toLocaleString() + " of " + ROWS.length.toLocaleString() + " loaded decisions" + (rows.length > 500 ? " (table shows the newest 500; verify and export cover all)" : "");
    $("#cxr-mine-t tbody").innerHTML = "<tr><td><b>Decision</b></td><td><b>Agent</b></td><td><b>When</b></td><td><b>Call</b></td><td><b>Verdict</b></td><td><b>Verification</b></td></tr>" + (rows.length ? rows.slice(0, 500).map(function (r) {
      var v = RESULTS[r.decision_id];
      return "<tr data-id='" + X(r.decision_id) + "'><td><code>" + X(r.decision_id) + "</code>" + (r.chain_id ? "<br><a href='#' data-run='" + X(r.chain_id) + "' class=cxr-lim>agent run</a>" : "") + "</td><td><code>" + X(agentOf(r)) + "</code></td><td>" + X(String(r.created_at).slice(0, 19)) + "</td><td>" + X(r.service || "") + " <code>" + X(r.path || "") + "</code></td><td>" + badge(r.verdict) +
        "</td><td><button class=cxr-btn data-v>Verify</button> <a href='#' data-dl class=cxr-lim>signed record</a><div class=cxr-lim data-o>" + (v ? badge(v.result) + " " + X(v.detail) : "") + "</div></td></tr>"; }).join("") : "<tr><td colspan=6>No decisions match. A new key has none yet: send one with the quickstart and it appears here.</td></tr>");
  }
  function merge(list) {
    var seen = {}; ROWS.forEach(function (x) { seen[x.decision_id] = 1; });
    var fresh = list.filter(function (x) { return !seen[x.decision_id]; });
    ROWS = ROWS.concat(fresh).sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)) || String(b.decision_id).localeCompare(String(a.decision_id)); });
    return fresh;
  }
  async function loadAll() {
    var r = await api("/fabric/decisions?limit=200");
    if (r.status !== 200) throw new Error((r.json && r.json.detail) || "HTTP " + r.status);
    var fresh = merge(r.json.decisions);
    PAGED = "next_cursor" in r.json;
    if (NEXT === null && PAGED && !$("#cxr-loadall").dataset.done) NEXT = r.json.next_cursor;
    try { var sm = await api("/fabric/agents/summary"); SUMMARY = sm.status === 200 && sm.json && sm.json.agents ? sm.json : null; } catch (e) { SUMMARY = null; }
    $("#cxr-loadall").hidden = !PAGED; $("#cxr-paging-note").hidden = PAGED;
    renderAgents(); renderMine();
    return { tenant: r.json.tenant, fresh: fresh.length };
  }
  async function pageAll(agent) {
    var base = "/fabric/decisions?limit=200" + (agent ? "&agent_id=" + encodeURIComponent(agent === "(no agent id)" ? "" : agent) : ""), cur = agent ? null : NEXT, n = 0, out = $("#cxr-bulk");
    STOP = false; $("#cxr-stop").hidden = false;
    try {
      do {
        var r = await api(base + (cur ? "&cursor=" + encodeURIComponent(cur) : ""));
        if (r.status !== 200) throw new Error((r.json && r.json.detail) || "HTTP " + r.status);
        n += merge(r.json.decisions).length; cur = r.json.next_cursor;
        if (!agent) NEXT = cur;
        out.textContent = "loaded " + ROWS.length.toLocaleString() + " decisions" + (agent ? " (agent " + agent + ")" : "") + (cur ? "…" : ", done");
        if (ROWS.length % 2000 < 200) renderMine();
      } while (cur && !STOP && ROWS.length < 200000);
    } finally { $("#cxr-stop").hidden = true; }
    if (!agent && !cur) { $("#cxr-loadall").dataset.done = "1"; $("#cxr-loadall").hidden = true; }
    renderMine(); log("customer evidence", agent ? "agent " + agent : "all decisions", "LOADED", n + " decisions loaded by paging" + (STOP ? " (stopped)" : ""));
  }
  async function verifyMany(list, label) {
    var n = 0, ok = 0, out = $("#cxr-bulk");
    STOP = false; $("#cxr-stop").hidden = false;
    for (var r of list) { if (STOP) break; var v = await verifyDecision(r.decision_id); n++; if (v.result === "PASS") ok++; if (n % 5 === 0 || n === list.length) out.innerHTML = badge(ok === n ? "PASS" : "FAIL") + " " + X(label) + ": " + ok + "/" + n + " records verified in your browser"; }
    $("#cxr-stop").hidden = true; renderMine(); log("bulk verification", label, ok === n ? "PASS" : "FAIL", ok + "/" + n);
  }
  function download(name, text, type) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  function exportResults(kind) {
    var rows = filtered().map(function (r) { var v = RESULTS[r.decision_id] || {}; return { decision_id: r.decision_id, agent_id: r.agent_id, created_at: r.created_at, service: r.service, path: r.path, verdict: r.verdict, chain_id: r.chain_id, verification: v.result || "NOT RUN", checks: v.detail || "", recomputed_digest: v.digest || "" }; });
    var stamp = new Date().toISOString().replace(/[:.]/g, "");
    if (kind === "json") download("cain42-my-evidence-" + stamp + ".json", JSON.stringify({ schema: "CAIN42/CUSTOMER-VERIFICATION-EXPORT/v1", exported_at: new Date().toISOString(), verifier: "clawx.click in-browser (same checks as verify_decision_record.py)", rows: rows }, null, 1), "application/json");
    else { var cols = Object.keys(rows[0] || { decision_id: 1 }); download("cain42-my-evidence-" + stamp + ".csv", [cols.join(",")].concat(rows.map(function (r) { return cols.map(function (c) { return '"' + String(r[c] == null ? "" : r[c]).replace(/"/g, '""') + '"'; }).join(","); })).join("\n"), "text/csv"); }
  }
  async function showRun(chain) {
    var o = $("#cxr-run-out"); o.innerHTML = "loading agent run…"; location.hash = "#cxr-run";
    var r = await api("/fabric/trajectories/" + encodeURIComponent(chain));
    if (r.status !== 200 || !r.json) { o.innerHTML = badge("NOT CHECKED") + " " + X((r.json && r.json.detail) || "HTTP " + r.status); return; }
    var t = r.json, steps = t.decisions || t.steps || t.events || [];
    o.innerHTML = "<p><b>Agent run</b> <code>" + X(chain) + "</code> · " + steps.length + " steps" + (t.agent_id ? " · agent <code>" + X(t.agent_id) + "</code>" : "") + "</p><table class=cxr-files><tbody>" +
      steps.map(function (s, i) { return "<tr><td class=num>" + (i + 1) + "</td><td><code>" + X(s.decision_id || "") + "</code></td><td>" + X(String(s.created_at || "").slice(0, 19)) + "</td><td>" + X(s.service || "") + " <code>" + X(s.path || "") + "</code></td><td>" + badge(s.verdict || "") + "</td></tr>"; }).join("") + "</tbody></table>" +
      "<p class=cxr-lim>Order and contents are reported by the gateway. Verify each step's signed record from the table above.</p>";
  }
  var WATCH = null;
  function wire() {
    $("#cxr-f-agent").onchange = renderMine; $("#cxr-f-verdict").onchange = renderMine; $("#cxr-f-q").oninput = renderMine;
    $("#cxr-verify-all").onclick = function () { verifyMany(filtered(), "filtered list"); };
    $("#cxr-loadall").onclick = function () { pageAll(null); };
    $("#cxr-stop").onclick = function () { STOP = true; };
    $("#cxr-exp-csv").onclick = function () { exportResults("csv"); };
    $("#cxr-exp-json").onclick = function () { exportResults("json"); };
    $("#cxr-refresh").onclick = async function () { var x = await loadAll(); $("#cxr-bulk").textContent = x.fresh + " new decision(s) loaded"; };
    $("#cxr-watch").onchange = function () {
      if (WATCH) { clearInterval(WATCH); WATCH = null; }
      if (this.checked) WATCH = setInterval(async function () { if (!KEY) return; try { var x = await loadAll(); if (x.fresh) { $("#cxr-bulk").textContent = x.fresh + " new decision(s) at " + new Date().toISOString().slice(11, 19) + " UTC"; if ($("#cxr-watch-verify").checked) verifyMany(ROWS.slice(0, x.fresh), "new decisions"); } } catch (e) { } }, 30000);
    };
    $("#cxr-agents").addEventListener("click", function (e) {
      var tr = e.target.closest("tr[data-agent]"); if (!tr) return;
      var ag = tr.dataset.agent, verify = !!e.target.closest("[data-agent-verify]");
      $("#cxr-f-agent").value = ag;
      (PAGED ? pageAll(ag) : Promise.resolve()).then(function () { renderMine(); if (verify) verifyMany(filtered(), "agent " + ag); });
    });
    $("#cxr-mine-t").addEventListener("click", async function (e) {
      var run = e.target.closest("[data-run]"); if (run) { e.preventDefault(); showRun(run.dataset.run); return; }
      var tr = e.target.closest("tr[data-id]"); if (!tr) return;
      if (e.target.closest("[data-dl]")) { e.preventDefault(); var v0 = RESULTS[tr.dataset.id] || await verifyDecision(tr.dataset.id); if (v0.rec) download(tr.dataset.id + ".signed-record.json", JSON.stringify(v0.rec, null, 1), "application/json"); return; }
      var b = e.target.closest("[data-v]"); if (!b) return; b.disabled = true;
      var v = await verifyDecision(tr.dataset.id); $("[data-o]", tr).innerHTML = badge(v.result) + " " + X(v.detail); b.disabled = false;
    });
    $("#cxr-did-go").onclick = async function () {
      var id = $("#cxr-did").value.trim(), o = $("#cxr-did-out");
      if (!/^fd_[A-Za-z0-9]{6,64}$/.test(id)) { o.textContent = "A decision id looks like fd_ followed by letters and digits."; return; }
      o.textContent = "checking…"; var v = await verifyDecision(id);
      o.innerHTML = badge(v.result) + " " + X(v.detail) + (v.rec ? "<br>agent <code>" + X(v.rec.agent_id) + "</code> · verdict " + badge(v.rec.verdict) + " · digest <code>" + X(v.rec.digest) + "</code>" : "");
    };
  }

  wire();

  /* ---------------- evidence.zip, verified locally ---------------- */
  async function unzip(buf) {
    var u = new Uint8Array(buf), dv = new DataView(buf), eocd = -1;
    for (var i = u.length - 22; i >= Math.max(0, u.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error("not a zip file");
    var n = dv.getUint16(eocd + 10, true), off = dv.getUint32(eocd + 16, true), out = {};
    if (n > 500) throw new Error("too many files for an evidence bundle");
    for (var k = 0; k < n; k++) {
      if (dv.getUint32(off, true) !== 0x02014b50) throw new Error("bad central directory");
      var method = dv.getUint16(off + 10, true), csize = dv.getUint32(off + 20, true), nl = dv.getUint16(off + 28, true),
          xl = dv.getUint16(off + 30, true), cl = dv.getUint16(off + 32, true), lho = dv.getUint32(off + 42, true);
      var name = new TextDecoder().decode(u.subarray(off + 46, off + 46 + nl)); off += 46 + nl + xl + cl;
      if (name.endsWith("/")) continue;
      var lnl = dv.getUint16(lho + 26, true), lxl = dv.getUint16(lho + 28, true), data = u.subarray(lho + 30 + lnl + lxl, lho + 30 + lnl + lxl + csize);
      if (method === 0) out[name] = data.slice();
      else if (method === 8) {
        if (!("DecompressionStream" in window)) throw new Error("this browser cannot unpack zip files; use verify_keystone.py");
        out[name] = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
      } else throw new Error("unsupported compression in " + name);
      if (out[name].length > 20 * 1024 * 1024) throw new Error(name + " is too large");
    }
    return out;
  }
  // Canonical JSON as keystone/family_verify.py: sort_keys, separators (",", ":"), ensure_ascii=False; number lexemes kept.
  function canonU(o) {
    if (o === null) return "null"; if (o instanceof Num) return o.s; if (typeof o === "boolean") return String(o);
    if (Array.isArray(o)) return "[" + o.map(canonU).join(",") + "]";
    if (typeof o === "string") return JSON.stringify(o);
    if (typeof o === "number") return String(o);
    return "{" + Object.keys(o).sort().map(function (k) { return JSON.stringify(k) + ":" + canonU(o[k]); }).join(",") + "}";
  }
  var omit = function (o, ks) { var r = {}; Object.keys(o).forEach(function (k) { if (ks.indexOf(k) < 0) r[k] = o[k]; }); return r; };
  var PAIRS = [["report", "report_sha256"], ["findings_json", "findings_sha256"], ["original_code", "original_sha256"], ["fixed_code", "fixed_sha256"],
    ["tools_json", "tools_sha256"], ["layers_json", "layers_sha256"], ["scanned_manifest", "scanned_manifest_sha256"], ["descriptor", "descriptor_sha256"]];
  var FILES = [["report", "report.md"], ["findings_json", "findings.json"], ["layers_json", "layers.json"]];
  $("#cxr-zip").onchange = async function () {
    var f = this.files[0], out = $("#cxr-zip-out"); if (!f) return;
    out.innerHTML = "<p class=cxr-lim>checking " + X(f.name) + " in your browser…</p>";
    var rows = [], fail = 0, add = function (name, ok, detail) { if (ok === false) fail++; rows.push("<tr><td>" + X(name) + "</td><td>" + badge(ok === null ? "NOT CHECKED" : ok ? "PASS" : "FAIL") + "</td><td class=cxr-lim>" + X(detail || "") + "</td></tr>"); };
    try {
      if (f.size > 50 * 1024 * 1024) throw new Error("larger than 50 MB; use verify_keystone.py");
      var files = await unzip(await f.arrayBuffer()), td = new TextDecoder();
      var pin = await (await fetch("/keys/keystone-public-key.json", { cache: "no-store" })).json();
      var pinFp = "SHA256:" + await shaBytes(b64(pin.public_key_b64));
      add("issuer key pinned from clawx.click", pinFp === pin.fingerprint, pinFp + " (compare with cainstudio.online/keystone/public-key)");
      if (files["public_key.json"]) { var bk = JSON.parse(td.decode(files["public_key.json"])); add("key shipped inside the zip (informational only)", bk.public_key_b64 === pin.public_key_b64, bk.public_key_b64 === pin.public_key_b64 ? "same key as the pinned one" : "DIFFERENT from the pinned key: records are checked against the pinned key only"); }
      var names = Object.keys(files).filter(function (n) { return /^record.*\.json$/.test(n.split("/").pop()); }).sort();
      if (!names.length) throw new Error("no record*.json in this zip");
      var recs = [], prev = null;
      for (var n of names) {
        var raw = td.decode(files[n]), rec = parse(raw), plain = JSON.parse(raw);
        var h = await shaText(canonU(omit(rec, ["record_hash", "signature_b64", "public_key_b64"])));
        add(n + ": content hash", h === plain.record_hash, "recomputed " + h.slice(0, 16) + "… vs record_hash " + String(plain.record_hash).slice(0, 16) + "…");
        var sg = await ed(pin.public_key_b64, plain.signature_b64, enc.encode(String(plain.record_hash)));
        add(n + ": Ed25519 signature (pinned key)", sg, "schema " + plain.schema + ", sequence " + plain.sequence);
        if (prev) add(n + ": chain link", plain.prev_record_hash === prev.record_hash, "prev_record_hash → previous record");
        for (var p of PAIRS) if (p[0] in plain || p[1] in plain) add(n + ": " + p[0] + " digest", await shaText(String(plain[p[0]] || "")) === plain[p[1]], p[1]);
        for (var q of FILES) { var fn = n.indexOf("/") >= 0 ? n.slice(0, n.lastIndexOf("/") + 1) + q[1] : q[1];
          if (files[fn] && q[0] in plain) add(q[1] + " matches the signed record", td.decode(files[fn]) === plain[q[0]], "the file you read is the file that was signed"); }
        recs.push(plain); prev = plain;
      }
      var hn = Object.keys(files).find(function (x) { return x.split("/").pop() === "head.json"; });
      if (hn) {
        var hraw = td.decode(files[hn]), hx = parse(hraw), hd = JSON.parse(hraw);
        add("head.json: content hash", await shaText(canonU(omit(hx, ["head_hash", "signature_b64"]))) === hd.head_hash, "signed list of the records in this bundle");
        add("head.json: Ed25519 signature (pinned key)", await ed(pin.public_key_b64, hd.signature_b64, enc.encode(String(hd.head_hash))), "");
        var listed = hd.record_hashes || [], present = recs.map(function (r) { return r.record_hash; });
        add("head.json lists exactly these records, in order", JSON.stringify(listed) === JSON.stringify(present) && hd.count === listed.length, present.length + " record(s)");
        add("chain starts where the head says", !recs.length || hd.first_prev_record_hash === recs[0].prev_record_hash, "");
      } else add("head.json present", false, "a delivery bundle carries a signed head; without it, removed or added records cannot be detected");
      var mn = Object.keys(files).find(function (x) { return x.split("/").pop() === "manifest.json"; });
      if (mn) { var man = JSON.parse(td.decode(files[mn])), base = mn.slice(0, mn.length - "manifest.json".length), bad = [];
        for (var fname of Object.keys(man.files || {})) { var bytes = files[base + fname]; if (!bytes || await shaBytes(bytes) !== man.files[fname]) bad.push(fname); }
        add("manifest.json: every listed file's SHA-256", bad.length === 0, bad.length ? "differs: " + bad.join(", ") : Object.keys(man.files || {}).length + " files"); }
      var verdict = fail ? "TAMPERED OR INVALID" : "VERIFIED";
      out.innerHTML = "<p>" + badge(verdict) + " <b>" + X(f.name) + "</b> · " + X(recs.length) + " record(s) · checked in this browser, nothing uploaded</p><table class=cxr-files><tbody>" + rows.join("") + "</tbody></table>" +
        "<p class=cxr-lim>For the strongest check, also run the bundle's own verifier with the key pinned from cainstudio.online: <code>python3 verify_keystone.py --pinned-fingerprint " + X(pin.fingerprint) + "</code></p>";
      log("evidence bundle", f.name, fail ? "FAIL" : "PASS", rows.length + " checks in the browser, " + fail + " failed");
    } catch (e) { out.innerHTML = badge("NOT CHECKED") + " " + X(e.message); }
    this.value = "";
  };
})();
