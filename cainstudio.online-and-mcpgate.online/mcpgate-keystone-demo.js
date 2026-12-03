/* MCPGate KEYSTONE live demo: the MCP security scanner finds a poisoned or unsafe MCP tool definition, Claude
   hardens it, the same scanner proves the hardening was clean, and CAIN-42 signs the record.
   Talks only to /mcpgate-keystone/* on this site. Every value from the server is inserted with textContent. */
(function () {
  "use strict";
  // clawx.click routes only /api/ to the gateway; the other sites also serve these routes at the root.
  var BASE = /(^|\.)clawx\.click$/.test(location.hostname) ? "/api/v1" : "";
  var root = document.getElementById("mcpgate-keystone-demo");
  if (!root) return;
  var $ = function (s) { return root.querySelector(s); };
  var el = function (tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  };
  var state = { samples: [], current: null, live: false, findings: 0, mode: "sample" };

  var CSS = [
    '.mks{margin-top:8px}',
    '.mks-toolbar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:10px}',
    '.mks-tabs{display:flex;flex-wrap:wrap;gap:7px}',
    '.mks-tab{background:#0d1328;border:1px solid #1a2342;color:#c3ccdf;border-radius:8px;padding:7px 11px;font:700 12px/1 ui-monospace,Menlo,monospace;cursor:pointer}',
    '.mks-tab[aria-selected="true"]{background:linear-gradient(135deg,#0e7490,#22d3ee);color:#04121a;border-color:transparent}',
    '.mks-btn{background:#111a2e;color:#cfe0f5;border:1px solid #26324f;border-radius:8px;padding:9px 14px;font:800 13px/1 ui-monospace,Menlo,monospace;cursor:pointer}',
    '.mks-btn.primary{background:linear-gradient(135deg,#0e7490,#22d3ee);color:#04121a;border-color:transparent}',
    '.mks-btn:disabled{opacity:.5;cursor:default}',
    '.mks-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}',
    '@media(max-width:880px){.mks-body{grid-template-columns:1fr}}',
    '.mks-pane{border:1px solid #1a2342;border-radius:12px;background:#070b13;padding:12px}',
    '.mks-ph{font:700 11px/1.4 ui-monospace,Menlo,monospace;letter-spacing:.1em;text-transform:uppercase;color:#7c86a6;margin-bottom:8px}',
    '.mks-code{width:100%;box-sizing:border-box;min-height:220px;background:#05080f;border:1px solid #1e293b;border-radius:8px;color:#d7e3f4;font:12.5px/1.55 ui-monospace,Menlo,monospace;padding:11px;resize:vertical;white-space:pre;overflow:auto}',
    '.mks-status{font:12.5px/1.45 ui-monospace,Menlo,monospace;color:#93a1bb;margin:10px 0}',
    '.mks-status.ok{color:#3fb68b}.mks-status.warn{color:#e0b842}.mks-status.err{color:#ff7b8a}',
    '.mks-badge{display:inline-block;font:800 12px/1 ui-monospace,Menlo,monospace;padding:6px 10px;border-radius:7px;border:1px solid}',
    '.mks-badge.high{color:#ff7b8a;border-color:rgba(255,123,138,.55);background:#2a1013}',
    '.mks-badge.medium{color:#e0b842;border-color:rgba(224,184,66,.55);background:#2a2410}',
    '.mks-badge.low{color:#7ad2f0;border-color:rgba(122,210,240,.5);background:#0d2a33}',
    '.mks-badge.ok{color:#3fb68b;border-color:rgba(63,182,139,.55);background:#0f2a20}',
    '.mks-find{border:1px solid #2a1520;border-left:4px solid #ff7b8a;border-radius:8px;background:#12080d;padding:10px 12px;margin:8px 0}',
    '.mks-find .h{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font:12px/1.4 ui-monospace,Menlo,monospace}',
    '.mks-find p{margin:6px 0 0;color:#cbd5e1;font-size:13px}',
    '.mks-find .loc{color:#8b94ad}',
    '.mks-kv{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;margin:10px 0;font-size:12.5px}',
    '.mks-kv dt{color:#7c86a6;font:600 11px/1.7 ui-monospace,Menlo,monospace}',
    '.mks-kv dd{margin:0;color:#dbe5f5;overflow-wrap:anywhere;font-family:ui-monospace,Menlo,monospace}',
    '.mks-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:10px}'
  ].join('\n');
  function injectCSS() {
    if (root._styled) return;
    var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); root._styled = true;
  }

  function api(method, path, body) {
    return fetch(BASE + path, {
      method: method,
      headers: body ? { "content-type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
      credentials: "omit"
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); });
  }

  function setStatus(t, kind) { var s = $(".mks-status"); s.className = "mks-status" + (kind ? " " + kind : ""); s.textContent = t; }

  function toolJSON() {
    if (state.mode === "sample" && state.current) return JSON.stringify(state.current.tool, null, 2);
    return $(".mks-code-input").value;
  }
  function parsedTool() {
    var t = toolJSON();
    try { return JSON.parse(t); } catch (e) { return null; }
  }

  function renderFindings(res) {
    var box = $(".mks-findings");
    box.textContent = "";
    if (res.status !== 200) { setStatus((res.body && res.body.detail) || "The scan could not run.", "err"); return; }
    var d = res.body;
    var head = el("div");
    var lvl = String(d.risk_level || "low").toLowerCase();
    head.appendChild(el("span", "mks-badge " + (lvl === "high" ? "high" : lvl === "medium" ? "medium" : "ok"),
      "RISK: " + String(d.risk_level).toUpperCase() + " (" + d.risk_score + ")"));
    var hsp = el("span", null, "  " + d.finding_count + " finding(s) · " + d.scanned_ms + " ms, live");
    hsp.style.color = "#8b94ad"; hsp.style.marginLeft = "10px"; hsp.style.fontSize = "12.5px";
    head.appendChild(hsp);
    box.appendChild(head);
    (d.findings || []).forEach(function (f) {
      var c = el("div", "mks-find");
      var h = el("div", "h");
      h.appendChild(el("span", "mks-badge " + String(f.severity).toLowerCase(), String(f.severity).toUpperCase()));
      h.appendChild(el("span", null, f.type));
      var loc = el("span", "loc", " " + f.location);
      h.appendChild(loc);
      c.appendChild(h);
      c.appendChild(el("p", null, f.detail));
      box.appendChild(c);
    });
    if (!(d.findings || []).length) {
      box.appendChild(el("p", null, "No pattern fired. A clean scan means these checks did not fire; it is not a " +
        "formal proof that the tool is safe."));
    }
    state.findings = d.finding_count;
    $(".mks-harden").disabled = !d.finding_count;
    setStatus(d.finding_count
      ? "Step 2: let Claude harden it, then the scanner proves the hardening."
      : "Nothing to harden in this definition.", d.finding_count ? "ok" : "");
  }

  function showRecord(rec) {
    var out = $(".mks-result");
    out.textContent = "";
    var verified = rec.verdict === "VERIFIED_HARDENING";
    var badge = el("span", "mks-badge " + (verified ? "ok" : "high"),
      verified ? "VERIFIED HARDENING — proved and signed" : String(rec.verdict));
    out.appendChild(badge);
    if (verified) {
      out.appendChild(el("p", null, "RECORDED · this hardening is record #" + rec.sequence + " in the signed CAIN-42 " +
        "ledger. The finding, the hardened definition, the scanner's second opinion and the verdict are all in the record."));
    }
    var kv = el("dl", "mks-kv");
    function row(k, v) { if (v === undefined || v === null || v === "") return; kv.appendChild(el("dt", null, k)); kv.appendChild(el("dd", null, v)); }
    row("findings before", rec.scanner_before && rec.scanner_before.finding_count);
    row("findings after", rec.scanner_after && rec.scanner_after.finding_count);
    row("risk before → after", (rec.scanner_before && rec.scanner_before.risk_score) + " → " +
      (rec.scanner_after ? rec.scanner_after.risk_score : "—"));
    row("model", rec.claude && rec.claude.model);
    row("record #", rec.sequence);
    row("record hash", rec.record_hash);
    row("chained to", rec.prev_record_hash);
    row("Ed25519 signature", rec.signature_b64);
    out.appendChild(kv);
    (rec.reasons || []).forEach(function (r) { out.appendChild(el("p", null, "• " + r)); });
    if (rec.explanation) { out.appendChild(el("p", null, rec.explanation)); }
    var acts = el("div", "mks-actions");
    var vb = el("button", "mks-btn", "Verify this proof");
    var vo = el("span", "mks-status");
    vb.addEventListener("click", function () {
      vb.disabled = true;
      api("GET", "/mcpgate-keystone/verify/" + encodeURIComponent(rec.run_id)).then(function (r) {
        vb.disabled = false;
        vo.className = "mks-status " + (r.body.valid ? "ok" : "err");
        vo.textContent = r.body.valid ? "✓ hash recomputed, signature checked against the pinned key, chain link intact."
          : "✗ does not verify: " + (r.body.problems || [r.body.detail]).join("; ");
      });
    });
    acts.appendChild(vb);
    acts.appendChild(vo);
    var dl = el("a", "mks-btn", "⬇ Evidence pack (ZIP)");
    dl.href = BASE + "/mcpgate-keystone/runs/" + encodeURIComponent(rec.run_id) + "/bundle";
    dl.setAttribute("download", "");
    acts.appendChild(dl);
    out.appendChild(acts);
    window.dispatchEvent(new CustomEvent("mcpgate-keystone:recorded"));
  }

  function selectSample(id) {
    state.mode = "sample";
    state.current = state.samples.filter(function (s) { return s.id === id; })[0];
    root.querySelectorAll(".mks-tab").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-id") === id ? "true" : "false"); });
    $(".mks-code-input").value = JSON.stringify(state.current.tool, null, 2);
    $(".mks-findings").textContent = "";
    $(".mks-result").textContent = "";
    $(".mks-harden").disabled = true;
    setStatus("Step 1: let the MCP security scanner read this tool definition.", "");
  }

  function scan() {
    var tool = parsedTool();
    if (!tool) { setStatus("The definition is not valid JSON.", "err"); return; }
    $(".mks-scan").disabled = true;
    setStatus("Scanning the tool definition, live…", "");
    var req = state.mode === "sample" && state.current
      ? api("POST", "/mcpgate-keystone/scan", { sample_id: state.current.id })
      : api("POST", "/mcpgate-keystone/scan-source", { tool: tool });
    req.then(function (r) { $(".mks-scan").disabled = false; renderFindings(r); });
  }
  function harden() {
    var tool = parsedTool();
    if (!tool) { setStatus("The definition is not valid JSON.", "err"); return; }
    $(".mks-harden").disabled = true;
    $(".mks-scan").disabled = true;
    setStatus("Claude is hardening your definition; the scanner will prove it… (about a minute)", "");
    var req = state.mode === "sample" && state.current
      ? api("POST", "/mcpgate-keystone/harden", { sample_id: state.current.id })
      : api("POST", "/mcpgate-keystone/harden-source", { tool: tool });
    req.then(function (r) {
      $(".mks-harden").disabled = false;
      $(".mks-scan").disabled = false;
      if (r.status !== 200) { setStatus((r.body && r.body.detail) || "This run could not complete.", "err"); return; }
      var rec = r.body;
      showRecord(rec);
      if (rec.scanner_after) renderFindingsAfter(rec);
      setStatus(rec.verdict === "VERIFIED_HARDENING" ? "Done: found, hardened and recorded." :
        "Done: see why this run was not verified.", rec.verdict === "VERIFIED_HARDENING" ? "ok" : "warn");
    });
  }
  function renderFindingsAfter(rec) {
    var box = $(".mks-findings");
    if (!rec.scanner_after) return;
    box.appendChild(el("p", null, "Scanner re-read the hardened definition: " +
      rec.scanner_after.finding_count + " finding(s), risk " + rec.scanner_after.risk_score + "."));
  }

  injectCSS();
  var codeTa = root.querySelector(".mks-code-input");
  root.querySelector(".mks-scan").addEventListener("click", scan);
  root.querySelector(".mks-harden").addEventListener("click", harden);
  codeTa.addEventListener("input", function () { state.mode = "custom"; state.current = null; $(".mks-harden").disabled = true; });

  api("GET", "/mcpgate-keystone/samples").then(function (r) {
    if (r.status !== 200) { setStatus("The demo is starting up; try again in a moment.", "err"); return; }
    state.samples = r.body.samples;
    state.live = !!r.body.live_hardening;
    var tabs = root.querySelector(".mks-tabs");
    state.samples.forEach(function (s) {
      var b = el("button", "mks-tab", s.title);
      b.setAttribute("role", "tab");
      b.setAttribute("data-id", s.id);
      b.addEventListener("click", function () { selectSample(s.id); });
      tabs.appendChild(b);
    });
    if (!state.live) $(".mks-harden").title = "live hardening is switched on shortly; the scan works now";
    selectSample(state.samples[0].id);
  });
})();

