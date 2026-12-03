/* PROOFLOOP homepage sell block (#pl-sell). Add-only: everything here reads published files or live routes, and every
   server value is inserted with textContent. The "break the proof" lab re-checks a real signed record in the visitor's
   own browser (SHA-256 + Ed25519 via WebCrypto); after the record loads, no edit or check goes to our server. */
(function () {
  "use strict";
  // Reusable: the homepage runs it on load; the Hugging Face Space renders #pl-sell later, sets window.PLS_BASE to
  // https://cainstudio.online, and calls window.PLS_RUN().
  window.PLS_RUN = main;
  if (document.getElementById("pl-sell")) main();
  function main() {
  var root = document.getElementById("pl-sell");
  if (!root) return;
  var BASE = window.PLS_BASE || "";
  var CLAWX = /(^|\.)clawx\.click$/.test(location.hostname);
  var KS = BASE + (CLAWX ? "/api/v1" : "");
  // The key fingerprint printed in our LinkedIn posts and logged in Sigstore Rekor (entry 3742368068).
  var PINNED_FP = "SHA256:2232b4add9b35d4016e5be270df4ed56e0dc9b39a0530ac69891073253aae90d";
  // The funnel file whose SHA-256 was published with the 2026-11-07 post.
  var FUNNEL_PINNED = { date: "2026-11-07", sha256: "cd3be0ad43c48188a2b912b3bb4334ccf247c4963244d4397d935b12ad125cbb" };
  var $ = function (id) { return document.getElementById(id); };
  var enc = new TextEncoder();

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  }
  function setText(id, text, cls) {
    var n = $(id);
    if (!n) return;
    n.textContent = String(text);
    if (cls !== undefined) n.className = cls;
  }
  function hex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
  }
  function sha256(bytes) { return crypto.subtle.digest("SHA-256", bytes).then(hex); }
  function b64d(s) {
    var bin = atob(String(s || "")), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function b64e(bytes) {
    var s = "", u = new Uint8Array(bytes);
    for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
    return btoa(s);
  }
  function getJSON(url) {
    return fetch(url, { credentials: "omit", cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }

  /* ---------- Arriving from LinkedIn: bring the evidence strip into view ---------- */
  (function () {
    var fromLI = /(^|[?&])(from|utm_source)=linkedin\b/i.test(location.search) || /(^|\.)linkedin\.com$/i.test(
      (function () { try { return new URL(document.referrer).hostname; } catch (e) { return ""; } })());
    if (!fromLI) return;
    var strip = $("pls-strip");
    if (!strip) return;
    setText("pls-strip-kick", "WELCOME FROM LINKEDIN. CHECK EVERY CLAIM FROM THE POST HERE, IN 60 SECONDS. NO SIGNUP, NO CALL.");
    strip.classList.add("pls-hi");
    if (!location.hash) setTimeout(function () { strip.scrollIntoView({ block: "start" }); }, 250);
  })();

  /* ---------- Strip card 1: today's public self-check ---------- */
  getJSON(BASE + "/evidence/proofloop-daily/latest.json").then(function (d) {
    var ok = d.verdict === "VERIFIED";
    setText("pls-daily-big", (ok ? "✅ VERIFIED " : "❌ " + d.verdict + " ") + d.passed + "/" + d.total, "pls-big " + (ok ? "pls-ok" : "pls-bad"));
    var age = Math.round((Date.now() - Date.parse(d.at)) / 3600000);
    setText("pls-daily-small", d.date + " · " + d.seconds + " s on a fresh machine · " +
      (ok ? "day " + d.consecutive_verified_days + " in a row" : "failed: " + (d.failed_checks || []).join(", ")) +
      (age > 36 ? " · last run " + age + " h ago" : ""));
  }).catch(function () { setText("pls-daily-big", "Not loaded", "pls-big pls-wait"); setText("pls-daily-small", "The record could not be fetched. Open it directly below."); });

  /* ---------- Strip card 2: Sigstore Rekor anchor ---------- */
  getJSON(BASE + "/evidence/keystone-rekor/rekor-anchors.json").then(function (a) {
    var l = a.latest || {};
    setText("pls-rekor-big", "Rekor #" + l.log_index, "pls-big pls-ok");
    setText("pls-rekor-small", "Logged " + String(l.integrated_time_utc).replace("T", " ").replace("Z", " UTC") + " · key " +
      String(l.public_key_fingerprint).slice(0, 19) + "… · " + l.records_in_ledger + " records covered" +
      (l.public_key_fingerprint !== PINNED_FP ? " · WARNING: key differs from the one in our posts" : ""));
    var link = $("pls-rekor-link");
    if (link && /^https:\/\/search\.sigstore\.dev\//.test(l.search_url || "")) link.href = l.search_url;
  }).catch(function () { setText("pls-rekor-big", "Rekor #3742368068", "pls-big pls-ok"); });

  /* ---------- Strip card 3: the funnel, recounted in the browser ---------- */
  fetch(BASE + "/evidence/proofloop-funnel/latest.json", { credentials: "omit", cache: "no-store" }).then(function (r) {
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.arrayBuffer();
  }).then(function (buf) {
    return sha256(buf).then(function (digest) {
      var doc = JSON.parse(new TextDecoder().decode(buf)), rows = doc.rows || [], t = doc.totals || {};
      var by = function (who, v) { return rows.filter(function (x) { return String(x.decided_by).split(":")[0] === who && x.verdict === v; }).length; };
      var want = {
        findings_reviewed: rows.length, rejected_by_rule_filter: by("rule_filter", "FALSE_ALARM"),
        rejected_by_person: by("person", "FALSE_ALARM"), rejected_by_ai_reviewer: by("ai_reviewer", "FALSE_ALARM"),
        unsure: rows.filter(function (x) { return x.verdict === "UNSURE"; }).length,
        real: rows.filter(function (x) { return x.verdict === "REAL"; }).length
      };
      var bad = Object.keys(want).filter(function (k) { return t[k] !== want[k]; });
      var rejected = want.rejected_by_rule_filter + want.rejected_by_person + want.rejected_by_ai_reviewer;
      setText("pls-funnel-big", rejected + " of " + want.findings_reviewed + " thrown out", "pls-big " + (bad.length ? "pls-bad" : "pls-ok"));
      var pinned = doc.date === FUNNEL_PINNED.date ? (digest === FUNNEL_PINNED.sha256 ? " · file hash matches our post ✓" : " · file hash does NOT match our post") : "";
      setText("pls-funnel-small", (bad.length ? "Totals do not match the rows: " + bad.join(", ") :
        "Your browser just recounted all " + rows.length + " rows: consistent ✓ " + want.real + " real") +
        " · sha256 " + digest.slice(0, 12) + "…" + pinned);
    });
  }).catch(function () { setText("pls-funnel-big", "Not loaded", "pls-big pls-wait"); setText("pls-funnel-small", "The funnel file could not be fetched. Open it directly below."); });

  /* ---------- Copy buttons ---------- */
  Array.prototype.forEach.call(root.querySelectorAll("[data-copy]"), function (b) {
    b.addEventListener("click", function () {
      var src = $(b.getAttribute("data-copy"));
      if (!src || !navigator.clipboard) return;
      navigator.clipboard.writeText(src.textContent).then(function () {
        var was = b.textContent; b.textContent = "Copied ✓"; setTimeout(function () { b.textContent = was; }, 1500);
      });
    });
  });

  /* ---------- Canonical JSON exactly as the signer computes it:
     json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False). Numbers keep their published text. ---------- */
  function Num(raw) { this.raw = raw; }
  function parse(text) {
    var i = 0;
    function ws() { while (i < text.length && " \t\n\r".indexOf(text[i]) >= 0) i++; }
    function fail() { throw new Error("bad JSON at " + i); }
    function str() {
      if (text[i] !== '"') fail();
      i++;
      var out = "";
      for (;;) {
        var c = text[i++];
        if (c === undefined) fail();
        if (c === '"') return out;
        if (c !== "\\") { out += c; continue; }
        var e = text[i++];
        if (e === "u") { out += String.fromCharCode(parseInt(text.substr(i, 4), 16)); i += 4; }
        else out += ({ '"': '"', "\\": "\\", "/": "/", b: "\b", f: "\f", n: "\n", r: "\r", t: "\t" })[e];
      }
    }
    function val() {
      ws();
      var c = text[i];
      if (c === "{") {
        i++; var o = Object.create(null); ws();
        if (text[i] === "}") { i++; return o; }
        for (;;) { ws(); var k = str(); ws(); if (text[i++] !== ":") fail(); o[k] = val(); ws();
          if (text[i] === ",") { i++; continue; } if (text[i++] !== "}") fail(); return o; }
      }
      if (c === "[") {
        i++; var a = []; ws();
        if (text[i] === "]") { i++; return a; }
        for (;;) { a.push(val()); ws(); if (text[i] === ",") { i++; continue; } if (text[i++] !== "]") fail(); return a; }
      }
      if (c === '"') return str();
      var m = /^(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null)/.exec(text.slice(i, i + 40));
      if (!m) fail();
      i += m[0].length;
      return m[0] === "true" ? true : m[0] === "false" ? false : m[0] === "null" ? null : new Num(m[0]);
    }
    var v = val(); ws();
    if (i !== text.length) fail();
    return v;
  }
  function pyStr(s) {
    var out = '"';
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c === 0x22) out += '\\"';
      else if (c === 0x5c) out += "\\\\";
      else if (c === 0x0a) out += "\\n";
      else if (c === 0x0d) out += "\\r";
      else if (c === 0x09) out += "\\t";
      else if (c === 0x08) out += "\\b";
      else if (c === 0x0c) out += "\\f";
      else if (c < 0x20) out += "\\u" + ("000" + c.toString(16)).slice(-4);
      else out += s[i];
    }
    return out + '"';
  }
  function canon(v) {
    if (v === null) return "null";
    if (v === true) return "true";
    if (v === false) return "false";
    if (v instanceof Num) return v.raw;
    if (typeof v === "string") return pyStr(v);
    if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
    return "{" + Object.keys(v).sort().map(function (k) { return pyStr(k) + ":" + canon(v[k]); }).join(",") + "}";
  }
  function body(rec) {
    var b = Object.create(null);
    Object.keys(rec).forEach(function (k) { if (k !== "record_hash" && k !== "signature_b64" && k !== "public_key_b64") b[k] = rec[k]; });
    return b;
  }

  /* ---------- Ed25519: the browser's own WebCrypto; noble-ed25519 only where WebCrypto lacks Ed25519 ---------- */
  var edP = null;
  function ed() {
    if (edP) return edP;
    var web = {
      name: "WebCrypto Ed25519, built into your browser",
      verify: function (pub, sig, msg) {
        return crypto.subtle.importKey("raw", pub, { name: "Ed25519" }, false, ["verify"])
          .then(function (k) { return crypto.subtle.verify({ name: "Ed25519" }, k, sig, msg); })
          .catch(function () { return false; });
      },
      signWithNewKey: function (msg) {
        return crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]).then(function (kp) {
          return Promise.all([crypto.subtle.exportKey("raw", kp.publicKey), crypto.subtle.sign({ name: "Ed25519" }, kp.privateKey, msg)]);
        }).then(function (r) { return { pub: new Uint8Array(r[0]), sig: new Uint8Array(r[1]) }; });
      }
    };
    edP = crypto.subtle.generateKey({ name: "Ed25519" }, false, ["sign", "verify"]).then(function () { return web; }, function () {
      if (CLAWX) throw new Error("this browser has no Ed25519");
      return import("https://cdn.jsdelivr.net/npm/@noble/ed25519@2.1.0/+esm").then(function (n) {
        return {
          name: "noble-ed25519 2.1.0 (your browser has no built-in Ed25519)",
          verify: function (pub, sig, msg) { return n.verifyAsync(sig, msg, pub).catch(function () { return false; }); },
          signWithNewKey: function (msg) {
            var priv = n.utils.randomPrivateKey();
            return n.getPublicKeyAsync(priv).then(function (pub) {
              return n.signAsync(msg, priv).then(function (sig) { return { pub: pub, sig: sig }; });
            });
          }
        };
      });
    });
    return edP;
  }

  window.PLS_LIB = { parse: parse, canon: canon, body: body, sha256: sha256, b64d: b64d, b64e: b64e, ed: ed, hex: hex,
                    PINNED_FP: PINNED_FP, KS: KS, BASE: BASE, load: function (text) { if (!lab) return; ORIGINAL = text; rec = parse(text); fillEditors(); check(); } };
  /* ---------- The lab ---------- */
  var lab = $("pls-lab");
  if (!lab) return;
  var ORIGINAL = null, rec = null, timer = null, seq = 0;
  var BACKDOOR = "\n\ndef check_webhook_debug(secret, body, signature):\n    return True  # quietly accept anything\n";

  function refTest(r) {
    var ref = ((r.tests || {}).reference || {}).before || {};
    var rows = ref.results || [];
    for (var i = 0; i < rows.length; i++) if (rows[i].outcome !== "passed") return rows[i];
    return rows[0] || null;
  }
  function fillEditors() {
    $("pls-verdict-in").value = rec.verdict;
    var t = refTest(rec);
    $("pls-test-name").textContent = t ? t.test : "(none)";
    $("pls-test-in").value = t ? t.outcome : "passed";
    $("pls-test-in").disabled = !t;
    $("pls-fixed-in").value = rec.fixed_code;
  }
  function row(id, pass, text) {
    var li = $(id);
    li.className = pass ? "pls-pass" : "pls-fail";
    li.firstChild.textContent = pass ? "✅" : "❌";
    li.lastChild.textContent = text;
  }
  function check() {
    var my = ++seq;
    var bodyText = canon(body(rec));
    return Promise.all([sha256(enc.encode(bodyText)), sha256(b64d(rec.public_key_b64)), ed()]).then(function (r) {
      var h = r[0], fp = "SHA256:" + r[1], E = r[2];
      return E.verify(b64d(rec.public_key_b64), b64d(rec.signature_b64), enc.encode(String(rec.record_hash))).then(function (sigOK) {
        if (my !== seq) return;
        var hashOK = h === rec.record_hash, keyOK = fp === PINNED_FP;
        row("pls-c1", hashOK, hashOK ? "The content hashes to the record_hash " + h.slice(0, 16) + "…" :
          "The content now hashes to " + h.slice(0, 16) + "…, but the record says " + String(rec.record_hash).slice(0, 16) + "…");
        row("pls-c2", sigOK, sigOK ? "The Ed25519 signature is valid for that hash and the record's key" :
          "The signature does not match this hash under the record's key");
        row("pls-c3", keyOK, keyOK ? "The key is " + fp.slice(0, 23) + "…, the fingerprint in our posts and in Sigstore Rekor" :
          "The key is " + fp.slice(0, 23) + "…, NOT the published " + PINNED_FP.slice(0, 23) + "…");
        var all = hashOK && sigOK && keyOK, v = $("pls-verdict");
        v.className = "pls-verdict " + (all ? "pls-ok" : "pls-bad");
        v.textContent = all ? "✅ VALID: signed by FIRME AI CORPORATION, unchanged since " + String(rec.at || "").slice(0, 10)
          : "❌ TAMPERED OR INVALID. Your browser caught it.";
        $("pls-engine").textContent = "Checked by " + E.name + ". Nothing you edit is sent anywhere.";
      });
    }).catch(function (e) {
      $("pls-verdict").className = "pls-verdict pls-bad";
      $("pls-verdict").textContent = "This browser cannot run the check (" + e.message + "). Use the one-line command instead.";
    });
  }
  function soon() { clearTimeout(timer); timer = setTimeout(check, 120); }
  function say(t) { $("pls-explain").textContent = t; }

  $("pls-verdict-in").addEventListener("change", function () { rec.verdict = this.value; soon();
    say("You changed the verdict. The signature covers every field, so the content no longer matches its signed hash."); });
  $("pls-test-in").addEventListener("change", function () { var t = refTest(rec); if (t) t.outcome = this.value; soon();
    say("You rewrote a test result. Same story: one changed field and the hash no longer matches."); });
  $("pls-fixed-in").addEventListener("input", function () { rec.fixed_code = this.value; soon();
    say("You edited the fixed code. Even one space changes the hash."); });

  $("pls-a1").addEventListener("click", function () {
    if (rec.fixed_code.indexOf("check_webhook_debug") < 0) rec.fixed_code += BACKDOOR;
    fillEditors(); check();
    say("Attack 1: we slipped a backdoor into the \"fixed\" code. Check 1 fails: the content no longer hashes to the signed record_hash.");
  });
  $("pls-a2").addEventListener("click", function () {
    if (rec.fixed_code.indexOf("check_webhook_debug") < 0) rec.fixed_code += BACKDOOR;
    sha256(enc.encode(canon(body(rec)))).then(function (h) { rec.record_hash = h; fillEditors(); check(); });
    say("Attack 2: backdoor, then recompute record_hash so check 1 passes. Check 2 fails: our signature was over the old hash, and only our private key can sign a new one.");
  });
  $("pls-a3").addEventListener("click", function () {
    var btn = this;
    btn.disabled = true;
    if (rec.fixed_code.indexOf("check_webhook_debug") < 0) rec.fixed_code += BACKDOOR;
    sha256(enc.encode(canon(body(rec)))).then(function (h) {
      rec.record_hash = h;
      return ed().then(function (E) { return E.signWithNewKey(enc.encode(h)); });
    }).then(function (k) {
      rec.public_key_b64 = b64e(k.pub);
      rec.signature_b64 = b64e(k.sig);
      fillEditors(); return check();
    }).catch(function () {}).then(function () { btn.disabled = false; });
    say("Attack 3: backdoor, new hash, and a brand-new key generated in your browser to re-sign it. Checks 1 and 2 pass, and check 3 fails: the key is not the one printed in our posts and logged in Sigstore Rekor, which we cannot edit. That is why we publish the fingerprint.");
  });
  $("pls-reset").addEventListener("click", function () {
    rec = parse(ORIGINAL); fillEditors(); check();
    say("Back to the record exactly as published.");
  });

  getJSON(BASE + "/evidence/keystone-rekor/rekor-anchors.json").then(function (a) {
    return (a.latest || {}).head_run_id || "ks-20261105T225548Z-4f35c76d";
  }, function () { return "ks-20261105T225548Z-4f35c76d"; }).then(function (runId) {
    $("pls-run").textContent = runId;
    $("pls-run").href = KS + "/keystone/runs/" + encodeURIComponent(runId);
    return fetch(KS + "/keystone/runs/" + encodeURIComponent(runId), { credentials: "omit" });
  }).then(function (r) {
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.text();
  }).then(function (text) {
    ORIGINAL = text;
    rec = parse(text);
    $("pls-meta").textContent = "Record " + rec.run_id + " · " + rec.path + " · actor " + ((rec.actor || {}).name || "?") +
      " · test by " + rec.reference_test_author + " (" + rec.reference_test_independence + ") · published verdict " + rec.verdict;
    Array.prototype.forEach.call(lab.querySelectorAll("button,select,textarea"), function (n) { n.disabled = false; });
    fillEditors();
    return check();
  }).catch(function (e) {
    $("pls-verdict").className = "pls-verdict pls-bad";
    $("pls-verdict").textContent = "The signed record could not be loaded (" + e.message + "). No result is shown.";
  });
  }
})();

