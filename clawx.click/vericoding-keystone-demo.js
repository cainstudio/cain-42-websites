/* VeriCoding KEYSTONE live demo: a real Z3 proof of a contract violation, Claude's rewrite, a real Z3 proof of
   the fix, signed by CAIN-42. Talks only to /vericoding-keystone/*. Every server value is inserted as text. */
(function () {
  "use strict";
  // clawx.click routes only /api/ to the gateway; the other sites also serve these routes at the root.
  var BASE = /(^|\.)clawx\.click$/.test(location.hostname) ? "/api/v1" : "";
  var root = document.getElementById("vericoding-keystone-demo");
  if (!root) return;
  var $ = function (s) { return root.querySelector(s); };
  var el = function (tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  };
  var state = { samples: [], current: null, live: false, mode: "sample" };

  var CSS = [
    '.vks{margin-top:8px}',
    '.vks-toolbar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:10px}',
    '.vks-tabs{display:flex;flex-wrap:wrap;gap:7px}',
    '.vks-tab{background:#0d1328;border:1px solid #1a2342;color:#c3ccdf;border-radius:8px;padding:7px 11px;font:700 12px/1 ui-monospace,Menlo,monospace;cursor:pointer}',
    '.vks-tab[aria-selected="true"]{background:linear-gradient(135deg,#6d28d9,#a855f7);color:#fff;border-color:transparent}',
    '.vks-btn{background:#111a2e;color:#cfe0f5;border:1px solid #26324f;border-radius:8px;padding:9px 14px;font:800 13px/1 ui-monospace,Menlo,monospace;cursor:pointer}',
    '.vks-btn.primary{background:linear-gradient(135deg,#6d28d9,#a855f7);color:#fff;border-color:transparent}',
    '.vks-btn:disabled{opacity:.5;cursor:default}',
    '.vks-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}',
    '@media(max-width:880px){.vks-body{grid-template-columns:1fr}}',
    '.vks-pane{border:1px solid #1a2342;border-radius:12px;background:#070b13;padding:12px}',
    '.vks-ph{font:700 11px/1.4 ui-monospace,Menlo,monospace;letter-spacing:.1em;text-transform:uppercase;color:#7c86a6;margin-bottom:8px}',
    '.vks-code{width:100%;box-sizing:border-box;min-height:150px;background:#05080f;border:1px solid #1e293b;border-radius:8px;color:#d7e3f4;font:12.5px/1.55 ui-monospace,Menlo,monospace;padding:11px;resize:vertical;white-space:pre;overflow:auto}',
    '.vks-cond{width:100%;box-sizing:border-box;background:#05080f;border:1px solid #1e293b;border-radius:7px;color:#e6eefb;font:12.5px/1.4 ui-monospace,Menlo,monospace;padding:8px 10px;margin:4px 0}',
    '.vks-lbl{font:700 10.5px/1.4 ui-monospace,Menlo,monospace;letter-spacing:.1em;text-transform:uppercase;color:#7c86a6}',
    '.vks-status{font:12.5px/1.45 ui-monospace,Menlo,monospace;color:#93a1bb;margin:10px 0}',
    '.vks-status.ok{color:#3fb68b}.vks-status.warn{color:#e0b842}.vks-status.err{color:#ff7b8a}',
    '.vks-badge{display:inline-block;font:800 12px/1 ui-monospace,Menlo,monospace;padding:6px 10px;border-radius:7px;border:1px solid}',
    '.vks-badge.ok{color:#3fb68b;border-color:rgba(63,182,139,.55);background:#0f2a20}',
    '.vks-badge.bad{color:#ff7b8a;border-color:rgba(255,123,138,.55);background:#2a1013}',
    '.vks-badge.mid{color:#c084fc;border-color:rgba(192,132,252,.5);background:rgba(168,85,247,.12)}',
    '.vks-kv{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;margin:10px 0;font-size:12.5px}',
    '.vks-kv dt{color:#7c86a6;font:600 11px/1.7 ui-monospace,Menlo,monospace}',
    '.vks-kv dd{margin:0;color:#dbe5f5;overflow-wrap:anywhere;font-family:ui-monospace,Menlo,monospace}',
    '.vks-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:10px}',
    '.vks-ce{margin:8px 0 0;color:#f0d27a;font:12.5px/1.5 ui-monospace,Menlo,monospace}'
  ].join('\n');
  if (!root._styled) { var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); root._styled = true; }

  function api(method, path, body) {
    return fetch(BASE + path, { method: method, headers: body ? { "content-type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined, credentials: "omit" })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); });
  }
  function setStatus(t, kind) { var s = $(".vks-status"); s.className = "vks-status" + (kind ? " " + kind : ""); s.textContent = t; }

  function currentContract() {
    if (state.mode === "sample" && state.current) {
      return { source: state.current.source, precondition: state.current.precondition, postcondition: state.current.postcondition };
    }
    return { source: $(".vks-src").value, precondition: $(".vks-pre").value, postcondition: $(".vks-post").value };
  }

  function renderCheck(res) {
    var box = $(".vks-result"); box.textContent = "";
    if (res.status !== 200) { setStatus((res.body && res.body.detail) || "The check could not run.", "err"); return; }
    var d = res.body;
    var head = el("div");
    if (!d.ok) {
      head.appendChild(el("span", "vks-badge bad", "OUT OF SUPPORTED SUBSET"));
      box.appendChild(head);
      box.appendChild(el("p", "vks-ce", d.error || "unsupported"));
      setStatus("This input is outside the verified subset.", "warn");
      $(".vks-prove").disabled = true;
      return;
    }
    if (d.contract_holds) {
      head.appendChild(el("span", "vks-badge ok", "CONTRACT PROVED for all inputs"));
      box.appendChild(head);
      box.appendChild(el("p", null, d.note || ""));
      $(".vks-prove").disabled = true;
      setStatus("Z3 proved the contract holds for every input — nothing to fix.", "ok");
    } else {
      head.appendChild(el("span", "vks-badge bad", "CONTRACT VIOLATED — real counterexample"));
      box.appendChild(head);
      var kv = el("dl", "vks-kv");
      Object.keys(d.counterexample || {}).forEach(function (k) {
        kv.appendChild(el("dt", null, k)); kv.appendChild(el("dd", null, JSON.stringify(d.counterexample[k])));
      });
      box.appendChild(kv);
      box.appendChild(el("p", null, d.note || ""));
      $(".vks-prove").disabled = !state.live;
      setStatus(state.live ? "Step 2: let Claude rewrite it, then watch Z3 prove the fix for all inputs."
        : "Download the signed proof below and re-check it on your own machine.", "ok");
    }
    proofButton(box);
  }

  // The visitor's own check as a signed ZIP: certificate.json + recheck.py, which verifies the signature against
  // the key you pin and replays the evidence (the counterexample, or a random spot check of the proof).
  function proofButton(box) {
    var c = currentContract();
    var b = el("button", "ks-btn", "Download signed proof (ZIP)");
    b.type = "button";
    var note = el("p", "vks-ce", "Then: pip install cryptography, and run the 3 lines in its README (about a second).");
    b.addEventListener("click", function () {
      b.disabled = true; b.textContent = "Signing…";
      fetch(BASE + "/vericoding-keystone/certificate", { method: "POST", credentials: "omit",
        headers: { "content-type": "application/json" }, body: JSON.stringify(c) })
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.blob(); })
        .then(function (blob) {
          var a = document.createElement("a");
          a.href = URL.createObjectURL(blob); a.download = "vericoding-proof.zip";
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
          b.textContent = "Downloaded: vericoding-proof.zip";
        })
        .catch(function () { b.textContent = "Could not sign this one; try again"; })
        .then(function () { b.disabled = false; });
    });
    box.appendChild(b); box.appendChild(note);
  }

  function showRecord(rec) {
    var out = $(".vks-result"); out.textContent = "";
    var ok = rec.verdict === "VERIFIED_PROOF";
    out.appendChild(el("span", "vks-badge " + (ok ? "ok" : "bad"),
      ok ? "VERIFIED PROOF — contract proved for all inputs, signed" : String(rec.verdict)));
    if (ok) out.appendChild(el("p", null, "RECORDED · record #" + rec.sequence + " in the signed CAIN-42 ledger. " +
      "The counterexample that proved the bug, the rewritten function, the Z3 proof of the rewrite and the " +
      "signature are all in the record."));
    var kv = el("dl", "vks-kv");
    function row(k, v) { if (v === undefined || v === null || v === "") return; kv.appendChild(el("dt", null, k)); kv.appendChild(el("dd", null, v)); }
    row("bug gave", JSON.stringify((rec.proof_before || {}).counterexample || {}));
    row("after Z3 check", rec.proof_after ? (rec.proof_after.contract_holds ? "PROVED (contract holds)" : (rec.proof_after.error || "not proved")) : "—");
    row("model", rec.claude && rec.claude.model);
    row("record #", rec.sequence);
    row("record hash", rec.record_hash);
    row("chained to", rec.prev_record_hash);
    row("Ed25519 signature", rec.signature_b64);
    out.appendChild(kv);
    (rec.reasons || []).forEach(function (r) { out.appendChild(el("p", "vks-ce", "• " + r)); });
    if (rec.explanation) out.appendChild(el("p", null, rec.explanation));
    var acts = el("div", "vks-actions");
    var vb = el("button", "vks-btn", "Verify this proof");
    var vo = el("span", "vks-status");
    vb.addEventListener("click", function () {
      vb.disabled = true;
      api("GET", "/vericoding-keystone/verify/" + encodeURIComponent(rec.run_id)).then(function (r) {
        vb.disabled = false;
        vo.className = "vks-status " + (r.body.valid ? "ok" : "err");
        vo.textContent = r.body.valid ? "✓ hash recomputed, signature checked against the pinned key, chain link intact."
          : "✗ does not verify: " + (r.body.problems || [r.body.detail]).join("; ");
      });
    });
    acts.appendChild(vb); acts.appendChild(vo);
    var dl = el("a", "vks-btn", "⬇ Evidence pack (ZIP)");
    dl.href = BASE + "/vericoding-keystone/runs/" + encodeURIComponent(rec.run_id) + "/bundle";
    dl.setAttribute("download", ""); acts.appendChild(dl);
    out.appendChild(acts);
    window.dispatchEvent(new CustomEvent("vericoding-keystone:recorded"));
  }

  function selectSample(id) {
    state.mode = "sample";
    state.current = state.samples.filter(function (s) { return s.id === id; })[0];
    root.querySelectorAll(".vks-tab").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-id") === id ? "true" : "false"); });
    $(".vks-src").value = state.current.source;
    $(".vks-pre").value = state.current.precondition;
    $(".vks-post").value = state.current.postcondition;
    $(".vks-result").textContent = ""; $(".vks-prove").disabled = true;
    setStatus("Step 1: let Z3 ask whether this function satisfies its contract for every input.", "");
  }

  function check() {
    var c = currentContract();
    $(".vks-check").disabled = true;
    setStatus("Solving the contract with Z3…", "");
    var req = (state.mode === "sample" && state.current)
      ? api("POST", "/vericoding-keystone/check", { sample_id: state.current.id })
      : api("POST", "/vericoding-keystone/check-source", c);
    req.then(function (r) { $(".vks-check").disabled = false; renderCheck(r); });
  }
  function prove() {
    var c = currentContract();
    $(".vks-prove").disabled = true; $(".vks-check").disabled = true;
    setStatus("Claude is rewriting the function; Z3 will prove it… (about a minute)", "");
    var req = (state.mode === "sample" && state.current)
      ? api("POST", "/vericoding-keystone/prove", { sample_id: state.current.id })
      : api("POST", "/vericoding-keystone/prove-source", c);
    req.then(function (r) {
      $(".vks-prove").disabled = false; $(".vks-check").disabled = false;
      if (r.status !== 200) { setStatus((r.body && r.body.detail) || "This run could not complete.", "err"); return; }
      showRecord(r.body);
      setStatus(r.body.verdict === "VERIFIED_PROOF" ? "Done: proven for all inputs and recorded." :
        "Done: see why this run was not verified.", r.body.verdict === "VERIFIED_PROOF" ? "ok" : "warn");
    });
  }

  root.querySelector(".vks-check").addEventListener("click", check);
  root.querySelector(".vks-prove").addEventListener("click", prove);
  [".vks-src", ".vks-pre", ".vks-post"].forEach(function (sel) {
    root.querySelector(sel).addEventListener("input", function () { state.mode = "custom"; state.current = null; });
  });

  api("GET", "/vericoding-keystone/samples").then(function (r) {
    if (r.status !== 200) { setStatus("The demo is starting up; try again in a moment.", "err"); return; }
    state.samples = r.body.samples;
    state.live = !!r.body.live_fixing;
    var tabs = root.querySelector(".vks-tabs");
    state.samples.forEach(function (s) {
      var b = el("button", "vks-tab", s.title);
      b.setAttribute("role", "tab"); b.setAttribute("data-id", s.id);
      b.addEventListener("click", function () { selectSample(s.id); });
      tabs.appendChild(b);
    });
    if (!state.live) $(".vks-prove").title = "live fixing is switched on shortly; the Z3 check works now";
    selectSample(state.samples[0].id);
  });
})();

