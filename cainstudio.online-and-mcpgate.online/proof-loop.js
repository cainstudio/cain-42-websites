/* Top of the homepage: FALSEWORK finds it, KEYSTONE fixes and tests it, CAIN-42 commits the proof. Every result here comes
   from a live route or a published file, and every server value is inserted with textContent. Nothing runs until pressed. */
(function () {
  "use strict";
  var root = document.getElementById("proof-loop");
  if (!root) return;
  var KS = /(^|\.)clawx\.click$/.test(location.hostname) ? "/api/v1" : "";
  var TRAIL = "/evidence/keystone-trail/";
  var trail = null;
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function post(path, body) {
    return fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), credentials: "omit" })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); });
  }

  // Step 1: FALSEWORK, on the visitor's own code
  $("pl-scan").addEventListener("click", function () {
    var out = $("pl-scan-out"), btn = this;
    btn.disabled = true;
    clear(out);
    out.appendChild(el("p", "pl-note", "Reading every line…"));
    post(KS + "/keystone/scan-source", { name: "your_code.py", source: $("pl-code").value }).then(function (r) {
      clear(out);
      if (r.status === 429) { out.appendChild(el("p", "pl-note", "The hourly limit for free scans is used up. Please try again later.")); return; }
      if (r.status !== 200) { out.appendChild(el("p", "pl-note", "The scan did not run (HTTP " + r.status + "). No result is shown, because none was produced.")); return; }
      var f = r.body.findings || [];
      out.appendChild(el("p", "pl-grade", "Grade: " + r.body.grade + " · " + f.length + " finding" + (f.length === 1 ? "" : "s")));
      f.forEach(function (x) {
        var row = el("div", "pl-find");
        row.appendChild(el("b", "pl-line", "line " + x.line));
        row.appendChild(el("span", "pl-sev pl-" + String(x.severity).toLowerCase(), x.severity));
        row.appendChild(el("span", "pl-detail", x.detail));
        out.appendChild(row);
      });
      if (!f.length) out.appendChild(el("p", "pl-note", "No check fired. That is not proof the code works; it means these checks found nothing."));
    }).catch(function () { clear(out); out.appendChild(el("p", "pl-note", "The scan could not be reached. No result is shown.")); })
      .then(function () { btn.disabled = false; });
  });

  // Steps 2 and 3: the published trail
  function showRecord(row) {
    var out = $("pl-fix-out");
    clear(out);
    out.appendChild(el("p", "pl-note", "Loading the signed record…"));
    fetch(TRAIL + row.record_file).then(function (r) { return r.json(); }).then(function (rec) {
      clear(out);
      var ok = rec.verdict === "VERIFIED_FIX";
      out.appendChild(el("p", "pl-grade " + (ok ? "pl-good" : "pl-bad"), rec.verdict + " · " + rec.path + (row.line ? ", line " + row.line : "")));
      if (row.detail) out.appendChild(el("p", "pl-note", row.detail));
      var ref = (rec.tests || {}).reference;
      if (ref) out.appendChild(el("p", "pl-note", "Independent test: " + (ref.before.some_not_passed ? "failed" : "passed") + " on the old code, " + (ref.after.all_passed ? "passed" : "did not pass") + " on the fix."));
      (rec.reasons || []).forEach(function (why) { out.appendChild(el("p", "pl-note", "Why not verified: " + why)); });
      if (rec.diff) out.appendChild(el("pre", "pl-diff", rec.diff));
      $("pl-check").dataset.seq = String(row.sequence);
      $("pl-check-out").textContent = "";
      $("pl-check").textContent = "Check record #" + row.sequence + "'s certificate now";
    }).catch(function () { clear(out); out.appendChild(el("p", "pl-note", "The record could not be loaded.")); });
  }

  fetch(TRAIL + "trail.json").then(function (r) { return r.json(); }).then(function (t) {
    trail = t;
    var body = $("pl-trail");
    clear(body);
    var verified = t.records.filter(function (r) { return r.verdict === "VERIFIED_FIX"; }).length;
    $("pl-count").textContent = t.records.length + " recorded runs on sample code: " + verified + " verified fixes, " +
      t.records.filter(function (r) { return r.verdict === "NOT_VERIFIED"; }).length + " rejected, all kept on the record.";
    t.records.slice().reverse().forEach(function (r) {
      var tr = el("tr");
      [("#" + r.sequence), (r.at || "").slice(0, 10), r.path + (r.line ? ":" + r.line : ""), r.verdict, r.quorum_sequence ? "#" + r.quorum_sequence : "none"].forEach(function (v) {
        tr.appendChild(el("td", null, v));
      });
      var cell = el("td");
      var b = el("button", "pl-mini", "Open");
      b.type = "button";
      b.addEventListener("click", function () { showRecord(r); });
      cell.appendChild(b);
      tr.appendChild(cell);
      body.appendChild(tr);
    });
    var first = t.records.filter(function (r) { return r.verdict === "VERIFIED_FIX"; }).pop();
    if (first) showRecord(first);
    startWhenSeen();
  }).catch(function () { $("pl-count").textContent = "The trail could not be loaded."; });


  // ---------------------------------------------------------------- the animation: a replay of one real signed record
  var anim = { timers: [], ran: false };
  function later(fn, ms) { anim.timers.push(setTimeout(fn, ms)); }
  function stopAnim() { anim.timers.forEach(clearTimeout); anim.timers = []; }
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function playAnim() {
    if (!trail) return;
    var row = trail.records.filter(function (r) { return r.verdict === "VERIFIED_FIX" && r.receipt_file; }).pop();
    if (!row) return;
    stopAnim();
    Promise.all([fetch(TRAIL + row.record_file).then(function (r) { return r.json(); }),
                 fetch(TRAIL + row.receipt_file).then(function (r) { return r.json(); })]).then(function (got) {
      runAnim(row, got[0], got[1]);
    }).catch(function () { $("pl-a-status").textContent = "The recorded run could not be loaded."; });
  }

  function runAnim(row, rec, receipt) {
    var code = $("pl-a-code"), fix = $("pl-a-fix"), tests = $("pl-a-tests"), hash = $("pl-a-hash"), nodes = $("pl-a-nodes"),
      bundle = $("pl-a-bundle"), status = $("pl-a-status");
    [code, fix, tests, nodes].forEach(clear);
    hash.textContent = "";
    bundle.hidden = true;
    ["pl-a1", "pl-a2", "pl-a3"].forEach(function (id) { $(id).classList.remove("pl-on", "pl-done"); });
    var rows = String(rec.original_code).split("\n").map(function (text, i) {
      var line = el("div", "pl-a-line");
      line.appendChild(el("span", "pl-a-no", i + 1));
      line.appendChild(el("span", null, text || " "));
      code.appendChild(line);
      return line;
    });
    var target = row.line ? row.line - 1 : rows.length - 1;
    var ref = (rec.tests || {}).reference || {};
    var before = ref.before || {}, after = ref.after || {};

    function flag() {
      rows[target].classList.add("pl-a-bad");
      rows[target].appendChild(el("span", "pl-a-tag", row.check));
      status.textContent = "FALSEWORK flagged line " + row.line + ": " + row.check + ".";
      $("pl-a1").classList.replace("pl-on", "pl-done");
    }
    function showFix() {
      $("pl-a2").classList.add("pl-on");
      status.textContent = "KEYSTONE: the fix, then a test the AI didn't write, on the old code and the new.";
      String(rec.diff || "").split("\n").filter(function (l) { return /^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l); }).forEach(function (l) {
        fix.appendChild(el("div", l[0] === "+" ? "pl-a-add" : "pl-a-del", l));
      });
    }
    function showTests() {
      tests.appendChild(el("div", "pl-a-chip " + (before.some_not_passed ? "pl-a-red" : "pl-a-grey"), "Old code: " + (before.some_not_passed ? "FAILED" : "passed")));
      later(function () {
        tests.appendChild(el("div", "pl-a-chip " + (after.all_passed ? "pl-a-green" : "pl-a-grey"), "Fixed code: " + (after.all_passed ? "PASSED" : "did not pass")));
        tests.appendChild(el("div", "pl-a-chip pl-a-green", rec.verdict));
        $("pl-a2").classList.replace("pl-on", "pl-done");
      }, calm ? 0 : 700);
    }
    function showSeal() {
      $("pl-a3").classList.add("pl-on");
      status.textContent = "CAIN-42: the record's hash goes to the cluster, and a quorum commits it.";
      var h = String(rec.record_hash), n = 0;
      (function type() {
        hash.textContent = h.slice(0, n);
        if (n < h.length) { n += calm ? h.length : 4; later(type, 25); }
      })();
      var qc = receipt.commit_qc || {}, signers = qc.signer_set || [], members = (receipt.membership || {}).members || [];
      members.forEach(function (m, i) {
        var dot = el("div", "pl-a-node", m.node_id.replace("cain-mr2-", ""));
        nodes.appendChild(dot);
        later(function () {
          if (signers.indexOf(m.node_id) >= 0) { dot.classList.add("pl-a-signed"); dot.textContent += " signed"; }
        }, calm ? 0 : 900 + i * 420);
      });
      later(function () {
        bundle.hidden = false;
        $("pl-a3").classList.replace("pl-on", "pl-done");
        status.textContent = signers.length + " of " + members.length + " replicas signed commit #" + receipt.sequence + ". Download it and verify it yourself.";
      }, calm ? 0 : 900 + members.length * 420 + 300);
    }
    $("pl-a1").classList.add("pl-on");
    if (calm) { flag(); showFix(); showTests(); showSeal(); return; }
    status.textContent = "FALSEWORK reads every line…";
    rows.forEach(function (line, i) {
      if (i > target) return;
      later(function () {
        rows.forEach(function (x) { x.classList.remove("pl-a-scan"); });
        line.classList.add("pl-a-scan");
        code.scrollTop = Math.max(0, line.offsetTop - code.offsetTop - 60);
      }, i * 170);
    });
    var t = (target + 1) * 170;
    later(flag, t);
    later(showFix, t + 1300);
    later(showTests, t + 2800);
    later(showSeal, t + 4800);
  }
  $("pl-a-play").addEventListener("click", playAnim);
  function startWhenSeen() {
    var box = $("pl-anim");
    if (!("IntersectionObserver" in window)) { playAnim(); return; }
    new IntersectionObserver(function (entries, ob) {
      if (entries.some(function (e) { return e.isIntersecting; })) { ob.disconnect(); playAnim(); }
    }, { threshold: 0.25 }).observe(box);
  }

  // ---------------------------------------------------------------- the comparison: every cell cites what we read
  var DOCS = {
    attest: "https://github.com/Master07/attest", fixproof: "https://github.com/Livecristen/fixproof",
    slop: "https://github.com/flamehaven01/ai-slop-detector",
    copilot: "https://docs.github.com/en/code-security/concepts/code-scanning/autofix-for-code-scanning",
    snyk: "https://docs.snyk.io/scan-with-snyk/snyk-code/manage-code-vulnerabilities/fix-code-vulnerabilities-automatically",
    coderabbit: "https://docs.coderabbit.ai/finishing-touches/autofix", qodo: "https://docs.qodo.ai/qodo-ide/code-review/review-uncommitted-changes"
  };
  var TOOLS = [["cain", "FALSEWORK + KEYSTONE + CAIN-42"], ["attest", "Attest"], ["fixproof", "FixProof"], ["slop", "AI-SLOP-Detector"],
    ["copilot", "GitHub Copilot Autofix"], ["snyk", "Snyk Agent Fix"], ["coderabbit", "CodeRabbit"], ["qodo", "Qodo"]];
  var Y = "yes", P = "part", N = "nf", U = "unk", X = "no";
  var ROWS = [
    { f: "Finds code that only looks finished, on a named line", go: "pl-step1", c: {
      cain: [Y, "Try it in step 1. Rule-based checks name the line. It also overcalls on real projects, so a person reviews findings."], attest: [N, "Attest checks a fix you already have; its README doesn't describe finding defects."], fixproof: [N, "Starts from a bug report; no defect scanner described."],
      slop: [Y, "Its registry includes return_constant_stub and failure_as_success, across 51 checks. The closest tool to FALSEWORK."], copilot: [P, "Finds security alerts through CodeQL, not fake code as such."], snyk: [P, "Finds security issues through its code scanner, not fake code as such."], coderabbit: [P, "AI review of pull requests."], qodo: [P, "AI review of changes."] } },
    { f: "AI writes the fix", go: "pl-step2", c: {
      cain: [P, "KEYSTONE's loop does this, but live fixing on this site is switched off. The trail shows recorded runs."], attest: [N, "Verifies fixes written by others, such as Devin or Copilot."], fixproof: [P, "Its skill tells your coding agent to edit the code."], slop: [P, "Auto-fix for some patterns."],
      copilot: [Y, "Suggests fixes for code scanning alerts."], snyk: [Y, "Generates fixes and retries when one fails its scan."], coderabbit: [Y, "Fix comments applies fixes."], qodo: [P, "Its Review Resolver has a coding agent work through findings."] } },
    { f: "A test must fail on the old code and pass on the new", go: "pl-step2", c: {
      cain: [Y, "Required for VERIFIED_FIX, by a test the AI didn't write, isolated from the code it judges."], attest: [Y, "Red and Green phases on the running app in a real browser."], fixproof: [Y, "Baseline must fail and the fix must pass all reruns."], slop: [N, "Static analysis; it says it doesn't prove runtime correctness."],
      copilot: [P, "Agentic autofix re-runs CodeQL. Suggestions pass internal testing the docs don't detail."], snyk: [P, "Rescans the fix; the Remediation Agent runs your existing tests."], coderabbit: [P, "Fix comments runs a build check. Your CI is the source of truth for CI fixes."], qodo: [P, "Independent AI review. Testing is a separate capability."] } },
    { f: "Proves the check would catch a wrong fix", c: {
      cain: [P, "The test must fail on the old code, but KEYSTONE doesn't try a deliberately wrong fix."], attest: [Y, "The Break phase must reject a wrong fix. Its held-out run accepted 3 of 5, and it publishes that."], fixproof: [Y, "A revert test must fail without the fix."], slop: [N, "Not described."], copilot: [N, "Not found in the docs we read."], snyk: [N, "Not found in the docs we read."], coderabbit: [N, "Not found in the docs we read."], qodo: [N, "Not found in the docs we read."] } },
    { f: "Signed record you can verify offline", go: "pl-step3", c: {
      cain: [Y, "Ed25519, checked by verify_trail.py with no CAIN code."], attest: [Y, "Ed25519 receipt checked by attest verify. It notes the key is created on the machine that ran it."], fixproof: [P, "A hash-chained log and validate, with no signature described. Its README says an agent that can rewrite the log can write a new chain."], slop: [N, "Keeps local scan history; no signed record described."],
      copilot: [N, "Not found in the docs we read."], snyk: [N, "Not found in the docs we read."], coderabbit: [N, "Not found for fixes. Runtime Analysis keeps evidence for security findings."], qodo: [N, "Not found in the docs we read."] } },
    { f: "Hash-chained trail across every run", go: "pl-trail-sec", c: {
      cain: [Y, "Each record links to the one before it. See the trail below."], attest: [P, "A hash-chained event log inside each receipt."], fixproof: [Y, "runs.jsonl stores the hash of the previous record."], slop: [N, "Not described."], copilot: [N, "Not found in the docs we read."], snyk: [N, "Not found in the docs we read."], coderabbit: [N, "Not found in the docs we read."], qodo: [N, "Not found in the docs we read."] } },
    { f: "Commit certificate from a Byzantine quorum", go: "pl-step3", c: {
      cain: [Y, "At least 3 of 4 replicas sign each record's hash, and you can check it above. One company runs all four, so this is not independent third-party attestation."], attest: [N, "Not found in its README or architecture doc."], fixproof: [N, "Not described."], slop: [N, "Not described."], copilot: [N, "Not found in the docs we read."], snyk: [N, "Not found in the docs we read."], coderabbit: [N, "Not found in the docs we read."], qodo: [N, "Not found in the docs we read."] } },
    { f: "Published results on real fixes by other people", lead: true, c: {
      cain: [X, "Not yet. Our trail is sample code."], attest: [Y, "Named pull requests by Devin and GitHub Copilot, with committed receipts. Ahead of us here."], fixproof: [U, "We didn't check."], slop: [U, "We didn't check."], copilot: [U, "We didn't check."], snyk: [U, "We didn't check."], coderabbit: [U, "We didn't check."], qodo: [U, "We didn't check."] } },
    { f: "Language coverage", lead: true, c: {
      cain: [P, "Python on this site."], attest: [P, "Web apps it can drive in a browser."], fixproof: [Y, "Any bug with a repro command."], slop: [Y, "Python, plus JS/TS and Go."], copilot: [Y, "C#, C/C++, Go, Java/Kotlin, Swift, JavaScript/TypeScript, Python, Ruby and Rust."], snyk: [Y, "12 languages listed in its newer docs."], coderabbit: [U, "We didn't check."], qodo: [U, "We didn't check."] } },
    { f: "Free and open source", lead: true, c: {
      cain: [X, "No. Our source is private."], attest: [Y, "MIT."], fixproof: [Y, "MIT."], slop: [Y, "MIT."], copilot: [P, "Available for public repositories on GitHub.com."], snyk: [U, "We didn't check."], coderabbit: [U, "We didn't check."], qodo: [U, "We didn't check."] } }
  ];
  var MARK = { yes: "Yes", part: "Partly", nf: "Not found", unk: "Not checked", no: "No" };
  var hidden = {};
  function renderCompare() {
    var chips = $("pl-c-chips"), table = $("pl-c-table"), note = $("pl-c-note");
    clear(chips); clear(table);
    TOOLS.slice(1).forEach(function (t) {
      var b = el("button", "pl-chip" + (hidden[t[0]] ? "" : " pl-chip-on"), t[1]);
      b.type = "button";
      b.setAttribute("aria-pressed", hidden[t[0]] ? "false" : "true");
      b.addEventListener("click", function () { hidden[t[0]] = !hidden[t[0]]; renderCompare(); });
      chips.appendChild(b);
    });
    var shown = TOOLS.filter(function (t) { return !hidden[t[0]]; });
    var head = el("tr");
    head.appendChild(el("th", null, "Feature"));
    shown.forEach(function (t) {
      var th = el("th");
      if (DOCS[t[0]]) { var a = el("a", null, t[1]); a.href = DOCS[t[0]]; a.target = "_blank"; a.rel = "noopener nofollow"; th.appendChild(a); } else th.textContent = t[1];
      head.appendChild(th);
    });
    var thead = el("thead"); thead.appendChild(head); table.appendChild(thead);
    var body = el("tbody");
    ROWS.forEach(function (r) {
      var tr = el("tr");
      var th = el("th", null, r.f);
      th.scope = "row";
      if (r.go) {
        var go = el("button", "pl-mini", "Try ours");
        go.type = "button";
        go.addEventListener("click", function () { var t = $(r.go); if (t) t.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" }); });
        th.appendChild(el("br")); th.appendChild(go);
      }
      tr.appendChild(th);
      shown.forEach(function (t) {
        var cell = r.c[t[0]], td = el("td");
        var b = el("button", "pl-cell pl-c-" + cell[0], MARK[cell[0]]);
        b.type = "button";
        b.addEventListener("click", function () {
          clear(note);
          note.appendChild(el("b", null, t[1] + ": " + r.f + ". "));
          note.appendChild(document.createTextNode(cell[1] + " "));
          if (DOCS[t[0]]) { var a = el("a", null, "Source"); a.href = DOCS[t[0]]; a.target = "_blank"; a.rel = "noopener nofollow"; note.appendChild(a); }
        });
        td.appendChild(b);
        tr.appendChild(td);
      });
      body.appendChild(tr);
    });
    table.appendChild(body);
  }
  renderCompare();

  $("pl-check").addEventListener("click", function () {
    var out = $("pl-check-out"), btn = this;
    var row = trail && trail.records.filter(function (r) { return String(r.sequence) === btn.dataset.seq; })[0];
    if (!row || !row.receipt_file) { out.textContent = "This record has no certificate."; return; }
    btn.disabled = true;
    out.textContent = "Checking every replica signature…";
    fetch(TRAIL + row.receipt_file).then(function (r) { return r.json(); }).then(function (receipt) {
      return post("/api/v1/quorum/verify", { receipt: receipt, digest: row.record_hash });
    }).then(function (r) {
      var checks = r.body.checks || [];
      out.textContent = r.body.verdict === "NOTARIZED"
        ? "NOTARIZED: " + checks.filter(function (c) { return c.ok; }).length + " of " + checks.length + " checks passed on " + (trail.cluster_id) + ", sequence " + row.quorum_sequence + "."
        : "NOT VERIFIED (" + (r.body.verdict || "HTTP " + r.status) + ").";
    }).catch(function () { out.textContent = "The check could not be reached. No result is shown."; })
      .then(function () { btn.disabled = false; });
  });
})();
