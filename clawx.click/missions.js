/* ClawX Mission Command Center client. Read-only: fetch, render, poll. No decision or authorization path. */
(function () {
  "use strict";
  var state = { token: "", tenant: "", mission: null, offset: 0, limit: 200, total: 0, timer: null, backoff: 2000 };
  var $ = function (id) { return document.getElementById(id); };
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtTime(ts) {
    if (!ts) return "—";
    try { return new Date(ts * 1000).toISOString().replace("T", " ").replace(".000Z", "Z"); }
    catch (e) { return String(ts); }
  }
  function fmtDuration(s) {
    if (s == null) return "—";
    s = Math.max(0, Math.round(s));
    var d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
    return (d ? d + "d " : "") + (h ? h + "h " : "") + m + "m";
  }
  function status(msg, bad) {
    var el = $("mx-auth-status");
    el.textContent = msg || "";
    el.className = "mx-status" + (bad ? " sev-error" : "");
  }
  function headers(extra) {
    var h = { "Accept": "application/json", "X-CAIN-Tenant": state.tenant };
    if (state.token) h["X-CAIN-Read-Token"] = state.token;
    if (extra) Object.keys(extra).forEach(function (k) { h[k] = extra[k]; });
    return h;
  }
  function api(path) {
    return fetch(path, { headers: headers(), credentials: "omit", cache: "no-store" }).then(function (r) {
      if (r.status === 401) throw new Error("read token rejected");
      if (r.status === 404) throw new Error("mission bridge not configured on this host");
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }

  function connect() {
    state.token = $("mx-token").value.trim();
    state.tenant = $("mx-tenant").value.trim();
    if (!state.tenant) { status("tenant is required", true); return; }
    try {
      sessionStorage.setItem("cainx.token", state.token);
      sessionStorage.setItem("cainx.tenant", state.tenant);
    } catch (e) { /* sessionStorage may be disabled */ }
    status("connecting…");
    api("/api/missions").then(function (d) {
      status("connected: " + d.missions.length + " mission(s)");
      renderMissions(d.projections || []);
    }).catch(function (e) { status(e.message, true); });
  }

  function renderMissions(list) {
    var box = $("mx-missions");
    box.innerHTML = "";
    if (!list.length) { box.innerHTML = '<p class="mx-muted">No missions for this tenant.</p>'; return; }
    list.forEach(function (p) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "mx-card"; b.setAttribute("data-mission", p.mission_id);
      b.innerHTML = "<h3>" + esc(p.mission_id) + "</h3>" +
        "<p>" + esc(p.objective || "(no objective recorded)") + "</p>" +
        "<p>status: <b>" + esc(p.status) + "</b> · " + Math.round((p.completion_pct || 0) * 100) + "% milestones</p>" +
        "<p>" + esc((p.counts && p.counts.events) || 0) + " events · " +
        esc((p.counts && p.counts.verification) || 0) + " verifications</p>";
      b.addEventListener("click", function () { openMission(p.mission_id); });
      box.appendChild(b);
    });
  }

  function metric(label, value) {
    return '<div class="mx-metric"><b>' + esc(value) + '</b><span>' + esc(label) + "</span></div>";
  }
  function openMission(id) {
    state.mission = id; state.offset = 0;
    $("mx-detail").hidden = false; $("mx-title").textContent = id;
    $("mx-timeline").innerHTML = ""; $("mx-timeline-status").textContent = "loading…";
    refresh();
    startPolling();
    $("mx-detail").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function refresh() {
    if (!state.mission) return;
    api("/api/missions/" + encodeURIComponent(state.mission)).then(function (p) {
      if (p.demo) $("mx-demo").hidden = false;
      $("mx-objective").textContent = p.objective || "";
      var c = p.counts || {};
      var cost = 0; Object.keys(p.costs || {}).forEach(function (k) { cost += Number(p.costs[k] || 0); });
      var lastCheckpoint = "";
      $("mx-cards").innerHTML =
        metric("status", p.status) +
        metric("milestones", Math.round((p.completion_pct || 0) * 100) + "%") +
        metric("elapsed", fmtDuration(p.elapsed_seconds)) +
        metric("events", c.events || 0) +
        metric("checkpoints", c.checkpoints || 0) +
        metric("recoveries", c.recoveries || 0) +
        metric("verifications", c.verification || 0) +
        metric("cost", cost ? cost.toFixed(4) : "0");
      renderFleet(p);
      renderAgents(p);
      renderMilestones(p);
      renderPlan(p);
      renderGovernance(p);
      renderRecovery(p);
      renderDeliverables(p);
      $("mx-authority").textContent = JSON.stringify({ authority: p.authority || {}, chain: p.chain || {}}, null, 2);
    }).catch(function (e) {
      $("mx-timeline-status").textContent = e.message;
      scheduleReconnect();
    });
  }
  function renderFleet(p) {
    var f = p.fleet || {};
    var workers = p.workers || [];
    $("mx-fleet").innerHTML =
      metric("registered", f.registered != null ? f.registered : workers.length) +
      metric("active", f.alive != null ? f.alive : "—") +
      metric("idle", f.idle != null ? f.idle : "—") +
      metric("failed", f.dead != null ? f.dead : "—") +
      metric("completed tasks", f.completed != null ? f.completed : "—");
    var ul = $("mx-providers"); ul.innerHTML = "";
    var rows = (p.providers || []).map(function (x) {
      return (x.provider || "provider") + " · " + (x.model || "") + " · " + (x.execution_class || "UNKNOWN") +
        " · req " + (x.request_id || "—");
    });
    if (!rows.length) rows.push("No provider execution records.");
    rows.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; ul.appendChild(li); });
  }
  function renderAgents(p) {
    var tb = $("mx-agents"); tb.innerHTML = "";
    (p.agents || []).forEach(function (a) {
      var g = a.grant || {};
      var caps = (g.capabilities || []).join(", ") || "—";
      var tr = document.createElement("tr");
      tr.innerHTML = "<td>" + esc(a.worker_id || a.agent_id) + "</td><td>" + esc(a.role || "") +
        "</td><td>" + esc(a.status || "") + "</td><td>" + esc(caps) + "</td>";
      tb.appendChild(tr);
    });
    if (!(p.agents || []).length) tb.innerHTML = '<tr><td colspan="4" class="mx-muted">No specialist agents recorded.</td></tr>';
  }
  function renderMilestones(p) {
    var m = p.milestones || { completed: [], pending: [], blocked: [] };
    $("mx-milestones").innerHTML = ["completed", "pending", "blocked"].map(function (k) {
      var items = (m[k] || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") ||
        '<li class="mx-muted">none</li>';
      return '<div class="mx-mile"><h4>' + k + "</h4><ul>" + items + "</ul></div>";
    }).join("");
  }
  function renderPlan(p) {
    var el = $("mx-plan");
    if (!p.plan || !Object.keys(p.plan).length) { el.hidden = true; return; }
    el.hidden = false;
    el.textContent = JSON.stringify(p.plan, null, 2);
  }
  function renderGovernance(p) {
    var ul = $("mx-governance"); ul.innerHTML = "";
    var rows = (p.verification || []).map(function (v) {
      return "VERIFIED · " + esc(v.criterion || "") + " · " + esc(v.verification_status || "");
    });
    (p.risks || []).forEach(function (r) {
      rows.push("RISK · " + esc(r.action || "") + " · tier " + esc(r.tier) + " · " + esc(r.outcome));
    });
    if (p.authority && Object.keys(p.authority).length) {
      rows.unshift("AUTHORITY · " + esc(p.authority.decision || p.authority.state || "recorded"));
    }
    if (!rows.length) rows.push("No governance events recorded.");
    rows.slice(0, 20).forEach(function (t) {
      var li = document.createElement("li"); li.textContent = t; ul.appendChild(li);
    });
  }
  function renderRecovery(p) {
    var ul = $("mx-recovery"); ul.innerHTML = "";
    var rows = [];
    (p.receipts || []).forEach(function (r) { rows.push("RECEIPT · " + (r.kind || "") + " · " + (r.digest || "").slice(0, 20)); });
    if (!rows.length) rows.push("No recovery or receipt events in the projection.");
    rows.slice(0, 20).forEach(function (t) { var li = document.createElement("li"); li.textContent = t; ul.appendChild(li); });
  }
  function renderDeliverables(p) {
    var ul = $("mx-deliverables"); ul.innerHTML = "";
    var rows = (p.deliverables || []).map(function (d) {
      return (d.name || "deliverable") + " · sha256 " + String(d.sha256 || "").slice(0, 24);
    });
    if (!rows.length) rows.push("No deliverables recorded yet.");
    rows.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; ul.appendChild(li); });
  }

  function loadEvents(reset) {
    if (!state.mission) return;
    if (reset) { state.offset = 0; $("mx-timeline").innerHTML = ""; }
    var f = $("mx-filters"), q = new URLSearchParams();
    ["q", "type", "class", "severity", "agent", "capability", "verification"].forEach(function (k) {
      var v = (f.elements[k] && f.elements[k].value || "").trim();
      if (v) q.set(k, v);
    });
    q.set("limit", String(state.limit)); q.set("offset", String(state.offset));
    $("mx-timeline-status").textContent = "loading events…";
    api("/api/missions/" + encodeURIComponent(state.mission) + "/events?" + q.toString()).then(function (d) {
      state.total = d.total;
      var tb = $("mx-timeline");
      (d.events || []).forEach(function (e) {
        var tr = document.createElement("tr");
        tr.innerHTML = "<td>" + esc(fmtTime(e.at)) + "</td><td>" + esc(e.type) + "</td>" +
          '<td><span class="badge b-' + esc(e.cls) + '">' + esc(e.cls) + "</span></td>" +
          "<td>" + esc(e.actor) + "</td><td>" + esc(e.subject) + "</td><td>" + evidenceCell(e) + "</td>";
        tb.appendChild(tr);
      });
      state.offset += (d.events || []).length;
      $("mx-more").hidden = state.offset >= state.total;
      $("mx-timeline-status").textContent = d.total + " event(s); showing " + state.offset;
    }).catch(function (e) { $("mx-timeline-status").textContent = e.message; scheduleReconnect(); });
  }
  function evidenceCell(e) {
    var d = e.data || {};
    if (d.bundle_path && String(d.bundle_path).indexOf("/evidence/") === 0) {
      return '<a href="' + esc(d.bundle_path) + '" rel="noopener">bundle</a>';
    }
    if (d.digest) return "<code>" + esc(String(d.digest).slice(0, 24)) + "…</code>";
    if (d.checkpoint_digest) return "<code>" + esc(String(d.checkpoint_digest).slice(0, 24)) + "…</code>";
    if (d.decision_id) return "<code>" + esc(d.decision_id) + "</code>";
    if (d.sha256) return "<code>" + esc(String(d.sha256).slice(0, 24)) + "…</code>";
    if (d.verification_status) return esc(d.verification_status);
    return '<span class="mx-muted">—</span>';
  }

  function startPolling() {
    stopPolling();
    if (!$("mx-live").checked) return;
    state.timer = window.setInterval(function () {
      if (document.hidden) return;
      refresh();
      loadEvents(true);
    }, 5000);
  }
  function stopPolling() { if (state.timer) { window.clearInterval(state.timer); state.timer = null; } }
  function scheduleReconnect() {
    stopPolling();
    state.backoff = Math.min(30000, state.backoff * 2);
    window.setTimeout(function () { if (state.mission) { refresh(); loadEvents(true); startPolling(); } }, state.backoff);
  }

  document.addEventListener("DOMContentLoaded", function () {
    try {
      state.token = sessionStorage.getItem("cainx.token") || "";
      state.tenant = sessionStorage.getItem("cainx.tenant") || "";
    } catch (e) { /* ignore */ }
    if (state.token) $("mx-token").value = state.token;
    if (state.tenant) $("mx-tenant").value = state.tenant;
    $("mx-connect").addEventListener("click", connect);
    $("mx-filters").addEventListener("submit", function (ev) { ev.preventDefault(); loadEvents(true); });
    $("mx-more").addEventListener("click", function () { loadEvents(false); });
    $("mx-live").addEventListener("change", function () { if (this.checked) startPolling(); else stopPolling(); });
  });
})();
