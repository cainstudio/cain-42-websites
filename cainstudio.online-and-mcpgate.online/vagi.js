/* CAIN-42 VAGI Agents page: lists live agents from /api/v1/vagi/desks, runs them, verifies and downloads records. */
(function () {
  "use strict";
  var FIELDS = [
    [3, "agent-insurability", "Evidence for insuring AI agents"],
    [2, "carrier-mga", "Carriers & MGAs: underwriting and claims"],
    [7, "ria-compliance", "Investment-adviser (RIA) compliance"],
    [1, "insurance-agency", "Insurance agencies"],
    [4, "injury-law", "Personal-injury law"],
    [5, "prior-auth", "Healthcare prior authorization and billing"],
    [6, "accounting-close", "Accounting close"],
    [8, "mortgage", "Mortgage origination"],
    [9, "collections", "Debt collections"],
    [10, "property-leasing", "Property leasing"],
    [11, "freight", "Freight brokerage"],
    [12, "public-benefits", "Public-sector benefits"]
  ];
  var grid = document.getElementById("vg-grid");
  var runBox = document.getElementById("vg-run");
  var caseBox = document.getElementById("vg-case");
  var out = document.getElementById("vg-out");
  var btnGo = document.getElementById("vg-go"), btnVerify = document.getElementById("vg-verify"),
      btnDl = document.getElementById("vg-dl");
  var current = null, lastRecord = null;

  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }
  function getJSON(url, opts) {
    return fetch(url, opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw new Error((j && j.detail) || ("HTTP " + r.status));
        return j;
      });
    });
  }

  function renderGrid(live) {
    grid.textContent = "";
    var byId = {};
    live.forEach(function (d) { byId[d.id] = d; });
    FIELDS.forEach(function (f) {
      var d = byId[f[1]];
      var card = el("article", { "class": "vg-card" + (d ? "" : " planned"), id: "card-" + f[1] });
      var b = el("div");
      b.appendChild(el("span", { "class": "vg-badge" + (d ? "" : " wait") }, d ? "LIVE" : "IN BUILD"));
      if (f[0] === 3 || f[0] === 2 || f[0] === 7) b.appendChild(el("span", { "class": "vg-badge rec" }, "2027 pick"));
      b.appendChild(el("span", { "class": "vg-muted" }, " Field " + f[0]));
      card.appendChild(b);
      card.appendChild(el("h3", null, d ? d.name : f[2]));
      if (d) {
        card.appendChild(el("p", null, d.job));
        card.appendChild(el("p", null, "Buyer: " + d.buyer));
        card.appendChild(el("p", null, d.price_proposal));
        var go = el("button", { type: "button" }, "Open and use →");
        go.addEventListener("click", function () { openDesk(d.id, true); });
        card.appendChild(go);
      } else {
        card.appendChild(el("p", null, "Being built one agent at a time. It appears here, live, when it is finished and tested."));
      }
      grid.appendChild(card);
    });
  }

  function openDesk(id, scroll) {
    getJSON("/api/v1/vagi/desks/" + encodeURIComponent(id)).then(function (d) {
      current = d; lastRecord = null; btnVerify.disabled = btnDl.disabled = true; out.textContent = "";
      runBox.hidden = false;
      document.getElementById("vg-run-title").textContent = d.name;
      document.getElementById("vg-run-job").textContent = d.job + " — " + d.why_proof;
      var sb = document.getElementById("vg-samples"); sb.textContent = "";
      Object.keys(d.sample_cases).forEach(function (name, i) {
        var s = d.sample_cases[name];
        var b = el("button", { type: "button", "class": "alt" }, "Sample: " + s.title);
        b.addEventListener("click", function () { caseBox.value = JSON.stringify(s.case, null, 2); });
        sb.appendChild(b);
        if (i === 0) caseBox.value = JSON.stringify(s.case, null, 2);
      });
      var rl = document.getElementById("vg-rules"); rl.textContent = "";
      d.rule_set.forEach(function (r) { rl.appendChild(el("li", null, r.id + " — " + r.text)); });
      document.getElementById("vg-ruleh").textContent = "Rule set SHA-256: " + d.rule_set_sha256 + ". " + d.limits;
      if (history.replaceState) history.replaceState(null, "", "#" + id);
      if (scroll) runBox.scrollIntoView({ behavior: "smooth" });
    }).catch(function (e) { alert("Could not open agent: " + e.message); });
  }

  function renderResult(res) {
    out.textContent = "";
    var r = res.record;
    out.appendChild(el("div", { "class": "vg-verdict d-" + r.verdict }, "Verdict: " + r.verdict.replace(/_/g, " ")));
    if (r.problems) {
      var ul = el("ul"); r.problems.forEach(function (p) { ul.appendChild(el("li", null, p)); }); out.appendChild(ul);
    }
    out.appendChild(el("p", { "class": "vg-muted" }, "ALLOW " + r.summary.ALLOW + " · HOLD FOR HUMAN " +
      r.summary.HOLD_FOR_HUMAN + " · DENY " + r.summary.DENY + " · executed: no"));
    if (r.actions.length) {
      var wrap = el("div", { "class": "vg-scroll" }), t = el("table"), hr = el("tr");
      ["#", "Proposed action", "Detail", "Decision", "Why"].forEach(function (h) { hr.appendChild(el("th", null, h)); });
      t.appendChild(hr);
      r.actions.forEach(function (a) {
        var tr = el("tr");
        tr.appendChild(el("td", null, String(a.seq)));
        tr.appendChild(el("td", null, a.kind));
        tr.appendChild(el("td", null, a.summary || ""));
        tr.appendChild(el("td", { "class": "d-" + a.decision }, a.decision.replace(/_/g, " ")));
        tr.appendChild(el("td", null, a.fired.map(function (f) { return f.rule + ": " + f.reason; }).join(" | ") || "no rule fired"));
        t.appendChild(tr);
      });
      wrap.appendChild(t); out.appendChild(wrap);
    }
    var p = el("p", { "class": "vg-muted" });
    p.appendChild(el("span", null, "Chain head "));
    p.appendChild(el("code", null, r.chain_head));
    p.appendChild(el("span", null, " · signature Ed25519 by key "));
    p.appendChild(el("code", null, (res.public_key_ed25519 || "").slice(0, 16) + "…"));
    out.appendChild(p);
    out.appendChild(el("p", { "class": "vg-muted" }, r.limits));
  }

  btnGo.addEventListener("click", function () {
    if (!current) return;
    var body;
    try { body = { "case": JSON.parse(caseBox.value) }; } catch (e) { out.textContent = "The case is not valid JSON: " + e.message; return; }
    btnGo.disabled = true;
    getJSON("/api/v1/vagi/desks/" + encodeURIComponent(current.id) + "/run", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
    }).then(function (res) {
      lastRecord = res; renderResult(res); btnVerify.disabled = btnDl.disabled = false;
    }).catch(function (e) { out.textContent = "Run failed: " + e.message; })
      .then(function () { btnGo.disabled = false; });
  });

  btnVerify.addEventListener("click", function () {
    if (!lastRecord) return;
    getJSON("/api/v1/vagi/verify", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(lastRecord) }).then(function (v) {
      out.insertBefore(el("p", { "class": "vg-verdict d-" + (v.result === "VALID" ? "ALLOW" : "DENY") },
        "Server verification: " + v.result + (v.errors.length ? " (" + v.errors.join(", ") + ")" : "")), out.firstChild);
    }).catch(function (e) { alert("Verify failed: " + e.message); });
  });

  btnDl.addEventListener("click", function () {
    if (!lastRecord) return;
    var blob = new Blob([JSON.stringify(lastRecord, null, 2)], { type: "application/json" });
    var a = el("a", { href: URL.createObjectURL(blob), download: "vagi-" + current.id + "-record.json" });
    document.body.appendChild(a); a.click(); a.remove();
  });

  getJSON("/api/v1/vagi/desks").then(function (j) {
    renderGrid(j.desks || []);
    var want = (location.hash || "").slice(1);
    if (want && (j.desks || []).some(function (d) { return d.id === want; })) openDesk(want, true);
  }).catch(function () {
    grid.textContent = "The agent service is not reachable right now. Please try again in a minute.";
  });
})();