/* MCPGate KEYSTONE — Auditor's desk: re-check any signed record with the pinned key. */
(function () {
  "use strict";
  var BASE = /(^|\.)clawx\.click$/.test(location.hostname) ? "/api/v1" : "";
  var root = document.getElementById("mcpgate-keystone");
  if (!root) return;
  var $ = function (s) { return root.querySelector(s); };
  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined && x !== null) e.textContent = String(x); return e; };
  function api(m, p, b) { return fetch(BASE + p, { method: m, headers: b ? { "content-type": "application/json" } : {}, body: b ? JSON.stringify(b) : undefined, credentials: "omit" }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); }); }
  function setStatus(t, k) { var s = $(".mksa-status"); if (!s) return; s.className = "ks-status mksa-status" + (k ? " ks-" + k : ""); s.textContent = t; }
  function loadRuns() {
    api("GET", "/mcpgate-keystone/runs?limit=15").then(function (r) {
      var box = $(".mksa-list"); if (!box) return; box.textContent = "";
      if (r.status !== 200 || !r.body.runs || !r.body.runs.length) { box.appendChild(el("p", "ks-note", "No signed records yet \u2014 run a hardening above.")); return; }
      r.body.runs.forEach(function (x) {
        var row = el("div", "ks-run");
        row.appendChild(el("b", "ks-run-v " + (x.verdict === "VERIFIED_HARDENING" ? "ks-pass" : "ks-nopass"), x.verdict));
        row.appendChild(el("span", "ks-run-m", " " + (x.tool_name || x.sample_id || "") + " \u00b7 record #" + x.sequence));
        var dl = el("a", "ks-btn", "ZIP"); dl.href = BASE + "/mcpgate-keystone/runs/" + encodeURIComponent(x.run_id) + "/bundle"; dl.setAttribute("download", ""); row.appendChild(dl);
        box.appendChild(row);
      });
    });
  }
  var vbtn = $(".mksa-verify");
  if (vbtn) vbtn.addEventListener("click", function () {
    var t = $(".mksa-input").value.trim(); if (!t) { setStatus("Paste a record (JSON) first.", "warn"); return; }
    var rec; try { rec = JSON.parse(t); } catch (e) { setStatus("That is not valid JSON.", "warn"); return; }
    setStatus("Recomputing the hash and checking the signature against the pinned key\u2026", "busy");
    api("POST", "/mcpgate-keystone/verify", { record: rec }).then(function (r) {
      if (r.status !== 200) { setStatus(r.body.detail || "Could not verify that.", "warn"); return; }
      setStatus(r.body.valid
        ? "\u2713 VALID \u2014 hash recomputed, Ed25519 signature checks against the pinned key, chain link and definition digests intact."
        : "\u2717 INVALID \u2014 " + (r.body.problems || []).join("; "), r.body.valid ? "ok" : "warn");
    }).catch(function () { setStatus("Could not reach the server.", "warn"); });
  });
  loadRuns();
  window.addEventListener("mcpgate-keystone:recorded", loadRuns);
  var _t = setInterval(function () { if (!document.hidden) loadRuns(); }, 20000);
  window.addEventListener("pagehide", function () { clearInterval(_t); });
})();

