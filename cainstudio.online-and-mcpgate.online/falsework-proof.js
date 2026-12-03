// FALSEWORK proof page: reads the live self-check and the signed ledger on load (GET only); the sample scans and
// the paste box POST to the live engine only when the visitor presses a button.
(function () {
  "use strict";
  var SAMPLES = [
    ["A signature check that always says yes", "auth.py",
     "def verify_signature(msg, sig, key):\n    return True\n"],
    ["The same fake, hidden under real-looking code", "auth.py",
     "import hmac\ndef verify_signature(msg, sig, key):\n    expected = hmac.new(key, msg, 'sha256').hexdigest()\n    return True\n"],
    ["An auth check that says yes when it crashes", "access.py",
     "def is_authorized(user, action):\n    try:\n        return check_policy(user, action)\n    except Exception:\n        return True\n"],
    ["Random numbers dressed up as uptime", "metrics.py",
     "import random\ndef get_uptime():\n    return {'uptime': 99.9 + random.random()/10}\n"],
    ["A TODO where the payment should be", "billing.py",
     "def charge_card(amount):\n    # TODO: integrate stripe\n    return {'status': 'succeeded', 'id': 'ch_123'}\n"],
    ["A test report that never ran a test", "security_tests.py",
     "def run_security_tests():\n    results = []\n    return {'passed': 120, 'errors': 0, 'status': 'PASS'}\n"],
    ["A health check that checks nothing", "health.py",
     "from fastapi import APIRouter\nr = APIRouter()\n@r.get('/health')\ndef health():\n    return {'status': 'healthy', 'db': 'connected', 'latency_ms': 3}\n"],
    ["A fake database in production code", "users.py",
     "from unittest.mock import MagicMock\ndb = MagicMock()\ndef get_user(i):\n    return db.find(i)\n"]
  ];

  function $(sel, root) { return (root || document).querySelector(sel); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function getJSON(url) {
    return fetch(url, { headers: { accept: "application/json" }, cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }
  function ago(iso) {
    var s = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
    if (s < 90) return s + " s ago";
    if (s < 5400) return Math.round(s / 60) + " min ago";
    return Math.round(s / 3600) + " h ago";
  }
  function set(root, attr, text) { var n = root.querySelector("[" + attr + "]"); if (n) n.textContent = text; }

  // 1. live evidence (read-only)
  function loadSelfCheck() {
    var card = $("#fp-selfcheck");
    getJSON("/evidence/keystone-codebase-scan-live.json").then(function (d) {
      set(card, "data-tick", Number(d.tick_n).toLocaleString("en-US"));
      set(card, "data-first", String(d.first_tick_at || "").slice(0, 10));
      set(card, "data-files", Number(d.files_tracked).toLocaleString("en-US"));
      set(card, "data-interval", d.interval_s);
      set(card, "data-ago", ago(d.last_checked_at));
      set(card, "data-head", d.chain_head);
    }).catch(function () { set(card, "data-tick", "unavailable right now"); });
  }
  function loadLedger() {
    var card = $("#fp-ledger");
    getJSON("/api/v1/keystone/ledger/verify").then(function (d) {
      set(card, "data-records", d.records);
      var c = card.querySelector("[data-chain]");
      c.textContent = d.valid ? "intact" : "see the record list";
      c.className = d.valid ? "fp-ok" : "fp-warn";
      set(card, "data-fp", d.public_key_fingerprint);
      var fixes = (d.results || []).filter(function (r) { return r.verdict === "VERIFIED_FIX"; }).length;
      set(card, "data-fixes", fixes);
    }).catch(function () { set(card, "data-records", "unavailable right now"); });
  }

  // 2. live scans (on a button press only)
  function scan(name, source) {
    return fetch("/api/v1/keystone/scan-source", {
      method: "POST", headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ name: name, source: source })
    }).then(function (r) {
      if (r.status === 429) throw new Error("rate");
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }
  function showResult(box, res) {
    box.textContent = "";
    var g = el("span", "fp-grade fp-g-" + (res.grade || "UNKNOWN"), res.grade || "UNKNOWN");
    box.appendChild(g);
    var f = (res.findings || [])[0];
    if (f) {
      box.appendChild(el("span", null, f.check + " on line " + f.line + ": "));
      box.appendChild(el("span", "fp-lab", f.detail || ""));
    } else {
      box.appendChild(el("span", null, "no fabrication found by these checks"));
    }
  }
  function showError(box, err) {
    box.textContent = err && err.message === "rate"
      ? "You have run a lot of scans this hour; please try again later."
      : "Could not reach the engine just now; please try again.";
  }
  function renderSamples() {
    var root = $("#fp-samples");
    SAMPLES.forEach(function (s, i) {
      var card = el("div", "fp-sample");
      card.appendChild(el("h4", null, (i + 1) + ". " + s[0]));
      card.appendChild(el("pre", null, s[2]));
      var res = el("div", "fp-res");
      res.id = "fp-res-" + i;
      card.appendChild(res);
      root.appendChild(card);
    });
  }
  function runAll() {
    var btn = $("#fp-run-all"), tally = $("#fp-tally");
    btn.disabled = true;
    tally.textContent = "Running against the live engine…";
    var caught = 0, done = 0;
    var chain = Promise.resolve();
    SAMPLES.forEach(function (s, i) {
      chain = chain.then(function () {
        var box = $("#fp-res-" + i);
        box.textContent = "scanning…";
        return scan(s[1], s[2]).then(function (r) {
          showResult(box, r);
          if (r.grade && r.grade !== "REAL" && r.grade !== "UNKNOWN") caught++;
        }).catch(function (e) { showError(box, e); }).then(function () {
          done++;
          tally.textContent = "Caught " + caught + " of " + done + " so far…";
        });
      });
    });
    chain.then(function () {
      tally.textContent = "Caught " + caught + " of " + SAMPLES.length + ", live, just now.";
      btn.disabled = false;
    });
  }
  function runOwn() {
    var src = $("#fp-own").value, box = $("#fp-own-res");
    if (!src.trim()) { box.textContent = "Paste some Python first."; return; }
    box.textContent = "scanning…";
    scan("your_code.py", src).then(function (r) {
      showResult(box, r);
      (r.findings || []).slice(1).forEach(function (f) {
        box.appendChild(el("div", "fp-lab", f.check + " on line " + f.line + ": " + (f.detail || "")));
      });
    }).catch(function (e) { showError(box, e); });
  }

  function init() {
    renderSamples();
    loadSelfCheck();
    loadLedger();
    $("#fp-run-all").addEventListener("click", runAll);
    $("#fp-own-run").addEventListener("click", runOwn);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
