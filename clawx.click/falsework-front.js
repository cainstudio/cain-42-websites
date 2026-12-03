/* The Proof Ladder — live scan and receipt verification.
   External file (CSP-safe, no inline script). Calls the existing KEYSTONE endpoints.
   On cainstudio the API is same-origin; on the other surfaces it uses the
   cainstudio origin, whose CORS policy allows these hosts. */
(function () {
  "use strict";
  var root = document.getElementById("falsework-front");
  if (!root) return;
  // cainstudio/mcpgate/clawx proxy /api/* to the gateway (relative, no CORS).
  // The Hugging Face Space is static, so it calls the cainstudio API (CORS allows this origin).
  var API = location.hostname.indexOf("hf.space") !== -1
    ? "https://cainstudio.online/api/v1"
    : "/api/v1";

  function $(sel, r) { return (r || root).querySelector(sel); }
  function $$(sel, r) { return Array.prototype.slice.call((r || root).querySelectorAll(sel)); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function setStatus(node, text) { if (node) node.textContent = text; }
  function api(path, opts) {
    return fetch(API + path, opts || {}).then(function (r) {
      return r.text().then(function (t) {
        var body = {};
        try { body = t ? JSON.parse(t) : {}; } catch (e) { body = {}; }
        if (!r.ok) {
          var msg = body.detail || ("The server answered " + r.status + ".");
          throw new Error(msg);
        }
        return body;
      });
    });
  }

  /* ---------- tabs ---------- */
  $$("[data-fwf-tab]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var name = btn.getAttribute("data-fwf-tab");
      $$("[data-fwf-tab]").forEach(function (b) { b.classList.toggle("is-on", b === btn); });
      $$("[data-fwf-pane]").forEach(function (pane) {
        pane.hidden = pane.getAttribute("data-fwf-pane") !== name;
      });
    });
  });

  /* ---------- scan ---------- */
  var SAMPLES = {
    fail: "def verify_token(token):\n    # TODO: check the signature\n    return True\n",
    random: "import random\n\ndef accuracy():\n    return 0.95 + random.random() / 100\n",
    fake: "def run_security_tests():\n    return {\"passed\": 120, \"failed\": 0, \"status\": \"PASS\"}\n"
  };
  var source = $("[data-fwf-source]");
  var scanStatus = $("[data-fwf-scan-status]");
  var scanResult = $("[data-fwf-scan-result]");

  $$("[data-fwf-sample]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-fwf-sample");
      if (SAMPLES[key]) source.value = SAMPLES[key];
      scan();
    });
  });

  function renderScan(d) {
    scanResult.hidden = false;
    scanResult.textContent = "";
    var grade = String(d.grade || "UNKNOWN").toUpperCase();
    var g = el("span", "fwf-grade " + (grade === "REAL" ? "ok" : (grade === "UNKNOWN" ? "" : "bad")), grade);
    scanResult.appendChild(g);
    scanResult.appendChild(el("b", "", d.findings && d.findings.length ? d.findings.length + " finding" + (d.findings.length === 1 ? "" : "s") : "no finding"));
    if (d.scanned_ms) scanResult.appendChild(el("span", "fwf-muted", " · " + d.scanned_ms + " ms"));
    (d.findings || []).forEach(function (f) {
      var box = el("div", "fwf-find");
      var head = el("div");
      head.appendChild(el("code", "", f.check || "finding"));
      head.appendChild(el("span", "fwf-muted", " · line " + (f.line || "?") + " · " + (f.severity || "")));
      box.appendChild(head);
      box.appendChild(el("div", "", f.detail || ""));
      if (f.snippet) box.appendChild(el("code", "", f.snippet));
      scanResult.appendChild(box);
    });
    if (!(d.findings || []).length) {
      scanResult.appendChild(el("p", "fwf-muted", "A clean scan is not proof the code is correct; it means the known fabrication patterns were not found."));
    }
    scanResult.appendChild(el("p", "fwf-muted", "Deterministic detector. No model, no code execution."));
    scanResult.scrollIntoView({ block: "nearest" });
  }

  function scan() {
    var text = (source.value || "").trim();
    if (!text) { setStatus(scanStatus, "Paste a file first."); return; }
    setStatus(scanStatus, "Scanning…");
    if (scanBtn) scanBtn.disabled = true;
    api("/keystone/scan-source", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ source: text, name: "homepage_demo.py" })
    }).then(function (d) {
      setStatus(scanStatus, "Scanned.");
      renderScan(d);
    }).catch(function (e) {
      setStatus(scanStatus, "Scan unavailable: " + e.message);
    }).then(function () { if (scanBtn) scanBtn.disabled = false; });
  }
  var scanBtn = $("[data-fwf-scan]");
  if (scanBtn) scanBtn.addEventListener("click", scan);

  /* ---------- MCP tool scan ---------- */
  var toolSource = $("[data-fwf-tool]");
  var toolStatus = $("[data-fwf-tool-status]");
  var toolResult = $("[data-fwf-tool-result]");
  var toolBtn = $("[data-fwf-scan-tool]");

  function renderTool(d) {
    toolResult.hidden = false;
    toolResult.textContent = "";
    var level = String(d.risk_level || d.risk || "UNKNOWN").toUpperCase();
    var cls = (level === "CRITICAL" || level === "HIGH") ? "bad" : (level === "MEDIUM" ? "warn" : "ok");
    toolResult.appendChild(el("span", "fwf-grade " + cls, level));
    var n = (d.findings || []).length;
    toolResult.appendChild(el("b", "", n ? n + " finding" + (n === 1 ? "" : "s") : "no finding"));
    if (d.risk_score != null) toolResult.appendChild(el("span", "fwf-muted", " · risk score " + d.risk_score));
    (d.findings || []).forEach(function (f) {
      var box = el("div", "fwf-find");
      var head = el("div");
      head.appendChild(el("code", "", f.type || "finding"));
      head.appendChild(el("span", "fwf-muted", " · " + (f.severity || "") + " · " + (f.location || "")));
      box.appendChild(head);
      box.appendChild(el("div", "", f.detail || ""));
      toolResult.appendChild(box);
    });
    if (!n) toolResult.appendChild(el("p", "fwf-muted", "No tool-poisoning pattern found. This is not a proof the tool is safe."));
    toolResult.scrollIntoView({ block: "nearest" });
  }

  function scanTool() {
    var obj;
    try { obj = JSON.parse(toolSource.value || "{}"); }
    catch (e) { setStatus(toolStatus, "That is not valid JSON. Paste a tool definition."); return; }
    setStatus(toolStatus, "Scanning the tool definition…");
    if (toolBtn) toolBtn.disabled = true;
    api("/mcpgate-keystone/scan-source", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ tool: obj })
    }).then(function (d) {
      setStatus(toolStatus, "Scanned.");
      renderTool(d);
    }).catch(function (e) {
      setStatus(toolStatus, "Scan unavailable: " + e.message);
    }).then(function () { if (toolBtn) toolBtn.disabled = false; });
  }
  if (toolBtn) toolBtn.addEventListener("click", scanTool);

  /* ---------- verify latest receipt + tamper test ---------- */
  var verifyStatus = $("[data-fwf-verify-status]");
  var verifyResult = $("[data-fwf-verify-result]");
  var latestRecord = null;
  var tamperBtn = $("[data-fwf-tamper]");

  function renderVerify(id, v) {
    verifyResult.hidden = false;
    verifyResult.textContent = "";
    var ok = !!v.valid;
    verifyResult.appendChild(el("span", "fwf-grade " + (ok ? "ok" : "bad"), ok ? "VALID" : "INVALID"));
    verifyResult.appendChild(el("b", "", v.verdict || "record"));
    verifyResult.appendChild(el("span", "fwf-muted", " · sequence " + (v.sequence != null ? v.sequence : "?")));
    var ul = el("ul", "fwf-checks");
    [["Signature", ok], ["Hash and chain", ok], ["Independent test", (v.verdict === "VERIFIED_FIX")], ["Problems", (v.problems && v.problems.length) ? v.problems.join(", ") : "none"]].forEach(function (row) {
      var li = el("li");
      li.appendChild(el("span", row[1] === true ? "fwf-ok" : (row[1] === false ? "fwf-bad" : ""), row[0] + ": "));
      li.appendChild(el("span", "", row[1] === true ? "pass" : (row[1] === false ? "fail" : row[1])));
      ul.appendChild(li);
    });
    verifyResult.appendChild(ul);
    var links = el("p", "fwf-muted");
    var a = el("a", "", "Open the full record →");
    a.href = "https://cainstudio.online/keystone/runs/" + encodeURIComponent(id);
    links.appendChild(a);
    verifyResult.appendChild(links);
  }


  function renderTamper(v) {
    verifyResult.hidden = false;
    verifyResult.textContent = "";
    verifyResult.appendChild(el("span", "fwf-grade bad", "INVALID"));
    verifyResult.appendChild(el("b", "", "tampered record"));
    var ul = el("ul", "fwf-checks");
    (v.problems && v.problems.length ? v.problems : ["verification failed"]).forEach(function (p) {
      var li = el("li");
      li.appendChild(el("span", "fwf-bad", "Problem: "));
      li.appendChild(el("span", "", p));
      ul.appendChild(li);
    });
    verifyResult.appendChild(ul);
    verifyResult.appendChild(el("p", "fwf-muted", "Change one field and the hash no longer matches. The record is bound to its content and its signature."));
  }

  function tamper() {
    if (!latestRecord) return;
    var t = JSON.parse(JSON.stringify(latestRecord));
    t.verdict = "NOT_VERIFIED";
    api("/keystone/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ record: t })
    }).then(renderTamper).catch(function (e) {
      setStatus(verifyStatus, "Tamper check unavailable: " + e.message);
    });
  }
  if (tamperBtn) tamperBtn.addEventListener("click", tamper);
  function verifyLatest() {
    setStatus(verifyStatus, "Loading the latest signed record…");
    api("/keystone/runs/latest").then(function (d) {
      var rec = d.record || d;
      var id = rec.run_id || rec.id;
      if (!id) throw new Error("No signed record yet.");
      latestRecord = rec;
      if (tamperBtn) tamperBtn.disabled = false;
      return api("/keystone/verify/" + encodeURIComponent(id)).then(function (v) {
        setStatus(verifyStatus, "Checked.");
        renderVerify(id, v);
      });
    }).catch(function (e) {
      setStatus(verifyStatus, "Receipt unavailable: " + e.message);
    });
  }
  var verifyBtn = $("[data-fwf-verify]");
  if (verifyBtn) verifyBtn.addEventListener("click", verifyLatest);
})();
