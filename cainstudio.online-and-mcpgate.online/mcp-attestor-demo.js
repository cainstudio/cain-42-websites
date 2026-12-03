/* MCP-Attestor demo: scan an MCP tool descriptor, probe its handler inside
   the bubblewrap sandbox, and sign a VERIFIED_ATTESTATION / NOT_VERIFIED record.
   Talks only to /mcp-attestor/* on this site. Every server value is inserted
   with textContent, never as HTML. (Mirrors keystone-demo.js.) */
(function () {
  "use strict";
  var root = document.getElementById("mcp-attestor");
  if (!root) return;
  var $ = function (sel) { return root.querySelector(sel); };
  var el = function (tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  };
  var state = { samples: [], current: null, findings: [] };

  function api(method, path, body) {
    return fetch(path, {
      method: method,
      headers: body ? { "content-type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
      credentials: "omit"
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; });
    });
  }

  /* ---- tool-tab switching (builder / auditor / console) ---- */
  function selectPane(name) {
    root.querySelectorAll(".ks-tool").forEach(function (b) {
      b.classList.toggle("ks-tool-active", b.getAttribute("data-tab") === name);
      b.setAttribute("aria-selected", b.getAttribute("data-tab") === name ? "true" : "false");
    });
    root.querySelectorAll(".ks-toolpane").forEach(function (p) {
      p.style.display = p.getAttribute("data-tab") === name ? "block" : "none";
    });
  }
  root.querySelectorAll(".ks-tool").forEach(function (b) {
    b.addEventListener("click", function () { selectPane(b.getAttribute("data-tab")); });
  });
  selectPane("builder");

  function stage(key, st) {
    var e = root.querySelector('.ma-st[data-k="' + key + '"]');
    if (!e) return;
    e.classList.remove("ks-st-active", "ks-st-done");
    if (st) e.classList.add("ks-st-" + st);
  }
  function stagesReset() { root.querySelectorAll(".ma-st").forEach(function (e) { e.classList.remove("ks-st-active", "ks-st-done"); }); }

  function renderDescriptor(desc) {
    var box = $(".ma-code");
    box.textContent = "";
    JSON.stringify(desc, null, 2).replace(/\n$/, "").split("\n").forEach(function (line, i) {
      var row = el("div", "ks-line");
      row.appendChild(el("span", "ks-ln", i + 1));
      row.appendChild(el("span", "ks-src", line || " "));
      box.appendChild(row);
    });
  }

  function setStatus(text, kind, pane) {
    var s, cls;
    if (pane === "auditor") { s = $(".maa-status"); cls = "ks-status maa-status"; }
    else if (pane === "console") { s = $(".mac-status"); cls = "ks-status mac-status"; }
    else { s = $(".ma-status"); cls = "ks-status ma-status"; }
    if (!s) return;
    s.className = cls + (kind ? " ks-" + kind : "");
    s.textContent = text;
  }

  /* ---- Builder ---- */
  var _scan = null;
  function scanStart() {
    var rows = $(".ma-code").querySelectorAll(".ks-line");
    if (!rows.length) return;
    _scan = setInterval(function () {
      rows.forEach(function (r) { r.classList.remove("ks-active-line"); });
      var r = rows[Math.floor(Math.random() * rows.length)];
      r.classList.add("ks-active-line", "ks-checked");
      var ln = r.querySelector(".ks-ln");
      setStatus("SCANNER \u00B7 checking tool " + (ln ? ln.textContent : "?") + " \u2014 hunting prompt injections, leaked secrets, unconstrained params\u2026", "busy");
    }, 60);
  }
  function scanStop() {
    if (_scan) { clearInterval(_scan); _scan = null; }
    var box = $(".ma-code");
    box.classList.remove("ks-scanning");
    box.querySelectorAll(".ks-hit, .ks-active-line, .ks-checked").forEach(function (e) { e.classList.remove("ks-hit", "ks-active-line", "ks-checked"); });
  }

  var _probe = null;
  function probeStart() {
    var rows = $(".ma-code").querySelectorAll(".ks-line");
    _probe = setInterval(function () {
      var r = rows[Math.floor(Math.random() * rows.length)];
      r.classList.add("ks-fixhit");
      setTimeout(function () { r.classList.remove("ks-fixhit"); }, 700);
    }, 550);
  }
  function probeStop() {
    if (_probe) { clearInterval(_probe); _probe = null; }
    $(".ma-code").querySelectorAll(".ks-fixhit").forEach(function (e) { e.classList.remove("ks-fixhit"); });
  }

  function reveal(r) {
    state.findings = r.findings || [];
    var box = $(".ma-findings");
    box.textContent = "";
    box.appendChild(el("div", "ks-grade", "SCAN grade: " + r.grade + "  \u00B7  " + state.findings.length +
      " finding" + (state.findings.length === 1 ? "" : "s") + "  \u00B7  " + r.scanned_ms + " ms, live"));
    state.findings.forEach(function (f) {
      var c = el("div", "ks-finding");
      c.appendChild(el("b", "ks-sev ks-" + String(f.severity).toLowerCase(), f.severity + " " + f.check));
      c.appendChild(el("span", "ks-file", " " + (f.file || "descriptor")));
      c.appendChild(el("p", "ks-detail", f.detail));
      box.appendChild(c);
    });
    $(".ma-probe").disabled = !r.findings || !r.findings.length;
    setStatus(state.findings.length
      ? "SCAN found " + state.findings.length + " defect(s). Step 2: probe the handler in the sandbox."
      : "SCAN found nothing risky in this descriptor.", state.findings.length ? "ok" : "");
  }

  function choose(id) {
    state.current = state.samples.filter(function (s) { return s.id === id; })[0];
    state.findings = [];
    root.querySelectorAll(".ks-tab").forEach(function (b) {
      b.classList.toggle("ks-tab-active", b.getAttribute("data-id") === id);
      b.setAttribute("aria-selected", b.getAttribute("data-id") === id ? "true" : "false");
    });
    $(".ks-file").textContent = state.current.path;
    renderDescriptor(state.current.descriptor);
    $(".ma-findings").textContent = "";
    $(".ma-result").textContent = "";
    $(".ma-probe").disabled = true;
    stagesReset();
    setStatus("Step 1: let the scanner attack this tool descriptor.");
  }

  function scan() {
    if (!state.current) return;
    stagesReset();
    stage("scan", "active");
    setStatus("The scanner is checking the tool descriptor\u2026", "busy");
    $(".ks-scan").disabled = true;
    scanStart();
    var t0 = Date.now();
    api("POST", "/mcp-attestor/scan", { sample_id: state.current.id }).then(function (r) {
      setTimeout(function () {
        scanStop();
        $(".ks-scan").disabled = false;
        if (r.status !== 200) { stage("scan", null); setStatus(r.body.detail || "The scan could not run right now.", "warn"); return; }
        stage("scan", "done");
        reveal(r.body);
      }, Math.max(0, 1200 - (Date.now() - t0)));
    }).catch(function () { scanStop(); $(".ks-scan").disabled = false; setStatus("The scan could not reach the server.", "warn"); });
  }

  function probeResultRows(t) {
    if (!t) return null;
    var wrap = el("div", "ks-tests");
    ["reference_before", "reference_after"].forEach(function (when, idx) {
      var col = el("div", "ks-tcol");
      col.appendChild(el("div", "ks-tlabel", idx === 0 ? "On the original handler" : "On the hardened handler"));
      ((t.results && t.results[when]) || (t[when] || [])).forEach(function (r) {
        var ok = r.outcome === "passed";
        var row = el("div", "ks-trow " + (ok ? "ks-pass" : "ks-nopass"));
        row.appendChild(el("span", "ks-tmark", ok ? "\u2713 passes" : "\u2717 does not pass"));
        row.appendChild(el("span", "ks-tname", " " + (r.name || r.test || "").replace(/^test_/, "").replace(/_/g, " ")));
        col.appendChild(row);
      });
      wrap.appendChild(col);
    });
    return wrap;
  }

  function showRecord(rec, note) {
    var out = $(".ma-result");
    out.textContent = "";
    if (note) out.appendChild(el("p", "ks-note", note));
    var verified = rec.verdict === "VERIFIED_ATTESTATION";
    out.appendChild(el("div", "ks-verdict " + (verified ? "ks-v-ok" : "ks-v-no"),
      verified ? "VERIFIED ATTESTATION \u2014 proved and signed" : "NOT VERIFIED \u2014 MCP-Attestor does not present this as proven"));
    if (rec.tests && rec.tests.reference) {
      out.appendChild(el("h4", null, "Independent reference probe (written before the fix)"));
      out.appendChild(probeResultRows(rec.tests.reference));
    }
    if (rec.reasons && rec.reasons.length) {
      out.appendChild(el("h4", null, "Why this run was not verified"));
      rec.reasons.forEach(function (r) { out.appendChild(el("p", "ks-reason", "\u2022 " + r)); });
    }
    var ev = el("div", "ks-evidence");
    ev.appendChild(el("h4", null, "CAIN-42 evidence record"));
    [["Run", rec.run_id], ["Ledger position", rec.sequence], ["Record hash (SHA-256)", rec.record_hash],
     ["Chained to", rec.prev_record_hash], ["Ed25519 signature", rec.signature_b64], ["Recorded at", rec.at]
    ].forEach(function (kv) {
      if (kv[1] === undefined || kv[1] === null) return;
      var row = el("div", "ks-kv");
      row.appendChild(el("span", "ks-k", kv[0]));
      row.appendChild(el("code", "ks-vv", kv[1]));
      ev.appendChild(row);
    });
    var vbtn = el("button", "ks-btn ks-verify", "Verify this proof");
    var vout = el("div", "ks-vout");
    vbtn.addEventListener("click", function () {
      vbtn.disabled = true;
      api("GET", "/mcp-attestor/verify/" + encodeURIComponent(rec.run_id)).then(function (r) {
        vbtn.disabled = false;
        vout.textContent = r.body.valid
          ? "\u2713 Hash recomputed, signature checked against the pinned MCP-Attestor key, chain link and descriptor digest intact."
          : "\u2717 This record does not verify: " + (r.body.problems || [r.body.detail]).join("; ");
        vout.className = "ks-vout " + (r.body.valid ? "ks-pass" : "ks-nopass");
      });
    });
    ev.appendChild(vbtn);
    ev.appendChild(vout);
    var raw = el("a", "ks-raw", "Raw signed record (JSON)");
    raw.href = "/mcp-attestor/proofs/" + encodeURIComponent(rec.run_id);
    ev.appendChild(raw);
    var dl = el("a", "ks-btn ks-download", "\u2B07 Download the auditor evidence pack (ZIP)");
    dl.href = "/mcp-attestor/proofs/" + encodeURIComponent(rec.run_id) + "/bundle";
    dl.setAttribute("download", "");
    ev.appendChild(dl);
    out.appendChild(ev);
    if (verified) {
      out.appendChild(el("p", "ks-seal", "\u2713 RECORDED IN THE SIGNED CAIN-42 LEDGER \u00B7 record #" +
        rec.sequence + " \u00B7 SHA-256 " + String(rec.record_hash || "").slice(0, 20) + "\u2026" +
        " \u00B7 chained to " + String(rec.prev_record_hash || "").slice(0, 12) + "\u2026"));
    }
    window.dispatchEvent(new CustomEvent("mcp-attestor:recorded"));
  }

  function probe() {
    if (!state.current) return;
    $(".ks-scan").disabled = true;
    $(".ma-probe").disabled = true;
    stage("scan", "done"); stage("probe", "active");
    setStatus("Probing the handler in the sealed sandbox (no network, read-only)\u2026", "busy");
    probeStart();
    api("POST", "/mcp-attestor/attest", { sample_id: state.current.id }).then(function (r) {
      probeStop();
      $(".ks-scan").disabled = false;
      $(".ma-probe").disabled = false;
      if (r.status !== 200) { stage("probe", null); setStatus(r.body.detail || "This run could not complete right now.", "warn"); return; }
      stage("probe", "done"); stage("record", "active");
      showRecord(r.body);
      setStatus(r.body.verdict === "VERIFIED_ATTESTATION"
        ? "Done: scanned, probed and recorded \u2014 the attestation is now signed evidence."
        : "Done: see why this run was not verified.", r.body.verdict === "VERIFIED_ATTESTATION" ? "ok" : "warn");
      setTimeout(function () { stage("record", "done"); }, 800);
    }).catch(function () { probeStop(); $(".ks-scan").disabled = false; $(".ma-probe").disabled = false; setStatus("The run could not reach the server.", "warn"); });
  }

  $(".ks-scan").addEventListener("click", scan);
  $(".ma-probe").addEventListener("click", probe);

  /* ---- Auditor ---- */
  var auditorBtn = root.querySelector(".maa-verify");
  var auditorInput = root.querySelector(".maa-input");
  if (auditorBtn) {
    auditorBtn.addEventListener("click", function () {
      var t = auditorInput.value.trim();
      if (!t) { setStatus("Paste a record (JSON) first.", "warn", "auditor"); return; }
      var rec; try { rec = JSON.parse(t); } catch (e) { setStatus("That is not valid JSON.", "warn", "auditor"); return; }
      setStatus("Recomputing the hash and checking the signature against the pinned key\u2026", "busy", "auditor");
      api("POST", "/mcp-attestor/verify", { record: rec }).then(function (r) {
        if (r.status !== 200) { setStatus(r.body.detail || "Could not verify that.", "warn", "auditor"); return; }
        setStatus(r.body.valid
          ? "\u2713 VALID \u2014 hash recomputed, Ed25519 signature checks against the pinned key, chain link and descriptor digest intact."
          : "\u2717 INVALID \u2014 " + (r.body.problems || []).join("; "), r.body.valid ? "ok" : "warn", "auditor");
      }).catch(function () { setStatus("Could not reach the server.", "warn", "auditor"); });
    });
  }
  function loadAuditorRuns() {
    var box = $(".maa-list");
    api("GET", "/mcp-attestor/proofs?limit=15").then(function (r) {
      box.textContent = "";
      if (r.status !== 200 || !r.body.proofs || !r.body.proofs.length) { box.appendChild(el("p", "ks-note", "No signed records yet \u2014 run the demo above.")); return; }
      r.body.proofs.forEach(function (x) {
        var row = el("div", "ks-run");
        row.appendChild(el("b", "ks-run-v " + (x.verdict === "VERIFIED_ATTESTATION" ? "ks-pass" : "ks-nopass"), x.verdict));
        row.appendChild(el("span", "ks-run-m", " " + (x.sample_id || x.path || "") + " \u00B7 record #" + x.sequence));
        var dl = el("a", "ks-btn", "ZIP"); dl.href = "/mcp-attestor/proofs/" + encodeURIComponent(x.run_id) + "/bundle"; dl.setAttribute("download", ""); row.appendChild(dl);
        box.appendChild(row);
      });
    });
  }

  /* ---- Console ---- */
  function tile(wrap, k, v, cls) {
    if (v === undefined || v === null || v === "") return;
    var c = el("div", "ksc-tile" + (cls ? " " + cls : ""));
    c.appendChild(el("span", "ksc-tk", k));
    c.appendChild(el("span", "ksc-tv", v));
    wrap.appendChild(c);
  }
  function renderStats(b) {
    var L = b.ledger || {};
    var box = $(".mac-metrics");
    box.textContent = "";
    var intact = !!(b.chain && b.chain.valid);
    tile(box, "signed records", L.records);
    tile(box, "verified attestations", L.verified_attestations, "ksc-ok");
    tile(box, "findings", Object.keys(L.checks || {}).reduce(function (a, n) { return a + L.checks[n]; }, 0));
    tile(box, "evidence chain", b.chain ? (intact ? "INTACT" : "BROKEN") : "\u2014", intact ? "ksc-ok" : "ksc-bad");
    tile(box, "not verified", (L.verdicts && L.verdicts.NOT_VERIFIED) || 0);
    var tax = $(".mac-taxonomy");
    tax.textContent = "";
    var checks = L.checks || {};
    var keys = Object.keys(checks);
    if (!keys.length) { tax.appendChild(el("p", "ks-note", "No finding recorded yet \u2014 run a probe above.")); }
    keys.sort(function (a, b) { return checks[b] - checks[a]; }).forEach(function (k) {
      var row = el("div", "ksc-tax-row");
      row.appendChild(el("span", "ksc-tax-name", k));
      row.appendChild(el("span", "ksc-tax-count", checks[k]));
      tax.appendChild(row);
    });
    var ctl = $(".mac-controls");
    ctl.textContent = "";
    [["live probing", b.live_probing ? "ON" : "OFF \u00B7; scan still live"], ["daily cap", b.daily_cap + " /day"],
     ["per visitor", b.per_visitor_per_hour + "/hour"], ["scanner", "mcp_security_scanner"],
     ["sandbox", b.sandbox], ["record schema", b.record_schema], ["chain hash", b.chain_hash],
     ["signing key", b.public_key_fingerprint], ["first record", L.first_at], ["latest record", L.last_at]
    ].forEach(function (kv) {
      if (kv[1] === undefined || kv[1] === null) return;
      var row = el("div", "ksc-ctl");
      row.appendChild(el("span", "ksc-ck", kv[0]));
      row.appendChild(el("code", "ksc-cv", kv[1]));
      ctl.appendChild(row);
    });
  }
  function renderFeed() {
    api("GET", "/mcp-attestor/proofs?limit=12").then(function (r) {
      var box = $(".mac-feed");
      box.textContent = "";
      var runs = (r.body && r.body.proofs) || [];
      if (!runs.length) { box.appendChild(el("p", "ks-note", "No signed record yet \u2014 run the demo above.")); return; }
      runs.forEach(function (x) {
        var row = el("div", "ksc-feed-row");
        row.appendChild(el("b", "ksc-fv " + (x.verdict === "VERIFIED_ATTESTATION" ? "ksc-ok" : "ksc-warn"), x.verdict));
        row.appendChild(el("span", "ksc-fp", " " + (x.sample_id || x.path || "")));
        row.appendChild(el("span", "ksc-fm", " #" + x.sequence + " \u00B7 " + (x.at || "")));
        var dl = el("a", "ks-btn", "ZIP"); dl.href = "/mcp-attestor/proofs/" + encodeURIComponent(x.run_id) + "/bundle"; dl.setAttribute("download", ""); row.appendChild(dl);
        box.appendChild(row);
      });
    });
  }
  function loader() { api("GET", "/mcp-attestor/stats").then(function (r) { if (r.status === 200) renderStats(r.body); else setStatus("The console could not read the ledger.", "warn", "console"); }); renderFeed(); }
  if (root.querySelector(".mac-refresh")) {
    root.querySelector(".mac-refresh").addEventListener("click", function () { setStatus("Reading the signed ledger\u2026", "busy", "console"); loader(); setTimeout(function () { setStatus("Live.", "ok", "console"); }, 400); });
  }
  if (root.querySelector(".mac-verify-all")) {
    root.querySelector(".mac-verify-all").addEventListener("click", function () {
      var btn = root.querySelector(".mac-verify-all");
      btn.disabled = true;
      setStatus("Recomputing every record's hash, signature, chain link and descriptor digest\u2026", "busy", "console");
      api("GET", "/mcp-attestor/ledger/verify").then(function (r) {
        btn.disabled = false;
        if (r.status !== 200) { setStatus(r.body.detail || "Could not verify the ledger.", "warn", "console"); return; }
        var b = r.body;
        if (b.records === 0) { setStatus("No record to verify yet \u2014 run a probe above.", "", "console"); return; }
        if (b.valid) {
          setStatus("\u2713 ENTIRE LEDGER VALID \u2014 " + b.records + " record(s): every SHA-256 hash recomputed, every Ed25519 signature checked against the pinned key (" + b.public_key_fingerprint + "), every chain link and descriptor digest intact.", "ok", "console");
        } else {
          var why = (b.results[b.broken_at] && b.results[b.broken_at].problems) || [];
          setStatus("\u2717 LEDGER BROKEN at record #" + b.broken_at + " \u2014 " + why.join("; "), "warn", "console");
        }
      }).catch(function () { btn.disabled = false; setStatus("Could not reach the server.", "warn", "console"); });
    });
  }
  loadAuditorRuns();
  loader();
  var _ti = setInterval(function () { if (!document.hidden) { loader(); loadAuditorRuns(); } }, 15000);
  window.addEventListener("pagehide", function () { clearInterval(_ti); });

  api("GET", "/mcp-attestor/samples").then(function (r) {
    if (r.status !== 200) { setStatus("The demo is starting up; try again in a moment.", "warn"); return; }
    state.samples = r.body.samples;
    var tabs = $(".ks-tabs");
    state.samples.forEach(function (s, i) {
      var b = el("button", "ks-tab", s.title);
      b.setAttribute("role", "tab");
      b.setAttribute("data-id", s.id);
      b.setAttribute("aria-selected", i === 0 ? "true" : "false");
      if (i === 0) b.classList.add("ks-tab-active");
      b.addEventListener("click", function () { choose(s.id); });
      tabs.appendChild(b);
    });
    choose(state.samples[0].id);
  });
})();
