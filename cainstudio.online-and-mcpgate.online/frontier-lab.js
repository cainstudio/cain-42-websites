/* CAIN-42 Frontier Lab UI. No inline handlers and no HTML injection: every server value is rendered with textContent. */
(function () {
  "use strict";
  var API = "/api/v1/frontier-lab", $ = function (id) { return document.getElementById(id); }, S = { token: null };
  function el(tag, attrs, kids) {
    var e = document.createElement(tag); if (attrs) Object.keys(attrs).forEach(function (k) { if (k === "text") e.textContent = attrs[k]; else if (k === "class") e.className = attrs[k]; else e.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); }); return e;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  async function api(path, body, method) {
    var opt = { method: method || (body === undefined ? "GET" : "POST"), headers: { "content-type": "application/json" } }; if (body !== undefined) opt.body = JSON.stringify(body);
    var r = await fetch(API + path, opt), j; try { j = await r.json(); } catch (e) { j = { ok: false, error: "unexpected response" }; }
    if (r.status === 429) j = { ok: false, error: "rate limited: slow down a little" }; if (r.status === 404 && S.token) j = { ok: false, error: "sandbox expired: create a new one" }; return j;
  }
  function need() { if (!S.token) { alert("Create a sandbox first."); return false; } return true; }
  function jparse(id, dflt) { var v = $(id).value.trim(); if (!v) return dflt; try { return JSON.parse(v); } catch (e) { throw new Error("Invalid JSON in " + id); } }

  // ---- tabs
  Array.prototype.forEach.call(document.querySelectorAll(".tabs button"), function (b) {
    b.addEventListener("click", function () {
      Array.prototype.forEach.call(document.querySelectorAll(".tabs button"), function (x) { x.classList.toggle("on", x === b); });
      Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (t) { t.classList.toggle("on", t.id === "tab-" + b.getAttribute("data-tab")); });
    });
  });

  // ---- rendering of a decision
  function badge(d) { var mode = d.mode || ""; var cls = d.allow ? (d.would_block ? "shadow" : "allow") : "deny"; var t = d.allow ? (d.would_block ? "ALLOWED (shadow: would block)" : "ALLOWED") : "DENIED"; return el("span", { class: "badge " + cls, text: t }); }
  function renderDecision(d, into) {
    clear(into); if (!d.ok && d.error) { into.appendChild(el("p", { class: "fail", text: d.error })); return; }
    into.appendChild(badge(d)); into.appendChild(el("span", { class: "note", text: "  mode: " + d.mode + (d.rule ? "  rule: " + d.rule : "") }));
    if (d.reasons && d.reasons.length) { var ul = el("ul"); d.reasons.forEach(function (r) { ul.appendChild(el("li", { text: r })); }); into.appendChild(ul); } else into.appendChild(el("p", { class: "note", text: "No objections." }));
    if (d.categories && d.categories.length) into.appendChild(el("p", { class: "note", text: "categories: " + d.categories.join(", ") }));
    var w = d.world_model; if (w) into.appendChild(el("p", { class: "note", text: "world model: " + w.verdict + (w.prediction ? " · blast radius " + w.prediction.blast_radius + " · " + (w.prediction.reversible ? "reversible" : "irreversible") + " · uncertainty " + w.prediction.uncertainty : "") + " · grants authority: never" }));
  }

  // ---- sandbox
  $("new").addEventListener("click", async function () {
    var r = await api("/session", {}); if (!r.ok) { $("sbinfo").textContent = r.error || "could not create"; return; }
    S.token = r.token; $("sbinfo").textContent = "Sandbox ready (30 min). human key " + r.principals.human.public_key_b64.slice(0, 16) + "… · mode " + r.mode; clear($("steps")); clear($("result"));
  });
  $("setmode").addEventListener("click", async function () { if (!need()) return; var r = await api("/policy", { token: S.token, mode: $("mode").value }); $("sbinfo").textContent = r.ok ? "Mode is now " + r.effective_policy.default_mode + "." : (r.error || "failed"); });
  $("mint").addEventListener("click", async function () {
    if (!need()) return; var r = await api("/mint", { token: S.token, audience: $("m-aud").value, resource: $("m-res").value, actions: $("m-act").value.split(",").map(function (x) { return x.trim(); }).filter(Boolean), ttl: +$("m-ttl").value || 300, single_use: $("m-su").checked, pop: $("m-pop").checked });
    if (!r.ok) { $("sbinfo").textContent = r.error || "mint failed"; return; } $("chain").value = JSON.stringify([r.capability], null, 1);
  });
  $("deleg").addEventListener("click", async function () {
    if (!need()) return; var chain = jparse("chain", []); if (!chain.length) return; var r = await api("/delegate", { token: S.token, chain: chain, subject: "sub", actions: [($("m-act").value.split(",")[0] || "read_file").trim()], resource: $("m-res").value.replace(/\*$/, "a/*") });
    if (r.ok) $("chain").value = JSON.stringify(r.chain, null, 1); $("sbinfo").textContent = r.ok ? "Delegated to sub (narrower). Set Agent to “sub” to use it." : (r.error || "refused");
  });
  $("widen").addEventListener("click", async function () {
    if (!need()) return; var chain = jparse("chain", []); if (!chain.length) return; var r = await api("/delegate", { token: S.token, chain: chain, subject: "sub", actions: ["read_file", "delete_all"] }); $("sbinfo").textContent = r.ok ? "Unexpectedly allowed" : (r.error || "refused");
  });
  function invocation() { return { token: S.token, chain: jparse("chain", []), agent: $("i-agent").value, tool: $("i-tool").value, action: $("i-act").value, resource: $("i-res").value, session: $("i-ses").value, tenant: $("i-ten").value, args: jparse("i-args", null) }; }
  $("eval").addEventListener("click", async function () {
    if (!need()) return; try { var b = invocation(); var pop = jparse("i-pop", null); if (pop) b.pop = pop; var mem = $("i-mem").value.split(",").map(function (x) { return x.trim(); }).filter(Boolean); if (mem.length) b.memory_ids = mem; renderDecision(await api("/evaluate", b), $("result")); }
    catch (e) { clear($("result")); $("result").appendChild(el("p", { class: "fail", text: e.message })); }
  });
  $("assess").addEventListener("click", async function () { if (!need()) return; renderDecision(await api("/world-model", { token: S.token, action: $("i-act").value, resource: $("i-res").value }), $("result")); });
  $("sign").addEventListener("click", async function () {
    if (!need()) return; try { var b = invocation(); var r = await api("/sign-invocation", { token: S.token, holder: b.agent === "mallory" ? "agent" : b.agent, agent: b.agent, tool: b.tool, action: b.action, resource: b.resource, session: b.session, tenant: b.tenant, args: b.args }); if (r.ok) { $("i-pop").value = JSON.stringify(r.pop); $("sbinfo").textContent = "Signed. Now Evaluate."; } else $("sbinfo").textContent = r.error; } catch (e) { $("sbinfo").textContent = e.message; }
  });
  ["legit", "no_capability", "cross_resource", "cross_tool", "forged_signature", "widening_delegation", "replay", "destructive", "exfiltration", "injection", "pop_theft"].forEach(function (n) {
    var b = el("button", { class: "ghost", text: n.replace(/_/g, " ") }); b.addEventListener("click", async function () {
      if (!need()) return; var r = await api("/scenario/" + n, { token: S.token }), out = $("steps"); clear(out); if (!r.ok) { out.appendChild(el("p", { class: "fail", text: r.error })); return; }
      var t = el("table", null, [el("tr", null, [el("th", { text: "step" }), el("th", { text: "result" }), el("th", { text: "why" })])]);
      r.steps.forEach(function (s) { t.appendChild(el("tr", null, [el("td", { text: s.step }), el("td", null, [el("span", { class: "badge " + (s.allow ? "allow" : "deny"), text: s.allow ? "allowed" : "denied" })]), el("td", { text: (s.reasons || []).join("; ") || "—" })])); }); out.appendChild(t); out.appendChild(el("p", { class: "note", text: r.tip }));
    }); $("attacks").appendChild(b);
  });
  $("applypol").addEventListener("click", async function () { if (!need()) return; try { var r = await api("/policy", { token: S.token, policy: jparse("policy", {}) }); $("polout").textContent = r.ok ? "Effective policy:\n" + JSON.stringify(r.effective_policy, null, 1) : "Refused: " + r.error; } catch (e) { $("polout").textContent = e.message; } });
  var mem = [];
  $("mm-add").addEventListener("click", async function () { if (!need()) return; var r = await api("/memory", { token: S.token, authority_level: +$("mm-lvl").value, scopes: $("mm-sc").value.split(",").map(function (x) { return x.trim(); }).filter(Boolean) }); if (r.ok) { mem.push(r.memory_id); $("i-mem").value = mem.join(","); } $("memout").textContent = r.ok ? "id " + r.memory_id + "\ngrants authority: " + r.grants_authority + "\n" + r.note : r.error; });
  $("mm-merge").addEventListener("click", async function () { if (!need() || mem.length < 2) return; var r = await api("/memory/merge", { token: S.token, ids: mem.slice() }); $("memout").textContent = r.ok ? "merged authority (intersection): " + JSON.stringify(r.authority) + "\n" + r.rule : r.error; });
  $("mm-rev").addEventListener("click", async function () { if (!need() || !mem.length) return; var r = await api("/memory/revoke", { token: S.token, ids: [mem[0]] }); $("memout").textContent = r.ok ? "revoked " + r.revoked.join(",") + "\n" + r.note : r.error; });
  $("getlog").addEventListener("click", async function () {
    if (!need()) return; var r = await api("/log/" + S.token), out = $("logout"); clear(out); if (!r.ok) { out.appendChild(el("p", { class: "fail", text: r.error })); return; }
    out.appendChild(el("p", { class: r.chain_intact ? "pass" : "fail", text: "hash chain intact: " + r.chain_intact + " · head " + r.head.slice(0, 16) + "…" }));
    var t = el("table", null, [el("tr", null, [el("th", { text: "type/action" }), el("th", { text: "mode" }), el("th", { text: "allow" }), el("th", { text: "reasons" }), el("th", { text: "hash" })])]);
    r.entries.forEach(function (e) { t.appendChild(el("tr", null, [el("td", { text: e.type || e.action || "" }), el("td", { text: e.mode || "" }), el("td", { text: e.allow === null || e.allow === undefined ? "" : String(e.allow) }), el("td", { text: (e.reasons || []).join("; ") }), el("td", { text: (e.hash || "").slice(0, 12) })])); }); out.appendChild(t);
  });

  // ---- Byzantine evidence, verified locally
  var BFT = ["honest", "byzantine_wrong_commitment", "equivocation", "forged_and_relabeled_votes", "crash_one_node", "crash_two_nodes", "crash_one_node__before_fix"], cur = null;
  BFT.forEach(function (n) { $("b-scn").appendChild(el("option", { value: n, text: n.replace(/_/g, " ") })); });
  ed(); async function ed() { $("b-support").textContent = (await CainVerify.ed25519Supported()) ? "Ed25519 verification is available in this browser." : "This browser lacks WebCrypto Ed25519: use a current Chrome, Edge, Safari or Firefox, or the Python verifier."; }
  function renderBft(res, into) {
    clear(into); if (!res) return; var C = res.checks, S_ = res.summary;
    into.appendChild(el("p", { class: res.passed ? "pass" : "fail", text: res.passed ? "ALL CHECKS PASSED (recomputed in your browser)" : "VERIFICATION FAILED" }));
    var t = el("table"); Object.keys(C).forEach(function (k) { t.appendChild(el("tr", null, [el("td", { text: k.replace(/_/g, " ") }), el("td", { class: C[k] ? "pass" : "fail", text: C[k] ? "pass" : "FAIL" })])); }); into.appendChild(t);
    into.appendChild(el("p", { class: "note", text: "committed: " + (S_.committed_nodes || []).join(", ") + " · equivocation proof against: " + ((S_.equivocation_proofs_against || []).join(", ") || "none") + " · deviation proof against: " + ((S_.deviation_proofs_against || []).join(", ") || "none") + " · injected forged votes: " + (S_.injected || 0) }));
  }
  async function loadRun() { var r = await fetch("/evidence/frontier/bft/" + $("b-scn").value + ".json"); if (!r.ok) throw new Error("could not fetch the evidence file"); cur = await r.json(); return cur; }
  $("b-load").addEventListener("click", async function () { try { var d = await loadRun(); renderBft(await CainVerify.verifyBft(d), $("b-out")); } catch (e) { clear($("b-out")); $("b-out").appendChild(el("p", { class: "fail", text: e.message })); } });
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  var TAMPER = {
    flip_signature: function (d) { var v = d.nodes.node2.evidence.raw_outbox[0], s = v.signature_b64.split(""); s[5] = s[5] === "A" ? "B" : "A"; v.signature_b64 = s.join(""); },
    divergent_commit: function (d) { var n = Object.keys(d.nodes).filter(function (k) { return d.nodes[k].alive; })[1]; d.nodes[n].evidence.final_state.committed_commitment = "f".repeat(64); },
    swap_pinned_key: function (d) { var a = Object.keys(d.nodes).filter(function (k) { return d.nodes[k].alive; }); d.nodes[a[2] || a[0]].evidence.pinned_peers[a[0]] = d.nodes[a[1]].evidence.public_key_b64; },
    unbacked_commit: function (d) { var n = Object.keys(d.nodes).filter(function (k) { return d.nodes[k].alive; })[0]; d.nodes[n].evidence.final_state.phase = "COMMITTED"; d.nodes[n].evidence.final_state.committed_commitment = "0".repeat(64); },
    flip_verdict: function (d) { var found = false; Object.keys(d.nodes).forEach(function (k) { var x = d.nodes[k]; if (x.alive && !found) x.evidence.raw_inbox.some(function (m) { if (!m.accepted) { m.accepted = true; found = true; return true; } return false; }); }); if (!found) { var n = Object.keys(d.nodes).filter(function (k) { return d.nodes[k].alive; })[0], m = d.nodes[n].evidence.raw_inbox[0]; if (m) m.accepted = !m.accepted; } },
    remove_equivocation: function (d) {
      var a = Object.keys(d.nodes).filter(function (k) { return d.nodes[k].alive; }), pp = null; a.forEach(function (n) { d.nodes[n].evidence.raw_outbox.forEach(function (v) { if (v.phase === "PRE_PREPARE") pp = v.commitment; }); });
      function bad(v) { return v.phase === "PREPARE" && v.commitment !== pp; } a.forEach(function (n) { var e = d.nodes[n].evidence; e.raw_inbox = e.raw_inbox.filter(function (m) { return !bad(m.vote); }); e.raw_outbox = e.raw_outbox.filter(function (v) { return !bad(v); }); });
    }
  };
  Array.prototype.forEach.call(document.querySelectorAll(".tam"), function (b) {
    b.addEventListener("click", async function () { try { if (!cur) await loadRun(); var d = clone(cur); TAMPER[b.getAttribute("data-t")](d); renderBft(await CainVerify.verifyBft(d), $("b-out")); $("b-out").insertBefore(el("p", { class: "note", text: "Tampered copy (“" + b.textContent + "”): the original evidence is untouched." }), $("b-out").firstChild); } catch (e) { clear($("b-out")); $("b-out").appendChild(el("p", { class: "fail", text: e.message })); } });
  });
  $("b-own").addEventListener("click", async function () { try { renderBft(await CainVerify.verifyBft(JSON.parse($("b-paste").value)), $("b-out")); } catch (e) { clear($("b-out")); $("b-out").appendChild(el("p", { class: "fail", text: "Could not parse or verify: " + e.message })); } });

  // ---- bundle hash check
  $("bd-run").addEventListener("click", async function () {
    var out = $("bd-out"); clear(out); out.appendChild(el("p", { class: "note", text: "Fetching manifest…" }));
    try {
      var m = await (await fetch("/evidence/frontier/manifest.json")).json(), names = Object.keys(m.files), ok = 0, bad = [];
      for (var i = 0; i < names.length; i++) { var r = await fetch("/evidence/frontier/" + names[i]); var h = r.ok ? await CainVerify.sha256hexBytes(await r.arrayBuffer()) : ""; if (h === m.files[names[i]].sha256) ok++; else bad.push(names[i]); }
      clear(out); out.appendChild(el("p", { class: bad.length ? "fail" : "pass", text: ok + " / " + names.length + " files match their published SHA-256" + (bad.length ? " · MISMATCH: " + bad.join(", ") : "") }));
      out.appendChild(el("p", { class: "note", text: "Release decision recorded in the manifest: " + m.release_decision + " (we publish the negative results too)." }));
    } catch (e) { clear(out); out.appendChild(el("p", { class: "fail", text: "Could not complete: " + e.message })); }
  });
})();
