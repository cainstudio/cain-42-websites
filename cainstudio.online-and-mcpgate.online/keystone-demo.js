/* KEYSTONE live demo: FALSEWORK attacks a sample, Claude fixes it, CAIN-42 proves and signs the fix.
   Talks only to /keystone/* on this site. Every value from the server is inserted with textContent, never as HTML. */
(function () {
  "use strict";
  // clawx.click routes only /api/ to the gateway; the other sites also serve these routes at the root.
  var BASE = /(^|\.)clawx\.click$/.test(location.hostname) ? "/api/v1" : "";
  var root = document.getElementById("keystone-demo");
  if (!root) return;
  var $ = function (sel) { return root.querySelector(sel); };
  var el = function (tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  };
  var state = { samples: [], current: null, live: false, findings: [], autofixed: false };

  function api(method, path, body) {
    return fetch(BASE + path, {
      method: method,
      headers: body ? { "content-type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
      credentials: "omit"
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; });
    });
  }

  function renderCode(source, flagged) {
    var box = $(".ks-code");
    box.textContent = "";
    source.replace(/\n$/, "").split("\n").forEach(function (line, i) {
      var row = el("div", "ks-line" + (flagged.indexOf(i + 1) >= 0 ? " ks-flag" : ""));
      row.appendChild(el("span", "ks-ln", i + 1));
      row.appendChild(el("span", "ks-src", line || " "));
      box.appendChild(row);
    });
  }

  function setStatus(text, kind) {
    var s = $(".ks-status");
    s.className = "ks-status" + (kind ? " ks-" + kind : "");
    s.textContent = text;
  }

  function stage(key, state) {
    var e = root.querySelector('.ks-st[data-k="' + key + '"]');
    if (!e) return;
    e.classList.remove("ks-st-active", "ks-st-done");
    if (state) e.classList.add("ks-st-" + state);
  }
  function stagesReset() { root.querySelectorAll(".ks-st").forEach(function (e) { e.classList.remove("ks-st-active", "ks-st-done"); }); }

  function changedLines(diff) {
    var orig = {}, fixed = {}, o = 0, f = 0;
    diff.split("\n").forEach(function (ln) {
      var h = ln.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
      if (h) { o = parseInt(h[1], 10); f = parseInt(h[2], 10); return; }
      if (ln[0] === "-" && ln.slice(0, 3) !== "---") { orig[o] = 1; o++; }
      else if (ln[0] === "+" && ln.slice(0, 3) !== "+++") { fixed[f] = 1; f++; }
      else if (ln[0] === " ") { o++; f++; }
    });
    return { orig: orig, fixed: fixed };
  }

  function codeCol(label, code, marks) {
    var box = el("div", "ks-ccol");
    box.appendChild(el("div", "ks-clabel", label));
    var pre = el("div", "ks-code ks-ccode");
    code.replace(/\n$/, "").split("\n").forEach(function (line, i) {
      var n = i + 1;
      var row = el("div", "ks-line" + (marks[n] ? " ks-flag" : ""));
      row.appendChild(el("span", "ks-ln", n));
      row.appendChild(el("span", "ks-src", line || " "));
      pre.appendChild(row);
    });
    box.appendChild(pre);
    return box;
  }

  function metrics(rec) {
    var wrap = el("div", "ks-metrics");
    function cell(k, v, cls) {
      if (v === undefined || v === null || v === "") return;
      var c = el("div", "ks-metric");
      c.appendChild(el("span", "ks-mk", k));
      c.appendChild(el("span", "ks-mv" + (cls ? " " + cls : ""), v));
      wrap.appendChild(c);
    }
    cell("verdict", rec.verdict, rec.verdict === "VERIFIED_FIX" ? "ks-ok" : "ks-warn");
    cell("findings before", rec.falsework_before ? rec.falsework_before.findings.length : 0);
    cell("findings after", rec.falsework_after ? rec.falsework_after.findings.length : 0);
    cell("lines changed", rec.lines_changed);
    cell("model", rec.claude && rec.claude.model);
    cell("model seconds", rec.claude && rec.claude.seconds);
    cell("tokens in\u2192out", rec.claude ? rec.claude.input_tokens + "\u2192" + rec.claude.output_tokens : undefined);
    cell("record #", rec.sequence);
    return wrap;
  }

  function choose(id) {
    state.current = state.samples.filter(function (s) { return s.id === id; })[0];
    state.findings = [];
    state.autofixed = false;
    root.querySelectorAll(".ks-tab").forEach(function (b) {
      b.setAttribute("aria-selected", b.getAttribute("data-id") === id ? "true" : "false");
    });
    $(".ks-file").textContent = state.current.path;
    renderCode(state.current.source, []);
    $(".ks-findings").textContent = "";
    $(".ks-result").textContent = "";
    $(".ks-fix").disabled = true;
    stagesReset();
    setStatus("Step 1: let FALSEWORK attack this file.");
  }

  var _hits = null;
  var HUNT = [
    "a stub that returns a fake result",
    "a claim that is never checked",
    "a metric that is not computed from the data",
    "a signature compared with ==",
    "a result that is hardcoded",
    "an error that is swallowed",
    "a function that says \u2018sent\u2019 and sends nothing",
    "a TODO standing in for real work",
    "a secret written in the clear",
    "an unverified success"
  ];
  function attackStart() {
    var box = $(".ks-code");
    box.classList.add("ks-scanning");
    var rows = box.querySelectorAll(".ks-line");
    if (!rows.length) return;
    var i = 0, term = 0;
    _hits = setInterval(function () {
      rows.forEach(function (r) { r.classList.remove("ks-active-line"); });
      var r = rows[i % rows.length];
      r.classList.add("ks-active-line", "ks-checked");
      var ln = r.querySelector(".ks-ln");
      setStatus("FALSEWORK \u00B7 line " + (ln ? ln.textContent : "?") + " \u2014 hunting " +
        HUNT[term % HUNT.length] + "\u2026", "busy");
      i++; term++;
    }, 70);
  }
  function attackStop() {
    if (_hits) { clearInterval(_hits); _hits = null; }
    var box = $(".ks-code");
    box.classList.remove("ks-scanning");
    box.querySelectorAll(".ks-hit, .ks-active-line, .ks-checked").forEach(function (e) {
      e.classList.remove("ks-hit", "ks-active-line", "ks-checked");
    });
  }

  // After the findings are known, strike each flagged line in turn so the visitor sees FALSEWORK land on the defect.
  function pulseFindings(findings) {
    if (!findings || !findings.length) return;
    var rows = $(".ks-code").querySelectorAll(".ks-line");
    findings.forEach(function (f, k) {
      var r = rows[f.line - 1];
      if (!r) return;
      setTimeout(function () {
        r.classList.add("ks-hit");
        setStatus("FALSEWORK FOUND: " + f.check + " (" + f.severity + ") on line " + f.line, "warn");
        setTimeout(function () { r.classList.remove("ks-hit"); }, 280);
      }, k * 220);
    });
    setTimeout(function () {
      setStatus("FALSEWORK found " + findings.length + " defect(s). Step 2: let Claude fix it, then watch CAIN-42 prove the fix.", "ok");
    }, findings.length * 220 + 80);
  }

  var _fix = null;
  function fixAttackStart() {
    var box = $(".ks-code");
    var bugs = box.querySelectorAll(".ks-line.ks-flag");
    if (!bugs.length) return;  // only ever strike the lines FALSEWORK actually flagged
    box.classList.add("ks-fixing");
    var i = 0;
    _fix = setInterval(function () {
      var r = bugs[i % bugs.length];
      var n = r.querySelector(".ks-ln");
      r.classList.add("ks-fixhit");
      setStatus("CLAUDE CODE (Opus 5.5) is rewriting line " + (n ? n.textContent : "?") +
        " \u2014 fixing what FALSEWORK found\u2026", "busy");
      setTimeout(function () { r.classList.remove("ks-fixhit"); r.classList.add("ks-fixed"); }, 700);
      i++;
    }, 950);
  }
  function fixAttackStop() {
    if (_fix) { clearInterval(_fix); _fix = null; }
    var box = $(".ks-code");
    box.classList.remove("ks-fixing");
    box.querySelectorAll(".ks-fixhit, .ks-fixed").forEach(function (e) { e.classList.remove("ks-fixhit", "ks-fixed"); });
  }

  function reveal(r) {
    state.findings = r.findings || [];
    renderCode(state.current.source, state.findings.map(function (f) { return f.line; }));
    var box = $(".ks-findings");
    box.textContent = "";
    var head = el("div", "ks-grade", "FALSEWORK grade: " + r.grade + "  ·  " + state.findings.length +
      " finding" + (state.findings.length === 1 ? "" : "s") + "  ·  " + r.scanned_ms + " ms, live");
    box.appendChild(head);
    state.findings.forEach(function (f) {
      var c = el("div", "ks-finding");
      c.appendChild(el("b", "ks-sev ks-" + String(f.severity).toLowerCase(), f.severity));
      c.appendChild(el("span", "ks-check", " " + f.check + " — line " + f.line));
      c.appendChild(el("p", null, f.detail));
      box.appendChild(c);
    });
    $(".ks-fix").disabled = !state.findings.length;
    setStatus(state.findings.length
      ? "Step 2: let Claude fix it, then watch CAIN-42 prove the fix."
      : "FALSEWORK found nothing to fix in this file.", state.findings.length ? "ok" : "");
  }

  function scan() {
    if (!state.current) return;
    stagesReset();
    stage("find", "active");
    setStatus("FALSEWORK is hunting this file, line by line\u2026", "busy");
    $(".ks-scan").disabled = true;
    attackStart();
    var t0 = Date.now();
    api("POST", "/keystone/scan", { sample_id: state.current.id }).then(function (r) {
      var rows = $(".ks-code").querySelectorAll(".ks-line").length;
      var sweep = rows * 70 + 400;  // let the hunt walk every line at least once
      setTimeout(function () {
        attackStop();
        $(".ks-scan").disabled = false;
        if (r.status !== 200) { stage("find", null); setStatus(r.body.detail || "The scan could not run right now.", "warn"); return; }
        stage("find", "done");
        reveal(r.body);
        pulseFindings(r.body.findings);
        // The moat, observed end to end: the instant FALSEWORK lands on the defect, hand it straight to Claude Code.
        if (state.live && r.body.findings && r.body.findings.length && !state.autofixed) {
          state.autofixed = true;
          setTimeout(function () {
            setStatus("FALSEWORK found it \u2014 handing the defect to Claude Code now\u2026", "busy");
            fix();
          }, r.body.findings.length * 220 + 1200);
        }
      }, Math.max(0, sweep - (Date.now() - t0)));
    }).catch(function () { attackStop(); $(".ks-scan").disabled = false; setStatus("The scan could not reach the server.", "warn"); });
  }

  function testRows(t) {
    var wrap = el("div", "ks-tests");
    ["before", "after"].forEach(function (when) {
      var col = el("div", "ks-tcol");
      col.appendChild(el("div", "ks-tlabel", when === "before" ? "On the original code" : "On the fixed code"));
      ((t[when] && t[when].results) || []).forEach(function (r) {
        var ok = r.outcome === "passed";
        var row = el("div", "ks-trow " + (ok ? "ks-pass" : "ks-nopass"));
        row.appendChild(el("span", "ks-tmark", ok ? "✓ passes" : "✗ does not pass"));
        row.appendChild(el("span", "ks-tname", " " + r.test.replace(/^test_/, "").replace(/_/g, " ")));
        col.appendChild(row);
      });
      wrap.appendChild(col);
    });
    return wrap;
  }

  function showRecord(rec, note) {
    var out = $(".ks-result");
    out.textContent = "";
    if (note) out.appendChild(el("p", "ks-note", note));
    var verified = rec.verdict === "VERIFIED_FIX";
    out.appendChild(el("div", "ks-verdict " + (verified ? "ks-v-ok" : "ks-v-no"),
      verified ? "VERIFIED FIX — proved and signed" : "NOT VERIFIED — KEYSTONE does not present this as a fix"));
    if (verified) {
      out.appendChild(el("p", "ks-recorded", "RECORDED · this fix is now record #" + rec.sequence +
        " in the signed CAIN-42 ledger. The defect, the exact lines changed, the tests and the verdict are all in the record. " +
        "Re-check it below, or offline against the public key. No other code-repair tool hands you this."));
    }
    out.appendChild(metrics(rec));
    (rec.reasons || []).forEach(function (r) { out.appendChild(el("p", "ks-reason", "• " + r)); });
    if (rec.explanation) {
      out.appendChild(el("h4", null, "What Claude changed"));
      out.appendChild(el("p", null, rec.explanation));
    }
    if (rec.original_code && rec.fixed_code && rec.diff) {
      out.appendChild(el("h4", null, "What changed, line by line"));
      var cl = changedLines(rec.diff);
      var cc = el("div", "ks-compare");
      cc.appendChild(codeCol("original code", rec.original_code, cl.orig));
      cc.appendChild(codeCol("fixed code", rec.fixed_code, cl.fixed));
      out.appendChild(cc);
    }
    if (rec.tests) {
      if (rec.tests.reference) {
        out.appendChild(el("h4", null, "Independent reference test (written before the fix, not by Claude)"));
        out.appendChild(testRows(rec.tests.reference));
      }
      if (rec.tests.claude) {
        out.appendChild(el("h4", null, "Claude's own proving test (run in a sealed sandbox, no network)"));
        out.appendChild(testRows(rec.tests.claude));
      }
    }
    if (rec.falsework_after) {
      out.appendChild(el("h4", null, "FALSEWORK re-scan of the fixed file"));
      out.appendChild(el("p", null, "Grade " + rec.falsework_after.grade + ", " +
        rec.falsework_after.findings.length + " finding(s) remaining."));
    }
    var ev = el("div", "ks-evidence");
    ev.appendChild(el("h4", null, "CAIN-42 evidence record"));
    [["Run", rec.run_id], ["Ledger position", rec.sequence], ["Record hash (SHA-256)", rec.record_hash],
     ["Chained to", rec.prev_record_hash], ["Ed25519 signature", rec.signature_b64],
     ["Model", rec.claude && rec.claude.model], ["Recorded at", rec.at]].forEach(function (kv) {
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
      api("GET", "/keystone/verify/" + encodeURIComponent(rec.run_id)).then(function (r) {
        vbtn.disabled = false;
        vout.textContent = r.body.valid
          ? "✓ Hash recomputed, signature checked against the pinned KEYSTONE key, chain link intact."
          : "✗ This record does not verify: " + (r.body.problems || [r.body.detail]).join("; ");
        vout.className = "ks-vout " + (r.body.valid ? "ks-pass" : "ks-nopass");
      });
    });
    ev.appendChild(vbtn);
    ev.appendChild(vout);
    var raw = el("a", "ks-raw", "Raw signed record (JSON)");
    raw.href = BASE + "/keystone/runs/" + encodeURIComponent(rec.run_id);
    ev.appendChild(raw);
    var dl = el("a", "c42-btn primary ks-download", "\u2B07 Download the auditor evidence pack (ZIP)");
    dl.href = BASE + "/keystone/runs/" + encodeURIComponent(rec.run_id) + "/bundle";
    dl.setAttribute("download", "");
    ev.appendChild(dl);
    out.appendChild(ev);
    if (verified) {
      out.appendChild(el("p", "ks-seal", "\u2713 RECORDED IN THE SIGNED CAIN-42 LEDGER \u00B7 record #" +
        rec.sequence + " \u00B7 SHA-256 " + String(rec.record_hash || "").slice(0, 20) + "\u2026 \u00B7 chained to " +
        String(rec.prev_record_hash || "").slice(0, 12) + "\u2026"));
    }
    // Let the live console pick the new record up at once, so the evidence is seen being written, not polled for.
    window.dispatchEvent(new CustomEvent("keystone:recorded"));
  }

  function fix() {
    if (!state.current) return;
    if (!state.live) {
      api("GET", "/keystone/runs/latest?sample_id=" + encodeURIComponent(state.current.id)).then(function (r) {
        if (r.status === 200) {
          showRecord(r.body.record, "Live fixing opens shortly. This is the latest signed run for this sample, " +
            "recorded at " + r.body.recorded_at + ".");
          setStatus("Showing a recorded run (marked with its time).", "");
        } else {
          setStatus("Live fixing with Claude opens shortly. FALSEWORK's attack above runs live now.", "");
        }
      });
      return;
    }
    $(".ks-fix").disabled = true;
    $(".ks-scan").disabled = true;
    state.autofixed = true;
    stage("find", "done"); stage("fix", "active");
    fixAttackStart();
    api("POST", "/keystone/run", { sample_id: state.current.id }).then(function (r) {
      fixAttackStop();
      $(".ks-fix").disabled = false;
      $(".ks-scan").disabled = false;
      if (r.status !== 200) { stage("fix", null); setStatus(r.body.detail || "This run could not complete right now.", "warn"); return; }
      stage("fix", "done"); stage("record", "active");
      showRecord(r.body);
      setStatus(r.body.verdict === "VERIFIED_FIX" ? "Done: found, fixed and recorded \u2014 the fix is now signed evidence." : "Done: see why this run was not verified.",
        r.body.verdict === "VERIFIED_FIX" ? "ok" : "warn");
      setTimeout(function () { stage("record", "done"); }, 800);
    }).catch(function () { fixAttackStop(); $(".ks-fix").disabled = false; $(".ks-scan").disabled = false;
      setStatus("The run could not reach the server.", "warn"); });
  }

  api("GET", "/keystone/samples").then(function (r) {
    if (r.status !== 200) { setStatus("The demo is starting up; try again in a moment.", "warn"); return; }
    state.samples = r.body.samples;
    state.live = !!r.body.live_fixing;
    var tabs = $(".ks-tabs");
    state.samples.forEach(function (s) {
      var b = el("button", "ks-tab", s.title);
      b.setAttribute("role", "tab");
      b.setAttribute("data-id", s.id);
      b.addEventListener("click", function () { choose(s.id); });
      tabs.appendChild(b);
    });
    $(".ks-scan").addEventListener("click", scan);
    $(".ks-fix").addEventListener("click", fix);
    choose(state.samples[0].id);
  });
})();

