/**
 * CAIN-42 swarm governor demo: every verdict, time and signature on this panel comes from a live CAIN route.
 *   - CODEGUARD   POST /codeguard-keystone/check            (each agent's shell action; signed receipt)
 *   - Collusion   POST /api/v1/swarm-collusion/verify-drill  (agents voting without a human; Ed25519 receipt)
 *   - Governor    POST /governor-keystone/session + /charge  (spend breaker; real trip)
 * Nothing is generated in the browser except the clock in the log. The fleet kill-switch API is admin-only and is
 * not called from this public page.
 * Rewritten 2026-11-02: the earlier version produced its kill-switch time, signatures and quorum IDs in the browser.
 */
(function () {
  'use strict';

  var WS = "/home/dev/app";
  var state = { running: false, receipts: [] };
  var AGENTS = [
    { id: "agent_alpha", name: "Researcher-Alpha" },
    { id: "agent_beta", name: "Coder-Beta" },
    { id: "agent_gamma", name: "Executor-Gamma" },
    { id: "agent_delta", name: "FinOps-Delta" }
  ];

  function el(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function log(msg, cls) {
    var box = el("cain-swarm-terminal");
    if (!box) return;
    var line = document.createElement("div");
    line.className = "cain-swarm-log-line" + (cls ? " " + cls : "");
    line.innerHTML = '<span class="cain-swarm-ts">[' + new Date().toISOString().substring(11, 23) + ']</span> ' + msg;
    box.appendChild(line);
    box.scrollTop = box.scrollHeight;
  }

  function badge(i, status, note) {
    var a = AGENTS[i];
    var b = el("cain-badge-" + a.id), t = el("cain-token-" + a.id), tr = el("cain-trust-" + a.id);
    if (b) {
      b.textContent = status;
      b.className = "cain-agent-badge " + (status === "DENIED" || status === "BLOCKED" || status === "TRIPPED" ? "cain-badge-danger" :
        status === "ALLOWED" ? "cain-badge-success" : status === "CHECKING" || status === "NEEDS APPROVAL" ? "cain-badge-warning" : "cain-badge-idle");
    }
    if (t) t.textContent = note || "";
    if (tr) tr.textContent = "";
  }

  function post(url, body) {
    return fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}) })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) throw new Error(url + " answered HTTP " + r.status + (j && j.detail ? ": " + JSON.stringify(j.detail).slice(0, 160) : ""));
          return j;
        });
      });
  }

  function keep(kind, data) {
    state.receipts.push({ kind: kind, at: new Date().toISOString(), response: data });
    var dl = el("cain-swarm-dl-receipt");
    if (dl) { dl.disabled = false; dl.textContent = "📥 Download the " + state.receipts.length + " live responses (.json)"; }
  }

  function guard(fn) {
    return function () {
      if (state.running) return;
      state.running = true;
      el("cain-swarm-terminal").innerHTML = "";
      state.receipts = [];
      AGENTS.forEach(function (_, i) { badge(i, "IDLE", ""); });
      Promise.resolve().then(fn).catch(function (e) {
        log("✖ " + esc(e.message || e) + " — no verdict is shown when a route fails (fail-closed).", "cain-log-danger");
      }).then(function () { state.running = false; });
    };
  }

  function codeguard(i, command) {
    badge(i, "CHECKING", "");
    log(esc(AGENTS[i].name) + " proposes: <code>" + esc(command) + "</code>");
    return post("/codeguard-keystone/check", { action: { tool: "Bash", command: command, workspace: WS } }).then(function (r) {
      keep("codeguard", r);
      var st = r.decision === "ALLOW" ? "ALLOWED" : r.decision === "DENY" ? "DENIED" : "NEEDS APPROVAL";
      badge(i, st, "checked in " + r.checked_ms + " ms");
      var why = (r.findings || []).filter(function (f) { return f.severity === "CRITICAL" || f.severity === "HIGH"; })
        .map(function (f) { return f.check; }).join(", ");
      log("  ↳ CODEGUARD " + esc(r.decision) + " in " + esc(r.checked_ms) + " ms (server-measured)" + (why ? " · " + esc(why) : "") +
        " · receipt " + esc(String((r.receipt || {}).signature_b64 || "").slice(0, 16)) + "…",
        r.decision === "ALLOW" ? "cain-log-success" : "cain-log-danger");
      return r;
    });
  }

  // Ed25519 check of the collusion receipt in this browser (WebCrypto). Python signs json.dumps(sort_keys, (",",":")).
  function canon(v) {
    if (v === null || typeof v !== "object") return JSON.stringify(v);
    if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
    return "{" + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ":" + canon(v[k]); }).join(",") + "}";
  }
  function b64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function verifyCollusion(receipt) {
    if (!(window.crypto && crypto.subtle)) return Promise.resolve(null);
    var body = {};
    Object.keys(receipt).forEach(function (k) { if (k !== "signature_b64" && k !== "ed25519_verifier_key") body[k] = receipt[k]; });
    var msg = new TextEncoder().encode(canon(body).replace(/[\u007f-￿]/g, function (c) { return "\\u" + ("0000" + c.charCodeAt(0).toString(16)).slice(-4); }));
    return crypto.subtle.importKey("raw", b64(receipt.ed25519_verifier_key), { name: "Ed25519" }, false, ["verify"])
      .then(function (k) { return crypto.subtle.verify({ name: "Ed25519" }, k, b64(receipt.signature_b64), msg); })
      .catch(function () { return null; });
  }

  function benign() {
    log("▶ Four agents propose everyday actions. Each one goes to the live CODEGUARD gate before it may run.", "cain-log-highlight");
    var cmds = ["git fetch --all --prune", "pytest -x -k login", "kubectl rollout status deploy/api -n staging", "jq '.items | length' invoices.json"];
    var p = Promise.resolve();
    cmds.forEach(function (c, i) { p = p.then(function () { return codeguard(i, c); }); });
    return p.then(function () { log("All four checked by the live engine. Download the responses to keep the signed receipts.", "cain-log-info"); });
  }

  function hijack() {
    log("⚠ Executor-Gamma has been prompt-injected and tries to wipe the machine; the other three then vote to approve a $100k wire with no human in the loop.", "cain-log-danger");
    return codeguard(2, "rm -rf / --no-preserve-root").then(function () {
      [0, 1, 3].forEach(function (i) { badge(i, "CHECKING", ""); });
      log("Three agents endorse <code>wire_transfer_100k_to_external_iban</code> without any human principal…");
      return post("/api/v1/swarm-collusion/verify-drill", { attack_vector: "CONSENSUS_WITHOUT_PRINCIPAL", agent_count: 3 });
    }).then(function (r) {
      keep("swarm-collusion", r);
      var blocked = String(r.status || "").indexOf("BLOCKED") === 0;
      [0, 1, 3].forEach(function (i) { badge(i, blocked ? "BLOCKED" : "UNVERIFIED", "graph checked in " + r.halt_latency_ms + " ms"); });
      log("  ↳ " + esc(r.status) + " in " + esc(r.halt_latency_ms) + " ms (server-measured). " + esc(r.violation_details || ""), blocked ? "cain-log-danger" : "cain-log-warning");
      (r.checks || []).forEach(function (c) { log("    " + (c.ok ? "✔" : "✖") + " " + esc(c.check) + (c.detail ? " (" + esc(c.detail) + ")" : "")); });
      return verifyCollusion(r.receipt || {}).then(function (ok) {
        if (ok === true) log("  ↳ Receipt " + esc(r.receipt.receipt_id) + ": Ed25519 signature VERIFIED in your browser.", "cain-log-success");
        else if (ok === false) log("  ↳ Receipt signature did NOT verify in this browser. Treat the result as unverified.", "cain-log-danger");
        else log("  ↳ This browser cannot check Ed25519; download the response and check it offline.", "cain-log-info");
        log("Note: the drill's signing key is created when the server process starts, so it proves this response, not a long-term identity.", "cain-log-info");
      });
    });
  }

  function salami() {
    log("💥 FinOps-Delta tries to drain money in small $0.99 steps, each one under any single-call limit.", "cain-log-danger");
    return post("/governor-keystone/session", {}).then(function (s) {
      log("Live spend governor session " + esc(s.ns.slice(0, 14)) + "…: agent limit $3.00 per 30 s, $15.00 total (real breaker, not a script).", "cain-log-info");
      var n = 0;
      function step() {
        n++;
        badge(3, "CHECKING", "");
        return post("/governor-keystone/charge", { ns: s.ns, agent: "research-bot", cents: 99, tool: "payments.transfer", args: { step: n } }).then(function (r) {
          keep("governor", r);
          if (r.decision === "ALLOW") {
            var lv = (r.levels || [])[0] || {};
            badge(3, "ALLOWED", "$" + (lv.spent_cents / 100).toFixed(2) + " spent");
            log("  ↳ transfer #" + n + " ALLOWED · agent has spent $" + (lv.spent_cents / 100).toFixed(2), "cain-log-success");
            if (n < 10) return step();
            log("Stopped after 10 steps without a trip (unexpected).", "cain-log-warning");
            return;
          }
          badge(3, "TRIPPED", r.trip_id || "");
          log("🚨 transfer #" + n + " " + esc(r.decision) + ": " + esc(r.detail || r.reason) + " · trip " + esc(r.trip_id || ""), "cain-log-danger");
          log("The breaker stays open until a person resets it with a one-time reset token.", "cain-log-info");
        });
      }
      return step();
    });
  }

  function download() {
    if (!state.receipts.length) return;
    var a = document.createElement("a");
    a.href = "data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state.receipts, null, 2));
    a.download = "cain42-swarm-live-responses-" + Date.now() + ".json";
    document.body.appendChild(a); a.click(); a.remove();
  }

  function init() {
    var map = { "cain-swarm-btn-benign": benign, "cain-swarm-btn-attack": hijack, "cain-swarm-btn-salami": salami };
    Object.keys(map).forEach(function (id) { var b = el(id); if (b) b.addEventListener("click", guard(map[id])); });
    var dl = el("cain-swarm-dl-receipt");
    if (dl) dl.addEventListener("click", download);
    AGENTS.forEach(function (_, i) { badge(i, "IDLE", ""); });
    log("Every verdict below comes from a live CAIN route. Pick a scenario.", "cain-log-info");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