/* MCPGate KEYSTONE — Console: the ledger, every number read from the signed records. */
(function () {
  "use strict";
  var BASE = /(^|\.)clawx\.click$/.test(location.hostname) ? "/api/v1" : "";
  var root = document.getElementById("mcpgate-keystone");
  if (!root) return;
  var $ = function (s) { return root.querySelector(s); };
  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined && x !== null) e.textContent = String(x); return e; };
  function api(m, p, b) { return fetch(BASE + p, { method: m, headers: b ? { "content-type": "application/json" } : {}, body: b ? JSON.stringify(b) : undefined, credentials: "omit" }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); }); }
  function setStatus(t, k) { var s = $(".mksc-status"); if (!s) return; s.className = "ks-status mksc-status" + (k ? " ks-" + k : ""); s.textContent = t; }
  function tile(wrap, k, v, cls) { if (v === undefined || v === null || v === "") return; var c = el("div", "ksc-tile" + (cls ? " " + cls : "")); c.appendChild(el("span", "ksc-tk", k)); c.appendChild(el("span", "ksc-tv", v)); wrap.appendChild(c); }
  function renderStats(b) {
    var L = b.ledger || {};
    var box = $(".mksc-metrics"); box.textContent = "";
    var intact = !!(b.chain && b.chain.valid);
    tile(box, "signed records", L.records);
    tile(box, "verified hardenings", L.verified_hardenings, "ksc-ok");
    tile(box, "defects recorded", L.defects_recorded);
    tile(box, "evidence chain", b.chain ? (intact ? "INTACT" : "BROKEN") : "\u2014", intact ? "ksc-ok" : "ksc-bad");
    tile(box, "not verified", (L.verdicts && L.verdicts.NOT_VERIFIED) || 0);
    var tax = $(".mksc-taxonomy"); tax.textContent = "";
    var types = L.finding_types || {}, keys = Object.keys(types);
    if (!keys.length) { tax.appendChild(el("p", "ks-note", "No finding recorded yet \u2014 run a hardening above.")); }
    keys.sort(function (a, b) { return types[b] - types[a]; }).forEach(function (k) {
      var row = el("div", "ksc-tax-row");
      row.appendChild(el("span", "ksc-tax-name", k));
      row.appendChild(el("span", "ksc-tax-count", types[k]));
      tax.appendChild(row);
    });
    var ctl = $(".mksc-controls"); ctl.textContent = "";
    [["live hardening", b.live_hardening ? "ON" : "OFF \u00b7 scanner still live"], ["daily cap", b.daily_cap + " runs/day"],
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
    api("GET", "/mcpgate-keystone/runs?limit=12").then(function (r) {
      var box = $(".mksc-feed"); box.textContent = "";
      var runs = (r.body && r.body.runs) || [];
      if (!runs.length) { box.appendChild(el("p", "ks-note", "No signed record yet \u2014 run a hardening above and watch this fill.")); return; }
      runs.forEach(function (x) {
        var row = el("div", "ksc-feed-row");
        row.appendChild(el("b", "ksc-fv " + (x.verdict === "VERIFIED_HARDENING" ? "ksc-ok" : "ksc-warn"), x.verdict));
        row.appendChild(el("span", "ksc-fp", " " + (x.tool_name || x.sample_id || "")));
        row.appendChild(el("span", "ksc-fm", " #" + x.sequence + " \u00b7 " + (x.at || "")));
        var dl = el("a", "ks-btn", "ZIP"); dl.href = BASE + "/mcpgate-keystone/runs/" + encodeURIComponent(x.run_id) + "/bundle"; dl.setAttribute("download", ""); row.appendChild(dl);
        box.appendChild(row);
      });
    });
  }
  function load() { api("GET", "/mcpgate-keystone/stats").then(function (r) { if (r.status === 200) renderStats(r.body); else setStatus("The console could not read the ledger right now.", "warn"); }); renderFeed(); }
  var rb = $(".mksc-refresh");
  if (rb) rb.addEventListener("click", function () { load(); setStatus("Reading the signed ledger\u2026", "busy"); setTimeout(function () { setStatus("Live.", "ok"); }, 400); });
  var all = $(".mksc-verify-all");
  if (all) all.addEventListener("click", function () {
    all.disabled = true;
    setStatus("Recomputing every record's hash, signature, chain link and definition digests\u2026", "busy");
    api("GET", "/mcpgate-keystone/ledger/verify").then(function (r) {
      all.disabled = false;
      if (r.status !== 200) { setStatus(r.body.detail || "Could not verify the ledger.", "warn"); return; }
      var b = r.body;
      if (b.records === 0) { setStatus("No record to verify yet \u2014 run a hardening above.", ""); return; }
      if (b.valid) { setStatus("\u2713 ENTIRE LEDGER VALID \u2014 " + b.records + " record(s): every SHA-256 content hash recomputed, every Ed25519 signature checked against the pinned key (" + b.public_key_fingerprint + "), every chain link and definition digest intact.", "ok"); }
      else { var why = (b.results[b.broken_at] && b.results[b.broken_at].problems) || []; setStatus("\u2717 LEDGER BROKEN at record #" + b.broken_at + " \u2014 " + why.join("; "), "warn"); }
    }).catch(function () { all.disabled = false; setStatus("Could not reach the server.", "warn"); });
  });
  load();
  window.addEventListener("mcpgate-keystone:recorded", load);
  var _t = setInterval(function () { if (!document.hidden) load(); }, 15000);
  window.addEventListener("pagehide", function () { clearInterval(_t); });
})();