/* KEYSTONE tool 2 — Bring your own code: FALSEWORK attacks it, Claude fixes it, CAIN-42 proves and signs it. */
(function () {
  "use strict";
  var BASE = /(^|\.)clawx\.click$/.test(location.hostname) ? "/api/v1" : "";
  var root = document.getElementById("keystone-yourcode");
  if (!root) return;
  var $ = function (s) { return root.querySelector(s); };
  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined && x !== null) e.textContent = String(x); return e; };
  function api(m, p, b) { return fetch(BASE + p, { method: m, headers: b ? { "content-type": "application/json" } : {}, body: b ? JSON.stringify(b) : undefined, credentials: "omit" }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); }); }
  function setStatus(t, k) { var s = $(".ksy-status"); s.className = "ks-status ksy-status" + (k ? " ks-" + k : ""); s.textContent = t; }
  function changedLines(diff) { var o = {}, f = {}, a = 0, b = 0; diff.split("\n").forEach(function (ln) { var h = ln.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/); if (h) { a = parseInt(h[1], 10); b = parseInt(h[2], 10); return; } if (ln[0] === "-" && ln.slice(0, 3) !== "---") { o[a] = 1; a++; } else if (ln[0] === "+" && ln.slice(0, 3) !== "+++") { f[b] = 1; b++; } else if (ln[0] === " ") { a++; b++; } }); return { orig: o, fixed: f }; }
  function col(label, code, marks) { var box = el("div", "ks-ccol"); box.appendChild(el("div", "ks-clabel", label)); var pre = el("div", "ks-code ks-ccode"); code.replace(/\n$/, "").split("\n").forEach(function (line, i) { var n = i + 1; var row = el("div", "ks-line" + (marks[n] ? " ks-flag" : "")); row.appendChild(el("span", "ks-ln", n)); row.appendChild(el("span", "ks-src", line || " ")); pre.appendChild(row); }); box.appendChild(pre); return box; }
  function findings(res) { var box = $(".ksy-findings"); box.textContent = ""; box.appendChild(el("div", "ks-grade", "FALSEWORK grade: " + res.grade + "  ·  " + res.findings.length + " finding(s)  ·  " + res.scanned_ms + " ms, live")); res.findings.forEach(function (f) { var c = el("div", "ks-finding"); c.appendChild(el("b", "ks-sev ks-" + String(f.severity).toLowerCase(), f.severity)); c.appendChild(el("span", "ks-check", " " + f.check + " — line " + f.line)); c.appendChild(el("p", null, f.detail)); box.appendChild(c); }); }
  function show(rec) {
    var out = $(".ksy-result"); out.textContent = "";
    var ok = rec.verdict === "VERIFIED_FIX";
    out.appendChild(el("div", "ks-verdict " + (ok ? "ks-v-ok" : "ks-v-no"), ok ? "VERIFIED FIX — proved and signed" : "NOT VERIFIED — not presented as a fix"));
    if (ok) out.appendChild(el("p", "ks-recorded", "RECORDED · this is now record #" + rec.sequence + " in the signed CAIN-42 ledger. Download your evidence pack below and share it."));
    (rec.reasons || []).forEach(function (r) { out.appendChild(el("p", "ks-reason", "• " + r)); });
    if (rec.explanation) { out.appendChild(el("h4", null, "What Claude changed")); out.appendChild(el("p", null, rec.explanation)); }
    if (rec.original_code && rec.fixed_code && rec.diff) { out.appendChild(el("h4", null, "What changed, line by line")); var cl = changedLines(rec.diff); var cc = el("div", "ks-compare"); cc.appendChild(col("original code", rec.original_code, cl.orig)); cc.appendChild(col("fixed code", rec.fixed_code, cl.fixed)); out.appendChild(cc); }
    var dl = el("a", "c42-btn primary ks-download", "\u2B07 Download your evidence pack (ZIP)"); dl.href = BASE + "/keystone/runs/" + encodeURIComponent(rec.run_id) + "/bundle"; dl.setAttribute("download", ""); out.appendChild(dl);
    var raw = el("a", "ks-raw", "Raw signed record (JSON)"); raw.href = BASE + "/keystone/runs/" + encodeURIComponent(rec.run_id); out.appendChild(raw);
    if (ok) out.appendChild(el("p", "ks-seal", "\u2713 RECORDED IN THE SIGNED CAIN-42 LEDGER \u00B7 record #" + rec.sequence + " \u00B7 SHA-256 " + String(rec.record_hash || "").slice(0, 20) + "\u2026"));
    window.dispatchEvent(new CustomEvent("keystone:recorded"));
  }
  $(".ksy-scan").addEventListener("click", function () {
    var s = $(".ks-input").value; if (!s.trim()) { setStatus("Paste some code first.", "warn"); return; }
    $(".ksy-scan").disabled = true;
    var input = $(".ks-input");
    input.classList.add("ksy-scanning");
    var total = s.split("\n").length, n = 0;
    var tick = setInterval(function () {
      if (n < total) n++;
      setStatus("FALSEWORK \u00B7 hunting line " + n + "/" + total +
        " for stubs, fake results and unverified claims\u2026", "busy");
    }, 45);
    api("POST", "/keystone/scan-source", { source: s }).then(function (r) {
      clearInterval(tick);
      input.classList.remove("ksy-scanning");
      $(".ksy-scan").disabled = false;
      if (r.status !== 200) { setStatus(r.body.detail || "Could not scan that.", "warn"); return; }
      findings(r.body);
      setStatus(r.body.findings.length
        ? "FALSEWORK swept every line and found " + r.body.findings.length + " defect(s). Let Claude fix it, prove it and record it."
        : "FALSEWORK swept every line and found nothing to fix in this code.",
        r.body.findings.length ? "ok" : "");
    }).catch(function () { clearInterval(tick); input.classList.remove("ksy-scanning"); $(".ksy-scan").disabled = false; setStatus("Could not reach the server.", "warn"); });
  });
  $(".ksy-fix").addEventListener("click", function () {
    var s = $(".ks-input").value; if (!s.trim()) { setStatus("Paste some code first.", "warn"); return; }
    setStatus("Claude is fixing your code; the sandbox will prove it… (about a minute)", "busy");
    $(".ksy-fix").disabled = true; $(".ksy-scan").disabled = true;
    api("POST", "/keystone/fix-source", { source: s }).then(function (r) {
      $(".ksy-fix").disabled = false; $(".ksy-scan").disabled = false;
      if (r.status !== 200) { setStatus(r.body.detail || "Could not run that.", "warn"); return; }
      show(r.body);
      setStatus(r.body.verdict === "VERIFIED_FIX" ? "Done: fixed, proved, recorded. Download it above." : "Done: see why it was not verified.", r.body.verdict === "VERIFIED_FIX" ? "ok" : "warn");
    }).catch(function () { $(".ksy-fix").disabled = false; $(".ksy-scan").disabled = false; setStatus("Could not reach the server.", "warn"); });
  });
})();

