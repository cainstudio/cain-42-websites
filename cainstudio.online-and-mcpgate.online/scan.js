/* Free scanner page. Calls the public KEYSTONE routes on this host.
   No inline script (CSP-safe); no model and no code execution for a scan. */
(function () {
  "use strict";
  var API = "/api/v1";
  function $(s) { return document.querySelector(s); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function api(path, opts) {
    return fetch(API + path, opts || {}).then(function (r) {
      return r.text().then(function (t) {
        var body = {};
        try { body = t ? JSON.parse(t) : {}; } catch (e) { body = {}; }
        if (!r.ok) throw new Error(body.detail || ("The server answered " + r.status + "."));
        return body;
      });
    });
  }

  var SAMPLES = {
    fail: "def verify_token(token):\n    # TODO: check the signature\n    return True\n",
    random: "import random\n\ndef accuracy():\n    return 0.95 + random.random() / 100\n",
    fake: "def run_security_tests():\n    return {\"passed\": 120, \"failed\": 0, \"status\": \"PASS\"}\n"
  };
  var source = $("[data-scan-source]");
  var status = $("[data-scan-status]");
  var result = $("[data-scan-result]");
  var run = $("[data-scan-run]");

  function render(d) {
    result.hidden = false;
    result.textContent = "";
    var grade = String(d.grade || "UNKNOWN").toUpperCase();
    var g = el("span", "scan-grade " + (grade === "REAL" ? "ok" : (grade === "UNKNOWN" ? "" : "bad")), grade);
    result.appendChild(g);
    var n = (d.findings || []).length;
    result.appendChild(el("b", "", n ? n + " finding" + (n === 1 ? "" : "s") : "no finding"));
    if (d.scanned_ms) result.appendChild(el("span", "scan-muted", " · " + d.scanned_ms + " ms"));
    (d.findings || []).forEach(function (f) {
      var box = el("div", "scan-find");
      var head = el("div");
      head.appendChild(el("code", "", f.check || "finding"));
      head.appendChild(el("span", "scan-muted", " · line " + (f.line || "?") + " · " + (f.severity || "")));
      box.appendChild(head);
      box.appendChild(el("div", "", f.detail || ""));
      if (f.snippet) box.appendChild(el("code", "", f.snippet));
      result.appendChild(box);
    });
    if (!n) result.appendChild(el("p", "scan-muted", "A clean scan is not proof the code is correct; it means the known fabrication patterns were not found."));
    result.appendChild(el("p", "scan-muted", "Deterministic detector. No model, no code execution."));
    result.scrollIntoView({ block: "nearest" });
  }

  function scan() {
    var text = (source.value || "").trim();
    if (!text) { status.textContent = "Paste a file first."; return; }
    run.disabled = true;
    status.textContent = "Scanning…";
    api("/keystone/scan-source", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ source: text, name: "scan_demo.py" })
    }).then(function (d) {
      status.textContent = "Scanned.";
      render(d);
    }).catch(function (e) {
      status.textContent = "Scan unavailable: " + e.message;
    }).then(function () { run.disabled = false; });
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-scan-sample]"), function (btn) {
    btn.addEventListener("click", function () {
      var k = btn.getAttribute("data-scan-sample");
      if (SAMPLES[k]) source.value = SAMPLES[k];
      scan();
    });
  });
  if (run) run.addEventListener("click", scan);

  var vStatus = $("[data-scan-verify-status]");
  var vResult = $("[data-scan-verify-result]");
  var vBtn = $("[data-scan-verify]");

  function renderVerify(id, v) {
    vResult.hidden = false;
    vResult.textContent = "";
    var ok = !!v.valid;
    vResult.appendChild(el("span", "scan-grade " + (ok ? "ok" : "bad"), ok ? "VALID" : "INVALID"));
    vResult.appendChild(el("b", "", v.verdict || "record"));
    vResult.appendChild(el("span", "scan-muted", " · sequence " + (v.sequence != null ? v.sequence : "?")));
    var ul = el("ul", "scan-checks");
    [["Signature", ok], ["Hash and chain", ok], ["Independent test", v.verdict === "VERIFIED_FIX"], ["Problems", (v.problems && v.problems.length) ? v.problems.join(", ") : "none"]].forEach(function (row) {
      var li = el("li");
      li.appendChild(el("span", row[1] === true ? "scan-ok" : (row[1] === false ? "scan-bad" : ""), row[0] + ": "));
      li.appendChild(el("span", "", row[1] === true ? "pass" : (row[1] === false ? "fail" : row[1])));
      ul.appendChild(li);
    });
    vResult.appendChild(ul);
    var p = el("p", "scan-muted");
    var a = el("a", "scan-link", "Open the full record →");
    a.href = "https://cainstudio.online/keystone/runs/" + encodeURIComponent(id);
    p.appendChild(a);
    vResult.appendChild(p);
  }

  if (vBtn) vBtn.addEventListener("click", function () {
    vBtn.disabled = true;
    vStatus.textContent = "Loading the latest signed record…";
    api("/keystone/runs/latest").then(function (d) {
      var rec = d.record || d;
      var id = rec.run_id || rec.id;
      if (!id) throw new Error("No signed record yet.");
      return api("/keystone/verify/" + encodeURIComponent(id)).then(function (v) {
        vStatus.textContent = "Checked.";
        renderVerify(id, v);
      });
    }).catch(function (e) {
      vStatus.textContent = "Receipt unavailable: " + e.message;
    }).then(function () { vBtn.disabled = false; });
  });
})();
