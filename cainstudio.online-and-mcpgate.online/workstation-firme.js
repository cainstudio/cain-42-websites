/* Work Station deck: FIRME AI CORPORATION office agents (grants, financing, corporate duties, sales scouting).
   Operator key required (same key as the rest of the Work Station). Agents never apply, file, borrow or send. */
(function () {
  "use strict";
  var root = document.querySelector('[data-deck="firme"]');
  if (!root) return;
  var KEY_KEY = "cain.operator.key", API = "/workstation/promo";
  var ofilter = "ACTIVE", last = null, busy = false;
  var STAGES = ["NEW", "SHORTLISTED", "DRAFTING", "SUBMITTED_BY_PERSON", "AWARDED", "DECLINED", "PASSED"];

  function $(s) { return root.querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function key() { try { return sessionStorage.getItem(KEY_KEY) || localStorage.getItem(KEY_KEY) || ""; } catch (e) { return ""; } }
  function ago(ts) { if (!ts) return "never"; var s = Math.round(Date.now() / 1000 - ts); return s < 3600 ? Math.max(0, Math.round(s / 60)) + "m ago" : s < 86400 ? Math.round(s / 3600) + "h ago" : Math.round(s / 86400) + "d ago"; }
  function days(d) { if (!d) return null; var p = d.split("/"); var t = p.length === 3 ? new Date(+p[2], +p[0] - 1, +p[1]) : new Date(d); return Math.ceil((t - new Date()) / 86400000); }
  function toast(m, bad) { var t = $(".cpa-toast"); t.textContent = m; t.className = "cpa-toast show" + (bad ? " bad" : ""); clearTimeout(t._t); t._t = setTimeout(function () { t.className = "cpa-toast"; }, 2600); }
  function call(method, path, body) {
    return fetch(API + path, { method: method, cache: "no-store", headers: { "Content-Type": "application/json", "x-operator-key": key() }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var d = j.detail || {}; throw new Error(d.detail || d.error || ("HTTP " + r.status)); } return j; }); });
  }

  function render(d) {
    last = d;
    var opps = d.opportunities, open = d.tasks.filter(function (t) { return !t.done; });
    var count = function (st) { return opps.filter(function (o) { return o.status === st; }).length; };
    $("[data-pf='stats']").innerHTML = [["Opportunities found", opps.length], ["Shortlisted", count("SHORTLISTED")], ["Drafting", count("DRAFTING")],
      ["Submitted (by a person)", count("SUBMITTED_BY_PERSON")], ["Awarded", count("AWARDED")], ["Corporate tasks open", open.length]]
      .map(function (x) { return '<div class="cpa-stat"><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join("");

    $("[data-pf='ofilters']").innerHTML = ["ACTIVE"].concat(STAGES).map(function (s) {
      var n = s === "ACTIVE" ? opps.filter(function (o) { return ["PASSED", "DECLINED"].indexOf(o.status) < 0; }).length : count(s);
      return '<button type="button" data-of="' + s + '" aria-pressed="' + (s === ofilter) + '">' + s.replace(/_/g, " ") + '<span>' + n + '</span></button>';
    }).join("");
    var list = opps.filter(function (o) { return ofilter === "ACTIVE" ? ["PASSED", "DECLINED"].indexOf(o.status) < 0 : o.status === ofilter; });
    $("[data-pf='opps']").innerHTML = list.slice(0, 150).map(function (o) {
      var dd = days(o.close_date);
      return '<article class="cpa-item" data-oid="' + o.id + '"><header><span class="cpf-score' + (o.fit_score < 2 ? " low" : "") + '">fit ' + o.fit_score + '</span> · <b>' + esc(o.title) + '</b>' +
        '<span class="cpa-st cpa-st-' + (o.status === "AWARDED" ? "POSTED" : o.status === "NEW" ? "DRAFT" : "APPROVED") + '">' + o.status.replace(/_/g, " ") + '</span></header>' +
        '<div class="cpa-small">' + esc(o.agency) + ' · ' + esc(o.number) + ' · ' + (o.close_date ? 'closes ' + esc(o.close_date) + (dd != null ? ' (' + (dd < 0 ? "closed" : dd + " days") + ')' : "") : "no close date listed") +
        ' · <a href="' + esc(o.url) + '" target="_blank" rel="noopener">official notice ↗</a></div>' +
        '<details><summary>why this score</summary><ul>' + o.fit_reasons.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + '</ul></details>' +
        '<footer>' + (o.status === "NEW" ? '<button data-os="SHORTLISTED" class="cpa-go">★ SHORTLIST</button><button data-os="PASSED" class="cpa-no">PASS</button>' : "") +
        (["SHORTLISTED", "DRAFTING"].indexOf(o.status) >= 0 ? '<button data-os="SUBMITTED_BY_PERSON" class="cpa-go">✓ I SUBMITTED IT</button><button data-os="PASSED" class="cpa-no">PASS</button>' : "") +
        (o.status === "SUBMITTED_BY_PERSON" ? '<button data-os="AWARDED" class="cpa-go">🏆 AWARDED</button><button data-os="DECLINED" class="cpa-no">DECLINED</button>' : "") +
        (["PASSED", "DECLINED"].indexOf(o.status) >= 0 ? '<button data-os="NEW">↺ REOPEN</button>' : "") + '</footer></article>';
    }).join("") || '<p class="cpa-small">No opportunities yet. Press 🔎 SEARCH GRANTS NOW or spawn a grant scout.</p>';

    $("[data-pf='apps']").innerHTML = d.applications.slice().reverse().map(function (a) {
      return '<article class="cpa-item"><header>📝 <b>' + esc(a.meta.title || "application") + '</b> · by ' + esc(a.meta.agent || "agent") + (a.meta.close_date ? ' · closes ' + esc(a.meta.close_date) : "") +
        '</header><details><summary>open the starter draft</summary><pre class="cpa-text">' + esc(a.text) + '</pre></details>' +
        '<footer><button data-copy="' + a.id + '">⧉ COPY</button></footer></article>';
    }).join("") || '<p class="cpa-small">Shortlist an opportunity and spawn a grant writer: the starter appears here.</p>';

    $("[data-pf='tasks']").innerHTML = d.tasks.map(function (t) {
      var dd = t.due ? days(t.due) : null;
      return '<li class="' + (t.done ? "done" : "") + '"><input type="checkbox" data-task="' + esc(t.title) + '"' + (t.done ? " checked" : "") + '><div><span class="cpf-area">' + esc(t.area) + '</span><b>' + esc(t.title) + '</b>' +
        (t.due ? '<small class="' + (dd != null && dd <= 30 && !t.done ? "cpf-due" : "") + '">due ' + esc(t.due) + (dd != null ? " (" + dd + " days)" : "") + '</small>' : "") +
        '<small>' + esc(t.why) + '</small>' + (t.link ? '<small><a href="' + esc(t.link.indexOf("http") === 0 ? t.link : "#") + '" target="_blank" rel="noopener">' + esc(t.link) + '</a></small>' : "") + '</div></li>';
    }).join("");

    $("[data-pf='crew']").innerHTML = d.crew.length ? '<table class="cpa-crew"><thead><tr><th>Agent</th><th>Status</th><th>Last run</th><th>Result</th><th></th></tr></thead><tbody>' +
      d.crew.slice().reverse().map(function (a) {
        return '<tr data-cid="' + a.id + '"><td>' + esc(a.name) + '</td><td><span class="cpa-light cpa-' + (a.status === "running" ? "live" : "idle") + '"><i></i>' + a.status + '</span></td><td>' + ago(a.last_run) +
          '</td><td class="cpa-small">' + esc(a.last_result || "") + '</td><td class="cpa-row-btns">' + (a.status === "running" ? '<button data-crew="pause">❚❚</button>' : '<button data-crew="resume">▶</button>') +
          '<button data-crew="run" title="run now">⚡</button><button data-crew="remove" title="remove">🗑</button></td></tr>';
      }).join("") + '</tbody></table>' : '<p class="cpa-small">No corporate agents yet.</p>';

    $("[data-pf='log']").innerHTML = d.log.map(function (l) { return '<li><time>' + new Date(l.ts * 1000).toISOString().slice(5, 16).replace("T", " ") + 'Z</time> ' + esc(l.event) + '</li>'; }).join("") || '<li class="cpa-small">No activity yet.</li>';
    $("[data-pf='wont']").innerHTML = d.will_not_do.map(function (w) { return "<li>✕ " + esc(w) + "</li>"; }).join("");
    $("[data-pf='live']").textContent = "UPDATED " + new Date().toISOString().slice(11, 19) + "Z";
  }

  function load() {
    if (busy) return;
    if (!key()) { root.classList.add("cpa-locked"); $("[data-pf='live']").textContent = "LOCKED"; return; }
    root.classList.remove("cpa-locked");
    call("GET", "/firme/state").then(render).catch(function (e) {
      $("[data-pf='live']").textContent = /404/.test(e.message) ? "AGENT API NOT DEPLOYED YET (next gateway deploy)" : "ERROR: " + e.message;
    });
  }
  function act(path, body, msg) {
    busy = true;
    return call("POST", path, body).then(function (j) { busy = false; toast(typeof msg === "function" ? msg(j) : msg); load(); }, function (e) { busy = false; toast(e.message, true); });
  }

  root.addEventListener("click", function (ev) {
    var b = ev.target.closest("button"); if (!b) return;
    var card = b.closest("[data-oid]"), row = b.closest("[data-cid]");
    if (b.hasAttribute("data-os") && card) act("/firme/opportunity", { id: +card.getAttribute("data-oid"), status: b.getAttribute("data-os") }, "Updated");
    else if (b.hasAttribute("data-of")) { ofilter = b.getAttribute("data-of"); if (last) render(last); }
    else if (b.hasAttribute("data-crew") && row) act("/crew", { ids: [+row.getAttribute("data-cid")], action: b.getAttribute("data-crew") }, "Agent " + b.getAttribute("data-crew"));
    else if (b.hasAttribute("data-copy")) {
      var a = last.applications.filter(function (x) { return x.id === +b.getAttribute("data-copy"); })[0];
      if (a && navigator.clipboard) navigator.clipboard.writeText(a.text).then(function () { toast("Copied"); });
    }
    else if (b.matches("[data-pf='scout']")) act("/firme/scout", null, function (j) { return j.new + " new opportunit" + (j.new === 1 ? "y" : "ies") + " from Grants.gov"; });
    else if (b.matches("[data-pf='spawn']")) {
      var f = $("[data-pf='spawnform']"), role = f.role.value;
      act("/spawn", { platform: role === "lead-scout" ? "sales" : "firme", role: role, count: +f.count.value || 1,
        keywords: f.keywords.value.split(",").map(function (s) { return s.trim(); }).filter(Boolean) }, function (j) { return "Spawned " + j.spawned.length + " agent(s)"; });
    }
    else if (b.matches("[data-pf='key']")) { var k = prompt("Operator key"); if (k) { try { localStorage.setItem(KEY_KEY, k.trim()); } catch (e) {} load(); } }
  });
  root.addEventListener("change", function (ev) {
    if (ev.target.hasAttribute("data-task")) act("/firme/task", { title: ev.target.getAttribute("data-task"), done: ev.target.checked }, ev.target.checked ? "Marked done" : "Reopened");
  });

  document.querySelectorAll('[data-deck-btn="firme"]').forEach(function (b) { b.addEventListener("click", function () { setTimeout(load, 50); }); });
  function start() { load(); setInterval(function () { if (!document.hidden && root.offsetParent !== null) load(); }, 10000); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
