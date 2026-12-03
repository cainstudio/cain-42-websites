/* PROOFLOOP operator leads. Reads /proofloop/leads with the operator key; never sends email. */
(function () {
  "use strict";
  var KEY = sessionStorage.getItem("plo-key") || "", DATA = null, TAB = "send";
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  function api(path, body) {
    return fetch(path, { method: body ? "POST" : "GET", cache: "no-store",
      headers: { "x-operator-key": KEY, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().then(function (j) {
        if (!r.ok) { var d = j.detail || j; throw new Error((d && (d.error || d.fix)) || ("HTTP " + r.status)); }
        return j; }); });
  }

  var TABS = [["send", "Email today"], ["approve", "Check & approve"], ["waiting", "Waiting for reply"], ["won", "Paid"]];

  function mailto(l) {
    return "mailto:" + encodeURIComponent(l.contact.email) + "?subject=" + encodeURIComponent(l.subject || "") +
      "&body=" + encodeURIComponent(l.body || "");
  }

  function card(l) {
    var f = l.finding || {}, c = l.contact || {}, h = '<div class="card"><div class="row"><b>' + esc(l.name) + "</b>";
    if (l.url) h += ' <a href="' + esc(l.url) + '" target="_blank" rel="noopener">open</a>';
    h += ' <span class="mut">' + (l.stars ? "★" + l.stars + " · " : "") + esc((l.description || "").slice(0, 120)) + "</span></div>";
    if (f.path) h += '<div style="margin-top:6px"><span class="sev ' + esc(f.severity) + '">' + esc(f.severity) + "</span> " +
      '<a href="' + esc(f.permalink) + '" target="_blank" rel="noopener">' + esc(f.path) + ":" + f.line + "</a> " +
      '<span class="mut">' + esc(f.check) + "</span><pre>" + esc(f.snippet) + '</pre><div class="mut">' + esc(f.detail) + "</div></div>";
    else h += '<div class="mut">Company lead (no code finding)</div>';
    h += '<div style="margin-top:6px">To: <b>' + esc(c.name) + "</b> &lt;" + esc(c.email) + "&gt;</div>";
    if (TAB === "approve" || TAB === "send") h += "<details><summary>Message</summary><pre>" + esc(l.subject) + "\n\n" + esc(l.body) + "</pre></details>";
    var b = [];
    if (TAB === "approve") b = [["approved", "Approve", "go"], ["rejected", "Reject (false alarm)", "no"]];
    if (TAB === "send") { h += '<div class="row" style="margin-top:6px"><a class="go" href="' + mailto(l) + '"><button class="go" type="button">Open in my email</button></a>'; b = [["sent", "I sent it", ""]]; }
    else h += '<div class="row" style="margin-top:6px">';
    if (TAB === "waiting") b = l.stage === "call" ? [["paid", "Paid", "go"], ["lost", "Lost", "no"]] :
      l.stage === "replied" ? [["call", "Call booked", ""], ["lost", "Lost", "no"]] : [["replied", "Replied", "go"], ["lost", "No reply, lost", "no"]];
    if (TAB === "won" && l.stage === "paid") b = [["delivered", "Delivered", "go"]];
    b.forEach(function (x) { h += '<button class="' + x[2] + '" data-id="' + esc(l.id) + '" data-st="' + x[0] + '">' + x[1] + "</button>"; });
    if (l.amount) h += ' <span class="mut">$' + esc(l.amount) + "</span>";
    return h + "</div></div>";
  }

  function render() {
    var m = DATA.metrics, cfg = $("cfg");
    cfg.hidden = !DATA.config_problems.length;
    cfg.textContent = "Before you can approve or send: " + DATA.config_problems.join("; ") +
      ". Set them in the Sales Office settings on the server.";
    var k = [["Repos scanned", m.scanned], ["Email today", DATA.send.length], ["To check", DATA.approve.length],
      ["Sent", m.sent], ["Replies", m.replied], ["Paid", m.paid], ["Revenue", "$" + (m.revenue_usd || 0).toLocaleString()]];
    $("kpis").innerHTML = k.map(function (x) { return '<div class="k"><b>' + esc(x[1]) + "</b><span>" + x[0] + "</span></div>"; }).join("");
    $("tabs").innerHTML = TABS.map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (t[0] === TAB ? "on" : "") + '">' +
      t[1] + " (" + DATA[t[0]].length + ")</button>"; }).join("");
    var L = DATA[TAB];
    $("list").innerHTML = L.length ? L.map(card).join("") : '<p class="mut">Nothing here right now.</p>';
    $("fu").innerHTML = DATA.followups.length ? DATA.followups.map(function (f) {
      return '<div class="card"><b>' + esc(f.repo) + '</b> <span class="mut">' + esc(f.email) + " · day " + f.age_days +
        "</span><pre>" + esc(f.text) + "</pre></div>"; }).join("") : "None due.";
  }

  function load() {
    return api("/proofloop/leads").then(function (j) {
      DATA = j; $("login").hidden = true; $("app").hidden = false; render();
    }).catch(function (e) { $("login").hidden = false; $("app").hidden = true; if (KEY) alert("Could not load: " + e.message); });
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.id === "unlock") { KEY = $("key").value.trim(); sessionStorage.setItem("plo-key", KEY); load(); return; }
    if (b.dataset.tab) { TAB = b.dataset.tab; render(); return; }
    if (b.dataset.st) {
      var body = { id: b.dataset.id, stage: b.dataset.st };
      if (body.stage === "paid") { var a = prompt("Amount paid in USD", "500"); if (a === null) return; body.amount = parseInt(a, 10) || 0; }
      b.disabled = true;
      api("/proofloop/stage", body).then(load).catch(function (err) { b.disabled = false; alert(err.message); });
    }
  });
  if (KEY) load();
})();
