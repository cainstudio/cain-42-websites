/* CAIN-42 — live OMEGA seal verification in the visitor's browser.
   One bundle fetch, then every Ed25519 signature is verified locally with WebCrypto.
   No server result is trusted; a seal proves authenticity at sealing time, not the truth. */
(function () {
  "use strict";
  var root = document.getElementById("cain-verify-live");
  if (!root) return;
  var bundleUrl = "/omega-seals-bundle.json";
  var reportUrl = "/omega-validation.json";
  var keysUrl = "/evidence/omega-publication-seals/pinned-keys.json";
  var sealBase = "/evidence/omega-publication-seals/seals/";
  var statusEl = root.querySelector("[data-ovl-status]");
  var countEl = root.querySelector("[data-ovl-count]");
  var sampleBtn = root.querySelector("[data-ovl-sample]");
  var allBtn = root.querySelector("[data-ovl-all]");
  var report = null, keys = null, sealMap = {}, currentRows = [], keyCache = {}, busy = false;

  function setStatus(text, cls) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.className = "ovl-status" + (cls ? " " + cls : "");
  }
  function b64(s) {
    var bin = atob(String(s || "").replace(/-/g, "+").replace(/_/g, "/"));
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function hex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) {
      return b.toString(16).padStart(2, "0");
    }).join("");
  }
  function sortObj(o) {
    if (Array.isArray(o)) return o.map(sortObj);
    if (o && typeof o === "object") {
      var r = {};
      Object.keys(o).sort().forEach(function (k) { r[k] = sortObj(o[k]); });
      return r;
    }
    return o;
  }
  function canon(o) {
    return JSON.stringify(sortObj(o)).replace(/[\u007f-\uffff]/g, function (c) {
      return "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0");
    });
  }
  function sha256Hex(text) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)).then(hex);
  }
  function fetchJSON(url) {
    return fetch(url, { cache: "no-store", credentials: "same-origin" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status + " for " + url);
      return r.json();
    });
  }
  function importKey(id) {
    if (keyCache[id]) return Promise.resolve(keyCache[id]);
    var raw = keys && keys[id];
    if (!raw) return Promise.reject(new Error("unknown key " + id));
    return crypto.subtle.importKey("raw", b64(raw), { name: "Ed25519" }, false, ["verify"]).then(function (k) {
      keyCache[id] = k;
      return k;
    });
  }
  function verifySeal(seal, preHash) {
    if (!seal || seal.schema !== "cain42.omega_seal.v1" || seal.name !== "OMEGA SEAL" ||
        seal.single_use !== true || !seal.key_id || !seal.signature_b64) {
      return Promise.resolve({ ok: false, why: "malformed seal" });
    }
    var n = seal.seal_number;
    if (!Number.isInteger(n) || n < 1 || seal.seal_label !== "OMEGA-" + String(n).padStart(9, "0")) {
      return Promise.resolve({ ok: false, why: "bad seal number/label" });
    }
    if (seal.authorizes === true && seal.verdict !== "ALLOWED") {
      return Promise.resolve({ ok: false, why: "ALLOWED/authorizes mismatch" });
    }
    var body = {};
    Object.keys(seal).forEach(function (k) { if (k !== "signature_b64") body[k] = seal[k]; });
    var digestPromise = preHash ? Promise.resolve(preHash) : sha256Hex(canon(body));
    return digestPromise.then(function (digest) {
      var msg = new TextEncoder().encode("cain42.omega-seal.v1\u001f" + digest);
      return importKey(seal.key_id).then(function (key) {
        return crypto.subtle.verify({ name: "Ed25519" }, key, b64(seal.signature_b64), msg);
      });
    }).then(function (ok) {
      return { ok: !!ok, why: ok ? "" : "signature does not verify" };
    }).catch(function (e) {
      return { ok: false, why: String(e && e.message || e) };
    });
  }
  function setBusy(v) {
    busy = v;
    if (sampleBtn) sampleBtn.disabled = v;
    if (allBtn) allBtn.disabled = v;
  }
  function run(rows, label) {
    if (busy) return;
    setBusy(true);
    var done = 0, valid = 0, bad = [];
    var queue = rows.slice();
    setStatus("Verifying " + label + " locally… 0/" + rows.length, "work");
    function worker() {
      if (!queue.length) return Promise.resolve();
      var r = queue.shift();
      var cached = sealMap[r.name] || sealMap[r.seal];
      var p = cached ? Promise.resolve(cached)
        : fetchJSON(sealBase + encodeURIComponent(r.name) + ".json");
      return p.then(function (x) { return verifySeal(x.seal || x, x.hash || r.hash); }).then(function (res) {
        if (res.ok) valid++; else bad.push(r.seal + " (" + res.why + ")");
      }).catch(function (e) {
        bad.push(r.seal + " (" + (e && e.message || e) + ")");
      }).then(function () {
        done++;
        if (done % 8 === 0 || done === rows.length) {
          setStatus("Verifying " + label + "… " + done + "/" + rows.length + " · " + valid + " valid · " + bad.length + " invalid", "work");
        }
        return worker();
      });
    }
    var pool = [];
    for (var i = 0; i < 8; i++) pool.push(worker());
    Promise.all(pool).then(function () {
      setBusy(false);
      var rootFinding = report && report.counts && report.counts.merkle_mismatch;
      var suffix = rootFinding ? " · " + rootFinding + " disclosed root finding (full report)" : "";
      if (bad.length) {
        setStatus(valid + "/" + rows.length + " verified · " + bad.length + " invalid: " + bad.slice(0, 3).join("; "), "bad");
      } else {
        setStatus(valid + "/" + rows.length + " seals verified in your browser · 0 invalid" + suffix, "ok");
      }
    });
  }
  function sample() {
    var rows = (currentRows.length ? currentRows : (report && report.rows) || []).slice();
    if (!rows.length) return;
    for (var i = rows.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = rows[i]; rows[i] = rows[j]; rows[j] = t;
    }
    run(rows.slice(0, Math.min(12, rows.length)), "12 random seals");
  }
  function all() {
    var rows = (currentRows.length ? currentRows : (report && report.rows) || []).slice();
    if (!rows.length) return;
    run(rows, "all " + rows.length + " seals");
  }
  function ready(n) {
    if (countEl) countEl.textContent = n;
    root.setAttribute("data-ready", "1");
    setBusy(false);
    setStatus("Ready: " + n + " seals. Choose 12 random or verify all — the signatures are checked on your device.", "ok");
  }
  function start() {
    if (!window.crypto || !crypto.subtle) {
      setStatus("This browser has no WebCrypto; use the one-command archive at /validate.html.", "bad");
      return;
    }
    setBusy(true);
    fetchJSON(bundleUrl).then(function (bundle) {
      keys = bundle.keys || {};
      sealMap = {};
      (bundle.seals || []).forEach(function (s) {
        if (s && s.seal) { sealMap[s.name] = { seal: s.seal, hash: s.body_sha256 }; }
        else if (s && s.seal_label) { sealMap[s.seal_label] = { seal: s, hash: null }; }
      });
      currentRows = (bundle.seals || []).map(function (s) {
        return s && s.seal
          ? { name: s.name, seal: s.seal.seal_label, hash: s.body_sha256 }
          : { name: null, seal: s.seal_label, hash: null };
      }).filter(function (r) { return r.seal; });
      ready(currentRows.length);
      // The report is only for the disclosed-root note; the seals are already usable.
      fetchJSON(reportUrl).then(function (r) { report = r; }).catch(function () {});
    }).catch(function () {
      // fallback: individual seal files
      Promise.all([fetchJSON(reportUrl), fetchJSON(keysUrl)]).then(function (a) {
        report = a[0]; keys = a[1].keys || a[1];
        currentRows = (report.rows || []).slice();
        ready(currentRows.length);
      }).catch(function (e) {
        setBusy(false);
        setStatus("Seal files could not be loaded: " + (e && e.message || e) + " · use /validate.html.", "bad");
      });
    });
    if (sampleBtn) sampleBtn.addEventListener("click", sample);
    if (allBtn) allBtn.addEventListener("click", all);
  }
  start();
})();
