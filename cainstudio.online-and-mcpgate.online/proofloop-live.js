/* PROOFLOOP LIVE cockpit. Talks only to /proofloop/live/* (real engines). Verifies signed records in the browser. */
(function () {
  "use strict";
  var API = "/proofloop/live";
  var $ = function (id) { return document.getElementById(id); };
  var state = { samples: [], sel: null, mode: "samples", busy: false, code: "", lang: "", sampleId: null, shown: "",
                record: null, confirmed: [], feedSeen: {}, firstFeed: true, pinnedKey: null };

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function now() { return new Date().toISOString().slice(11, 19); }
  function log(cls, msg) {
    var c = $("plc-console"), d = el("div");
    d.appendChild(el("span", "t", now() + "  ")); d.appendChild(el("span", cls, msg));
    c.appendChild(d); c.scrollTop = c.scrollHeight;
  }
  function stage(s, cls) {
    var lis = $("plc-track").children, hit = false;
    for (var i = 0; i < lis.length; i++) {
      var li = lis[i];
      if (li.dataset.s === s) { li.className = cls || "active"; hit = true; }
      else if (!hit && li.className === "active") li.className = "done";
      else if (!hit && !li.className) li.className = "done";
    }
  }
  function resetTrack() { var lis = $("plc-track").children; for (var i = 0; i < lis.length; i++) lis[i].className = ""; }

  function renderCode(code) {
    var box = $("plc-code"); box.textContent = "";
    code.replace(/\n$/, "").split("\n").forEach(function (line, i) {
      var s = el("span", "ln", line || " "); s.dataset.n = String(i + 1); box.appendChild(s);
    });
  }
  function mark(line, cls, tag) {
    var ln = $("plc-code").children[line - 1]; if (!ln) return;
    ln.classList.remove("f", "x", "ok", "scan"); ln.classList.add(cls);
    var old = ln.querySelector(".tag"); if (old) old.remove();
    if (tag) ln.appendChild(el("span", "tag " + cls, tag));
    ln.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  function sweepAnim() {
    var lines = $("plc-code").children, i = 0;
    return new Promise(function (res) {
      (function step() {
        if (i > 0 && lines[i - 1]) lines[i - 1].classList.remove("scan");
        if (i >= lines.length) return res();
        lines[i].classList.add("scan"); i++; setTimeout(step, Math.max(8, 260 / lines.length));
      })();
    });
  }
  function verdictBox(cls, big, small) {
    var v = $("plc-verdict"); v.className = "plc-verdict " + (cls || ""); v.textContent = big;
    if (small) v.appendChild(el("small", null, small));
  }

  // ---------------------------------------------------------------- status + feed
  function loadStatus() {
    fetch(API + "/status").then(function (r) { return r.json(); }).then(function (s) {
      $("g-runs").textContent = s.today.runs; $("g-conf").textContent = s.today.confirmed;
      $("g-fix").textContent = (s.today.ai_fixes_holding != null ? s.today.ai_fixes_holding : s.today.fixes_holding) + "/" +
        (s.today.ai_fixes != null ? s.today.ai_fixes : s.today.fixes); $("g-total").textContent = s.records_total;
      $("g-runs").title = "all-time: " + (s.all_time ? s.all_time.runs : s.today.runs);
      $("g-conf").title = "all-time: " + (s.all_time ? s.all_time.confirmed : s.today.confirmed);
      $("g-fix").title = "all-time AI fixes: " + (s.all_time ? (s.all_time.ai_fixes_holding + "/" + s.all_time.ai_fixes) : "–");
      if (s.all_time) {
        var at = s.all_time, lr = at.last_run || {};
        $("plc-summary").textContent = "All-time signed evidence: " + at.runs + " runs, " + at.confirmed +
          " exploits CONFIRMED, " + at.ai_fixes_holding + "/" + at.ai_fixes + " AI fixes holding (" +
          at.ai_fixes_unproven + " unproven, " + Math.max(0, at.ai_fixes - at.ai_fixes_holding - at.ai_fixes_unproven) +
          " failed), " + at.reference_fixes_holding + "/" + at.reference_fixes +
          " reference-patch proofs holding, " + at.visitor_runs + " visitor runs, " + at.language_count +
          " languages, " + s.records_total + " signed records. Last record: " + (lr.at || "–") + " (" +
          (lr.verdict || "–") + "). An hourly self-test agent runs the curated samples; every record is signed and " +
          "re-checkable below.";
      }
      $("g-queue").textContent = s.waiting; var l = (s.load && s.load[0]) || 0;
      $("g-load").textContent = l.toFixed(1); var pct = Math.min(100, 100 * l / s.load_limit);
      $("g-loadbar").style.width = pct + "%"; $("g-loadbar").style.background = pct > 80 ? "var(--red)" : pct > 50 ? "var(--amber)" : "var(--green)";
      $("l-sandbox").className = "plc-light " + (pct < 100 ? "on" : "warn");
      $("l-visitor").className = "plc-light " + (s.visitor_code_enabled ? "on" : "warn");
      var ai = s.ai || {}, last = ai.last_attempt;
      $("l-ai").className = "plc-light " + (ai.live_flag && !(last && !last.ok) ? "on" : "warn");
      $("l-ai").title = last && !last.ok ? "last AI attempt failed: " + last.reason : "model " + ai.model;
      $("l-fp").textContent = String(s.key_fingerprint).slice(0, 23);
      var L = s.limits;
      $("plc-limits").textContent = "Limits: " + L.sample_runs_per_hour + " sample runs, " + L.visitor_runs_per_hour +
        " own-code runs and " + L.ai_fixes_per_hour + " AI patches per hour per visitor. One attack at a time; others queue.";
    }).catch(function () {});
  }
  function loadFeed() {
    fetch(API + "/feed?limit=25").then(function (r) { return r.json(); }).then(function (f) {
      var tb = $("plc-feedbody"); tb.textContent = "";
      f.runs.forEach(function (r) {
        var tr = el("tr"); if (!state.firstFeed && !state.feedSeen[r.run_id]) tr.className = "new";
        state.feedSeen[r.run_id] = 1;
        [r.sequence, (r.at || "").replace("T", " ").replace("Z", ""), r.kind === "ai_fix" ? "AI fix" : "attack",
         r.origin === "sample" ? (r.sample_id || "sample") : "visitor code", r.language, (r.checks || []).join(", ") || "–"]
          .forEach(function (v) { tr.appendChild(el("td", null, v == null ? "" : String(v))); });
        tr.appendChild(el("td", "vd " + r.verdict, r.verdict));
        var td = el("td"), a = el("a", null, String(r.record_hash || "").slice(0, 12) + "…");
        a.href = API + "/runs/" + encodeURIComponent(r.run_id); a.target = "_blank"; a.rel = "noopener";
        td.appendChild(a); tr.appendChild(td); tb.appendChild(tr);
      });
      state.firstFeed = false;
    }).catch(function () {});
  }

  function ms(v) { return v == null ? "–" : v >= 1000 ? (v / 1000).toFixed(1) + " s" : v + " ms"; }
  function loadMetrics() {
    fetch(API + "/metrics").then(function (r) { return r.json(); }).then(function (m) {
      var tb = $("plc-metbody"); tb.textContent = "";
      Object.keys(m.by_language).forEach(function (k) {
        var L = m.by_language[k], tr = el("tr");
        [k, L.runs, L.findings, L.attacked, L.confirmed, L.confirm_rate == null ? "–" : Math.round(L.confirm_rate * 100) + "%",
         ms(L.median_scan_ms), ms(L.median_witness_ms), ms(L.median_total_ms)].forEach(function (v) { tr.appendChild(el("td", null, String(v))); });
        tb.appendChild(tr);
      });
      var cb = $("plc-checks"); cb.textContent = "";
      Object.keys(m.by_check).forEach(function (k) {
        var c = m.by_check[k], d = el("div", "plc-cb", k + " · " + c.confirmed + "/" + c.attacked + " confirmed"), i = el("i"), b = el("b");
        b.style.width = (c.attacked ? 100 * c.confirmed / c.attacked : 0) + "%"; i.appendChild(b); d.appendChild(i); cb.appendChild(d);
      });
      var f = m.ai_fixes, rf = m.reference_fixes || {};
      $("plc-metnote").textContent = m.records + " signed records. AI fixes: " + f.total + " (" + (f.FIX_HOLDS || 0) + " hold, " +
        (f.FIX_FAILS || 0) + " fail, " + (f.UNPROVEN || 0) + " unproven). Reference-patch proofs: " +
        (rf.total || 0) + " (" + (rf.FIX_HOLDS || 0) + " hold). " + m.caveat + ".";
    }).catch(function () {});
  }

  // ---------------------------------------------------------------- target panel
  function selectSample(s, btn) {
    state.sel = s;
    var bs = document.querySelectorAll("#plc-samples button");
    for (var i = 0; i < bs.length; i++) bs[i].setAttribute("aria-pressed", "false");
    if (btn) btn.setAttribute("aria-pressed", "true");
    renderCode(s.code); $("plc-file").textContent = s.language + " · " + s.sample_id;
  }
  function loadSamples() {
    fetch(API + "/samples").then(function (r) { return r.json(); }).then(function (d) {
      state.samples = d.samples; var ul = $("plc-samples");
      d.samples.forEach(function (s, i) {
        var li = el("li", /fixed/.test(s.sample_id) ? "fixed" : ""), b = el("button");
        b.type = "button"; b.setAttribute("aria-pressed", "false");
        b.appendChild(el("span", "lang", /fixed/.test(s.sample_id) ? s.language + " ✓" : s.language));
        b.appendChild(document.createTextNode(s.title.replace(/^[^:]+:\s*/, "")));
        b.addEventListener("click", function () { selectSample(s, b); });
        li.appendChild(b); ul.appendChild(li);
        if (i === 0) selectSample(s, b);
      });
      var sel = $("own-lang");
      d.languages.forEach(function (l) { var o = el("option", null, l); o.value = l; sel.appendChild(o); });
    });
  }
  function tab(mode) {
    state.mode = mode;
    $("t-samples").setAttribute("aria-selected", String(mode === "samples"));
    $("t-own").setAttribute("aria-selected", String(mode === "own"));
    $("t-repo").setAttribute("aria-selected", String(mode === "repo"));
    $("p-samples").hidden = mode !== "samples"; $("p-own").hidden = mode !== "own"; $("p-repo").hidden = mode !== "repo";
    $("plc-launch").hidden = mode === "repo"; $("ctl-attack").hidden = mode === "repo";
  }

  // ---------------------------------------------------------------- streaming
  function stream(path, body, onEvent) {
    return fetch(API + path, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "text/event-stream" },
                               body: JSON.stringify(body) }).then(function (resp) {
      if (!resp.ok) return resp.json().catch(function () { return {}; }).then(function (j) {
        throw new Error(j.detail || ("HTTP " + resp.status));
      });
      var reader = resp.body.getReader(), dec = new TextDecoder(), buf = "";
      return (function pump() {
        return reader.read().then(function (x) {
          if (x.done) return;
          buf += dec.decode(x.value, { stream: true });
          var parts = buf.split("\n\n"); buf = parts.pop();
          parts.forEach(function (p) {
            var line = p.split("\n").filter(function (l) { return l.indexOf("data: ") === 0; })[0];
            if (line) { try { onEvent(JSON.parse(line.slice(6))); } catch (e) { /* ignore a torn line */ } }
          });
          return pump();
        });
      })();
    });
  }

  var queue = Promise.resolve();
  function later(fn, ms) { queue = queue.then(function () { return new Promise(function (r) { setTimeout(function () { fn(); r(); }, ms); }); }); }

  function onRunEvent(ev) {
    switch (ev.type) {
      case "queue": later(function () { log("a", "⏳ " + ev.message + " (" + ev.waiting + " waiting)"); }, 0); break;
      case "start": later(function () {
        state.runId = ev.run_id; log("k", "▶ run " + ev.run_id + "  " + ev.language + "  " + ev.lines + " lines  sha256 " + ev.source_sha256.slice(0, 16) + "…");
        stage("scan");
      }, 0); break;
      case "scan": queue = queue.then(sweepAnim); later(function () {
        log("k", "⌕ scanned in " + ev.ms + " ms with " + ev.engine + ": " + ev.findings + " finding(s)");
        stage("finding");
      }, 0); break;
      case "finding": later(function () {
        mark(ev.line, "f", ev.check + (ev.cwe ? " · " + ev.cwe : ""));
        log("a", "⚑ line " + ev.line + "  " + ev.check + "  [" + ev.impact + "]  " + (ev.reach || "no traced entry point"));
        var d = el("div", "plc-fd"); d.id = "fd-" + ev.idx;
        d.appendChild(el("span", "st", ev.witness_available ? "QUEUED" : "NO WITNESS"));
        d.appendChild(el("b", null, ev.check + " · line " + ev.line)); d.appendChild(el("p", null, ev.plain + (ev.cwe ? " (" + ev.cwe + ")" : "")));
        if (ev.demoted) d.appendChild(el("p", null, "Demoted: " + ev.demoted));
        var acts = el("div", "acts");
        if (ev.witness_available) {
          var ab = el("button", "atk", "⚔ Attack only this"); ab.type = "button";
          ab.addEventListener("click", function () { launch({ only_line: ev.line, max_attacks: 1 }); });
          acts.appendChild(ab);
          var vb = el("button", "atk", /^(c|cpp)$/.test(state.lang) ? "⚔ Fuzz it (libFuzzer)" : "⚔ All bypass variants"); vb.type = "button";
          vb.addEventListener("click", function () { launch({ only_line: ev.line, max_attacks: 1, variants: true }); });
          acts.appendChild(vb);
        }
        d.appendChild(acts);
        $("plc-findings").appendChild(d);
      }, 260); break;
      case "attack": later(function () {
        stage("attack"); log("r", "⚔ attacking line " + ev.line + " (" + ev.check + "): " + ev.plan);
        var st = document.querySelector("#fd-" + ev.idx + " .st"); if (st) st.textContent = "ATTACKING…";
        if (ev.idx == null) mark(ev.line, "f", "re-attacking");
      }, 300); break;
      case "witness": later(function () {
        stage("witness", ev.status === "CONFIRMED" ? "hit" : "active");
        var hit = ev.status === "CONFIRMED";
        mark(ev.line, hit ? "x" : "ok", hit ? "EXPLOIT CONFIRMED" : ev.status.replace("_", " "));
        log(hit ? "r" : "g", (hit ? "✖ " : "✓ ") + ev.status + " in " + (ev.ms != null ? ev.ms + " ms: " : ": ") + ev.evidence);
        var fd = document.getElementById("fd-" + ev.idx);
        if (fd) {
          var st = fd.querySelector(".st"); st.textContent = ev.status + (ev.variants_of ? " " + ev.variants_hit + "/" + ev.variants_of : "");
          st.className = "st " + ev.status; fd.insertBefore(el("p", null, ev.evidence), fd.querySelector(".acts"));
          if (hit) {
            var fb = el("button", "fx", "⚡ AI patch this + re-attack"); fb.type = "button";
            fb.addEventListener("click", function () { fixIt({ check: ev.check, line: ev.line }); });
            fd.querySelector(".acts").appendChild(fb);
          }
        }
        if (hit && ev.idx != null) state.confirmed.push({ check: ev.check, line: ev.line });
      }, 200); break;
      case "verdict": later(function () {
        stage("verdict");
        var m = { EXPLOIT_CONFIRMED: ["red", "EXPLOIT CONFIRMED", ev.confirmed + " of " + ev.attacked + " attack(s) reached a dangerous call in the sandbox"],
                  FINDINGS_NOT_CONFIRMED: ["amber", "FINDINGS, NOT PROVEN", ev.findings + " finding(s); no attack reached a sink. Not upgraded."],
                  NO_FINDINGS: ["green", "NO FINDINGS", "No rule matched. That is not proof the code is safe."] }[ev.verdict];
        verdictBox(m[0], m[1], m[2] + " · " + ev.total_ms + " ms total");
        log("v", "■ verdict " + ev.verdict);
        $("plc-ai").hidden = !state.confirmed.length;
      }, 200); break;
      case "signed": later(function () { stage("signed"); showRecord(ev.record); log("g", "✎ signed: record " + ev.record.record_hash.slice(0, 20) + "… seq " + ev.record.sequence); loadFeed(); loadStatus(); loadMetrics(); }, 200); break;
      case "note": later(function () { log("a", "ℹ " + ev.message); }, 0); break;
      case "error": later(function () { log("r", "⚠ " + ev.message); verdictBox("amber", "NOT RUN", ev.message); }, 0); break;
    }
  }

  function controls(over) {
    var c = { max_attacks: parseInt($("c-depth").value, 10), variants: $("c-pay").value === "var" };
    var ln = parseInt($("c-line").value, 10); if (ln > 0) c.only_line = ln;
    over = over || {}; Object.keys(over).forEach(function (k) { c[k] = over[k]; });
    return c;
  }
  function launch(over) {
    if (state.busy) return;
    var body, again = over && over.only_line && state.lastBody;
    if (again) {
      body = {}; Object.keys(state.lastBody).forEach(function (k) { if (["max_attacks", "variants", "only_line"].indexOf(k) < 0) body[k] = state.lastBody[k]; });
    } else if (state.mode === "samples") {
      if (!state.sel) return; body = { sample_id: state.sel.sample_id };
      state.code = state.sel.code; state.lang = state.sel.language; state.sampleId = state.sel.sample_id;
    } else {
      var code = $("own-code").value; if (!code.trim()) { $("own-code").focus(); return; }
      body = { language: $("own-lang").value, code: code };
      state.code = code; state.lang = body.language; state.sampleId = null;
      renderCode(code); $("plc-file").textContent = body.language + " · your code";
    }
    var ctl = controls(over); Object.keys(ctl).forEach(function (k) { body[k] = ctl[k]; });
    state.lastBody = body; state.shown = state.code;
    state.busy = true; state.confirmed = []; state.record = null;
    $("plc-launch").disabled = true; $("plc-findings").textContent = ""; $("plc-fixout").textContent = "";
    $("plc-ai").hidden = true; $("plc-rec").hidden = true; $("plc-console").textContent = ""; resetTrack();
    if (state.mode === "samples" || again) renderCode(state.code);
    verdictBox("", "ATTACK IN PROGRESS", "streaming live from the sandbox");
    log("k", "⇢ launching against " + (state.sampleId || "your " + state.lang + " file") + " · depth " + body.max_attacks +
        (body.variants ? " · all bypass variants" : "") + (body.only_line ? " · line " + body.only_line + " only" : ""));
    stream("/run", body, onRunEvent).catch(function (e) { later(function () { log("r", "⚠ " + e.message); verdictBox("amber", "NOT RUN", e.message); }, 0); })
      .then(function () { later(function () { state.busy = false; $("plc-launch").disabled = false; }, 0); });
  }

  // ---------------------------------------------------------------- AI fix
  function diff(a, b) {
    var A = a.split("\n"), B = b.split("\n"), n = A.length, m = B.length, i, j;
    if (n * m > 400000) return [["~", "(file too large to diff in the browser)"]];
    var L = []; for (i = 0; i <= n; i++) { L.push(new Int32Array(m + 1)); }
    for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    var out = []; i = 0; j = 0;
    while (i < n && j < m) { if (A[i] === B[j]) { out.push([" ", A[i]]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) out.push(["-", A[i++]]); else out.push(["+", B[j++]]); }
    while (i < n) out.push(["-", A[i++]]); while (j < m) out.push(["+", B[j++]]);
    return out;
  }
  function fixIt(chosen) {
    var target = (chosen && chosen.line) ? chosen : state.confirmed[0]; if (!target || state.busy) return;
    $("plc-ai").hidden = false;
    state.busy = true; $("plc-fix").disabled = true; var out = $("plc-fixout"); out.textContent = "";
    var body = { language: state.lang, check: target.check, line: target.line,
                 parent_record_hash: state.record ? state.record.record_hash : "" };
    if (state.sampleId) body.sample_id = state.sampleId; else body.code = state.code;
    log("v", "⚡ asking the model for a patch of " + target.check + " at line " + target.line);
    resetTrack();
    stream("/fix", body, function (ev) {
      if (ev.type === "ai_request") later(function () { log("v", "… " + ev.model + " (effort " + ev.effort + ") is writing a patch"); }, 0);
      else if (ev.type === "ai_patch") later(function () {
        log("v", "✚ patch received in " + ev.ms + " ms (" + ev.tokens.output + " output tokens): " + ev.explanation);
        var d = el("div", "plc-diff");
        diff(state.code, ev.fixed_code).forEach(function (r) { if (r[0] !== " " || true) d.appendChild(el("div", r[0] === "+" ? "add" : r[0] === "-" ? "del" : "", r[0] + " " + r[1])); });
        out.appendChild(el("p", "plc-note", ev.explanation)); out.appendChild(d);
        renderCode(ev.fixed_code); state.shown = ev.fixed_code; $("plc-file").textContent = state.lang + " · AI-patched";
      }, 0);
      else if (ev.type === "rescan") later(function () { stage("scan"); log("k", "⌕ re-scan of the patch: " + ev.findings + " finding(s), " + ev.same_check + " of the same kind"); }, 200);
      else if (ev.type === "gate") later(function () { log(ev.holds ? "g" : "a", "⛨ variant + behavior gate: " + (ev.holds ? "holds" : "does not hold") + (ev.feedback ? " · " + ev.feedback : "")); }, 100);
      else if (ev.type === "fix_verdict") later(function () {
        stage("verdict");
        var m = { FIX_HOLDS: ["green", "AI FIX HOLDS", "The re-attack was blocked. Decided by the witness, not the model."],
                  FIX_FAILS: ["red", "AI FIX FAILS", "The patched file is still exploitable."],
                  UNPROVEN: ["amber", "AI FIX UNPROVEN", "The witness could not show the patch blocks the attack. Not upgraded."] }[ev.verdict];
        verdictBox(m[0], m[1], m[2]); log(ev.verdict === "FIX_HOLDS" ? "g" : "r", "■ fix verdict " + ev.verdict);
      }, 100);
      else onRunEvent(ev);
    }).catch(function (e) { later(function () { log("r", "⚠ " + e.message); out.appendChild(el("p", "plc-note", e.message)); }, 0); })
      .then(function () { later(function () { state.busy = false; $("plc-fix").disabled = false; }, 0); });
  }

  // ---------------------------------------------------------------- codebase mode
  var SUF = { ".py": "python", ".js": "javascript", ".mjs": "javascript", ".cjs": "javascript", ".ts": "typescript",
              ".mts": "typescript", ".cts": "typescript", ".tsx": "typescript", ".go": "go", ".java": "java", ".rs": "rust",
              ".c": "c", ".cc": "cpp", ".cpp": "cpp", ".cxx": "cpp" };
  var SKIP = /(^|\/)(node_modules|vendor|\.git|dist|build|out|target|third_party|\.venv|venv|__pycache__)\//;
  var repo = { files: [], results: [], record: null };
  function langOf(p) { p = p.toLowerCase(); for (var s in SUF) if (p.slice(-s.length) === s) return SUF[s]; return null; }
  function takeFiles(list) {
    var keep = [], bytes = 0, skipped = 0;
    Array.prototype.forEach.call(list, function (f) {
      var p = f.webkitRelativePath || f.relativePath || f.name;
      if (!langOf(p) || SKIP.test(p) || f.size > 200000) { skipped++; return; }
      if (keep.length >= 400 || bytes + f.size > 3 * 1024 * 1024) { skipped++; return; }
      keep.push(f); bytes += f.size;
    });
    return Promise.all(keep.map(function (f) { return f.text().then(function (t) { return { path: f.webkitRelativePath || f.relativePath || f.name, code: t }; }); }))
      .then(function (files) {
        repo.files = files;
        $("repo-sel").textContent = files.length + " source files selected (" + Math.round(bytes / 1024) + " KB); " + skipped + " skipped (other types, dependencies, build output, over limits).";
        $("repo-go").disabled = !files.length; $("evo-go").disabled = !files.length;
      });
  }
  function walkEntry(entry, prefix, out) {
    return new Promise(function (res) {
      if (entry.isFile) entry.file(function (f) { f.relativePath = prefix + f.name; out.push(f); res(); }, function () { res(); });
      else if (entry.isDirectory) {
        var r = entry.createReader(), all = [];
        (function more() { r.readEntries(function (es) { if (!es.length) return Promise.all(all.map(function (e) { return walkEntry(e, prefix + entry.name + "/", out); })).then(res); all = all.concat(es); more(); }, function () { res(); }); })();
      } else res();
    });
  }
  function setupRepo() {
    $("repo-pick").addEventListener("change", function (e) { takeFiles(e.target.files); });
    var d = $("repo-drop");
    d.addEventListener("dragover", function (e) { e.preventDefault(); d.classList.add("over"); });
    d.addEventListener("dragleave", function () { d.classList.remove("over"); });
    d.addEventListener("drop", function (e) {
      e.preventDefault(); d.classList.remove("over");
      var items = e.dataTransfer.items, out = [], ps = [];
      for (var i = 0; i < items.length; i++) { var en = items[i].webkitGetAsEntry && items[i].webkitGetAsEntry(); if (en) ps.push(walkEntry(en, "", out)); }
      if (ps.length) Promise.all(ps).then(function () { takeFiles(out); }); else takeFiles(e.dataTransfer.files);
    });
    $("repo-go").addEventListener("click", scanRepo);
    $("evo-go").addEventListener("click", evolveRepo);
    $("evo-dl").addEventListener("click", function () {
      if (!evo.mbox) return;
      var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([evo.mbox], { type: "application/mbox" }));
      a.download = "proofloop-evolve.mbox"; a.click();
    });
    $("repo-sarif").addEventListener("click", function () {
      var rules = {}, results = [];
      repo.results.forEach(function (f) {
        f.findings.forEach(function (x) {
          rules[x.check] = { id: x.check, shortDescription: { text: x.plain || x.check }, properties: x.cwe ? { tags: [x.cwe] } : {} };
          results.push({ ruleId: x.check, level: x.impact === "BIG" ? "error" : "warning",
            message: { text: (x.plain || x.check) + (x.reach ? " (" + x.reach + ")" : "") },
            locations: [{ physicalLocation: { artifactLocation: { uri: f.path }, region: { startLine: Math.max(1, x.line) } } }] });
        });
      });
      var sarif = { version: "2.1.0", $schema: "https://json.schemastore.org/sarif-2.1.0.json",
        runs: [{ tool: { driver: { name: "PROOFLOOP", informationUri: location.origin + API, rules: Object.keys(rules).map(function (k) { return rules[k]; }) } },
                 results: results, properties: { record_hash: repo.record && repo.record.record_hash } }] };
      var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(sarif, null, 2)], { type: "application/sarif+json" }));
      a.download = "proofloop.sarif"; a.click();
    });
    $("repo-base").addEventListener("change", function (e) {
      var f = e.target.files[0]; if (!f) return;
      f.text().then(function (t) {
        var base = JSON.parse(t), key = function (p, x) { return p + "|" + x.check + "|" + (x.snippet || x.line); };
        var old = {}, now = {};
        (base.files || []).forEach(function (r) { (r.findings || []).forEach(function (x) { old[key(r.path, x)] = 1; }); });
        repo.results.forEach(function (r) { r.findings.forEach(function (x) { now[key(r.path, x)] = 1; }); });
        var added = Object.keys(now).filter(function (k) { return !old[k]; }), gone = Object.keys(old).filter(function (k) { return !now[k]; });
        $("repo-diff").textContent = "Against the baseline: " + added.length + " new, " + gone.length + " gone, " +
          (Object.keys(now).length - added.length) + " unchanged." + (added.length ? " New: " + added.slice(0, 8).map(function (k) { return k.split("|").slice(0, 2).join(" "); }).join("; ") : "");
      }).catch(function () { $("repo-diff").textContent = "That file is not a PROOFLOOP findings export."; });
    });
    $("repo-export").addEventListener("click", function () {
      var blob = new Blob([JSON.stringify({ schema: "cain42.proofloop.live.codebase.export.v1", record_hash: repo.record && repo.record.record_hash,
        files: repo.results }, null, 2)], { type: "application/json" });
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "proofloop-findings.json"; a.click();
    });
  }
  function attackFromRepo(file, f, variants) {
    $("own-code").value = file.code; $("own-lang").value = file.language; tab("own");
    state.lastBody = null; $("c-line").value = f.line; $("c-depth").value = "1"; $("c-pay").value = variants ? "var" : "std";
    log("k", "⇢ " + file.path + " line " + f.line + " (" + f.check + ") sent to the attack bay");
    launch();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function scanRepo() {
    if (state.busy || !repo.files.length) return;
    state.busy = true; $("repo-go").disabled = true; repo.results = []; repo.record = null;
    $("plc-repo").hidden = false; $("repo-body").textContent = ""; $("repo-heat").textContent = ""; $("repo-prog").style.width = "0";
    $("plc-console").textContent = ""; verdictBox("", "CODEBASE SCAN", "static pass over " + repo.files.length + " files");
    var byPath = {}; repo.files.forEach(function (f) { byPath[f.path] = f; });
    stream("/codebase", { files: repo.files }, function (ev) {
      if (ev.type === "codebase_start") log("k", "▶ codebase scan " + ev.run_id + " · " + ev.files + " files");
      else if (ev.type === "file") {
        $("repo-prog").style.width = (100 * (ev.n + 1) / repo.files.length) + "%";
        if (ev.skipped || ev.error) { log("a", "· " + ev.path + " " + (ev.skipped || ev.error)); return; }
        var src = byPath[ev.path] || {}, file = { path: ev.path, language: ev.language, code: src.code, findings: ev.findings };
        repo.results.push({ path: ev.path, language: ev.language, lines: ev.lines, ms: ev.ms, findings: ev.findings });
        var big = ev.findings.filter(function (f) { return f.impact === "BIG"; }).length;
        var cell = el("span", big ? "big" : ev.findings.length > 2 ? "f2" : ev.findings.length ? "f1" : "ok");
        cell.title = ev.path + ": " + ev.findings.length + " finding(s)"; $("repo-heat").appendChild(cell);
        if (ev.findings.length) log(big ? "r" : "a", "⚑ " + ev.path + ": " + ev.findings.length + " finding(s)" + (big ? ", " + big + " BIG" : ""));
        if (!ev.findings.length) return;
        var tr = el("tr"); tr.appendChild(el("td", null, ev.path)); tr.appendChild(el("td", null, ev.language));
        tr.appendChild(el("td", null, String(ev.lines))); tr.appendChild(el("td", null, String(ev.findings.length)));
        var td = el("td"), ctl = el("td");
        ev.findings.forEach(function (f) {
          td.appendChild(el("div", null, f.line + " · " + f.check + " · " + f.impact + (f.cwe ? " · " + f.cwe : "")));
          if (f.witness_available) {
            var b = el("button", null, "⚔ L" + f.line); b.type = "button"; b.title = "attack this finding live";
            b.addEventListener("click", function () { attackFromRepo(file, f, false); }); ctl.appendChild(b);
            var v = el("button", null, (/^(c|cpp)$/.test(file.language) ? "⚡fuzz L" : "⚔⚔ L") + f.line); v.type = "button"; v.title = "attack with every bypass variant / fuzz it";
            v.addEventListener("click", function () { attackFromRepo(file, f, true); }); ctl.appendChild(v);
          }
        });
        tr.appendChild(td); tr.appendChild(ctl); $("repo-body").appendChild(tr);
        cell.addEventListener("click", function () { tr.classList.add("hl"); tr.scrollIntoView({ block: "center", behavior: "smooth" }); setTimeout(function () { tr.classList.remove("hl"); }, 2000); });
      } else if (ev.type === "codebase_verdict") {
        $("repo-sum").textContent = ev.files_scanned + " files · " + ev.findings + " findings · " + ev.big + " BIG · " + ms(ev.total_ms);
        verdictBox(ev.big ? "red" : ev.findings ? "amber" : "green", ev.big ? ev.big + " BIG FINDINGS" : ev.findings ? ev.findings + " FINDINGS" : "NO FINDINGS",
                   "Static pass only. Use ⚔ on a finding to attack it live in the sandbox.");
      } else if (ev.type === "signed") { repo.record = ev.record; showRecord(ev.record); log("g", "✎ codebase scan signed " + ev.record.record_hash.slice(0, 20) + "…"); loadFeed(); }
      else if (ev.type === "error" || ev.type === "queue") onRunEvent(ev);
    }).catch(function (e) { log("r", "⚠ " + e.message); verdictBox("amber", "NOT RUN", e.message); })
      .then(function () { state.busy = false; $("repo-go").disabled = false; });
  }
  var evo = { mbox: null };
  function evoStep(cls, msg) { var li = el("li", cls, now() + "  " + msg); $("evo-steps").appendChild(li); $("evo-steps").scrollTop = 1e9; log(cls === "g" ? "g" : cls === "r" ? "r" : cls === "v" ? "v" : "k", msg); }
  function evolveRepo() {
    if (state.busy || !repo.files.length) return;
    state.busy = true; $("evo-go").disabled = true; $("repo-go").disabled = true; evo.mbox = null;
    $("plc-evo").hidden = false; $("evo-steps").textContent = ""; $("evo-patches").textContent = "";
    $("evo-dl").hidden = true; $("evo-apply").hidden = true; $("evo-sum").textContent = "";
    $("plc-console").textContent = ""; resetTrack();
    verdictBox("", "EVOLVING", "attack → AI patch → re-attack → sign, file by file");
    $("plc-evo").scrollIntoView({ behavior: "smooth", block: "start" });
    var byPath = {}; repo.files.forEach(function (f) { byPath[f.path] = f; });
    stream("/evolve", { files: repo.files, max_attacks: parseInt($("evo-att").value, 10), max_fixes: parseInt($("evo-fix").value, 10) }, function (ev) {
      switch (ev.type) {
        case "evolve_start": evoStep("k", "▶ evolve " + ev.run_id + " · " + ev.files + " files · up to " + ev.max_attacks + " attacks, " + ev.max_fixes + " AI fixes"); stage("scan"); break;
        case "evolve_file": if (ev.findings) evoStep(ev.attackable ? "a" : "", "⌕ " + ev.path + ": " + ev.findings + " finding(s), " + ev.attackable + " attackable"); break;
        case "attack": stage("attack"); evoStep("r", "⚔ " + (ev.path || "") + ":" + ev.line + " " + ev.check + (ev.plan === "re-attack the patched file" ? " · re-attacking the patch" : "")); break;
        case "witness": stage("witness", ev.status === "CONFIRMED" ? "hit" : "active");
          evoStep(ev.status === "CONFIRMED" ? "r" : "g", (ev.status === "CONFIRMED" ? "✖ " : "✓ ") + (ev.path || "") + ":" + ev.line + " " + ev.status + " · " + ev.evidence); break;
        case "ai_request": evoStep("v", "⚡ " + ev.path + ": " + ev.model + " is writing a patch"); break;
        case "ai_patch": evoStep("v", "✚ " + ev.path + ": patch received · " + ev.explanation); break;
        case "rescan": evoStep("k", "⌕ " + ev.path + " re-scanned: " + ev.same_check + " finding(s) of the same kind left"); break;
        case "gate": evoStep(ev.holds ? "g" : "a", "⛨ " + ev.path + " variant + behavior gate: " + (ev.holds ? "holds" : "does not hold")); break;
        case "fix_verdict": evoStep(ev.verdict === "FIX_HOLDS" ? "g" : "r", "■ " + ev.path + ": " + ev.verdict); break;
        case "fix_signed": evoStep("g", "✎ " + ev.path + ": fix record " + ev.record_hash.slice(0, 16) + "… signed"); break;
        case "note": evoStep("a", "ℹ " + ev.message); break;
        case "evolve_patch":
          var card = el("div", "plc-patch");
          card.appendChild(el("b", null, "✓ " + ev.path + ":" + ev.line + " · " + ev.check + (ev.cwe ? " · " + ev.cwe : "")));
          card.appendChild(el("p", "plc-note", ev.explanation || ""));
          card.appendChild(el("p", "plc-note", "Before: " + ev.before));
          var d = el("div", "plc-diff");
          ev.diff.split("\n").forEach(function (l) { d.appendChild(el("div", l[0] === "+" && l.slice(0, 3) !== "+++" ? "add" : l[0] === "-" && l.slice(0, 3) !== "---" ? "del" : "", l)); });
          card.appendChild(d);
          var a = el("a", null, "verify fix record " + String(ev.record_hash).slice(0, 16) + "…"); a.href = API + "/verify/" + encodeURIComponent(ev.run_id); a.target = "_blank"; a.rel = "noopener";
          var pp = el("p", "plc-note"); pp.appendChild(a); card.appendChild(pp);
          $("evo-patches").appendChild(card); break;
        case "evolve_verdict":
          stage("verdict");
          $("evo-sum").textContent = ev.files + " files · " + ev.confirmed + " exploit(s) proven · " + ev.fixes_holding + "/" + ev.fixes_tried + " AI fixes hold · " + ms(ev.total_ms);
          var m = { EVOLVED: ["green", "CODEBASE EVOLVED", ev.fixes_holding + " proven fix(es) ready to merge"],
                    EXPLOITS_UNFIXED: ["red", "EXPLOITS, NO PROVEN FIX", ev.confirmed + " exploit(s) proven; no patch held (or AI unavailable)"],
                    NOTHING_PROVEN: ["amber", "NOTHING PROVEN", "No attack reached a sink this round"] }[ev.verdict];
          verdictBox(m[0], m[1], m[2]); break;
        case "signed": stage("signed"); showRecord(ev.record); evoStep("g", "✎ evolve record signed " + ev.record.record_hash.slice(0, 20) + "…"); loadFeed(); loadStatus(); loadMetrics(); break;
        case "patch_series": evo.mbox = ev.mbox; $("evo-dl").hidden = false; $("evo-apply").hidden = false;
          evoStep("g", "⬇ patch series ready: " + ev.commits + " commit(s)"); break;
        default: onRunEvent(ev);
      }
    }).catch(function (e) { evoStep("r", "⚠ " + e.message); verdictBox("amber", "NOT RUN", e.message); })
      .then(function () { state.busy = false; $("evo-go").disabled = false; $("repo-go").disabled = false; });
  }
  function engineerConsole() {
    var o = location.origin;
    $("eng-curl").textContent = [
      "# attack one file live (SSE: start, scan, finding, attack, witness, verdict, signed)",
      "curl -N " + o + API + "/run -H 'content-type: application/json' \\",
      "  -d '{\"language\":\"python\",\"code\":\"...\",\"max_attacks\":3,\"variants\":true,\"only_line\":12}'",
      "",
      "# static scan of a whole codebase (up to 400 files / 3 MB)",
      "curl -N " + o + API + "/codebase -H 'content-type: application/json' -d '{\"files\":[{\"path\":\"api/app.py\",\"code\":\"...\"}]}'",
      "",
      "# evolve a codebase: attack, AI patch, re-attack, sign; the last event carries a git am patch series",
      "curl -N " + o + API + "/evolve -H 'content-type: application/json' -d '{\"files\":[...],\"max_attacks\":4,\"max_fixes\":3}'",
      "",
      "# AI patch + re-attack a confirmed finding",
      "curl -N " + o + API + "/fix -H 'content-type: application/json' -d '{\"language\":\"python\",\"code\":\"...\",\"check\":\"command_injection\",\"line\":12}'",
      "",
      "# measure and verify",
      "curl " + o + API + "/metrics      curl " + o + API + "/feed",
      "curl " + o + API + "/verify/<run_id>      curl " + o + API + "/public-key"
    ].join("\n");
    fetch("/github/proofloop/app").then(function (r) { return r.json(); }).then(function (g) {
      $("evo-gh").textContent = g.configured ? "Or let the GitHub App open the pull request and post the proof on it: " + g.install_url
        : "Opening the pull request for you needs the PROOFLOOP GitHub App, which is built but not registered yet; until then, git am + push as above.";
      $("eng-gh").textContent = g.configured ? "PROOFLOOP on every pull request: GitHub App installable at " + g.install_url
        : "PROOFLOOP on every pull request (GitHub App): built and deployed, waiting for registration, so it is not installable yet.";
    }).catch(function () {});
  }

  // ---------------------------------------------------------------- in-browser verification
  function canon(v) {
    if (v === null || typeof v !== "object") return JSON.stringify(v);
    if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
    return "{" + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ":" + canon(v[k]); }).join(",") + "}";
  }
  function b64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }
  function showRecord(rec) {
    state.record = rec; $("plc-rec").hidden = false; $("plc-verout").textContent = "";
    var dl = $("plc-recdl"); dl.textContent = "";
    [["run", rec.run_id], ["verdict", rec.verdict], ["sequence", rec.sequence], ["at", rec.at], ["source sha256", rec.source_sha256 || rec.fixed_sha256 || (rec.files ? rec.files.length + " file digests" : "–")],
     ["prev hash", rec.prev_record_hash], ["record hash", rec.record_hash], ["signature", String(rec.signature_b64).slice(0, 44) + "…"]]
      .forEach(function (p) { dl.appendChild(el("dt", null, p[0])); dl.appendChild(el("dd", null, String(p[1]))); });
    $("plc-reclink").href = API + "/runs/" + encodeURIComponent(rec.run_id);
  }
  function verify() {
    var rec = state.record, out = $("plc-verout"); if (!rec) return; out.textContent = "";
    if (!(window.crypto && crypto.subtle)) { out.appendChild(el("div", "bad", "This browser has no WebCrypto.")); return; }
    var body = {}; Object.keys(rec).forEach(function (k) { if (["record_hash", "signature_b64", "public_key_b64"].indexOf(k) < 0) body[k] = rec[k]; });
    var keyP = state.pinnedKey ? Promise.resolve(state.pinnedKey) : fetch(API + "/public-key").then(function (r) { return r.json(); }).then(function (k) { state.pinnedKey = k; return k; });
    keyP.then(function (k) {
      return crypto.subtle.digest("SHA-256", new TextEncoder().encode(canon(body))).then(function (h) {
        var ok = hex(h) === rec.record_hash;
        out.appendChild(el("div", ok ? "ok" : "bad", (ok ? "✓" : "✖") + " SHA-256 of the canonical record " + (ok ? "matches" : "does NOT match") + " record_hash"));
        if (k.public_key_b64 !== rec.public_key_b64) out.appendChild(el("div", "bad", "✖ record names a different key than the pinned one"));
        return crypto.subtle.importKey("raw", b64(k.public_key_b64), { name: "Ed25519" }, false, ["verify"]).then(function (ck) {
          return crypto.subtle.verify({ name: "Ed25519" }, ck, b64(rec.signature_b64), new TextEncoder().encode(rec.record_hash));
        }).then(function (sig) {
          out.appendChild(el("div", sig ? "ok" : "bad", (sig ? "✓" : "✖") + " Ed25519 signature " + (sig ? "verifies" : "FAILS") + " against pinned key " + String(k.fingerprint).slice(0, 23)));
          out.appendChild(el("div", null, "Try it: edit the record JSON and run the offline verifier; any change fails."));
        });
      });
    }).catch(function (e) { out.appendChild(el("div", "bad", "Could not verify here (" + e.message + "); this browser may lack Ed25519 in WebCrypto.")); });
  }

  $("t-samples").addEventListener("click", function () { tab("samples"); });
  $("t-own").addEventListener("click", function () { tab("own"); });
  $("t-repo").addEventListener("click", function () { tab("repo"); });
  setupRepo(); engineerConsole();
  $("plc-launch").addEventListener("click", function () { launch(); });
  $("plc-fix").addEventListener("click", function () { fixIt(); });
  $("plc-edit").addEventListener("click", function () {
    var code = state.shown || (state.sel && state.sel.code) || ""; if (!code) return;
    $("own-code").value = code; $("own-lang").value = state.lang || (state.sel && state.sel.language) || "python";
    tab("own"); $("own-code").focus();
    log("k", "✎ loaded into the editor: change anything, then launch again");
  });
  $("plc-verify").addEventListener("click", verify);
  try { if (localStorage.getItem("plc-theme") === "light") document.documentElement.dataset.theme = "light"; } catch (e) {}
  loadSamples(); loadStatus(); loadFeed(); loadMetrics();
  setInterval(loadStatus, 5000); setInterval(loadFeed, 4000); setInterval(loadMetrics, 15000);
})();
