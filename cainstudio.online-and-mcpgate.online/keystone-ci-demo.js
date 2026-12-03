/* KEYSTONE CI live demo: gates a public GitHub PR (/api/v1/keystone-ci/pr) or a curated agent PR (/scan) with the
   production engine, renders the diff with findings pinned to their lines, and verifies the signed in-toto/DSSE
   attestation on the server (plus a tampered copy, which must fail). Styles: keystone-ci-demo.css (self-hosted). */
(function () {
  "use strict";
  var root = document.getElementById("keystone-ci");
  if (!root) return;
  var API = "/api/v1/keystone-ci";
  if (!document.getElementById("kci-style")) {
    var me = document.querySelector('script[src*="keystone-ci-demo.js"]');
    var lk = document.createElement("link"); lk.id = "kci-style"; lk.rel = "stylesheet";
    lk.href = "/keystone-ci-demo.css" + (me && me.src.indexOf("?") > 0 ? me.src.slice(me.src.indexOf("?")) : "");
    document.head.appendChild(lk);
  }
  function $(s) { return root.querySelector(s); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function post(path, body) {
    var t0 = performance.now();
    return fetch(API + path, { method: "POST", credentials: "omit", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) { return { status: r.status, body: d, ms: performance.now() - t0 }; }); })
      .catch(function () { return { status: 0, body: null, ms: 0 }; });
  }
  var urlIn = $(".kci-url"), go = $(".kci-go"), tabs = $(".kci-tabs"), out = $(".kci-out"), live = $(".kci-livebadge");
  var samples = {};

  function parseDiff(text) {
    var files = [], cur = null, nl = 0, ol = 0;
    text.split("\n").forEach(function (raw) {
      var m;
      if (raw.indexOf("diff --git ") === 0) { m = raw.match(/ b\/(.+)$/); cur = { path: m ? m[1] : raw, rows: [] }; files.push(cur); return; }
      if (!cur) return;
      if ((m = raw.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/))) { ol = +m[1]; nl = +m[2]; cur.rows.push({ k: "h", t: raw }); return; }
      if (/^(\+\+\+|---|index |new file|deleted file|similarity|rename )/.test(raw)) return;
      if (raw[0] === "+") cur.rows.push({ k: "a", n: nl++, t: raw.slice(1) });
      else if (raw[0] === "-") cur.rows.push({ k: "d", n: ol++, t: raw.slice(1) });
      else if (raw[0] === " ") { cur.rows.push({ k: "c", n: nl, t: raw.slice(1) }); nl++; ol++; }
    });
    return files;
  }
  function visible(t) { // make hidden Unicode visible instead of letting it reorder the line
    return t.replace(/[‪-‮⁦-⁩​-‍⁠﻿]/g, function (c) { return "⟦U+" + c.charCodeAt(0).toString(16).toUpperCase() + "⟧"; });
  }
  function findingRow(f) {
    var d = el("div", "kci-f kci-" + f.severity.toLowerCase());
    d.appendChild(el("b", null, f.severity)); d.appendChild(el("code", null, f.check)); d.appendChild(el("span", null, f.detail));
    return d;
  }
  function verdictBox(d, ms) {
    var tone = d.verdict === "BLOCK" ? "stop" : d.verdict === "REVIEW" ? "hold" : "ok";
    var v = el("div", "kci-verdict kci-v-" + tone);
    v.appendChild(el("b", null, d.verdict));
    v.appendChild(el("span", null, d.verdict === "BLOCK" ? "do not merge" : d.verdict === "REVIEW" ? "a code owner must review before merge" : "nothing blocking"));
    var src = d.source || {}, meta = [];
    if (src.repo) meta.push(src.repo + (src.pr ? " #" + src.pr : ""));
    if (src.author) meta.push("by " + src.author + (src.ai_agent ? " · AI-agent PR" : ""));
    meta.push(d.files_checked + (d.files_checked === 1 ? " file" : " files") + " · +" + d.lines_added + " −" + d.lines_removed);
    meta.push("engine " + d.checked_ms + " ms" + (ms ? " · round trip " + Math.round(ms) + " ms" : "") + (d.cached ? " · cached" : ""));
    v.appendChild(el("small", null, meta.join("  ·  ")));
    return v;
  }
  function attestation(d) {
    var env = d.attestation || {}, box = el("div", "kci-att");
    var sig = (env.signatures || [])[0] || {};
    box.appendChild(el("div", "kci-att-h", "Signed attestation · in-toto Statement v1 in a DSSE envelope"));
    box.appendChild(el("div", "kci-mono", "payloadType " + env.payloadType + "\nkeyid       " + sig.keyid + "\nsubject     sha256:" + d.diff_sha256 + "\nsig         " + String(sig.sig || "").slice(0, 44) + "…"));
    var bar = el("div", "kci-att-bar"), vb = el("button", "kci-btn", "Verify signature"), tb = el("button", "kci-btn kci-ghost", "Flip verdict to PASS + verify"), vr = el("span", "kci-vr");
    vb.type = tb.type = "button";
    function verify(tamper) {
      var e2 = JSON.parse(JSON.stringify(env));
      if (tamper) { var st = JSON.parse(decodeURIComponent(escape(atob(e2.payload)))); st.predicate.verdict = "PASS"; e2.payload = btoa(unescape(encodeURIComponent(JSON.stringify(st)))); }
      vr.className = "kci-vr"; vr.textContent = "checking…";
      post("/verify", { attestation: e2 }).then(function (x) {
        var ok = x.body && x.body.valid; vr.className = "kci-vr " + (ok ? "kci-vr-ok" : "kci-vr-bad");
        vr.textContent = ok ? "✓ valid · verdict " + x.body.verdict : "✗ rejected" + (tamper ? ": the verdict was edited after signing" : "");
      });
    }
    vb.onclick = function () { verify(false); }; tb.onclick = function () { verify(true); };
    bar.appendChild(vb); bar.appendChild(tb); bar.appendChild(vr);
    if (d.run_id) {
      var img = el("img", "kci-badge"); img.src = API + "/badge/" + d.run_id + ".svg"; img.alt = "KEYSTONE CI " + d.verdict; img.height = 20;
      var a = el("a", null, "record " + d.run_id); a.href = API + "/verify/" + d.run_id; a.target = "_blank"; a.rel = "noopener";
      bar.appendChild(img); bar.appendChild(a);
    }
    box.appendChild(bar);
    return box;
  }
  function render(d, ms, diffText) {
    out.textContent = "";
    out.appendChild(verdictBox(d, ms));
    var byFile = {}, general = [];
    (d.findings || []).forEach(function (f) { if (f.file) (byFile[f.file] = byFile[f.file] || []).push(f); else general.push(f); });
    general.forEach(function (f) { out.appendChild(findingRow(f)); });
    if (diffText) {
      parseDiff(diffText).forEach(function (file) {
        var fs = byFile[file.path] || []; delete byFile[file.path];
        var card = el("div", "kci-file"), hd = el("div", "kci-file-h", file.path);
        if (fs.length) hd.appendChild(el("span", "kci-count", fs.length + " finding" + (fs.length > 1 ? "s" : "")));
        card.appendChild(hd);
        fs.filter(function (f) { return !f.line; }).forEach(function (f) { card.appendChild(findingRow(f)); });
        var tbl = el("div", "kci-diff");
        file.rows.forEach(function (r) {
          var row = el("div", "kci-row kci-" + r.k);
          row.appendChild(el("span", "kci-ln", r.k === "h" ? "" : String(r.n)));
          row.appendChild(el("span", "kci-code", (r.k === "a" ? "+ " : r.k === "d" ? "− " : r.k === "c" ? "  " : "") + visible(r.t)));
          tbl.appendChild(row);
          if (r.k === "a") fs.filter(function (f) { return f.line === r.n; }).forEach(function (f) { tbl.appendChild(findingRow(f)); });
        });
        card.appendChild(tbl); out.appendChild(card);
      });
    }
    Object.keys(byFile).forEach(function (p) {
      var card = el("div", "kci-file"); card.appendChild(el("div", "kci-file-h", p));
      byFile[p].forEach(function (f) { var r = findingRow(f); if (f.line) r.insertBefore(el("em", null, "line " + f.line), r.firstChild); card.appendChild(r); });
      out.appendChild(card);
    });
    if (!(d.findings || []).length) out.appendChild(el("div", "kci-f kci-none", "No rule matched anything in this diff."));
    if (d.source && d.source.url) { var a = el("a", "kci-gh", "Open the PR on GitHub →"); a.href = d.source.url + "/files"; a.target = "_blank"; a.rel = "noopener"; out.appendChild(a); }
    out.appendChild(attestation(d));
  }
  function busy(t) { out.textContent = ""; out.appendChild(el("div", "kci-busy", t)); }
  function runSample(id, btn) {
    Array.prototype.forEach.call(tabs.children, function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
    busy("Running the gate…");
    post("/scan", { sample_id: id }).then(function (r) {
      if (r.status !== 200 || !r.body) { busy("The gate answered HTTP " + r.status + "."); return; }
      render(r.body, r.ms, samples[id].diff);
    });
  }
  go.onclick = function () {
    var u = urlIn.value.trim(); if (!u) { urlIn.focus(); return; }
    Array.prototype.forEach.call(tabs.children, function (b) { b.setAttribute("aria-pressed", "false"); });
    go.disabled = true; busy("Fetching the PR from GitHub and gating it…");
    post("/pr", { url: u }).then(function (r) {
      go.disabled = false;
      if (r.status !== 200 || !r.body) { busy((r.body && r.body.detail) ? String(r.body.detail) : r.status === 429 ? "Rate limit reached; try again later." : "The gate answered HTTP " + r.status + "."); return; }
      render(r.body, r.ms, null);
    });
  };
  urlIn.addEventListener("keydown", function (e) { if (e.key === "Enter") go.click(); });
  fetch(API + "/samples", { credentials: "omit", cache: "no-store" }).then(function (r) { if (!r.ok) throw r; return r.json(); }).then(function (d) {
    live.className = "kci-livebadge kci-live"; live.textContent = "● LIVE"; live.title = "The production gate answered your browser just now";
    (d.samples || []).forEach(function (s, i) {
      samples[s.sample_id] = s;
      var b = el("button", "kci-tab", s.title); b.type = "button"; b.onclick = function () { runSample(s.sample_id, b); }; tabs.appendChild(b);
      if (i === 0) busy("Pick a sample PR above, or paste a GitHub PR link, to run the live gate.");
    });
  }).catch(function () { live.className = "kci-livebadge kci-caution"; live.textContent = "● not confirmed live"; });
  Array.prototype.forEach.call(root.querySelectorAll(".kci-copy"), function (b) {
    b.onclick = function () {
      var src = b.getAttribute("data-src"), done = function () { b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy"; }, 1400); };
      if (!navigator.clipboard) return;
      if (src) fetch(src, { credentials: "omit" }).then(function (r) { return r.text(); }).then(function (t) { return navigator.clipboard.writeText(t); }).then(done, function () {});
      else navigator.clipboard.writeText(document.getElementById(b.getAttribute("data-for")).textContent).then(done, function () {});
    };
  });
})();