/* KEYSTONE tool 3 — Auditor's desk: verify a pasted record and download the whole signed ledger. */
(function () {
  "use strict";
  var BASE = /(^|\.)clawx\.click$/.test(location.hostname) ? "/api/v1" : "";
  var root = document.getElementById("keystone-auditor");
  if (!root) return;
  var $ = function (s) { return root.querySelector(s); };
  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined && x !== null) e.textContent = String(x); return e; };
  function api(m, p, b) { return fetch(BASE + p, { method: m, headers: b ? { "content-type": "application/json" } : {}, body: b ? JSON.stringify(b) : undefined, credentials: "omit" }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); }); }
  function setStatus(t, k) { var s = $(".ksa-status"); s.className = "ks-status ksa-status" + (k ? " ks-" + k : ""); s.textContent = t; }
  function loadRuns() {
    api("GET", "/keystone/runs?limit=15").then(function (r) {
      var box = $(".ksa-list"); box.textContent = "";
      if (r.status !== 200 || !r.body.runs || !r.body.runs.length) { box.appendChild(el("p", "ks-note", "No signed records yet — run the demo above.")); return; }
      r.body.runs.forEach(function (x) {
        var row = el("div", "ks-run");
        row.appendChild(el("b", "ks-run-v", x.verdict));
        row.appendChild(el("span", "ks-run-m", " " + (x.path || x.sample_id || "") + " · record #" + x.sequence + (x.lines_changed ? " · " + x.lines_changed + " lines" : "")));
        var dl = el("a", "ks-btn", "ZIP"); dl.href = BASE + "/keystone/runs/" + encodeURIComponent(x.run_id) + "/bundle"; dl.setAttribute("download", ""); row.appendChild(dl);
        box.appendChild(row);
      });
    });
  }
  $(".ksa-verify").addEventListener("click", function () {
    var t = $(".ksa-input").value.trim(); if (!t) { setStatus("Paste a record (JSON) first.", "warn"); return; }
    var rec; try { rec = JSON.parse(t); } catch (e) { setStatus("That is not valid JSON.", "warn"); return; }
    setStatus("Recomputing the hash and checking the signature against the pinned key…", "busy");
    api("POST", "/keystone/verify", { record: rec }).then(function (r) {
      if (r.status !== 200) { setStatus(r.body.detail || "Could not verify that.", "warn"); return; }
      setStatus(r.body.valid
        ? "✓ VALID — hash recomputed, Ed25519 signature checks against the pinned key, chain link and code digests intact."
        : "✗ INVALID — " + (r.body.problems || []).join("; "), r.body.valid ? "ok" : "warn");
    }).catch(function () { setStatus("Could not reach the server.", "warn"); });
  });
  loadRuns();
})();

