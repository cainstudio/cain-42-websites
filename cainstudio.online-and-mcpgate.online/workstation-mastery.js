/* EXPERT MODE — study engine for the CAIN-42 Work Station. No dependencies, no network, localStorage only. */
(function () {
  "use strict";
  var KEY = "cws-mastery-v1";
  var DAILY = "cws-mastery-daily-v1";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; }
  }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }

  /* ---------------------------------------------------------------- progress */
  var state = load();
  state.studied = state.studied || {};
  var checks = $$(".study-check input[data-sec]");
  function renderProgress() {
    var done = 0;
    checks.forEach(function (c) {
      var on = !!state.studied[c.getAttribute("data-sec")];
      c.checked = on;
      c.parentNode.classList.toggle("done", on);
      if (on) done++;
    });
    var total = checks.length || 1;
    var fill = $("#m-progress-fill"), text = $("#m-progress-text");
    if (fill) fill.style.width = Math.round((done / total) * 100) + "%";
    if (text) text.textContent = done + " / " + total + " studied";
  }
  checks.forEach(function (c) {
    c.addEventListener("change", function () {
      state.studied[c.getAttribute("data-sec")] = c.checked;
      save(state);
      renderProgress();
    });
  });
  renderProgress();

  /* ---------------------------------------------------------------- flashcards */
  var CARDS = [
    ["What is the product?", "The closing loop: FALSEWORK → KEYSTONE → CAIN-42. Detect, act, prove, sign, anchor, export."],
    ["What is the one-liner?", "A signed proof your buyer can re-run."],
    ["What does FALSEWORK do?", "Deterministic detector. No model, no network. Grades REAL / PARTIAL / STUB / UNKNOWN with file, line and code."],
    ["What are the four grades?", "REAL (no checks fired), PARTIAL (MEDIUM/HIGH), STUB (CRITICAL), UNKNOWN (nothing analysable). UNKNOWN never becomes REAL."],
    ["What does KEYSTONE do?", "Fix, prove with an independent test, guard, sign, export."],
    ["What does CAIN-42 do?", "Co-signs the record hash on a PBFT cluster: N=4, f=1, quorum 3 of 4."],
    ["What makes a fix VERIFIED_FIX?", "Reference test fails on the original, passes on the fix; FALSEWORK re-scan clean; guard passes; no new blocking finding."],
    ["What is the proof standard?", "cain42.keystone.proof-standard.v2."],
    ["What does the sandbox guarantee?", "No network, read-only system, 256 MB, 20-second timeout; test runs separately from the code."],
    ["What does the verifier import?", "No CAIN code. Stdlib plus cryptography. One standalone file."],
    ["Why must the key be pinned?", "A key inside the ZIP proves nothing; whoever hands you the ZIP could swap the key and re-sign. The verifier refuses without a pin."],
    ["What does the cluster prove?", "The record hash existed and was committed by a quorum. It never proves the fix."],
    ["What does the proof NOT prove?", "The rest of the system, the deployment, or the test suite. One finding, one test, one scope."],
    ["What did FALSEWORK catch on the fresh blind set?", "3 of 12 planted defects. Precise, not complete. 37 of 42 on the 103-case benchmark."],
    ["What is the pilot price and scope?", "$500, one Python module, 48 hours. If no signed record, refunded."],
    ["What is the audit price and scope?", "$1,500, one Python repo up to 5,000 files, 48 hours, $750 deposit."],
    ["What happens if the fix fails?", "NOT_VERIFIED, with the reasons. A failed fix never looks like a successful one."],
    ["Who is the team?", "Vicente Fernando Noriega (founder) and his two co-founders. FIRME AI CORPORATION, California."],
    ["Do we have SOC 2 / ISO 27001 / a third-party audit?", "No. None. Say it plainly."],
    ["What is the trust sentence?", "You don't have to trust us. Pin the key and re-run it. If we changed one byte, it says TAMPERED OR INVALID."],
    ["Which claim is forbidden?", "'Only we do this.' Say: most tools stop at the diff; this loop doesn't."],
    ["What is the close?", "Send me the file and the test. $500, 48 hours. If we can't produce a signed record, refunded."]
  ];
  var order = CARDS.map(function (_, i) { return i; });
  var fi = 0;
  function renderCard() {
    var card = CARDS[order[fi]];
    var q = $("#m-flash-q"), a = $("#m-flash-a"), n = $("#m-flash-count");
    if (!q) return;
    q.textContent = card[0];
    a.textContent = card[1];
    a.hidden = true;
    if (n) n.textContent = (fi + 1) + " / " + order.length;
  }
  function flip() {
    var a = $("#m-flash-a");
    if (a) a.hidden = !a.hidden;
  }
  var flash = $("#m-flash-card");
  if (flash) {
    flash.addEventListener("click", flip);
    flash.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); }
    });
  }
  var prev = $("#m-flash-prev"), next = $("#m-flash-next"), shuffle = $("#m-flash-shuffle");
  if (prev) prev.addEventListener("click", function () { fi = (fi - 1 + order.length) % order.length; renderCard(); });
  if (next) next.addEventListener("click", function () { fi = (fi + 1) % order.length; renderCard(); });
  if (shuffle) shuffle.addEventListener("click", function () {
    for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = order[i]; order[i] = order[j]; order[j] = t; }
    fi = 0; renderCard();
  });
  renderCard();

  /* ---------------------------------------------------------------- quiz */
  var QUIZ = [
    ["What must the reference test do?", ["Pass on both versions", "Fail on the original and pass on the fix", "Fail on the fix", "Be written by the model"], 1, "The test must demonstrate the defect: fail before, pass after."],
    ["Which detector does the loop use?", ["A second LLM", "FALSEWORK, deterministic", "A commercial scanner", "A human reviewer only"], 1, "FALSEWORK is deterministic: AST/regex rules, no model, no network."],
    ["What does CAIN-42 prove?", ["The fix is good", "The record existed and was committed by a quorum", "The code is safe", "The test is complete"], 1, "Consensus co-signs the record hash. It never authorizes or judges the fix."],
    ["The model writes a test that passes on its own fix. Is that proof?", ["Yes", "Only if it is long", "No, the model's own test is supporting evidence only", "Yes, if CI runs it"], 2, "A test written by the fixer can agree with a bad fix. Independence is the load-bearing property."],
    ["What does the fix-safety guard block?", ["Typos", "Removed public API, new dependencies, network/process/file-write capability", "Long functions", "Missing comments"], 1, "The guard refuses patches that expand capability or break callers."],
    ["What is the sandbox?", ["A Docker container with internet", "bubblewrap: no network, read-only, 256 MB, 20 s", "A remote VM", "A mock"], 1, "bubblewrap, no network, read-only system, 256 MB, 20-second timeout."],
    ["What does the offline verifier need from the buyer?", ["Nothing", "A pinned public key", "A login", "Our API"], 1, "The verifier refuses to run without a pinned key; a key inside the ZIP proves nothing."],
    ["What happens if one byte of a record changes?", ["Still valid", "TAMPERED OR INVALID", "A warning", "It re-signs"], 1, "The content hash, chain link and signature all fail."],
    ["What is the pilot price?", ["$97", "$500", "$1,500", "$5,000"], 1, "$500, one Python module, 48 hours."],
    ["What is the audit price and deposit?", ["$1,500 / $750 deposit", "$500 / full", "$3,500 / full", "$750 / $1,500 deposit"], 0, "$1,500, one repo up to 5,000 files; $750 deposit, $750 on delivery."],
    ["Which claim is forbidden?", ["Most tools stop at the diff", "Only we do this", "No SOC 2", "One finding, one test"], 1, "'Only we do this' is unprovable and invites a fight. Compare the typical approach."],
    ["What does the proof not cover?", ["The specific finding", "The test result", "The rest of the system", "The code hash"], 2, "One finding, one test, one scope. It is not a certificate for the system."]
  ];
  var form = $("#m-quiz-form");
  if (form) {
    QUIZ.forEach(function (q, qi) {
      var div = document.createElement("div");
      div.className = "m-quiz-q";
      div.setAttribute("data-q", String(qi));
      var p = document.createElement("p");
      p.textContent = (qi + 1) + ". " + q[0];
      div.appendChild(p);
      q[1].forEach(function (opt, oi) {
        var lab = document.createElement("label");
        var inp = document.createElement("input");
        inp.type = "radio"; inp.name = "q" + qi; inp.value = String(oi);
        lab.appendChild(inp);
        lab.appendChild(document.createTextNode(opt));
        div.appendChild(lab);
      });
      form.appendChild(div);
    });
  }
  var checkBtn = $("#m-quiz-check");
  if (checkBtn) checkBtn.addEventListener("click", function () {
    var score = 0, explain = [];
    QUIZ.forEach(function (q, qi) {
      var box = $('.m-quiz-q[data-q="' + qi + '"]');
      var picked = form.querySelector('input[name="q' + qi + '"]:checked');
      var val = picked ? Number(picked.value) : -1;
      var ok = val === q[2];
      box.classList.toggle("correct", ok);
      box.classList.toggle("wrong", !ok);
      if (ok) score++;
      explain.push((qi + 1) + ". " + (ok ? "Correct. " : "Answer: " + q[1][q[2]] + ". ") + q[3]);
    });
    var s = $("#m-quiz-score");
    if (s) s.textContent = score + " / " + QUIZ.length + (score >= 10 ? " — ready" : " — study again");
    var e = $("#m-quiz-explain");
    if (e) e.textContent = explain.join("\n");
  });
  var resetBtn = $("#m-quiz-reset");
  if (resetBtn) resetBtn.addEventListener("click", function () {
    if (form) form.reset();
    $$(".m-quiz-q").forEach(function (b) { b.classList.remove("correct", "wrong"); });
    var s = $("#m-quiz-score"); if (s) s.textContent = "";
    var e = $("#m-quiz-explain"); if (e) e.textContent = "";
  });

  /* ---------------------------------------------------------------- timer */
  var timer = 60, tick = null, display = $("#m-timer-display");
  function paintTimer() {
    if (!display) return;
    display.textContent = String(timer);
    display.classList.toggle("low", timer <= 10);
  }
  var start = $("#m-timer-start"), reset = $("#m-timer-reset");
  if (start) start.addEventListener("click", function () {
    if (tick) { clearInterval(tick); tick = null; start.textContent = "Resume"; return; }
    start.textContent = "Pause";
    tick = setInterval(function () {
      timer = Math.max(0, timer - 1);
      paintTimer();
      if (timer === 0) { clearInterval(tick); tick = null; start.textContent = "Start"; }
    }, 1000);
  });
  if (reset) reset.addEventListener("click", function () {
    if (tick) { clearInterval(tick); tick = null; }
    timer = 60; paintTimer(); if (start) start.textContent = "Start";
  });
  paintTimer();

  /* ---------------------------------------------------------------- daily drill + streak */
  var today = new Date().toISOString().slice(0, 10);
  var daily = {};
  try { daily = JSON.parse(localStorage.getItem(DAILY) || "{}"); } catch (e) {}
  daily.day = daily.day || today;
  daily.done = daily.done || {};
  if (daily.day !== today) { daily.day = today; daily.done = {}; }
  var DRILL = [
    ["read", "Read one section of this guide"],
    ["cards", "Flip 10 flashcards (or shuffle once)"],
    ["demo", "Run the tamper demo: ALL RECORDS VALID → TAMPERED"],
    ["send", "Send one DM or publish one post"]
  ];
  var drillBox = document.createElement("section");
  drillBox.className = "m-widget";
  drillBox.id = "m-daily";
  drillBox.innerHTML = '<h2>Today’s 10-minute drill</h2>' +
    '<p class="m-lede">Selling daily is a habit, not a mood. Tick all four before you close the laptop.</p>' +
    '<div id="m-drill-list"></div>' +
    '<div class="m-row"><strong id="m-streak">Streak: 0 days</strong></div>';
  var main = $(".m-main");
  if (main) main.insertBefore(drillBox, $("#m-flashcards"));
  var list = $("#m-drill-list");
  DRILL.forEach(function (d) {
    var lab = document.createElement("label");
    lab.className = "study-check";
    lab.style.display = "flex";
    var inp = document.createElement("input");
    inp.type = "checkbox"; inp.setAttribute("data-drill", d[0]);
    inp.checked = !!daily.done[d[0]];
    lab.appendChild(inp);
    var sp = document.createElement("span"); sp.textContent = d[1]; lab.appendChild(sp);
    inp.addEventListener("change", function () {
      daily.done[d[0]] = inp.checked;
      if (DRILL.every(function (x) { return daily.done[x[0]]; })) {
        if (daily.lastStreakDay !== today) {
          var y = new Date(); y.setDate(y.getDate() - 1);
          var yesterday = y.toISOString().slice(0, 10);
          daily.streak = (daily.lastStreakDay === yesterday) ? (daily.streak || 0) + 1 : 1;
          daily.lastStreakDay = today;
        }
      }
      try { localStorage.setItem(DAILY, JSON.stringify(daily)); } catch (e) {}
      paintDrill();
    });
    list.appendChild(lab);
  });
  function paintDrill() {
    var n = DRILL.filter(function (d) { return daily.done[d[0]]; }).length;
    var s = $("#m-streak");
    if (s) s.textContent = "Streak: " + (daily.streak || 0) + " day" + ((daily.streak || 0) === 1 ? "" : "s") +
      " · " + n + "/" + DRILL.length + " today";
  }
  paintDrill();

  /* ---------------------------------------------------------------- copy / print / reset */
  var copy = $("#m-copy-cheat");
  if (copy) copy.addEventListener("click", function () {
    var text = [
      "CAIN-42 EXPERT CHEAT SHEET",
      "One-liner: A signed proof your buyer can re-run.",
      "Loop: DETECT → ACT → PROVE → SIGN → ANCHOR → EXPORT",
      "Rule: reference test fails on old, passes on new.",
      "Evidence: Ed25519 + SHA-256 + chain + PBFT 3-of-4 + offline verifier.",
      "Limit: one finding, one test, one scope. 3 of 12 on the fresh blind set.",
      "Offer: $500 pilot, $1,500 audit, 48 hours.",
      "Close: send the file and the test. Signed record or refunded.",
      "Trust: pin the key and re-run. One byte changed → TAMPERED."
    ].join("\n");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        copy.textContent = "Copied"; setTimeout(function () { copy.textContent = "Copy the cheat sheet"; }, 1500);
      });
    } else {
      var ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
    }
  });
  var print = $("#m-print");
  if (print) print.addEventListener("click", function () { window.print(); });
  var resetAll = $("#m-reset");
  if (resetAll) resetAll.addEventListener("click", function () {
    if (!confirm("Reset study progress, streak and quiz answers?")) return;
    try { localStorage.removeItem(KEY); localStorage.removeItem(DAILY); } catch (e) {}
    location.reload();
  });
})();