/* VeriCoding KEYSTONE — Auditor's desk: re-check any signed proof with the pinned key. */
(function () {
  "use strict";
  var BASE = /(^|\.)clawx\.click$/.test(location.hostname) ? "/api/v1" : "";
  var root = document.getElementById("vericoding-keystone");
  if (!root) return;
  var $ = function (s) { return root.querySelector(s); };
  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined && x !== null) e.textContent = String(x); return e; };
  function api(m, p, b) { return fetch(BASE + p, { method: m, headers: b ? { "content-type": "application/json" } : {}, body: b ? JSON.stringify(b) : undefined, credentials: "omit" }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); }); }
  function setStatus(t, k) { var s = $(".vksa-status"); if (!s) return; s.className = "ks-status vksa-status" + (k ? " ks-" + k : ""); s.textContent = t; }
  function loadRuns() {
    api("GET", "/vericoding-keystone/runs?limit=15").then(function (r) {
      var box = $(".vksa-list"); if (!box) return; box.textContent = "";
      if (r.status !== 200 || !r.body.runs || !r.body.runs.length) { box.appendChild(el("p", "ks-note", "No signed proofs yet \u2014 run a fix above.")); return; }
      r.body.runs.forEach(function (x) {
        var row = el("div", "ks-run");
        row.appendChild(el("b", "ks-run-v " + (x.verdict === "VERIFIED_PROOF" ? "ks-pass" : "ks-nopass"), x.verdict));
        row.appendChild(el("span", "ks-run-m", " " + (x.function || x.sample_id || "") + " \u00b7 record #" + x.sequence));
        var dl = el("a", "ks-btn", "ZIP"); dl.href = BASE + "/vericoding-keystone/runs/" + encodeURIComponent(x.run_id) + "/bundle"; dl.setAttribute("download", ""); row.appendChild(dl);
        box.appendChild(row);
      });
    });
  }
  var vbtn = $(".vksa-verify");
  if (vbtn) vbtn.addEventListener("click", function () {
    var t = $(".vksa-input").value.trim(); if (!t) { setStatus("Paste a record (JSON) first.", "warn"); return; }
    var rec; try { rec = JSON.parse(t); } catch (e) { setStatus("That is not valid JSON.", "warn"); return; }
    setStatus("Recomputing the hash and checking the signature against the pinned key\u2026", "busy");
    api("POST", "/vericoding-keystone/verify", { record: rec }).then(function (r) {
      if (r.status !== 200) { setStatus(r.body.detail || "Could not verify that.", "warn"); return; }
      setStatus(r.body.valid
        ? "\u2713 VALID \u2014 hash recomputed, Ed25519 signature checks against the pinned key, chain link and source digests intact."
        : "\u2717 INVALID \u2014 " + (r.body.problems || []).join("; "), r.body.valid ? "ok" : "warn");
    }).catch(function () { setStatus("Could not reach the server.", "warn"); });
  });
  loadRuns();
  window.addEventListener("vericoding-keystone:recorded", loadRuns);
  var _t = setInterval(function () { if (!document.hidden) loadRuns(); }, 20000);
  window.addEventListener("pagehide", function () { clearInterval(_t); });
})();

