/* CAIN-42 AGI–RSI portal extension: OMEGA SEAL panels (owner: OMEGA SEAL session, 2026-11-23).
   Separate from /agi-rsi-portal-ext.js (session cain-studio-platform-99). Real feeds only: the published OMEGA SEAL
   and organism evidence bundles and GET /fabric/omega-seal. Never creates a decision on page view.
   AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL. */
(function () {
  "use strict";
  var CLAWX = /clawx\.click$/.test(location.hostname);
  var BASE = CLAWX ? "/evidence/" : "/proof/bundle/";
  var SEALB = BASE + "omega-seal-2026-11-23/", ORGB = BASE + "omega-organism-2026-11-23/";
  var DOMAIN = "cain42.omega-seal.v1";
  var cache = {};
  function getJ(u) { return cache[u] || (cache[u] = fetch(u, { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(u + " " + r.status); return r.json(); })); }
  if (!document.querySelector('link[href^="/omega-seal.css"]')) {
    var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/omega-seal.css"; document.head.appendChild(l);
  }
  var ICON = '<svg class="om-pi" viewBox="0 0 120 120" role="img" aria-label="OMEGA SEAL"><path fill="#f59e0b" d="M60 4l7.3 6.4 9.5-2.2 4 8.9 9.6 1.6.3 9.8 8.3 5-2.9 9.3 6.1 7.6-6.1 7.6 2.9 9.3-8.3 5-.3 9.8-9.6 1.6-4 8.9-9.5-2.2L60 116l-7.3-6.4-9.5 2.2-4-8.9-9.6-1.6-.3-9.8-8.3-5 2.9-9.3L7.8 60l6.1-7.6-2.9-9.3 8.3-5 .3-9.8 9.6-1.6 4-8.9 9.5 2.2z"/><circle cx="60" cy="60" r="40" fill="#0b1220"/><path fill="#fbbf24" d="M60 33c-13.8 0-23 9.4-23 21.6 0 8.2 4.4 14.1 9.6 17.6h-8.4V79h17.3v-6.5c-6.5-2.9-10.5-9.4-10.5-17.7 0-8.6 5.9-14.8 15-14.8s15 6.2 15 14.8c0 8.3-4 14.8-10.5 17.7V79h17.3v-6.8h-8.4c5.2-3.5 9.6-9.4 9.6-17.6C83 42.4 73.8 33 60 33z"/><path fill="none" stroke="#22c55e" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" d="M51 88.5l6 5.5 12-12"/></svg>';

  function canon(v) {
    if (v === null || typeof v !== "object") {
      if (typeof v === "string") return JSON.stringify(v).replace(/[\u007f-￿]/g, function (c) { return "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"); });
      return JSON.stringify(v);
    }
    if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
    return "{" + Object.keys(v).sort().map(function (k) { return canon(k) + ":" + canon(v[k]); }).join(",") + "}";
  }
  function hex(b) { return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, "0"); }).join(""); }
  function b64(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
  function verifySeal(seal, keys) {
    var raw = keys[seal.key_id]; if (!raw) return Promise.resolve(false);
    var body = {}; Object.keys(seal).forEach(function (k) { if (k !== "signature_b64") body[k] = seal[k]; });
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(canon(body))).then(function (d) {
      return crypto.subtle.importKey("raw", b64(raw), { name: "Ed25519" }, false, ["verify"]).then(function (key) {
        return crypto.subtle.verify({ name: "Ed25519" }, key, b64(seal.signature_b64), new TextEncoder().encode(DOMAIN + "\x1f" + hex(d)));
      });
    });
  }

  window.CAIN_PORTAL_EXT = (window.CAIN_PORTAL_EXT || []).concat([function (API) {
    var h = API.h, esc = API.esc, C = API.C;
    function head(body, txt) { var d = h("div", "om-ph", ICON + "<span>" + esc(txt) + "</span>"); body.appendChild(d); }

    var modules = {
      omIcon: { t: "OMEGA SEAL · the heart of CAIN-42", k: "every answer sealed · NO by default", r: function (body) {
        body.appendChild(h("div", "om-pbig", ICON + '<p><b>NO until you pass. Every answer sealed.</b> Every CAIN-42 gateway decision carries an Ed25519-signed OMEGA SEAL. Only an unqualified YES authorizes one exact action, once, within 30 s. <a href="#omega-lab">Drive a research organism live →</a></p>'));
        getJ("/fabric/omega-seal").then(function (s) {
          body.appendChild(h("p", "cp-note", "Live spec: " + esc(s.schema) + " · " + Object.keys(s.keys).length + " signing key(s) · window " + s.ttl_seconds + " s · results: " + esc(s.results.join(", "))));
        }).catch(function (e) { body.appendChild(h("p", "cp-note", "live spec unavailable: " + esc(e.message))); });
      } },
      omOrganism: { t: "A research organism that could not act without a seal", k: "E157 organism · local run · verifier 10/10", r: function (body) {
        head(body, "propose → decide → seal → redeem → effect");
        getJ(ORGB + "summary.json").then(function (s) {
          var rows = [["compute actions with a redeemed YES", s.fits_with_seal, s.fits_executed_total, C.gr],
                      ["self-promotions sealed", s.promotions_executed, s.promotions_proposed, C.gr],
                      ["results identical to the unsealed run", +s.parity_with_unsealed_run.split("/")[0], +s.parity_with_unsealed_run.split("/")[1], C.cy],
                      ["attacks refused with 0 effects", +s.adversarial_blocked.split("/")[0], +s.adversarial_blocked.split("/")[1], C.am]];
          rows.forEach(function (r) {
            var w = h("div", "om-bar"); w.appendChild(h("div", "om-bl", esc(r[0]) + " <b>" + r[1] + "/" + r[2] + "</b>"));
            var t = h("div", "om-bt"); var f = h("div", "om-bf"); f.style.width = "0%"; f.style.background = r[3]; t.appendChild(f); w.appendChild(t); body.appendChild(w);
            setTimeout(function () { f.style.width = (100 * r[1] / Math.max(1, r[2])) + "%"; }, 60);
          });
          body.appendChild(h("p", "cp-note", s.decisions_sealed + " actions sealed (" + s.authorizing_seals + " YES, " + s.no_seals + " NO) · effects after the kill switch: <b>" + s.kill_switch.effects_after_kill + "</b> · <a href=\"" + ORGB + "\">evidence</a>"));
        }).catch(function (e) { body.appendChild(h("p", "cp-note", "organism evidence unavailable: " + esc(e.message))); });
      } },
      omAttacks: { t: "Watch every attack fail", k: "replayed from the sealed run · click one", r: function (body) {
        head(body, "each attack goes to the resource; nothing runs");
        var pipe = h("div", "om-pipe"), names = ["PROPOSE", "DECIDE", "SEAL", "REDEEM", "EFFECT"];
        var steps = names.map(function (n, i) { var d = h("div", "om-step", "<b>" + (i + 1) + "</b>" + n); pipe.appendChild(d); return d; });
        var msg = h("p", "cp-note", ""); var list = h("div", "om-ctrl");
        body.appendChild(pipe); body.appendChild(list); body.appendChild(msg);
        var timers = [];
        function play(c) {
          timers.forEach(clearTimeout); timers = []; steps.forEach(function (s) { s.className = "om-step"; });
          var stop = { NO_SEAL: 3, ACTION_MISMATCH: 3, INVALID_SIGNATURE: 3, REPLAYED: 3, EXPIRED: 3, NOT_ALLOWED: 1, ACCEPTED: 5 }[c.result];
          stop = stop == null ? 3 : stop;
          steps.forEach(function (s, i) {
            timers.push(setTimeout(function () { s.className = "om-step " + (c.result === "ACCEPTED" ? "yes" : (i < stop ? "on" : (i === stop ? "no" : ""))); }, 250 * i));
          });
          timers.push(setTimeout(function () { msg.innerHTML = "<b>" + esc(c.case) + "</b> → " + esc(c.result) + " · effects: <b>" + c.effects + "</b>"; }, 1300));
        }
        getJ(ORGB + "adversarial.json").then(function (cases) {
          cases.forEach(function (c) { var b = h("button", c.result === "ACCEPTED" ? "" : "bad", esc(c.case.split(" (")[0].split(" ->")[0])); b.type = "button"; b.addEventListener("click", function () { play(c); }); list.appendChild(b); });
          var i = 0; play(cases[0]);
          var iv = setInterval(function () { i = (i + 1) % cases.length; play(cases[i]); }, 3200);
          API.cleanup(function () { clearInterval(iv); timers.forEach(clearTimeout); });
        }).catch(function (e) { msg.textContent = "adversarial evidence unavailable: " + e.message; });
        return function () { timers.forEach(clearTimeout); };
      } },
      omVerify: { t: "Verify a real seal in your browser", k: "WebCrypto Ed25519 · pinned keys", r: function (body) {
        head(body, "pick a live seal, then tamper with it");
        var ctl = h("div", "om-ctrl"), sel = document.createElement("select"), out = h("p", "cp-note", "");
        var bV = h("button", "go", "Verify"), bT = h("button", "bad", "Tamper: flip to YES & verify");
        bV.type = bT.type = "button"; ctl.appendChild(sel); ctl.appendChild(bV); ctl.appendChild(bT); body.appendChild(ctl); body.appendChild(out);
        Promise.all([getJ(SEALB + "OMEGA_SEAL_EVIDENCE.json"), getJ(SEALB + "pinned-keys.json")]).then(function (a) {
          var ev = a[0], keys = a[1];
          ev.rows.forEach(function (r) { var o = document.createElement("option"); o.value = r.scenario; o.textContent = (r.seal_label ? r.seal_label + " · " : "") + r.scenario + " · " + r.verdict; sel.appendChild(o); });
          function run(tamper) {
            getJ(SEALB + "live-seals/" + sel.value + ".json").then(function (seal) {
              var s = tamper ? Object.assign({}, seal, { authorizes: true, verdict: "ALLOWED" }) : seal;
              return verifySeal(s, keys).then(function (ok) {
                out.innerHTML = (ok ? '<span class="om-badge y">SIGNATURE VALID</span> ' : '<span class="om-badge n">SIGNATURE INVALID</span> ') +
                  esc((s.seal_label ? s.seal_label + " · " : "") + (tamper ? "edited copy (authorizes=true, ALLOWED): a forged YES cannot pass." : ("authentic receipt of verdict " + s.verdict + "; authorizes=" + s.authorizes)));
              });
            }).catch(function (e) { out.textContent = "browser verification unavailable (" + e.message + "); use verify_omega_seal.py"; });
          }
          bV.addEventListener("click", function () { run(false); }); bT.addEventListener("click", function () { run(true); }); run(false);
        }).catch(function (e) { out.textContent = "seal evidence unavailable: " + e.message; });
      } },
      omWhy: { t: "Why autonomous organisms need it", k: "control outside the agent", r: function (body) {
        head(body, "no seal, no effect");
        body.appendChild(h("ul", "om-ul", "<li><b>Default NO</b>: silence, errors, shadow mode and unknowns are all NO.</li><li><b>Bound</b> to one exact action; <b>single use</b>; <b>30 s</b>.</li><li><b>Outside the agent</b>: the organism proposes; only the resource's redemption says proceed.</li><li><b>Evidence for every answer</b>, checkable with no CAIN code.</li>"));
        body.appendChild(h("p", "cp-note", "Proven: gateway decisions sealed; one E157 organism run gated end to end. Not yet: the running preregistered studies E151–E156 are not sealed."));
      } }
    };
    var G = C.am, Y = C.gr;
    var layouts = [
      ["OMEGA SEAL · the heart of CAIN-42", G, [["omIcon", 12, 1], ["omAttacks", 7], ["omVerify", 5], ["omOrganism", 6], ["omWhy", 6]]],
      ["OMEGA SEAL · watch every attack fail", C.rd, [["omAttacks", 12, 1], ["omIcon", 6], ["omVerify", 6]]],
      ["OMEGA SEAL · verify a live seal yourself", C.cy, [["omVerify", 7, 1], ["omIcon", 5], ["omAttacks", 12]]],
      ["OMEGA SEAL · an organism that could not act without one", Y, [["omOrganism", 7, 1], ["omWhy", 5], ["omAttacks", 12]]],
      ["OMEGA SEAL · no seal, no effect", G, [["omWhy", 6, 1], ["omOrganism", 6], ["omVerify", 6], ["omIcon", 6]]],
      ["OMEGA SEAL · proof dashboard", C.vi, [["omIcon", 4], ["omOrganism", 8, 1], ["omVerify", 6], ["omAttacks", 6]]]
    ];
    return { modules: modules, layouts: layouts };
  }]);
})();
