/* CAIN-42 ADVANCED WORK STATION — governed operator terminal.
   Live data:
     /workstation-feed.json         15 governed source agents (every 15 min)
     /workstation-agents.json       agent heartbeats
     /workstation-roster.json       the 15 agents and their authority scopes
     /workstation-governance.json   CAIN kernel receipts + hash chain + signed proofs
     /workstation-operator.json     the founder's server-timestamped shift ledger
     /workstation-money-map.json    160 ways people make money with AI agents
     /workstation-integrations.json apps to wire into CAIN
     /workstation-agenda.json       today's plan
     /workstation-opportunities.json
     /workstation-arsenal.json
   Shift/checkmarks/pipeline/pins live in this browser. Server receipts only when the
   operator key is armed; otherwise the cockpit says "local only". */
(function () {
  "use strict";
  var root = document.getElementById("cain-workstation");
  if (!root) return;
  var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var OPERATOR = "Founder";
  var DATA = {
    agenda: "/workstation-agenda.json", agents: "/workstation-agents.json", feed: "/workstation-feed.json",
    opps: "/workstation-opportunities.json", arsenal: "/workstation-arsenal.json",
    money: "/workstation-money-map.json", roster: "/workstation-roster.json",
    integrations: "/workstation-integrations.json", gov: "/workstation-governance.json",
    operator: "/workstation-operator.json", products: "/workstation-products.json",
    revenue: "/workstation-revenue.json", sales: "/workstation-sales-tools.json",
    tech: "/workstation-technology.json"
  };

  /* ---------------------------------------------------------------- helpers */
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem("cws:" + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem("cws:" + k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem("cws:" + k); } catch (e) {} }
  };
  function $(s) { return root.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(root.querySelectorAll(s)); }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function on(n, ev, fn) { if (n) n.addEventListener(ev, fn); return n; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function pad(n) { return String(n).padStart(2, "0"); }
  function getJSON(path) {
    return fetch(path + "?t=" + Math.floor(Date.now() / 60000), { credentials: "same-origin", cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function copyText(text, label) {
    function done() { toast((label || "Copied") + " ✓"); sound("confirm"); }
    function fallback() {
      var ta = el("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { toast("Copy failed — select manually", true); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(fallback);
    else fallback();
  }
  var toastTimer = null;
  function toast(msg, isErr) {
    var t = $("[data-cws=toast]"); if (!t) return;
    t.textContent = msg; t.className = "cws-toast cws-show" + (isErr ? " cws-err" : "");
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.className = "cws-toast"; }, 3200);
  }
  function ptParts(d) {
    var f = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
    var o = {}; f.formatToParts(d || new Date()).forEach(function (p) { o[p.type] = p.value; });
    if (o.hour === "24") o.hour = "00"; return o;
  }
  function ptDay() { var p = ptParts(); return p.year + "-" + p.month + "-" + p.day; }
  function ptLabel() { var p = ptParts(), days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]; var d = new Date(ptDay() + "T12:00:00Z"); return days[d.getUTCDay()] + " " + p.year + "-" + p.month + "-" + p.day; }
  function ptMinutes() { var p = ptParts(); return Number(p.hour) * 60 + Number(p.minute); }
  function isoWeek() {
    var d = new Date(ptDay() + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 3 - ((d.getUTCDay() + 6) % 7));
    var w1 = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
    return d.getUTCFullYear() + "-W" + String(1 + Math.round(((d - w1) / 864e5 - 3 + ((w1.getUTCDay() + 6) % 7)) / 7)).padStart(2, "0");
  }
  function ago(iso) {
    var s = (Date.now() - Date.parse(iso)) / 1000; if (!isFinite(s)) return "never";
    if (s < 0) return "just now";
    if (s < 90) return "just now"; if (s < 5400) return Math.round(s / 60) + " min ago";
    if (s < 172800) return Math.round(s / 3600) + " h ago"; return Math.round(s / 86400) + " d ago";
  }
  function shortHash(h, n) { return h ? String(h).slice(0, n || 12) + "…" : "—"; }
  function countUp(node, to, prefix) {
    if (!node) return; to = Math.round(Number(to) || 0); prefix = prefix || "";
    if (REDUCED) { node.textContent = prefix + to.toLocaleString(); return; }
    var from = Number(node.getAttribute("data-v") || 0), t0 = performance.now();
    node.setAttribute("data-v", to);
    (function step(t) {
      var k = Math.min(1, (t - t0) / 650), v = from + (to - from) * (1 - Math.pow(1 - k, 3));
      node.textContent = prefix + Math.round(v).toLocaleString();
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  function ring(host, frac, color) {
    if (!host) return;
    var NS = "http://www.w3.org/2000/svg", r = 34, c = 2 * Math.PI * r, svg = host.querySelector("svg");
    if (!svg) {
      svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "0 0 80 80"); svg.setAttribute("aria-hidden", "true");
      var bg = document.createElementNS(NS, "circle"); bg.setAttribute("cx", 40); bg.setAttribute("cy", 40); bg.setAttribute("r", r); bg.setAttribute("class", "cws-ring-bg");
      var fg = document.createElementNS(NS, "circle"); fg.setAttribute("cx", 40); fg.setAttribute("cy", 40); fg.setAttribute("r", r); fg.setAttribute("class", "cws-ring-fg");
      fg.setAttribute("stroke-dasharray", c); fg.setAttribute("stroke-dashoffset", c); fg.setAttribute("transform", "rotate(-90 40 40)");
      svg.appendChild(bg); svg.appendChild(fg); host.insertBefore(svg, host.firstChild);
    }
    var f = svg.querySelector(".cws-ring-fg");
    f.style.stroke = color; f.setAttribute("stroke-dashoffset", c * (1 - clamp(frac, 0, 1)));
  }
  function b64bytes(s) { var bin = atob(s), out = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }
  function hex(bytes) { return Array.prototype.map.call(new Uint8Array(bytes), function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); }
  function sha256Text(s) { return crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)).then(hex); }
  function initials(name) {
    var parts = String(name || "?").replace(/[^A-Za-z0-9 ]/g, " ").trim().split(/\s+/).filter(Boolean);
    return (parts[0] || "?").slice(0, 1) + (parts[1] ? parts[1].slice(0, 1) : "").toUpperCase();
  }
  function appIcon(slug, name, big) {
    var wrap = el("span", "cws-icon" + (big ? " cws-icon-big" : "") + (slug ? "" : " cws-icon-mono"));
    if (slug) {
      var i = el("i", "cws-icon-mask");
      i.style.setProperty("--icon", "url('/workstation-icons/" + slug + ".svg')");
      wrap.appendChild(i);
    } else wrap.textContent = initials(name);
    return wrap;
  }
  var RAIL = [
    ["Sales Desk", "", "/sales-desk.html", "The 3 daily products, scripts, quotes and checklists"],
    ["Upwork", "upwork", "https://www.upwork.com/", "Post the 20 verification challenges; hire reviewers"],
    ["Fiverr", "fiverr", "https://www.fiverr.com/", "Post a project brief or request custom offers from reviewers"],
    ["LinkedIn", "linkedin", "https://www.linkedin.com/", "Buyer research and warm paths"],
    ["Facebook", "facebook", "https://www.facebook.com/", "Communities and local groups"],
    ["GitHub", "github", "https://github.com/", "Bounties, repos and code you audit"],
    ["X", "x", "https://x.com/", "Launches, builders and real-time demand"],
    ["Hugging Face", "huggingface", "https://huggingface.co/", "Models, Spaces and AI builders"],
    ["WhatsApp", "whatsapp", "https://web.whatsapp.com/", "Where SMB buyers reply"],
    ["Telegram", "telegram", "https://web.telegram.org/", "Builder groups and alerts"],
    ["Gmail", "gmail", "https://mail.google.com/", "Send every draft"],
    ["Zoom", "zoom", "https://zoom.us/start/videomeeting", "Live video sales streams"],
    ["Google Meet", "googlemeet", "https://meet.google.com/", "Zero-friction video calls"],
    ["Slack", "slack", "https://slack.com/", "Team and client channels"],
    ["Discord", "discord", "https://discord.com/", "Communities and support"],
    ["Notion", "notion", "https://www.notion.so/", "Proposals, notes, runbooks"],
    ["HubSpot", "hubspot", "https://www.hubspot.com/", "CRM and sequences"],
    ["Stripe", "stripe", "https://dashboard.stripe.com/payment-links", "Get paid"],
    ["Calendly", "calendly", "https://calendly.com/", "Book discovery calls"],
    ["OpenAI", "openai", "https://platform.openai.com/", "Actor models"],
    ["Anthropic", "anthropic", "https://console.anthropic.com/", "Claude actor models"],
    ["Google Gemini", "googlegemini", "https://gemini.google.com/", "Google Gemini multimodal agent functions"],
    ["Grok", "grok", "https://x.com/i/grok", "xAI Grok autonomous model intelligence"],
    ["Copilot", "copilot", "https://copilot.microsoft.com/", "Microsoft Copilot agent runtime"],
    ["Perplexity", "perplexity", "https://www.perplexity.ai/", "Perplexity AI deep research and citations"],
    ["Hacker News", "hackernews", "https://news.ycombinator.com/", "Show HN launches and Who is Hiring"],
    ["Reddit", "reddit", "https://www.reddit.com/r/LocalLLaMA/", "LocalLLaMA and r/forhire builder demand"],
    ["YouTube", "youtube", "https://www.youtube.com/", "Video demos and visual proof streams"],
    ["Instagram", "instagram", "https://www.instagram.com/", "Visual brand proof cards"],
    ["n8n", "n8n", "https://n8n.io/", "Client workflow automation"],
    ["Zapier", "zapier", "https://zapier.com/", "Glue without code"]
  ];
  function renderAppRail() {
    var box = $("[data-cws=app-rail]"); if (!box) return; box.textContent = "";
    RAIL.forEach(function (r) {
      var a = el("a", "cws-rail-app"); a.href = r[2]; a.target = "_blank"; a.rel = "noopener"; a.title = r[0] + " — " + r[3];
      a.appendChild(appIcon(r[1], r[0])); var s = el("span", null, r[0]); a.appendChild(s); box.appendChild(a);
    });
  }

  /* ---------------------------------------------------------------- sound */
  var Sound = (function () {
    var ctx = null, master = null, muted = store.get("muted", false);
    function ensure() {
      if (!ctx) {
        var C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
        ctx = new C(); master = ctx.createGain(); master.gain.value = 0.16; master.connect(ctx.destination);
      }
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    }
    function tone(type, f0, f1, dur, peak, delay) {
      var c = ensure(); if (!c) return;
      var t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(Math.max(30, f0), t);
      o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.03);
    }
    function noise(dur, peak, delay, freq) {
      var c = ensure(); if (!c) return;
      var t = c.currentTime + (delay || 0), len = Math.max(1, Math.floor(c.sampleRate * dur));
      var buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = c.createBufferSource(); src.buffer = buf;
      var f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq || 1800; f.Q.value = 0.8;
      var g = c.createGain(); g.gain.value = peak; src.connect(f); f.connect(g); g.connect(master); src.start(t);
    }
    var P = {
      click: function () { var r = 0.9 + Math.random() * 0.35; tone("square", 480 * r, 210 * r, 0.045, 0.05); },
      power: function () { tone("sawtooth", 70, 380, 0.22, 0.07); tone("sine", 180, 720, 0.18, 0.04, 0.04); },
      coin: function () { tone("sine", 880, 880, 0.08, 0.06); tone("sine", 1320, 1320, 0.14, 0.05, 0.07); },
      scan: function () { tone("sine", 280, 1400, 0.18, 0.045); noise(0.08, 0.02, 0, 2600); },
      send: function () { noise(0.16, 0.05, 0, 1500); tone("sine", 620, 980, 0.16, 0.04, 0.03); },
      confirm: function () { [523, 659, 784].forEach(function (f, i) { tone("sine", f, f, 0.12, 0.045, i * 0.055); }); },
      glitch: function () { for (var i = 0; i < 5; i++) tone(i % 2 ? "square" : "sawtooth", 90 + Math.random() * 900, 60 + Math.random() * 500, 0.035, 0.035, i * 0.035); },
      laser: function () { tone("sawtooth", 1600, 180, 0.18, 0.055); tone("sine", 900, 300, 0.12, 0.03, 0.03); },
      data: function () { for (var i = 0; i < 4; i++) tone("square", 1200 + i * 220, 1200 + i * 220, 0.03, 0.026, i * 0.045); },
      boot: function () { [110, 165, 220, 330, 440, 660].forEach(function (f, i) { tone("sine", f, f * 1.5, 0.22, 0.04, i * 0.1); }); noise(0.3, 0.02, 0, 900); },
      alert: function () { tone("square", 220, 220, 0.1, 0.06); tone("square", 220, 220, 0.1, 0.06, 0.16); },
      chime: function () { tone("sine", 1046, 1046, 0.18, 0.035); tone("sine", 1568, 1568, 0.25, 0.03, 0.1); },
      spin: function () { for (var i = 0; i < 8; i++) tone("square", 300 + i * 90, 300 + i * 90, 0.03, 0.025, i * 0.05); },
      error: function () { tone("sawtooth", 180, 90, 0.25, 0.06); }
    };
    function play(name) {
      if (muted) return;
      try { (P[name] || P.click)(); } catch (e) {}
    }
    function toggle() {
      muted = !muted; store.set("muted", muted);
      var b = $("[data-cws=sound-btn]");
      if (b) { b.textContent = muted ? "🔇 MUTED" : "🔊 SOUND"; b.setAttribute("aria-pressed", muted ? "true" : "false"); }
      if (!muted) play("confirm");
      return muted;
    }
    return { play: play, toggle: toggle, isMuted: function () { return muted; } };
  })();
  function sound(n) { Sound.play(n); }
  var SFX_BY_CLASS = [
    ["cws-btn-primary", "power"], ["cws-spinbtn", "spin"], ["cws-tab", "scan"], ["cws-deck-tabs", "laser"],
    ["cws-mini", "click"], ["cws-open", "data"], ["cws-demo", "scan"], ["cws-pin", "coin"], ["cws-shift", "power"]
  ];
  root.addEventListener("pointerdown", function (e) {
    var t = e.target.closest ? e.target.closest("button,a,[data-sfx],.cws-card") : null;
    if (!t) return;
    var n = t.getAttribute("data-sfx");
    if (!n) {
      for (var i = 0; i < SFX_BY_CLASS.length; i++) if (t.closest("." + SFX_BY_CLASS[i][0])) { n = SFX_BY_CLASS[i][1]; break; }
    }
    sound(n || (Math.random() < 0.16 ? "glitch" : "click"));
  }, true);

  /* ---------------------------------------------------------------- matrix rain */
  var matrix = (function () {
    var canvas = document.getElementById("cws-matrix"), ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
    var drops = [], w = 0, h = 0, size = 15, timer = null, visible = true;
    var on = store.get("matrix", true) && !REDUCED;
    function resize() {
      if (!canvas) return;
      var r = root.getBoundingClientRect();
      w = canvas.width = Math.max(320, Math.floor(r.width));
      h = canvas.height = Math.max(600, Math.floor(r.height));
      var cols = Math.ceil(w / size); drops = [];
      for (var i = 0; i < cols; i++) drops.push(Math.random() * -h / 18);
      size = w < 700 ? 12 : 16;
    }
    function frame() {
      if (!ctx || !visible || !on) return;
      ctx.fillStyle = "rgba(2, 7, 4, 0.14)"; ctx.fillRect(0, 0, w, h);
      ctx.font = size + "px monospace"; ctx.textAlign = "center";
      for (var i = 0; i < drops.length; i++) {
        var ch = Math.random() < 0.82 ? (Math.random() < 0.5 ? "0" : "1") : String.fromCharCode(0x30A0 + Math.random() * 96 | 0);
        var y = drops[i] * size;
        var alpha = 0.28 + Math.random() * 0.5;
        ctx.fillStyle = "rgba(57,255,136," + alpha.toFixed(2) + ")";
        ctx.fillText(ch, i * size + size / 2, y);
        if (y > h && Math.random() > 0.975) drops[i] = 0;
        drops[i] += 0.62 + Math.random() * 0.9;
      }
    }
    function start() { if (timer || !on) return; timer = setInterval(frame, REDUCED ? 900 : 46); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function toggle() {
      on = !on; store.set("matrix", on);
      var b = $("[data-cws=matrix-btn]");
      if (b) { b.textContent = on ? "01 RAIN" : "01 OFF"; b.setAttribute("aria-pressed", on ? "true" : "false"); }
      if (on) { resize(); start(); } else stop();
      sound(on ? "data" : "click");
    }
    if (canvas) {
      resize(); start();
      window.addEventListener("resize", function () { resize(); });
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (ents) { visible = ents[0].isIntersecting; if (visible) start(); else stop(); }, { threshold: 0.01 }).observe(root);
      }
      var b = $("[data-cws=matrix-btn]"); if (b) b.setAttribute("aria-pressed", on ? "true" : "false");
    }
    return { toggle: toggle, isOn: function () { return on; } };
  })();

  /* ---------------------------------------------------------------- shift + operator attestation */
  var wk = isoWeek();
  var shift = store.get("shift:" + wk, { ms: 0, start: null, days: {}, sessions: [] });
  var GOAL_H = 50;
  var opKey = store.get("opkey", "");
  var sessionId = shift.session || null;
  var operatorDoc = null;
  var lastReceipt = null;
  var pendingMetrics = { sent: 0, replies: 0, calls: 0, proposals: 0, delivered: 0, paid: 0, agent_actions: 0 };
  function shiftMs() { return shift.ms + (shift.start ? Date.now() - shift.start : 0); }
  function todayMs() { var d = shift.days[ptDay()] || 0; return d + (shift.start ? Date.now() - Math.max(shift.start, startOfPtDay()) : 0); }
  function startOfPtDay() { return Date.now() - ptMinutes() * 60000 - Number(ptParts().second) * 1000; }
  function fmtH(ms) { var m = Math.floor(ms / 60000); return Math.floor(m / 60) + "h " + pad(m % 60) + "m"; }
  function newSession() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "s-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }
  function postOperator(event, metrics) {
    if (!opKey) return Promise.resolve({ ok: false, reason: "no password" });
    var body = { event: event, session_id: sessionId || newSession(), client_at: new Date().toISOString(), metrics: metrics || {} };
    return fetch("/workstation/operator/event", {
      method: "POST", credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-Operator-Key": opKey },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, body: j }; }); });
  }
  function attest(event, metrics) {
    if (!opKey || !sessionId) return;
    postOperator(event, metrics).then(function (res) {
      if (!res.ok) {
        var d = (res.body && res.body.detail) || res.body || {};
        toast("Ledger refused: " + (d.error || res.status), true);
        sound("error"); return;
      }
      lastReceipt = res.body.receipt || null;
      operatorDoc = Object.assign({}, operatorDoc || {}, { summary: res.body.summary, chain: res.body.chain, receipts: (operatorDoc && operatorDoc.receipts || []).concat([lastReceipt]) });
      renderOperatorProof();
      renderStatus();
    }).catch(function () { /* local-only; the cockpit shows it */ });
  }
  function startShift(fromBoot) {
    if (shift.start) return;
    sessionId = newSession();
    shift.start = Date.now(); shift.session = sessionId;
    store.set("shift:" + wk, shift);
    paintShift();
    // The boot card's own "CLOCK IN & ENTER" must not re-open the card it just closed.
    if (!fromBoot) showBoot("clock-in");
    sound("boot"); pushPulse("SHIFT STARTED · session " + sessionId.slice(0, 8));
    attest("clock_in", {});
    startHeartbeat();
  }
  function endShift() {
    if (!shift.start) return;
    var now = Date.now(), dayStart = startOfPtDay(), part = now - Math.max(shift.start, dayStart);
    shift.ms += now - shift.start; shift.days[ptDay()] = (shift.days[ptDay()] || 0) + part; shift.start = null;
    store.set("shift:" + wk, shift);
    paintShift(); stopHeartbeat();
    var m = Object.assign({}, pendingMetrics); pendingMetrics = { sent: 0, replies: 0, calls: 0, proposals: 0, delivered: 0, paid: 0, agent_actions: 0 };
    attest("clock_out", m);
    pushPulse("SHIFT ENDED · " + fmtH(part) + " this session");
    toast("Shift logged · " + fmtH(part) + (opKey ? " · signed receipt requested" : " · local only (no password)"));
    sound("chime");
  }
  function toggleShift() { if (shift.start) endShift(); else startShift(); }
  var heartbeatTimer = null;
  function startHeartbeat() {
    stopHeartbeat();
    heartbeatTimer = setInterval(function () { if (shift.start) attest("heartbeat", {}); }, 10 * 60 * 1000);
  }
  function stopHeartbeat() { if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; } }
  function paintShift() {
    var btn = $("[data-cws=shift-btn]"); if (!btn) return;
    btn.textContent = shift.start ? "■ CLOCK OUT" : "▶ CLOCK IN";
    btn.classList.toggle("cws-on", !!shift.start);
    root.classList.toggle("cws-live", !!shift.start);
    var st = $("[data-cws=shift-state]"); if (st) st.textContent = shift.start ? "LIVE · " + fmtH(Date.now() - shift.start) : "OFFLINE";
    var td = $("[data-cws=shift-today]"); if (td) td.textContent = fmtH(todayMs()) + " today";
    var wkn = $("[data-cws=shift-week]"); if (wkn) wkn.textContent = fmtH(shiftMs());
    var left = $("[data-cws=shift-left]"); if (left) left.textContent = Math.max(0, GOAL_H - shiftMs() / 3600000).toFixed(1) + " h to " + GOAL_H;
    ring($("[data-cws=ring-hours]"), shiftMs() / (GOAL_H * 3600000), "var(--cws-accent)");
    var w = $("[data-cws=welcome]"); if (w) w.textContent = shift.start ? "WELCOME BACK, FOUNDER" : "WELCOME, FOUNDER";
    renderNextAction();
  }

  /* ---------------------------------------------------------------- boot / welcome */
  function showBoot(mode) {
    var b = $("[data-cws=boot]"); if (!b) return;
    var now = ptParts(), already = !!shift.start;
    var title = mode === "clock-in" ? "WELCOME BACK" : "WELCOME";
    var lines = [
      "<b>[ OK ]</b> CAIN-42 trust kernel .......... ONLINE",
      "<b>[ OK ]</b> 15 governed scan agents ....... ARMED",
      "<b>[ OK ]</b> host allowlists ............... ENFORCED",
      "<b>[ OK ]</b> evidence chain ................ " + (gov ? shortHash(gov.chain && gov.chain.head, 16) : "WAITING"),
      "<b>[ OK ]</b> operator identity ............. " + esc(OPERATOR.toUpperCase()),
      "<b>[ " + (opKey ? "OK" : "--") + " ]</b> signed shift receipts ........ " + (opKey ? "PASSWORD SET" : "OPTIONAL — ENTER WITHOUT IT"),
      "<b>[..]</b> loading 160 money models, 15 agents, live feeds…"
    ];
    b.hidden = false;
    b.innerHTML = '<div class="cws-boot-card" role="dialog" aria-modal="true" aria-labelledby="cws-boot-title">' +
      '<div class="cws-boot-kicker">FIRME AI CORPORATION // CAIN-42 CONTROL PLANE // ' + esc(ptLabel()) + '</div>' +
      '<h3 id="cws-boot-title">' + title + ', <span class="cws-boot-name">FOUNDER</span></h3>' +
      '<div class="cws-boot-log"></div>' +
      '<div class="cws-boot-actions">' +
      '<div class="cws-boot-key"><input type="password" autocomplete="off" spellcheck="false" placeholder="Enter password" aria-label="Enter password"><button type="button" class="cws-btn cws-btn-small" data-boot="arm">SAVE PASSWORD</button></div>' +
      '<button type="button" class="cws-btn cws-btn-primary" data-boot="enter">' + (already ? "ENTER THE FLOOR ▶" : "CLOCK IN & ENTER ▶") + '</button>' +
      '</div><p class="cws-boot-note"><b>No password? Leave it blank and press CLOCK IN &amp; ENTER.</b> The password is optional; it only adds signed, server-attested shift receipts. Without it, the shift timer stays local to this browser. Set or rotate it on the server in <code>artifacts/workstation/operator.key</code>.</p></div>';
    var log = b.querySelector(".cws-boot-log"), i = 0;
    function add() {
      if (i >= lines.length) return;
      var d = el("div"); d.innerHTML = lines[i++]; log.appendChild(d); log.scrollTop = log.scrollHeight;
      if (!REDUCED) setTimeout(add, 140 + Math.random() * 120);
    }
    add();
    var inp = b.querySelector("input"); inp.value = opKey || "";
    function arm() {
      var v = inp.value.trim();
      if (!v) { toast("No password needed — press CLOCK IN & ENTER. The password is optional.", false); return; }
      opKey = v; store.set("opkey", v); toast("Password saved in this browser"); sound("confirm"); renderOperatorProof();
    }
    b.querySelector('[data-boot="arm"]').addEventListener("click", arm);
    b.querySelector('[data-boot="enter"]').addEventListener("click", function () {
      if (inp.value.trim() && inp.value.trim() !== opKey) { opKey = inp.value.trim(); store.set("opkey", opKey); }
      b.hidden = true; sessionStorage.setItem("cws-entered", "1"); store.set("operator", true);
      if (!shift.start) startShift(true); else { paintShift(); }
      sound("power"); pushPulse("OPERATOR ENTERED THE FLOOR");
    });
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") b.querySelector('[data-boot="enter"]').click(); });
    if (!REDUCED) sound("boot");
  }

  /* ---------------------------------------------------------------- clock / agenda */
  function paintClock() {
    var p = ptParts(), c = $("[data-cws=clock]");
    if (c) c.textContent = p.hour + ":" + p.minute + ":" + p.second;
    var dt = $("[data-cws=ptdate]"); if (dt) dt.textContent = ptLabel();
    paintShift(); markNow(); paintCountdown();
  }
  var agenda = null, agendaDone = store.get("agenda:" + ptDay(), {});
  var FALLBACK = { date: ptDay(), fallback: true, blocks: [
    { time: "08:00", mins: 30, title: "Read the overnight output", detail: "Lead drafts, the live feed, agent lights, governance receipts." },
    { time: "08:30", mins: 120, title: "Outreach: send 10–20 personal emails", detail: "Before any building." },
    { time: "10:30", mins: 60, title: "Bid on 5 gigs from the live feed", detail: "" },
    { time: "11:30", mins: 30, title: "Follow-ups", detail: "Day-4 follow-ups." },
    { time: "13:00", mins: 180, title: "Deliver paid work, or double outreach", detail: "" },
    { time: "17:00", mins: 45, title: "Publish one proof post", detail: "" },
    { time: "17:45", mins: 15, title: "Log the scoreboard", detail: "" } ] };
  function toMin(t) { var a = t.split(":"); return Number(a[0]) * 60 + Number(a[1]); }
  function renderAgenda() {
    var box = $("[data-cws=agenda]"); if (!box) return;
    var a = agenda && agenda.date === ptDay() ? agenda : (agenda ? Object.assign({}, agenda, { stale: true }) : FALLBACK);
    box.textContent = "";
    var head = el("p", "cws-small");
    head.textContent = a.fallback ? "Agenda agent hasn't published yet — standard day below." :
      a.stale ? "Showing " + a.date + " · today's agenda arrives at 8:00 a.m. Pacific." :
      "Built " + ago(a.built) + " · " + (a.counts ? a.counts.drafts_today + " lead drafts · " + a.counts.web_openings + " web openings · " + a.counts.queued + " jobs queued" : "");
    box.appendChild(head);
    var ol = el("ol", "cws-agenda");
    a.blocks.forEach(function (b, i) {
      var li = el("li"); li.setAttribute("data-start", toMin(b.time)); li.setAttribute("data-end", toMin(b.time) + (b.mins || 30));
      var lab = el("label"), cb = el("input"); cb.type = "checkbox"; cb.checked = !!agendaDone[i];
      cb.addEventListener("change", function () { agendaDone[i] = cb.checked; store.set("agenda:" + ptDay(), agendaDone); li.classList.toggle("cws-done", cb.checked); paintAgendaBar(a); });
      li.classList.toggle("cws-done", cb.checked);
      lab.appendChild(cb); lab.appendChild(el("time", null, b.time)); lab.appendChild(el("b", null, b.title));
      li.appendChild(lab);
      if (b.detail) li.appendChild(el("p", "cws-small", b.detail));
      if (b.links && b.links.length) {
        var ul = el("ul", "cws-links");
        b.links.forEach(function (l) {
          var x = el("li"), aa = el("a", null, l.title); aa.href = l.url;
          if (/^https?:/.test(l.url)) { aa.target = "_blank"; aa.rel = "noopener"; }
          else aa.addEventListener("click", function (e) { e.preventDefault(); var s = $("[data-cws=search]"); if (s) { s.value = l.title.split(" — ")[0]; s.dispatchEvent(new Event("input")); s.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "center" }); } });
          x.appendChild(aa); if (l.step) x.appendChild(el("span", "cws-small", " → " + l.step)); ul.appendChild(x);
        });
        li.appendChild(ul);
      }
      ol.appendChild(li);
    });
    box.appendChild(ol);
    var prog = el("div", "cws-progress"); prog.appendChild(el("span")); box.appendChild(prog);
    box.appendChild(el("p", "cws-small cws-agenda-count"));
    paintAgendaBar(a); markNow();
  }
  function paintAgendaBar(a) {
    var n = a.blocks.filter(function (_, i) { return agendaDone[i]; }).length;
    var bar = root.querySelector("[data-cws=agenda] .cws-progress span"); if (bar) bar.style.width = Math.round(100 * n / a.blocks.length) + "%";
    var c = root.querySelector(".cws-agenda-count"); if (c) c.textContent = n + " of " + a.blocks.length + " blocks done";
    var k = $("[data-cws=agenda-kpi]"); if (k) k.textContent = n + "/" + a.blocks.length;
  }
  function markNow() {
    var m = ptMinutes(), now = null;
    root.querySelectorAll(".cws-agenda > li").forEach(function (li) {
      var on = m >= Number(li.getAttribute("data-start")) && m < Number(li.getAttribute("data-end"));
      li.classList.toggle("cws-now", on); if (on) now = li;
    });
    var nb = $("[data-cws=now-block]");
    if (nb) nb.textContent = now ? now.querySelector("b").textContent : (m < 480 ? "Shift starts 8:00" : m >= 1080 ? "Day done — log the scoreboard" : "Between blocks");
  }
  function paintCountdown() {
    var next = new Date(Math.ceil(Date.now() / 900000) * 900000), s = Math.max(0, Math.floor((next - Date.now()) / 1000));
    var n = $("[data-cws=scan-countdown]"); if (n) n.textContent = pad(Math.floor(s / 60)) + ":" + pad(s % 60);
  }

  /* ---------------------------------------------------------------- score + payments + dials */
  var SCORE = [["sent", "Emails sent"], ["replies", "Replies"], ["calls", "Calls"], ["proposals", "Proposals"], ["delivered", "Delivered"], ["paid", "$ paid"]];
  var sc = store.get("score:" + wk, {});
  var moneyGoal = store.get("moneyGoal", 1500);
  var payments = store.get("payments", []);
  function paintMoney() {
    var paid = Number(sc.paid || 0);
    countUp($("[data-cws=money]"), paid, "$");
    var mg = $("[data-cws=money-goal]"); if (mg) mg.textContent = "of $" + Number(moneyGoal).toLocaleString() + " this week";
    ring($("[data-cws=ring-money]"), paid / (moneyGoal || 1), "var(--cws-gold)");
    var sent = Number(sc.sent || 0);
    countUp($("[data-cws=sent]"), sent);
    ring($("[data-cws=ring-sent]"), sent / 100, "var(--cws-accent2)");
    renderKpiWall(); renderNextAction();
  }
  (function buildScore() {
    var box = $("[data-cws=score]"); if (!box) return;
    box.appendChild(el("p", "cws-small", "Week " + wk + " · floor: 100 emails, 2 calls, 2 proposals, 1 paid delivery"));
    var grid = el("div", "cws-score");
    SCORE.forEach(function (s) {
      var cell = el("label", "cws-score-cell"), row = el("div", "cws-step"), minus = el("button", null, "−"), inp = el("input"), plus = el("button", null, "+");
      minus.type = plus.type = "button"; minus.setAttribute("aria-label", "Minus one " + s[1]); plus.setAttribute("aria-label", "Plus one " + s[1]);
      inp.type = "number"; inp.min = "0"; inp.value = sc[s[0]] || 0; inp.setAttribute("aria-label", s[1]);
      function save(v) { sc[s[0]] = Math.max(0, Number(v) || 0); inp.value = sc[s[0]]; store.set("score:" + wk, sc); paintMoney(); }
      inp.addEventListener("change", function () { save(inp.value); });
      minus.addEventListener("click", function () { save(Number(inp.value) - 1); });
      plus.addEventListener("click", function () { save(Number(inp.value) + (s[0] === "paid" ? 100 : 1)); });
      row.appendChild(minus); row.appendChild(inp); row.appendChild(plus);
      cell.appendChild(row); cell.appendChild(el("span", null, s[1] + (s[0] === "paid" ? " (+ adds $100)" : ""))); grid.appendChild(cell);
    });
    box.appendChild(grid);
    var g = el("label", "cws-goal"), gi = el("input"); gi.type = "number"; gi.min = "0"; gi.value = moneyGoal;
    gi.addEventListener("change", function () { moneyGoal = Math.max(1, Number(gi.value) || 1500); store.set("moneyGoal", moneyGoal); paintMoney(); });
    g.appendChild(document.createTextNode("Weekly $ goal ")); g.appendChild(gi); box.appendChild(g);
    var payBtn = el("button", "cws-btn cws-btn-small", "$ LOG PAYMENT");
    payBtn.type = "button"; payBtn.setAttribute("data-sfx", "coin");
    payBtn.style.marginTop = "8px";
    payBtn.addEventListener("click", function () {
      var amt = Number(prompt("Payment amount in USD:", "500"));
      if (!amt || amt <= 0) return;
      var what = prompt("What was paid for?", "Fabrication audit") || "paid work";
      sc.paid = Number(sc.paid || 0) + amt; store.set("score:" + wk, sc);
      payments.unshift({ at: new Date().toISOString(), amount: amt, what: what }); payments = payments.slice(0, 100); store.set("payments", payments);
      pendingMetrics.paid += amt; attest("action", { paid: amt });
      paintMoney(); renderPayments(); sound("coin"); toast("+$" + amt.toLocaleString() + " logged"); pushPulse("PAYMENT +$" + amt.toLocaleString() + " · " + what);
    });
    box.appendChild(payBtn);
  })();
  function renderPayments() {
    var box = $("[data-cws=payledger]"); if (!box) return; box.textContent = "";
    if (!payments.length) { box.appendChild(el("p", "cws-small", "No payments logged yet. A signed audit is the fastest first sale.")); return; }
    var ul = el("ul", "cws-pulse-list");
    payments.slice(0, 8).forEach(function (p) { var li = el("li"); li.appendChild(el("time", null, new Date(p.at).toLocaleDateString())); li.appendChild(el("b", null, "$" + Number(p.amount).toLocaleString() + " ")); li.appendChild(document.createTextNode("· " + p.what)); ul.appendChild(li); });
    box.appendChild(ul);
  }
  function logPayment(amt, what) {
    amt = Number(amt); if (!amt || amt <= 0) return;
    sc.paid = Number(sc.paid || 0) + amt; store.set("score:" + wk, sc);
    payments.unshift({ at: new Date().toISOString(), amount: amt, what: what || "paid work" }); payments = payments.slice(0, 100); store.set("payments", payments);
    pendingMetrics.paid += amt; attest("action", { paid: amt });
    paintMoney(); renderPayments(); sound("coin"); toast("+$" + amt.toLocaleString() + " logged"); pushPulse("PAYMENT +$" + amt.toLocaleString() + " · " + (what || "paid work"));
    renderQuickSell();
  }

  var dialState = store.get("dials", { rate: 125, hours: 10, days: 5, close: 25, deal: 2500 });
  function renderDials() {
    var box = $("[data-cws=dials]"); if (!box) return; box.textContent = "";
    var defs = [["rate", "Hourly rate", 40, 400, "$"], ["hours", "Hours / day", 1, 16, "h"], ["days", "Days / week", 1, 7, "d"], ["close", "Close rate", 1, 100, "%"], ["deal", "Average deal", 250, 25000, "$"]];
    var wrap = el("div", "cws-dials");
    defs.forEach(function (d) {
      var row = el("div", "cws-dial"), lab = el("label"), b = el("b", null, dialState[d[0]] + (d[4] === "$" ? "" : d[4]));
      lab.appendChild(document.createTextNode(d[1])); lab.appendChild(b);
      var inp = el("input"); inp.type = "range"; inp.min = d[2]; inp.max = d[3]; inp.value = dialState[d[0]]; inp.setAttribute("aria-label", d[1]);
      inp.addEventListener("input", function () { dialState[d[0]] = Number(inp.value); b.textContent = inp.value + (d[4] === "$" ? "" : d[4]); store.set("dials", dialState); paintProjection(); });
      row.appendChild(lab); row.appendChild(inp); wrap.appendChild(row);
    });
    box.appendChild(wrap);
    var proj = el("div", "cws-projection"); proj.setAttribute("data-cws", "projection"); box.appendChild(proj);
    paintProjection();
  }
  function paintProjection() {
    var p = $("[data-cws=projection]"); if (!p) return; p.textContent = "";
    var weekHours = dialState.hours * dialState.days, month = weekHours * 4.33, year = weekHours * 52;
    var dealsWeek = Math.max(1, Math.round((moneyGoal || 1500) / (dialState.deal || 1)));
    [["Day", dialState.hours * dialState.rate], ["Week", weekHours * dialState.rate], ["Month", month * dialState.rate], ["Year", year * dialState.rate], ["Deals for goal", dealsWeek], ["Pipeline needed", Math.ceil(dealsWeek / Math.max(0.01, dialState.close / 100))]].forEach(function (x) {
      var d = el("div"); d.appendChild(el("b", null, typeof x[1] === "number" && x[0].indexOf("Deal") < 0 && x[0].indexOf("Pipeline") < 0 ? "$" + Math.round(x[1]).toLocaleString() : x[1])); d.appendChild(el("span", null, x[0])); p.appendChild(d);
    });
  }

  /* ---------------------------------------------------------------- KPI wall + next action + pulse */
  function renderKpiWall() {
    var box = $("[data-cws=kpi-wall]"); if (!box) return; box.textContent = "";
    var tiles = [
      ["Hours this week", fmtH(shiftMs()), ""], ["Paid this week", "$" + Number(sc.paid || 0).toLocaleString(), "gold"],
      ["Emails sent", Number(sc.sent || 0), "blue"], ["Replies", Number(sc.replies || 0), ""],
      ["Calls", Number(sc.calls || 0), "blue"], ["Proposals", Number(sc.proposals || 0), "gold"],
      ["Delivered", Number(sc.delivered || 0), ""], ["Money models", moneyMap ? moneyMap.items.length : 0, "purple"],
      ["Open gigs", feed ? feed.items.filter(function (i) { return i.kind === "gig"; }).length : 0, "blue"],
      ["Tools in arsenal", arsenal ? arsenal.counts.real_ways : 0, ""],
      ["Agents live", liveAgents() + "/15", "gold"], ["Receipts", gov && gov.fleet ? gov.fleet.receipts : 0, "purple"]
    ];
    tiles.forEach(function (t) { var d = el("div", "cws-kpi-tile" + (t[2] ? " cws-kpi-" + t[2] : "")); d.appendChild(el("b", null, t[1])); d.appendChild(el("span", null, t[0])); box.appendChild(d); });
  }
  var pulse = store.get("pulse", []);
  function pushPulse(text) {
    pulse.unshift({ at: new Date().toISOString(), text: text }); pulse = pulse.slice(0, 60); store.set("pulse", pulse);
    renderPulse();
  }
  function renderPulse() {
    var box = $("[data-cws=pulse]"); if (!box) return; box.textContent = "";
    if (!pulse.length) { box.appendChild(el("p", "cws-small", "No activity yet. Clock in and the floor starts recording.")); return; }
    var ul = el("ul", "cws-pulse-list");
    pulse.slice(0, 14).forEach(function (p) { var li = el("li"); li.appendChild(el("time", null, new Date(p.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }))); li.appendChild(document.createTextNode(p.text)); ul.appendChild(li); });
    box.appendChild(ul);
  }
  function nextAction() {
    if (!shift.start) return { label: "▶ CLOCK IN", detail: "The floor is closed. Clock in to start the 10-hour run.", act: startShift };
    if (!opKey) return { label: "🔑 SET WORK STATION PASSWORD", detail: "Shifts are local-only until the password signs receipts.", act: function () { goDeck("agents"); var i = $("[data-cws=opkey-input]"); if (i) i.focus(); } };
    if (Number(sc.sent || 0) < 10) return { label: "✉ SEND 10 EMAILS", detail: "Outreach before building. The composer and templates are ready.", act: function () { goDeck("outreach"); } };
    if (Number(sc.proposals || 0) < 2) return { label: "📄 SEND 2 PROPOSALS", detail: "Two proposals due today. Use the proposal generator.", act: function () { goDeck("workbench"); } };
    if (!payments.some(function (p) { return p.at.slice(0, 10) === new Date().toISOString().slice(0, 10); })) return { label: "💰 LOG A PAYMENT", detail: "No payment logged today. Close one small deliverable.", act: function () { goDeck("command"); } };
    if (recommendation()) return { label: "◎ PITCH TODAY'S PICK", detail: recommendation().title + " · " + recommendation().price, act: function () { pitchOffer(recommendation(), "money"); } };
    return { label: "▣ VERIFY THE EVIDENCE", detail: "Every agent run and shift is signed. Check the chain.", act: function () { goDeck("agents"); } };
  }
  function renderNextAction() {
    var box = $("[data-cws=next-action]"); if (!box) return;
    var a = nextAction(); box.textContent = "";
    box.appendChild(el("p", "cws-small", a.detail));
    var b = el("button", "cws-btn cws-btn-primary", a.label); b.type = "button"; b.style.marginTop = "6px";
    b.addEventListener("click", function () { sound("laser"); a.act(); }); box.appendChild(b);
  }

  /* ---------------------------------------------------------------- agents + feed + tickers */
  var agents = null, feed = null, roster = null, gov = null, integrations = null, moneyMap = null, arsenal = null, opps = null, products = null, revenue = null, salesTools = null, publishStatus = null, technology = null;
  var feedTab = store.get("feedTab", "gig"), lastSeen = store.get("lastSeen", null), pins = store.get("pins", {});
  var feedQuery = "";
  function rosterMap() { var m = {}; if (roster) roster.agents.forEach(function (a) { m[a.name] = a; }); return m; }
  function liveAgents() {
    if (!roster) return 0;
    var now = Date.now(), n = 0;
    roster.agents.forEach(function (a) {
      var h = agents && agents.agents && agents.agents[a.name];
      if (h && h.ok && (now - Date.parse(h.last_run)) < 20 * 60000) n++;
    });
    return n;
  }
  function renderTickers() {
    var jobs = $("[data-cws=ticker-jobs]"); if (jobs && feed && feed.items.length) {
      jobs.textContent = ""; var track = el("div", "cws-ticker-track");
      var items = feed.items.filter(function (i) { return i.kind !== "trend"; }).slice(0, 16);
      var repeat = REDUCED ? 1 : 2;
      for (var r = 0; r < repeat; r++) items.forEach(function (i) {
        var a = el("a", "cws-tick-item " + (i.kind === "gig" ? "cws-tick-gig" : ""), (i.kind === "gig" ? "● GIG " : "◆ NEW ") + i.title.slice(0, 96) + " · " + i.source);
        a.href = i.url; a.target = "_blank"; a.rel = "noopener"; if (r) { a.setAttribute("aria-hidden", "true"); a.tabIndex = -1; } track.appendChild(a);
      });
      jobs.appendChild(track);
    }
    var intel = $("[data-cws=ticker-intel]"); if (intel && moneyMap && moneyMap.items.length) {
      intel.textContent = ""; var tr = el("div", "cws-ticker-track");
      moneyMap.items.filter(function (i) { return i.state === "cain-ready"; }).slice(0, 18).forEach(function (i) {
        var s = el("span", "cws-tick-item cws-tick-money", "◆ " + i.price + " · " + i.title + " · " + i.buyer); tr.appendChild(s);
      });
      intel.appendChild(tr);
    }
  }
  function renderFeed() {
    var box = $("[data-cws=feed]"); if (!box) return;
    if (!feed) { box.textContent = ""; box.appendChild(el("p", "cws-small", "The scout hasn't published a feed yet.")); return; }
    box.textContent = "";
    var counts = { gig: 0, lead: 0, trend: 0 }, fresh = 0;
    feed.items.forEach(function (i) { counts[i.kind] = (counts[i.kind] || 0) + 1; if (lastSeen && i.found > lastSeen) fresh++; });
    var tabs = el("div", "cws-tabs"); tabs.setAttribute("role", "tablist");
    [["gig", "Paid gigs"], ["lead", "Launches"], ["trend", "Trends"], ["pinned", "Pinned"]].forEach(function (t) {
      var b = el("button", "cws-tab", t[1] + " " + (t[0] === "pinned" ? Object.keys(pins).length : counts[t[0]] || 0));
      b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", feedTab === t[0]);
      b.addEventListener("click", function () { feedTab = t[0]; store.set("feedTab", feedTab); renderFeed(); });
      tabs.appendChild(b);
    });
    box.appendChild(tabs);
    var tools = el("div", "cws-tools"), search = el("input");
    search.type = "search"; search.placeholder = "Filter the live feed…"; search.value = feedQuery;
    search.addEventListener("input", function () { feedQuery = search.value; renderFeed(); });
    tools.appendChild(search); box.appendChild(tools);
    var src = feed.sources || {}, up = Object.keys(src).filter(function (k) { return src[k].ok; }).length;
    box.appendChild(el("p", "cws-small", "Updated " + ago(feed.updated) + " · " + up + "/" + Object.keys(src).length + " agents up · " + (fresh ? fresh + " new since your last visit" : "no new items since last visit")));
    var list = el("ul", "cws-feed");
    var q = feedQuery.toLowerCase();
    var items = feedTab === "pinned" ? Object.keys(pins).map(function (k) { return pins[k]; }) : feed.items.filter(function (i) { return i.kind === feedTab; });
    items = items.filter(function (i) { return !q || (i.title + " " + i.source + " " + (i.action || "")).toLowerCase().indexOf(q) >= 0; });
    items.slice(0, 60).forEach(function (i) {
      var li = el("li"); if (lastSeen && i.found > lastSeen) li.classList.add("cws-new");
      var pin = el("button", "cws-pin", pins[i.id] ? "★" : "☆"); pin.type = "button"; pin.setAttribute("aria-label", pins[i.id] ? "Unpin" : "Pin");
      pin.addEventListener("click", function () { if (pins[i.id]) delete pins[i.id]; else pins[i.id] = i; store.set("pins", pins); renderFeed(); renderFocus(); });
      var body = el("div"), a = el("a", null, i.title); a.href = i.url; a.target = "_blank"; a.rel = "noopener";
      body.appendChild(a);
      body.appendChild(el("div", "cws-small", i.source + (i.agent ? " · " + i.agent : "") + " · " + (i.found ? ago(i.found) : "") + " · " + i.action));
      var acts = el("div", "cws-item-actions");
      var pitch = el("button", "cws-mini", "PITCH THIS"); pitch.type = "button";
      pitch.addEventListener("click", function () { pitchFromFeed(i); }); acts.appendChild(pitch);
      var copy = el("button", "cws-mini", "COPY"); copy.type = "button";
      copy.addEventListener("click", function () { copyText(i.title + "\n" + i.url + "\n" + i.action, "Item copied"); }); acts.appendChild(copy);
      body.appendChild(acts); li.appendChild(pin); li.appendChild(body); list.appendChild(li);
    });
    if (!items.length) list.appendChild(el("li", "cws-small", feedTab === "pinned" ? "Star a feed item to keep it here." : "Nothing in this tab yet. The fleet scans every 15 minutes."));
    box.appendChild(list);
    var k = $("[data-cws=feed-kpi]"); if (k) countUp(k, counts.gig || 0);
    var tr = $("[data-cws=tab-radar]"); if (tr) tr.textContent = (counts.gig || 0) + (counts.lead || 0);
    renderTickers();
  }
  function renderSourceHealth() {
    var box = $("[data-cws=source-health]"); if (!box) return; box.textContent = "";
    var rm = rosterMap(), ul = el("ul", "cws-agents");
    (roster ? roster.agents : Object.keys((feed && feed.sources) || {}).map(function (k, i) { return { num: pad(i + 1), name: k, role: "", source: k, hosts: [] }; })).forEach(function (a) {
      var h = agents && agents.agents && agents.agents[a.name], src = feed && feed.sources && feed.sources[a.name];
      var li = el("li"), dot = el("span", "cws-dot"), fresh = h && h.ok && (Date.now() - Date.parse(h.last_run)) < 20 * 60000;
      dot.classList.add(!h ? "cws-dot-wait" : fresh ? "cws-dot-ok" : h.ok ? "cws-dot-late" : "cws-dot-bad");
      li.appendChild(dot); var t = el("div");
      t.appendChild(el("b", null, a.num + " · " + a.name));
      t.appendChild(el("span", "cws-small", " · " + (src ? (src.ok ? (src.new || 0) + " new / " + (src.matched || 0) + " matched" : "failed: " + (src.error || "unknown")) : h ? h.summary : "waiting")));
      t.appendChild(el("p", "cws-small", a.role + (a.hosts && a.hosts.length ? " · " + a.hosts.join(", ") : "")));
      li.appendChild(t); ul.appendChild(li);
    });
    box.appendChild(ul);
    var k = $("[data-cws=agents-kpi]"); if (k) k.textContent = liveAgents() + "/15";
    var f = $("[data-cws=fleet-kpi]"); if (f) f.textContent = liveAgents() + "/15";
  }
  function renderSignals() {
    var box = $("[data-cws=signals]"); if (!box || !opps) return; box.textContent = "";
    var ul = el("ul", "cws-signals");
    (opps.signals || []).forEach(function (s) { var li = el("li"); li.appendChild(el("span", null, s.text + " ")); var a = el("a", null, "source"); a.href = s.url; a.rel = "noopener"; a.target = "_blank"; li.appendChild(a); ul.appendChild(li); });
    box.appendChild(ul);
  }

  /* ---------------------------------------------------------------- money map */
  var mapCat = "all", mapQ = "", mapState = "", mapLimit = 24;
  function renderMoneyMap() {
    var box = $("[data-cws=money-map]"); if (!box || !moneyMap) return; box.textContent = "";
    var c = moneyMap.stats;
    var head = el("div", "cws-map-head");
    head.appendChild(el("b", null, c.total + " ways people make money with AI agents"));
    head.appendChild(el("span", "cws-small", c.by_state["cain-ready"] + " CAIN-ready · " + c.by_state.build + " build · " + c.by_state.partner + " partner · " + c.categories + " categories"));
    head.appendChild(el("span", "cws-small", "Researched 2026-10-31 from operator reports, marketplaces, job feeds and the MCP Registry."));
    box.appendChild(head);
    var tabs = el("div", "cws-tabs");
    [["all", "All " + c.total]].concat(Object.keys(moneyMap.categories).map(function (k) { return [k, moneyMap.categories[k] + " " + c.by_cat[k]]; })).forEach(function (t) {
      var b = el("button", "cws-tab", t[1]); b.type = "button"; b.setAttribute("aria-selected", mapCat === t[0]);
      b.addEventListener("click", function () { mapCat = t[0]; mapLimit = 24; renderMoneyMap(); }); tabs.appendChild(b);
    });
    box.appendChild(tabs);
    var tools = el("div", "cws-tools"), s = el("input"); s.type = "search"; s.placeholder = "Search 160 models: voice, MCP, grants, video…"; s.value = mapQ;
    s.addEventListener("input", function () { mapQ = s.value; mapLimit = 24; paint(); });
    var st = el("select"); [["", "Any state"], ["cain-ready", "CAIN-ready"], ["build", "Build"], ["partner", "Partner"]].forEach(function (o) { var op = el("option", null, o[1]); op.value = o[0]; st.appendChild(op); });
    st.value = mapState; st.addEventListener("change", function () { mapState = st.value; mapLimit = 24; paint(); });
    tools.appendChild(s); tools.appendChild(st); box.appendChild(tools);
    var count = el("p", "cws-small"); box.appendChild(count);
    var grid = el("div", "cws-map-grid"); box.appendChild(grid);
    var more = el("button", "cws-btn cws-btn-small", "SHOW MORE"); more.type = "button"; more.style.marginTop = "8px";
    more.addEventListener("click", function () { mapLimit += 48; paint(); }); box.appendChild(more);
    function paint() {
      var q = mapQ.toLowerCase();
      var rows = moneyMap.items.filter(function (i) {
        if (mapCat !== "all" && i.cat !== mapCat) return false;
        if (mapState && i.state !== mapState) return false;
        return !q || (i.title + " " + i.how + " " + i.buyer + " " + i.cain + " " + i.price).toLowerCase().indexOf(q) >= 0;
      });
      count.textContent = rows.length + " models" + (q ? " matching “" + mapQ + "”" : "");
      grid.textContent = "";
      rows.slice(0, mapLimit).forEach(function (i) {
        var card = el("article", "cws-map-card cws-state-" + i.state);
        var top = el("div", "cws-card-top");
        top.appendChild(el("span", "cws-tag cws-state-" + i.state, i.state === "cain-ready" ? "CAIN-READY" : i.state.toUpperCase()));
        top.appendChild(el("span", "cws-tag cws-speed-" + i.speed, i.speed === "week" ? "CASH THIS WEEK" : i.speed === "month" ? "THIS MONTH" : "3+ MONTHS"));
        card.appendChild(top);
        card.appendChild(el("h4", null, i.title));
        card.appendChild(el("div", "cws-price", i.price + " · " + i.model));
        card.appendChild(el("p", null, "Buyer: " + i.buyer));
        card.appendChild(el("p", null, i.how));
        card.appendChild(el("p", "cws-cain", "CAIN move: " + i.cain));
        card.appendChild(el("div", "cws-step", "Step 1: " + i.step));
        var acts = el("div", "cws-card-actions");
        var pitch = el("button", "cws-mini", "PITCH THIS"); pitch.type = "button"; pitch.addEventListener("click", function () { pitchOffer(i, "money"); }); acts.appendChild(pitch);
        var brief = el("button", "cws-mini", "COPY BRIEF"); brief.type = "button"; brief.addEventListener("click", function () { copyText(i.title + "\n" + i.price + "\nBuyer: " + i.buyer + "\nHow: " + i.how + "\nCAIN: " + i.cain + "\nFirst step: " + i.step + "\nProof: " + i.proof, "Brief copied"); }); acts.appendChild(brief);
        card.appendChild(acts);
        grid.appendChild(card);
      });
      more.style.display = rows.length > mapLimit ? "" : "none";
    }
    paint();
  }
  function recommendation() {
    if (!moneyMap) return null;
    var pool = moneyMap.items.filter(function (i) { return i.state === "cain-ready" && i.speed === "week"; });
    if (!pool.length) return null;
    var seed = Number(ptDay().replace(/-/g, "")) || 1;
    return pool[seed % pool.length];
  }

  /* ---------------------------------------------------------------- opportunity board */
  var STATUSES = [["", "Not started"], ["trying", "Trying now"], ["earning", "Earning"], ["dropped", "Dropped"]];
  var SPEED = { week: "Cash this week", month: "This month", quarter: "3+ months" };
  var status = store.get("status", {}), filt = { q: "", cat: "", speed: "", demand: "", st: "" };
  function renderFocus() {
    var box = $("[data-cws=focus]"); if (!box || !opps) return; box.textContent = "";
    var trying = opps.items.filter(function (i) { return status[i.id] === "trying"; });
    var earning = opps.items.filter(function (i) { return status[i.id] === "earning"; });
    box.appendChild(el("p", "cws-small", "Trying: " + trying.length + "/3 · Earning: " + earning.length + " · Pinned: " + Object.keys(pins).length));
    if (trying.length > 3) box.appendChild(el("p", "cws-warn", "More than 3 at once spreads 50 hours too thin. Drop one first."));
    var ul = el("ul", "cws-focus");
    trying.concat(earning).forEach(function (i) { var li = el("li"); li.appendChild(el("b", null, i.title)); li.appendChild(el("span", "cws-small", " → " + i.step)); ul.appendChild(li); });
    Object.keys(pins).slice(0, 5).forEach(function (k) { var i = pins[k], li = el("li"), a = el("a", null, "★ " + i.title.slice(0, 100)); a.href = i.url; a.target = "_blank"; a.rel = "noopener"; li.appendChild(a); ul.appendChild(li); });
    if (!ul.children.length) ul.appendChild(el("li", "cws-small", "Mark up to 3 opportunities “Trying now”, or star feed items."));
    box.appendChild(ul);
  }
  function card(i) {
    var c = el("article", "cws-card cws-" + (status[i.id] || "none"));
    var top = el("div", "cws-card-top");
    top.appendChild(el("span", "cws-tag cws-speed-" + i.speed, SPEED[i.speed] || i.speed));
    top.appendChild(el("span", "cws-tag cws-demand-" + i.demand, i.demand === "researched" ? "Demand found" : "Untested"));
    c.appendChild(top); c.appendChild(el("h4", null, i.title));
    var dl = el("dl");
    [["Buyer", i.buyer], ["Price", i.price], ["Uses", i.uses], ["First step", i.step]].forEach(function (p) { dl.appendChild(el("dt", null, p[0])); dl.appendChild(el("dd", null, p[1])); });
    c.appendChild(dl);
    var acts = el("div", "cws-card-actions");
    var pitch = el("button", "cws-mini", "PITCH"); pitch.type = "button"; pitch.addEventListener("click", function () { pitchOffer(i, "opp"); }); acts.appendChild(pitch);
    var sel = el("select"); sel.setAttribute("aria-label", "Status for " + i.title);
    STATUSES.forEach(function (s) { var o = el("option", null, s[1]); o.value = s[0]; sel.appendChild(o); });
    sel.value = status[i.id] || "";
    sel.addEventListener("change", function () { if (sel.value) status[i.id] = sel.value; else delete status[i.id]; store.set("status", status); c.className = "cws-card cws-" + (sel.value || "none"); renderFocus(); });
    acts.appendChild(sel); c.appendChild(acts);
    return c;
  }
  var listBox, countBox;
  function renderList() {
    if (!listBox || !opps) return; listBox.textContent = "";
    var q = filt.q.toLowerCase();
    var shown = opps.items.filter(function (i) {
      if (filt.cat && i.cat !== filt.cat) return false;
      if (filt.speed && i.speed !== filt.speed) return false;
      if (filt.demand && i.demand !== filt.demand) return false;
      if (filt.st && (status[i.id] || "none") !== filt.st) return false;
      return !q || (i.title + " " + i.uses + " " + i.buyer + " " + i.step).toLowerCase().indexOf(q) >= 0;
    });
    countBox.textContent = shown.length + " of " + opps.items.length + " opportunities";
    var groups = {}; shown.forEach(function (i) { (groups[i.cat] = groups[i.cat] || []).push(i); });
    Object.keys(opps.categories).forEach(function (k) {
      if (!groups[k]) return;
      var sec = el("section", "cws-group"); sec.appendChild(el("h3", null, opps.categories[k] + " (" + groups[k].length + ")"));
      var g = el("div", "cws-grid"); groups[k].forEach(function (i) { g.appendChild(card(i)); }); sec.appendChild(g); listBox.appendChild(sec);
    });
    if (!shown.length) listBox.appendChild(el("p", "cws-small", "Nothing matches. Clear a filter."));
  }
  function selectFilter(label, key, opts) {
    var s = el("select"); s.setAttribute("aria-label", label);
    opts.forEach(function (o) { var op = el("option", null, o[1]); op.value = o[0]; s.appendChild(op); });
    s.addEventListener("change", function () { filt[key] = s.value; renderList(); }); return s;
  }
  function buildBoard() {
    var board = $("[data-cws=board]"); if (!board || !opps) return;
    var tools = el("div", "cws-tools"), search = el("input");
    search.type = "search"; search.placeholder = "Search: video, MCP, Shopify, grants…  (press / )"; search.setAttribute("aria-label", "Search opportunities"); search.setAttribute("data-cws", "search");
    search.addEventListener("input", function () { filt.q = search.value; renderList(); });
    tools.appendChild(search);
    tools.appendChild(selectFilter("Category", "cat", [["", "All categories"]].concat(Object.keys(opps.categories).map(function (k) { return [k, opps.categories[k]]; }))));
    tools.appendChild(selectFilter("Speed", "speed", [["", "Any speed"], ["week", SPEED.week], ["month", SPEED.month], ["quarter", SPEED.quarter]]));
    tools.appendChild(selectFilter("Demand", "demand", [["", "Any evidence"], ["researched", "Demand found"], ["untested", "Untested"]]));
    tools.appendChild(selectFilter("Status", "st", [["", "Any status"], ["none", "Not started"], ["trying", "Trying now"], ["earning", "Earning"], ["dropped", "Dropped"]]));
    board.appendChild(tools);
    countBox = el("p", "cws-small"); board.appendChild(countBox);
    listBox = el("div"); board.appendChild(listBox); renderList();
  }
  function spin() {
    var out = $("[data-cws=spin-out]"); if (!out) return;
    var pool = [];
    if (moneyMap) pool = moneyMap.items.filter(function (i) { return i.state === "cain-ready" && i.speed === "week"; });
    if (!pool.length && opps) pool = opps.items.filter(function (i) { return i.speed === "week" && status[i.id] !== "dropped"; });
    if (!pool.length) return;
    var btn = $("[data-cws=spin-btn]"); if (btn) btn.disabled = true;
    var n = REDUCED ? 1 : 16, k = 0;
    (function roll() {
      var i = pool[Math.floor(Math.random() * pool.length)];
      out.textContent = ""; out.appendChild(card2(i)); out.classList.toggle("cws-rolling", k < n - 1);
      sound("click");
      if (++k < n) setTimeout(roll, 40 + k * 12); else { if (btn) btn.disabled = false; sound("coin"); pushPulse("SPUN THE MONEY WHEEL · " + i.title); }
    })();
  }
  function card2(i) {
    var c = el("article", "cws-card cws-earning");
    c.appendChild(el("h4", null, i.title));
    c.appendChild(el("div", "cws-price", i.price));
    c.appendChild(el("p", "cws-small", i.how || i.uses || ""));
    var b = el("button", "cws-mini", "PITCH THIS →"); b.type = "button"; b.addEventListener("click", function () { pitchOffer(i, "spin"); }); c.appendChild(b);
    return c;
  }

  /* ---------------------------------------------------------------- outreach center */
  var crm = store.get("crm", { leads: [] });
  if (!crm.leads) crm.leads = [];
  var compose = { leadId: null, offer: "audit", tone: "direct" };
  var OFFERS = {
    audit: { name: "Fabrication Audit", price: "$1,500 / $3,500 / $6,000", desc: "Grades what a repo or product actually ships, with a signed evidence bundle.",
      subject: function (c) { return (c.company || "your team") + ": a signed answer to “does this actually work?”"; },
      body: function (c) { return "Hi " + (c.name || "there") + ",\n\nI ran a quick read on " + (c.company || "the product") + " and one thing stood out: " + (c.need || "the gap between the demo and what production can trust") + ".\n\nI do Fabrication Audits: a deterministic engine grades every module REAL / PARTIAL / STUB / UNKNOWN, I fix the worst defects, and the result ships as a signed evidence bundle a buyer or auditor can verify offline. Fixed price: $1,500 standard, $3,500 deep, $6,000 diligence. 48-hour turnaround.\n\nIf it is useful, I will send a one-page sample finding for " + (c.company || "your product") + " before you commit to anything.\n\n" + (c.personal || "") + "\n\n— [your name]\nFIRME AI CORPORATION\ncainstudio.online"; }
    },
    mcp: { name: "MCP Security Review", price: "$2,500–$7,500", desc: "Scans tools/list, dangerous schemas, auth and destructive actions; ships fixes and a re-scan.",
      subject: function (c) { return "A security review for " + (c.company || "your MCP server") + "'s tool surface"; },
      body: function (c) { return "Hi " + (c.name || "there") + ",\n\nMCP servers are now a distribution channel, and buyers increasingly ask what the tools can actually do before they connect one. I review the tool surface: schema risks, auth, destructive actions, prompt-injection paths and secrets.\n\nWhat you get: a signed findings report, the three highest-risk fixes, and a re-scan that proves the fix. Fixed scope, $2,500–$7,500 depending on tool count.\n\nI can run the deterministic scan first at no cost and send you the result. Worth a look for " + (c.company || "your server") + "?\n\n" + (c.personal || "") + "\n\n— [your name]\nFIRME AI CORPORATION\ncainstudio.online"; }
    },
    fix: { name: "Fix + Prove", price: "$500–$2,500 per fix", desc: "One defect, fixed, with an independent test that fails before and passes after.",
      subject: function (c) { return "Fix + independent proof for " + (c.company || "the issue"); },
      body: function (c) { return "Hi " + (c.name || "there") + ",\n\nThe issue: " + (c.need || "a defect that needs a trustworthy fix") + ".\n\nI fix it and prove it: the detector finds the defect, the fix is applied in a sandbox with no network, and an independent test fails on the old code and passes on the new. You get the diff, the test, and a signed record that verifies offline.\n\n$500–$2,500 per fix depending on scope. If the fix does not pass, it is not delivered.\n\n" + (c.personal || "") + "\n\n— [your name]\nFIRME AI CORPORATION\ncainstudio.online"; }
    },
    evidence: { name: "Signed Evidence Pack", price: "$2,000–$10,000", desc: "The evidence a buyer, auditor or enterprise procurement team asks for.",
      subject: function (c) { return "The evidence pack " + (c.company || "your buyer") + " will ask for"; },
      body: function (c) { return "Hi " + (c.name || "there") + ",\n\nWhen a buyer asks “can you prove this ran the way you say,” a screenshot is not enough. I assemble signed, timestamped evidence: what ran, who authorized it, what changed, and a clean-room verifier that imports no CAIN code.\n\nDeliverable: a WORM-style evidence pack plus a standalone verifier. $2,000–$10,000 per pack. No regulator urgency, just the artifact procurement asks for.\n\n" + (c.personal || "") + "\n\n— [your name]\nFIRME AI CORPORATION\ncainstudio.online"; }
    },
    automation: { name: "Agent Workflow Build", price: "$1,500–$12,000", desc: "One measurable workflow with guardrails, tests, runbook and handover.",
      subject: function (c) { return "One workflow for " + (c.company || "your team") + " that pays for itself"; },
      body: function (c) { return "Hi " + (c.name || "there") + ",\n\nI build one narrow agent workflow with a number attached — hours saved, leads answered, documents processed — and I do not call it done until it passes its own test.\n\nScope: " + (c.need || "the workflow you described") + ". Includes the integration, scoped credentials, guardrails, a runbook and a handover call. $1,500–$12,000 depending on scope.\n\nIf you tell me the one task that wastes the most time, I will send a one-page plan before any invoice.\n\n" + (c.personal || "") + "\n\n— [your name]\nFIRME AI CORPORATION\ncainstudio.online"; }
    },
    retainer: { name: "Trust Desk Retainer", price: "$1,500–$4,000/mo", desc: "Ongoing monitoring, signed reports and a named person who answers.",
      subject: function (c) { return "A trust desk for " + (c.company || "your agents") + ", not another dashboard"; },
      body: function (c) { return "Hi " + (c.name || "there") + ",\n\nOnce an agent is in production, the question changes from “does it work” to “is it still authorized, and can we prove it.” I run a small trust desk: weekly signed reports, drift and incident checks, and a named person who answers when something looks wrong.\n\n$1,500–$4,000/month. Month-to-month. It only makes sense after a first audit, so I would start there.\n\n" + (c.personal || "") + "\n\n— [your name]\nFIRME AI CORPORATION\ncainstudio.online"; }
    },
    custom: { name: "Custom Offer", price: "Scope it", desc: "Write the offer from the buyer's own words.",
      subject: function (c) { return (c.company || "your team") + ": a scoped next step"; },
      body: function (c) { return "Hi " + (c.name || "there") + ",\n\nYou described: " + (c.need || "[the problem]") + ".\n\nHere is how I would scope it: [deliverable], [deadline], [price]. The rule is the same on every engagement: a deliverable that fails its own verification is not delivered.\n\nIf that is close, I will send a one-page scope today.\n\n" + (c.personal || "") + "\n\n— [your name]\nFIRME AI CORPORATION\ncainstudio.online"; }
    }
  };
  function leadById(id) { return crm.leads.filter(function (l) { return l.id === id; })[0] || null; }
  function renderOutreach() {
    renderTargets(); renderPipeline(); renderTemplates(); renderFollowups();
    var t = $("[data-cws=tab-outreach]"); if (t) t.textContent = crm.leads.filter(function (l) { return l.status !== "won" && l.status !== "lost"; }).length;
  }
  function renderTargets() {
    var box = $("[data-cws=outreach-targets]"); if (!box) return; box.textContent = "";
    var today = new Date().toISOString().slice(0, 10);
    var sentToday = (crm.leads || []).filter(function (l) { return (l.lastSent || "").slice(0, 10) === today; }).length;
    var grid = el("div", "cws-targets");
    [["Emails today", sentToday + "/20"], ["Week", Number(sc.sent || 0) + "/100"], ["Replies", Number(sc.replies || 0)], ["Calls", Number(sc.calls || 0)], ["Proposals", Number(sc.proposals || 0)], ["Paid", "$" + Number(sc.paid || 0)]].forEach(function (x) {
      var d = el("div", "cws-target"); d.appendChild(el("b", null, x[1])); d.appendChild(el("span", null, x[0])); grid.appendChild(d);
    });
    box.appendChild(grid);
    box.appendChild(el("p", "cws-small", "The site never sends email. It writes the draft, opens Gmail or your mail client, and records that you sent it."));
  }
  function renderPipeline() {
    var box = $("[data-cws=outreach-pipeline]"); if (!box) return; box.textContent = "";
    if (!crm.leads.length) { box.appendChild(el("p", "cws-small", "No leads yet. Add one here or hit PITCH on any gig, opportunity or money model.")); }
    var list = el("div", "cws-pipeline");
    crm.leads.slice().reverse().forEach(function (l) {
      var d = el("div", "cws-lead"), top = el("div", "cws-lead-top");
      top.appendChild(el("b", null, l.company || l.name || "Unnamed"));
      var st = el("select"); ["new", "contacted", "replied", "call", "proposal", "won", "lost"].forEach(function (s) { var o = el("option", null, s); o.value = s; st.appendChild(o); });
      st.value = l.status || "new"; st.addEventListener("change", function () { l.status = st.value; store.set("crm", crm); pushPulse("PIPELINE · " + (l.company || l.name) + " → " + l.status); });
      top.appendChild(st); d.appendChild(top);
      d.appendChild(el("div", "cws-small", (l.name || "") + (l.email ? " · " + l.email : "") + " · " + (l.offer || "custom")));
      d.appendChild(el("div", "cws-small", "Next: " + (l.next || "not set") + " · " + (l.need || "")));
      var acts = el("div", "cws-lead-actions");
      var comp = el("button", "cws-mini", "COMPOSE"); comp.type = "button"; comp.addEventListener("click", function () { loadLead(l.id); }); acts.appendChild(comp);
      var mail = el("button", "cws-mini", "MAILTO"); mail.type = "button"; mail.addEventListener("click", function () { loadLead(l.id); setTimeout(openMail, 80); }); acts.appendChild(mail);
      var del = el("button", "cws-mini", "DELETE"); del.type = "button"; del.addEventListener("click", function () { crm.leads = crm.leads.filter(function (x) { return x.id !== l.id; }); store.set("crm", crm); renderOutreach(); }); acts.appendChild(del);
      d.appendChild(acts); list.appendChild(d);
    });
    box.appendChild(list);
  }
  function buildComposer() {
    var box = $("[data-cws=composer]"); if (!box || box.dataset.built) return;
    box.dataset.built = "1";
    box.innerHTML =
      '<div class="cws-form">' +
      '<label>Lead <select data-cws="lead-select"><option value="">— new lead —</option></select></label>' +
      '<div class="cws-form-row"><label>Name<input data-cws="f-name" placeholder="Jordan"></label><label>Company<input data-cws="f-company" placeholder="Acme AI"></label></div>' +
      '<div class="cws-form-row"><label>Email<input data-cws="f-email" type="email" placeholder="jordan@acme.ai"></label><label>Source<input data-cws="f-source" placeholder="HN / MCP Registry / referral"></label></div>' +
      '<label>What they need<input data-cws="f-need" placeholder="MCP server review before launch"></label>' +
      '<div class="cws-form-row"><label>Offer<select data-cws="f-offer"></select></label><label>Tone<select data-cws="f-tone"><option value="direct">Direct</option><option value="warm">Warm</option><option value="technical">Technical</option></select></label></div>' +
      '<div class="cws-form-row"><label>Deal value<input data-cws="f-price" placeholder="$2,500"></label><label>Follow-up in days<input data-cws="f-next" type="number" min="1" max="60" value="4"></label></div>' +
      '<label>Personal line (real, specific)<input data-cws="f-personal" placeholder="Saw your Show HN launch on Tuesday — the invoice tool looks clean."></label>' +
      '<div class="cws-form-row"><button type="button" class="cws-btn" data-cws="gen">GENERATE</button><button type="button" class="cws-btn cws-btn-primary" data-cws="copy-all">COPY EMAIL</button></div>' +
      '<label>Subject<input data-cws="f-subject"></label>' +
      '<label>Body<textarea data-cws="f-body"></textarea></label>' +
      '<div class="cws-form-row"><button type="button" class="cws-btn" data-cws="gmail">OPEN GMAIL</button><button type="button" class="cws-btn" data-cws="mailto">MAIL CLIENT</button></div>' +
      '<div class="cws-form-row"><button type="button" class="cws-btn" data-cws="save">SAVE LEAD</button><button type="button" class="cws-btn cws-btn-primary" data-cws="sent">MARK SENT</button></div>' +
      '</div>';
    var sel = box.querySelector("[data-cws=lead-select]");
    crm.leads.forEach(function (l) { var o = el("option", null, (l.company || l.name || "Unnamed") + " · " + (l.status || "new")); o.value = l.id; sel.appendChild(o); });
    var os = box.querySelector("[data-cws=f-offer]");
    Object.keys(OFFERS).forEach(function (k) { var o = el("option", null, OFFERS[k].name + " · " + OFFERS[k].price); o.value = k; os.appendChild(o); });
    sel.addEventListener("change", function () { if (sel.value) loadLead(sel.value, true); });
    box.querySelector("[data-cws=gen]").addEventListener("click", function () { generateEmail(); });
    box.querySelector("[data-cws=copy-all]").addEventListener("click", function () { generateEmail(); copyText("Subject: " + val("f-subject") + "\n\n" + val("f-body"), "Email copied"); });
    box.querySelector("[data-cws=gmail]").addEventListener("click", openMail);
    box.querySelector("[data-cws=mailto]").addEventListener("click", openMail);
    box.querySelector("[data-cws=save]").addEventListener("click", saveLead);
    box.querySelector("[data-cws=sent]").addEventListener("click", markSent);
  }
  function val(k) { var n = $("[data-cws=" + k + "]"); return n ? n.value : ""; }
  function setVal(k, v) { var n = $("[data-cws=" + k + "]"); if (n) n.value = v == null ? "" : v; }
  function formData() {
    return { leadId: val("lead-select"), name: val("f-name"), company: val("f-company"), email: val("f-email"), source: val("f-source"), need: val("f-need"), offer: val("f-offer") || "audit", tone: val("f-tone"), personal: val("f-personal"), price: val("f-price"), nextDays: Number(val("f-next") || 4) };
  }
  function generateEmail() {
    var d = formData(), o = OFFERS[d.offer] || OFFERS.custom;
    var subject = o.subject(d), body = o.body(d);
    if (d.tone === "warm") body = "Hi " + (d.name || "there") + ",\n\nHope the week is going well. " + body.replace(/^Hi [^,]+,?\n\n/, "");
    if (d.tone === "technical") body += "\n\nP.S. The verifier imports no CAIN code, so your team can check the artifact without trusting me.";
    setVal("f-subject", subject); setVal("f-body", body);
    sound("data");
  }
  function loadLead(id, fromSelect) {
    var l = leadById(id); if (!l) return;
    if (!fromSelect) { buildComposer(); }
    setVal("lead-select", id); setVal("f-name", l.name); setVal("f-company", l.company); setVal("f-email", l.email); setVal("f-source", l.source);
    setVal("f-need", l.need); setVal("f-offer", l.offer || "audit"); setVal("f-personal", l.personal || "");
    setVal("f-price", l.price || ""); setVal("f-next", "4");
    generateEmail(); goDeck("outreach"); var b = $("[data-cws=composer]"); if (b) b.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "center" });
  }
  function saveLead() {
    var d = formData();
    if (!d.company && !d.name && !d.email) { toast("Add a name, company or email first", true); return; }
    var existing = d.leadId ? leadById(d.leadId) : null;
    if (existing) Object.assign(existing, { name: d.name, company: d.company, email: d.email, source: d.source, need: d.need, offer: d.offer, personal: d.personal, price: d.price });
    else {
      var l = { id: "l-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: d.name, company: d.company, email: d.email, source: d.source, need: d.need, offer: d.offer, personal: d.personal, price: d.price, status: "new", created: new Date().toISOString(), next: nextDate(d.nextDays || 4) };
      crm.leads.push(l); store.set("crm", crm); d.leadId = l.id;
    }
    store.set("crm", crm); renderOutreach(); sound("confirm"); toast("Lead saved"); pushPulse("LEAD SAVED · " + (d.company || d.name));
  }
  function markSent() {
    var d = formData(); var l = d.leadId ? leadById(d.leadId) : null;
    if (!l) { saveLead(); l = crm.leads[crm.leads.length - 1]; }
    if (!l) return;
    l.status = "contacted"; l.lastSent = new Date().toISOString(); l.next = nextDate(4);
    sc.sent = Number(sc.sent || 0) + 1; store.set("score:" + wk, sc); store.set("crm", crm);
    pendingMetrics.sent += 1; attest("action", { sent: 1 });
    paintMoney(); renderOutreach(); sound("send"); toast("Marked sent · follow-up " + l.next); pushPulse("EMAIL SENT · " + (l.company || l.name)); renderQuickSell();
  }
  function nextDate(days) { var d = new Date(); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10); }
  function openMail() {
    generateEmail();
    var to = val("f-email"), su = val("f-subject"), body = val("f-body");
    if (!to) { toast("Add an email address first", true); return; }
    window.open("https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(to) + "&su=" + encodeURIComponent(su) + "&body=" + encodeURIComponent(body), "_blank", "noopener");
    sound("send");
  }
  function renderTemplates() {
    var box = $("[data-cws=templates]"); if (!box) return; box.textContent = "";
    Object.keys(OFFERS).forEach(function (k) {
      var o = OFFERS[k], d = el("div", "cws-template");
      d.appendChild(el("b", null, o.name + " · " + o.price));
      d.appendChild(el("p", null, o.desc));
      var b = el("button", "cws-mini", "USE TEMPLATE"); b.type = "button";
      b.addEventListener("click", function () { buildComposer(); setVal("f-offer", k); generateEmail(); goDeck("outreach"); });
      d.appendChild(b); box.appendChild(d);
    });
  }
  function renderFollowups() {
    var box = $("[data-cws=followups]"); if (!box) return; box.textContent = "";
    var today = new Date().toISOString().slice(0, 10);
    var due = crm.leads.filter(function (l) { return l.status !== "won" && l.status !== "lost" && l.next && l.next <= today; });
    box.appendChild(el("p", "cws-small", due.length + " follow-ups due today or earlier. Day-0, day-4, day-10 is the sequence."));
    if (!due.length) { box.appendChild(el("p", "cws-small", "Nothing due. The pipeline is current.")); return; }
    var ul = el("ul", "cws-pulse-list");
    due.forEach(function (l) { var li = el("li"); li.appendChild(el("b", null, l.company || l.name)); li.appendChild(document.createTextNode(" · " + l.status + " · due " + l.next + " ")); var b = el("button", "cws-mini", "FOLLOW UP"); b.type = "button"; b.addEventListener("click", function () { loadLead(l.id); }); li.appendChild(b); ul.appendChild(li); });
    box.appendChild(ul);
  }
  function pitchOffer(item, type) {
    buildComposer();
    var offerKey = "audit", need = item.how || item.uses || item.title || "";
    if (/mcp|tool surface/i.test(item.title + " " + need)) offerKey = "mcp";
    else if (/fix|prove|bounty|bug/i.test(item.title + " " + need)) offerKey = "fix";
    else if (/evidence|compliance|audit|proof/i.test(item.title + " " + need)) offerKey = "evidence";
    else if (/automation|workflow|agent|build/i.test(item.title + " " + need)) offerKey = "automation";
    else if (/retainer|desk|monitor/i.test(item.title + " " + need)) offerKey = "retainer";
    setVal("f-company", type === "feed" ? (item.source || "") : "");
    setVal("f-need", (item.title || "") + " — " + need);
    setVal("f-source", type === "money" ? "money map" : type === "feed" ? "live feed" : "opportunity board");
    setVal("f-offer", offerKey);
    setVal("f-price", item.price || "");
    generateEmail();
    goDeck("outreach");
    var c = $("[data-cws=composer]"); if (c) c.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "center" });
    sound("laser"); toast("Draft ready — personalize the first line");
  }
  function pitchFromFeed(i) {
    buildComposer(); setVal("f-need", i.title + " — " + i.action); setVal("f-source", i.source + " / " + (i.agent || "feed"));
    setVal("f-offer", /mcp/i.test(i.title) ? "mcp" : /security|audit|red.?team/i.test(i.title) ? "audit" : /automation|workflow|agent/i.test(i.title) ? "automation" : "audit");
    generateEmail(); goDeck("outreach"); sound("laser");
  }

  /* ---------------------------------------------------------------- workbench */
  var TOOLS = [
    { name: "Fabrication Audit", what: "Grade a repo REAL/PARTIAL/STUB and produce a signed bundle.", cmd: 'python3 -m cain_audit.cli audit <repo> --client "Client" --tier standard', sfx: "scan" },
    { name: "MCP Review", what: "Review a tools/list document and ship a signed findings report.", cmd: 'python3 -m cain_audit.cli mcp <tools.json> --client "Client"', sfx: "scan" },
    { name: "Verify a Bundle", what: "Re-verify a delivered bundle before sending it.", cmd: 'python3 -m cain_audit.cli verify <bundle.zip>', sfx: "confirm" },
    { name: "Audit Queue", what: "Submit, enqueue, work and inspect the delivery queue.", cmd: 'python3 -m cain_audit.cli status', sfx: "data" },
    { name: "Governed Scout", what: "Run all 15 agents through the CAIN kernel now.", cmd: 'python3 -m cain_audit.cli enqueue opps.feed --payload \'{"governed":true}\' && python3 -m cain_audit.cli work --once --kind opps.feed', sfx: "laser" },
    { name: "Verify Agent Receipts", what: "Independently prove the CAIN control receipts.", cmd: 'python3 scripts/workstation/verify_governance.py', sfx: "confirm" },
    { name: "Verify Shift Ledger", what: "Prove the founder's signed operator hours offline.", cmd: 'python3 scripts/workstation/verify_operator.py', sfx: "confirm" },
    { name: "Refresh Money Map", what: "Rebuild the 160 AI-agent money models.", cmd: 'python3 scripts/workstation/build_money_map.py', sfx: "data" },
    { name: "Refresh Roster", what: "Rebuild the 15-agent authority roster from code.", cmd: 'python3 scripts/workstation/build_roster.py', sfx: "data" },
    { name: "Product Self-Tests", what: "Run every operator product's self-test.", cmd: 'python3 -m cain_products publish', sfx: "scan" },
    { name: "Arsenal Refresh", what: "Rebuild every product/service/module and node status.", cmd: 'python3 scripts/workstation/build_arsenal.py --nodes', sfx: "data" },
    { name: "CAIN Tests", what: "Run the audit + workstation test suites.", cmd: 'python3 -m pytest tests/test_cain_audit.py tests/test_cain_workstation_agents.py -q', sfx: "confirm" },
    { name: "Work Station Pass", what: "The exact 15-minute cron pass.", cmd: 'bash deploy/cain-army/workstation-hourly.sh', sfx: "power" },
    { name: "KEystone Live", what: "The live DETECT → FIX → PROVE → SIGN loop.", url: "/keystone", sfx: "scan" },
    { name: "MCPGate KEystone", what: "Scan an MCP server, then prove the hardening.", url: "/mcpgate-keystone", sfx: "scan" },
    { name: "VeriCoding KEystone", what: "Z3 proof of the fix, not a claim.", url: "/vericoding-keystone", sfx: "confirm" },
    { name: "Red-Team KEystone", what: "Attack the policy, then prove the patch.", url: "/redteam-keystone", sfx: "laser" },
    { name: "Memory KEystone", what: "Poison a memory store, then prove the firewall.", url: "/memguard-keystone", sfx: "data" },
    { name: "Agent-CI KEystone", what: "Release gate for AI agents.", url: "/agent-ci-keystone", sfx: "confirm" },
    { name: "Governance Hub", what: "Every public proof surface in one place.", url: "/proof", sfx: "data" }
  ];
  var QA = ["Scope written and agreed", "Client repo/tools received", "Deterministic scan run", "Findings checked by hand (no false alarms)", "Fix applied and sandbox-tested", "Independent test fails before / passes after", "Evidence bundle self-verifies", "Report names the buyer and the price", "Invoice or payment link sent", "Follow-up scheduled in 4 days"];
  var qaDone = store.get("qa:" + ptDay(), {});
  function renderWorkbench() {
    renderDials(); renderOfferCalc(); renderProposal(); renderInvoice(); renderToolbox(); renderDemos(); renderQA(); renderArsenal(); renderNodes();
    var t = $("[data-cws=tab-workbench]"); if (t) t.textContent = TOOLS.length;
  }
  function renderToolbox() {
    var box = $("[data-cws=toolbox]"); if (!box) return; box.textContent = "";
    var grid = el("div", "cws-toolbox");
    TOOLS.forEach(function (t) {
      var d = el("div", "cws-tool");
      d.appendChild(el("b", null, t.name)); d.appendChild(el("p", null, t.what));
      if (t.cmd) { var c = el("code", null, t.cmd); d.appendChild(c); }
      var acts = el("div", "cws-tool-actions");
      if (t.cmd) { var b = el("button", "cws-mini", "COPY CMD"); b.type = "button"; b.addEventListener("click", function () { copyText(t.cmd, "Command copied"); }); acts.appendChild(b); }
      if (t.url) { var a = el("a", "cws-mini", "OPEN →"); a.href = t.url; a.target = "_blank"; a.rel = "noopener"; acts.appendChild(a); }
      d.appendChild(acts); grid.appendChild(d);
    });
    box.appendChild(grid);
  }
  function renderDemos() {
    var box = $("[data-cws=demos]"); if (!box) return; box.textContent = "";
    var grid = el("div", "cws-demo-grid");
    [["/keystone", "KEystone live"], ["/mcpgate-keystone", "MCPGate"], ["/vericoding-keystone", "VeriCoding"], ["/redteam-keystone", "Red-Team"], ["/memguard-keystone", "Memory"], ["/agent-ci-keystone", "Agent-CI"], ["/codeguard-keystone", "CodeGuard"], ["/actuary-keystone", "Actuary"], ["/surfguard-keystone", "SurfGuard"], ["/swarm-keystone", "Swarm"], ["/approval-keystone", "Approval"], ["/broker-keystone", "Broker"], ["/recorder-keystone", "Recorder"], ["/governor-keystone", "Governor"], ["/vibeguard-keystone", "VibeGuard"], ["/proof", "Proof Center"]].forEach(function (x) {
      var a = el("a", "cws-demo", x[1]); a.href = x[0]; a.target = "_blank"; a.rel = "noopener"; a.appendChild(el("span", null, "↗")); grid.appendChild(a);
    });
    box.appendChild(grid);
  }
  function renderQA() {
    var box = $("[data-cws=qa]"); if (!box) return; box.textContent = "";
    var ul = el("ul");
    QA.forEach(function (q, i) {
      var li = el("li", "cws-check" + (qaDone[i] ? " cws-done" : "")), cb = el("input"); cb.type = "checkbox"; cb.checked = !!qaDone[i];
      cb.addEventListener("change", function () { qaDone[i] = cb.checked; store.set("qa:" + ptDay(), qaDone); li.classList.toggle("cws-done", cb.checked); });
      li.appendChild(cb); li.appendChild(el("span", null, q)); ul.appendChild(li);
    });
    box.appendChild(ul);
    var b = el("button", "cws-btn cws-btn-small", "COPY CHECKLIST"); b.type = "button";
    b.addEventListener("click", function () { copyText(QA.map(function (q, i) { return (qaDone[i] ? "[x] " : "[ ] ") + q; }).join("\n"), "Checklist copied"); });
    box.appendChild(b);
  }
  function renderOfferCalc() {
    var box = $("[data-cws=offer-calc]"); if (!box) return; box.textContent = "";
    var wrap = el("div", "cws-form");
    var tier = el("select"); [["standard", "Standard · $1,500"], ["deep", "Deep · $3,500"], ["diligence", "Diligence · $6,000"], ["mcp", "MCP review · $2,500"], ["mcpdeep", "MCP deep · $5,000"], ["retainer", "Trust Desk · $1,500/mo"]].forEach(function (x) { var o = el("option", null, x[1]); o.value = x[0]; tier.appendChild(o); });
    var hours = el("input"); hours.type = "number"; hours.min = "1"; hours.value = "12";
    var lab1 = el("label", null, "Offer"); lab1.appendChild(tier); var lab2 = el("label", null, "Delivery hours"); lab2.appendChild(hours);
    wrap.appendChild(lab1); wrap.appendChild(lab2); box.appendChild(wrap);
    var out = el("div", "cws-verify-out"); box.appendChild(out);
    function paint() {
      var prices = { standard: 1500, deep: 3500, diligence: 6000, mcp: 2500, mcpdeep: 5000, retainer: 1500 };
      var p = prices[tier.value] || 1500, h = Math.max(1, Number(hours.value) || 1);
      out.textContent = "Price $" + p.toLocaleString() + " · deposit $" + Math.round(p / 2).toLocaleString() + " · effective $" + Math.round(p / h) + "/hour · " + (tier.value === "retainer" ? "monthly, 2-month minimum" : "fixed scope, 48-hour turnaround");
    }
    tier.addEventListener("change", paint); hours.addEventListener("input", paint); paint();
  }
  function renderProposal() {
    var box = $("[data-cws=proposal]"); if (!box) return; box.textContent = "";
    box.innerHTML = '<div class="cws-form"><label>Client<input data-cws=p-client placeholder="Acme AI"></label><label>Problem<input data-cws=p-problem placeholder="MCP server has no review before launch"></label><label>Scope<input data-cws=p-scope placeholder="Tool-surface review, 3 fixes, re-scan, signed report"></label><div class="cws-form-row"><label>Price<input data-cws=p-price placeholder="$2,500"></label><label>Timeline<input data-cws=p-time placeholder="5 business days"></label></div></div>';
    var out = el("textarea"); out.setAttribute("data-cws", "p-out"); out.style.minHeight = "150px"; out.style.marginTop = "8px"; box.appendChild(out);
    var b = el("button", "cws-btn cws-btn-primary", "GENERATE PROPOSAL"); b.type = "button"; b.style.marginTop = "8px";
    b.addEventListener("click", function () {
      out.value = "PROPOSAL — " + (val("p-client") || "Client") + "\nFrom: [your name], FIRME AI CORPORATION\n\nProblem\n" + (val("p-problem") || "[problem]") + "\n\nScope\n" + (val("p-scope") || "[scope]") + "\n\nDeliverable\nA signed artifact that passes its own verification. If it fails, it is not delivered.\n\nPrice\n" + (val("p-price") || "[price]") + "\n\nTimeline\n" + (val("p-time") || "[timeline]") + "\n\nAcceptance\n1. The deterministic scan runs. 2. The fix is sandbox-tested. 3. An independent test proves the change. 4. The evidence bundle verifies offline.\n\n— [your name]\ncainstudio.online";
      sound("confirm"); copyText(out.value, "Proposal copied");
    });
    box.appendChild(b);
  }
  function renderInvoice() {
    var box = $("[data-cws=invoice]"); if (!box) return; box.textContent = "";
    box.innerHTML = '<div class="cws-form"><label>Client<input data-cws=i-client placeholder="Acme AI"></label><label>Work<input data-cws=i-work placeholder="MCP security review + fixes"></label><div class="cws-form-row"><label>Amount USD<input data-cws=i-amt placeholder="2500"></label><label>Due date<input data-cws=i-due type="date"></label></div></div>';
    var out = el("textarea"); out.setAttribute("data-cws", "i-out"); out.style.minHeight = "130px"; out.style.marginTop = "8px"; box.appendChild(out);
    var b = el("button", "cws-btn cws-btn-primary", "GENERATE INVOICE"); b.type = "button"; b.style.marginTop = "8px";
    b.addEventListener("click", function () {
      var amt = Number(val("i-amt") || 0);
      out.value = "INVOICE\nFIRME AI CORPORATION\n\nBill to: " + (val("i-client") || "[client]") + "\nWork: " + (val("i-work") || "[work]") + "\nAmount: $" + amt.toLocaleString() + " USD\nDue: " + (val("i-due") || "[due date]") + "\n\nPayment: [insert Stripe/payment link]\n\nEvidence: the signed bundle for this engagement is attached and verifies offline.\n\n— [your name]";
      sound("coin");
    });
    box.appendChild(b);
  }
  function renderArsenal() {
    var box = $("[data-cws=arsenal]"); if (!box || !arsenal) return; box.textContent = "";
    var c = arsenal.counts;
    box.appendChild(el("p", "cws-small", c.total + " products, services and modules · " + c.real_ways + " usable now · " + c.sell + " sellable · " + c.build + " need work · " + (c.idea || 0) + " ideas · " + c.no + " never sell."));
    var tabs = el("div", "cws-tabs");
    [["sell", "Sell now"], ["use", "Use in paid work"], ["build", "Needs work"], ["idea", "Ideas"], ["no", "Never sell"]].forEach(function (t) {
      var b = el("button", "cws-tab cws-tier-" + t[0], t[1] + " " + c[t[0]]); b.type = "button"; b.setAttribute("aria-selected", aTier === t[0]);
      b.addEventListener("click", function () { aTier = t[0]; aLimit = 40; renderArsenal(); }); tabs.appendChild(b);
    });
    box.appendChild(tabs);
    var tools = el("div", "cws-tools"), s = el("input"); s.type = "search"; s.placeholder = "Search 567 products…"; s.value = aQ;
    s.addEventListener("input", function () { aQ = s.value; aLimit = 40; paint(); }); tools.appendChild(s); box.appendChild(tools);
    var count = el("p", "cws-small"), table = el("div", "cws-arsenal"), more = el("button", "cws-btn cws-btn-small", "SHOW MORE"); more.type = "button";
    more.addEventListener("click", function () { aLimit += 100; paint(); }); box.appendChild(count); box.appendChild(table); box.appendChild(more);
    function paint() {
      table.textContent = ""; var q = aQ.toLowerCase();
      var rows = arsenal.items.filter(function (r) { if (!q && r.tier !== aTier) return false; return !q || (r.name + " " + r.what + " " + r.play + " " + r.source).toLowerCase().indexOf(q) >= 0; });
      count.textContent = rows.length + (q ? " matches across all tiers" : " in this tier");
      rows.slice(0, aLimit).forEach(function (r) {
        var row = el("div", "cws-arow cws-tier-" + r.tier), main = el("div");
        main.appendChild(el("b", null, r.name)); main.appendChild(el("span", "cws-tag cws-t-" + r.tier, ({ sell: "Sell now", use: "Use in paid work", build: "Needs work", idea: "Idea", no: "Never sell" })[r.tier] || r.tier));
        if (r.what) main.appendChild(el("p", "cws-small", r.what));
        main.appendChild(el("p", "cws-small", r.status + " · " + r.source));
        if (r.command) { var cm = el("p", "cws-small"); cm.appendChild(el("code", null, r.command)); main.appendChild(cm); }
        var side = el("div", "cws-aside"); side.appendChild(el("div", "cws-play", r.tier === "no" ? "Do not sell" : r.tier === "idea" ? "Build only when a client asks" : r.play));
        if (r.tier !== "no" && r.tier !== "idea" && r.price !== "—") side.appendChild(el("div", "cws-price", r.price));
        if (r.link) { var a = el("a", "cws-open", r.tier === "sell" ? "Open · buy link" : "Open"); a.href = r.link; if (/^https?:/.test(r.link)) { a.target = "_blank"; a.rel = "noopener"; } side.appendChild(a); }
        row.appendChild(main); row.appendChild(side); table.appendChild(row);
      });
      more.style.display = rows.length > aLimit ? "" : "none";
    }
    paint();
  }
  var aTier = store.get("aTier", "sell"), aQ = "", aLimit = 40;
  function renderNodes() {
    var nb = $("[data-cws=nodes]"); if (!nb || !arsenal) return; nb.textContent = "";
    Object.keys(arsenal.nodes || {}).forEach(function (ip) {
      var n = arsenal.nodes[ip], li = el("li");
      li.appendChild(el("span", "cws-dot " + (n.containers.length ? "cws-dot-ok" : "cws-dot-bad")));
      var t = el("div"); t.appendChild(el("b", null, n.role.split(" (")[0])); t.appendChild(el("span", "cws-small", " · " + n.containers.length + " running"));
      t.appendChild(el("p", "cws-small", (n.role.match(/\(([^)]+)\)/) || [0, ""])[1])); li.appendChild(t); nb.appendChild(li);
    });
  }

  /* ---------------------------------------------------------------- agents deck + proof */
  function renderAgentsDeck() {
    renderControlProof(); renderAgentGrid(); renderIntegrations(); renderSchedule(); renderOperatorProof();
  }
  function renderControlProof() {
    var box = $("[data-cws=control-proof]"); if (!box) return; box.textContent = "";
    var f = (gov && gov.fleet) || {}, ch = (gov && gov.chain) || {}, k = (gov && gov.kernel) || {};
    var stats = el("div", "cws-proof-hero");
    [["Agents governed", (roster ? roster.agents.length : 15), ""], ["Authorized runs", f.authorized || 0, ""],
     ["Denied", f.denied || 0, "gold"], ["Blocked probes", f.blocked_attempts || 0, "blue"],
     ["Receipts", ch.length || 0, "blue"], ["Chain", ch.ok ? "VERIFIED" : "WAITING", ""]].forEach(function (x) {
      var d = el("div", "cws-proof-stat " + (x[2] ? "cws-" + x[2] : "")); d.appendChild(el("b", null, x[1])); d.appendChild(el("span", null, x[0])); stats.appendChild(d);
    });
    box.appendChild(stats);
    box.appendChild(el("p", "cws-small", "Every scan passes through the CAIN Trust Runtime Kernel: authority → capability token → host allowlist → execution → evidence → hash-chained receipt. A DENY means the source is never called. An out-of-scope URL is blocked before a socket opens, including redirects."));
    box.appendChild(el("p", "cws-hash", "Kernel key SHA-256: " + (k.public_key_fingerprint_sha256 || "—")));
    box.appendChild(el("p", "cws-hash", "Chain head: " + (ch.head || "—")));
    var acts = el("div", "cws-card-actions");
    var verify = el("button", "cws-btn cws-btn-primary", "VERIFY CHAIN IN BROWSER"); verify.type = "button";
    verify.addEventListener("click", verifyGovernance); acts.appendChild(verify);
    var ops = el("button", "cws-btn", "VERIFY SHIFT LEDGER"); ops.type = "button"; ops.addEventListener("click", verifyOperator); acts.appendChild(ops);
    var cmd = el("button", "cws-btn", "COPY OFFLINE VERIFIERS"); cmd.type = "button";
    cmd.addEventListener("click", function () { copyText("python3 scripts/workstation/verify_governance.py\npython3 scripts/workstation/verify_operator.py", "Verifier commands copied"); }); acts.appendChild(cmd);
    var dl = el("a", "cws-btn", "DOWNLOAD RECEIPTS"); dl.href = DATA.gov; dl.download = "workstation-governance.json"; dl.target = "_blank"; acts.appendChild(dl);
    box.appendChild(acts);
    var out = el("div", "cws-verify-out"); out.setAttribute("data-cws", "gov-verify"); out.textContent = "Run the verifier: it recomputes every receipt hash in this browser."; box.appendChild(out);
    if (gov && gov.runs && gov.runs.length) {
      var latest = gov.runs.slice(-6).reverse(), ul = el("ul", "cws-pulse-list"); ul.style.marginTop = "8px";
      latest.forEach(function (r) {
        var li = el("li"); li.appendChild(el("b", null, r.agent_num + " " + r.agent_name + " "));
        li.appendChild(el("span", "cws-tag " + (r.decision === "ALLOW" ? "cws-t-state-cain-ready" : "cws-t-no"), r.decision));
        li.appendChild(document.createTextNode(" · " + r.new_items + " new · token " + shortHash(r.capability_token, 13) + " · evidence " + shortHash(r.evidence_id, 13)));
        ul.appendChild(li);
      });
      box.appendChild(ul);
    }
  }
  function renderAgentGrid() {
    var box = $("[data-cws=agent-grid]"); if (!box) return; box.textContent = "";
    var grid = el("div", "cws-agent-grid");
    (roster ? roster.agents : []).forEach(function (a) {
      var h = agents && agents.agents && agents.agents[a.name], src = feed && feed.sources && feed.sources[a.name];
      var g = gov && gov.agents && gov.agents[a.name];
      var d = el("div", "cws-agent-card"), top = el("div", "cws-agent-card-top");
      var dot = el("span", "cws-dot " + (!h ? "cws-dot-wait" : h.ok ? "cws-dot-ok" : "cws-dot-bad")); top.appendChild(dot);
      top.appendChild(el("span", "cws-agent-num", a.num)); top.appendChild(el("b", null, a.name)); d.appendChild(top);
      d.appendChild(el("p", null, a.role));
      d.appendChild(el("p", null, "Hosts: " + (a.hosts || []).join(", ")));
      d.appendChild(el("p", null, h ? "Last: " + ago(h.last_run) + " · " + h.summary : "Waiting for first governed run"));
      if (g) d.appendChild(el("p", "cws-hash", "Token " + shortHash(g.capability_token, 14) + " · evidence " + shortHash(g.evidence_id, 14)));
      if (src && !src.ok) d.appendChild(el("p", "cws-bad", "Source failure: " + (src.error || "unknown")));
      grid.appendChild(d);
    });
    box.appendChild(grid);
  }
  function renderIntegrations() {
    var box = $("[data-cws=integrations]"); if (!box || !integrations) return; box.textContent = "";
    var s = integrations.stats;
    box.appendChild(el("p", "cws-small", s.total + " apps and feeds · " + s.by_status.live + " live with no key · " + s.by_status.wire + " need a key/OAuth. Nothing is called connected until it is."));
    var cats = ["All"].concat(Object.keys(s.by_cat)), active = store.get("intCat", "All"), wired = store.get("wired", {});
    var tabs = el("div", "cws-tabs");
    cats.forEach(function (c) { var b = el("button", "cws-tab", c + (c === "All" ? "" : " " + s.by_cat[c])); b.type = "button"; b.setAttribute("aria-selected", active === c); b.addEventListener("click", function () { store.set("intCat", c); renderIntegrations(); }); tabs.appendChild(b); });
    box.appendChild(tabs);
    var grid = el("div", "cws-int-grid");
    integrations.items.filter(function (i) { return active === "All" || i.cat === active; }).forEach(function (i) {
      var d = el("div", "cws-int"), top = el("div", "cws-int-top");
      var left = el("span", "cws-int-name"); left.appendChild(appIcon(i.icon, i.name)); left.appendChild(el("b", null, i.name));
      top.appendChild(left);
      var st = el("span", "cws-tag " + (i.status === "live" ? "cws-state-cain-ready" : "cws-state-build"), i.status === "live" ? "LIVE" : "WIRE");
      top.appendChild(st); d.appendChild(top);
      d.appendChild(el("p", null, i.why));
      d.appendChild(el("p", "cws-key", "Key: " + i.key));
      var row = el("div", "cws-lead-actions");
      var a = el("a", "cws-mini", "OPEN"); a.href = i.url; a.target = "_blank"; a.rel = "noopener"; row.appendChild(a);
      var cb = el("label", "cws-check"); var boxcb = el("input"); boxcb.type = "checkbox"; boxcb.checked = !!wired[i.name];
      boxcb.addEventListener("change", function () { wired[i.name] = boxcb.checked; store.set("wired", wired); });
      cb.appendChild(boxcb); cb.appendChild(el("span", null, "wired")); row.appendChild(cb);
      d.appendChild(row); grid.appendChild(d);
    });
    box.appendChild(grid);
  }
  function renderSchedule() {
    var box = $("[data-cws=scan-schedule]"); if (!box) return; box.textContent = "";
    var now = new Date(), slot = now.getUTCHours() * 2 + (now.getUTCMinutes() >= 30 ? 1 : 0);
    box.appendChild(el("p", "cws-small", "15 agents · every 15 minutes · 96 slots a day (UTC). The next pass is the next quarter-hour."));
    var g = el("div", "cws-sched");
    for (var i = 0; i < 96; i++) { var d = el("span", "cws-slot" + (i < slot ? " cws-past" : "") + (i === slot ? " cws-nowslot" : "")); d.title = pad(Math.floor(i / 4)) + ":" + pad((i % 4) * 15) + " UTC"; g.appendChild(d); }
    box.appendChild(g);
  }
  function renderOperatorProof() {
    var box = $("[data-cws=operator-proof]"); if (!box) return; box.textContent = "";
    var s = (operatorDoc && operatorDoc.summary) || {};
    var stats = el("div", "cws-proof-hero");
    [["Signed hours", (s.total_hours || 0) + " h", ""], ["Today", (s.today_hours || 0) + " / 10 h", "gold"],
     ["Sessions", s.sessions || 0, "blue"], ["Days", s.days_recorded || 0, ""], ["Armed", opKey ? "YES" : "NO", opKey ? "" : "gold"]].forEach(function (x) {
      var d = el("div", "cws-proof-stat " + (x[2] ? "cws-" + x[2] : "")); d.appendChild(el("b", null, x[1])); d.appendChild(el("span", null, x[0])); stats.appendChild(d);
    });
    box.appendChild(stats);
    box.appendChild(el("p", "cws-small", "Server timestamps decide duration. Every clock-in, action and clock-out is authorized by the CAIN kernel and hash-chained. The browser's clock is stored only as a claim."));
    if (lastReceipt) {
      box.appendChild(el("p", "cws-hash", "Last receipt: " + lastReceipt.event + " · " + lastReceipt.server_at + " · " + shortHash(lastReceipt.hash, 24)));
      box.appendChild(el("p", "cws-hash", "Kernel: " + lastReceipt.kernel.decision + " · token " + shortHash(lastReceipt.kernel.capability_token, 14) + " · evidence " + shortHash(lastReceipt.kernel.evidence_id, 14)));
    } else if (!opKey) box.appendChild(el("p", "cws-warn", "No Work Station password saved in this browser. Shift receipts are local only. Enter the password to sign receipts."));
    var row = el("div", "cws-form-row"); row.style.marginTop = "8px";
    var inp = el("input"); inp.type = "password"; inp.placeholder = "Enter password"; inp.setAttribute("data-cws", "opkey-input"); inp.setAttribute("aria-label", "Enter password"); inp.value = opKey || "";
    var arm = el("button", "cws-btn cws-btn-small", "ARM LEDGER"); arm.type = "button";
    arm.addEventListener("click", function () { var v = inp.value.trim(); if (!v) { toast("Enter the password first", true); return; } opKey = v; store.set("opkey", v); toast("Password saved"); sound("confirm"); renderOperatorProof(); });
    row.appendChild(inp); row.appendChild(arm); box.appendChild(row);
    var acts = el("div", "cws-card-actions");
    var v = el("button", "cws-btn", "VERIFY SHIFT LEDGER"); v.type = "button"; v.addEventListener("click", verifyOperator); acts.appendChild(v);
    var dl = el("a", "cws-btn", "DOWNLOAD LEDGER"); dl.href = DATA.operator; dl.download = "workstation-operator.json"; dl.target = "_blank"; acts.appendChild(dl);
    box.appendChild(acts);
    var out = el("div", "cws-verify-out"); out.setAttribute("data-cws", "op-verify"); out.textContent = "Signed shift receipts verify against the operator kernel key."; box.appendChild(out);
    if (operatorDoc && operatorDoc.receipts && operatorDoc.receipts.length) {
      var ul = el("ul", "cws-pulse-list"); ul.style.marginTop = "8px";
      operatorDoc.receipts.slice(-5).reverse().forEach(function (r) { var li = el("li"); li.appendChild(el("b", null, r.event + " ")); li.appendChild(document.createTextNode(r.server_at + " · " + (r.shift ? r.shift.duration_hours + " h" : "") + " · " + shortHash(r.hash, 18))); ul.appendChild(li); });
      box.appendChild(ul);
    }
  }
  function verifyGovernance() {
    var out = $("[data-cws=gov-verify]"); if (!out) return;
    out.className = "cws-verify-out"; out.textContent = "Recomputing every receipt hash…";
    getJSON(DATA.gov).then(function (d) {
      if (!d.runs || !d.runs.length) { out.textContent = "No receipts yet. The first governed scan will write them."; return; }
      var prev = d.runs[0].prev || "GENESIS", fails = 0;
      function canon(o) {
        if (o === null || typeof o !== "object") return JSON.stringify(o);
        if (Array.isArray(o)) return "[" + o.map(canon).join(",") + "]";
        return "{" + Object.keys(o).sort().map(function (k) { return JSON.stringify(k) + ":" + canon(o[k]); }).join(",") + "}";
      }
      var chain = Promise.resolve();
      d.runs.forEach(function (r, i) {
        chain = chain.then(function () {
          var body = {}; Object.keys(r).forEach(function (k) { if (k !== "prev" && k !== "hash") body[k] = r[k]; });
          if (r.prev !== prev) { fails++; return; }
          return sha256Text("CAIN-WS-GOV-v1|" + prev + "|" + canon(body)).then(function (h) {
            if (h !== r.hash) fails++;
            prev = r.hash;
          });
        });
      });
      chain.then(function () {
        var proofs = Object.keys(d.proofs || {}).length;
        if (fails === 0) {
          out.className = "cws-verify-out cws-pass";
          out.textContent = "PASS · " + d.runs.length + " receipt links recomputed · head " + shortHash(prev, 24) + " · " + proofs + " agent proofs · kernel " + shortHash(d.kernel && d.kernel.public_key_fingerprint_sha256, 16);
          sound("confirm"); toast("Governance chain verified in this browser");
        } else {
          out.className = "cws-verify-out cws-fail";
          out.textContent = "FAIL · " + fails + " broken link(s). Do not trust this file.";
          sound("error");
        }
      });
    }).catch(function () { out.className = "cws-verify-out cws-fail"; out.textContent = "Could not load the receipts."; });
  }
  function verifyOperator() {
    var out = $("[data-cws=op-verify]"); if (!out) return;
    out.className = "cws-verify-out"; out.textContent = "Asking the operator ledger to verify…";
    fetch("/workstation/operator/verify?t=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
      if (d.ok) { out.className = "cws-verify-out cws-pass"; out.textContent = "PASS · " + d.receipts + " signed shift receipts · every event ALLOW · head " + shortHash(d.head, 24); sound("confirm"); }
      else { out.className = "cws-verify-out cws-fail"; out.textContent = "FAIL · " + (d.detail || "chain mismatch"); sound("error"); }
    }).catch(function () {
      getJSON(DATA.operator).then(function (d) {
        if (d.chain && d.chain.ok) { out.className = "cws-verify-out cws-pass"; out.textContent = "File chain OK · " + d.chain.length + " links · head " + shortHash(d.chain.head, 24) + ". Run the Python verifier for Ed25519."; }
        else { out.className = "cws-verify-out cws-fail"; out.textContent = "Ledger not verifiable yet."; }
      }).catch(function () { out.className = "cws-verify-out cws-fail"; out.textContent = "Could not load the ledger."; });
    });
  }
  function renderStatus() {
    var k = $("[data-cws=kernel-state]"); if (k) k.textContent = gov ? (gov.chain && gov.chain.ok ? "VERIFIED" : "CHECK") : "WAITING";
    var c = $("[data-cws=chain-kpi]"); if (c) c.textContent = gov && gov.chain ? gov.chain.length + " links" : "—";
    var f = $("[data-cws=fleet-kpi]"); if (f) f.textContent = liveAgents() + "/15";
    var d = $("[data-cws=gov-decision]"); if (d) d.textContent = gov && gov.fleet ? (gov.fleet.last_decision || "—") : "—";
  }

  /* ---------------------------------------------------------------- decks */
  var deck = store.get("deck", "sell");
  function goDeck(name, scroll) {
    deck = name; store.set("deck", name);
    $$("[data-deck-btn]").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-deck-btn") === name ? "true" : "false"); });
    $$("[data-deck]").forEach(function (d) { d.classList.toggle("cws-active", d.getAttribute("data-deck") === name); });
    if (name === "agents") { renderAgentsDeck(); }
    if (name === "sell") { renderRevenue(); }
    if (name === "media") { initMediaStudio(); }
    if (name === "workbench") { renderWorkbench(); }
    if (name === "outreach") { buildComposer(); renderOutreach(); }
    if (name === "radar") { renderMoneyMap(); renderFeed(); }
    pushPulse("DECK · " + name.toUpperCase());
    // Only scroll when a person actually chose a deck. The initial render must leave the page at the top.
    if (scroll !== false) {
      var top = root.getBoundingClientRect().top + window.scrollY - 10;
      window.scrollTo({ top: top, behavior: REDUCED ? "auto" : "smooth" });
    }
  }

  /* ---------------------------------------------------------------- SELL CAIN-42 */
  function renderRevenue() {
    if (!revenue) return;
    var stats = $("[data-cws=rev-stats]"); if (stats) {
      stats.textContent = "";
      [["Revenue streams", revenue.stats.streams, ""], ["Productized offers", revenue.stats.offers, "gold"],
       ["Ready to sell", revenue.stats.by_status.sell, ""], ["Needs assembly", revenue.stats.by_status.build, "blue"],
       ["Needs a partner", revenue.stats.by_status.partner, "gold"], ["Entry price", "$" + revenue.stats.price_floor, ""]].forEach(function (x) {
        var d = el("div", "cws-proof-stat " + (x[2] ? "cws-" + x[2] : "")); d.appendChild(el("b", null, x[1])); d.appendChild(el("span", null, x[0])); stats.appendChild(d);
      });
    }
    renderRevStreams(); renderRevOffers(); renderDealBuilder(); renderObjections(); renderEvidence();
    renderSalesOffice();
    var t = $("[data-cws=tab-sell]"); if (t) t.textContent = revenue.stats.streams + revenue.stats.offers;
  }
  function renderRevStreams() {
    var box = $("[data-cws=rev-streams]"); if (!box) return; box.textContent = "";
    var grid = el("div", "cws-rev-grid");
    revenue.streams.forEach(function (s) {
      var d = el("article", "cws-rev-card");
      var top = el("div", "cws-card-top");
      top.appendChild(el("span", "cws-tag cws-speed-" + s.speed, "#" + s.num + " · " + (s.speed === "week" ? "CASH THIS WEEK" : s.speed === "month" ? "THIS MONTH" : "3+ MONTHS")));
      top.appendChild(el("span", "cws-tag " + (s.recurring ? "cws-state-cain-ready" : ""), s.recurring ? "RECURRING" : "ONE-TIME"));
      d.appendChild(top);
      d.appendChild(el("h4", null, s.name));
      d.appendChild(el("div", "cws-price", s.price + " · " + s.buyer));
      d.appendChild(el("p", null, s.promise));
      d.appendChild(el("p", "cws-cain", "Deliverable: " + s.deliverable));
      d.appendChild(el("p", "cws-step", "First step: " + s.first_step));
      if (s.gate && s.gate !== "none") d.appendChild(el("p", "cws-warn", "Gate: " + s.gate));
      var acts = el("div", "cws-card-actions");
      var pitch = el("button", "cws-mini", "PITCH THIS"); pitch.type = "button"; pitch.addEventListener("click", function () { pitchRevenue(s); }); acts.appendChild(pitch);
      var one = el("button", "cws-mini", "COPY ONE-PAGER"); one.type = "button"; one.addEventListener("click", function () { copyText(onePager(s), "One-pager copied"); }); acts.appendChild(one);
      var asset = el("button", "cws-mini", "MAKE ASSET"); asset.type = "button"; asset.addEventListener("click", function () { openMediaForProduct(s.name); }); acts.appendChild(asset);
      if (s.demo) { var a = el("a", "cws-mini", "LIVE DEMO ↗"); a.href = s.demo; a.target = "_blank"; a.rel = "noopener"; acts.appendChild(a); }
      if (s.proof) { var p = el("a", "cws-mini", "PROOF ↗"); p.href = s.proof; p.target = "_blank"; p.rel = "noopener"; acts.appendChild(p); }
      d.appendChild(acts); grid.appendChild(d);
    });
    box.appendChild(grid);
  }
  function onePager(s) {
    return s.name + "\n" + s.price + "\n\nBuyer: " + s.buyer + "\n\nPromise: " + s.promise + "\n\nDeliverable: " + s.deliverable + "\n\nFirst step: " + s.first_step + "\n\nWhy now: " + s.motion + "\n\nObjection: " + s.objection + "\nAnswer: " + s.response + "\n\nDemo: https://cainstudio.online" + (s.demo || "/") + "\nProof: https://cainstudio.online" + (s.proof || "/proof") + "\n\nthe founder · FIRME AI CORPORATION";
  }
  function renderRevOffers() {
    var box = $("[data-cws=rev-offers]"); if (!box || !revenue) return; box.textContent = "";
    var active = store.get("offerStatus", "sell"), q = store.get("offerQ", "");
    var tabs = el("div", "cws-tabs");
    [["all", "All " + revenue.offers.length], ["sell", "Ready now " + revenue.stats.by_status.sell], ["build", "Build " + revenue.stats.by_status.build], ["partner", "Partner " + revenue.stats.by_status.partner]].forEach(function (t) {
      var b = el("button", "cws-tab", t[1]); b.type = "button"; b.setAttribute("aria-selected", active === t[0]);
      b.addEventListener("click", function () { store.set("offerStatus", t[0]); renderRevOffers(); }); tabs.appendChild(b);
    });
    box.appendChild(tabs);
    var tools = el("div", "cws-tools"), s = el("input"); s.type = "search"; s.placeholder = "Search offers: MCP, audit, evidence, fix…"; s.value = q;
    s.addEventListener("input", function () { store.set("offerQ", s.value); paint(); }); tools.appendChild(s); box.appendChild(tools);
    var count = el("p", "cws-small"), grid = el("div", "cws-rev-grid"); box.appendChild(count); box.appendChild(grid);
    function paint() {
      var query = s.value.toLowerCase();
      var rows = revenue.offers.filter(function (o) { if (active !== "all" && o.status !== active) return false; return !query || (o.name + " " + o.buyer + " " + o.what + " " + o.price).toLowerCase().indexOf(query) >= 0; });
      count.textContent = rows.length + " offers" + (query ? " matching “" + s.value + "”" : "");
      grid.textContent = "";
      rows.forEach(function (o) {
        var d = el("article", "cws-rev-card cws-rev-" + o.status);
        var top = el("div", "cws-card-top"); top.appendChild(el("span", "cws-tag " + (o.status === "sell" ? "cws-state-cain-ready" : o.status === "build" ? "cws-state-build" : "cws-state-partner"), o.status === "sell" ? "READY NOW" : o.status.toUpperCase())); d.appendChild(top);
        d.appendChild(el("h4", null, o.name));
        d.appendChild(el("div", "cws-price", o.price + " · " + o.unit));
        d.appendChild(el("p", null, o.buyer));
        d.appendChild(el("p", "cws-small", o.what));
        var acts = el("div", "cws-card-actions");
        var pitch = el("button", "cws-mini", "PITCH"); pitch.type = "button"; pitch.addEventListener("click", function () { pitchOffer({ title: o.name, how: o.what, price: o.price, buyer: o.buyer, step: "Open the demo, send the finding" }, "revenue"); }); acts.appendChild(pitch);
        var asset = el("button", "cws-mini", "MAKE ASSET"); asset.type = "button"; asset.addEventListener("click", function () { openMediaForProduct(o.name); }); acts.appendChild(asset);
        if (o.demo) { var a = el("a", "cws-mini", "DEMO ↗"); a.href = o.demo; a.target = "_blank"; a.rel = "noopener"; acts.appendChild(a); }
        if (o.proof) { var p = el("a", "cws-mini", "PROOF ↗"); p.href = o.proof; p.target = "_blank"; p.rel = "noopener"; acts.appendChild(p); }
        d.appendChild(acts); grid.appendChild(d);
      });
    }
    paint();
  }
  function renderDealBuilder() {
    var box = $("[data-cws=deal-builder]"); if (!box || !revenue) return; box.textContent = "";
    box.innerHTML = '<div class="cws-form">' +
      '<label>Offer<select data-cws="d-offer"></select></label>' +
      '<div class="cws-form-row"><label>Buyer / company<input data-cws="d-buyer" placeholder="Acme AI"></label><label>Price<input data-cws="d-price" placeholder="$2,500"></label></div>' +
      '<div class="cws-form-row"><label>Urgency<select data-cws="d-urgency"><option>This week</option><option>This month</option><option>Next quarter</option></select></label><label>Proof to lead with<select data-cws="d-proof"><option>Live demo</option><option>Signed evidence bundle</option><option>Published benchmark</option><option>Named case study</option></select></label></div>' +
      '</div>';
    var sel = box.querySelector("[data-cws=d-offer]");
    revenue.offers.forEach(function (o) { var op = el("option", null, o.name + " · " + o.price); op.value = o.id; sel.appendChild(op); });
    var out = el("textarea"); out.setAttribute("data-cws", "d-out"); out.style.minHeight = "160px"; out.style.marginTop = "8px"; out.style.width = "100%"; out.style.background = "#00130a"; out.style.color = "var(--cws-text)"; out.style.border = "1px solid var(--cws-line)"; out.style.borderRadius = "5px"; out.style.font = "0.72rem var(--cws-mono)"; out.style.padding = "8px"; box.appendChild(out);
    function offer() { return revenue.offers.filter(function (o) { return o.id === sel.value; })[0] || revenue.offers[0]; }
    function paint() {
      var o = offer();
      var b = box.querySelector("[data-cws=d-buyer]"), p = box.querySelector("[data-cws=d-price]");
      if (b && !b.value) b.value = o.buyer.split(",")[0];
      if (p) p.value = o.price;
      var s = revenue.streams.filter(function (x) { return x.id === o.stream; })[0] || revenue.streams[0];
      out.value = "ONE-PAGER — " + o.name + "\nBuyer: " + (b.value || o.buyer) + "\nPrice: " + (p.value || o.price) + " (" + o.unit + ")\nTimeline: " + box.querySelector("[data-cws=d-urgency]").value + "\n\nWhat you get\n" + o.what + "\n\nHow it is proved\n" + box.querySelector("[data-cws=d-proof]").value + ". Demo: https://cainstudio.online" + o.demo + "\n\nWhy now\n" + s.motion + "\n\nFirst step\n" + s.first_step + "\n\nRisk reversal\nIf the deliverable fails its own verification, it is not delivered and you do not pay.\n\n— [your name]\nFIRME AI CORPORATION · cainstudio.online";
    }
    sel.addEventListener("change", paint);
    box.querySelector("[data-cws=d-buyer]").addEventListener("input", paint);
    box.querySelector("[data-cws=d-price]").addEventListener("input", paint);
    box.querySelector("[data-cws=d-urgency]").addEventListener("change", paint);
    box.querySelector("[data-cws=d-proof]").addEventListener("change", paint);
    var acts = el("div", "cws-card-actions"); acts.style.marginTop = "8px";
    var copy = el("button", "cws-btn cws-btn-small", "COPY ONE-PAGER"); copy.type = "button"; copy.addEventListener("click", function () { copyText(out.value, "One-pager copied"); }); acts.appendChild(copy);
    var email = el("button", "cws-btn cws-btn-small cws-btn-primary", "TURN INTO EMAIL"); email.type = "button";
    email.addEventListener("click", function () {
      var o = offer(); buildComposer();
      setVal("f-company", box.querySelector("[data-cws=d-buyer]").value); setVal("f-need", o.what + " — " + o.name); setVal("f-source", "deal builder");
      setVal("f-offer", o.stream === "mcp-review" ? "mcp" : o.stream === "fix-prove" ? "fix" : o.stream === "evidence-pack" ? "evidence" : o.stream === "trust-desk" ? "retainer" : o.stream === "fabrication-audit" ? "audit" : "automation");
      generateEmail(); goDeck("outreach"); toast("Email draft ready — personalize the first line");
    }); acts.appendChild(email);
    box.appendChild(acts); paint();
  }
  function renderObjections() {
    var box = $("[data-cws=objections]"); if (!box || !revenue) return; box.textContent = "";
    revenue.objections.forEach(function (o) {
      var d = el("div", "cws-objection"), b = el("button", "cws-mini", "“" + o.objection + "”"); b.type = "button";
      var r = el("p", "cws-small", o.response); r.style.display = "none";
      b.addEventListener("click", function () { r.style.display = r.style.display === "none" ? "" : "none"; sound("data"); });
      d.appendChild(b); d.appendChild(r); box.appendChild(d);
    });
  }
  function renderEvidence() {
    var box = $("[data-cws=market-evidence]"); if (!box || !revenue) return; box.textContent = "";
    var ul = el("ul", "cws-signals");
    revenue.evidence.forEach(function (e) {
      var li = el("li"); li.appendChild(el("b", null, e.figure + " ")); li.appendChild(document.createTextNode("· " + e.claim + " "));
      var a = el("a", null, e.source); a.href = e.url; a.target = "_blank"; a.rel = "noopener"; li.appendChild(a); ul.appendChild(li);
    });
    box.appendChild(ul);
    box.appendChild(el("p", "cws-small", "Public 2026 market data. It anchors the price book; it is not a revenue claim."));
  }
  function pitchRevenue(s) {
    buildComposer();
    setVal("f-company", ""); setVal("f-need", s.promise + " Scope: " + s.deliverable);
    setVal("f-source", "revenue stream " + s.num);
    setVal("f-offer", s.id === "mcp-review" ? "mcp" : s.id === "fix-prove" ? "fix" : s.id === "evidence-pack" ? "evidence" : s.id === "trust-desk" ? "retainer" : "audit");
    setVal("f-personal", s.motion); generateEmail(); goDeck("outreach"); sound("coin"); toast("Draft ready — lead with the live demo");
  }
  var demoRunning = false;
  function runLiveDemo() {
    var out = $("[data-cws=demo-out]"), ta = $("[data-cws=demo-tool]"); if (!out || !ta || demoRunning) return;
    var tool;
    try { tool = JSON.parse(ta.value); } catch (e) { out.className = "cws-verify-out cws-fail"; out.textContent = "Invalid JSON: " + e.message; sound("error"); return; }
    demoRunning = true; out.className = "cws-verify-out"; out.textContent = "Running the real deterministic scanner…"; sound("scan");
    fetch("/mcpgate-keystone/scan-source", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tool: tool }) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); })
      .then(function (res) {
        demoRunning = false;
        if (!res.ok) { out.className = "cws-verify-out cws-fail"; out.textContent = "Scan refused (" + res.status + "): " + JSON.stringify(res.j).slice(0, 300); sound("error"); return; }
        var j = res.j, findings = j.findings || j.finding || [], risk = j.risk_level || j.risk || j.verdict || "—";
        out.className = "cws-verify-out " + (String(risk).toLowerCase().indexOf("high") >= 0 || String(risk).toLowerCase().indexOf("critical") >= 0 ? "cws-fail" : "cws-pass");
        var html = "<b>VERDICT: " + esc(String(risk).toUpperCase()) + "</b> · " + (j.scanned_ms || "?") + " ms · engine " + esc(j.engine || "mcp-security-scanner") + "<br>";
        if (findings.length) findings.slice(0, 6).forEach(function (f) { html += "• [" + esc(f.severity || "?") + "] " + esc(f.type || "") + " at " + esc(f.location || "") + " — " + esc(f.detail || "") + "<br>"; });
        else html += "No findings returned. Try a tool with a destructive action or an injected instruction in the description.<br>";
        out.innerHTML = html; sound("alert"); toast("Live scan complete · use this on the call"); pushPulse("LIVE DEMO · MCP scan " + risk);
      })
      .catch(function () { demoRunning = false; out.className = "cws-verify-out cws-fail"; out.textContent = "Scanner unreachable. Use the full demo route."; sound("error"); });
  }

  /* ---------------------------------------------------------------- SALES OFFICE */
  function parseMoney(s) {
    var m = String(s || "").match(/[\d][\d,]*(?:\.\d+)?/g);
    if (!m) return 0;
    var nums = m.map(function (x) { return Number(x.replace(/,/g, "")); }).filter(function (n) { return n > 0; });
    if (!nums.length) return 0;
    return nums.length > 1 ? Math.round((nums[0] + nums[1]) / 2) : nums[0];
  }
  var winsLosses = store.get("winloss", []);
  var callLog = store.get("calls", []);
  var salesTab = store.get("salesTab", "overview");
  function goSellTab(name) {
    salesTab = name; store.set("salesTab", name);
    $$("[data-sell-tab]").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-sell-tab") === name ? "true" : "false"); });
    $$("[data-sell-panel]").forEach(function (p) { p.hidden = p.getAttribute("data-sell-panel") !== name; });
    if (name === "products") { renderRevStreams(); renderRevOffers(); }
    if (name === "technology") { renderTechnology(); }
    if (name === "battle") { renderObjections(); renderEvidence(); }
    if (name === "apps") { renderSalesApps(); }
  }
  function renderSalesOffice() {
    if (!salesTools) return;
    renderSalesDashboard(); renderSalesQuota(); renderSalesQuick(); renderSalesPipeline(); renderSalesPlaybook();
    renderSalesScripts(); renderSalesTimer(); renderSalesSequences(); renderSalesPersonas();
    renderSubjectTester(); renderLinkedIn(); renderCompetitors(); renderSecurity(); renderContract();
    renderPaymentLinks(); renderGuardrails(); renderSalesApps(); renderWinLoss(); renderSalesDemoScript();
    renderTechnology(); renderPresentationStudio();
    goSellTab(salesTab);
  }
  function renderSalesDashboard() {
    var box = $("[data-cws=sales-dashboard]"); if (!box || !salesTools) return; box.textContent = "";
    var q = Object.assign({}, salesTools.quota, store.get("salesQuota", {}));
    var paid = Number(sc.paid || 0), goal = Number(q.weekly_goal_usd) || 1500;
    var probs = { new: 0.05, contacted: 0.1, replied: 0.25, call: 0.4, proposal: 0.6, won: 1, lost: 0 };
    var pipeline = 0, weighted = 0, won = 0, lost = 0;
    crm.leads.forEach(function (l) {
      var v = Number(l.price) || parseMoney(l.price) || parseMoney(l.offer) || q.avg_deal_usd;
      pipeline += v; weighted += v * (probs[l.status] || 0.05);
      if (l.status === "won") won++; if (l.status === "lost") lost++;
    });
    var stats = el("div", "cws-proof-hero");
    [["Paid this week", "$" + paid.toLocaleString(), ""], ["Weekly goal", "$" + goal.toLocaleString(), "gold"],
     ["Progress", Math.round(100 * paid / goal) + "%", paid >= goal ? "" : "gold"],
     ["Pipeline", "$" + Math.round(pipeline).toLocaleString(), "blue"], ["Weighted", "$" + Math.round(weighted).toLocaleString(), "blue"],
     ["Commission", "$" + Math.round(paid * (Number(q.commission_rate) || 0.1)).toLocaleString(), ""],
     ["Leads", crm.leads.length, ""], ["Won / lost", won + " / " + lost, ""]].forEach(function (x) {
      var d = el("div", "cws-proof-stat " + (x[2] ? "cws-" + x[2] : "")); d.appendChild(el("b", null, x[1])); d.appendChild(el("span", null, x[0])); stats.appendChild(d);
    });
    box.appendChild(stats);
    var dealsNeeded = Math.max(1, Math.ceil(Math.max(0, goal - paid) / Math.max(1, q.avg_deal_usd)));
    var callsNeeded = Math.ceil(dealsNeeded / Math.max(0.01, q.close_rate));
    box.appendChild(el("p", "cws-small", dealsNeeded + " more deal(s) to hit the weekly goal · about " + callsNeeded + " real conversations · " + (callsNeeded * 5) + " targeted emails. Commission is " + Math.round((Number(q.commission_rate) || 0.1) * 100) + "% of cash collected."));
  }
  function renderSalesQuota() {
    var box = $("[data-cws=sales-quota]"); if (!box || !salesTools) return; box.textContent = "";
    var q = Object.assign({}, salesTools.quota, store.get("salesQuota", {}));
    var wrap = el("div", "cws-dials");
    [["weekly_goal_usd", "Weekly goal $", 500, 25000, 100], ["avg_deal_usd", "Average deal $", 500, 25000, 100], ["close_rate", "Close rate", 0.05, 0.9, 0.01], ["commission_rate", "Commission", 0.01, 0.5, 0.01]].forEach(function (d) {
      var row = el("div", "cws-dial"), lab = el("label"), b = el("b", null, d[0].indexOf("rate") >= 0 ? Math.round(q[d[0]] * 100) + "%" : "$" + Number(q[d[0]]).toLocaleString());
      lab.appendChild(document.createTextNode(d[1])); lab.appendChild(b);
      var inp = el("input"); inp.type = "range"; inp.min = d[2]; inp.max = d[3]; inp.step = d[4]; inp.value = q[d[0]]; inp.setAttribute("aria-label", d[1]);
      inp.addEventListener("input", function () { q[d[0]] = Number(inp.value); store.set("salesQuota", q); b.textContent = d[0].indexOf("rate") >= 0 ? Math.round(q[d[0]] * 100) + "%" : "$" + Number(q[d[0]]).toLocaleString(); renderSalesDashboard(); });
      row.appendChild(lab); row.appendChild(inp); wrap.appendChild(row);
    });
    box.appendChild(wrap);
  }
  function renderSalesQuick() {
    var box = $("[data-cws=sales-quick]"); if (!box) return; box.textContent = "";
    var acts = [
      ["▶ START A CALL", function () { var b = $("[data-cws=call-start]"); if (b) { b.click(); var t = $("[data-cws=sales-timer]"); if (t) t.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "center" }); } }],
      ["✉ OPEN COMPOSER", function () { buildComposer(); goDeck("outreach"); }],
      ["▦ BROWSE PRODUCTS", function () { goSellTab("products"); }],
      ["⚔ HANDLE AN OBJECTION", function () { goSellTab("battle"); }],
      ["⚙ WIRE AN APP", function () { goSellTab("apps"); }],
      ["▣ SEE THE PROOF", function () { goDeck("agents"); }]
    ];
    var row = el("div", "cws-card-actions");
    acts.forEach(function (a) { var b = el("button", "cws-btn cws-btn-small", a[0]); b.type = "button"; b.addEventListener("click", function () { sound("laser"); a[1](); }); row.appendChild(b); });
    box.appendChild(row);
  }
  function renderSalesPipeline() {
    var box = $("[data-cws=sales-pipeline]"); if (!box) return; box.textContent = "";
    var groups = { new: [], contacted: [], replied: [], call: [], proposal: [], won: [], lost: [] };
    crm.leads.forEach(function (l) { (groups[l.status] = groups[l.status] || []).push(l); });
    var row = el("div", "cws-pipeline");
    Object.keys(groups).forEach(function (k) {
      if (!groups[k].length) return;
      var d = el("div", "cws-lead"); d.appendChild(el("b", null, k.toUpperCase() + " · " + groups[k].length));
      groups[k].slice(0, 4).forEach(function (l) { d.appendChild(el("div", "cws-small", (l.company || l.name) + " · " + (l.price || l.offer || ""))); });
      row.appendChild(d);
    });
    if (!crm.leads.length) row.appendChild(el("p", "cws-small", "No pipeline yet. Pitch a product or a gig to create the first lead."));
    box.appendChild(row);
  }
  function renderSalesPlaybook() {
    var box = $("[data-cws=sales-playbook]"); if (!box || !salesTools) return; box.textContent = "";
    var done = store.get("salesPlaybook:" + ptDay(), {});
    var ul = el("ul");
    salesTools.playbook.forEach(function (p, i) {
      var li = el("li", "cws-check" + (done[i] ? " cws-done" : "")), cb = el("input"); cb.type = "checkbox"; cb.checked = !!done[i];
      cb.addEventListener("change", function () { done[i] = cb.checked; store.set("salesPlaybook:" + ptDay(), done); li.classList.toggle("cws-done", cb.checked); });
      li.appendChild(cb); li.appendChild(el("span", null, p.when + " — " + p.what)); ul.appendChild(li);
    });
    box.appendChild(ul);
  }
  function renderSalesScripts() {
    var box = $("[data-cws=sales-scripts]"); if (!box || !salesTools) return; box.textContent = "";
    Object.keys(salesTools.scripts).forEach(function (k) {
      var s = salesTools.scripts[k], d = el("div", "cws-script");
      d.appendChild(el("b", null, s.title));
      var ta = el("textarea"); ta.value = s.body; ta.style.minHeight = "120px";
      ta.style.width = "100%"; ta.style.background = "#00130a"; ta.style.color = "var(--cws-text)"; ta.style.border = "1px solid var(--cws-line)"; ta.style.borderRadius = "5px"; ta.style.font = ".72rem var(--cws-mono)"; ta.style.padding = "7px"; d.appendChild(ta);
      var tips = el("p", "cws-small", s.tips.join(" · ")); d.appendChild(tips);
      var b = el("button", "cws-mini", "COPY SCRIPT"); b.type = "button"; b.addEventListener("click", function () { copyText(ta.value, "Script copied"); }); d.appendChild(b);
      box.appendChild(d);
    });
  }
  var callTimer = null, callStart = 0;
  function renderSalesTimer() {
    var box = $("[data-cws=sales-timer]"); if (!box) return; box.textContent = "";
    var disp = el("div", "cws-timer", "00:00"), start = el("button", "cws-btn cws-btn-primary", "▶ START CALL"), stop = el("button", "cws-btn", "■ END + LOG");
    start.type = stop.type = "button"; start.setAttribute("data-cws", "call-start");
    start.addEventListener("click", function () {
      if (callTimer) return;
      callStart = Date.now(); sound("power");
      callTimer = setInterval(function () { var s = Math.floor((Date.now() - callStart) / 1000); disp.textContent = pad(Math.floor(s / 60)) + ":" + pad(s % 60); }, 1000);
    });
    stop.addEventListener("click", function () {
      if (!callTimer) { toast("Start the timer first", true); return; }
      clearInterval(callTimer); callTimer = null;
      var secs = Math.round((Date.now() - callStart) / 1000);
      var who = prompt("Who did you call?", "") || "call";
      var note = prompt("One line: what did they say?", "") || "";
      callLog.unshift({ at: new Date().toISOString(), who: who, seconds: secs, note: note }); callLog = callLog.slice(0, 200); store.set("calls", callLog);
      sc.calls = Number(sc.calls || 0) + 1; store.set("score:" + wk, sc); paintMoney();
      pendingMetrics.calls += 1; attest("action", { calls: 1 });
      sound("chime"); toast("Call logged · " + Math.floor(secs / 60) + "m " + (secs % 60) + "s"); renderSalesTimer();
    });
    box.appendChild(disp); var row = el("div", "cws-card-actions"); row.appendChild(start); row.appendChild(stop); box.appendChild(row);
    box.appendChild(el("p", "cws-small", "Every logged call counts on the scoreboard and the operator shift receipt."));
    var ul = el("ul", "cws-pulse-list");
    callLog.slice(0, 5).forEach(function (c) { var li = el("li"); li.appendChild(el("b", null, c.who + " ")); li.appendChild(document.createTextNode("· " + Math.floor(c.seconds / 60) + "m · " + (c.note || ""))); ul.appendChild(li); });
    if (callLog.length) box.appendChild(ul);
  }
  function renderSalesSequences() {
    var box = $("[data-cws=sales-sequences]"); if (!box || !salesTools) return; box.textContent = "";
    var sel = el("select"); salesTools.sequences.forEach(function (s, i) { var o = el("option", null, s.name + " · " + s.offer); o.value = String(i); sel.appendChild(o); });
    box.appendChild(sel);
    var out = el("div"); box.appendChild(out);
    function paint() {
      out.textContent = ""; var s = salesTools.sequences[Number(sel.value)] || salesTools.sequences[0];
      s.steps.forEach(function (step) {
        var d = el("div", "cws-template");
        d.appendChild(el("b", null, "Day " + step.day + " · " + step.subject));
        var ta = el("textarea"); ta.value = step.body; ta.style.minHeight = "80px"; ta.style.width = "100%"; ta.style.background = "#00130a"; ta.style.color = "var(--cws-text)"; ta.style.border = "1px solid var(--cws-line)"; ta.style.borderRadius = "5px"; ta.style.font = ".7rem var(--cws-mono)"; ta.style.padding = "7px"; d.appendChild(ta);
        var acts = el("div", "cws-card-actions");
        var cpy = el("button", "cws-mini", "COPY"); cpy.type = "button"; cpy.addEventListener("click", function () { copyText(ta.value, "Sequence step copied"); }); acts.appendChild(cpy);
        if (step.day === 0) { var use = el("button", "cws-mini", "USE IN COMPOSER"); use.type = "button"; use.addEventListener("click", function () { buildComposer(); setVal("f-subject", step.subject); setVal("f-body", step.body); goDeck("outreach"); }); acts.appendChild(use); }
        d.appendChild(acts); out.appendChild(d);
      });
    }
    sel.addEventListener("change", paint); paint();
  }
  function renderSalesPersonas() {
    var box = $("[data-cws=sales-personas]"); if (!box || !salesTools) return; box.textContent = "";
    var grid = el("div", "cws-rev-grid");
    salesTools.personas.forEach(function (p) {
      var d = el("article", "cws-rev-card");
      d.appendChild(el("h4", null, p.name)); d.appendChild(el("div", "cws-price", p.who));
      d.appendChild(el("p", null, "Pain: " + p.pain)); d.appendChild(el("p", null, "Trigger: " + p.trigger));
      d.appendChild(el("p", "cws-cain", "Opener: " + p.opener));
      d.appendChild(el("p", "cws-small", "Offer: " + p.offer + " · Objection: " + p.objection + " → " + p.answer));
      var b = el("button", "cws-mini", "PITCH THIS PERSONA"); b.type = "button";
      b.addEventListener("click", function () { buildComposer(); setVal("f-need", p.pain); setVal("f-personal", p.opener); setVal("f-source", "persona · " + p.name); setVal("f-offer", /MCP/i.test(p.offer) ? "mcp" : /evidence/i.test(p.offer) ? "evidence" : /fix/i.test(p.offer) ? "fix" : "audit"); generateEmail(); goDeck("outreach"); });
      d.appendChild(b); grid.appendChild(d);
    });
    box.appendChild(grid);
  }
  function renderSubjectTester() {
    var box = $("[data-cws=sales-subject]"); if (!box) return; box.textContent = "";
    var inp = el("input"); inp.placeholder = "Paste a subject line…"; inp.className = "cws-field"; inp.style.width = "100%";
    var out = el("div", "cws-verify-out"); box.appendChild(inp); box.appendChild(out);
    function score() {
      var s = inp.value.trim(), pts = 0, tips = [];
      if (s.length >= 20 && s.length <= 65) { pts += 30; } else { tips.push("Aim for 20–65 characters."); }
      if (!/free|guarantee|urgent|act now|100%|risk-free|limited time/i.test(s)) { pts += 25; } else tips.push("Remove spam-trigger words.");
      if (/[A-Z][a-z]/.test(s) && s.split(" ").length > 3) { pts += 20; } else tips.push("Name the buyer or the outcome.");
      if (/\?/.test(s)) { pts += 10; } else tips.push("A question can lift replies.");
      if (!/^(hi|hello|hey)\b/i.test(s)) { pts += 15; } else tips.push("Do not waste the subject on a greeting.");
      out.className = "cws-verify-out " + (pts >= 70 ? "cws-pass" : "cws-fail");
      out.textContent = "Score " + pts + "/100 · " + s.length + " chars. " + (tips.length ? tips.join(" ") : "Strong. Send it.");
    }
    inp.addEventListener("input", score); score();
  }
  function renderLinkedIn() {
    var box = $("[data-cws=sales-linkedin]"); if (!box) return; box.textContent = "";
    box.innerHTML = '<div class="cws-form"><div class="cws-form-row"><label>Company<input data-cws="li-company" placeholder="Acme AI"></label><label>Person<input data-cws="li-name" placeholder="Jordan"></label></div><label>What they do / need<input data-cws="li-need" placeholder="MCP server before enterprise launch"></label></div>';
    var out = el("textarea"); out.setAttribute("data-cws", "li-out"); out.style.minHeight = "95px"; out.style.width = "100%"; out.style.marginTop = "7px"; out.style.background = "#00130a"; out.style.color = "var(--cws-text)"; out.style.border = "1px solid var(--cws-line)"; out.style.font = ".7rem var(--cws-mono)"; out.style.padding = "7px"; box.appendChild(out);
    var b = el("button", "cws-btn cws-btn-small cws-btn-primary", "GENERATE + COPY"); b.type = "button"; b.style.marginTop = "7px";
    b.addEventListener("click", function () {
      var c = val("li-company") || "your team", n = val("li-name") || "there", need = val("li-need") || "your agent/MCP work";
      var note = "Hi " + n + " — I review AI agents and MCP servers before buyers connect them. Saw " + c + "'s work on " + need + ". Would value connecting.";
      if (note.length > 295) note = note.slice(0, 292) + "…";
      out.value = "CONNECTION NOTE (" + note.length + "/300)\n" + note + "\n\nFOLLOW-UP\nThanks for connecting, " + n + ". One specific thing: I can run a free deterministic scan on " + c + "'s public tool surface and send the finding. No ask — useful?";
      copyText(out.value, "LinkedIn messages copied");
    });
    box.appendChild(b);
  }
  function renderCompetitors() {
    var box = $("[data-cws=sales-competitors]"); if (!box || !salesTools) return; box.textContent = "";
    var grid = el("div", "cws-rev-grid");
    salesTools.competitors.forEach(function (c) {
      var d = el("article", "cws-rev-card cws-rev-partner");
      d.appendChild(el("h4", null, c.name)); d.appendChild(el("div", "cws-price", c.type));
      d.appendChild(el("p", null, "Their strength: " + c.strength)); d.appendChild(el("p", "cws-cain", "Our difference: " + c.difference));
      d.appendChild(el("p", "cws-warn", "Walk away when: " + c.walk_away)); grid.appendChild(d);
    });
    box.appendChild(grid);
  }
  function renderSecurity() {
    var box = $("[data-cws=sales-security]"); if (!box || !salesTools) return; box.textContent = "";
    salesTools.security.forEach(function (s) {
      var d = el("div", "cws-objection"), b = el("button", "cws-mini", "Q: " + s.q); b.type = "button";
      var a = el("p", "cws-small", s.a + "  [" + s.evidence + "]"); a.style.display = "none";
      b.addEventListener("click", function () { a.style.display = a.style.display === "none" ? "" : "none"; });
      d.appendChild(b); d.appendChild(a); box.appendChild(d);
    });
  }
  function renderContract() {
    var box = $("[data-cws=sales-contract]"); if (!box || !salesTools) return; box.textContent = "";
    var done = store.get("contract:" + ptDay(), {});
    var ul = el("ul");
    salesTools.contract_checklist.forEach(function (c, i) {
      var li = el("li", "cws-check" + (done[i] ? " cws-done" : "")), cb = el("input"); cb.type = "checkbox"; cb.checked = !!done[i];
      cb.addEventListener("change", function () { done[i] = cb.checked; store.set("contract:" + ptDay(), done); li.classList.toggle("cws-done", cb.checked); });
      li.appendChild(cb); li.appendChild(el("span", null, c)); ul.appendChild(li);
    });
    box.appendChild(ul);
    var b = el("button", "cws-btn cws-btn-small", "COPY CHECKLIST"); b.type = "button";
    b.addEventListener("click", function () { copyText(salesTools.contract_checklist.map(function (c, i) { return (done[i] ? "[x] " : "[ ] ") + c; }).join("\n"), "Contract checklist copied"); });
    box.appendChild(b);
  }
  function renderPaymentLinks() {
    var box = $("[data-cws=payment-links]"); if (!box || !revenue) return; box.textContent = "";
    var sel = el("select"); revenue.offers.filter(function (o) { return o.status === "sell"; }).forEach(function (o) { var op = el("option", null, o.name + " · " + o.price); op.value = o.id; sel.appendChild(op); });
    box.appendChild(sel);
    var out = el("textarea"); out.setAttribute("data-cws", "pay-out"); out.style.minHeight = "95px"; out.style.width = "100%"; out.style.marginTop = "7px"; out.style.background = "#00130a"; out.style.color = "var(--cws-text)"; out.style.border = "1px solid var(--cws-line)"; out.style.font = ".7rem var(--cws-mono)"; out.style.padding = "7px"; box.appendChild(out);
    function paint() {
      var o = revenue.offers.filter(function (x) { return x.id === sel.value; })[0] || revenue.offers[0];
      out.value = "PAYMENT REQUEST\n" + o.name + "\nPrice: " + o.price + " (" + o.unit + ")\nDeposit: 50% to start, balance on delivery.\n\nI will send the payment link and the engagement letter together. Work starts when both are in place.\n\n— [your name]\nFIRME AI CORPORATION";
    }
    sel.addEventListener("change", paint); paint();
    var row = el("div", "cws-card-actions"); row.style.marginTop = "6px";
    var c = el("button", "cws-mini", "COPY REQUEST"); c.type = "button"; c.addEventListener("click", function () { copyText(out.value, "Payment request copied"); }); row.appendChild(c);
    var s = el("a", "cws-mini", "OPEN STRIPE ↗"); s.href = "https://dashboard.stripe.com/payment-links"; s.target = "_blank"; s.rel = "noopener"; row.appendChild(s);
    box.appendChild(row);
    box.appendChild(el("p", "cws-small", "No payment link is generated here. Create it in Stripe, then paste it into the agreement. Never take payment before the scope is written."));
  }
  function renderGuardrails() {
    var box = $("[data-cws=sales-guardrails]"); if (!box || !salesTools) return; box.textContent = "";
    var ul = el("ul", "cws-signals");
    salesTools.payment_guardrails.forEach(function (g) { var li = el("li"); li.appendChild(document.createTextNode("• " + g)); ul.appendChild(li); });
    box.appendChild(ul);
  }
  function renderSalesApps() {
    var box = $("[data-cws=sales-apps]"); if (!box || !salesTools) return; box.textContent = "";
    var active = store.get("salesAppCat", "All"), wired = store.get("salesAppsWired", {});
    var cats = ["All"].concat(Array.from(new Set(salesTools.apps.map(function (a) { return a.cat; }))));
    var tabs = el("div", "cws-tabs");
    cats.forEach(function (c) { var b = el("button", "cws-tab", c); b.type = "button"; b.setAttribute("aria-selected", active === c); b.addEventListener("click", function () { store.set("salesAppCat", c); renderSalesApps(); }); tabs.appendChild(b); });
    box.appendChild(tabs);
    var grid = el("div", "cws-int-grid");
    salesTools.apps.filter(function (a) { return active === "All" || a.cat === active; }).forEach(function (a) {
      var d = el("div", "cws-int"), top = el("div", "cws-int-top");
      var left = el("span", "cws-int-name"); left.appendChild(appIcon(a.icon || (salesTools.icon_map && salesTools.icon_map[a.name]), a.name)); left.appendChild(el("b", null, a.name));
      top.appendChild(left); top.appendChild(el("span", "cws-tag " + (a.status === "live" ? "cws-state-cain-ready" : "cws-state-build"), a.status === "live" ? "LIVE" : "WIRE")); d.appendChild(top);
      d.appendChild(el("p", null, a.cat + " · " + a.why)); d.appendChild(el("p", "cws-key", "Key: " + a.key));
      var row = el("div", "cws-lead-actions");
      var link = el("a", "cws-mini", "OPEN"); link.href = a.url; link.target = "_blank"; link.rel = "noopener"; row.appendChild(link);
      var lab = el("label", "cws-check"); var cb = el("input"); cb.type = "checkbox"; cb.checked = !!wired[a.name];
      cb.addEventListener("change", function () { wired[a.name] = cb.checked; store.set("salesAppsWired", wired); });
      lab.appendChild(cb); lab.appendChild(el("span", null, "wired")); row.appendChild(lab);
      d.appendChild(row); grid.appendChild(d);
    });
    box.appendChild(grid);
  }
  function renderWinLoss() {
    var box = $("[data-cws=sales-winloss]"); if (!box) return; box.textContent = "";
    box.innerHTML = '<div class="cws-form"><div class="cws-form-row"><label>Company<input data-cws="wl-company" placeholder="Acme AI"></label><label>Outcome<select data-cws="wl-outcome"><option>won</option><option>lost</option></select></label></div><div class="cws-form-row"><label>Value<input data-cws="wl-value" placeholder="$2,500"></label><label>Reason<input data-cws="wl-reason" placeholder="price / timing / no budget / chose competitor"></label></div><label>One lesson<input data-cws="wl-note" placeholder="What would you do differently?"></label></div>';
    var b = el("button", "cws-btn cws-btn-small cws-btn-primary", "LOG OUTCOME"); b.type = "button"; b.style.marginTop = "7px";
    b.addEventListener("click", function () {
      var row = { at: new Date().toISOString(), company: val("wl-company") || "Unnamed", outcome: val("wl-outcome"), value: val("wl-value"), reason: val("wl-reason"), note: val("wl-note") };
      winsLosses.unshift(row); winsLosses = winsLosses.slice(0, 100); store.set("winloss", winsLosses); renderWinLoss(); sound(row.outcome === "won" ? "coin" : "click");
    });
    box.appendChild(b);
    var ul = el("ul", "cws-pulse-list");
    winsLosses.slice(0, 8).forEach(function (w) { var li = el("li"); li.appendChild(el("b", null, w.outcome.toUpperCase() + " · " + w.company)); li.appendChild(document.createTextNode(" · " + w.value + " · " + w.reason + (w.note ? " · " + w.note : ""))); ul.appendChild(li); });
    if (winsLosses.length) box.appendChild(ul);
  }
  function renderSalesDemoScript() {
    var box = $("[data-cws=sales-demo-script]"); if (!box || !salesTools) return; box.textContent = "";
    var s = salesTools.scripts.demo; var p = el("p", "cws-small", s.body); box.appendChild(p);
    var b = el("button", "cws-mini", "COPY DEMO SCRIPT"); b.type = "button"; b.addEventListener("click", function () { copyText(s.body, "Demo script copied"); }); box.appendChild(b);
    box.appendChild(el("p", "cws-small", s.tips.join(" · ")));
  }

  function renderSalesDemoScript() {
    var box = $("[data-cws=sales-demo-script]"); if (!box || !salesTools) return; box.textContent = "";
    var s = salesTools.scripts.demo; var p = el("p", "cws-small", s.body); box.appendChild(p);
    var b = el("button", "cws-mini", "COPY DEMO SCRIPT"); b.type = "button"; b.addEventListener("click", function () { copyText(s.body, "Demo script copied"); }); box.appendChild(b);
    box.appendChild(el("p", "cws-small", s.tips.join(" · ")));
  }

  /* ---------------------------------------------------------------- PRESENTATION STAGE + ZOOM */
  var stage = { slides: [], i: 0, started: 0, timer: null, open: false, cover: null };
  var presentChecklist = ["Camera on, light in front of you", "Mic tested, notifications off", "Demo tab open and logged in", "Zoom screen share set to the demo tab", "Backup: screenshots of the scan and the proof", "Recording on (with the buyer's permission)", "Payment link and agreement ready", "Follow-up email drafted before the call ends"];
  function renderPresentationStudio() {
    var box = $("[data-cws=present-builder]"); if (!box || !revenue) return; box.textContent = "";
    box.innerHTML = '<div class="cws-form"><label>Product<select data-cws="pr-offer"></select></label><div class="cws-form-row"><label>Buyer<input data-cws="pr-buyer" placeholder="Acme AI"></label><label>Price<input data-cws="pr-price" placeholder="$2,500"></label></div><label>Their problem, in their words<input data-cws="pr-need" placeholder="We cannot prove the MCP tools are safe"></label><label>Your differentiator<input data-cws="pr-diff" placeholder="We prove the fix with an independent test and a signed record"></label></div>';
    var sel = box.querySelector("[data-cws=pr-offer]");
    revenue.offers.filter(function (o) { return o.status === "sell"; }).forEach(function (o) { var op = el("option", null, o.name + " · " + o.price); op.value = o.id; sel.appendChild(op); });
    function fill() {
      var o = revenue.offers.filter(function (x) { return x.id === sel.value; })[0] || revenue.offers[0];
      var p = box.querySelector("[data-cws=pr-price]"); if (p) p.value = o.price;
    }
    sel.addEventListener("change", fill); fill();
    var row = el("div", "cws-card-actions"); row.style.marginTop = "8px";
    var present = el("button", "cws-btn cws-btn-primary", "🎥 PRESENT FULL SCREEN"); present.type = "button";
    present.addEventListener("click", function () { openStage(); });
    var zoom = el("a", "cws-btn", "🎥 START ZOOM ↗"); zoom.href = "https://zoom.us/start/videomeeting"; zoom.target = "_blank"; zoom.rel = "noopener";
    var copy = el("button", "cws-btn", "COPY AGENDA"); copy.type = "button"; copy.addEventListener("click", function () { copyText(agendaText(), "Agenda copied"); });
    row.appendChild(present); row.appendChild(zoom); row.appendChild(copy); box.appendChild(row);
    var mini = $("[data-cws=stage-mini]"); if (mini) { mini.textContent = ""; for (var i = 0; i < 8; i++) { var b = el("button", "cws-mini", String(i + 1)); b.type = "button"; b.setAttribute("data-slide", String(i)); b.addEventListener("click", function (e) { openStage(Number(e.currentTarget.getAttribute("data-slide"))); }); mini.appendChild(b); } }
    renderPresentChecklist(); renderCueCards();
  }
  function currentPresentOffer() {
    var sel = $("[data-cws=pr-offer]");
    if (revenue && sel) { var o = revenue.offers.filter(function (x) { return x.id === sel.value; })[0]; if (o) return o; }
    return revenue ? revenue.offers.filter(function (o) { return o.status === "sell"; })[0] : null;
  }
  function buildSlides() {
    var o = currentPresentOffer() || { name: "Fabrication Audit", price: "$1,500", what: "A deterministic grade with a signed bundle.", buyer: "AI teams", demo: "/keystone", proof: "/proof", stream: "fabrication-audit" };
    var buyer = (val("pr-buyer") || o.buyer || "your team");
    var need = (val("pr-need") || o.what || "you need proof, not a promise");
    var price = (val("pr-price") || o.price || "$1,500");
    var diff = (val("pr-diff") || "Deterministic grade + independent test + signed evidence a buyer can verify offline.");
    var ev = (revenue && revenue.evidence || []).slice(0, 3);
    var s = (salesTools && salesTools.scripts.demo) || { body: "Open the live demo, run the real scan, read the finding, show the signed record." };
    return [
      { kicker: "CAIN-42 · FIRME AI CORPORATION", title: "Proof, not promises.", body: "A sales conversation with " + buyer + ". Presenter: [your name]. " + ptLabel() + ".", notes: "Open with their problem, not our history. 20 seconds, then ask a question." },
      { kicker: "01 · THE PROBLEM", title: need, body: ev.map(function (e) { return e.figure + " — " + e.claim; }).join("  ·  "), notes: "Use one number. Do not recite the market report." },
      { kicker: "02 · WHAT WE SELL", title: o.name, body: o.what + "  Price: " + price + ".", notes: "Say the price once, then stop talking." },
      { kicker: "03 · HOW IT IS PROVED", title: "Detector → actor → prover → evidence", body: "A deterministic engine finds the defect. A model proposes the fix. An independent test fails on the old code and passes on the new. The record is hash-chained and Ed25519-signed.", notes: "The model is not the proof. The detector and the independent test are." },
      { kicker: "04 · LIVE DEMO", title: "Watch the real engine run", body: "Demo: cainstudio.online" + (o.demo || "/keystone") + "  ·  " + s.body, notes: "Use their tool, not a sample. If the scan is clean, say so." },
      { kicker: "05 · THE ARTIFACT", title: "What lands in your inbox", body: "Signed report + findings + evidence bundle + a verifier that imports no CAIN code. If it fails its own verification, it is not delivered.", notes: "Show the verifier running. Do not describe it." },
      { kicker: "06 · DIFFERENTIATOR", title: "Why this, not a scanner", body: diff, notes: "If they already have a scanner, agree and position the proof layer." },
      { kicker: "07 · NEXT STEP", title: price, body: "50% to start, balance on delivery. First artifact in 48 hours (standard) or 5 business days (deep). I send the agreement and payment link today; you send the repo/tools.json.", notes: "Ask for the next step, not the signature. Then stop." }
    ];
  }
  function agendaText() {
    return "CAIN-42 SALES CALL — 20 MINUTES\n1. Their problem (3 min)\n2. One market number (1 min)\n3. Live demo on their tool (6 min)\n4. The artifact + verifier (4 min)\n5. Price and next step (3 min)\n6. Questions (3 min)\n\nPresenter: [your name]\nFIRME AI CORPORATION · cainstudio.online";
  }
  function openStage(startAt) {
    var st = $("[data-cws=stage]"); if (!st) return;
    stage.slides = buildSlides(); stage.i = clamp(startAt || 0, 0, stage.slides.length - 1);
    stage.open = true; st.hidden = false; stage.started = Date.now(); sound("boot");
    if (stage.cover) { st.style.backgroundImage = "linear-gradient(rgba(0,8,4,.82), rgba(0,8,4,.94)), url(" + stage.cover + ")"; st.style.backgroundSize = "cover"; st.style.backgroundPosition = "center"; }
    else { st.style.backgroundImage = ""; }
    if (st.requestFullscreen) { var fs = st.requestFullscreen(); if (fs && fs.catch) fs.catch(function () {}); }
    if (stage.timer) clearInterval(stage.timer);
    stage.timer = setInterval(paintStageTimer, 1000); paintStageTimer(); paintSlide();
  }
  function closeStage() {
    var st = $("[data-cws=stage]"); if (!st) return;
    st.hidden = true; stage.open = false; if (stage.timer) { clearInterval(stage.timer); stage.timer = null; }
    if (document.fullscreenElement) { var ex = document.exitFullscreen(); if (ex && ex.catch) ex.catch(function () {}); }
  }
  function paintStageTimer() {
    var s = Math.floor((Date.now() - stage.started) / 1000), n = $("[data-cws=stage-timer]");
    if (n) n.textContent = pad(Math.floor(s / 60)) + ":" + pad(s % 60);
  }
  function paintSlide() {
    var box = $("[data-cws=stage-slide]"); if (!box || !stage.slides.length) return;
    var s = stage.slides[stage.i]; box.textContent = "";
    box.appendChild(el("p", "cws-stage-kicker", s.kicker));
    box.appendChild(el("h2", null, s.title));
    box.appendChild(el("p", "cws-stage-body-text", s.body));
    var c = $("[data-cws=stage-count]"); if (c) c.textContent = (stage.i + 1) + " / " + stage.slides.length;
    var nb = $("[data-cws=stage-notesbox]"); if (nb) nb.textContent = s.notes || "";
  }
  function stageGo(d) { if (!stage.open) return; stage.i = clamp(stage.i + d, 0, stage.slides.length - 1); paintSlide(); sound("click"); }
  function renderPresentChecklist() {
    var box = $("[data-cws=present-checklist]"); if (!box) return; box.textContent = "";
    var done = store.get("presentChecklist", {});
    presentChecklist.forEach(function (c, i) {
      var li = el("label", "cws-check" + (done[i] ? " cws-done" : "")), cb = el("input"); cb.type = "checkbox"; cb.checked = !!done[i];
      cb.addEventListener("change", function () { done[i] = cb.checked; store.set("presentChecklist", done); li.classList.toggle("cws-done", cb.checked); });
      li.appendChild(cb); li.appendChild(el("span", null, c)); box.appendChild(li);
    });
  }
  function renderCueCards() {
    var box = $("[data-cws=cue-cards]"); if (!box || !revenue) return; box.textContent = "";
    var grid = el("div", "cws-rev-grid");
    revenue.offers.filter(function (o) { return o.status === "sell"; }).forEach(function (o) {
      var d = el("article", "cws-rev-card");
      d.appendChild(el("h4", null, o.name)); d.appendChild(el("div", "cws-price", o.price));
      d.appendChild(el("p", null, "1. Open with: “" + o.what + "”"));
      d.appendChild(el("p", null, "2. Show: " + o.demo + " — run it on their public tool."));
      d.appendChild(el("p", null, "3. Close: “" + o.price + ", 50% to start. Shall I send the agreement today?”"));
      var row = el("div", "cws-card-actions");
      var copy = el("button", "cws-mini", "COPY CUES"); copy.type = "button"; copy.addEventListener("click", function () { copyText(o.name + "\n1. " + o.what + "\n2. " + o.demo + "\n3. " + o.price, "Cue card copied"); }); row.appendChild(copy);
      var demo = el("a", "cws-mini", "DEMO ↗"); demo.href = o.demo; demo.target = "_blank"; demo.rel = "noopener"; row.appendChild(demo);
      d.appendChild(row); grid.appendChild(d);
    });
    box.appendChild(grid);
  }

  /* ---------------------------------------------------------------- MEDIA LAB */
  var mediaState = { img: null, video: null, rotation: 0, flip: 1, preset: "linkedin", template: null, tab: "photo", inited: false, exporting: false, lastVideoBlob: null };
  var PRESETS = {
    linkedin: [1200, 627, "LinkedIn post"],
    square: [1080, 1080, "Square"],
    story: [1080, 1920, "Story / Reel"],
    youtube: [1280, 720, "YouTube thumbnail"],
    card: [1600, 900, "Product card"]
  };
  var TEMPLATES = [
    { name: "Proof, not promises", head: "PROOF, NOT PROMISES", sub: "A signed review your buyer can verify offline.", a: "#39ff88", b: "#00d9ff" },
    { name: "MCP security scan", head: "YOUR MCP TOOLS ARE A SURFACE", sub: "Scan it. Fix it. Prove it.", a: "#ffd166", b: "#ff5c7a" },
    { name: "Fabrication audit", head: "WHAT DOES YOUR REPO ACTUALLY SHIP?", sub: "REAL / PARTIAL / STUB / UNKNOWN", a: "#39ff88", b: "#c084fc" },
    { name: "Live demo", head: "WATCH THE REAL ENGINE RUN", sub: "cainstudio.online/mcpgate-keystone", a: "#00d9ff", b: "#39ff88" },
    { name: "Hire the operator", head: "THE FOUNDER", sub: "CAIN-42 Sales Office · FIRME AI CORPORATION", a: "#ffd166", b: "#39ff88" },
    { name: "Signed evidence", head: "YOUR BUYER ASKED FOR PROOF", sub: "Hash-chained. Ed25519-signed. Offline verifier.", a: "#c084fc", b: "#00d9ff" }
  ];
  function initMediaStudio() {
    if (mediaState.inited) { if (mediaState.img) renderPhoto(); return; }
    mediaState.inited = true;
    var imgInput = $('[data-media="image-file"]');
    on(imgInput, "change", function () {
      var f = imgInput.files && imgInput.files[0]; if (f) loadImageFile(f);
    });
    var videoInput = $('[data-media="video-file"]');
    on(videoInput, "change", function () {
      var f = videoInput.files && videoInput.files[0]; if (f) loadVideoFile(f);
    });
    var drop = $(".cws-canvas-wrap");
    if (drop) {
      ["dragenter", "dragover"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.style.borderColor = "var(--cws-accent)"; }); });
      ["dragleave", "drop"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.style.borderColor = ""; }); });
      drop.addEventListener("drop", function (e) {
        var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (!f) return;
        if (/^image\//.test(f.type)) loadImageFile(f);
        else if (/^video\//.test(f.type)) { goMediaTab("video"); loadVideoFile(f); }
      });
    }
    $$("[data-media-preset]").forEach(function (b) { b.addEventListener("click", function () { setPreset(b.getAttribute("data-media-preset")); }); });
    on($('[data-media="preset"]'), "change", function (e) { setPreset(e.target.value); });
    ["brightness", "contrast", "saturation", "blur", "text", "textSize", "textPos", "textColor"].forEach(function (k) {
      var n = $('[data-media="' + k + '"]'); on(n, "input", function () { renderPhoto(); }); on(n, "change", function () { renderPhoto(); });
    });
    on($('[data-media="rotate"]'), "click", function () { mediaState.rotation = (mediaState.rotation + 90) % 360; renderPhoto(); sound("click"); });
    on($('[data-media="flip"]'), "click", function () { mediaState.flip *= -1; renderPhoto(); sound("click"); });
    on($('[data-media="reset"]'), "click", function () {
      mediaState.rotation = 0; mediaState.flip = 1; mediaState.template = null;
      setVal2("brightness", 100); setVal2("contrast", 100); setVal2("saturation", 100); setVal2("blur", 0); setVal2("text", ""); setVal2("textSize", 54); setVal2("textColor", "#39ff88");
      renderPhoto(); sound("click");
    });
    on($('[data-media="download-image"]'), "click", function () {
      var c = $('[data-media="canvas"]'); c.toBlob(function (b) { if (!b) return; var a = el("a"); a.href = URL.createObjectURL(b); a.download = "cain42-" + mediaState.preset + "-" + Date.now() + ".png"; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 3000); toast("PNG exported"); sound("coin"); }, "image/png");
    });
    on($('[data-media="copy-image"]'), "click", function () {
      var c = $('[data-media="canvas"]');
      if (!navigator.clipboard || !window.ClipboardItem) { toast("Clipboard images not supported here", true); return; }
      c.toBlob(function (b) { if (!b) return; navigator.clipboard.write([new ClipboardItem({ "image/png": b })]).then(function () { toast("Image copied"); sound("confirm"); }).catch(function () { toast("Copy failed — export instead", true); }); }, "image/png");
    });
    on($('[data-media="stage-cover"]'), "click", function () {
      var c = $('[data-media="canvas"]'); stage.cover = c.toDataURL("image/png"); toast("Sent to the sales stage"); sound("laser");
    });
    $$("[data-media-tab]").forEach(function (b) { b.addEventListener("click", function () { goMediaTab(b.getAttribute("data-media-tab")); }); });
    on($('[data-media="post-open"]'), "click", function () { goMediaTab("publish"); renderPublishPanel(); sound("send"); });
    on($('[data-media="caption-gen"]'), "click", function () { var c = $('[data-media="caption"]'); if (c) c.value = generateCaption(); });
    on($('[data-media="caption-copy"]'), "click", function () { var c = $('[data-media="caption"]'); copyText((c && c.value) || generateCaption(), "Caption copied"); });
    on($('[data-media="share"]'), "click", shareFile);
    on($('[data-media="set-in"]'), "click", function () { var v = $('[data-media="video"]'); if (v) setVal2("in", (v.currentTime || 0).toFixed(1)); });
    on($('[data-media="set-out"]'), "click", function () { var v = $('[data-media="video"]'); if (v) setVal2("out", (v.currentTime || 0).toFixed(1)); });
    on($('[data-media="cover"]'), "click", grabCover);
    on($('[data-media="export-video"]'), "click", exportVideo);
    renderPresets(); renderPhoto();
  }
  function setVal2(k, v) { var n = $('[data-media="' + k + '"]'); if (n) n.value = v; }
  function getVal2(k) { var n = $('[data-media="' + k + '"]'); return n ? n.value : ""; }
  function goMediaTab(name) {
    mediaState.tab = name;
    $$("[data-media-tab]").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-media-tab") === name ? "true" : "false"); });
    $$("[data-media-panel]").forEach(function (p) { p.hidden = p.getAttribute("data-media-panel") !== name; });
    if (name === "presets") renderPresets();
    if (name === "photo") renderPhoto();
    if (name === "publish") renderPublishPanel();
  }
  function setPreset(name) {
    mediaState.preset = name;
    var p = PRESETS[name] || PRESETS.linkedin, c = $('[data-media="canvas"]');
    c.width = p[0]; c.height = p[1];
    setVal2("preset", name);
    var sz = $('[data-media="canvas-size"]'); if (sz) sz.textContent = p[0] + " × " + p[1] + " · " + p[2];
    renderPhoto(); sound("scan");
  }
  function renderPhoto() {
    var c = $('[data-media="canvas"]'); if (!c) return;
    var ctx = c.getContext("2d"); if (!ctx) return;
    var W = c.width, H = c.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    var g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#02130a"); g.addColorStop(1, "#000000"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (mediaState.img) {
      var img = mediaState.img;
      var b = Number(getVal2("brightness") || 100), ct = Number(getVal2("contrast") || 100), sa = Number(getVal2("saturation") || 100), bl = Number(getVal2("blur") || 0);
      ctx.filter = "brightness(" + b + "%) contrast(" + ct + "%) saturate(" + sa + "%) blur(" + bl + "px)";
      var scale = Math.max(W / img.width, H / img.height), dw = img.width * scale, dh = img.height * scale;
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(mediaState.rotation * Math.PI / 180); ctx.scale(mediaState.flip, 1);
      ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh); ctx.restore(); ctx.filter = "none";
      var shade = ctx.createLinearGradient(0, 0, 0, H); shade.addColorStop(0, "rgba(0,10,5,0)"); shade.addColorStop(1, "rgba(0,10,5,.72)"); ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);
    }
    if (mediaState.template) drawTemplate(ctx, W, H, mediaState.template);
    var text = getVal2("text");
    if (text) {
      var size = Number(getVal2("textSize") || 54), pos = getVal2("textPos") || "bottom", color = getVal2("textColor") || "#39ff88";
      ctx.font = "800 " + size + "px ui-monospace, monospace"; ctx.fillStyle = color; ctx.textBaseline = "top"; ctx.shadowColor = "rgba(0,0,0,.75)"; ctx.shadowBlur = 12;
      var maxW = W - 80, words = text.split(/\s+/), lines = [], line = "";
      words.forEach(function (w) { var test = line ? line + " " + w : w; if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test; });
      if (line) lines.push(line);
      var y = pos === "top" ? 40 : pos === "center" ? H / 2 - (lines.length * size) / 2 : H - 40 - lines.length * size * 1.15;
      lines.forEach(function (l, i) { ctx.fillText(l, 40, y + i * size * 1.15); });
      ctx.shadowBlur = 0;
    }
    if (!mediaState.img && !mediaState.template && !text) {
      ctx.textAlign = "center"; ctx.fillStyle = "#39ff88"; ctx.font = "800 " + Math.round(W / 18) + "px ui-monospace, monospace"; ctx.fillText("CAIN-42", W / 2, H / 2 - 20);
      ctx.fillStyle = "#78b88f"; ctx.font = "600 " + Math.round(W / 52) + "px ui-monospace, monospace"; ctx.fillText("load a photo, pick a sales card, or add text", W / 2, H / 2 + 40); ctx.textAlign = "left";
    }
  }
  function drawTemplate(ctx, W, H, t) {
    var g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, "rgba(2,20,10,.92)"); g.addColorStop(1, "rgba(0,0,0,.92)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = t.a; ctx.lineWidth = Math.max(3, W / 300); ctx.strokeRect(W * .04, H * .06, W * .92, H * .88);
    ctx.fillStyle = t.a; ctx.font = "700 " + Math.round(W / 55) + "px ui-monospace, monospace"; ctx.fillText("CAIN-42 // FIRME AI CORPORATION", W * .07, H * .16);
    ctx.fillStyle = "#eafff1"; ctx.font = "900 " + Math.round(W / 15) + "px ui-monospace, monospace";
    var words = t.head.split(" "), lines = [], line = "";
    words.forEach(function (w) { var test = line ? line + " " + w : w; if (ctx.measureText(test).width > W * .84 && line) { lines.push(line); line = w; } else line = test; }); if (line) lines.push(line);
    lines.forEach(function (l, i) { ctx.fillText(l, W * .07, H * .34 + i * (W / 15) * 1.08); });
    ctx.fillStyle = t.b; ctx.font = "600 " + Math.round(W / 40) + "px ui-monospace, monospace"; ctx.fillText(t.sub, W * .07, H * .78);
  }
  function renderPresets() {
    var box = $('[data-media="preset-grid"]'); if (!box) return; box.textContent = "";
    var grid = el("div", "cws-rev-grid");
    TEMPLATES.forEach(function (t) {
      var d = el("article", "cws-rev-card"); d.appendChild(el("h4", null, t.name)); d.appendChild(el("p", null, t.head.replace(/_/g, " "))); d.appendChild(el("p", "cws-small", t.sub));
      var b = el("button", "cws-mini", "USE CARD"); b.type = "button";
      b.addEventListener("click", function () { mediaState.template = t; mediaState.img = null; setPreset("card"); goMediaTab("photo"); sound("laser"); });
      d.appendChild(b); grid.appendChild(d);
    });
    box.appendChild(grid);
  }
  function grabCover() {
    var v = $('[data-media="video"]'); if (!v || !v.videoWidth) { toast("Load a video first", true); return; }
    var c = document.createElement("canvas"); c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext("2d").drawImage(v, 0, 0);
    var img = new Image(); img.onload = function () { mediaState.img = img; mediaState.template = null; setPreset("card"); goMediaTab("photo"); toast("Cover frame loaded into the photo editor"); sound("confirm"); }; img.src = c.toDataURL("image/png");
  }
  function exportVideo() {
    var v = $('[data-media="video"]');
    if (!v || !v.src || !v.videoWidth) { toast("Load a video first", true); return; }
    if (mediaState.exporting) return;
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) { toast("This browser cannot record video. Use Chrome/Edge.", true); return; }
    var start = Math.max(0, Number(getVal2("in") || 0)), end = Number(getVal2("out") || 0);
    if (!end || end <= start) { toast("Set an end time after the start", true); return; }
    var W = Math.min(1280, v.videoWidth), H = Math.round(v.videoHeight * W / v.videoWidth);
    var c = document.createElement("canvas"); c.width = W; c.height = H; var ctx = c.getContext("2d");
    var stream = c.captureStream(30);
    try { var vs = v.captureStream ? v.captureStream() : null; if (vs) vs.getAudioTracks().forEach(function (t) { stream.addTrack(t); }); } catch (e) {}
    var mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus") ? "video/webm;codecs=vp9,opus" : "video/webm";
    var rec, chunks = [];
    try { rec = new MediaRecorder(stream, { mimeType: mime }); } catch (e) { toast("Recorder unavailable", true); return; }
    rec.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
    rec.onstop = function () {
      var b = new Blob(chunks, { type: "video/webm" }), a = el("a"); a.href = URL.createObjectURL(b); a.download = "cain42-clip-" + Date.now() + ".webm"; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); mediaState.exporting = false; mediaState.lastVideoBlob = b; var o = $('[data-media="video-out"]'); if (o) { o.className = "cws-verify-out cws-pass"; o.textContent = "Clip exported · " + Math.round(b.size / 1024) + " KB · " + (end - start).toFixed(1) + "s"; } sound("chime"); toast("Clip exported");
    };
    mediaState.exporting = true; var o = $('[data-media="video-out"]'); if (o) { o.className = "cws-verify-out"; o.textContent = "Recording " + (end - start).toFixed(1) + "s in real time… keep this tab visible."; }
    v.currentTime = start; v.muted = getVal2("mute") === "yes"; v.playbackRate = Number(getVal2("speed") || 1);
    var title = getVal2("video-title"), sub = getVal2("video-sub");
    rec.start(250); v.play().catch(function () {});
    function draw() {
      if (!mediaState.exporting) return;
      if (v.currentTime >= end || v.ended || v.paused) { v.pause(); rec.stop(); return; }
      ctx.drawImage(v, 0, 0, W, H);
      var shade = ctx.createLinearGradient(0, H * .55, 0, H); shade.addColorStop(0, "rgba(0,0,0,0)"); shade.addColorStop(1, "rgba(0,10,5,.82)"); ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);
      if (title) { ctx.fillStyle = "#39ff88"; ctx.font = "800 " + Math.round(W / 22) + "px ui-monospace, monospace"; ctx.fillText(title, W * .05, H * .72); }
      if (sub) { ctx.fillStyle = "#d6ffe4"; ctx.font = "600 " + Math.round(W / 36) + "px ui-monospace, monospace"; ctx.fillText(sub, W * .05, H * .82); }
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

  var POST_PLATFORMS = [
    { name: "CAIN Sales Feed", slug: "", key: "local", url: function (c) { return "#cain-workstation"; } },
    { name: "Webhook / Zapier", slug: "zapier", key: "webhook", url: function (c) { return "https://zapier.com/apps/webhook/integrations"; } },
    { name: "LinkedIn", slug: "linkedin", key: "linkedin", url: function (c) { return "https://www.linkedin.com/feed/?shareActive=true"; } },
    { name: "Facebook", slug: "facebook", key: "facebook", url: function (c) { return "https://www.facebook.com/"; } },
    { name: "X", slug: "x", key: "x", url: function (c) { return "https://twitter.com/intent/tweet?text=" + encodeURIComponent(c); } },
    { name: "WhatsApp", slug: "whatsapp", key: "whatsapp", url: function (c) { return "https://wa.me/?text=" + encodeURIComponent(c); } },
    { name: "Telegram", slug: "telegram", key: "telegram", url: function (c) { return "https://t.me/share/url?url=" + encodeURIComponent("https://cainstudio.online") + "&text=" + encodeURIComponent(c); } },
    { name: "Reddit", slug: "reddit", key: "", url: function (c) { return "https://www.reddit.com/submit?title=" + encodeURIComponent(c.slice(0, 120)); } },
    { name: "YouTube", slug: "youtube", key: "youtube", url: function (c) { return "https://studio.youtube.com/"; } },
    { name: "Instagram", slug: "instagram", key: "instagram", url: function (c) { return "https://www.instagram.com/"; } },
    { name: "Hacker News", slug: "hackernews", key: "hackernews", url: function (c) { return "https://news.ycombinator.com/submit"; } },
    { name: "xAI Grok", slug: "grok", key: "grok", url: function (c) { return "https://x.com/i/grok"; } },
    { name: "Hugging Face", slug: "huggingface", key: "huggingface", url: function (c) { return "https://huggingface.co/new-space"; } },
    { name: "GitHub", slug: "github", key: "github", url: function (c) { return "https://github.com/new"; } },
    { name: "Product Hunt", slug: "producthunt", key: "", url: function (c) { return "https://www.producthunt.com/posts/new"; } }
  ];
  function generateCaption() {
    var text = getVal2("text") || (mediaState.template && mediaState.template.head.replace(/_/g, " ")) || "CAIN-42";
    var sub = (mediaState.template && mediaState.template.sub) || (mediaState.video && getVal2("video-sub")) || "Proof, not promises.";
    var link = getVal2("caption-link") || "https://cainstudio.online";
    return text + "\n\n" + sub + "\n\nCAIN-42 is a Byzantine trust fabric for AI agents: deterministic grades, independently proved fixes, signed evidence a buyer can verify offline.\n\n" + link + "\n\n#CAIN42 #AIAgents #MCP #AISecurity #FabricationAudit";
  }
  function currentAssetBlob() {
    return new Promise(function (resolve, reject) {
      if (mediaState.video && mediaState.lastVideoBlob) { resolve(mediaState.lastVideoBlob); return; }
      var c = $('[data-media="canvas"]');
      if (!c) { reject(new Error("no canvas")); return; }
      c.toBlob(function (b) { b ? resolve(b) : reject(new Error("no blob")); }, "image/png");
    });
  }
  function downloadBlob(blob, name) {
    var a = el("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  function recordPost(platform, caption, kind) {
    var posts = store.get("mediaPosts", []);
    posts.unshift({ at: new Date().toISOString(), platform: platform, caption: caption.slice(0, 280), kind: kind || "image" });
    store.set("mediaPosts", posts.slice(0, 80)); renderPostQueue();
  }
  function renderPostQueue() {
    var box = $('[data-media="post-queue"]'); if (!box) return; box.textContent = "";
    var posts = store.get("mediaPosts", []);
    box.appendChild(el("p", "cws-small", posts.length + " posts opened from this browser. Marking one as posted is a manual confirmation."));
    if (!posts.length) { box.appendChild(el("p", "cws-small", "Nothing yet. Export an asset and hit a platform button.")); return; }
    var ul = el("ul", "cws-pulse-list");
    posts.slice(0, 12).forEach(function (p) {
      var li = el("li"); li.appendChild(el("b", null, p.platform + " ")); li.appendChild(document.createTextNode("· " + new Date(p.at).toLocaleString() + " · " + p.kind));
      var b = el("button", "cws-mini", "COPY CAPTION"); b.type = "button"; b.addEventListener("click", function () { copyText(p.caption, "Caption copied"); }); li.appendChild(b);
      ul.appendChild(li);
    });
    box.appendChild(ul);
  }
  function renderPublishPanel() {
    var cap = $('[data-media="caption"]'); if (cap && !cap.value) cap.value = generateCaption();
    var statuses = (publishStatus && publishStatus.platforms) || {};
    var grid = $('[data-media="social-buttons"]'); if (grid) {
      grid.textContent = "";
      POST_PLATFORMS.forEach(function (p) {
        var st = p.key ? statuses[p.key] : null, armed = !!(st && st.armed);
        var b = el("button", "cws-social-btn" + (armed ? " cws-social-armed" : ""));
        b.type = "button"; b.title = armed ? "Post directly from the Work Station" : "Wire this platform or use the manual composer";
        b.appendChild(appIcon(p.slug, p.name, true)); b.appendChild(el("span", null, p.name));
        b.appendChild(el("em", null, armed ? "POST NOW" : (p.key ? "WIRE" : "MANUAL")));
        b.addEventListener("click", function () {
          if (armed) postToPlatform(p, st);
          else publishTo(p);
        });
        grid.appendChild(b);
      });
    }
    var out = $('[data-media="publish-out"]');
    if (out) {
      var armedN = POST_PLATFORMS.filter(function (p) { return p.key && statuses[p.key] && statuses[p.key].armed; }).length;
      out.textContent = armedN + " platform(s) armed for direct posting. " + (publishStatus ? "" : "Status not loaded yet. ") + "Unwired platforms download the asset and open their composer.";
    }
    var conn = $('[data-media="publish-connect"]');
    if (conn) {
      conn.textContent = "";
      var ul = el("ul", "cws-signals");
      Object.keys(statuses).forEach(function (k) {
        var s = statuses[k], li = el("li");
        li.appendChild(el("b", null, k + " "));
        li.appendChild(el("span", "cws-tag " + (s.armed ? "cws-state-cain-ready" : "cws-state-build"), s.armed ? "ARMED" : "WIRE"));
        li.appendChild(document.createTextNode(" · " + (s.mode || "") + " · " + (s.needs || []).join(", ")));
        ul.appendChild(li);
      });
      conn.appendChild(ul);
      var envBlock = "CAIN_PUBLISH_WEBHOOK=\nTELEGRAM_BOT_TOKEN=\nTELEGRAM_CHAT_ID=\nX_BEARER_TOKEN=\nLINKEDIN_ACCESS_TOKEN=\nLINKEDIN_AUTHOR_URN=\nFACEBOOK_PAGE_ID=\nFACEBOOK_PAGE_TOKEN=\nWHATSAPP_TOKEN=\nWHATSAPP_PHONE_ID=\nWHATSAPP_TO=\nGITHUB_TOKEN=\nGITHUB_REPO=\nHF_TOKEN=\nHF_REPO=";
      var b = el("button", "cws-btn cws-btn-small", "COPY ENV BLOCK"); b.type = "button";
      b.addEventListener("click", function () { copyText(envBlock, "Env block copied"); }); conn.appendChild(b);
      conn.appendChild(el("p", "cws-small", "Add the keys to the gateway environment and restart it once. Then the platform button posts from this page with no new tab."));
    }
    renderPostQueue();
    renderLocalFeed();
  }
  function renderLocalFeed() {
    var box = $('[data-media="local-feed"]'); if (!box) return;
    box.textContent = ""; box.appendChild(el("p", "cws-small", "Loading the office feed…"));
    fetch("/workstation-social.json?t=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
      box.textContent = "";
      var posts = d.posts || [];
      if (!posts.length) { box.appendChild(el("p", "cws-small", "No posts yet. Post an asset to the CAIN Sales Feed and it appears here.")); return; }
      posts.slice(0, 8).forEach(function (p) {
        var card = el("div", "cws-lead");
        card.appendChild(el("div", "cws-small", new Date(p.at).toLocaleString() + " · " + (p.asset ? "image" : "text")));
        if (p.asset) { var img = el("img"); img.src = p.asset; img.alt = "CAIN sales post"; img.style.maxWidth = "100%"; img.style.borderRadius = "5px"; img.style.marginTop = "5px"; card.appendChild(img); }
        card.appendChild(el("p", "cws-small", p.caption || p.text || ""));
        if (p.link) { var a = el("a", "cws-mini", "LINK ↗"); a.href = p.link; a.target = "_blank"; a.rel = "noopener"; card.appendChild(a); }
        box.appendChild(card);
      });
    }).catch(function () { box.textContent = ""; box.appendChild(el("p", "cws-small", "The sales feed is not available yet.")); });
  }
  function blobToB64(blob) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader(); r.onload = function () { resolve(String(r.result).split(",")[1]); }; r.onerror = reject; r.readAsDataURL(blob);
    });
  }
  var publishing = false;
  function postToPlatform(p, st) {
    if (publishing) return;
    if (!opKey) { toast("Set the Work Station password first (AGENTS + PROOF)", true); goDeck("agents"); return; }
    var caption = ($('[data-media="caption"]') && $('[data-media="caption"]').value) || generateCaption();
    var link = getVal2("caption-link") || "https://cainstudio.online";
    publishing = true; var out = $('[data-media="publish-out"]'); if (out) { out.className = "cws-verify-out"; out.textContent = "Posting to " + p.name + " from the Work Station…"; }
    currentAssetBlob().then(function (blob) {
      return blobToB64(blob).then(function (b64) {
        var isVideo = blob.type.indexOf("video") >= 0;
        return fetch("/workstation/publish", {
          method: "POST", credentials: "same-origin",
          headers: { "Content-Type": "application/json", "X-Operator-Key": opKey },
          body: JSON.stringify({ platform: p.key, caption: caption, link: link,
            image_b64: isVideo ? "" : b64, video_b64: isVideo ? b64 : "",
            filename: "cain42-" + p.key + "-" + Date.now() + (isVideo ? ".webm" : ".png"),
            mime: blob.type || (isVideo ? "video/webm" : "image/png") })
        });
      });
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); })
      .then(function (res) {
        publishing = false;
        if (!res.ok) {
          var d = res.j && res.j.detail ? res.j.detail : res.j;
          if (out) { out.className = "cws-verify-out cws-fail"; out.textContent = "Not posted (" + res.status + "): " + JSON.stringify(d).slice(0, 400); }
          toast("Platform not armed — manual composer opened", true); publishTo(p); return;
        }
        recordPost(p.name + " (posted)", caption, "image");
        var prov = res.j.provider || {}, rec = res.j.receipt || {};
        if (out) { out.className = "cws-verify-out cws-pass"; out.textContent = "POSTED · " + p.name + " · id " + (prov.id || "—") + (prov.url ? " · " + prov.url : "") + " · receipt " + shortHash(rec.hash, 20); }
        if (prov.url) { var a = el("a", null, "OPEN POST ↗"); a.href = prov.url; a.target = "_blank"; a.rel = "noopener"; out.appendChild(document.createTextNode(" ")); out.appendChild(a); }
        toast("Posted from the Work Station"); sound("chime"); pushPulse("POSTED · " + p.name);
      }).catch(function (e) {
        publishing = false;
        if (out) { out.className = "cws-verify-out cws-fail"; out.textContent = "Post failed: " + String(e).slice(0, 300); }
        toast("Post failed — manual composer opened", true); publishTo(p);
      });
  }
  function publishTo(p) {
    var caption = ($('[data-media="caption"]') && $('[data-media="caption"]').value) || generateCaption();
    var kind = (mediaState.video && mediaState.lastVideoBlob) ? "video" : "image";
    currentAssetBlob().then(function (blob) {
      downloadBlob(blob, "cain42-" + p.name.toLowerCase().replace(/\s+/g, "-") + "-" + Date.now() + (kind === "video" ? ".webm" : ".png"));
      copyText(caption, "Caption copied");
      recordPost(p.name, caption, kind);
      window.open(p.url(caption), "_blank", "noopener");
      toast("Downloaded + caption copied · attach the file in " + p.name);
      sound("send");
    }).catch(function () { toast("Create the asset first (photo or exported clip)", true); });
  }
  function shareFile() {
    var caption = ($('[data-media="caption"]') && $('[data-media="caption"]').value) || generateCaption();
    currentAssetBlob().then(function (blob) {
      var file = new File([blob], "cain42-asset." + (blob.type.indexOf("video") >= 0 ? "webm" : "png"), { type: blob.type });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], text: caption, title: "CAIN-42" }).then(function () { recordPost("Share sheet", caption, file.type); }).catch(function () {});
      } else { downloadBlob(file, file.name); copyText(caption, "Caption copied"); toast("Share sheet unavailable · downloaded + copied instead"); }
    }).catch(function () { toast("Create the asset first", true); });
  }
  function openMediaForProduct(name) {
    mediaState.template = { name: name, head: String(name).toUpperCase(), sub: "CAIN-42 · FIRME AI CORPORATION · proof, not promises.", a: "#39ff88", b: "#00d9ff" };
    mediaState.img = null;
    goDeck("media"); initMediaStudio(); setPreset("card"); goMediaTab("photo"); setVal2("text", name); renderPhoto();
    toast("Media Lab opened for " + name); sound("laser");
  }

  /* ---------------------------------------------------------------- QUICK SELL (office desk) */
  var quickIdx = store.get("quickIdx", 0);
  function quickBuyer() {
    var pool = feed ? feed.items.filter(function (i) { return i.kind === "gig" || i.kind === "lead"; }) : [];
    if (pool.length) return pool[quickIdx % pool.length];
    return { title: "Every AI startup shipping an agent this week", source: "your market", kind: "generic", action: "Offer a signed review", url: "https://cainstudio.online" };
  }
  function quickProduct() {
    var o = revenue ? revenue.offers.filter(function (x) { return x.status === "sell"; })[0] : null;
    return o || { name: "Fabrication Audit", price: "$1,500", what: "A deterministic grade with a signed evidence bundle.", demo: "/keystone", buyer: "AI startup" };
  }
  function renderQuickSell() {
    var boxes = $$('[data-cws="quick-sell"]'); if (!boxes.length) return;
    var buyer = quickBuyer(), product = quickProduct();
    boxes.forEach(function (box) {
      box.textContent = "";
      var grid = el("div", "cws-desk-grid");
      var b1 = el("div", "cws-desk-card"); b1.appendChild(el("span", null, "BUYER")); b1.appendChild(el("b", null, buyer.title.slice(0, 90))); b1.appendChild(el("p", "cws-small", buyer.source + (buyer.action ? " · " + buyer.action : ""))); grid.appendChild(b1);
      var b2 = el("div", "cws-desk-card"); b2.appendChild(el("span", null, "PRODUCT")); b2.appendChild(el("b", null, product.name)); b2.appendChild(el("p", "cws-small", product.price + " · " + product.what.slice(0, 90))); grid.appendChild(b2);
      var b3 = el("div", "cws-desk-card"); b3.appendChild(el("span", null, "TODAY")); b3.appendChild(el("b", null, Number(sc.sent || 0) + " sent · " + Number(sc.calls || 0) + " calls")); b3.appendChild(el("p", "cws-small", "$" + Number(sc.paid || 0) + " paid · " + crm.leads.length + " leads")); grid.appendChild(b3);
      box.appendChild(grid);
      var row = el("div", "cws-desk-actions");
      function btn(label, cls, fn, sfx) { var b = el("button", "cws-btn " + (cls || ""), label); b.type = "button"; if (sfx) b.setAttribute("data-sfx", sfx); b.addEventListener("click", fn); row.appendChild(b); return b; }
      btn("↻ NEW BUYER", "", function () { quickIdx++; store.set("quickIdx", quickIdx); renderQuickSell(); sound("scan"); }, "scan");
      btn("✎ BUILD PITCH", "cws-btn-primary", function () {
        if (buyer.kind === "generic" || buyer.kind === "money") pitchOffer({ title: buyer.title, how: buyer.action || buyer.title, price: product.price, buyer: buyer.source, step: "Send the finding" }, "money");
        else pitchFromFeed(buyer);
        sound("send");
      }, "send");
      btn("▶ OPEN DEMO", "", function () { window.open(product.demo || "/keystone", "_blank", "noopener"); }, "scan");
      btn("⧉ COPY EMAIL", "", function () { buildComposer(); if (!val("f-subject")) generateEmail(); copyText("Subject: " + val("f-subject") + "\n\n" + val("f-body"), "Email copied"); }, "confirm");
      btn("✓ I SENT IT", "", function () { buildComposer(); if (!val("f-subject")) generateEmail(); markSent(); }, "send");
      btn("$ I GOT PAID", "", function () { var a = Number(prompt("Amount received (USD):", product.price.replace(/[^0-9]/g, "").slice(0, 4) || "1500")); if (a > 0) logPayment(a, product.name); }, "coin");
      btn("▤ PIPELINE", "cws-btn-ghost", function () { goDeck("sell"); goSellTab("overview"); }, "data");
      box.appendChild(row);
      box.appendChild(el("p", "cws-small", "One buyer, one product, one next step. New buyer cycles the live feed; build pitch writes the email; open demo runs the real engine; I sent it logs the touch; I got paid records the cash."));
    });
  }

  /* ---------------------------------------------------------------- ALL TECHNOLOGY */
  var techCat = "all", techQ = "", techStatus = "";
  function renderTechnology() {
    if (!technology) return;
    var stats = $("[data-cws=tech-stats]"); if (stats) {
      stats.textContent = "";
      [["Technologies", technology.stats.total, ""], ["Ready to sell", technology.stats.by_status.sell, ""],
       ["Use in delivery", technology.stats.by_status.use, "blue"], ["Needs assembly", technology.stats.by_status.build, "gold"],
       ["Partner only", technology.stats.by_status.partner, "gold"], ["Categories", technology.stats.categories, "blue"]].forEach(function (x) {
        var d = el("div", "cws-proof-stat " + (x[2] ? "cws-" + x[2] : "")); d.appendChild(el("b", null, x[1])); d.appendChild(el("span", null, x[0])); stats.appendChild(d);
      });
    }
    var bundles = $("[data-cws=tech-bundles]"); if (bundles) {
      bundles.textContent = ""; var grid = el("div", "cws-rev-grid");
      technology.bundles.forEach(function (b) {
        var d = el("article", "cws-rev-card");
        d.appendChild(el("h4", null, b.name)); d.appendChild(el("div", "cws-price", b.price)); d.appendChild(el("p", null, b.includes));
        var row = el("div", "cws-card-actions");
        var pitch = el("button", "cws-mini", "PITCH BUNDLE"); pitch.type = "button";
        pitch.addEventListener("click", function () { pitchOffer({ title: b.name + " bundle", how: b.includes, price: b.price, buyer: "AI team", step: "Open the demo and send the one-pager" }, "tech"); }); row.appendChild(pitch);
        if (b.demo) { var a = el("a", "cws-mini", "DEMO ↗"); a.href = b.demo; a.target = "_blank"; a.rel = "noopener"; row.appendChild(a); }
        d.appendChild(row); grid.appendChild(d);
      });
      bundles.appendChild(grid);
    }
    var box = $("[data-cws=tech-catalog]"); if (!box) return; box.textContent = "";
    var tabs = el("div", "cws-tabs");
    [["all", "All " + technology.stats.total]].concat(Object.keys(technology.categories).map(function (k) { return [k, technology.categories[k] + " " + technology.stats.by_cat[k]]; })).forEach(function (t) {
      var b = el("button", "cws-tab", t[1]); b.type = "button"; b.setAttribute("aria-selected", techCat === t[0]);
      b.addEventListener("click", function () { techCat = t[0]; renderTechnology(); }); tabs.appendChild(b);
    });
    box.appendChild(tabs);
    var tools = el("div", "cws-tools"), s = el("input"); s.type = "search"; s.placeholder = "Search the technology catalog: kernel, verifier, MCP, SDK…"; s.value = techQ;
    s.addEventListener("input", function () { techQ = s.value; paint(); });
    var st = el("select"); [["", "Any status"], ["sell", "Ready to sell"], ["use", "Use in delivery"], ["build", "Needs assembly"], ["partner", "Partner"]].forEach(function (o) { var op = el("option", null, o[1]); op.value = o[0]; st.appendChild(op); });
    st.value = techStatus; st.addEventListener("change", function () { techStatus = st.value; paint(); });
    tools.appendChild(s); tools.appendChild(st); box.appendChild(tools);
    var count = el("p", "cws-small"), grid = el("div", "cws-rev-grid"); box.appendChild(count); box.appendChild(grid);
    function paint() {
      var q = techQ.toLowerCase();
      var rows = technology.items.filter(function (i) {
        if (techCat !== "all" && i.cat !== techCat) return false;
        if (techStatus && i.status !== techStatus) return false;
        return !q || (i.name + " " + i.what + " " + i.buyer + " " + i.price + " " + i.sell_as).toLowerCase().indexOf(q) >= 0;
      });
      count.textContent = rows.length + " technologies" + (q ? " matching “" + techQ + "”" : "");
      grid.textContent = "";
      rows.forEach(function (i) {
        var d = el("article", "cws-rev-card cws-rev-" + (i.status === "sell" ? "sell" : i.status));
        var top = el("div", "cws-card-top");
        top.appendChild(el("span", "cws-tag " + (i.status === "sell" ? "cws-state-cain-ready" : i.status === "partner" ? "cws-state-partner" : "cws-state-build"), i.status === "sell" ? "READY TO SELL" : i.status.toUpperCase()));
        top.appendChild(el("span", "cws-tag", technology.categories[i.cat]));
        var left = el("span", "cws-int-name"); left.appendChild(appIcon(i.icon, i.name)); left.appendChild(el("b", null, i.name)); top.appendChild(left);
        d.appendChild(top);
        d.appendChild(el("div", "cws-price", i.price + " · " + i.sell_as));
        d.appendChild(el("p", null, i.what));
        d.appendChild(el("p", "cws-small", "Buyer: " + i.buyer));
        var row = el("div", "cws-card-actions");
        var pitch = el("button", "cws-mini", "PITCH"); pitch.type = "button";
        pitch.addEventListener("click", function () { pitchOffer({ title: i.name, how: i.what, price: i.price, buyer: i.buyer, step: "Open the demo, send the proof" }, "tech"); }); row.appendChild(pitch);
        var brief = el("button", "cws-mini", "COPY SPEC"); brief.type = "button";
        brief.addEventListener("click", function () { copyText(i.name + "\n" + i.price + " · " + i.sell_as + "\nBuyer: " + i.buyer + "\nWhat: " + i.what + "\nDemo: https://cainstudio.online" + i.demo + "\nProof: https://cainstudio.online" + i.proof, "Spec copied"); }); row.appendChild(brief);
        var asset = el("button", "cws-mini", "MAKE ASSET"); asset.type = "button"; asset.addEventListener("click", function () { openMediaForProduct(i.name); }); row.appendChild(asset);
        if (i.demo) { var a = el("a", "cws-mini", "DEMO ↗"); a.href = i.demo; a.target = "_blank"; a.rel = "noopener"; row.appendChild(a); }
        if (i.proof) { var p = el("a", "cws-mini", "PROOF ↗"); p.href = i.proof; p.target = "_blank"; p.rel = "noopener"; row.appendChild(p); }
        d.appendChild(row); grid.appendChild(d);
      });
    }
    paint();
  }

  /* ---------------------------------------------------------------- data load */
  function loadAll(first) {
    return Promise.all([
      getJSON(DATA.agenda).then(function (a) { agenda = a; }).catch(function () {}),
      getJSON(DATA.agents).then(function (a) { agents = a; }).catch(function () {}),
      getJSON(DATA.feed).then(function (f) { feed = f; }).catch(function () {}),
      getJSON(DATA.roster).then(function (r) { roster = r; }).catch(function () {}),
      getJSON(DATA.gov).then(function (g) { gov = g; }).catch(function () {}),
      getJSON(DATA.operator).then(function (o) { operatorDoc = o; }).catch(function () {}),
      getJSON(DATA.integrations).then(function (i) { integrations = i; }).catch(function () {}),
      getJSON(DATA.money).then(function (m) { moneyMap = m; }).catch(function () {}),
      getJSON(DATA.arsenal).then(function (a) { arsenal = a; }).catch(function () {}),
      getJSON(DATA.opps).then(function (o) { opps = o; }).catch(function () {}),
      getJSON(DATA.products).then(function (p) { products = p; }).catch(function () {}),
      getJSON(DATA.revenue).then(function (r) { revenue = r; }).catch(function () {}),
      getJSON(DATA.sales).then(function (s) { salesTools = s; }).catch(function () {}),
      getJSON(DATA.tech).then(function (t) { technology = t; }).catch(function () {}),
      getJSON("/workstation/publish/status").then(function (s) { publishStatus = s; }).catch(function () {})
    ]).then(function () {
      renderAgenda(); renderFeed(); renderSourceHealth(); renderAgentGrid(); renderControlProof();
      renderMoneyMap(); renderSignals(); renderList(); renderTickers(); renderStatus(); renderOperatorProof();
      renderRevenue(); renderKpiWall(); renderNextAction(); renderQuickSell();
      if (deck === "workbench") renderWorkbench();
      if (deck === "agents") renderAgentsDeck();
      if (deck === "sell") renderRevenue();
      var real = $("[data-cws=real-kpi]"); if (real && arsenal) countUp(real, arsenal.counts.real_ways);
      var models = $("[data-cws=models-kpi]"); if (models && moneyMap) countUp(models, moneyMap.items.length);
      if (first) {
        var total = $("[data-cws=total]"); if (total && opps) countUp(total, opps.items.length);
      }
    });
  }
  function pollLive() {
    Promise.all([
      getJSON(DATA.feed).then(function (f) { feed = f; renderFeed(); }).catch(function () {}),
      getJSON(DATA.agents).then(function (a) { agents = a; renderSourceHealth(); renderAgentGrid(); }).catch(function () {}),
      getJSON(DATA.gov).then(function (g) { gov = g; renderControlProof(); renderStatus(); }).catch(function () {}),
      getJSON(DATA.operator).then(function (o) { operatorDoc = o; renderOperatorProof(); }).catch(function () {})
    ]);
  }

  /* ---------------------------------------------------------------- wiring */
  on($("[data-cws=shift-btn]"), "click", toggleShift);
  on($("[data-cws=spin-btn]"), "click", spin);
  on($("[data-cws=demo-run]"), "click", runLiveDemo);
  on($("[data-cws=open-stage]"), "click", function () { openStage(0); });
  on($("[data-cws=stage-close]"), "click", closeStage);
  on($("[data-cws=stage-prev]"), "click", function () { stageGo(-1); });
  on($("[data-cws=stage-next]"), "click", function () { stageGo(1); });
  on($("[data-cws=stage-reset]"), "click", function () { stage.started = Date.now(); paintStageTimer(); sound("click"); });
  on($("[data-cws=stage-notes]"), "click", function () { var n = $("[data-cws=stage-notesbox]"); if (n) n.hidden = !n.hidden; sound("click"); });
  on($("[data-cws=stage-copy]"), "click", function () { copyText(stage.slides.map(function (s) { return s.kicker + "\n" + s.title + "\n" + s.body; }).join("\n\n"), "Leave-behind copied"); });
  $$("[data-cws=stage]").forEach(function (n) { n.addEventListener("click", function (e) { if (e.target === n) closeStage(); }); });
  on($("[data-cws=goto-proposal]"), "click", function () { goDeck("workbench"); var p = $("[data-cws=proposal]"); if (p) p.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "center" }); });
  on($("[data-cws=goto-invoice]"), "click", function () { goDeck("workbench"); var p = $("[data-cws=invoice]"); if (p) p.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "center" }); });
  $$("[data-sell-tab]").forEach(function (b) { b.addEventListener("click", function () { goSellTab(b.getAttribute("data-sell-tab")); sound("scan"); }); });
  on($("[data-cws=sound-btn]"), "click", function () { Sound.toggle(); });
  on($("[data-cws=matrix-btn]"), "click", function () { matrix.toggle(); });
  $$("[data-deck-btn]").forEach(function (b) { b.addEventListener("click", function () { goDeck(b.getAttribute("data-deck-btn")); }); });
  document.addEventListener("keydown", function (e) {
    if (stage.open) {
      if (e.key === "Escape") { e.preventDefault(); closeStage(); }
      else if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); stageGo(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); stageGo(-1); }
      else if (e.key.toLowerCase() === "n") { var nb = $("[data-cws=stage-notesbox]"); if (nb) nb.hidden = !nb.hidden; }
      return;
    }
    var tag = (e.target && e.target.tagName) || "";
    if (/INPUT|SELECT|TEXTAREA/.test(tag) || e.metaKey || e.ctrlKey || e.altKey) return;
    var r = root.getBoundingClientRect(); if (r.bottom < 0 || r.top > window.innerHeight) return;
    if (e.key === "s") { e.preventDefault(); toggleShift(); }
    else if (e.key === "/") { var s = $("[data-cws=search]"); if (s) { e.preventDefault(); goDeck("radar"); s.focus(); } }
    else if (e.key === "r") { e.preventDefault(); spin(); }
    else if (e.key === "1") { goDeck("command"); } else if (e.key === "2") { goDeck("sell"); }
    else if (e.key === "3") { goDeck("radar"); } else if (e.key === "4") { goDeck("outreach"); }
    else if (e.key === "5") { goDeck("workbench"); } else if (e.key === "6") { goDeck("media"); }
    else if (e.key === "7") { goDeck("agents"); }
  });
  var soundBtn = $("[data-cws=sound-btn]"); if (soundBtn) { soundBtn.textContent = Sound.isMuted() ? "🔇 MUTED" : "🔊 SOUND"; soundBtn.setAttribute("aria-pressed", Sound.isMuted() ? "true" : "false"); }
  var matrixBtn = $("[data-cws=matrix-btn]"); if (matrixBtn) matrixBtn.setAttribute("aria-pressed", matrix.isOn() ? "true" : "false");

  renderAppRail(); paintMoney(); paintClock(); setInterval(paintClock, 1000);
  renderPayments(); renderDials(); renderPulse(); renderTemplates(); renderFollowups();
  goDeck(deck, false);
  loadAll(true).then(function () { if (shift.start) startHeartbeat(); });
  setInterval(pollLive, 60 * 1000);
  setInterval(function () { loadAll(false); }, 5 * 60 * 1000);
  window.addEventListener("pagehide", function () { store.set("lastSeen", new Date().toISOString()); });

  /* Do NOT open the Work Station boot card on page load. The Work Station is the last section of the
     homepage; offer it only once the visitor has actually reached it, and only once per tab. An explicit
     "START SHIFT" still calls showBoot("clock-in") directly. */
  /* The founder boot card is never auto-opened for public visitors. It opens on its own only in a
     browser that has already been used as the operator's (password saved or clocked in before), or
     when the URL carries "operator" (e.g. /?operator#cain-workstation). START SHIFT still opens it. */
  function isOperatorBrowser() {
    if (opKey || store.get("operator", false)) return true;
    try { return /(^|[?&#])operator(\b|=)/.test(location.search + location.hash); } catch (e) { return false; }
  }
  function offerBoot() {
    if (!isOperatorBrowser()) return;
    if (sessionStorage.getItem("cws-entered")) return;
    if (sessionStorage.getItem("cws-boot-offered")) return;
    sessionStorage.setItem("cws-boot-offered", "1");
    showBoot(sessionStorage.getItem("cws-seen") ? "welcome" : "boot");
    sessionStorage.setItem("cws-seen", "1");
  }
  function workstationInView() {
    var r = root.getBoundingClientRect();
    return r.top < window.innerHeight * 0.85 && r.bottom > 0;
  }
  if ("IntersectionObserver" in window) {
    var bootObserver = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { offerBoot(); bootObserver.disconnect(); }
    }, { threshold: 0.01 });
    bootObserver.observe(root);
  } else {
    var onScrollForBoot = function () {
      if (workstationInView()) { offerBoot(); window.removeEventListener("scroll", onScrollForBoot); }
    };
    window.addEventListener("scroll", onScrollForBoot, { passive: true });
    onScrollForBoot();
  }
})();