/* VeriCoding KEYSTONE — Console: the proof ledger, every number read from the signed records. */
(function () {
  "use strict";
  var BASE = /(^|\.)clawx\.click$/.test(location.hostname) ? "/api/v1" : "";
  var root = document.getElementById("vericoding-keystone");
  if (!root) return;
  var $ = function (s) { return root.querySelector(s); };
  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined && x !== null) e.textContent = String(x); return e; };
  function api(m, p, b) { return fetch(BASE + p, { method: m, headers: b ? { "content-type": "application/json" } : {}, body: b ? JSON.stringify(b) : undefined, credentials: "omit" }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); }); }
  function setStatus(t, k) { var s = $(".vksc-status"); if (!s) return; s.className = "ks-status vksc-status" + (k ? " ks-" + k : ""); s.textContent = t; }
  function tile(wrap, k, v, cls) { if (v === undefined || v === null || v === "") return; var c = el("div", "ksc-tile" + (cls ? " " + cls : "")); c.appendChild(el("span", "ksc-tk", k)); c.appendChild(el("span", "ksc-tv", v)); wrap.appendChild(c); }
  function renderStats(b) {
    var L = b.ledger || {};
    var box = $(".vksc-metrics"); box.textContent = "";
    var intact = !!(b.chain && b.chain.valid);
    tile(box, "signed records", L.records);
    tile(box, "verified proofs", L.verified_proofs, "ksc-ok");
    tile(box, "bugs proved", L.bugs_proved);
    tile(box, "evidence chain", b.chain ? (intact ? "INTACT" : "BROKEN") : "\u2014", intact ? "ksc-ok" : "ksc-bad");
    tile(box, "not verified", (L.verdicts && L.verdicts.NOT_VERIFIED) || 0);
    var tax = $(".vksc-taxonomy"); tax.textContent = "";
    var fns = L.functions || {}, keys = Object.keys(fns);
    if (!keys.length) { tax.appendChild(el("p", "ks-note", "No proof recorded yet \u2014 run a fix above.")); }
    keys.sort(function (a, b) { return fns[b] - fns[a]; }).forEach(function (k) {
      var row = el("div", "ksc-tax-row");
      row.appendChild(el("span", "ksc-tax-name", k));
      row.appendChild(el("span", "ksc-tax-count", fns[k]));
      tax.appendChild(row);
    });
    var ctl = $(".vksc-controls"); ctl.textContent = "";
    [["live fixing", b.live_fixing ? "ON" : "OFF \u00b7 Z3 check still live"], ["daily cap", b.daily_cap + " runs/day"],
     ["per visitor", b.per_visitor_per_hour + "/hour"], ["model", b.model], ["engine", b.engine],
     ["record schema", b.record_schema], ["signing key", b.public_key_fingerprint],
     ["first record", L.first_at], ["latest record", L.last_at]
    ].forEach(function (kv) {
      if (kv[1] === undefined || kv[1] === null) return;
      var row = el("div", "ksc-ctl");
      row.appendChild(el("span", "ksc-ck", kv[0]));
      row.appendChild(el("code", "ksc-cv", kv[1]));
      ctl.appendChild(row);
    });
  }
  function renderFeed() {
    api("GET", "/vericoding-keystone/runs?limit=12").then(function (r) {
      var box = $(".vksc-feed"); box.textContent = "";
      var runs = (r.body && r.body.runs) || [];
      if (!runs.length) { box.appendChild(el("p", "ks-note", "No signed proof yet \u2014 run a fix above and watch this fill.")); return; }
      runs.forEach(function (x) {
        var row = el("div", "ksc-feed-row");
        row.appendChild(el("b", "ksc-fv " + (x.verdict === "VERIFIED_PROOF" ? "ksc-ok" : "ksc-warn"), x.verdict));
        row.appendChild(el("span", "ksc-fp", " " + (x.function || x.sample_id || "")));
        row.appendChild(el("span", "ksc-fm", " #" + x.sequence + " \u00b7 " + (x.at || "")));
        var dl = el("a", "ks-btn", "ZIP"); dl.href = BASE + "/vericoding-keystone/runs/" + encodeURIComponent(x.run_id) + "/bundle"; dl.setAttribute("download", ""); row.appendChild(dl);
        box.appendChild(row);
      });
    });
  }
  function load() { api("GET", "/vericoding-keystone/stats").then(function (r) { if (r.status === 200) renderStats(r.body); else setStatus("The console could not read the ledger right now.", "warn"); }); renderFeed(); }
  var rb = $(".vksc-refresh");
  if (rb) rb.addEventListener("click", function () { load(); setStatus("Reading the signed ledger\u2026", "busy"); setTimeout(function () { setStatus("Live.", "ok"); }, 400); });
  var all = $(".vksc-verify-all");
  if (all) all.addEventListener("click", function () {
    all.disabled = true;
    setStatus("Recomputing every record's hash, signature, chain link and source digests\u2026", "busy");
    api("GET", "/vericoding-keystone/ledger/verify").then(function (r) {
      all.disabled = false;
      if (r.status !== 200) { setStatus(r.body.detail || "Could not verify the ledger.", "warn"); return; }
      var b = r.body;
      if (b.records === 0) { setStatus("No record to verify yet \u2014 run a fix above.", ""); return; }
      if (b.valid) { setStatus("\u2713 ENTIRE LEDGER VALID \u2014 " + b.records + " record(s): every SHA-256 content hash recomputed, every Ed25519 signature checked against the pinned key (" + b.public_key_fingerprint + "), every chain link and source digest intact.", "ok"); }
      else { var why = (b.results[b.broken_at] && b.results[b.broken_at].problems) || []; setStatus("\u2717 LEDGER BROKEN at record #" + b.broken_at + " \u2014 " + why.join("; "), "warn"); }
    }).catch(function () { all.disabled = false; setStatus("Could not reach the server.", "warn"); });
  });
  load();
  window.addEventListener("vericoding-keystone:recorded", load);
  var _t = setInterval(function () { if (!document.hidden) load(); }, 15000);
  window.addEventListener("pagehide", function () { clearInterval(_t); });
})();
