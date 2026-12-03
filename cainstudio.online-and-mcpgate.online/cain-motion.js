/* cain-motion.js — reveal-on-scroll, training-video chapters, and a key card
   that proves a CAIN API key actually works. No dependencies. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------ motion */
  function motion() {
    if (reduce) return;
    document.documentElement.classList.add("cain-motion");
    var sel = "section .c42-wrap > *, .c42-card, .c42-benefit, .c42-premier-card, .hm-daily-head, .ks-sec .c42-wrap > *";
    var items = [], seen = new Set();
    Array.prototype.forEach.call(document.querySelectorAll(sel), function (el) {
      if (seen.has(el)) return;
      if (/^(SCRIPT|STYLE|LINK|META|TEMPLATE)$/.test(el.tagName)) return;
      if (el.hasAttribute("data-cain-no-reveal")) return;
      seen.add(el); items.push(el);
    });
    items.forEach(function (el, i) {
      el.classList.add("cain-reveal");
      el.style.setProperty("--cain-d", Math.min(i, 8) * 45 + "ms");
    });
    if (!("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("cain-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("cain-in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0 });  // 0, not a fraction: a section taller than ~12 screens can never show 8% of itself, so it stayed invisible (black gap)
    items.forEach(function (el) { io.observe(el); });
    // Safety: never leave content hidden if the observer misbehaves.
    setTimeout(function () {
      items.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) el.classList.add("cain-in");
      });
    }, 700);
  }

  /* --------------------------------------------------------- video tabs */
  function video() {
    var v = document.getElementById("cain-training-video");
    var chapters = document.querySelectorAll(".cain-chapter");
    if (!v || !chapters.length) return;
    Array.prototype.forEach.call(chapters, function (btn) {
      btn.addEventListener("click", function () {
        var src = btn.getAttribute("data-src");
        if (!src) return;
        var track = v.querySelector("track");
        if (track && btn.getAttribute("data-captions")) track.src = btn.getAttribute("data-captions");
        v.pause();
        v.src = src;
        if (btn.getAttribute("data-poster")) v.poster = btn.getAttribute("data-poster");
        v.load();
        v.muted = true;
        var p = v.play(); if (p && p.catch) p.catch(function () {});
        Array.prototype.forEach.call(chapters, function (b) { b.classList.toggle("is-active", b === btn); });
        if (btn.getAttribute("data-title")) {
          var t = document.getElementById("cain-video-title");
          if (t) t.textContent = btn.getAttribute("data-title");
        }
      });
    });
  }

  /* ----------------------------------------------------------- key card */
  function keyCard() {
    var get = document.getElementById("cain-key-get");
    var test = document.getElementById("cain-key-test");
    var out = document.getElementById("cain-key-out");
    if (!get || !out) return;
    var NAMES = ["cain_api_key", "cainstudio_api_key", "cain_demo_key"];

    function saved() {
      for (var i = 0; i < NAMES.length; i++) {
        try { var k = localStorage.getItem(NAMES[i]); if (k) return k; } catch (e) {}
      }
      return "";
    }
    function store(k) {
      NAMES.forEach(function (n) { try { localStorage.setItem(n, k); } catch (e) {} });
    }
    function say(kind, html) { out.className = "cain-key-out" + (kind ? " " + kind : ""); out.innerHTML = html; }
    function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
    function api(method, path, body, key) {
      var h = {};
      if (body) h["content-type"] = "application/json";
      if (key) h["X-API-Key"] = key;
      return fetch(path, { method: method, headers: h, body: body ? JSON.stringify(body) : undefined,
        credentials: "omit" }).then(function (r) {
          return r.text().then(function (t) {
            var d; try { d = JSON.parse(t); } catch (e) { d = { raw: t.slice(0, 300) }; }
            return { ok: r.ok, status: r.status, body: d };
          });
        });
    }
    function testKey(k, quiet) {
      if (!k) { say("warn", "No key yet. Click <b>Get a free API key</b>."); return Promise.resolve(false); }
      if (!quiet) say("", "Testing the key against /fabric/usage&hellip;");
      return api("GET", "/fabric/usage", null, k).then(function (r) {
        if (r.ok) {
          var t = r.body && r.body.tier, lim = r.body && r.body.decisions && r.body.decisions.limit;
          say("ok", "&#10003; KEY WORKING &mdash; tier <b>" + esc(t || "free") + "</b>" +
            (lim ? ", " + Number(lim).toLocaleString() + " decisions/month" : "") +
            ". <code>" + esc(k) + "</code>");
          return true;
        }
        if (r.status === 401) {
          say("err", "&#10007; This key is not registered. It was probably minted while billing was down " +
            "(a provisional key never authenticates). <b>Re-issue it below.</b>");
        } else {
          say("warn", "Could not verify the key right now (HTTP " + r.status + "). " +
            esc((r.body && (r.body.detail || r.body.error)) || "try again"));
        }
        return false;
      }).catch(function () { say("warn", "Network error while testing the key. Try again."); return false; });
    }
    function pasteKey(k, provisional) {
      say("ok", "Your key: <code>" + esc(k) + "</code> " +
        '<button class="cain-key-copy" type="button">Copy</button>');
      var cp = out.querySelector(".cain-key-copy");
      if (cp) cp.addEventListener("click", function () {
        var done = function () { cp.textContent = "Copied"; setTimeout(function () { cp.textContent = "Copy"; }, 1500); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(k).then(done, done);
        else { try { var t = document.createElement("textarea"); t.value = k; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); } catch (e) {} done(); }
      });
      store(k);
      if (test) test.disabled = false;
      testKey(k, true).then(function (ok) {
        if (!ok && provisional) say("warn", "The key was minted provisionally. Click Re-issue once billing is reachable.");
      });
    }
    function mint(attempt) {
      get.disabled = true;
      say("", attempt > 1 ? "Re-issuing&hellip;" : "Minting a free key&hellip;");
      api("POST", "/subscribe/free/signup", {}).then(function (r) {
        get.disabled = false;
        if (!r.ok) { say("err", "Could not mint a key: " + esc((r.body && (r.body.detail || r.body.error)) || ("HTTP " + r.status))); return; }
        var k = r.body && r.body.api_key;
        if (!k) { say("err", "The signup response had no api_key. " + esc(JSON.stringify(r.body).slice(0, 160))); return; }
        if (r.body.provisional && attempt < 2) { setTimeout(function () { mint(attempt + 1); }, 1500); return; }
        if (r.body.provisional) {
          say("warn", "Billing is temporarily unreachable, so this key is <b>provisional</b> and will not authenticate. " +
            "Click <b>Get a free API key</b> again in a moment.");
          store(k);
          return;
        }
        pasteKey(k, false);
      }).catch(function () { get.disabled = false; say("err", "Network error while minting a key. Try again."); });
    }

    get.addEventListener("click", function () { mint(1); });
    if (test) test.addEventListener("click", function () { testKey(saved(), false); });
    var existing = saved();
    if (existing) { if (test) test.disabled = false; testKey(existing, true); }
    else say("", "Get a free key below, then this card proves it works against the live API.");
  }

  /* -------------------------------------------------- training animations */
  function animations() {
    var stages = ["WHO", "AUTHORITY", "INTENT", "CONTEXT", "POLICY", "RISK", "TRUST", "DECISION",
      "ENFORCE", "EXECUTE", "EFFECT", "EVIDENCE", "CAUSALITY", "COUNTERFACTUAL", "OUTCOME", "TRUST UPDATE"];
    Array.prototype.forEach.call(document.querySelectorAll("[data-cain-loop]"), function (el) {
      if (el.childElementCount) return;
      stages.forEach(function (s, i) {
        var x = document.createElement("span");
        x.className = "cain-loop-s"; x.style.setProperty("--i", i); x.textContent = s;
        el.appendChild(x);
      });
    });
    var proof = ["DETECT", "ACT", "PROVE", "SIGN", "EXPORT"];
    Array.prototype.forEach.call(document.querySelectorAll("[data-cain-proof-flow]"), function (el) {
      if (el.childElementCount) return;
      proof.forEach(function (s, i) {
        if (i) { var a = document.createElement("i"); a.className = "cain-flow-arrow"; a.textContent = "\u2192"; el.appendChild(a); }
        var x = document.createElement("span");
        x.className = "cain-flow-s"; x.style.setProperty("--i", i); x.textContent = s;
        el.appendChild(x);
      });
    });
  }

  /* ----------------------------------------------- beginner first win */
  function learn() {
    var get = document.getElementById("cain-learn-key");
    var run = document.getElementById("cain-learn-run");
    var kout = document.getElementById("cain-learn-key-out");
    var out = document.getElementById("cain-learn-out");
    function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
    function set(el, kind, html) {
      if (!el) return;
      el.className = "cain-inline-out" + (kind ? " " + kind : "");
      el.innerHTML = html;
    }
    function post(path, body) {
      return fetch(path, { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify(body || {}), credentials: "omit" }).then(function (r) {
          return r.text().then(function (t) {
            var d; try { d = JSON.parse(t); } catch (e) { d = { raw: t.slice(0, 240) }; }
            return { ok: r.ok, status: r.status, body: d };
          });
        });
    }
    if (get) get.addEventListener("click", function () {
      get.disabled = true;
      set(kout, "", "Minting a free key&hellip;");
      post("/subscribe/free/signup", {}).then(function (r) {
        get.disabled = false;
        var k = r.body && r.body.api_key;
        if (!r.ok || !k) {
          set(kout, "err", "Could not mint a key" + (r.body && r.body.detail ? ": " + esc(r.body.detail) : "") + ".");
          return;
        }
        if (r.body.provisional) {
          set(kout, "warn", "Billing was briefly unreachable, so that key is provisional and will not authenticate. Click again in a moment.");
          return;
        }
        try {
          localStorage.setItem("cain_api_key", k);
          localStorage.setItem("cainstudio_api_key", k);
        } catch (e) {}
        set(kout, "ok", "Key: <code>" + esc(k) + "</code> &mdash; copy it now; it is shown once.");
      }).catch(function () { get.disabled = false; set(kout, "err", "Network error while minting a key."); });
    });
    if (run) run.addEventListener("click", function () {
      run.disabled = true;
      set(out, "", "Sending one action through the live engine&hellip;");
      post("/fabric/try?scenario=safe-read", {}).then(function (r) {
        run.disabled = false;
        if (!r.ok) { set(out, "err", "The engine answered HTTP " + r.status + "."); return; }
        var d = r.body || {};
        var v = String(d.verdict || "UNKNOWN");
        var kind = v === "ALLOW" ? "ok" : (v === "DENY" ? "err" : "warn");
        var why = d.why ? " &mdash; " + esc(String(d.why).slice(0, 220)) : "";
        var id = d.decision_id ? " <code>" + esc(d.decision_id) + "</code>" : "";
        set(out, kind, "<b>" + esc(v) + "</b>" + why + id);
      }).catch(function () { run.disabled = false; set(out, "err", "Network error while sending the action."); });
    });
    var tabs = document.querySelectorAll(".cain-code-tab");
    Array.prototype.forEach.call(tabs, function (b) {
      b.addEventListener("click", function () {
        var want = b.getAttribute("data-code");
        Array.prototype.forEach.call(tabs, function (x) { x.classList.toggle("is-active", x === b); });
        ["curl", "python", "ts"].forEach(function (k) {
          var el = document.getElementById("cain-code-" + k);
          if (el) el.hidden = k !== want;
        });
      });
    });
  }

  function boot() { motion(); video(); keyCard(); animations(); learn(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
