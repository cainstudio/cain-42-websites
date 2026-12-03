/* Work Station deck: AI AGENTS 24/7 (LinkedIn, X, Facebook Page, Hugging Face, Reddit + spawned agents).
   Public view: agent status lights and counts only (/workstation/promo/summary).
   Operator view (operator key): the approval queue, live activity, inbound comments, spawn and control.
   Nothing is published unless the operator approves it here. */
(function () {
  "use strict";
  var root = document.querySelector('[data-deck="promo"]');
  if (!root) return;
  var KEY_KEY = "cain.operator.key";
  var API = "/workstation/promo";
  var ICON = { linkedin: "linkedin", x: "x", facebook: "facebook", huggingface: "huggingface", reddit: "reddit" };
  var LABEL = { linkedin: "LinkedIn", x: "X", facebook: "Facebook Page", huggingface: "Hugging Face", reddit: "Reddit", sales: "Sales", firme: "FIRME AI CORPORATION" };
  var filter = "DRAFT", timer = null, busy = false, last = null;

  function $(s) { return root.querySelector(s); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function ago(ts) {
    if (!ts) return "never";
    var s = Math.max(0, Math.round(Date.now() / 1000 - ts));
    return s < 60 ? s + "s ago" : s < 3600 ? Math.round(s / 60) + "m ago" : s < 86400 ? Math.round(s / 3600) + "h ago" : Math.round(s / 86400) + "d ago";
  }
  function key() {
    try { return sessionStorage.getItem(KEY_KEY) || localStorage.getItem(KEY_KEY) || ""; } catch (e) { return ""; }
  }
  function setKey(k) { try { localStorage.setItem(KEY_KEY, k); } catch (e) {} }
  function icon(p) { return ICON[p] ? '<i class="cpa-ico" style="--icon:url(\'/workstation-icons/' + ICON[p] + '.svg\')"></i>' : (p === "sales" ? "💼" : p === "firme" ? "🏢" : "⚙"); }
  function toast(msg, bad) {
    var t = $(".cpa-toast"); t.textContent = msg; t.className = "cpa-toast show" + (bad ? " bad" : "");
    clearTimeout(t._t); t._t = setTimeout(function () { t.className = "cpa-toast"; }, 2600);
  }
  function call(method, path, body) {
    return fetch(API + path, {
      method: method, cache: "no-store",
      headers: { "Content-Type": "application/json", "x-operator-key": key() },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var d = j.detail || {}; throw new Error(d.detail || d.error || ("HTTP " + r.status)); }
        return j;
      });
    });
  }

  function renderAgents(agents, stopped) {
    $("[data-pa='agents']").innerHTML = agents.map(function (a) {
      var state = stopped ? "stopped" : (!a.alive ? "idle" : a.mode === "live" ? "live" : "dry");
      var label = stopped ? "STOPPED" : !a.alive ? "NOT RUNNING" : a.mode === "live" ? "LIVE" : "DRY-RUN";
      return '<div class="cpa-agent cpa-' + state + '">' + icon(a.platform) +
        '<div><b>' + esc(LABEL[a.platform]) + '</b><span class="cpa-light"><i></i>' + label + '</span>' +
        '<small>last cycle ' + ago(a.last_tick) + '</small>' +
        (a.note ? '<small class="cpa-warn">' + esc(a.note) + '</small>' : "") +
        (a.error ? '<small class="cpa-err">' + esc(a.error) + '</small>' : "") +
        (a.caps && a.caps.max_posts_per_day != null ? '<small>caps: ' + a.caps.max_posts_per_day + ' posts/day · ' + a.caps.max_replies_per_day + ' replies/day</small>' : "") +
        '</div></div>';
    }).join("");
  }

  function renderStats(counts, crew) {
    var t = { DRAFT: 0, APPROVED: 0, POSTED: 0, FAILED: 0 };
    Object.keys(counts || {}).forEach(function (p) { Object.keys(counts[p]).forEach(function (s) { t[s] = (t[s] || 0) + counts[p][s]; }); });
    var c = crew || { total: 0, running: 0 };
    $("[data-pa='stats']").innerHTML = [["Waiting for you", t.DRAFT], ["Approved, queued", t.APPROVED], ["Published", t.POSTED],
      ["Failed", t.FAILED], ["Spawned agents", c.total], ["Agents running", c.running]].map(function (x) {
      return '<div class="cpa-stat"><b>' + x[1] + '</b><span>' + x[0] + '</span></div>';
    }).join("");
  }

  function itemCard(i) {
    var m = i.meta || {};
    var head = icon(i.platform) + '<b>' + esc(LABEL[i.platform]) + '</b> · ' + esc(i.kind) + ' #' + i.id +
      (m.product ? ' · ' + esc(m.product) : "") + (m.agent ? ' · by ' + esc(m.agent) : "") +
      (m.drafted_by ? ' · ' + esc(m.drafted_by) : "") + ' <span class="cpa-st cpa-st-' + i.status + '">' + i.status + '</span>';
    var ctx = m.inbound_text ? '<div class="cpa-ctx"><small>' + esc(m.author || "someone") + ' wrote:</small>' + esc(m.inbound_text.slice(0, 600)) + '</div>' : "";
    var title = m.title ? '<div class="cpa-title">Title: ' + esc(m.title) + '</div>' : "";
    var own = (m.own_comments || []).length ? '<details><summary>+ ' + m.own_comments.length + ' comment(s) posted right after it</summary>' +
      m.own_comments.map(function (c) { return '<pre>' + esc(c) + '</pre>'; }).join("") + '</details>' : "";
    var sr = (i.platform === "reddit" && i.kind === "post") ? '<label class="cpa-sr">subreddit r/<input data-sr value="' + esc(m.subreddit || "") + '" placeholder="from your allowlist"></label>' : "";
    var err = i.error ? '<div class="cpa-err">' + esc(i.error) + '</div>' : "";
    var btns = i.status === "DRAFT" ? '<button data-act="approve" class="cpa-go">✓ APPROVE</button><button data-act="edit">✎ EDIT</button><button data-act="reject" class="cpa-no">✕ REJECT</button>'
      : i.status === "APPROVED" ? '<button data-act="reject" class="cpa-no">✕ CANCEL</button><span class="cpa-small">publishes at the next free slot' + (m.dry_logged ? " (dry-run: not sent)" : "") + '</span>'
      : i.status === "FAILED" ? '<button data-act="retry" class="cpa-go">↻ RETRY</button><button data-act="reject" class="cpa-no">✕ DROP</button>'
      : i.status === "POSTED" ? '<span class="cpa-small">published ' + ago(i.posted_at) + ' · id ' + esc(i.remote_id) + '</span>' : "";
    return '<article class="cpa-item" data-id="' + i.id + '"><header>' + head + '</header>' + ctx + title +
      '<pre class="cpa-text">' + esc(i.text) + '</pre>' + own + sr + err + '<footer>' + btns + '</footer></article>';
  }

  function renderQueue(d) {
    var list = filter === "POSTED" ? d.posted : d.queue.filter(function (i) { return i.status === filter; });
    $("[data-pa='queue']").innerHTML = list.length ? list.slice(0, 120).map(itemCard).join("") :
      '<p class="cpa-small">Nothing here. ' + (filter === "DRAFT" ? "Press LOAD POSTS, or spawn writer agents." : "") + '</p>';
    root.querySelectorAll("[data-filter]").forEach(function (b) {
      var n = b.getAttribute("data-filter") === "POSTED" ? d.posted.length : d.queue.filter(function (i) { return i.status === b.getAttribute("data-filter"); }).length;
      b.querySelector("span").textContent = n; b.setAttribute("aria-pressed", b.getAttribute("data-filter") === filter);
    });
  }

  function renderCrew(d) {
    var crew = d.crew || [];
    $("[data-pa='crew']").innerHTML = crew.length ? '<table class="cpa-crew"><thead><tr><th></th><th>Agent</th><th>Role</th><th>Focus</th><th>Status</th><th>Last run</th><th>Drafts</th><th>Last result</th><th></th></tr></thead><tbody>' +
      crew.slice().reverse().slice(0, 300).map(function (a) {
        return '<tr data-cid="' + a.id + '"><td>' + icon(a.platform) + '</td><td>' + esc(a.name) + '</td><td>' + esc(a.role) + '</td><td>' +
          esc(d.products[a.product] || (a.keywords || []).join(", ") || "all") + '</td><td><span class="cpa-light cpa-' + (a.status === "running" ? "live" : "idle") + '"><i></i>' + a.status +
          '</span></td><td>' + ago(a.last_run) + '</td><td>' + a.drafts + '</td><td class="cpa-small">' + esc(a.last_result || "") + '</td><td class="cpa-row-btns">' +
          (a.status === "running" ? '<button data-crew="pause">❚❚</button>' : '<button data-crew="resume">▶</button>') +
          '<button data-crew="run" title="run now">⚡</button><button data-crew="remove" title="remove">🗑</button></td></tr>';
      }).join("") + '</tbody></table>' : '<p class="cpa-small">No spawned agents yet. Use the form above.</p>';
  }

  function renderFeed(d) {
    $("[data-pa='log']").innerHTML = d.log.slice(0, 80).map(function (l) {
      return '<li><time>' + new Date(l.ts * 1000).toISOString().slice(11, 19) + 'Z</time> ' + (l.platform ? icon(l.platform) : "⚙") + ' ' + esc(l.event) + '</li>';
    }).join("") || '<li class="cpa-small">No activity yet.</li>';
    $("[data-pa='inbound']").innerHTML = d.inbound.slice(0, 40).map(function (r) {
      return '<li>' + icon(r.platform) + ' <b>' + esc(r.author || "?") + '</b> ' + esc((r.text || "").slice(0, 220)) + ' <small>' + ago(r.seen_at) + '</small></li>';
    }).join("") || '<li class="cpa-small">No comments or mentions seen yet.</li>';
  }

  function renderGate(g) {
    if (!g) return;
    var b = g.by_decision || {};
    $("[data-pa='gatestats']").innerHTML = [["Agents asked today", g.agents_asking], ["Allowed", b.ALLOW || 0], ["Denied", b.DENY || 0], ["Signed receipts, all time", g.all_time_receipts]]
      .map(function (x) { return '<div class="cpa-stat"><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join("");
    $("[data-pa='gatelog']").innerHTML = (g.recent || []).map(function (r) {
      return '<li><time>' + esc(r.at.slice(11, 19)) + 'Z</time> <b style="color:' + (r.decision === "ALLOW" ? "var(--pa-green)" : "var(--pa-red)") + '">' + r.decision + '</b> ' +
        esc(r.agent) + ' → ' + esc(r.action) + ' <small>' + esc(r.reason) + '</small></li>';
    }).join("") || '<li class="cpa-small">No decisions yet. Agents ask the gate on their next cycle.</li>';
  }

  function render(d) {
    last = d;
    renderGate(d.gate);
    renderAgents(d.agents, d.stopped);
    renderStats(d.counts, { total: d.crew.length, running: d.crew.filter(function (c) { return c.status === "running"; }).length });
    renderQueue(d); renderCrew(d); renderFeed(d);
    var sel = $("[data-spawn='product']");
    if (sel.options.length <= 1) Object.keys(d.products).forEach(function (k) { var o = document.createElement("option"); o.value = k; o.textContent = d.products[k]; sel.appendChild(o); });
    $("[data-pa='stopbtn']").textContent = d.stopped ? "▶ START PUBLISHING" : "■ STOP ALL PUBLISHING";
    $("[data-pa='stopbtn']").className = d.stopped ? "cpa-btn cpa-go" : "cpa-btn cpa-stop";
    $("[data-pa='live']").textContent = (d.stopped ? "STOPPED" : "WATCHING") + " · updated " + new Date().toISOString().slice(11, 19) + "Z";
  }

  function load() {
    if (busy) return;
    if (!key()) {
      root.classList.add("cpa-locked");
      fetch(API + "/summary", { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (s) {
        renderAgents(s.agents.map(function (a) { return { platform: a.platform, mode: a.mode, alive: a.alive, last_tick: null }; }), s.stopped);
        renderStats(s.counts, s.crew);
        $("[data-pa='live']").textContent = "PUBLIC VIEW · enter the operator key to control the agents";
      }).catch(function (e) {
        $("[data-pa='live']").textContent = String(e.message) === "404" ? "AGENT API NOT DEPLOYED YET (next gateway deploy)" : "OFFLINE";
      });
      return;
    }
    root.classList.remove("cpa-locked");
    call("GET", "/state").then(render).catch(function (e) {
      $("[data-pa='live']").textContent = "ERROR: " + e.message;
      if (/OPERATOR_KEY|INVALID/.test(e.message)) root.classList.add("cpa-locked");
    });
  }

  function act(path, body, msg) {
    busy = true;
    return call("POST", path, body).then(function (j) { busy = false; if (msg) toast(typeof msg === "function" ? msg(j) : msg); load(); return j; })
      .catch(function (e) { busy = false; toast(e.message, true); });
  }

  root.addEventListener("click", function (ev) {
    var b = ev.target.closest("button"); if (!b) return;
    var item = b.closest("[data-id]"), row = b.closest("[data-cid]");
    if (b.hasAttribute("data-act") && item) {
      var id = +item.getAttribute("data-id"), a = b.getAttribute("data-act"), body = { id: id, action: a };
      var sr = item.querySelector("[data-sr]"); if (sr && sr.value.trim()) body.subreddit = sr.value.trim().replace(/^r\//, "");
      if (a === "edit") {
        var pre = item.querySelector(".cpa-text");
        if (!pre.isContentEditable) { pre.contentEditable = "true"; pre.focus(); b.textContent = "💾 SAVE"; return; }
        body.text = pre.innerText;
      }
      act("/action", body, a === "approve" ? "Approved: it publishes at the next free slot" : a === "edit" ? "Saved as a draft" : "Done");
    } else if (b.hasAttribute("data-crew") && row) {
      act("/crew", { ids: [+row.getAttribute("data-cid")], action: b.getAttribute("data-crew") }, "Agent " + b.getAttribute("data-crew"));
    } else if (b.hasAttribute("data-filter")) {
      filter = b.getAttribute("data-filter"); if (last) renderQueue(last);
    } else if (b.matches("[data-pa='stopbtn']")) {
      act(last && last.stopped ? "/start" : "/stop", null, last && last.stopped ? "Publishing allowed" : "All publishing stopped");
    } else if (b.matches("[data-pa='seed']")) {
      act("/seed", null, function (j) { return j.new_drafts.length + " new draft(s) loaded"; });
    } else if (b.matches("[data-pa='gateexport']")) {
      act("/gate/export", null, function (j) { return "Exported " + j.summary.receipts_in_file + " receipts to " + j.folder; });
    } else if (b.matches("[data-pa='tick']")) {
      act("/tick", null, "Ran one cycle for every agent");
    } else if (b.matches("[data-pa='approveall']")) {
      var ids = (last ? last.queue : []).filter(function (i) { return i.status === "DRAFT" && !(i.platform === "reddit" && i.kind === "post"); }).map(function (i) { return i.id; });
      if (!ids.length || !confirm("Approve " + ids.length + " draft(s)? Read them first: each one goes out under your name.")) return;
      busy = true;
      ids.reduce(function (p, id) { return p.then(function () { return call("POST", "/action", { id: id, action: "approve" }); }); }, Promise.resolve())
        .then(function () { busy = false; toast(ids.length + " approved"); load(); }, function (e) { busy = false; toast(e.message, true); load(); });
    } else if (b.matches("[data-pa='crewbulk']")) {
      var acts = b.getAttribute("data-bulk"), all = (last ? last.crew : []).map(function (c) { return c.id; });
      if (!all.length) return;
      if (acts === "remove" && !confirm("Remove all " + all.length + " spawned agents?")) return;
      act("/crew", { ids: all, action: acts }, all.length + " agent(s): " + acts);
    } else if (b.matches("[data-pa='spawn']")) {
      var f = root.querySelector("[data-pa='spawnform']");
      var body2 = { platform: f.platform.value, role: f.role.value, product: f.product.value, count: +f.count.value || 1,
        keywords: f.keywords.value.split(",").map(function (s) { return s.trim(); }).filter(Boolean) };
      act("/spawn", body2, function (j) { return "Spawned " + j.spawned.length + " agent(s). Crew size: " + j.crew_size; });
    } else if (b.matches("[data-pa='paste']")) {
      var g = root.querySelector("[data-pa='pasteform']");
      act("/paste", { platform: g.platform.value, text: g.text.value, author: g.author.value, reply_target: g.target.value },
        function (j) { g.text.value = ""; return j.skipped ? "Skipped: " + j.skipped : "Reply draft #" + j.id + " is waiting for approval"; });
    } else if (b.matches("[data-pa='key']")) {
      var k = prompt("Operator key"); if (k) { setKey(k.trim()); load(); }
    }
  });
  root.addEventListener("change", function (ev) {
    if (ev.target.name === "role") {
      var f = root.querySelector("[data-pa='spawnform']"), r = ev.target.value;
      root.querySelector("[data-pa='kw']").hidden = r !== "listener";
      if (r === "listener") f.platform.value = "reddit";
      if (r === "lead-scout") f.platform.value = "sales";
      if (r === "writer" && (f.platform.value === "sales")) f.platform.value = "linkedin";
    }
  });

  function start() { load(); clearInterval(timer); timer = setInterval(function () { if (!document.hidden && root.offsetParent !== null) load(); }, 8000); }
  document.querySelectorAll('[data-deck-btn="promo"]').forEach(function (b) { b.addEventListener("click", function () { setTimeout(load, 50); }); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