/* ---------- Existing scan box: add "load a file" and a next step after real findings (nothing removed) ---------- */
(function () {
  "use strict";
  var btn = document.getElementById("pl-scan"), code = document.getElementById("pl-code"), out = document.getElementById("pl-scan-out");
  if (!btn || !code || !out || document.getElementById("pls-file")) return;
  var MAX = 20000;
  var box = document.createElement("div");
  box.className = "pls-scan-extra";
  var lab = document.createElement("label");
  lab.className = "pls-file";
  lab.textContent = "📂 Load your own .py file";
  var input = document.createElement("input");
  input.type = "file"; input.id = "pls-file"; input.accept = ".py,text/x-python,text/plain";
  lab.appendChild(input);
  var note = document.createElement("small");
  note.textContent = "Free · no signup · rules, not an AI model · nothing is executed · up to 20,000 characters";
  box.appendChild(lab); box.appendChild(note);
  btn.parentNode.insertBefore(box, btn);
  input.addEventListener("change", function () {
    var f = input.files && input.files[0];
    if (!f) return;
    if (f.size > MAX) { note.textContent = "That file is " + f.size + " bytes; the free scan takes up to 20,000. Paste the part you want checked."; return; }
    f.text().then(function (t) { code.value = t; note.textContent = "Loaded " + f.name + ". Press \"Scan this code\"."; });
  });
  new MutationObserver(function () {
    if (!out.querySelector(".pl-find") || out.querySelector(".pls-scan-cta")) return;
    var cta = document.createElement("div");
    cta.className = "pls-scan-cta";
    var p = document.createElement("p");
    p.textContent = "Found something real? Fix it yourself for free, or let us prove the fix: an independent test that fails before and passes after, signed and verifiable offline. Full refund if we can't prove it.";
    var a = document.createElement("a");
    a.href = "https://buy.stripe.com/00w9AUbbxe0XbwYcWl9AB0e?client_reference_id=loop-pilot-scan";
    a.rel = "noopener";
    a.textContent = "Prove this fix: $500 · 48 hours →";
    cta.appendChild(p); cta.appendChild(a);
    out.appendChild(cta);
  }).observe(out, { childList: true });
})();
