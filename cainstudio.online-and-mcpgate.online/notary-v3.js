/* AUTHORITY NOTARY v3 — homepage demo. Every button calls a real route in platform-gateway/routers/notary_v3.py,
   which calls cain/notary. No verdict on this page is produced in the browser or hard-coded here. */
(function () {
  "use strict";
  var root = document.getElementById("notary-v3");
  if (!root) return;

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s).replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; });
  };
  var cached = null;

  function setOut(html) { var o = $("n3-out"); if (o) o.innerHTML = html; }

  function verdictHtml(label, status, reasons, detail) {
    var good = status === "AUTHORIZED" || status === "NARROWED";
    var cls = good ? "n3-ok" : "n3-no";
    return '<div class="n3-verdict">' +
      '<span class="' + cls + '">' + esc(status) + "</span>" +
      '<span class="n3-vlabel">' + esc(label) + "</span></div>" +
      (reasons && reasons.length
        ? '<pre class="n3-pre">' + esc(reasons.join("\n")) + "</pre>"
        : '<pre class="n3-pre">' + esc(JSON.stringify(detail || {}, null, 2)) + "</pre>");
  }

  function busy(on) {
    ["n3-auth", "n3-widen", "n3-tamper"].forEach(function (id) {
      var b = $(id); if (b) b.disabled = !!on;
    });
  }

  async function inputs() {
    if (cached) return cached;
    var r = await fetch("/notary/v3/evidence/layers");
    var d = await r.json();
    cached = (d.extras || {}).inputs || {};
    return cached;
  }

  async function post(url, body) {
    var r = await fetch(url, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body)
    });
    var d = await r.json();
    if (!r.ok) throw new Error(typeof d.detail === "string" ? d.detail : JSON.stringify(d.detail));
    return d;
  }

  function stackBody(i, overrideEffect) {
    return {
      chain: i.delegation_chain,
      pinned_root_keys: [i.delegation_chain[0].public_key_b64],
      requested_action: { tool: "transfer_funds", audience: "treasury-api" },
      at_time: "2026-11-10T12:00:00Z",
      context: { tool: "transfer_funds", principal: { trust: "verified" }, amount_usd: 250,
                 tool_args: "payee=ACME-001" },
      history: [{ scope: "billing", facts: { event: "account_read" } }],
      tenant: "acme-treasury",
      state: i.state_chain,
      mandate: i.mandate,
      proposal: i.proposal,
      effect: overrideEffect || i.effect,
      prior_effects: []
    };
  }

  async function runAuthorized() {
    busy(true); setOut('<p class="n3-mu">verifying all supplied layers…</p>');
    try {
      var i = await inputs();
      var d = await post("/notary/v3/stack/verify", stackBody(i));
      var per = d.layers.map(function (l) {
        return '<span class="n3-chip ' + (l.ok ? "n3-chip-ok" : "n3-chip-no") + '">' +
          esc(l.layer) + " · " + esc(l.status) + "</span>";
      }).join("");
      setOut('<div class="n3-chips">' + per + "</div>" +
        verdictHtml("composed (strictest layer wins)", d.composed.status, d.composed.reasons, d.composed.detail));
    } catch (e) { setOut('<p class="n3-no">' + esc(e.message) + "</p>"); }
    busy(false);
  }

  async function runWidened() {
    busy(true); setOut('<p class="n3-mu">settling an effect that widens past the mandate…</p>');
    try {
      var i = await inputs();
      var bad = JSON.parse(JSON.stringify(i.effect));
      bad.amount_minor = 90000;
      bad.params.payee = "EVIL-9";
      bad.params.amount_minor = 90000;
      bad.settlement.amount_minor = 90000;
      var d = await post("/notary/v3/intent-effect/verify",
        { mandate: i.mandate, proposal: i.proposal, effect: bad, at: "2026-11-10T12:00:00Z" });
      setOut(verdictHtml("L4 intent↔effect, widened effect", d.verdict.status, d.verdict.reasons, d.verdict.detail));
    } catch (e) { setOut('<p class="n3-no">' + esc(e.message) + "</p>"); }
    busy(false);
  }

  async function runTampered() {
    busy(true); setOut('<p class="n3-mu">verifying a chain with one capability widened to admin:*…</p>');
    try {
      var i = await inputs();
      var chain = JSON.parse(JSON.stringify(i.delegation_chain));
      chain[1].capabilities = ["transfer_funds:invoke", "admin:*"];
      var d = await post("/notary/v3/delegation/verify", {
        chain: chain, pinned_root_keys: [chain[0].public_key_b64], at_time: "2026-11-10T12:00:00Z"
      });
      setOut(verdictHtml("L1 delegation, widened capability", d.verdict.status, d.verdict.reasons, d.verdict.detail));
    } catch (e) { setOut('<p class="n3-no">' + esc(e.message) + "</p>"); }
    busy(false);
  }

  async function loadStatus() {
    var host = $("n3-layers");
    if (!host) return;
    try {
      var r = await fetch("/notary/v3/status");
      var d = await r.json();
      host.innerHTML = d.layers.map(function (l) {
        return '<li class="n3-layer"><span class="n3-lid">' + esc(l.id) + "</span>" +
          '<span class="n3-lname">' + esc(l.name) + "</span>" +
          '<span class="n3-lq">' + esc(l.question) + "</span></li>";
      }).join("");
      var p = $("n3-proof");
      if (p) {
        p.textContent = d.proof.all_proved
          ? "L2: " + d.proof.theorems.length + "/" + d.proof.theorems.length +
            " theorems proved with Z3. Lean 4 equivalence: pending."
          : "L2: a theorem did not prove — do not rely on this build.";
      }
    } catch (e) {
      host.innerHTML = '<li class="n3-no">status unavailable: ' + esc(e.message) + "</li>";
    }
  }

  var a = $("n3-auth"); if (a) a.addEventListener("click", runAuthorized);
  var w = $("n3-widen"); if (w) w.addEventListener("click", runWidened);
  var t = $("n3-tamper"); if (t) t.addEventListener("click", runTampered);
  loadStatus();
})();
