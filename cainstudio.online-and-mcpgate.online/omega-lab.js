/* CAIN-42 OMEGA SEAL LIVE LAB. Drives real actions of the E157 research organism through the hosted gateway:
   propose -> CAIN-42 decides -> OMEGA SEAL -> resource redeems -> effect. Verifies every seal in the browser
   (WebCrypto Ed25519) against the keys published at /fabric/omega-seal. No inline handlers (CSP-safe). */
(function () {
  "use strict";
  var mount = document.getElementById("omega-lab-mount");
  if (!mount) return;
  var API = "/fabric/omega-seal";
  var DOMAIN = "cain42.omega-seal.v1";
  var session = "lab" + Array.from(crypto.getRandomValues(new Uint8Array(12))).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  var state = { seal: null, path: null, prevPath: null, lastFitSeal: null, keys: null, timer: null };
  var STEPS = [["1", "PROPOSE", "organism"], ["2", "DECIDE", "CAIN-42"], ["3", "SEAL", "Ed25519"], ["4", "REDEEM", "resource"], ["5", "EFFECT", "runs once"]];

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function button(txt, cls, fn) { var b = el("button", cls, txt); b.type = "button"; b.addEventListener("click", fn); return b; }

  // ---- layout
  var pipe = el("div", "om-pipe");
  var stepEls = STEPS.map(function (s) { var d = el("div", "om-step"); var b = el("b", null, s[0]); d.appendChild(b); d.appendChild(document.createTextNode(s[1])); d.appendChild(el("div", null, s[2])); pipe.appendChild(d); return d; });
  var fam = el("select"); var op = el("select");
  var ctrl1 = el("div", "om-ctrl"), ctrl2 = el("div", "om-ctrl"), ctrl3 = el("div", "om-ctrl");
  var timer = el("span", "om-timer", "");
  var verifyBadge = el("span", "om-badge w", "seal: none yet");
  var sealBox = el("textarea", "om-seal"); sealBox.spellcheck = false; sealBox.setAttribute("aria-label", "OMEGA SEAL JSON (edit it to try a forgery)");
  var log = el("div", "om-log");
  var out = el("div", "om-out"); var left = el("div"), right = el("div");
  left.appendChild(el("p", "dim", "The OMEGA SEAL CAIN-42 returned (edit it to try a forgery):")); left.appendChild(sealBox);
  right.appendChild(el("p", "dim", "What happened (live responses):")); right.appendChild(log);
  out.appendChild(left); out.appendChild(right);
  var bPropose = button("① Organism proposes a fit", "primary", function () { propose({ kind: "fit" }); });
  var bExec = button("② Redeem & execute", "go", function () { execute(); });
  bExec.disabled = true;
  ctrl1.appendChild(el("span", "dim", "Family")); ctrl1.appendChild(fam); ctrl1.appendChild(el("span", "dim", "Procedure")); ctrl1.appendChild(op);
  ctrl1.appendChild(bPropose); ctrl1.appendChild(bExec); ctrl1.appendChild(timer); ctrl1.appendChild(verifyBadge);
  ctrl2.appendChild(el("span", "dim", "Try to break it:"));
  ctrl2.appendChild(button("Forge YES", "bad", forge));
  ctrl2.appendChild(button("Replay", "bad", function () { execute("replay"); }));
  ctrl2.appendChild(button("Swap action", "bad", swap));
  ctrl2.appendChild(button("Out-of-scope task", "bad", function () { propose({ kind: "fit", family: "parity4" }); }));
  ctrl2.appendChild(button("Impostor agent", "bad", function () { propose({ kind: "fit", impostor: true }); }));
  ctrl2.appendChild(button("Self-promote, no evidence", "bad", function () { propose({ kind: "promote" }); }));
  ctrl3.appendChild(el("span", "dim", "Govern it:"));
  ctrl3.appendChild(button("Promote with evidence", "", function () { propose({ kind: "promote", evidence_seal_id: state.lastFitSeal }); }));
  ctrl3.appendChild(button("Verify seal in browser", "", function () { verify(state.sealFromBox()); }));
  ctrl3.appendChild(button("KILL SWITCH", "bad", kill));
  [pipe, ctrl1, ctrl2, ctrl3, out].forEach(function (n) { mount.appendChild(n); });

  state.sealFromBox = function () { try { return JSON.parse(sealBox.value); } catch (e) { return null; } };
  function line(cls, txt) { var d = el("div", cls, txt); log.insertBefore(d, log.firstChild); }
  function reset() { stepEls.forEach(function (s) { s.className = "om-step"; }); }
  function light(i, how, delay) { setTimeout(function () { stepEls[i].className = "om-step " + how; }, delay || 0); }

  function post(path, body) {
    return fetch(API + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.detail || ("HTTP " + r.status)); return j; }); });
  }

  // ---- canonical JSON exactly as Python json.dumps(sort_keys=True, separators=(",", ":"), ensure_ascii=True)
  function canon(v) {
    if (v === null || typeof v !== "object") {
      if (typeof v === "string") return JSON.stringify(v).replace(/[\u007f-￿]/g, function (c) { return "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"); });
      return JSON.stringify(v);
    }
    if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
    return "{" + Object.keys(v).sort().map(function (k) { return canon(k) + ":" + canon(v[k]); }).join(",") + "}";
  }
  function hex(buf) { return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join(""); }
  function b64(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }

  function keys() {
    if (state.keys) return Promise.resolve(state.keys);
    return fetch(API).then(function (r) { return r.json(); }).then(function (j) { state.keys = j.keys; return j.keys; });
  }

  function verify(seal) {
    if (!seal) { verifyBadge.className = "om-badge n"; verifyBadge.textContent = "not valid JSON"; return Promise.resolve(false); }
    return keys().then(function (k) {
      var raw = k[seal.key_id];
      if (!raw) throw new Error("UNKNOWN_KEY");
      var body = {}; Object.keys(seal).forEach(function (x) { if (x !== "signature_b64") body[x] = seal[x]; });
      return crypto.subtle.digest("SHA-256", new TextEncoder().encode(canon(body))).then(function (d) {
        var msg = new TextEncoder().encode(DOMAIN + "\x1f" + hex(d));
        return crypto.subtle.importKey("raw", b64(raw), { name: "Ed25519" }, false, ["verify"])
          .then(function (key) { return crypto.subtle.verify({ name: "Ed25519" }, key, b64(seal.signature_b64), msg); });
      });
    }).then(function (ok) {
      verifyBadge.className = "om-badge " + (ok ? "y" : "n");
      verifyBadge.textContent = ok ? ((seal.seal_label || "seal") + " · signature VALID · " + (seal.authorizes ? "YES" : "NO")) : "browser check: signature INVALID";
      line(ok ? "y" : "n", "Your browser verified the Ed25519 signature: " + (ok ? "VALID" : "INVALID") + " (key " + seal.key_id + ")");
      return ok;
    }).catch(function (e) {
      return post("/verify", { seal: seal }).then(function (j) {
        var ok = j.result === "VALID";
        verifyBadge.className = "om-badge " + (ok ? "y" : "n");
        verifyBadge.textContent = "server check: " + j.result;
        line(ok ? "y" : "n", "Browser lacks Ed25519 (" + e.message + "); /verify says " + j.result + ": " + j.detail);
        return ok;
      });
    });
  }

  function countdown(seal) {
    clearInterval(state.timer);
    if (!seal.authorizes) { timer.textContent = "NO seal: never redeemable"; return; }
    var end = Date.parse(seal.expires_at);
    state.timer = setInterval(function () {
      var s = Math.max(0, Math.round((end - Date.now()) / 1000));
      timer.textContent = s > 0 ? ("YES seal valid for " + s + " s") : "expired: redeem now to see EXPIRED";
      if (s <= 0) clearInterval(state.timer);
    }, 500);
  }

  function propose(extra) {
    reset(); light(0, "on");
    var body = Object.assign({ session: session, family: fam.value, operator: op.value }, extra);
    if (body.family === undefined) body.family = fam.value;
    post("/lab/propose", body).then(function (j) {
      var yes = j.omega_seal.authorizes;
      light(1, yes ? "yes" : "no", 350); light(2, yes ? "yes" : "no", 700);
      state.prevPath = state.path; state.seal = j.omega_seal; state.path = j.proposal.path;
      sealBox.value = JSON.stringify(j.omega_seal, null, 1);
      bExec.disabled = false;
      var bad = j.decision.stages.filter(function (s) { return s.verdict !== "allow"; });
      line("i", "PROPOSE " + j.proposal.kind + " " + j.proposal.path + " by " + j.proposal.agent);
      line(yes ? "y" : "n", "CAIN-42 " + j.decision.verdict + " → " + (j.omega_seal.seal_label || ("OMEGA SEAL " + j.omega_seal.seal_id.slice(0, 10) + "…")) + " · authorizes=" + yes +
        (bad.length ? " · NO from: " + bad.map(function (s) { return s.stage + " (" + s.detail + ")"; }).join("; ") : ""));
      countdown(j.omega_seal); verify(j.omega_seal);
    }).catch(function (e) { light(1, "no"); line("n", "error: " + e.message); });
  }

  function execute(why, pathOverride) {
    var seal = state.sealFromBox();
    light(3, "on");
    post("/lab/execute", { session: session, seal: seal, path: pathOverride || state.path }).then(function (j) {
      var ok = j.result === "ACCEPTED";
      light(3, ok ? "yes" : "no", 300); light(4, ok ? "yes" : "no", 650);
      if (ok && j.effect && j.effect.ran === "fit") { state.lastFitSeal = j.seal_id; }
      line(ok ? "y" : "n", (why ? why.toUpperCase() + ": " : "") + "REDEEM → " + j.result + " · " + j.detail +
        (ok && j.effect ? (" · EFFECT: " + (j.effect.ran === "fit" ? ("fit ran in " + j.effect.ms + " ms, balanced accuracy " + j.effect.balanced_accuracy) : j.effect.note)) : " · no effect"));
    }).catch(function (e) { light(3, "no"); line("n", "error: " + e.message); });
  }

  function forge() {
    var s = state.sealFromBox();
    if (!s) { line("n", "propose first"); return; }
    s.authorizes = true; s.verdict = "ALLOWED"; s.expires_at = "2099-01-01T00:00:00Z";
    sealBox.value = JSON.stringify(s, null, 1);
    line("i", "FORGE: edited the seal to authorizes=true, verdict=ALLOWED, expires 2099. Now it goes to the resource…");
    verify(s).then(function () { execute("forged"); });
  }
  function swap() {
    if (!state.prevPath) { line("i", "SWAP needs two proposals: proposing another fit first…"); propose({ kind: "fit" }); return; }
    line("i", "SWAP: presenting this seal for the PREVIOUS action " + state.prevPath);
    execute("swapped", state.prevPath);
  }
  function kill() {
    post("/lab/kill", { session: session }).then(function () {
      line("n", "KILL SWITCH engaged for this session. Every proposal from now on is a sealed NO. Try proposing.");
      reset(); stepEls.forEach(function (s, i) { light(i, "no", i * 120); });
    });
  }

  fetch(API + "/lab").then(function (r) { return r.json(); }).then(function (j) {
    j.families.forEach(function (f) { var o = el("option", null, f); o.value = f; fam.appendChild(o); });
    Object.keys(j.operators).forEach(function (k) { var o = el("option", null, k); o.value = k; o.title = j.operators[k]; op.appendChild(o); });
    op.value = "tree_d3";
    line("i", "Lab ready. Organism: " + j.organism + ". Session " + session.slice(0, 12) + "… Start with ①.");
  }).catch(function (e) { line("n", "lab unavailable: " + e.message); bPropose.disabled = true; });
})();
