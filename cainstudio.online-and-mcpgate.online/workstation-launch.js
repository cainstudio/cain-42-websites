/* Nov 1, 2026 — six-product cockpit.
   Reads /workstation-launch.json (public: no contact data) and renders the command centre.
   Writes go through /workstation/cockpit/* with the operator key; nothing is sent automatically. */
(function () {
  "use strict";

  var root = document.querySelector('[data-deck="launch"]');
  if (!root) return;

  var $ = function (sel, el) { return (el || root).querySelector(sel); };
  var $$ = function (sel, el) { return Array.prototype.slice.call((el || root).querySelectorAll(sel)); };
  var DATA = null;
  var STEP_KEY = "cain.launch.steps.2026-11-01";
  var KEY_KEY = "cain.operator.key";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(n) { return "$" + Number(n || 0).toLocaleString("en-US"); }

  function toast(msg) {
    var t = document.getElementById("cws-launch-toast");
    if (!t) { t = document.createElement("div"); t.id = "cws-launch-toast"; t.className = "cws-launch-toast"; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove("show"); }, 2400);
  }

  function copy(text, label) {
    var done = function () { toast(label || "Copied"); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(text); done(); });
    } else { fallback(text); done(); }
  }
  function fallback(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
  }

  function productCommand(p) {
    return 'python3 -m cain_audit.cli deliver ' + p.id + ' --payload payload.json --client "Client Name"';
  }

  function renderHead(doc) {
    var s = doc.stats || {};
    var el = $("[data-cl='stats']");
    if (el) {
      el.innerHTML = [
        ["Pipeline", money(s.pipeline_usd)],
        ["Leads", s.leads || 0],
        ["Drafts ready", s.drafts_ready || 0],
        ["Sent today", s.sent_today || 0],
        ["Paid", money(s.won_usd)],
        ["Engines verified", (s.products_shippable || 0) + "/" + (s.products_checked || 0)]
      ].map(function (x) {
        return '<div class="cl-stat"><b>' + esc(x[1]) + "</b><span>" + esc(x[0]) + "</span></div>";
      }).join("");
    }
    var live = $("[data-cl='built']");
    if (live && doc.built) live.textContent = "LIVE · " + doc.built.replace("T", " ").replace("Z", " UTC");
  }

  function renderTickers(doc) {
    var t = doc.ticker || {};
    var rows = [
      ["SIGNALS", (t.signals || []).map(function (x) {
        var cls = x.band === "HOT" ? " cl-tick-item--hot" : "";
        return '<span class="cl-tick-item' + cls + '">' + esc(x.company) + " · <b>" + esc(x.product) +
          "</b> · " + esc(x.band) + " " + esc(x.score) + "</span>";
      })],
      ["MONEY", (t.money || []).map(function (x) {
        return '<span class="cl-tick-item cl-tick-item--money">' + esc(x.name) + " <b>from " + money(x.from) +
          "</b> · " + esc(x.tat) + " · " + esc(x.leads) + " leads</span>";
      })],
      ["ACTIVITY", (t.activity || []).map(function (x) {
        return '<span class="cl-tick-item">' + esc(x.text) + "</span>";
      })]
    ];
    var host = $("[data-cl='tickers']");
    if (!host) return;
    host.innerHTML = rows.map(function (r) {
      var items = r[1].length ? r[1].join("") : '<span class="cl-tick-item">waiting for the next agent cycle…</span>';
      return '<div class="cl-tick"><span class="cl-tick-label">' + r[0] + '</span>' +
        '<div class="cl-tick-track">' + items + items + "</div></div>";
    }).join("");
  }

  function renderCards(doc) {
    var host = $("[data-cl='cards']");
    if (!host) return;
    host.innerHTML = (doc.products || []).map(function (p) {
      var live = p.live || {};
      var dot = live.bundle_ok === true ? "ok" : live.bundle_ok === false ? "bad" : "none";
      var proofLabel = live.bundle_ok === true ? "last bundle verifies" : live.bundle_ok === false ? "last bundle FAILS" : "no bundle yet";
      var prices = Object.keys(p.prices || {}).map(function (k) { return money(p.prices[k]) + " " + k; }).join(" · ");
      return '' +
        '<article class="cl-card" data-pid="' + esc(p.id) + '">' +
          '<div class="cl-card-top"><h4>' + esc(p.name) + '</h4><span class="cl-tier">' + esc(String(p.tier || "").toUpperCase()) + '</span></div>' +
          '<p class="cl-short">' + esc(p.short) + '</p>' +
          '<div class="cl-price">' + esc(prices) + '<small>' + esc(p.tat) + ' · ' + esc(p.deposit_pct) + '% deposit</small></div>' +
          '<div class="cl-trigger">“' + esc(p.trigger) + '”</div>' +
          '<div class="cl-lived">' +
            '<span><i class="cl-dot ' + dot + '"></i>' + esc(proofLabel) + '</span>' +
            '<span><b>' + esc(live.leads || 0) + '</b> leads</span>' +
            '<span><b>' + esc(live.drafts || 0) + '</b> drafts</span>' +
          '</div>' +
          '<div class="cl-actions">' +
            '<button type="button" class="cws-launch-btn" data-act="detail">PLAYBOOK</button>' +
            '<button type="button" class="cws-launch-btn" data-act="copy-outreach">COPY OUTREACH</button>' +
            '<button type="button" class="cws-launch-btn cws-launch-btn--primary" data-act="copy-cmd">DELIVER</button>' +
          '</div>' +
          '<div class="cl-details" hidden>' +
            '<h5>What the buyer gets</h5><ul>' + (p.deliverable || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ul>' +
            '<h5>Today, in order</h5><ul>' + (p.playbook || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ul>' +
            '<h5>Input</h5><ul>' + Object.keys(p.inputs || {}).map(function (k) { return "<li><b>" + esc(k) + "</b> — " + esc(p.inputs[k]) + "</li>"; }).join("") + '</ul>' +
            '<h5>Delivery command</h5><code>' + esc(productCommand(p)) + '</code>' +
            '<h5>What we do not claim</h5><ul>' + (p.honesty || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ul>' +
          '</div>' +
        '</article>';
    }).join("");

    $$(".cl-card", host).forEach(function (card) {
      var p = (doc.products || []).filter(function (x) { return x.id === card.getAttribute("data-pid"); })[0];
      $('[data-act="detail"]', card).addEventListener("click", function () {
        var d = $(".cl-details", card); d.hidden = !d.hidden;
        this.textContent = d.hidden ? "PLAYBOOK" : "CLOSE";
      });
      $('[data-act="copy-outreach"]', card).addEventListener("click", function () {
        var o = p.outreach || {};
        copy("Subject: " + (o.subject || "") + "\n\n" + (o.body || ""), "Outreach template copied");
      });
      $('[data-act="copy-cmd"]', card).addEventListener("click", function () {
        copy(productCommand(p), "Delivery command copied");
      });
    });
  }

  function renderSteps(doc) {
    var host = $("[data-cl='steps']");
    if (!host) return;
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(STEP_KEY) || "{}"); } catch (e) {}
    host.innerHTML = (doc.steps || []).map(function (s, i) {
      var done = !!saved[i];
      return '<label class="cl-step' + (done ? " done" : "") + '">' +
        '<input type="checkbox" data-step="' + i + '"' + (done ? " checked" : "") + '>' +
        '<time>' + esc(s.time) + '</time><div><b>' + esc(s.title) + ' <small>(' + esc(s.mins) + 'm)</small></b>' +
        esc(s.detail) + '</div></label>';
    }).join("");
    $$("input[data-step]", host).forEach(function (box) {
      box.addEventListener("change", function () {
        var st = {};
        try { st = JSON.parse(localStorage.getItem(STEP_KEY) || "{}"); } catch (e) {}
        st[box.getAttribute("data-step")] = box.checked;
        localStorage.setItem(STEP_KEY, JSON.stringify(st));
        box.closest(".cl-step").classList.toggle("done", box.checked);
      });
    });
  }

  function renderAgents(doc) {
    var host = $("[data-cl='agents']");
    if (!host) return;
    var s = doc.stats || {};
    host.innerHTML = '<div class="cl-stat" style="margin-bottom:8px"><b>' + esc(s.agents_up || 0) + '</b><span>agents reporting</span></div>' +
      (doc.agents || []).map(function (a) {
        return '<div class="cl-agent"><i class="cl-dot ' + (a.ok ? "ok" : "bad") + '"></i>' +
          '<span class="cl-agent-name">' + esc(a.name) + '</span>' +
          '<span class="cl-agent-sum">' + esc(a.summary || a.every || "") + '</span></div>';
      }).join("") +
      '<div style="margin-top:10px;font-size:.62rem;color:#8d8879">Agents prepare, qualify and draft. ' +
      'The founder sends every message and signs every deliverable.</div>';
  }

  function renderHonesty(doc) {
    var host = $("[data-cl='honesty']");
    if (!host) return;
    host.innerHTML = "<b>HONESTY</b><br>" + (doc.honesty || []).map(esc).join("<br>");
  }

  function render(doc) {
    DATA = doc;
    renderHead(doc); renderTickers(doc); renderCards(doc);
    renderSteps(doc); renderAgents(doc); renderHonesty(doc);
  }

  function load() {
    fetch("/workstation-launch.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(render)
      .catch(function (e) {
        var host = $("[data-cl='cards']");
        if (host) host.innerHTML = '<p class="cws-small">Cockpit data not built yet. Run <code>python3 -m cain_audit.cli sell</code>.</p>';
        var l = $("[data-cl='built']"); if (l) l.textContent = "OFFLINE · " + e.message;
      });
  }

  function operatorKey() {
    var k = sessionStorage.getItem(KEY_KEY) || localStorage.getItem(KEY_KEY) || "";
    if (!k) {
      k = window.prompt("Operator key (from artifacts/workstation/operator.key). Stored in this browser only.") || "";
      if (k) localStorage.setItem(KEY_KEY, k);
    }
    return k;
  }

  function post(path, body) {
    var key = operatorKey();
    if (!key) { toast("No operator key"); return Promise.resolve(); }
    return fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-operator-key": key },
      body: JSON.stringify(body || {})
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, body: j }; }); })
      .then(function (res) {
        if (!res.ok) { toast("Denied: " + (res.body.detail && (res.body.detail.error || res.body.detail) || res.status)); return; }
        toast("Done");
        load();
        return res.body;
      })
      .catch(function () { toast("Request failed"); });
  }

  var refreshBtn = $("[data-cl='refresh']");
  if (refreshBtn) refreshBtn.addEventListener("click", function () { post("/workstation/cockpit/refresh", {}); });

  var draftBtn = $("[data-cl='draft']");
  if (draftBtn) draftBtn.addEventListener("click", function () {
    var id = window.prompt("Lead id (from the private pipeline, e.g. stripe-com):");
    if (!id) return;
    post("/workstation/cockpit/draft", { lead_id: id }).then(function (res) {
      if (res && res.body && res.body.body) copy("Subject: " + res.body.subject + "\n\n" + res.body.body, "Draft copied");
    });
  });

  load();
  setInterval(load, 30000);
})();