/* KEYSTONE tool 4 — Console: the moat, observed in real time. Ledger-wide metrics, whole-chain verification,
   FALSEWORK defect taxonomy and a self-refreshing feed of every signed record, all read from /keystone/*. */
(function () {
  "use strict";
  var BASE = /(^|\.)clawx\.click$/.test(location.hostname) ? "/api/v1" : "";
  var root = document.getElementById("keystone-console");
  if (!root) return;
  var $ = function (s) { return root.querySelector(s); };
  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined && x !== null) e.textContent = String(x); return e; };
  function api(m, p, b) { return fetch(BASE + p, { method: m, headers: b ? { "content-type": "application/json" } : {}, body: b ? JSON.stringify(b) : undefined, credentials: "omit" }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); }); }
  function setStatus(t, k) { var s = $(".ksc-status"); s.className = "ks-status ksc-status" + (k ? " ks-" + k : ""); s.textContent = t; }

  function tile(wrap, k, v, cls) {
    if (v === undefined || v === null || v === "") return;
    var c = el("div", "ksc-tile" + (cls ? " " + cls : ""));
    c.appendChild(el("span", "ksc-tk", k));
    c.appendChild(el("span", "ksc-tv", v));
    wrap.appendChild(c);
  }

  function renderStats(b) {
    var L = b.ledger || {};
    var box = $(".ksc-metrics"); box.textContent = "";
    var intact = !!(b.chain && b.chain.valid);
    tile(box, "signed records", L.records);
    tile(box, "verified fixes", L.verified_fixes, "ksc-ok");
    tile(box, "defects recorded", L.defects_recorded);
    tile(box, "lines repaired", L.lines_changed_total);
    tile(box, "evidence chain", b.chain ? (intact ? "INTACT" : "BROKEN") : "—", intact ? "ksc-ok" : "ksc-bad");
    tile(box, "not verified", (L.verdicts && L.verdicts.NOT_VERIFIED) || 0);

    var tax = $(".ksc-taxonomy"); tax.textContent = "";
    var checks = L.checks || {}, keys = Object.keys(checks);
    if (!keys.length) { tax.appendChild(el("p", "ks-note", "No defect recorded yet — run a fix above and it appears here.")); }
    keys.sort(function (a, b) { return checks[b] - checks[a]; }).forEach(function (k) {
      var row = el("div", "ksc-tax-row");
      row.appendChild(el("span", "ksc-tax-name", k));
      row.appendChild(el("span", "ksc-tax-count", checks[k]));
      tax.appendChild(row);
    });

    var ctl = $(".ksc-controls"); ctl.textContent = "";
    [["live fixing", b.live_fixing ? "ON" : "OFF · FALSEWORK scan still live"], ["daily cap", b.daily_cap + " runs/day"],
     ["per visitor", b.per_visitor_per_hour + "/hour"], ["model", b.model], ["sandbox", b.sandbox],
     ["record schema", b.record_schema], ["chain hash", b.chain_hash],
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
    api("GET", "/keystone/runs?limit=12").then(function (r) {
      var box = $(".ksc-feed"); box.textContent = "";
      var runs = (r.body && r.body.runs) || [];
      if (!runs.length) { box.appendChild(el("p", "ks-note", "No signed record yet — run the demo above and watch this fill.")); return; }
      runs.forEach(function (x) {
        var row = el("div", "ksc-feed-row");
        row.appendChild(el("b", "ksc-fv " + (x.verdict === "VERIFIED_FIX" ? "ksc-ok" : "ksc-warn"), x.verdict));
        row.appendChild(el("span", "ksc-fp", " " + (x.path || x.sample_id || "")));
        row.appendChild(el("span", "ksc-fm", " #" + x.sequence + (x.lines_changed ? " · " + x.lines_changed + " lines" : "") + " · " + (x.at || "")));
        var dl = el("a", "ks-btn", "ZIP"); dl.href = BASE + "/keystone/runs/" + encodeURIComponent(x.run_id) + "/bundle"; dl.setAttribute("download", ""); row.appendChild(dl);
        box.appendChild(row);
      });
    });
  }

  function load() { api("GET", "/keystone/stats").then(function (r) { if (r.status === 200) renderStats(r.body); else setStatus("The console could not read the ledger right now.", "warn"); }); renderFeed(); }

  $(".ksc-refresh").addEventListener("click", function () { load(); setStatus("Reading the signed ledger…", "busy"); setTimeout(function () { setStatus("Live.", "ok"); }, 400); });
  $(".ksc-verify-all").addEventListener("click", function () {
    var btn = $(".ksc-verify-all"); btn.disabled = true;
    setStatus("Recomputing every record's hash, signature, chain link and code digests…", "busy");
    api("GET", "/keystone/ledger/verify").then(function (r) {
      btn.disabled = false;
      if (r.status !== 200) { setStatus(r.body.detail || "Could not verify the ledger.", "warn"); return; }
      var b = r.body;
      if (b.records === 0) { setStatus("No record to verify yet — run a fix above.", ""); return; }
      if (b.valid) {
        setStatus("✓ ENTIRE LEDGER VALID — " + b.records + " record(s): every SHA-256 content hash recomputed, every Ed25519 signature checked against the pinned key (" + b.public_key_fingerprint + "), every chain link and code digest intact.", "ok");
      } else {
        var why = (b.results[b.broken_at] && b.results[b.broken_at].problems) || [];
        setStatus("✗ LEDGER BROKEN at record #" + b.broken_at + " — " + why.join("; "), "warn");
      }
    }).catch(function () { btn.disabled = false; setStatus("Could not reach the server.", "warn"); });
  });

  load();
  window.addEventListener("keystone:recorded", load);
  var _t = setInterval(function () { if (!document.hidden) load(); }, 15000);
  window.addEventListener("pagehide", function () { clearInterval(_t); });
})();
