/* The KEYSTONE Loop — zero-dependency interactive component.
 *
 * Embeds anywhere: put <div data-keystone-loop></div> in the page and load this file.
 *   data-keystone-api="https://cainstudio.online"   (optional; defaults to same origin)
 *
 * Every byte of evidence shown comes from the live KEYSTONE routes:
 *   POST /keystone/scan-source     real FALSEWORK detector, no model call, nothing executed
 *   GET  /keystone/samples         curated samples + whether live model fixing is on
 *   GET  /keystone/runs/latest     the most recent Ed25519-signed record
 *   GET  /keystone/verify/{id}     recomputes the hash, checks the signature against the pinned key
 *   GET  /keystone/public-key      the pinned public key
 * There is no simulated signature in this file.
 */
(function () {
  "use strict";

  var DEFAULT_API = "https://cainstudio.online";

  /* The component carries its own styles so it can be dropped into any page
     (the main site, the Hugging Face Space, a customer's docs) with no CSS file. */
  var COMPONENT_CSS = [
    ".kl{--kl-bg:#07090d;--kl-panel:#0b0f16;--kl-line:#1b2333;--kl-line2:#243149;",
    "--kl-text:#e8ecf3;--kl-mut:#94a0b4;--kl-dim:#6b778c;--kl-cy:#22d3ee;--kl-gr:#3fb68b;",
    "--kl-am:#ffb020;--kl-rd:#ff3b4a;--kl-mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;",
    "color:var(--kl-text);font-size:15px;--gap:14px}",
    ".kl *{box-sizing:border-box}",
    ".kl-rail{list-style:none;display:flex;align-items:stretch;gap:6px;margin:6px 0 18px;padding:0;overflow-x:auto}",
    ".kl-rail li{display:flex;align-items:center;gap:6px;flex:1 1 0;min-width:180px}",
    ".kl-node-btn{all:unset;box-sizing:border-box;cursor:pointer;display:flex;gap:10px;align-items:flex-start;",
    "width:100%;padding:12px 12px 13px;border:1px solid var(--kl-line);border-radius:12px;background:var(--kl-panel);",
    "transition:border-color .2s,background .2s}",
    ".kl-node-btn:hover,.kl-node-btn:focus-visible{border-color:var(--kl-line2);background:#0e1420;outline:none}",
    ".kl-led{width:9px;height:9px;border-radius:50%;margin-top:5px;flex:0 0 auto;background:#39445a;box-shadow:0 0 0 3px #ffffff08}",
    ".kl-led.run{background:var(--kl-cy);animation:klpulse 1s infinite}",
    ".kl-led.ok{background:var(--kl-gr);box-shadow:0 0 10px #3fb68b99}",
    ".kl-led.warn{background:var(--kl-am);box-shadow:0 0 10px #ffb02099}",
    ".kl-led.lock{background:#5b6478}",
    "@keyframes klpulse{0%,100%{opacity:.35}50%{opacity:1}}",
    ".kl-num{font:800 11px/1 var(--kl-mono);color:var(--kl-dim);margin-top:3px;flex:0 0 auto}",
    ".kl-tt{display:block;min-width:0}",
    ".kl-tt b{display:block;font-size:13px;line-height:1.25;letter-spacing:-.01em}",
    ".kl-tt i{display:block;font-style:normal;font-size:10.5px;line-height:1.35;color:var(--kl-dim);margin-top:3px}",
    ".kl-link{color:#33415c;font-weight:800;flex:0 0 auto}",
    ".kl-grid{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:var(--gap)}",
    "@media(max-width:980px){.kl-grid{grid-template-columns:1fr}}",
    ".kl-card{border:1px solid var(--kl-line);border-radius:14px;background:linear-gradient(180deg,#0b0f16,#090c12);padding:18px;min-width:0}",
    ".kl-console{display:flex;flex-direction:column;gap:2px}",
    ".kl-kicker{margin:0 0 6px;font:700 10px/1 var(--kl-mono);letter-spacing:.16em;text-transform:uppercase;color:var(--kl-cy)}",
    ".kl-h2{margin:0 0 8px;font-size:20px;letter-spacing:-.02em;color:var(--kl-text)}",
    ".kl-p{margin:0 0 12px;font-size:13.5px;color:#b9c4d6}",
    ".kl-label{display:block;font:700 10px/1 var(--kl-mono);letter-spacing:.12em;text-transform:uppercase;color:var(--kl-dim);margin:12px 0 5px}",
    ".kl-in,.kl-ta{width:100%;background:#06080c;border:1px solid var(--kl-line);border-radius:9px;color:var(--kl-text);padding:10px 12px;font:12.5px/1.55 var(--kl-mono)}",
    ".kl-ta{min-height:210px;resize:vertical;white-space:pre;overflow:auto;tab-size:2}",
    ".kl-in:focus,.kl-ta:focus{outline:1px solid #22d3ee66;border-color:#22d3ee66}",
    ".kl-chips{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 4px}",
    ".kl-chip{font:700 10.5px/1 var(--kl-mono);letter-spacing:.06em;text-transform:uppercase;cursor:pointer;background:#0f1522;border:1px solid var(--kl-line2);color:#9fb0c9;border-radius:999px;padding:7px 10px}",
    ".kl-chip:hover{border-color:#22d3ee66;color:#d8f6ff}",
    ".kl-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:13px}",
    ".kl-btn{cursor:pointer;font:800 12.5px/1 system-ui,sans-serif;border-radius:9px;padding:11px 14px;border:1px solid var(--kl-line2);background:#141b2c;color:var(--kl-text)}",
    ".kl-btn:hover{border-color:#33415c}",
    ".kl-btn.primary{background:var(--kl-cy);border-color:var(--kl-cy);color:#03121a}",
    ".kl-btn.ghost{background:transparent;color:var(--kl-mut)}",
    ".kl-btn:disabled{opacity:.55;cursor:default}",
    ".kl-out{margin-top:13px;font-size:12.5px}",
    ".kl-out:empty{display:none}",
    ".kl-out-h{font:800 11px/1.3 var(--kl-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--kl-am);margin:0 0 8px}",
    ".kl-config{font-size:11.5px;color:var(--kl-dim);margin:8px 0 0;border-left:2px solid var(--kl-line2);padding-left:9px}",
    ".kl-evidence{display:flex;flex-direction:column;gap:10px}",
    ".kl-panel{border:1px solid var(--kl-line);border-radius:11px;background:#080b11;overflow:hidden}",
    ".kl-panel-h{display:flex;align-items:center;gap:8px;padding:9px 12px;background:#0c1119;border-bottom:1px solid var(--kl-line)}",
    ".kl-panel-h b{font-size:12px;letter-spacing:.01em}",
    ".kl-panel-n{font:800 10px/1 var(--kl-mono);color:var(--kl-dim)}",
    ".kl-panel-b{padding:11px 12px;font-size:12.5px;color:#c3cddd;min-width:0;overflow-wrap:anywhere}",
    ".kl-panel-b .kl-p{margin:0 0 8px;font-size:12.5px}",
    ".kl-panel-b .kl-p:last-child{margin-bottom:0}",
    ".kl-badge{display:inline-block;font:800 9.5px/1 var(--kl-mono);letter-spacing:.11em;text-transform:uppercase;padding:5px 8px;border-radius:999px;border:1px solid var(--kl-line2);color:var(--kl-mut);margin:0 6px 8px 0}",
    ".kl-badge.ok{color:#7ff0ae;border-color:#3fb68b55;background:#3fb68b12}",
    ".kl-badge.warn{color:#ffd27a;border-color:#ffb02055;background:#ffb02012}",
    ".kl-badge.bad{color:#ff9aa2;border-color:#ff3b4a55;background:#ff3b4a12}",
    ".kl-kv{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:2px 0 9px;font-size:12px}",
    ".kl-kv dt{font:700 9.5px/1.6 var(--kl-mono);letter-spacing:.08em;text-transform:uppercase;color:var(--kl-dim)}",
    ".kl-kv dd{margin:0;font-family:var(--kl-mono);color:#cfdaea}",
    ".kl-findings{display:flex;flex-direction:column;gap:8px}",
    ".kl-finding{border:1px solid var(--kl-line);border-left:2px solid var(--kl-am);border-radius:8px;padding:8px 10px;background:#0a0d13}",
    ".kl-check{font:700 11px/1.3 var(--kl-mono);color:#dbe6f5}",
    ".kl-line{float:right;font:700 10px/1.3 var(--kl-mono);color:var(--kl-dim)}",
    ".kl-detail{margin:5px 0 0;font-size:11.5px;line-height:1.5;color:#aeb9cb}",
    ".kl-pre{margin:0;white-space:pre-wrap;word-break:break-word;font:11.5px/1.55 var(--kl-mono);color:#c9d6ea;background:#06080c;border:1px solid var(--kl-line);border-radius:8px;padding:10px;max-height:320px;overflow:auto}",
    ".kl-diff{max-height:230px}",
    ".kl-payload{margin-top:var(--gap)}",
    ".kl-payload .kl-panel-h{justify-content:space-between}",
    ".kl-copy{margin-left:auto;padding:8px 10px;font-size:11px}",
    ".kl-links{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}",
    ".kl-a{font:700 11px/1 var(--kl-mono);letter-spacing:.04em;padding:8px 10px;border-radius:8px;border:1px solid var(--kl-line2);background:#0f1522;color:#9fe8ff;text-decoration:none}",
    ".kl-a:hover{text-decoration:none;border-color:#22d3ee66}",
    ".kl-note{margin:12px 0 0;font:11.5px/1.5 var(--kl-mono);color:var(--kl-dim)}"
  ].join("\n");

  function injectStyles() {
    if (document.getElementById("keystone-loop-styles")) return;
    var s = document.createElement("style");
    s.id = "keystone-loop-styles";
    s.textContent = COMPONENT_CSS;
    document.head.appendChild(s);
  }


  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function add(parent) {
    for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]);
    return parent;
  }
  function esc(s) { return String(s == null ? "" : s); }
  function short(s, n) { s = String(s || ""); return s.length > n ? s.slice(0, n) + "…" : s; }

  function apiBase(root) {
    var attr = root.getAttribute("data-keystone-api");
    if (attr) return attr.replace(/\/$/, "");
    if (location.protocol === "http:" || location.protocol === "https:") return location.origin;
    return DEFAULT_API;
  }

  function jsonFetch(url, opts) {
    return fetch(url, opts).then(function (r) {
      return r.text().then(function (t) {
        var body = null;
        try { body = t ? JSON.parse(t) : null; } catch (e) { body = { raw: t }; }
        if (!r.ok) {
          var msg = (body && (body.detail || body.error)) || ("HTTP " + r.status);
          var err = new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
          err.status = r.status;
          throw err;
        }
        return body;
      });
    });
  }

  var STAGES = [
    { n: "01", id: "detect", title: "Deterministic Detector", sub: "cainwitness scans the code; no model decides this verdict" },
    { n: "02", id: "act", title: "Frontier Model Acts", sub: "a model proposes a patch; it never grades itself" },
    { n: "03", id: "prove", title: "Independent Sandboxed Prover", sub: "reference tests run on the original and the fixed file, in bubblewrap" },
    { n: "04", id: "sign", title: "Ed25519-Signed, Hash-Chained", sub: "canonical JSON → SHA-256 → Ed25519; chained to the previous record" },
    { n: "05", id: "verify", title: "Offline-Verifiable", sub: "recompute the hash and check the signature with a pinned key, without our code" }
  ];

  function mount(root) {
    if (root.getAttribute("data-keystone-mounted") === "1") return;
    root.setAttribute("data-keystone-mounted", "1");
    injectStyles();
    var api = apiBase(root);

    var state = {
      api: api, samples: [], liveFixing: false, record: null, verify: null,
      publicKey: null, detector: null, busy: false
    };

    // ------------------------------------------------------------ skeleton
    var wrap = el("div", "kl");
    var rail = el("ol", "kl-rail");
    rail.setAttribute("aria-label", "The five stages");
    var stageNodes = {};

    STAGES.forEach(function (s, i) {
      var li = el("li", "kl-node");
      li.setAttribute("data-stage", s.id);
      var btn = el("button", "kl-node-btn");
      btn.type = "button";
      btn.setAttribute("aria-label", s.title + " — stage " + (i + 1));
      var led = el("span", "kl-led idle");
      var num = el("span", "kl-num", s.n);
      var tt = el("span", "kl-tt");
      add(tt, el("b", null, s.title), el("i", null, s.sub));
      add(btn, led, num, tt);
      btn.addEventListener("click", function () {
        var card = wrap.querySelector('[data-panel="' + s.id + '"]');
        if (card) card.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      add(li, btn);
      if (i < STAGES.length - 1) add(li, el("span", "kl-link", "→"));
      stageNodes[s.id] = { li: li, led: led };
      rail.appendChild(li);
    });

    var grid = el("div", "kl-grid");

    // ------------------------------------------------------------- console
    var consoleCard = el("section", "kl-card kl-console");
    add(consoleCard,
      el("p", "kl-kicker", "Input · a task someone would ask a model to generate"),
      el("h2", "kl-h2", "Paste the code. The detector decides."),
      el("p", "kl-p", "The verdict on this stage is mechanical: FALSEWORK parses the code and looks for a success that was given rather than established. No model is called and nothing is executed.")
    );

    var chips = el("div", "kl-chips");
    chips.setAttribute("aria-label", "Curated samples");
    consoleCard.appendChild(chips);

    var ta = el("textarea", "kl-ta");
    ta.rows = 12;
    ta.spellcheck = false;
    ta.setAttribute("aria-label", "Code to scan");
    ta.value = "# paste a Python function here, or load a sample above\n";

    var nameIn = el("input", "kl-in");
    nameIn.value = "generated_patch.py";
    nameIn.setAttribute("aria-label", "File name");

    var actions = el("div", "kl-actions");
    var runBtn = el("button", "kl-btn primary", "Run the deterministic detector");
    runBtn.type = "button";
    var recBtn = el("button", "kl-btn", "Load the last real signed run");
    recBtn.type = "button";
    var resetBtn = el("button", "kl-btn ghost", "Reset");
    resetBtn.type = "button";
    add(actions, runBtn, recBtn, resetBtn);

    var consoleOut = el("div", "kl-out");
    consoleOut.setAttribute("aria-live", "polite");

    add(consoleCard,
      el("label", "kl-label", "file name"), nameIn,
      el("label", "kl-label", "code"), ta, actions, consoleOut);

    // ------------------------------------------------------------ evidence
    var evidence = el("section", "kl-card kl-evidence");
    add(evidence,
      el("p", "kl-kicker", "Evidence · the last real signed run, read from the live ledger"),
      el("h2", "kl-h2", "Proof, not a screenshot"),
      el("p", "kl-p", "Stages 02–05 are filled from a record the server actually signed. If live fixing is switched off on this deployment, the page says so instead of inventing a run."));

    var panels = {};
    STAGES.forEach(function (s, i) {
      var card = el("div", "kl-panel");
      card.setAttribute("data-panel", s.id);
      var h = el("div", "kl-panel-h");
      add(h, el("span", "kl-panel-n", s.n), el("b", null, s.title));
      var body = el("div", "kl-panel-b");
      add(card, h, body);
      panels[s.id] = { card: card, body: body };
      evidence.appendChild(card);
    });

    add(grid, consoleCard, evidence);
    wrap.appendChild(rail);
    wrap.appendChild(grid);

    // ------------------------------------------------------------- payload
    var payload = el("section", "kl-card kl-payload");
    var ph = el("div", "kl-panel-h");
    add(ph, el("span", "kl-panel-n", "04/05"), el("b", null, "Signature payload & chain state"));
    var copyBtn = el("button", "kl-btn ghost kl-copy", "Copy JSON");
    copyBtn.type = "button";
    ph.appendChild(copyBtn);
    var pre = el("pre", "kl-pre", "waiting for a signed record…");
    add(payload, ph, el("p", "kl-p", "This is the exact object the server signed. Verify it yourself with the pinned public key, or download the run's auditor bundle (record + predecessor + standalone verifier)."), pre);
    var links = el("div", "kl-links");
    payload.appendChild(links);
    wrap.appendChild(payload);

    var note = el("p", "kl-note");
    wrap.appendChild(note);
    root.appendChild(wrap);

    // ------------------------------------------------------------- helpers
    function setLed(id, cls) {
      var led = stageNodes[id] && stageNodes[id].led;
      if (!led) return;
      led.className = "kl-led " + cls;
    }
    function setPanel(id, nodes) {
      var b = panels[id].body;
      b.textContent = "";
      if (typeof nodes === "string") { b.appendChild(el("p", "kl-p", nodes)); return; }
      (nodes || []).forEach(function (n) { b.appendChild(n); });
    }
    function kv(rows) {
      var d = el("dl", "kl-kv");
      rows.forEach(function (r) {
        if (r == null) return;
        add(d, el("dt", null, r[0]), el("dd", null, r[1]));
      });
      return d;
    }
    function badge(text, cls) { return el("span", "kl-badge " + (cls || ""), text); }

    function payloadText() {
      if (!state.record) return "";
      var r = state.record;
      var obj = {
        schema: r.schema, run_id: r.run_id, sequence: r.sequence,
        record_hash: r.record_hash, prev_record_hash: r.prev_record_hash,
        public_key_b64: r.public_key_b64, signature_b64: r.signature_b64,
        signed_statement: "Ed25519 over the ASCII bytes of record_hash",
        verdict: r.verdict, original_sha256: r.original_sha256, fixed_sha256: r.fixed_sha256,
        verified_by_server: state.verify ? state.verify.valid : null,
        pinned_key: state.publicKey
      };
      return JSON.stringify(obj, null, 2);
    }

    copyBtn.addEventListener("click", function () {
      var text = payloadText();
      if (!text) return;
      var done = function () { copyBtn.textContent = "Copied ✓"; setTimeout(function () { copyBtn.textContent = "Copy JSON"; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, done);
      } else {
        var t = document.createElement("textarea");
        t.value = text; document.body.appendChild(t); t.select();
        try { document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(t); done();
      }
    });

    // ----------------------------------------------------------- rendering
    function renderFinding(f) {
      var row = el("div", "kl-finding");
      add(row,
        badge(String(f.severity || "INFO"), f.severity === "HIGH" ? "bad" : f.severity === "MEDIUM" ? "warn" : "ok"),
        el("code", "kl-check", f.check || "finding"),
        el("span", "kl-line", f.line ? "line " + f.line : ""),
        el("p", "kl-detail", f.detail || f.message || JSON.stringify(f)));
      return row;
    }

    function renderDetector() {
      var d = state.detector;
      if (!d) return;
      var findings = d.findings || [];
      setLed("detect", findings.length ? "warn" : "ok");
      setPanel("detect", [
        badge(findings.length ? findings.length + " finding" + (findings.length === 1 ? "" : "s") : "clean",
              findings.length ? "warn" : "ok"),
        badge("grade " + (d.grade || "?"), d.grade === "REAL" ? "ok" : "warn"),
        el("p", "kl-p", "Engine: " + (d.engine || "FALSEWORK") + " · scanned in " + (d.scanned_ms != null ? d.scanned_ms + " ms" : "?") + " · file " + (d.path || "")),
        findings.length ? add(el("div", "kl-findings"), ...findings.map(renderFinding)) :
          el("p", "kl-p", "No fabricated-success pattern matched. That is a mechanical result, not a proof the code is correct.")
      ]);
      consoleOut.textContent = "";
      add(consoleOut,
        el("p", "kl-out-h", findings.length ? "DETECTED — " + findings.length + " structural drift" + (findings.length === 1 ? "" : "s") : "CLEAN — no drift matched"),
        findings.length ? add(el("div"), ...findings.map(renderFinding)) : el("p", "kl-p", "Nothing matched. Try a sample if you want to see a real finding."));
    }

    function testRow(label, t) {
      var after = (t && t.after) || {}, before = (t && t.before) || {};
      var pass = (list) => (list || []).filter(function (r) { return r.outcome === "passed"; }).length;
      var total = (list) => (list || []).length;
      return kv([
        ["suite", label],
        ["on original", (before.ran ? (before.all_passed ? "PASSED" : "FAILED") : "not run") +
          " (" + pass(before.results) + "/" + total(before.results) + ")"],
        ["on fixed", (after.ran ? (after.all_passed ? "PASSED" : "FAILED") : "not run") +
          " (" + pass(after.results) + "/" + total(after.results) + ")"]
      ]);
    }

    function renderRecord() {
      var r = state.record;
      if (!r) {
        setPanel("act", "No signed run was returned by this deployment yet.");
        setPanel("prove", "Waiting for a run.");
        setPanel("sign", "Waiting for a run.");
        setPanel("verify", "Waiting for a run.");
        return;
      }

      // stage 02 — model
      if (r.claude || r.explanation) {
        setLed("act", "ok");
        var rows2 = [["model", (r.claude && r.claude.model) || "recorded run"]];
        if (r.claude) rows2.push(["latency", r.claude.seconds + " s"],
                                 ["tokens", (r.claude.input_tokens || 0) + " in / " + (r.claude.output_tokens || 0) + " out"],
                                 ["request id", r.claude.request_id || "—"]);
        rows2.push(["diff", r.lines_changed + " lines changed"]);
        setPanel("act", [
          badge("model proposed a patch", "ok"),
          kv(rows2),
          el("p", "kl-p", r.explanation || ""),
          el("pre", "kl-pre kl-diff", r.diff || "")
        ]);
      } else {
        setLed("act", "lock");
        setPanel("act", [
          badge("not run on this deployment", "warn"),
          el("p", "kl-p", "Live model fixing is switched off here, so this page does not call a model. The record below is a real run that was performed when it was on.")
        ]);
      }

      // stage 03 — prover
      if (r.tests) {
        var c = r.tests.claude || {}, ref = r.tests.reference || {};
        var okRef = ref.after && ref.after.all_passed;
        setLed("prove", okRef ? "ok" : "warn");
        setPanel("prove", [
          badge("independent prover", "ok"),
          testRow("model-written tests", c),
          testRow("reference tests (not written by the model)", ref),
          el("p", "kl-p", "The reference suite was written independently of the patch and must fail on the original and pass on the fixed file. Both were executed in a bubblewrap sandbox with no network.")
        ]);
      } else {
        setPanel("prove", "This record has no prover results.");
      }

      // stage 04 — signature
      setLed("sign", r.signature_b64 ? "ok" : "warn");
      setPanel("sign", [
        badge(r.verdict || "signed", r.verdict === "VERIFIED_FIX" ? "ok" : "warn"),
        kv([
          ["sequence", r.sequence],
          ["record hash", short(r.record_hash, 32)],
          ["prev hash", short(r.prev_record_hash, 32)],
          ["public key", short(r.public_key_b64, 24) + "…"]
        ]),
        el("p", "kl-p", "The signature is Ed25519 over the ASCII bytes of record_hash. Change one byte of the record and the hash changes; change the hash and the signature fails.")
      ]);

      // stage 05 — verification
      var v = state.verify || {};
      setLed("verify", v.valid ? "ok" : "warn");
      setPanel("verify", [
        badge(v.valid ? "SIGNATURE VERIFIED" : "VERIFICATION FAILED", v.valid ? "ok" : "bad"),
        kv([
          ["server check", v.valid ? "valid" : "invalid"],
          ["problems", (v.problems && v.problems.length) ? v.problems.join("; ") : "none"],
          ["pinned key", short(v.pinned_public_key_b64 || state.publicKey || "", 28) + "…"]
        ]),
        el("p", "kl-p", "The server recomputed the hash and checked the signature against the pinned key. That is still our server, so the stronger check is the auditor bundle: it contains the record and a standalone verifier that imports none of our code.")
      ]);

      pre.textContent = payloadText();

      links.textContent = "";
      add(links,
        mkLink(api + "/keystone/runs/" + encodeURIComponent(r.run_id), "Read the record"),
        mkLink(api + "/keystone/verify/" + encodeURIComponent(r.run_id), "Verify it now"),
        mkLink(api + "/keystone/runs/" + encodeURIComponent(r.run_id) + "/bundle", "Download the auditor bundle"),
        mkLink(api + "/keystone/public-key", "Pinned public key"));

      note.textContent = "Recorded at " + (r.at || "unknown") + " · run " + r.run_id +
        " · verdict " + (r.verdict || "?") + ". Every value above came from the live ledger, not from this page.";
    }

    function mkLink(href, text) {
      var a = el("a", "kl-a", text);
      a.href = href; a.rel = "noopener";
      if (href.indexOf("http") === 0) a.target = "_blank";
      return a;
    }

    // -------------------------------------------------------------- actions
    function loadSamples() {
      return jsonFetch(api + "/keystone/samples").then(function (d) {
        state.samples = d.samples || [];
        state.liveFixing = !!d.live_fixing;
        chips.textContent = "";
        state.samples.forEach(function (s) {
          var b = el("button", "kl-chip", s.id);
          b.type = "button";
          b.title = s.title || s.id;
          b.addEventListener("click", function () {
            ta.value = s.source || "";
            nameIn.value = s.path || (s.id + ".py");
            configNote();
            ta.focus();
          });
          chips.appendChild(b);
        });
        configNote();
      }).catch(function (e) {
        consoleOut.textContent = "Could not load samples: " + e.message;
      });
    }

    function configNote() {
      var n = el("p", "kl-config",
        state.liveFixing
          ? "Live model fixing is ON for this deployment: the server will run the full loop, capped per visitor and per day."
          : "Live model fixing is OFF for this deployment. The detector runs for real; stages 02–05 show the last run that was actually performed.");
      var old = wrap.querySelector(".kl-config");
      if (old) old.parentNode.replaceChild(n, old); else consoleCard.appendChild(n);
    }

    function runDetector() {
      if (state.busy) return;
      var src = ta.value || "";
      if (!src.trim()) { consoleOut.textContent = "Paste some code first."; return; }
      state.busy = true; runBtn.disabled = true;
      setLed("detect", "run");
      consoleOut.textContent = "scanning…";
      jsonFetch(api + "/keystone/scan-source", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ source: src, name: nameIn.value || "generated_patch.py" })
      }).then(function (d) {
        state.detector = d; renderDetector();
      }).catch(function (e) {
        setLed("detect", "warn");
        consoleOut.textContent = "Detector error: " + e.message;
      }).then(function () { state.busy = false; runBtn.disabled = false; });
    }

    function loadRecord() {
      return jsonFetch(api + "/keystone/runs/latest").then(function (d) {
        state.record = d.record || d;
        return jsonFetch(api + "/keystone/verify/" + encodeURIComponent(state.record.run_id));
      }).then(function (v) {
        state.verify = v;
        renderRecord();
      }).catch(function (e) {
        setPanel("sign", "No signed run available from this deployment: " + e.message);
        setLed("sign", "warn");
      });
    }

    runBtn.addEventListener("click", runDetector);
    recBtn.addEventListener("click", function () {
      setLed("prove", "run"); setLed("sign", "run"); setLed("verify", "run");
      loadRecord();
    });
    resetBtn.addEventListener("click", function () {
      state.detector = null;
      ta.value = ""; nameIn.value = "generated_patch.py";
      consoleOut.textContent = "";
      ["detect", "act", "prove", "sign", "verify"].forEach(function (id) { setLed(id, "idle"); });
      STAGES.forEach(function (s) { setPanel(s.id, "Waiting."); });
      pre.textContent = "waiting for a signed record…";
      links.textContent = "";
      loadRecord();
    });

    // ---------------------------------------------------------------- boot
    setPanel("detect", "Waiting for code.");
    setPanel("act", "Loading the last signed run…");
    setPanel("prove", "Loading…");
    setPanel("sign", "Loading…");
    setPanel("verify", "Loading…");

    Promise.all([
      jsonFetch(api + "/keystone/public-key").then(function (d) { state.publicKey = d.public_key_b64 || d.public_key || null; }).catch(function () {}),
      loadSamples(),
      loadRecord()
    ]).then(function () {
      if (state.record) {
        // Stage 1 can also be pre-filled from the record's own pre-fix finding.
        var before = state.record.falsework_before || {};
        var f = state.record.finding || (before.findings && before.findings[0]);
        if (f) {
          state.detector = {
            engine: "FALSEWORK (from the signed record)", path: state.record.path,
            grade: (state.record.falsework_before && state.record.falsework_before.grade) || "PARTIAL",
            findings: (state.record.falsework_before && state.record.falsework_before.findings) || [f],
            scanned_ms: null
          };
          renderDetector();
          if (state.record.original_code && !ta.value.trim()) ta.value = state.record.original_code;
        }
      }
    });
  }

  // The one quotable proof number. It comes from the signed ledger via /keystone/proof-status; if the API is
  // unreachable the strip says so and infers nothing. It never prints a count that is not in the response.
  function loadProofStrip() {
    if (typeof document.querySelector !== "function") return;   // minimal/embedded DOMs: no strip, no crash
    var box = document.querySelector("[data-klp-proof]");
    if (!box) return;
    var root = document.querySelector("[data-keystone-loop]");
    var api = root ? apiBase(root) : "";
    var head = box.querySelector('[data-klp-field="headline"]');
    var meta = box.querySelector('[data-klp-field="meta"]');
    jsonFetch(api + "/keystone/proof-status").then(function (d) {
      var c = (d && d.canonical) || {};
      var a = (d && d.anchor) || {};
      var files = (d && d.ledger_files) || {};
      if (head) head.textContent = c.headline || "No proof status was returned.";
      if (meta) {
        var parts = ["Dataset: " + (c.dataset || "unknown"),
                     "Anchor: " + (a.verdict || "unknown")];
        if (a.current_standard_verified != null) {
          parts.push("Current proofs anchored: " + (a.current_standard_anchored || 0) + "/" + a.current_standard_verified);
        }
        if (a.configured === false) parts.push("CAIN_API_KEY is not configured, so verified proofs are not anchored");
        if (files.records != null) parts.push("Chain records: " + files.records);
        if (files.segments != null) parts.push("Segments: " + files.segments);
        meta.textContent = parts.join(" · ");
      }
    }).catch(function () {
      if (head) head.textContent = "Proof status is unavailable right now. Nothing is inferred.";
      if (meta) meta.textContent = "The loop still works; the live count is simply not shown.";
    });
  }

  function boot() {
    var roots = document.querySelectorAll("[data-keystone-loop]");
    for (var i = 0; i < roots.length; i++) mount(roots[i]);
    loadProofStrip();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  window.CAINKeystoneLoop = { mount: mount };
})();
