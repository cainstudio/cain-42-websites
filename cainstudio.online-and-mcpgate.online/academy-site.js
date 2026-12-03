/* CAIN-42 Academy site script: menu, animated hero network, counters, practice checks, progress, verify, and the
 * server-graded certificate exam (/api/academy/track/start + /api/academy/exam/submit + /api/academy/exam/email).
 * No exam answers live here; practice answers are public by design. Storage is wrapped in try/catch. */
(function () {
  "use strict";
  var RED = "#ff2a3d", OK = "#3fb68b";
  var REDUCED = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function h(tag, attrs) {
    var el = document.createElement(tag);
    for (var a in attrs || {}) {
      if (a === "text") el.textContent = attrs[a]; else if (a === "html") el.innerHTML = attrs[a];
      else if (a.slice(0, 2) === "on") el.addEventListener(a.slice(2), attrs[a]); else if (attrs[a] != null) el.setAttribute(a, attrs[a]);
    }
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c != null) el.appendChild(typeof c === "string" ? document.createTextNode(c) : c); }
    return el;
  }
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var SITE = load("cain-academy-site", { seen: {}, certs: {} });
  SITE.seen = SITE.seen || {}; SITE.certs = SITE.certs || {};
  var HOME = load("cain-academy-v1", {});   // the homepage Novice progress (same origin)

  /* ---- sound (synthesized; only after a click) */
  var AC = null;
  function tone(f, d, type, v, delay) {
    try {
      if (HOME.mute) return;
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      var t = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
      o.type = type || "sine"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v || 0.08, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + 0.02);
    } catch (e) {}
  }
  var sfx = { click: function () { tone(1600, 0.04, "square", 0.05); }, ok: function () { [660, 880, 1320].forEach(function (f, i) { tone(f, 0.16, "triangle", 0.08, i * 0.07); }); },
    bad: function () { tone(150, 0.3, "sawtooth", 0.08); }, pass: function () { [523, 659, 784, 1047, 1319, 1568].forEach(function (f, i) { tone(f, 0.22, "triangle", 0.08, i * 0.08); }); } };
  function burst(host) {
    if (REDUCED) return; host.style.position = host.style.position || "relative";
    for (var i = 0; i < 14; i++) { var a = Math.random() * 6.28, d = 50 + Math.random() * 80, s = h("span", { class: "ac-burst", style: "left:50%;top:40%;background:" + (i % 3 ? RED : "#fff") + ";--bx:" + Math.cos(a) * d + "px;--by:" + Math.sin(a) * d + "px" }); host.appendChild(s); setTimeout(function (s) { return function () { s.remove(); }; }(s), 950); }
  }

  /* ---- menu */
  var burger = $(".ac-burger"), nav = $(".ac-nav");
  if (burger && nav) burger.addEventListener("click", function () { nav.classList.toggle("open"); burger.setAttribute("aria-expanded", nav.classList.contains("open")); });

  /* ---- hero network animation */
  var cv = $(".ac-net");
  if (cv && cv.getContext && !REDUCED) {
    var ctx = cv.getContext("2d"), pts = [], W = 0, H = 0;
    function size() { W = cv.width = cv.offsetWidth * (window.devicePixelRatio || 1); H = cv.height = cv.offsetHeight * (window.devicePixelRatio || 1); }
    size(); window.addEventListener("resize", size);
    for (var i = 0; i < 46; i++) pts.push({ x: Math.random(), y: Math.random(), vx: (Math.random() - 0.5) * 0.0009, vy: (Math.random() - 0.5) * 0.0009 });
    (function draw() {
      ctx.clearRect(0, 0, W, H);
      pts.forEach(function (p) { p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > 1) p.vx *= -1; if (p.y < 0 || p.y > 1) p.vy *= -1; });
      for (var a = 0; a < pts.length; a++) for (var b = a + 1; b < pts.length; b++) {
        var dx = (pts[a].x - pts[b].x) * W, dy = (pts[a].y - pts[b].y) * H, d = Math.sqrt(dx * dx + dy * dy);
        if (d < 170) { ctx.strokeStyle = "rgba(255,42,61," + (0.35 * (1 - d / 170)) + ")"; ctx.beginPath(); ctx.moveTo(pts[a].x * W, pts[a].y * H); ctx.lineTo(pts[b].x * W, pts[b].y * H); ctx.stroke(); }
      }
      pts.forEach(function (p) { ctx.fillStyle = "#ff5a67"; ctx.beginPath(); ctx.arc(p.x * W, p.y * H, 2.2, 0, 6.3); ctx.fill(); });
      requestAnimationFrame(draw);
    })();
  }
  /* ---- counters */
  $$("[data-count]").forEach(function (el) {
    var target = +el.getAttribute("data-count"), k = 0;
    if (REDUCED) { el.textContent = target; return; }
    var t = setInterval(function () { k = Math.min(target, k + Math.max(1, Math.ceil(target / 40))); el.textContent = k; if (k >= target) clearInterval(t); }, 30);
  });

  /* ---- glossary filter */
  $$("[data-filter]").forEach(function (inp) {
    inp.addEventListener("input", function () { var v = inp.value.toLowerCase(); $$(inp.getAttribute("data-filter")).forEach(function (el) { el.hidden = v && el.textContent.toLowerCase().indexOf(v) < 0; }); });
  });

  /* ---- lesson progress */
  var lesson = $(".ac-lesson");
  if (lesson) { SITE.seen[lesson.getAttribute("data-mod")] = 1; store("cain-academy-site", SITE); }
  $$(".ac-mod").forEach(function (m) { if (SITE.seen[m.getAttribute("data-mod")]) m.classList.add("seen"); });
  $$(".ac-prog").forEach(function (p) {
    var t = p.getAttribute("data-track"), n = +p.getAttribute("data-n"), c = 0;
    for (var k in SITE.seen) if (k.indexOf(t + "/") === 0) c++;
    setTimeout(function () { p.firstChild.style.width = Math.min(100, Math.round(100 * c / n)) + "%"; }, 200);
  });

  /* ---- practice checks */
  $$(".ac-q").forEach(function (q) {
    var ans = +q.getAttribute("data-answer"), why = q.getAttribute("data-why"), opts = $$(".ac-opt", q), out = $(".ac-why", q);
    opts.forEach(function (b) {
      b.addEventListener("click", function () {
        var i = +b.getAttribute("data-i"), right = i === ans;
        opts.forEach(function (o) { o.disabled = true; });
        b.classList.add(right ? "right" : "wrong"); if (!right) opts[ans].classList.add("right");
        out.hidden = false; out.className = "ac-why" + (right ? " r" : ""); out.textContent = (right ? "Correct. " : "Not quite. ") + why;
        (right ? sfx.ok : sfx.bad)(); if (right) burst(q);
        var again = h("button", { class: "ac-btn ghost", type: "button", style: "margin-top:8px", text: "↺ Try again", onclick: function () { opts.forEach(function (o) { o.disabled = false; o.classList.remove("right", "wrong"); }); out.hidden = true; again.remove(); } });
        q.appendChild(again);
      });
    });
  });

  /* ---- my Novice certificate badge */
  $$("[data-mycert]").forEach(function (el) {
    if (HOME.cert && HOME.cert.id) el.appendChild(h("div", { class: "ac-vcard" }, h("b", { text: "You hold a Novice Certificate: " }), h("code", { text: HOME.cert.id })));
  });

  function post(url, body, ms) {
    var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, ms || 20000);
    return fetch(url, { method: "POST", credentials: "omit", cache: "no-store", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { clearTimeout(t); return r.text().then(function (x) { var b = null; try { b = JSON.parse(x); } catch (e) {} return { status: r.status, body: b }; }); }, function (e) { clearTimeout(t); throw e; });
  }
  var DOWN = "The certificate exam server is not switched on yet on this site. The lessons work now; please check back soon.";
  function down(r) { return !r || !r.body || r.status === 404 && !(r.body && r.body.error) || r.status === 405 || r.status >= 502; }

  /* ---- verify */
  var vbtn = $("#ac-vbtn");
  if (vbtn) {
    var vin = $("#ac-vid"), vout = $("#ac-vout");
    var qid = new URLSearchParams(location.search).get("id"); if (qid) vin.value = qid;
    function verify() {
      var id = vin.value.trim().toUpperCase(); if (!id) return;
      vout.textContent = "Checking…";
      fetch("/api/academy/cert/" + encodeURIComponent(id), { credentials: "omit", cache: "no-store" }).then(function (r) { return r.json().then(function (b) { return { s: r.status, b: b }; }); }).then(function (x) {
        vout.textContent = "";
        if (x.s === 200 && x.b.valid) {
          vout.appendChild(h("div", { class: "ac-vcard" }, h("h3", { style: "margin:0 0 6px", text: "✓ Valid: " + x.b.certificate }),
            h("p", { style: "margin:0", text: x.b.name + " · " + x.b.score + "/" + x.b.total + " · issued " + x.b.issued }),
            h("p", { class: "ac-dim", text: "Requirements: " + x.b.requirements + ". " + x.b.note })));
          sfx.ok();
        } else { vout.appendChild(h("div", { class: "ac-vcard bad", text: "✕ " + ((x.b && x.b.error) || "Not found") })); sfx.bad(); }
      }, function () { vout.textContent = DOWN; });
    }
    vbtn.addEventListener("click", verify); vin.addEventListener("keydown", function (e) { if (e.key === "Enter") verify(); });
    if (qid) verify();
  }

  /* ---- certificate exam */
  var host = $("#ac-exam");
  if (host) exam(host);
  function exam(host) {
    var track = new URLSearchParams(location.search).get("track") || "";
    var arch = track === "architect";
    host.appendChild(h("p", { class: "ac-k", text: arch ? "CAPSTONE EXAM" : "CERTIFICATE EXAM · " + track.toUpperCase() }));
    host.appendChild(h("h1", { class: "ac-h1", text: arch ? "CAIN-42 Certified Trust Architect" : "Professional certificate exam" }));
    host.appendChild(h("p", { class: "ac-lead", text: arch ? "30 questions from every track · 40 minutes · 90% to pass. Requires your Novice certificate and three Professional certificates from different tracks." : "20 questions · 30 minutes · 85% (17 of 20) to pass · graded on the server. Requires your CAIN-42 Novice certificate ID." }));
    var nov = h("input", { class: "ac-in", placeholder: "Novice certificate ID: C42N-…", autocomplete: "off", spellcheck: "false" });
    nov.value = (HOME.cert && HOME.cert.id) || SITE.novice || "";
    var box = h("div", { class: "ac-panel" }, h("label", { class: "ac-dim", text: "Your CAIN-42 Novice certificate ID (required)" }), nov);
    var pros = [];
    if (arch) {
      var have = Object.keys(SITE.certs).map(function (k) { return SITE.certs[k].id; });
      for (var i = 0; i < 3; i++) { var p = h("input", { class: "ac-in", placeholder: "Professional certificate ID " + (i + 1) + ": C42-XXXX-…", autocomplete: "off", spellcheck: "false" }); p.value = have[i] || ""; pros.push(p); box.appendChild(p); }
    }
    var msg = h("p", { class: "ac-dim" }), go = h("button", { class: "ac-btn p", type: "button", text: "▶ Start the timed exam" });
    box.appendChild(h("div", { class: "ac-row" }, go)); box.appendChild(msg);
    if (!nov.value) box.appendChild(h("p", { html: 'No Novice certificate yet? <a href="/#what-cain-does">Earn it on the homepage first</a>: it is required for every higher certificate.' }));
    host.appendChild(box);
    go.addEventListener("click", function () {
      var id = nov.value.trim().toUpperCase();
      if (!/^C42N-[0-9A-F]{20}$/.test(id)) { msg.textContent = "Enter a valid Novice certificate ID (C42N- followed by 20 characters)."; sfx.bad(); nov.focus(); return; }
      go.disabled = true; msg.textContent = "Starting…";
      post("/api/academy/track/start", { track: track, novice_cert: id, pro_certs: pros.map(function (p) { return p.value.trim().toUpperCase(); }) }).then(function (r) {
        go.disabled = false;
        if (r.status === 200 && r.body && r.body.questions) { SITE.novice = id; store("cain-academy-site", SITE); run(host, r.body); return; }
        msg.textContent = down(r) ? DOWN : (r.body.error || "The exam could not start."); sfx.bad();
      }, function () { go.disabled = false; msg.textContent = DOWN; sfx.bad(); });
    });
  }
  function fmt(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
  function run(host, ex) {
    host.textContent = "";
    var skew = Date.now() / 1000 - ex.started_at, deadline = ex.deadline + skew, ans = ex.questions.map(function () { return null; }), i = 0, dir = 1, done = false;
    var PACE = Math.round(ex.seconds / ex.total), qStart = Date.now();
    var clock = h("div", { class: "ac-clock" }), bigT = h("b"), ring = h("div", { class: "ac-pace", html: '<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" stroke="#1a2342" stroke-width="10" fill="none"/><circle class="arc" cx="60" cy="60" r="52" stroke="' + RED + '" stroke-width="10" fill="none" stroke-linecap="round" transform="rotate(-90 60 60)"/></svg>' }), paceT = h("span");
    ring.appendChild(paceT); clock.appendChild(h("div", null, h("small", { text: "TIME LEFT" }), bigT)); clock.appendChild(ring);
    var prog = h("div", { class: "ac-eprog" }), stage = h("div", { class: "ac-estage" });
    var prev = h("button", { class: "ac-btn ghost", type: "button", text: "◀ Back" }), skip = h("button", { class: "ac-btn", type: "button", text: "Skip ▶" }), sub = h("button", { class: "ac-btn p", type: "button", text: "✔ Submit exam" });
    host.appendChild(h("h1", { class: "ac-h1", text: ex.certificate })); host.appendChild(clock); host.appendChild(prog); host.appendChild(stage); host.appendChild(h("div", { class: "ac-enav" }, prev, skip, sub));
    var arc = ring.querySelector(".arc"), C = 2 * Math.PI * 52; arc.setAttribute("stroke-dasharray", C);
    function answered() { return ans.filter(function (a) { return a !== null; }).length; }
    function show(k) {
      dir = k >= i ? 1 : -1; i = Math.max(0, Math.min(ex.total - 1, k)); qStart = Date.now();
      var q = ex.questions[i], old = stage.firstChild, card = h("div", { class: "ac-q ac-ecard" + (dir < 0 ? " inl" : "") });
      card.appendChild(h("p", { class: "ac-qk", text: "Question " + q.n + " of " + ex.total + " · " + (q.type === "tf" ? "true or false" : "choose one") }));
      card.appendChild(h("h4", { text: q.text }));
      var opts = h("div", { class: "ac-opts" + (q.type === "tf" ? " tf" : "") });
      q.options.forEach(function (o, j) {
        var b = h("button", { class: "ac-opt" + (ans[i] === j ? " pick" : ""), type: "button" }, h("kbd", { text: q.type === "tf" ? (j ? "F" : "T") : "ABCD"[j] }), h("span", { text: o }));
        b.addEventListener("click", function () { ans[i] = j; sfx.click(); $$(".ac-opt", opts).forEach(function (c) { c.classList.remove("pick"); }); b.classList.add("pick"); draw(); var at = i; setTimeout(function () { if (!done && at === i && i < ex.total - 1) show(i + 1); }, REDUCED ? 0 : 380); });
        opts.appendChild(b);
      });
      card.appendChild(opts);
      if (old) { old.classList.add(dir > 0 ? "outl" : "outr"); setTimeout(function () { if (old.parentNode) old.remove(); }, 380); }
      stage.appendChild(card); draw();
    }
    function draw() { prog.textContent = "Question " + (i + 1) + " of " + ex.total + " · answered " + answered() + " · pass mark " + ex.pass_score + "/" + ex.total; }
    function tick() {
      if (done) return;
      var left = deadline - Date.now() / 1000, ql = PACE - (Date.now() - qStart) / 1000;
      bigT.textContent = fmt(left); clock.classList.toggle("warn", left < 300); clock.classList.toggle("crit", left < 60);
      paceT.textContent = ql > 0 ? Math.ceil(ql) + "s" : "+" + Math.ceil(-ql) + "s"; arc.setAttribute("stroke-dashoffset", C * (1 - Math.max(0, ql) / PACE)); ring.classList.toggle("over", ql <= 0);
      if (left <= 0) finish();
    }
    prev.addEventListener("click", function () { show(i - 1); }); skip.addEventListener("click", function () { show(i + 1); });
    sub.addEventListener("click", function () { var u = ex.total - answered(); if (u && !confirm(u + " unanswered questions count as wrong. Submit now?")) return; finish(); });
    document.addEventListener("keydown", function (e) {
      if (done || /input/i.test(e.target.tagName)) return;
      var q = ex.questions[i], k = e.key.toLowerCase(), idx = "abcd".indexOf(k);
      if (q.type === "tf" && (k === "t" || k === "f")) idx = k === "t" ? 0 : 1;
      if (idx >= 0 && idx < q.options.length) { var bs = $$(".ac-estage .ac-ecard:last-child .ac-opt"); if (bs[idx]) bs[idx].click(); }
      if (e.key === "ArrowRight") show(i + 1); if (e.key === "ArrowLeft") show(i - 1);
    });
    var timer = setInterval(tick, 250);
    function finish() {
      if (done) return; done = true; clearInterval(timer);
      host.textContent = ""; host.appendChild(h("div", { class: "ac-res" }, h("p", { class: "ac-k", text: "GRADING ON THE SERVER" })));
      post("/api/academy/exam/submit", { exam_id: ex.exam_id, answers: ans }, 30000).then(function (r) {
        if (r.status === 200 && r.body && r.body.ok) result(host, r.body, ex); else { done = false; host.appendChild(h("p", { text: (r.body && r.body.error) || "Submission failed; try again." })); host.appendChild(h("button", { class: "ac-btn p", type: "button", text: "↺ Submit again", onclick: function () { finish(); } })); }
      }, function () { done = false; host.appendChild(h("p", { text: "Network error; your answers are still here." })); host.appendChild(h("button", { class: "ac-btn p", type: "button", text: "↺ Submit again", onclick: function () { finish(); } })); });
    }
    tick(); show(0);
  }
  function result(host, r, ex) {
    host.textContent = "";
    var pass = r.passed, C = 2 * Math.PI * 60;
    var ring = h("div", { class: "ac-ring", html: '<svg viewBox="0 0 150 150"><circle cx="75" cy="75" r="60" stroke="#1a2342" stroke-width="10" fill="none"/><circle cx="75" cy="75" r="60" stroke="' + (pass ? OK : RED) + '" stroke-width="10" fill="none" stroke-linecap="round" transform="rotate(-90 75 75)" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '" style="transition:stroke-dashoffset 1.4s ease-out"/><text x="75" y="84" text-anchor="middle" style="font:800 28px ui-monospace,monospace;fill:#eef1f8">' + r.score + "/" + r.total + "</text></svg>" });
    var res = h("div", { class: "ac-res" }, ring, h("div", { class: "ac-stamp " + (pass ? "pass" : "fail"), text: pass ? "CERTIFIED" : "NOT YET" }),
      h("p", { class: "ac-lead", text: pass ? "You passed: " + r.certificate + ". Certificate ID " + r.cert_id + "." : (r.note || "You scored " + r.percent + "%. The pass mark is " + r.pass_score + " of " + r.total + ". Review the modules and try again.") }));
    host.appendChild(res);
    setTimeout(function () { var c = ring.querySelectorAll("circle")[1]; c.style.strokeDashoffset = C * (1 - r.score / r.total); }, 60);
    setTimeout(function () { (pass ? sfx.pass : sfx.bad)(); if (pass) burst(res); }, 900);
    if (!pass) { res.appendChild(h("a", { class: "ac-btn p", href: location.href, text: "↺ Try again" })); return; }
    var name = h("input", { class: "ac-in", placeholder: "Name for the certificate", maxlength: "60" }), email = h("input", { class: "ac-in", type: "email", placeholder: "Email to send it to", maxlength: "254" });
    name.value = HOME.name || ""; var send = h("button", { class: "ac-btn p", type: "button", text: "✉ Issue and email my certificate" }), m = h("p", { class: "ac-dim" });
    res.appendChild(h("div", { class: "ac-row", style: "justify-content:center" }, name, email, send)); res.appendChild(m);
    send.addEventListener("click", function () {
      if (!name.value.trim()) { name.focus(); return; }
      send.disabled = true; m.textContent = "Issuing…";
      post("/api/academy/exam/email", { exam_id: r.exam_id, name: name.value.trim(), email: email.value.trim() }, 30000).then(function (e) {
        send.disabled = false;
        if (e.status !== 200 || !e.body || !e.body.ok) { m.textContent = (e.body && e.body.error) || "Could not issue."; return; }
        var b = e.body; SITE.certs[b.track] = { id: b.cert_id, name: b.name, issued: b.issued }; store("cain-academy-site", SITE);
        m.textContent = "";
        m.appendChild(document.createTextNode(b.emailed ? "✓ Emailed. " : "Not emailed: " + b.reason + ". "));
        m.appendChild(h("a", { href: "/academy-verify.html?id=" + encodeURIComponent(b.cert_id), text: "Your certificate page →" }));
        sfx.ok();
      }, function () { send.disabled = false; m.textContent = "Network error."; });
    });
  }
})();

/* ---- student key page: enrol, sign in, study-clock dashboard */
(function () {
  "use strict";
  var host = document.getElementById("ac-student");
  if (!host) return;
  function h(tag, attrs) { var el = document.createElement(tag); for (var a in attrs || {}) { if (a === "text") el.textContent = attrs[a]; else if (a.slice(0, 2) === "on") el.addEventListener(a.slice(2), attrs[a]); else el.setAttribute(a, attrs[a]); } for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c != null) el.appendChild(typeof c === "string" ? document.createTextNode(c) : c); } return el; }
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function store(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function post(url, body) { return fetch(url, { method: "POST", credentials: "omit", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(function (r) { return r.text().then(function (t) { var b = null; try { b = JSON.parse(t); } catch (e) {} return { s: r.status, b: b }; }); }); }
  var DOWN = "The student-key server is not switched on yet on this site. Please check back soon.";
  function err(r) { return (!r.b || r.s === 404 && !(r.b && r.b.error) || r.s >= 502) ? DOWN : (r.b.error || "Something went wrong."); }
  function fmtH(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 3600) + "h " + ("0" + Math.floor(s % 3600 / 60)).slice(-2) + "m"; }
  function dash(st) {
    host.textContent = "";
    var p = Math.min(1, st.current_stretch_seconds / st.stretch_needed_seconds), C = 2 * Math.PI * 60;
    host.appendChild(h("h2", { text: st.status === "active" ? "Your student key is ACTIVE" : "Your student key is SUSPENDED" }));
    var ring = h("div", { class: "ac-ring" }); ring.innerHTML = '<svg viewBox="0 0 150 150"><circle cx="75" cy="75" r="60" stroke="#1a2342" stroke-width="10" fill="none"/><circle cx="75" cy="75" r="60" stroke="' + (st.status === "active" ? "#3fb68b" : "#ff2a3d") + '" stroke-width="10" fill="none" stroke-linecap="round" transform="rotate(-90 75 75)" stroke-dasharray="' + C + '" stroke-dashoffset="' + C * (1 - p) + '" style="transition:stroke-dashoffset 1s"/><text x="75" y="80" text-anchor="middle" style="font:800 20px ui-monospace,monospace;fill:#eef1f8">' + fmtH(st.current_stretch_seconds) + "</text></svg>";
    host.appendChild(ring);
    host.appendChild(h("p", { style: "text-align:center", text: "Current continuous study stretch, out of 3h 00m." }));
    var days = Math.floor(st.seconds_left_in_week / 86400), hrs = Math.floor(st.seconds_left_in_week % 86400 / 3600);
    host.appendChild(h("ul", { class: "ac-list" },
      h("li", { text: st.status === "active" ? "Complete a 3-hour session within " + days + " days " + hrs + " hours to stay active." : "Study for one continuous 3-hour session to reactivate your key." }),
      h("li", { text: "Qualifying sessions so far: " + st.qualified_sessions + " · total study time " + fmtH(st.total_study_seconds) }),
      h("li", { text: "Key: " + (st.key_hint || "—") + " (the full key was shown once at enrolment)" })));
    host.appendChild(h("p", { class: "ac-dim", text: "Keep any Academy page open and keep learning: the clock counts while you are signed in, the tab is visible, and you interact at least every 10 minutes." }));
    host.appendChild(h("button", { class: "ac-btn ghost", type: "button", text: "Sign out", onclick: function () { store("cain-academy-student", null); location.reload(); } }));
  }
  function forms() {
    host.textContent = "";
    var home = load("cain-academy-v1", {});
    host.appendChild(h("h2", { text: "Enrol (first time)" }));
    var cert = h("input", { class: "ac-in", placeholder: "Novice certificate ID: C42N-…", spellcheck: "false" }); cert.value = (home.cert && home.cert.id) || "";
    var key = h("input", { class: "ac-in", placeholder: "Special exam key: CAIN42-NOV-…", spellcheck: "false" }); key.value = home.key || "";
    var mail = h("input", { class: "ac-in", type: "email", placeholder: "Email for your key" });
    var m1 = h("p", { class: "ac-dim" }), out = h("div");
    var en = h("button", { class: "ac-btn p", type: "button", text: "Get my free student key", onclick: function () {
      en.disabled = true; m1.textContent = "Issuing…";
      post("/api/academy/student/enroll", { novice_cert: cert.value.trim(), exam_key: key.value.trim(), email: mail.value.trim() }).then(function (r) {
        en.disabled = false;
        if (r.s !== 200 || !r.b || !r.b.ok) { m1.textContent = err(r); return; }
        store("cain-academy-student", { session: r.b.session });
        out.textContent = "";
        var code = h("code", { style: "font-size:15px;display:block;padding:12px;margin:8px 0", text: r.b.api_key });
        out.appendChild(h("div", { class: "ac-vcard" }, h("b", { text: "Your free CAIN-42 student key (shown once):" }), code, h("p", { class: "ac-dim", text: r.b.note }),
          h("button", { class: "ac-btn", type: "button", text: "⧉ Copy", onclick: function () { try { navigator.clipboard.writeText(r.b.api_key); } catch (e) {} } }),
          h("button", { class: "ac-btn p", type: "button", text: "I saved it → my dashboard", onclick: function () { location.reload(); } })));
        m1.textContent = "";
      }, function () { en.disabled = false; m1.textContent = DOWN; });
    } });
    host.appendChild(cert); host.appendChild(key); host.appendChild(mail); host.appendChild(en); host.appendChild(m1); host.appendChild(out);
    host.appendChild(h("h2", { text: "Sign in" }));
    var k2 = h("input", { class: "ac-in", type: "password", placeholder: "Your student key", autocomplete: "off" }), m2 = h("p", { class: "ac-dim" });
    var li = h("button", { class: "ac-btn", type: "button", text: "Sign in to the Academy", onclick: function () {
      post("/api/academy/student/login", { api_key: k2.value.trim() }).then(function (r) {
        if (r.s !== 200 || !r.b || !r.b.ok) { m2.textContent = err(r); return; }
        store("cain-academy-student", { session: r.b.session }); location.reload();
      }, function () { m2.textContent = DOWN; });
    } });
    host.appendChild(k2); host.appendChild(li); host.appendChild(m2);
    if (!(home.cert && home.cert.id)) host.insertBefore(h("p", { html: "" }, h("span", { text: "You need the Novice Certificate first. " }), h("a", { href: "/#what-cain-does", text: "Earn it on the homepage →" })), host.firstChild.nextSibling);
  }
  var ss = load("cain-academy-student", null);
  if (ss && ss.session) {
    host.appendChild(h("p", { text: "Loading your study clock…" }));
    window.addEventListener("cain-student", function (e) { dash(e.detail); });
    post("/api/academy/student/beat", { session: ss.session, active: true }).then(function (r) {
      if (r.s === 200 && r.b && r.b.state) dash(r.b.state); else { store("cain-academy-student", null); forms(); }
    }, function () { host.textContent = DOWN; });
  } else forms();
})();
