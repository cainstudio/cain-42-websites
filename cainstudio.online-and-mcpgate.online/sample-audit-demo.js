/* SAMPLE AUDIT demo: the 10-minute live MCP-server security audit.
   Self-contained (no shared framework). Does NOT fire on load: the visitor presses the button. */
(function () {
  "use strict";
  var root = document.getElementById("sample-audit-demo");
  if (!root) return;
  var API = "/sample-audit";
  var $ = function (s) { return root.querySelector(s); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  var VERDICT = {
    CONNECT_BLOCKED:       { label: "CONNECT BLOCKED", cls: "sa-bad" },
    DO_NOT_CONNECT:        { label: "DO NOT CONNECT",  cls: "sa-bad" },
    REVIEW_BEFORE_CONNECT: { label: "REVIEW FIRST",    cls: "sa-warn" },
    MINOR_SIGNALS:         { label: "MINOR SIGNALS",   cls: "sa-warn" },
    NO_SIGNALS_FOUND:      { label: "NO SIGNALS FOUND", cls: "sa-ok" }
  };

  var statusEl = $(".sa-status"), outEl = $(".sa-out"), input = $(".sa-input");

  function setStatus(t) { statusEl.textContent = t; }

  function post(path, body, cb) {
    setStatus("Auditing…");
    fetch(API + path, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body)
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); })
      .then(function (res) {
        if (!res.ok) { setStatus(""); outEl.innerHTML = '<p class="sa-err">' +
          esc((res.j && res.j.detail) || ("HTTP " + res.status)) + "</p>"; return; }
        render(res.j); cb && cb(res.j);
      })
      .catch(function (e) { setStatus(""); outEl.innerHTML = '<p class="sa-err">' + esc(e.message) + "</p>"; });
  }

  function render(d) {
    setStatus("");
    var v = VERDICT[d.verdict] || { label: d.verdict, cls: "sa-warn" };
    var rows = [];
    var per = (d.report && d.report.per_tool) || {};
    Object.keys(per).forEach(function (name) {
      (per[name].findings || []).forEach(function (f) {
        rows.push('<li><span class="sa-sev sa-sev-' + esc(f.severity) + '">' + esc((f.severity || "").toUpperCase()) +
          '</span> <code>' + esc(name) + "</code> — " + esc(f.finding_type) + ": " + esc(f.explanation) + "</li>");
      });
    });
    var sig = d.signed || {};
    outEl.innerHTML =
      '<div class="sa-verdict ' + v.cls + '"><span class="sa-vb">' + esc(v.label) + "</span>" +
        '<span class="sa-head">' + esc(d.report && d.report.headline || "") + "</span></div>" +
      '<p class="sa-meta">' + esc(d.tools_scanned) + " tool(s) · " + esc(d.total_findings) +
        " finding(s) · top risk " + esc((d.max_risk_level || "").toUpperCase()) +
        " · " + esc(d.scanned_ms) + " ms · source: " + esc(d.source) +
        (d.source_detail && d.source_detail.endpoint_host ? " (" + esc(d.source_detail.endpoint_host) + ")" : "") + "</p>" +
      (rows.length ? '<ul class="sa-findings">' + rows.join("") + "</ul>"
                   : '<p class="sa-none">No injection, poisoning or credential signals in the advertised tool definitions.</p>') +
      '<div class="sa-signed"><b>Signed record</b> <code>' + esc((sig.record_hash || "").slice(0, 32)) +
        "…</code> seq " + esc(sig.sequence) +
        ' · <a href="' + API + '/bundle">Download signed evidence (ZIP)</a>' +
        ' · <a href="' + API + '/verify/' + esc(d.run_id) + '">verify this record</a></div>' +
      '<p class="sa-caveat">' + esc(d.report && d.report.caveat || "") + "</p>";
  }

  // Load sample buttons; pre-fill the poisoned sample so the pane isn't empty (no network on load).
  var tabs = $(".sa-tabs");
  fetch(API + "/samples").then(function (r) { return r.json(); }).then(function (d) {
    (d.samples || []).forEach(function (s, i) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "sa-tab" + (i === 1 ? " active" : "");
      b.textContent = s.title;
      b.setAttribute("data-id", s.sample_id);
      b.addEventListener("click", function () {
        tabs.querySelectorAll(".sa-tab").forEach(function (x) { x.classList.remove("active"); });
        b.classList.add("active");
        root.setAttribute("data-mode", "sample");
        root.setAttribute("data-sample", s.sample_id);
        input.value = "";
      });
      tabs.appendChild(b);
    });
    root.setAttribute("data-mode", "sample");
    root.setAttribute("data-sample", "poisoned-mcp-server");
    setStatus("Pick a sample server, or paste a public MCP URL / a tools/list JSON, then run the audit.");
  }).catch(function () { setStatus("Paste a public MCP URL or a tools/list JSON, then run the audit."); });

  $(".sa-run").addEventListener("click", function () {
    var raw = (input.value || "").trim();
    if (raw) {
      if (/^https?:\/\//i.test(raw)) { post("/scan-url", { url: raw }); return; }
      var parsed;
      try { parsed = JSON.parse(raw); }
      catch (e) { outEl.innerHTML = '<p class="sa-err">Paste a public https:// URL, or valid tools/list JSON.</p>'; return; }
      var tools = Array.isArray(parsed) ? parsed
        : (parsed.tools || (parsed.result && parsed.result.tools));
      if (!Array.isArray(tools)) { outEl.innerHTML =
        '<p class="sa-err">JSON must be a tools array, {"tools":[…]} or {"result":{"tools":[…]}}.</p>'; return; }
      post("/scan-tools", { tools: tools }); return;
    }
    post("/scan-sample", { sample_id: root.getAttribute("data-sample") || "poisoned-mcp-server" });
  });
})();
