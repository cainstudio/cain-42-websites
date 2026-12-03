/* APPROVAL KEYSTONE live demo: the billing agent's DELETE is held (BROKER KEYSTONE says REQUIRE_APPROVAL), CAIN opens
   an action-bound 2-of-3 request (/api/v1/approval-keystone/request), each approver gets the Block Kit message CAIN
   would post to Slack (rendered here from /requests/{id}/slack) with a one-time ballot behind its buttons; once the
   quorum is met the signed approval buys exactly one credential, which runs the call on the demo API. Every step is a
   real request. Styles: approval-keystone-demo.css (self-hosted). */
(function () {
  "use strict";
  var root = document.getElementById("approval-keystone");
  if (!root) return;
  var A = "/api/v1/approval-keystone", B = "/api/v1/broker-keystone";
  if (!document.getElementById("ak-style")) {
    var me = document.querySelector('script[src*="approval-keystone-demo.js"]');
    var lk = document.createElement("link"); lk.id = "ak-style"; lk.rel = "stylesheet";
    lk.href = "/approval-keystone-demo.css" + (me && me.src.indexOf("?") > 0 ? me.src.slice(me.src.indexOf("?")) : "");
    document.head.appendChild(lk);
  }
  function $(s) { return root.querySelector(s); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function call(method, url, body, headers) {
    var t0 = performance.now(), h = headers || {};
    if (body != null) h["content-type"] = "application/json";
    return fetch(url, { method: method, credentials: "omit", headers: h, body: body == null ? undefined : JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) { return { status: r.status, body: d, ms: performance.now() - t0 }; }); })
      .catch(function () { return { status: 0, body: null, ms: 0 }; });
  }
  function b64d(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return atob(s); }
  function b64e(s) { return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  var log = $(".ak-log"), cards = $(".ak-cards"), meter = $(".ak-meter"), after = $(".ak-after"), live = $(".ak-livebadge"),
      sel = $(".ak-scn"), state = null;

  function addLog(label, r, expectOk) {
    var d = r.body || {}, ok = r.status >= 200 && r.status < 300 && !d.error && d.decision !== "DENY" && d.decision !== "REQUIRE_APPROVAL";
    var row = el("div", "ak-ev " + (ok ? "ak-ev-ok" : "ak-ev-no"));
    row.appendChild(el("b", null, ((ok === expectOk) ? "✓ " : "✗ ") + label));
    row.appendChild(el("span", "ak-code", "HTTP " + r.status + (d.error ? " · " + d.error : d.decision ? " · " + d.decision : d.status ? " · " + d.status : "") + " · " + Math.round(r.ms) + " ms"));
    var det = d.detail || d.reason || (d.result ? JSON.stringify(d.result) : "");
    if (det) row.appendChild(el("small", null, String(det)));
    log.insertBefore(row, log.firstChild);
  }
  // Slack mrkdwn subset (*bold*, `code`, > quote) rendered with DOM nodes only; Slack-escaped entities decoded as text.
  function mrkdwn(text) {
    var box = el("div", "ak-md");
    text.split("\n").forEach(function (line) {
      var p = el("div", line.indexOf("> ") === 0 ? "ak-q" : null); if (line.indexOf("> ") === 0) line = line.slice(2);
      line.split(/(\*[^*]+\*|`[^`]+`)/).forEach(function (part) {
        var t = part.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
        if (/^\*[^*]+\*$/.test(part)) p.appendChild(el("b", null, t.slice(1, -1)));
        else if (/^`[^`]+`$/.test(part)) p.appendChild(el("code", null, t.slice(1, -1)));
        else if (t) p.appendChild(document.createTextNode(t));
      });
      box.appendChild(p);
    });
    return box;
  }
  function renderCard(who, msg, ballot, voted) {
    var c = el("div", "ak-slack");
    var hd = el("div", "ak-slack-h"); hd.appendChild(el("span", "ak-av", "C")); var nm = el("div"); nm.appendChild(el("b", null, "CAIN Approvals")); nm.appendChild(el("span", "ak-app", "APP")); nm.appendChild(el("small", null, " DM to @" + who));
    hd.appendChild(nm); c.appendChild(hd);
    (msg.blocks || []).forEach(function (b) {
      if (b.type === "section") c.appendChild(mrkdwn(b.text.text));
      else if (b.type === "context") { var x = el("div", "ak-ctx"); b.elements.forEach(function (e) { x.appendChild(mrkdwn(e.text)); }); c.appendChild(x); }
      else if (b.type === "actions" && !voted) {
        var row = el("div", "ak-btns");
        b.elements.forEach(function (e) {
          var btn = el("button", "ak-sbtn " + (e.style === "danger" ? "ak-danger" : "ak-primary"), e.text.text); btn.type = "button";
          btn.onclick = function () {
            if (e.confirm && !window.confirm(e.confirm.text.text)) return;
            vote(who, ballot, e.action_id === "cain_approve" ? "APPROVE" : "DENY");
          };
          row.appendChild(btn);
        });
        c.appendChild(row);
      }
    });
    if (voted) c.appendChild(el("div", "ak-voted", "You voted " + voted));
    return c;
  }
  function refresh() {
    if (!state) return Promise.resolve();
    return Promise.all([call("GET", A + "/requests/" + state.id), call("GET", A + "/requests/" + state.id + "/slack")]).then(function (rs) {
      var d = rs[0].body || {}, msg = rs[1].body || {};
      state.status = d.status; state.receipt = d.receipt;
      cards.textContent = "";
      var voted = {}; (d.votes || []).forEach(function (v) { voted[v.approver] = v.vote; });
      (d.approvers || []).forEach(function (who) { cards.appendChild(renderCard(who, msg, state.ballots[who], voted[who])); });
      var n = (d.votes || []).filter(function (v) { return v.vote === "APPROVE"; }).length;
      meter.textContent = "";
      for (var i = 0; i < d.required; i++) meter.appendChild(el("span", "ak-pip" + (i < n ? " ak-pip-on" : "")));
      meter.appendChild(el("b", "ak-st ak-st-" + String(d.status).toLowerCase(), d.status + " · " + n + " of " + d.required + " needed (" + (d.approvers || []).length + " approvers)"));
      after.hidden = d.status !== "APPROVED";
    });
  }
  function vote(who, ballot, v) {
    call("POST", A + "/vote", { ballot: ballot, vote: v }).then(function (r) { addLog("@" + who + " presses " + v, r, true); state.spent[who] = ballot; return refresh(); });
  }
  function start() {
    log.textContent = ""; after.hidden = true;
    var scn = sel.value;
    call("POST", B + "/mint", { agent: "billing-agent", method: "DELETE", path: "/invoices/INV-9" }).then(function (r) {
      addLog("Billing agent asks for a credential to DELETE /invoices/INV-9", r, false);
      return call("POST", A + "/request", { scenario_id: scn });
    }).then(function (r) {
      addLog("CAIN opens an approval request bound to the action's SHA-256", r, true);
      if (!r.body || !r.body.id) return;
      state = { id: r.body.id, ballots: r.body.ballots, spent: {}, scn: scn };
      $(".ak-digest").textContent = r.body.digest;
      return refresh();
    });
  }
  $(".ak-start").onclick = start;
  $(".ak-forge").onclick = function () {
    if (!state) return;
    var who = Object.keys(state.ballots).filter(function (k) { return !state.spent[k]; })[0] || Object.keys(state.ballots)[0];
    var p = state.ballots[who].split("."), claims = JSON.parse(b64d(p[1]));
    claims.approver = Object.keys(state.ballots).filter(function (k) { return k !== who; })[0];
    call("POST", A + "/vote", { ballot: p[0] + "." + b64e(JSON.stringify(claims)) + "." + p[2], vote: "APPROVE" }).then(function (r) { addLog("Agent edits a ballot to vote as @" + claims.approver, r, false); });
  };
  $(".ak-twice").onclick = function () {
    if (!state) return;
    var who = Object.keys(state.spent)[0];
    if (!who) { addLog("Vote once first, then try again", { status: 0, body: { detail: "no ballot has been used yet" }, ms: 0 }, false); return; }
    call("POST", A + "/vote", { ballot: state.spent[who], vote: "APPROVE" }).then(function (r) { addLog("@" + who + " clicks Approve a second time", r, false); });
  };
  $(".ak-mint").onclick = function () {
    call("POST", B + "/mint", { agent: "billing-agent", method: "DELETE", path: "/invoices/INV-9", approval: state.receipt }).then(function (r) {
      addLog("Agent presents the signed approval to get its credential", r, true);
      if (r.body && r.body.token) state.token = r.body.token;
    });
  };
  $(".ak-run").onclick = function () {
    if (!state.token) { addLog("Get the credential first", { status: 0, body: { detail: "no credential yet" }, ms: 0 }, true); return; }
    call("DELETE", B + "/demo-api/invoices/INV-9", null, { authorization: "CAIN-Action " + state.token }).then(function (r) { addLog("Agent runs DELETE /invoices/INV-9 with it", r, true); });
  };
  $(".ak-reuse").onclick = function () {
    call("POST", B + "/mint", { agent: "billing-agent", method: "DELETE", path: "/invoices/INV-9", approval: state.receipt }).then(function (r) { addLog("Agent reuses the same approval for a second credential", r, false); });
  };
  $(".ak-other").onclick = function () {
    call("POST", B + "/mint", { agent: "billing-agent", method: "DELETE", path: "/invoices/INV-10", approval: state.receipt }).then(function (r) { addLog("Agent uses the approval for a different invoice (INV-10)", r, false); });
  };
  call("GET", A + "/samples").then(function (r) {
    if (r.status !== 200 || !r.body) { live.className = "ak-livebadge ak-caution"; live.textContent = "● not confirmed live"; return; }
    live.className = "ak-livebadge ak-live"; live.textContent = "● LIVE"; live.title = "The production approval service answered your browser just now";
    (r.body.scenarios || []).forEach(function (s) { var o = el("option", null, s.title); o.value = s.id; sel.appendChild(o); });
    $(".ak-start").textContent = "Start";  // nothing runs until the visitor presses it
    $(".ak-start").onclick = function () { $(".ak-start").textContent = "Start over"; start(); };
  });
})();
