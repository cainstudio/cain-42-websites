/* leads-desk.js — the private 50-scout lead queue in the CAIN-42 Work Station.
   The operator key stays in this browser; every request that reads contacts sends
   it in X-Operator-Key. Nothing here sends email. */
(function () {
  "use strict";
  var root = document.getElementById("ld-app");
  if (!root) return;
  var API = "/workstation/cockpit";
  var KEYNAME = "cain_operator_key";
  var state = { key: "", fleet: null, desk: null, sel: null, filter: "all" };
  try { state.key = localStorage.getItem(KEYNAME) || ""; } catch (e) {}

  root.innerHTML =
    '<div class="ld-key">' +
      '<input id="ld-key" type="password" autocomplete="off" placeholder="Operator key — stored only in this browser">' +
      '<button class="ld-btn" id="ld-save" type="button">Save key</button>' +
      '<button class="ld-btn primary" id="ld-run" type="button">Run the fleet now</button>' +
      '<span class="ld-msg" id="ld-msg"></span>' +
    '</div>' +
    '<div class="ld-bar"><div class="ld-stats" id="ld-stats"></div><div id="ld-filter"></div></div>' +
    '<div class="ld-grid">' +
      '<div class="ld-card" id="ld-work"></div>' +
      '<div class="ld-card"><h3>Queue <span id="ld-qcount" style="color:#7c86a6;font-size:12px;font-weight:400"></span></h3>' +
      '<div class="ld-queue" id="ld-queue"></div></div>' +
    '</div>' +
    '<details class="ld-card" id="ld-scouts" style="margin-top:12px"><summary style="cursor:pointer;color:#8b94ad;font:700 12px/1.4 ui-monospace,Menlo,monospace">The 50 scouts and their last run</summary><div id="ld-scoutlist" class="ld-empty"></div></details>';

  function $(s) { return root.querySelector(s); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined && x !== null) e.textContent = String(x); return e; }
  function money(n) { return "$" + Number(n || 0).toLocaleString(); }
  function when(s) { if (!s) return "—"; try { return new Date(s).toLocaleString(); } catch (e) { return s; } }
  function msg(t, kind) { var m = $("#ld-msg"); m.className = "ld-msg" + (kind ? " " + kind : ""); m.textContent = t; }
  function copy(text) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { msg("Copied.", "ok"); }, function () { msg("Copy failed.", "err"); });
    else { var t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); msg("Copied.", "ok"); } catch (e) { msg("Copy failed.", "err"); } t.remove(); }
  }
  function api(path, opts) {
    opts = opts || {};
    var headers = opts.headers || {};
    if (state.key) headers["X-Operator-Key"] = state.key;
    if (opts.body) headers["content-type"] = "application/json";
    return fetch(API + path, { method: opts.method || "GET", headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined, credentials: "omit" })
      .then(function (r) { return r.text().then(function (t) {
        var d; try { d = JSON.parse(t); } catch (e) { d = { raw: t.slice(0, 300) }; }
        return { ok: r.ok, status: r.status, body: d };
      }); });
  }

  function drawFleet() {
    var f = state.fleet || {};
    var box = $("#ld-stats"); box.textContent = "";
    function stat(k, v) { var d = el("div", "ld-stat"); d.appendChild(document.createTextNode(k)); d.appendChild(el("b", null, v)); box.appendChild(d); }
    stat("SCOUTS", (f.scouts || 50) + " · hourly");
    stat("LAST RUN", f.at ? when(f.at) : "not yet");
    stat("ADDED", String(f.added || 0));
    stat("CANDIDATES", String(f.candidates || 0));
    stat("SCOUT ERRORS", String(f.errors || 0));
    if (f.totals) {
      stat("LEADS", String(f.totals.leads || 0));
      stat("SOURCED", String((f.totals.by_stage || {}).sourced || 0));
      stat("DRAFTED", String((f.totals.by_stage || {}).drafted || 0));
    }
    var list = $("#ld-scoutlist"); list.textContent = "";
    (f.per_scout || []).forEach(function (s) {
      var row = el("div", "ld-row");
      row.appendChild(el("span", "ld-s", s.found ? String(s.found) : "0"));
      var mid = el("span"); mid.appendChild(el("span", "ld-co", s.name)); mid.appendChild(el("span", "ld-sub", s.error ? "error: " + s.error : "ok")); row.appendChild(mid);
      row.appendChild(el("span", "ld-stage", s.id));
      list.appendChild(row);
    });
  }

  function products() { return (state.desk && state.desk.products) || {}; }
  function drawFilter() {
    var box = $("#ld-filter"); box.textContent = "";
    var tabs = [["all", "All"]];
    Object.keys(products()).forEach(function (k) { tabs.push([k, products()[k].name.replace("MCP / Agent Tool Review", "MCP Review") + " (" + products()[k].count + ")"]); });
    tabs.forEach(function (t) {
      var b = el("button", "ld-btn" + (state.filter === t[0] ? " primary" : " ghost"), t[1]);
      b.type = "button";
      b.addEventListener("click", function () { state.filter = t[0]; drawFilter(); drawQueue(); });
      box.appendChild(b);
    });
  }

  function rows() {
    var q = (state.desk && state.desk.queue) || [];
    return state.filter === "all" ? q : q.filter(function (l) { return l.product === state.filter; });
  }
  function drawQueue() {
    var box = $("#ld-queue"); box.textContent = "";
    var q = rows();
    $("#ld-qcount").textContent = "· " + q.length + " shown";
    if (!q.length) { box.appendChild(el("div", "ld-empty", state.key ? "No leads in this view yet. Run the fleet or switch the product on a lead." : "Enter the operator key to open the private queue.")); return; }
    q.slice(0, 80).forEach(function (l) {
      var row = el("div", "ld-row" + (state.sel && state.sel.id === l.id ? " on" : ""));
      row.appendChild(el("span", "ld-s", String(l.score || 0)));
      var mid = el("span");
      mid.appendChild(el("span", "ld-co", l.company || "(no company)"));
      mid.appendChild(el("span", "ld-sub", (l.band || "") + " · " + (products()[l.product] ? products()[l.product].name : l.product) + " · " + (l.source || "")));
      row.appendChild(mid);
      row.appendChild(el("span", "ld-stage", l.stage || ""));
      row.addEventListener("click", function () { state.sel = l; drawWork(); drawQueue(); });
      box.appendChild(row);
    });
  }

  function tag(text, cls) { return el("span", "ld-tag" + (cls ? " " + cls : ""), text); }

  function drawWork() {
    var box = $("#ld-work"); box.textContent = "";
    var l = state.sel || (state.desk && state.desk.next);
    if (!l) {
      box.appendChild(el("h3", null, "Work the queue"));
      box.appendChild(el("div", "ld-empty", state.key ? "No lead selected yet. Run the fleet or pick one from the queue." : "Enter the operator key to load the private queue."));
      return;
    }
    state.sel = l;
    box.appendChild(el("h3", null, "Work this lead"));
    box.appendChild(el("div", "ld-company", l.company || "(no company)"));
    var meta = el("div", "ld-meta");
    meta.appendChild(tag("SCORE " + (l.score || 0), l.band === "HOT" ? "hot" : "warm"));
    meta.appendChild(tag(l.band || ""));
    meta.appendChild(tag((products()[l.product] ? products()[l.product].name : l.product) + " · " + money(l.amount_usd)));
    meta.appendChild(tag("STAGE " + (l.stage || "")));
    meta.appendChild(tag(l.source || ""));
    box.appendChild(meta);
    box.appendChild(el("p", "ld-signal", l.signal || ""));
    if (l.url) {
      var a = el("a", null, "Open the source →"); a.href = l.url; a.target = "_blank"; a.rel = "noopener";
      a.style.font = "700 12px/1 ui-monospace,Menlo,monospace"; box.appendChild(a);
    }
    var acts = el("div", "ld-actions");
    function btn(t, cls, fn) { var b = el("button", "ld-btn" + (cls ? " " + cls : ""), t); b.type = "button"; b.addEventListener("click", fn); acts.appendChild(b); return b; }
    btn("Start working", "primary", function () { startLead(l.id); });
    btn("Mark contacted", "", function () { setStage(l.id, "sent"); });
    btn("Replied", "", function () { setStage(l.id, "replied"); });
    btn("Won", "", function () { setStage(l.id, "won"); });
    btn("Lost", "", function () { setStage(l.id, "lost"); });
    var pick = document.createElement("select"); pick.className = "ld-key";
    pick.style.cssText = "background:#05080f;border:1px solid #1e293b;border-radius:7px;color:#e6eefb;font:12px/1.4 ui-monospace,Menlo,monospace;padding:7px 9px";
    Object.keys(products()).forEach(function (k) {
      var o = document.createElement("option"); o.value = k; o.textContent = products()[k].name + " · " + money(products()[k].price);
      if (l.product === k) o.selected = true; pick.appendChild(o);
    });
    pick.addEventListener("change", function () { switchProduct(l.id, pick.value); });
    acts.appendChild(pick);
    box.appendChild(acts);

    var draft = (l.drafts || [])[l.drafts ? l.drafts.length - 1 : 0];
    if (draft && draft.body) {
      box.appendChild(el("h3", null, "Draft"));
      box.appendChild(el("div", "ld-draft", "Subject: " + draft.subject + "\n\n" + draft.body));
      var ca = el("div", "ld-actions");
      var cb = el("button", "ld-btn", "Copy draft"); cb.type = "button";
      cb.addEventListener("click", function () { copy("Subject: " + draft.subject + "\n\n" + draft.body); });
      ca.appendChild(cb); box.appendChild(ca);
    }
    box.appendChild(el("h3", null, "Notes"));
    var ta = document.createElement("textarea"); ta.className = "ld-note"; ta.placeholder = "What happened on this lead? (saved privately)"; box.appendChild(ta);
    var na = el("div", "ld-actions");
    var nb = el("button", "ld-btn", "Save note"); nb.type = "button"; nb.addEventListener("click", function () { saveNote(l.id, ta.value); ta.value = ""; });
    na.appendChild(nb); box.appendChild(na);
    if ((l.notes || []).length) {
      var list = el("div", "ld-empty");
      (l.notes || []).slice(-8).forEach(function (n) { list.appendChild(el("div", null, when(n.at) + " — " + n.text)); });
      box.appendChild(list);
    }
  }

  function selectNext() {
    var q = rows();
    var i = q.findIndex(function (l) { return state.sel && l.id === state.sel.id; });
    state.sel = q[(i + 1) % Math.max(1, q.length)] || null;
    drawWork(); drawQueue();
  }

  function startLead(id) {
    msg("Preparing the draft…");
    api("/leads/" + encodeURIComponent(id) + "/start", { method: "POST" }).then(function (r) {
      if (!r.ok) { msg((r.body && (r.body.detail && (r.body.detail.error || r.body.detail))) || "Could not start the lead.", "err"); return; }
      state.sel = r.body.lead; msg("Draft ready. Copy it and send it yourself.", "ok");
      loadDesk(false);
    });
  }
  function setStage(id, stage) {
    api("/stage", { method: "POST", body: { lead_id: id, stage: stage } }).then(function (r) {
      if (!r.ok) { msg("Could not set the stage.", "err"); return; }
      msg("Stage → " + stage, "ok"); state.sel = null; loadDesk(false);
    });
  }
  function saveNote(id, text) {
    if (!text.trim()) return;
    api("/leads/" + encodeURIComponent(id) + "/note", { method: "POST", body: { text: text.trim() } }).then(function (r) {
      if (!r.ok) { msg("Could not save the note.", "err"); return; }
      msg("Note saved.", "ok"); loadDesk(false);
    });
  }
  function switchProduct(id, product) {
    api("/leads/" + encodeURIComponent(id) + "/product", { method: "POST", body: { product: product } }).then(function (r) {
      if (!r.ok) { msg("Could not switch the product.", "err"); return; }
      msg("Product switched.", "ok"); loadDesk(false);
    });
  }
  function runFleet() {
    msg("Starting the 50 scouts…");
    api("/fleet/run", { method: "POST" }).then(function (r) {
      if (!r.ok) { msg((r.body && r.body.detail && r.body.detail.error) || "Could not start the fleet.", "err"); return; }
      msg("Fleet started. This takes about 15–30 s; the queue refreshes automatically.", "ok");
      setTimeout(loadFleet, 20000); setTimeout(function () { loadDesk(false); }, 25000);
    });
  }

  function loadFleet() {
    return api("/fleet").then(function (r) { if (r.ok) { state.fleet = r.body; drawFleet(); } });
  }
  function loadDesk(showError) {
    if (!state.key) { drawWork(); drawQueue(); return Promise.resolve(); }
    return api("/desk").then(function (r) {
      if (r.status === 401) { msg("Operator key rejected. Paste the key from artifacts/workstation/operator.key.", "err"); state.desk = null; drawWork(); drawQueue(); return; }
      if (!r.ok) { if (showError) msg("Could not load the desk: HTTP " + r.status, "err"); return; }
      state.desk = r.body;
      if (state.sel) state.sel = (r.body.queue || []).find(function (l) { return l.id === state.sel.id; }) || state.sel;
      drawFilter(); drawQueue(); drawWork();
    });
  }

  $("#ld-key").value = state.key;
  $("#ld-save").addEventListener("click", function () {
    state.key = $("#ld-key").value.trim();
    try { localStorage.setItem(KEYNAME, state.key); } catch (e) {}
    msg(state.key ? "Key saved in this browser." : "Key cleared.", state.key ? "ok" : "");
    loadDesk(true);
  });
  $("#ld-run").addEventListener("click", runFleet);

  loadFleet();
  loadDesk(false);
  setInterval(function () { if (!document.hidden) { loadFleet(); if (state.key) loadDesk(false); } }, 30000);
})();
