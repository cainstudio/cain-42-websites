/* sales-desk.js — the interactive layer for the daily sales desk.
   Quote builder, outreach generator, scoreboard and checklists. State is local
   to the browser (localStorage); nothing is sent anywhere. */
(function () {
  "use strict";
  var KEY = "cain_sales_desk_v1";
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function money(n) { return "$" + Number(n || 0).toLocaleString(); }
  function flash(b, t) { var o = b.textContent; b.textContent = t; setTimeout(function () { b.textContent = o; }, 1400); }

  /* copy anything */
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-copy]");
    if (!b) return;
    var sel = b.getAttribute("data-copy");
    var text = b.getAttribute("data-copy-text") || "";
    if (sel) { var el = $(sel); if (el) text = el.value !== undefined ? el.value : el.textContent; }
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { flash(b, "Copied"); }, function () { flash(b, "Copy failed"); });
    } else {
      try { var t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); flash(b, "Copied"); } catch (err) { flash(b, "Copy failed"); }
    }
  });

  /* quote builder */
  $$("[data-sd-quote]").forEach(function (root) {
    var product = $("[data-q-product]", root), fixes = $("[data-q-fixes]", root),
        retainer = $("[data-q-retainer]", root), out = $("[data-q-out]", root), copy = $("[data-q-copy]", root);
    function calc() {
      var base = Number(product && product.value) || 0;
      var n = Math.max(0, Math.min(10, Number(fixes && fixes.value) || 0));
      var r = retainer && retainer.checked ? 1500 : 0;
      var total = base + n * 1500 + r;
      if (out) out.textContent = money(total);
      if (copy) copy.setAttribute("data-copy-text",
        "Quote — " + (product ? product.options[product.selectedIndex].text : "CAIN-42") +
        (n ? " + " + n + " fix(es)" : "") + (r ? " + Trust Desk $1,500/mo" : "") +
        " = " + money(total));
    }
    [product, fixes, retainer].forEach(function (el) { if (el) el.addEventListener("input", calc); });
    calc();
  });

  /* outreach generator */
  var TEMPLATES = {
    evidence: {
      subj: "Proof for the {company} security review",
      body: "Hi {name},\n\n{trigger}\n\nI can send a signed evidence pack your buyer can verify themselves — no account, no call. It answers the agent-security questions in the review and it re-runs offline.\n\n$1,500, 48 hours. Want me to send the sample first?\n\nVicente\nFIRME AI CORPORATION"
    },
    review: {
      subj: "The tools {company}'s agent can reach",
      body: "Hi {name},\n\n{trigger}\n\nI review the tool surface an AI agent can reach, rank the findings, and hand you the smallest patch — with a signed bundle and a verifier you run yourself.\n\n$2,500, 48 hours. If the bundle does not verify, you do not pay.\n\nVicente\nFIRME AI CORPORATION"
    },
    fix: {
      subj: "Fixing what the review found at {company}",
      body: "Hi {name},\n\n{trigger}\n\nThe review found the issues; the next step is to fix them and prove the fix. The test fails on the old code and passes on the new one, signed.\n\n$500–$2,500 per fix. Want the first one proved?\n\nVicente\nFIRME AI CORPORATION"
    }
  };
  var TRIGGERS = {
    questionnaire: "Your enterprise buyer is asking for proof your agent is safe, and a PDF is not enough.",
    deal: "A deal is blocked on 'can you prove it?'",
    launch: "You are about to ship an agent that can act, not just answer.",
    incident: "Something happened and you need a replayable record.",
    audit: "An auditor or insurer is asking for evidence."
  };
  $$("[data-sd-outreach]").forEach(function (root) {
    var name = $("[data-o-name]", root), company = $("[data-o-company]", root),
        what = $("[data-o-what]", root), trigger = $("[data-o-trigger]", root),
        product = $("[data-o-product]", root), out = $("[data-o-out]", root), copy = $("[data-o-copy]", root);
    function gen() {
      var t = TEMPLATES[product && product.value] || TEMPLATES.review;
      var tl = TRIGGERS[trigger && trigger.value] || TRIGGERS.deal;
      var text = "Subject: " + t.subj.replace(/\{company\}/g, (company && company.value) || "your team") +
        "\n\n" + t.body
          .replace(/\{name\}/g, (name && name.value) || "there")
          .replace(/\{company\}/g, (company && company.value) || "your team")
          .replace(/\{what\}/g, (what && what.value) || "your agent")
          .replace(/\{trigger\}/g, tl);
      if (out) out.textContent = text;
      if (copy) copy.setAttribute("data-copy-text", text);
    }
    [name, company, what, trigger, product].forEach(function (el) { if (el) el.addEventListener("input", gen); });
    gen();
  });

  /* scoreboard */
  $$("[data-sd-score]").forEach(function (root) {
    var s = load(); s.score = s.score || { messages: 0, replies: 0, calls: 0, proposals: 0, paid: 0, cash: 0 };
    var fields = ["messages", "replies", "calls", "proposals", "paid", "cash"];
    function render() {
      fields.forEach(function (k) {
        var el = $("[data-s-" + k + "]", root);
        if (!el) return;
        if (el.tagName === "INPUT") el.value = s.score[k];
        else el.textContent = k === "cash" ? money(s.score[k]) : s.score[k];
      });
      var bar = $("[data-s-bar]", root);
      if (bar) bar.style.width = Math.min(100, Math.round(s.score.paid / 3 * 100)) + "%";
      var note = $("[data-s-note]", root);
      if (note) note.textContent = s.score.paid >= 3
        ? "Target hit: 3 paid deliverables. Keep the pipeline full and raise the price."
        : "Need " + (3 - s.score.paid) + " more paid deliverable(s) this week.";
      save(s);
    }
    fields.forEach(function (k) {
      var el = $("[data-s-" + k + "]", root);
      if (el && el.tagName === "INPUT") el.addEventListener("input", function () { s.score[k] = Number(el.value) || 0; render(); });
    });
    $$("[data-s-plus]", root).forEach(function (b) {
      b.addEventListener("click", function () { var k = b.getAttribute("data-s-plus"); s.score[k] = (s.score[k] || 0) + 1; render(); });
    });
    var reset = $("[data-s-reset]", root);
    if (reset) reset.addEventListener("click", function () { s.score = { messages: 0, replies: 0, calls: 0, proposals: 0, paid: 0, cash: 0 }; render(); });
    render();
  });

  /* checklists */
  $$("[data-sd-check]").forEach(function (root) {
    var key = root.getAttribute("data-sd-check"); var s = load(); s.checks = s.checks || {};
    var boxes = $$("input[type=checkbox]", root);
    boxes.forEach(function (b, i) {
      var id = key + ":" + i; b.checked = !!s.checks[id];
      b.addEventListener("change", function () { s.checks[id] = b.checked; save(s); update(); });
    });
    function update() {
      var done = boxes.filter(function (b) { return b.checked; }).length;
      var out = $("[data-check-out]", root); if (out) out.textContent = done + " / " + boxes.length + " done";
    }
    update();
  });
})();
