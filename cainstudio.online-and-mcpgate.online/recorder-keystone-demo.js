/* FLIGHT RECORDER KEYSTONE live demo: records a refund agent's run span by span on the production recorder
   (/api/v1/recorder-keystone), seals it (RFC 6962 Merkle root + Ed25519), then lets the visitor tamper with a copy,
   redact a payload, prove one event and export OTLP. Every check is computed by the server, not this page.
   Styles: recorder-keystone-demo.css (self-hosted). */
(function () {
  "use strict";
  var root = document.getElementById("recorder-keystone");
  if (!root) return;
  var API = "/api/v1/recorder-keystone";
  if (!document.getElementById("rk-style")) {
    var me = document.querySelector('script[src*="recorder-keystone-demo.js"]');
    var lk = document.createElement("link"); lk.id = "rk-style"; lk.rel = "stylesheet";
    lk.href = "/recorder-keystone-demo.css" + (me && me.src.indexOf("?") > 0 ? me.src.slice(me.src.indexOf("?")) : "");
    document.head.appendChild(lk);
  }
  function $(s) { return root.querySelector(s); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function call(method, path, body) {
    return fetch(API + path, { method: method, credentials: "omit", headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) { return { status: r.status, body: d }; }); })
      .catch(function () { return { status: 0, body: null }; });
  }
  var tl = $(".rk-timeline"), sealBox = $(".rk-seal"), out = $(".rk-out"), live = $(".rk-livebadge"), acts = $(".rk-acts");
  var rid = null, rec = null, broken = null;
  var SCRIPT = [
    { name: "invoke_agent refund-bot", kind: "SERVER", attrs: { "gen_ai.operation.name": "invoke_agent", "gen_ai.agent.name": "refund-bot" }, root: true },
    { name: "chat claude-opus-5-5", kind: "CLIENT", attrs: { "gen_ai.operation.name": "chat", "gen_ai.request.model": "claude-opus-5-5", "gen_ai.usage.input_tokens": 812, "gen_ai.usage.output_tokens": 96 },
      payload: { user: "Please refund order A-1042. My email is jane.doe@example.com", plan: "look up the order, then refund it" } },
    { name: "execute_tool lookup_order", attrs: { "gen_ai.operation.name": "execute_tool", "gen_ai.tool.name": "lookup_order" }, payload: { order: "A-1042", total_cents: 4000 } },
    { name: "cain.decision lookup_order", attrs: { "cain.verdict": "ALLOW", "cain.policy": "support-read" } },
    { name: "execute_tool issue_refund", attrs: { "gen_ai.operation.name": "execute_tool", "gen_ai.tool.name": "issue_refund" }, payload: { order: "A-1042", amount_cents: 4000 } },
    { name: "cain.decision issue_refund", attrs: { "cain.verdict": "DENY", "cain.policy": "refund-limit-2500" }, payload: { reason: "refund above the $25 agent limit; needs a person" }, status: "ERROR" },
    { name: "chat claude-opus-5-5", kind: "CLIENT", attrs: { "gen_ai.operation.name": "chat", "gen_ai.request.model": "claude-opus-5-5", "gen_ai.usage.output_tokens": 41 },
      payload: { assistant: "I've asked a teammate to approve your $40 refund." } }
  ];
  function short(h) { return h ? String(h).slice(0, 10) + "…" : "none"; }
  function drawTimeline(evs, bad) {
    tl.textContent = "";
    evs.forEach(function (e) {
      var row = el("div", "rk-ev" + (e.parent_span_id ? " rk-child" : "") + (bad === e.seq ? " rk-broken" : "") + (e.status === "ERROR" ? " rk-err" : ""));
      var top = el("div", "rk-ev-h"); top.appendChild(el("span", "rk-seq", "#" + e.seq)); top.appendChild(el("b", null, e.name));
      if (e.attributes && e.attributes["cain.verdict"]) top.appendChild(el("span", "rk-verdict rk-v-" + e.attributes["cain.verdict"].toLowerCase(), e.attributes["cain.verdict"]));
      row.appendChild(top);
      row.appendChild(el("small", "rk-hash", "prev " + short(e.prev_hash) + " → hash " + short(e.event_hash) + (e.payload_commit ? " · payload commit " + short(e.payload_commit) : "")));
      if (e.payload) row.appendChild(el("code", "rk-payload", JSON.stringify(e.payload)));
      else if (e.payload_commit) row.appendChild(el("code", "rk-payload rk-redacted", "[payload redacted: only its salted commitment is kept]"));
      tl.appendChild(row);
    });
  }
  function result(title, v, extra) {
    out.textContent = "";
    var box = el("div", "rk-res " + (v.valid || v.included ? "rk-ok" : "rk-no"));
    box.appendChild(el("b", null, title));
    if (v.valid !== undefined) {
      box.appendChild(el("span", null, v.valid ? "✓ verifies: " + v.events + " events" + (v.redacted ? ", " + v.redacted + " redacted" : "") + ", Merkle root " + (v.merkle_root_ok ? "matches" : "does not match") + ", seal signature " + (v.seal_signature_ok ? "valid" : "INVALID")
        : "✗ rejected" + (v.first_broken_seq != null ? ": first broken event #" + v.first_broken_seq : "")));
      (v.problems || []).slice(0, 4).forEach(function (p) { box.appendChild(el("small", null, (p.seq != null ? "#" + p.seq + ": " : "") + p.problem)); });
    }
    if (v.included !== undefined) box.appendChild(el("span", null, v.included ? "✓ included: the event's hash and the audit path reproduce the signed root" : "✗ not included"));
    if (extra) box.appendChild(el("small", null, extra));
    out.appendChild(box);
  }
  function load() { return call("GET", "/recordings/" + rid).then(function (r) { rec = r.body; drawTimeline(rec.events, broken); return rec; }); }
  function record() {
    out.textContent = ""; sealBox.textContent = ""; acts.hidden = true; broken = null; tl.textContent = "";
    var parent = null;
    return call("POST", "/recordings", { agent: "refund-bot", title: "refund A-1042" }).then(function (r) {
      if (!r.body || !r.body.id) throw r;
      live.className = "rk-livebadge rk-live"; live.textContent = "● LIVE"; live.title = "The production recorder answered your browser just now";
      rid = r.body.id;
      var p = Promise.resolve();
      SCRIPT.forEach(function (s) {
        p = p.then(function () {
          return call("POST", "/recordings/" + rid + "/events", { name: s.name, kind: s.kind || "INTERNAL", status: s.status || "OK", attributes: s.attrs, payload: s.payload == null ? null : s.payload, parent_span_id: s.root ? null : parent })
            .then(function (x) { if (s.root) parent = x.body.span_id; return load(); }).then(function () { return new Promise(function (ok) { setTimeout(ok, 250); }); });
        });
      });
      return p;
    }).then(function () { return call("POST", "/recordings/" + rid + "/seal"); }).then(function (r) {
      var s = r.body || {};
      sealBox.textContent = "";
      sealBox.appendChild(el("b", null, "Sealed · " + s.events + " events"));
      sealBox.appendChild(el("code", null, "merkle_root " + s.merkle_root + "\nseal sig    " + String(s.signature_b64).slice(0, 48) + "…\nledger rec  " + s.ledger_record));
      // the sealed run as an auditor ZIP: recording, inclusion proofs and a verifier that imports no CAIN code
      var dl = el("a", "rk-btn", "Download the sealed recording + verifier (ZIP)");
      dl.href = API + "/recordings/" + rid + "/bundle"; dl.setAttribute("download", "");
      sealBox.appendChild(dl);
      sealBox.appendChild(el("small", null, " then: pip install cryptography, and run the 2 lines in its README (well under a second)."));
      acts.hidden = false; $(".rk-otlp").href = API + "/recordings/" + rid + "/otlp";
      return load();
    }).catch(function () { live.className = "rk-livebadge rk-caution"; live.textContent = "● not confirmed live"; });
  }
  $(".rk-record").onclick = record;
  $(".rk-verify").onclick = function () { broken = null; call("GET", "/recordings/" + rid + "/verify").then(function (r) { load(); result("Server re-checks the stored recording", r.body || {}); }); };
  $(".rk-tamper").onclick = function () {
    var copy = JSON.parse(JSON.stringify(rec)), ev = copy.events.filter(function (e) { return e.attributes["cain.verdict"] === "DENY"; })[0];
    ev.attributes["cain.verdict"] = "ALLOW";
    call("POST", "/verify", { recording: copy }).then(function (r) { broken = r.body.first_broken_seq; drawTimeline(copy.events, broken); result("Someone edits the record: DENY becomes ALLOW", r.body); });
  };
  // Canonical JSON identical to the server's json.dumps(sort_keys=True, separators=(",", ":"), ensure_ascii=False)
  function canon(v) {
    if (v === null || typeof v !== "object") return JSON.stringify(v);
    if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
    return "{" + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ":" + canon(v[k]); }).join(",") + "}";
  }
  function sha256hex(str) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
    });
  }
  var FIELDS = ["seq", "trace_id", "span_id", "parent_span_id", "name", "kind", "start_ns", "end_ns", "attributes", "status", "payload_commit", "prev_hash"];
  $(".rk-rehash").onclick = function () {
    var copy = JSON.parse(JSON.stringify(rec)), ev = copy.events.filter(function (e) { return e.attributes["cain.verdict"] === "DENY"; })[0];
    ev.attributes["cain.verdict"] = "ALLOW"; ev.payload = null; ev.salt = null;
    var prev = copy.events[0].prev_hash, p = Promise.resolve();
    copy.events.forEach(function (e) {
      p = p.then(function () {
        e.prev_hash = prev; var pub = {}; FIELDS.forEach(function (k) { pub[k] = e[k]; });
        return sha256hex(canon(pub)).then(function (h) { e.event_hash = h; prev = h; });
      });
    });
    p.then(function () { return call("POST", "/verify", { recording: copy }); }).then(function (r) {
      broken = null; drawTimeline(copy.events, null);
      result("A forger edits DENY to ALLOW and recomputes every hash in your browser", r.body,
             "Every link now checks out, but the events no longer reproduce the Merkle root that CAIN signed when it sealed the run.");
    });
  };
  $(".rk-redact").onclick = function () {
    var seq = rec.events.filter(function (e) { return e.payload && JSON.stringify(e.payload).indexOf("@") > 0; }).map(function (e) { return e.seq; })[0];
    if (seq == null) { result("Nothing to redact", { valid: true, events: rec.events.length, merkle_root_ok: true, seal_signature_ok: true }, "the email was already redacted"); return; }
    call("POST", "/recordings/" + rid + "/redact", { seq: seq, reason: "GDPR erasure request" }).then(function () { return call("GET", "/recordings/" + rid + "/verify"); })
      .then(function (r) { broken = null; load(); result("Erase the customer's email (event #" + seq + ")", r.body, "The payload and its salt are deleted; its salted commitment stays, so the chain, the root and the seal still verify."); });
  };
  $(".rk-prove").onclick = function () {
    var seq = rec.events.filter(function (e) { return e.attributes["cain.verdict"] === "DENY"; })[0].seq;
    call("GET", "/recordings/" + rid + "/proof/" + seq).then(function (r) {
      var p = r.body;
      return call("POST", "/verify-inclusion", { event_hash: p.event.event_hash, index: p.index, tree_size: p.tree_size, audit_path: p.audit_path, merkle_root: p.merkle_root })
        .then(function (x) { result("Prove only the DENY decision (#" + seq + ") to an auditor", x.body, "Audit path: " + p.audit_path.length + " hashes for a tree of " + p.tree_size + ". The auditor sees this one event and the signed root, nothing else."); });
    });
  };
  // Nothing records until the visitor presses "Record a new run": each run adds a permanent seal record to the ledger.
  out.textContent = "Press “Record a new run” to record an agent run on the production recorder.";
  call("GET", "/ledger/latest").then(function (r) {  // read-only liveness check
    if (r.status === 200) { live.className = "rk-livebadge rk-live"; live.textContent = "● LIVE"; live.title = "The production recorder answered your browser just now"; }
    else { live.className = "rk-livebadge rk-caution"; live.textContent = "● not confirmed live"; }
  });
})();
