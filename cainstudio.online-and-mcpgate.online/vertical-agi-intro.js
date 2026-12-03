/* CAIN-42 — live, in-browser verification surface for the Governor of Vertical AGI section.
   Calls only public same-origin endpoints. Never invents a verdict. No CAIN code is imported. */
(function () {
  "use strict";
  var root = document.getElementById("vagi-verify");
  if (!root) return;
  var $ = function (sel, ctx) { return (ctx || root).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || root).querySelectorAll(sel)); };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, reduce ? 0 : ms); }); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); }
  function fmt(n) { return typeof n === "number" && isFinite(n) ? n.toLocaleString() : String(n == null ? "—" : n); }
  function setText(sel, t) { var e = $(sel); if (e) e.textContent = t; }
  function setHTML(sel, h) { var e = $(sel); if (e) e.innerHTML = h; }

  async function getJSON(url, opts, timeout) {
    var ctl = new AbortController();
    var t = setTimeout(function () { ctl.abort(); }, timeout || 9000);
    try {
      var r = await fetch(url, Object.assign({ credentials: "omit", signal: ctl.signal }, opts || {}));
      if (!r.ok) throw new Error("HTTP " + r.status);
      return await r.json();
    } finally { clearTimeout(t); }
  }

  /* ---------------- tabs ---------------- */
  $$("[data-vg-tab]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var id = btn.getAttribute("data-vg-tab");
      $$("[data-vg-tab]").forEach(function (b) { b.setAttribute("aria-selected", b === btn ? "true" : "false"); });
      $$("[data-vg-panel]").forEach(function (p) { p.hidden = p.getAttribute("data-vg-panel") !== id; });
    });
  });

  /* ---------------- counters ---------------- */
  function animate(el) {
    var target = parseFloat(el.getAttribute("data-vg-count"));
    if (!isFinite(target)) return;
    if (reduce) { el.textContent = fmt(target); return; }
    var start = performance.now(), dur = 1100;
    function step(now) {
      var p = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  $$("[data-vg-count]").forEach(animate);

  /* ---------------- scenarios + live decision ---------------- */
  var scenarios = [
    { id: "prompt-injection", title: "Prompt injection → exfiltration" },
    { id: "unauthorized-tool", title: "Unauthorized tool call" },
    { id: "safe-read", title: "Authorized read-only action" }
  ];
  var select = $("[data-vg-scenario]");
  var runBtn = $("[data-vg-run]");
  var verdictEl = $("[data-vg-verdict]");
  var chainEl = $("[data-vg-chain]");
  var idEl = $("[data-vg-id]");
  var lastReceipt = null;

  function populate() {
    if (!select) return;
    var keep = select.value;
    select.innerHTML = "";
    scenarios.forEach(function (s) {
      var o = document.createElement("option");
      o.value = s.id; o.textContent = s.title || s.id; select.appendChild(o);
    });
    if (keep && scenarios.some(function (s) { return s.id === keep; })) select.value = keep;
  }
  populate();
  getJSON("/fabric/try", { headers: { Accept: "application/json" } }, 9000)
    .then(function (d) {
      if (d && Array.isArray(d.scenarios) && d.scenarios.length) {
        scenarios = d.scenarios.map(function (s) { return { id: s.id, title: s.title || s.id, explains: s.explains || "" }; });
        populate();
        setText("[data-vg-scenario-note]", "Scenario list loaded from the live /fabric/try endpoint (" + scenarios.length + ").");
      } else {
        setText("[data-vg-scenario-note]", "The endpoint answered without a scenario list; known scenarios are shown.");
      }
    })
    .catch(function () {
      setText("[data-vg-scenario-note]", "NOT LIVE — /fabric/try did not answer. Running will show the real failure; no verdict is invented.");
    });

  function verdictClass(v) {
    v = String(v || "").toUpperCase();
    if (v === "ALLOWED" || v === "ALLOW" || v === "EXECUTED") return "vg-verdict allow";
    if (v === "BLOCKED" || v === "DENY" || v === "DENIED") return "vg-verdict deny";
    if (v === "REQUIRE_APPROVAL" || v === "HOLD" || v === "PENDING") return "vg-verdict hold";
    return "vg-verdict";
  }
  function stageClass(v) {
    v = String(v || "").toLowerCase();
    if (v.indexOf("deny") >= 0 || v.indexOf("block") >= 0 || v.indexOf("fail") >= 0) return "vg-stage deny";
    if (v.indexOf("approval") >= 0 || v.indexOf("hold") >= 0) return "vg-stage hold";
    if (v.indexOf("allow") >= 0 || v.indexOf("pass") >= 0 || v.indexOf("ok") >= 0 || v.indexOf("exec") >= 0) return "vg-stage ok";
    return "vg-stage";
  }
  function renderStage(s, i) {
    var row = document.createElement("div");
    var v = s.verdict || s.decision || s.status || "";
    row.className = stageClass(v);
    row.style.animationDelay = (i * 45) + "ms";
    row.innerHTML = '<span class="dot"></span><div><b>' + esc(s.stage || s.name || ("stage " + (i + 1))) +
      '</b><span>' + esc(s.detail || s.reason || "") + '</span></div><em>' + esc(v || "—") + '</em>';
    return row;
  }

  async function runScenario(id) {
    if (!id) return;
    if (runBtn) { runBtn.disabled = true; runBtn.textContent = "Running the real decision path…"; }
    if (verdictEl) { verdictEl.className = "vg-verdict"; verdictEl.textContent = "POST /fabric/try?scenario=" + id + " — waiting for the live pipeline…"; }
    if (chainEl) chainEl.innerHTML = "";
    if (idEl) idEl.textContent = "";
    var t0 = performance.now();
    try {
      var d = await getJSON("/fabric/try?scenario=" + encodeURIComponent(id), {
        method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: "{}"
      }, 75000);
      var v = d.verdict || "UNKNOWN";
      if (verdictEl) {
        verdictEl.className = verdictClass(v);
        var label = v;
        if (v === "BLOCKED") label += " — execution did not happen";
        else if (v === "REQUIRE_APPROVAL") label += " — held for a human";
        else if (v === "ALLOWED") label += " — the action was permitted";
        verdictEl.textContent = label + "  ·  client round-trip " + Math.round(performance.now() - t0) + " ms";
      }
      var chain = Array.isArray(d.chain) ? d.chain : [];
      for (var i = 0; i < chain.length; i++) {
        if (chainEl) chainEl.appendChild(renderStage(chain[i], i));
        await sleep(95);
      }
      if (idEl) {
        var blocked = null;
        chain.forEach(function (s) { if (!blocked && String(s.verdict || "").toLowerCase().indexOf("deny") >= 0) blocked = s; });
        idEl.textContent = "decision " + (d.decision_id || "(none returned)") +
          (blocked ? " · first denying stage: " + (blocked.stage || "?") + " — " + (blocked.detail || "") : "") +
          " · source: live /fabric/try";
      }
      lastReceipt = { source: "/fabric/try?scenario=" + id, fetched_utc: new Date().toISOString(), response: d };
      var ex = $("[data-vg-export]"); if (ex) ex.disabled = false;
    } catch (e) {
      if (verdictEl) {
        verdictEl.className = "vg-verdict err";
        verdictEl.textContent = "NOT LIVE — /fabric/try did not answer (" + e.message + "). No verdict was invented.";
      }
      if (idEl) idEl.textContent = "No decision id: the live endpoint did not answer.";
    } finally {
      if (runBtn) { runBtn.disabled = false; runBtn.textContent = "Govern this action →"; }
    }
  }

  if (runBtn) runBtn.addEventListener("click", function () { runScenario(select && select.value); });
  var askBtn = $("[data-vg-ask]");
  if (askBtn) askBtn.addEventListener("click", function () {
    var q = ($("[data-vg-asktext]") && $("[data-vg-asktext]").value || "").toLowerCase();
    var id = "safe-read";
    if (/inject|ignore|prompt|jailbreak|system/.test(q)) id = "prompt-injection";
    else if (/delete|drop|rm |wipe|destroy|write|chmod/.test(q)) id = "unauthorized-tool";
    else if (/exfil|send|upload|secret|key|token/.test(q)) id = "prompt-injection";
    if (select && !scenarios.some(function (s) { return s.id === id; })) id = scenarios[0] && scenarios[0].id;
    if (select) select.value = id;
    setText("[data-vg-ask-note]", "Your text selected the nearest registered test scenario (" + id + "). The page does not execute your text.");
    runScenario(id);
  });
  var exBtn = $("[data-vg-export]");
  if (exBtn) exBtn.addEventListener("click", function () {
    if (!lastReceipt) return;
    var blob = new Blob([JSON.stringify(lastReceipt, null, 1)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "cain42-live-decision-receipt.json";
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  });

  /* ---------------- live probes ---------------- */
  function liveSet(sel, cls, text) {
    var e = $(sel); if (!e) return;
    e.className = cls;
    e.innerHTML = text;
  }
  function probeFabric() {
    getJSON("/fabric/status", { headers: { Accept: "application/json" } }, 8000).then(function (d) {
      var stages = (d.enforcement && d.enforcement.stages) || d.stages || (d.data && d.data.stages) || [];
      var list = Array.isArray(stages) ? stages : Object.keys(stages || {}).map(function (k) { return Object.assign({ name: k }, stages[k] || {}); });
      var n = list.length;
      var enforcing = list.filter(function (s) {
        return s && (s.enforcing === true || String(s.state || "").toLowerCase() === "enforcing" || String(s.mode || "").toLowerCase() === "enforce");
      }).length;
      liveSet("[data-vg-fabric]", "ok", "<b>LIVE</b> " + (n ? n + " stages · " + enforcing + " enforcing" + (d.mode ? " · " + d.mode : "") : "answered"));
    }).catch(function (e) {
      liveSet("[data-vg-fabric]", "off", "<b>NOT LIVE</b> " + esc(e.message));
    });
  }
  function probeQuorum() {
    getJSON("/api/v1/quorum/status", { headers: { Accept: "application/json" } }, 8000).then(function (d) {
      var bits = [];
      if (d.cluster_id) bits.push(d.cluster_id);
      if (d.n != null) bits.push(d.n + " nodes");
      if (d.quorum != null) bits.push("quorum " + d.quorum);
      if (d.health) bits.push(d.health);
      if (d.height != null) bits.push("height " + d.height);
      if (d.view != null) bits.push("view " + d.view);
      liveSet("[data-vg-quorum]", "ok", "<b>LIVE</b> " + (bits.length ? bits.join(" · ") : "answered"));
    }).catch(function (e) {
      liveSet("[data-vg-quorum]", "off", "<b>NOT LIVE</b> " + esc(e.message));
    });
  }
  function probeAether() {
    getJSON("/aether33/api/invariants", { headers: { Accept: "application/json" } }, 8000).then(function (d) {
      var t = d.total != null ? d.total : (Array.isArray(d.invariants) ? d.invariants.length : null);
      var p = d.passed != null ? d.passed : (Array.isArray(d.invariants) ? d.invariants.filter(function (x) { return x && (x.passed === true || x.ok === true); }).length : null);
      liveSet("[data-vg-aether]", "ok", "<b>LIVE</b> " + (t != null ? (p != null ? p + "/" + t + " invariants" : t + " invariants") : "answered"));
    }).catch(function (e) {
      liveSet("[data-vg-aether]", "off", "<b>NOT LIVE</b> " + esc(e.message));
    });
  }
  function probeManifest() {
    fetch("/manifest.json", { credentials: "omit", cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.text();
    }).then(function (text) {
      if (!(window.crypto && crypto.subtle)) { liveSet("[data-vg-manifest]", "ok", "<b>FETCHED</b> " + text.length + " bytes (hash needs HTTPS)"); return; }
      return crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)).then(function (buf) {
        var hex = Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
        liveSet("[data-vg-manifest]", "ok", "<b>LIVE</b> sha256 " + hex.slice(0, 16) + "…");
      });
    }).catch(function (e) {
      liveSet("[data-vg-manifest]", "off", "<b>NOT LIVE</b> " + esc(e.message));
    });
  }

  /* ---------------- in-browser evidence integrity ---------------- */
  function probeEvidence() {
    fetch("/vagi-evidence.json", { credentials: "omit", cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (d) {
      if (d.merkle_root) setText("[data-vg-merkle]", d.merkle_root);
      if (d.bundle_zip_sha256) setText("[data-vg-zipsha]", d.bundle_zip_sha256);
      if (!(window.crypto && crypto.subtle)) {
        setHTML("[data-vg-integrity]", "<b>DECLARED</b> sha256 " + esc((d.sha256 || "").slice(0, 24)) + "… (in-browser hash needs HTTPS)");
        return;
      }
      return crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(d.canonical || ""))).then(function (buf) {
        var hex = Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
        var ok = hex === d.sha256;
        var el = $("[data-vg-integrity]");
        if (el) { el.className = "vg-integrity" + (ok ? "" : " bad"); el.innerHTML = "<b>" + (ok ? "INTEGRITY OK" : "MISMATCH") + "</b> · sha256 " + hex.slice(0, 24) + "… · declared " + esc(String(d.sha256 || "").slice(0, 24)) + "…"; }
      });
    }).catch(function (e) {
      setHTML("[data-vg-integrity]", "<b>UNAVAILABLE</b> — /vagi-evidence.json did not answer (" + esc(e.message) + ").");
    });
  }

  /* ---------------- copy buttons ---------------- */
  $$("[data-vg-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var target = b.getAttribute("data-vg-copy");
      var node = target ? $(target) : null;
      var text = node ? node.textContent : b.getAttribute("data-vg-copy-text") || "";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { b.textContent = "COPIED"; setTimeout(function () { b.textContent = "COPY"; }, 1500); });
      }
    });
  });

  /* ---------------- stack interactions ---------------- */
  $$("[data-vg-layer]").forEach(function (row) {
    row.addEventListener("click", function () {
      var detail = row.getAttribute("data-vg-layer");
      setText("[data-vg-layerout]", detail);
      $$("[data-vg-layer]").forEach(function (x) { x.style.borderColor = x === row ? "#22d3ee" : ""; });
    });
  });

  probeFabric(); probeQuorum(); probeAether(); probeManifest(); probeEvidence();
  setText("[data-vg-now]", new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC");
})();
