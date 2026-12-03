/* CAIN-42 Academy AI tutors + student study clock.
 *
 * 14 tutor agents (knowledge.json): each can TEACH the page you're on step by step (highlight, scroll, speak), QUIZ you
 * with graded practice questions and keep a weak-topic score, ANSWER typed or spoken questions, show the CODE, run a
 * SOCRATIC dialogue, and PLAN your next certificate.
 * Answers: AI mode when /api/teacher/status says the grounded Teacher AI is on (the question goes to the model with the
 * tutor's speciality and the current lesson as context); otherwise Library mode: retrieval over the lessons, and the
 * reply says so. No tutor claims to be a model it isn't.
 * Student clock: signed-in students send a heartbeat every 60 s while the tab is visible; the server decides whether
 * a continuous 3-hour active stretch happened (academy_students.py).
 */
(function () {
  "use strict";
  var mount = document.getElementById("ac-agents");
  if (!mount) return;
  var PAGE_TRACK = mount.getAttribute("data-track") || "";
  var REDUCED = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function h(tag, attrs) {
    var el = document.createElement(tag);
    for (var a in attrs || {}) { if (a === "text") el.textContent = attrs[a]; else if (a === "html") el.innerHTML = attrs[a]; else if (a.slice(0, 2) === "on") el.addEventListener(a.slice(2), attrs[a]); else if (attrs[a] != null) el.setAttribute(a, attrs[a]); }
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c != null) el.appendChild(typeof c === "string" ? document.createTextNode(c) : c); }
    return el;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var ST = load("cain-academy-tutors", { agent: "", voice: 0, stats: {}, open: 0 });
  ST.stats = ST.stats || {};

  /* ------------------------------------------------------------------ styles (scoped) */
  var css = ".ag-fab{position:fixed;right:16px;bottom:16px;z-index:60;display:flex;align-items:center;gap:10px;border:1.5px solid #ff2a3d;background:#0a0306;color:#fff;border-radius:999px;padding:8px 16px 8px 8px;font:700 14px/1 var(--sans);cursor:pointer;box-shadow:0 0 10px #ff2a3d,0 0 30px rgba(255,10,34,.6);animation:agneon 2.4s ease-in-out infinite}" +
    ".ag-fab .ag-faces{display:flex}.ag-fab .ag-faces span{width:26px;height:26px;margin-left:-8px;border-radius:50%;display:grid;place-items:center;font:800 12px/1 var(--mono);color:#03111a;border:2px solid #0a0306}" +
    ".ag-fab .ag-faces span:first-child{margin-left:0}@keyframes agneon{50%{box-shadow:0 0 6px #ff2a3d,0 0 18px rgba(255,10,34,.45)}}" +
    ".ag-panel{position:fixed;right:16px;bottom:76px;z-index:61;width:min(440px,calc(100vw - 32px));height:min(620px,calc(100vh - 110px));display:flex;flex-direction:column;background:#060a17;border:1.5px solid #ff2a3d;border-radius:18px;box-shadow:0 0 0 1px #000,0 30px 80px -20px rgba(255,10,34,.6);overflow:hidden;animation:agin .35s cubic-bezier(.2,1.3,.4,1)}" +
    ".ag-panel[hidden]{display:none}@keyframes agin{from{opacity:0;transform:translateY(30px) scale(.95)}}" +
    ".ag-head{display:flex;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid #1a2342;background:linear-gradient(90deg,rgba(255,42,61,.14),transparent)}" +
    ".ag-av{flex:0 0 auto;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font:800 16px/1 var(--mono);color:#03111a;background:var(--c);box-shadow:0 0 12px var(--c)}" +
    ".ag-av.talk{animation:agtalk .5s ease-in-out infinite}@keyframes agtalk{50%{transform:scale(1.08);box-shadow:0 0 24px var(--c)}}" +
    ".ag-who{flex:1;min-width:0}.ag-who b{display:block;font-size:14.5px}.ag-who small{font:600 11px/1.3 var(--mono);color:#ff7a85}" +
    ".ag-x,.ag-ic{border:1px solid #2b3760;background:transparent;color:#eef1f8;border-radius:8px;min-width:32px;height:32px;cursor:pointer;font-size:14px}" +
    ".ag-roster{display:flex;gap:6px;overflow-x:auto;padding:8px 10px;border-bottom:1px solid #1a2342;scrollbar-width:thin}" +
    ".ag-roster button{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;gap:3px;width:62px;border:1px solid transparent;background:transparent;color:#b4bdd6;border-radius:10px;padding:6px 2px;cursor:pointer;font:600 10.5px/1.1 var(--sans)}" +
    ".ag-roster button.on{border-color:var(--c);color:#fff;background:rgba(255,255,255,.04)}.ag-roster .ag-av{width:30px;height:30px;font-size:13px}" +
    ".ag-log{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:10px}" +
    ".ag-m{max-width:92%;padding:10px 12px;border-radius:14px;font-size:14px;line-height:1.5;animation:agin .3s both}" +
    ".ag-m.bot{align-self:flex-start;background:#0d1328;border:1px solid #2b3760;border-top-left-radius:4px}.ag-m.me{align-self:flex-end;background:rgba(255,42,61,.18);border:1px solid rgba(255,42,61,.5);border-top-right-radius:4px}" +
    ".ag-m small{display:block;margin-top:6px;font:600 10.5px/1.3 var(--mono);color:#7d87a6}.ag-m a{color:#ff7a85}" +
    ".ag-typing span{display:inline-block;width:6px;height:6px;margin-right:3px;border-radius:50%;background:#ff5a67;animation:agdot 1s infinite}.ag-typing span:nth-child(2){animation-delay:.15s}.ag-typing span:nth-child(3){animation-delay:.3s}@keyframes agdot{50%{opacity:.2;transform:translateY(-3px)}}" +
    ".ag-chips{display:flex;flex-wrap:wrap;gap:6px;padding:0 12px 8px}.ag-chips button{border:1px solid #2b3760;background:#111a33;color:#eef1f8;border-radius:999px;padding:6px 10px;font:600 12px/1 var(--sans);cursor:pointer}.ag-chips button:hover{border-color:#ff2a3d}" +
    ".ag-in{display:flex;gap:6px;padding:10px;border-top:1px solid #1a2342}.ag-in input{flex:1;min-width:0;background:#040711;border:1px solid #2b3760;color:#eef1f8;border-radius:10px;padding:10px;font:14px var(--sans)}.ag-in input:focus{outline:none;border-color:#ff2a3d}" +
    ".ag-in button{border:0;background:#ff2a3d;color:#fff;border-radius:10px;padding:0 12px;font-weight:700;cursor:pointer}.ag-in .ag-mic{background:#111a33;border:1px solid #2b3760}.ag-in .ag-mic.on{background:#ff2a3d;animation:agneon 1s infinite}" +
    ".ag-opts{display:grid;gap:6px;margin-top:8px}.ag-opts button{text-align:left;border:1px solid #2b3760;background:#040711;color:#eef1f8;border-radius:8px;padding:8px 10px;font:13.5px/1.3 var(--sans);cursor:pointer}.ag-opts button.r{border-color:#3fb68b;background:rgba(63,182,139,.15)}.ag-opts button.w{border-color:#e5484d;background:rgba(229,72,77,.15)}" +
    ".ag-mode{font:600 10.5px/1 var(--mono);padding:4px 7px;border-radius:999px;border:1px solid #2b3760;color:#b4bdd6;white-space:nowrap}.ag-mode.ai{color:#3fb68b;border-color:#3fb68b}" +
    ".ag-hl{outline:2px solid #ff2a3d;outline-offset:6px;border-radius:6px;box-shadow:0 0 30px rgba(255,42,61,.35);transition:outline-color .3s}" +
    ".ag-pill{position:fixed;left:16px;bottom:16px;z-index:59;display:flex;align-items:center;gap:8px;border:1px solid #2b3760;background:rgba(6,10,23,.94);color:#eef1f8;border-radius:999px;padding:6px 12px 6px 6px;font:600 12.5px/1 var(--mono);text-decoration:none}" +
    ".ag-pill i{width:22px;height:22px;border-radius:50%;background:conic-gradient(#ff2a3d var(--p,0%),#1a2342 0);display:block}.ag-pill.sus{border-color:#e5484d;color:#ffb3b9}" +
    ".ag-agents{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:12px}.ac-agentcard{display:flex;gap:12px;border:1px solid #1a2342;border-left:3px solid var(--c);border-radius:14px;padding:14px;background:#0d1328}" +
    ".ac-agentcard .ac-av{flex:0 0 auto;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;font:800 20px/1 var(--mono);color:#03111a;background:var(--c);box-shadow:0 0 16px var(--c)}.ac-agentcard h3{margin:0 0 4px;font-size:16px}.ac-agentcard p{margin:0 0 8px;color:#b4bdd6;font-size:14px}" +
    ".ac-agents{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:12px}@media (max-width:380px){.ac-agents{grid-template-columns:1fr}}" +
    "@media (max-width:640px){.ag-fab b{display:none}.ag-panel{right:8px;left:8px;width:auto;bottom:70px}}";
  document.head.appendChild(h("style", { text: css }));

  /* ------------------------------------------------------------------ knowledge + retrieval */
  var K = null, IDX = null, aiOn = null;
  function know() {
    if (K) return Promise.resolve(K);
    return fetch("/academy-knowledge.json?v=3", { credentials: "omit" }).then(function (r) { return r.json(); }).then(function (k) { K = k; index(); return K; });
  }
  function toks(s) { return String(s).toLowerCase().replace(/[^a-z0-9一-鿿 ]+/g, " ").split(/\s+/).filter(function (w) { return w.length > 2 && STOP.indexOf(w) < 0; }); }
  var STOP = "the and for that this with from are was what how why does into can not but you your its their about which when where who will has have had any all our".split(" ");
  function index() {
    var df = {}, N = K.chunks.length;
    K.chunks.forEach(function (c) { c._t = toks(c.title + " " + c.text); var seen = {}; c._t.forEach(function (w) { if (!seen[w]) { seen[w] = 1; df[w] = (df[w] || 0) + 1; } }); });
    IDX = { df: df, N: N, avg: K.chunks.reduce(function (a, c) { return a + c._t.length; }, 0) / N };
  }
  var DEFQ = /^(what|what's|whats|define|meaning of|explain)\b/i;
  function search(q, track, n) {
    var qt = toks(q), out = [];
    K.chunks.forEach(function (c) {
      var tf = {}, s = 0; c._t.forEach(function (w) { tf[w] = (tf[w] || 0) + 1; });
      qt.forEach(function (w) { if (!tf[w]) return; var idf = Math.log(1 + (IDX.N - IDX.df[w] + 0.5) / (IDX.df[w] + 0.5)); s += idf * tf[w] * 2.2 / (tf[w] + 1.2 * (0.25 + 0.75 * c._t.length / IDX.avg)); });
      if (s > 0 && track && c.track === track) s *= 1.6;
      if (s > 0 && DEFQ.test(q) && c.kind === "glossary") s *= 2.5;
      if (s > 0) out.push([s, c]);
    });
    out.sort(function (a, b) { return b[0] - a[0]; });
    return out.slice(0, n || 3).map(function (x) { return x[1]; });
  }
  function teacherAI() {
    if (aiOn !== null) return Promise.resolve(aiOn);
    return fetch("/api/teacher/status", { credentials: "omit" }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (s) { aiOn = !!(s && s.ai); modeBadge(); return aiOn; }, function () { aiOn = false; modeBadge(); return false; });
  }

  /* ------------------------------------------------------------------ voice */
  var syn = window.speechSynthesis, Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  function speak(t) {
    if (!ST.voice || !syn) return;
    try { syn.cancel(); var u = new SpeechSynthesisUtterance(String(t).replace(/<[^>]+>/g, "").slice(0, 600)); u.lang = "en-US"; u.rate = 1.03;
      u.onstart = function () { avatarTalk(true); }; u.onend = u.onerror = function () { avatarTalk(false); }; syn.speak(u); } catch (e) {}
  }
  function avatarTalk(on) { var a = document.querySelector(".ag-head .ag-av"); if (a) a.classList.toggle("talk", on); }

  /* ------------------------------------------------------------------ UI */
  var panel, log, chips, input, head, roster, modeEl, agent = null;
  function agentById(id) { return K.agents.filter(function (a) { return a.id === id; })[0]; }
  function defaultAgent() { return ST.agent && agentById(ST.agent) ? ST.agent : (PAGE_TRACK && agentById(PAGE_TRACK) ? PAGE_TRACK : "guide"); }
  function modeBadge() { if (!modeEl) { document.querySelectorAll("[data-agent-mode]").forEach(function (el) { el.textContent = aiOn ? "Current mode: AI mode (grounded Teacher AI is on)." : "Current mode: Library mode (the site's AI backend is switched off right now)."; }); return; }
    modeEl.className = "ag-mode" + (aiOn ? " ai" : ""); modeEl.textContent = aiOn ? "AI mode" : "Library mode";
    document.querySelectorAll("[data-agent-mode]").forEach(function (el) { el.textContent = aiOn ? "Current mode: AI mode (grounded Teacher AI is on)." : "Current mode: Library mode (the site's AI backend is switched off right now)."; }); }
  var fab = h("button", { class: "ag-fab", type: "button", "aria-label": "Open the AI tutors" }, h("span", { class: "ag-faces" }), h("b", { text: "AI Tutors" }));
  document.body.appendChild(fab);
  know().then(function (k) {
    var faces = fab.querySelector(".ag-faces");
    k.agents.slice(0, 5).forEach(function (a) { faces.appendChild(h("span", { style: "background:" + a.color, text: a.glyph })); });
    fab.querySelector("b").textContent = k.agents.length + " AI Tutors";
    document.querySelectorAll("[data-talk]").forEach(function (b) { b.addEventListener("click", function () { open(b.getAttribute("data-talk")); }); });
    if (ST.open) open(defaultAgent(), true);
  });
  teacherAI();
  fab.addEventListener("click", function () { if (panel && !panel.hidden) { panel.hidden = true; ST.open = 0; store("cain-academy-tutors", ST); } else open(defaultAgent()); });

  function build() {
    panel = h("section", { class: "ag-panel", role: "dialog", "aria-label": "AI tutors" });
    head = h("div", { class: "ag-head" });
    roster = h("div", { class: "ag-roster", role: "tablist" });
    log = h("div", { class: "ag-log", "aria-live": "polite" });
    chips = h("div", { class: "ag-chips" });
    input = h("input", { type: "text", placeholder: "Ask your tutor anything…", "aria-label": "Message", maxlength: "400" });
    var send = h("button", { type: "button", text: "Send" }), mic = h("button", { class: "ag-mic", type: "button", title: "Speak", text: "🎤" });
    send.addEventListener("click", function () { submit(); });
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") submit(); });
    mic.addEventListener("click", function () {
      if (!Rec) { say("Voice input isn't available in this browser. You can still type, and I can still talk if you turn voice on."); return; }
      try { var r = new Rec(); r.lang = "en-US"; r.interimResults = false; mic.classList.add("on");
        r.onresult = function (e) { input.value = e.results[0][0].transcript; submit(); };
        r.onerror = function (e) { say(e.error === "not-allowed" ? "The microphone is blocked on this page." : "I didn't catch that."); };
        r.onend = function () { mic.classList.remove("on"); }; r.start(); } catch (e) { mic.classList.remove("on"); }
    });
    K.agents.forEach(function (a) {
      var b = h("button", { type: "button", role: "tab", style: "--c:" + a.color, "data-id": a.id }, h("span", { class: "ag-av", style: "--c:" + a.color, text: a.glyph }), a.name);
      b.addEventListener("click", function () { open(a.id); });
      roster.appendChild(b);
    });
    panel.appendChild(head); panel.appendChild(roster); panel.appendChild(log); panel.appendChild(chips); panel.appendChild(h("div", { class: "ag-in" }, input, mic, send));
    document.body.appendChild(panel);
  }
  function open(id, quiet) {
    if (!K) return;
    if (!panel) build();
    agent = agentById(id) || agentById("guide"); ST.agent = agent.id; ST.open = 1; store("cain-academy-tutors", ST);
    panel.hidden = false;
    Array.prototype.forEach.call(roster.children, function (b) { b.classList.toggle("on", b.getAttribute("data-id") === agent.id); });
    head.textContent = "";
    modeEl = h("span", { class: "ag-mode" });
    var vo = h("button", { class: "ag-ic", type: "button", title: "Voice on/off", text: ST.voice ? "🔈" : "🔇" });
    vo.addEventListener("click", function () { ST.voice = ST.voice ? 0 : 1; store("cain-academy-tutors", ST); vo.textContent = ST.voice ? "🔈" : "🔇"; if (!ST.voice && syn) syn.cancel(); });
    head.appendChild(h("span", { class: "ag-av", style: "--c:" + agent.color, text: agent.glyph }));
    head.appendChild(h("div", { class: "ag-who" }, h("b", { text: agent.name + " · " + agent.role }), h("small", { text: agent.track ? "Specialist · " + trackName(agent.track) : "Works across every track" })));
    head.appendChild(modeEl); head.appendChild(vo); head.appendChild(h("button", { class: "ag-x", type: "button", "aria-label": "Close", text: "✕", onclick: function () { panel.hidden = true; ST.open = 0; store("cain-academy-tutors", ST); if (syn) syn.cancel(); } }));
    modeBadge();
    log.textContent = "";
    say(agent.greet + (lessonEl() ? " I can teach you this lesson step by step." : ""), null, quiet);
    setChips();
    input.focus({ preventScroll: true });
  }
  function trackName(t) { var x = K.tracks.filter(function (y) { return y.id === t; })[0]; return x ? x.short + " (" + x.code + ")" : t; }
  function say(html, foot, quiet) {
    var m = h("div", { class: "ag-m bot", html: html });
    if (foot) m.appendChild(h("small", { html: foot }));
    log.appendChild(m); log.scrollTop = log.scrollHeight;
    if (!quiet) speak(m.textContent.replace(foot ? m.lastChild.textContent : "", ""));
    return m;
  }
  function me(t) { log.appendChild(h("div", { class: "ag-m me", text: t })); log.scrollTop = log.scrollHeight; }
  function typing() { var t = h("div", { class: "ag-m bot ag-typing", html: "<span></span><span></span><span></span>" }); log.appendChild(t); log.scrollTop = log.scrollHeight; return t; }
  function setChips() {
    chips.textContent = "";
    var list = [];
    if (lessonEl()) list.push(["▶ Teach me this page", teach]);
    list.push(["✎ Quiz me", quiz]);
    if (agent.id === "socrates") list.push(["🤔 Question me", socratic]);
    if (agent.id === "career" || agent.id === "guide") list.push(["🧭 Which certificate next?", plan]);
    if (agent.id === "coach") list.push(["📊 My weak topics", weak]);
    list.push(["⌘ Show me the code", code]);
    list.push(["🎓 How do I get certified?", function () { ask("How do I earn a CAIN-42 certificate and what is the Novice requirement?"); }]);
    list.forEach(function (c) { chips.appendChild(h("button", { type: "button", text: c[0], onclick: function () { c[1](); } })); });
  }
  function lessonEl() { return document.querySelector(".ac-lesson"); }
  function scopeTrack() { return agent.track || PAGE_TRACK || ""; }

  /* ---- skills */
  var teachState = null;
  function teach() {
    var L = lessonEl(); if (!L) { say("Open any lesson page and I'll walk you through it."); return; }
    var parts = Array.prototype.slice.call(L.querySelectorAll(":scope > p, .ac-key, .ac-incode"));
    teachState = { parts: parts, i: 0 };
    me("Teach me this page"); stepTeach();
  }
  function stepTeach() {
    var s = teachState; if (!s) return;
    document.querySelectorAll(".ag-hl").forEach(function (e) { e.classList.remove("ag-hl"); });
    if (s.i >= s.parts.length) { teachState = null; say("That's the whole lesson. Want me to quiz you on it?"); chips.insertBefore(h("button", { type: "button", text: "✎ Yes, quiz me", onclick: quiz }), chips.firstChild); return; }
    var el = s.parts[s.i]; el.classList.add("ag-hl");
    el.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "center" });
    var text = el.textContent.trim().replace(/\s+/g, " ");
    var m = say("<b>Step " + (s.i + 1) + " of " + s.parts.length + ".</b> " + esc(text.length > 420 ? text.slice(0, 420) + "…" : text));
    var row = h("div", { class: "ag-opts" });
    row.appendChild(h("button", { type: "button", text: "Got it, next →", onclick: function () { s.i++; stepTeach(); } }));
    row.appendChild(h("button", { type: "button", text: "Explain that more simply", onclick: function () { simpler(text); } }));
    row.appendChild(h("button", { type: "button", text: "Stop", onclick: function () { teachState = null; document.querySelectorAll(".ag-hl").forEach(function (e) { e.classList.remove("ag-hl"); }); } }));
    m.appendChild(row);
  }
  function simpler(text) {
    if (aiOn) return ask("Explain this simply for a beginner, in 3 sentences: " + text.slice(0, 380), true);
    var sents = text.split(/(?<=[.!?])\s+/).filter(Boolean);
    var g = K.glossary.filter(function (x) { return text.toLowerCase().indexOf(x.term.toLowerCase().split(" (")[0].toLowerCase()) >= 0; }).slice(0, 2);
    say("In short: <b>" + esc(sents[0] || text) + "</b>" + (g.length ? "<br><br>Words to know: " + g.map(function (x) { return "<b>" + esc(x.term) + "</b> — " + esc(x.text); }).join("<br>") : ""), "Library mode: simplified from the lesson and glossary.");
  }
  var curQuiz = null;
  function quiz() {
    var t = scopeTrack(), pool = K.practice.filter(function (p) { return !t || p.track === t; });
    if (agent.id === "coach") { pool = K.practice.slice(); pool.sort(function (a, b) { return weakness(b.track) - weakness(a.track) + (Math.random() - 0.5) * 0.6; }); pool = pool.slice(0, 12); }
    var q = pool[Math.floor(Math.random() * pool.length)];
    curQuiz = q;
    var m = say("<b>" + esc(q.q) + "</b>", "From " + esc(trackName(q.track)) + " · " + esc(q.module));
    var row = h("div", { class: "ag-opts" });
    q.options.forEach(function (o, j) {
      var b = h("button", { type: "button", text: ("ABCD"[j] || "") + ". " + o });
      b.addEventListener("click", function () { grade(q, j, row); });
      row.appendChild(b);
    });
    m.appendChild(row);
  }
  function grade(q, j, row) {
    if (row.getAttribute("data-done")) return; row.setAttribute("data-done", "1");
    var right = j === q.answer, bs = row.querySelectorAll("button");
    bs[j].classList.add(right ? "r" : "w"); if (!right) bs[q.answer].classList.add("r");
    var s = ST.stats[q.track] || { r: 0, n: 0 }; s.n++; if (right) s.r++; ST.stats[q.track] = s; store("cain-academy-tutors", ST);
    curQuiz = null;
    say((right ? "✅ <b>Correct.</b> " : "❌ <b>Not quite.</b> ") + esc(q.why) + ' <a href="' + q.url + '">Review the lesson →</a>', "Your score on " + esc(trackName(q.track)) + ": " + s.r + "/" + s.n);
    var again = h("div", { class: "ag-opts" }, h("button", { type: "button", text: "Another question →", onclick: quiz }));
    log.lastChild.appendChild(again);
  }
  function weakness(t) { var s = ST.stats[t]; return s ? 1 - s.r / s.n : 0.5; }
  function weak() {
    var rows = K.tracks.map(function (t) { var s = ST.stats[t.id]; return [t, s]; }).filter(function (x) { return x[1]; });
    if (!rows.length) { say("No quiz history yet. Let's start: I'll pick questions from every track."); quiz(); return; }
    rows.sort(function (a, b) { return (a[1].r / a[1].n) - (b[1].r / b[1].n); });
    say("Your accuracy by track (weakest first):<br>" + rows.map(function (x) { return esc(x[0].code) + " — " + x[1].r + "/" + x[1].n + " (" + Math.round(100 * x[1].r / x[1].n) + "%)"; }).join("<br>") + "<br><br>I'll weight your next questions toward " + esc(rows[0][0].short) + ".", "Stored in this browser only.");
  }
  var socr = null;
  function socratic() {
    var t = scopeTrack(), chunks = K.chunks.filter(function (c) { return c.kind === "points" && (!t || c.track === t); });
    var c = chunks[Math.floor(Math.random() * chunks.length)], pts = c.text.split(/(?<=\.)\s+/).filter(Boolean), p = pts[Math.floor(Math.random() * pts.length)];
    socr = { point: p, chunk: c };
    say("Here's a principle from <b>" + esc(c.title.replace(" — key points", "")) + "</b>:<br><i>“" + esc(p) + "”</i><br><br>In your own words: <b>why</b> does this matter, and what would go wrong without it?");
  }
  function socraticReply(t) {
    var key = toks(socr.point), got = toks(t).filter(function (w) { return key.indexOf(w) >= 0; }).length, rel = search(socr.point, socr.chunk.track, 1)[0];
    var fb = got >= 2 ? "Good, you're using the key ideas. Now push further: what is the <b>failure mode</b> an attacker would aim for?" : "Let's dig in. Think about what happens when this rule is missing. Here's the passage it comes from:";
    say(fb + (rel ? "<br><br><i>" + esc(rel.text.slice(0, 320)) + "…</i> " + '<a href="' + rel.url + '">Open lesson →</a>' : ""), "Socratic mode · keywords you used: " + got);
    socr = null;
  }
  function plan() {
    var home = load("cain-academy-v1", {}), site = load("cain-academy-site", { certs: {}, seen: {} });
    var hasNov = !!(home.cert && home.cert.id), done = Object.keys(site.certs || {});
    if (!hasNov) { say("Step 1 is the <b>CAIN-42 Novice Certificate</b>: it's required before any other certificate. Master the 28 learning bubbles on the homepage, get your special key, then pass the 150-question exam. <a href=\"/#what-cain-does\">Start the bubbles →</a>"); return; }
    if (done.length >= 3) { say("You hold " + done.length + " Professional certificates. You qualify for the <b>CAIN-42 Certified Trust Architect</b> capstone. <a href=\"/academy-architect.html\">Open it →</a>"); return; }
    var seen = site.seen || {}, best = null;
    K.tracks.forEach(function (t) { if (done.indexOf(t.id) >= 0) return; var n = Object.keys(seen).filter(function (k) { return k.indexOf(t.id + "/") === 0; }).length; if (!best || n > best[1]) best = [t, n]; });
    say("You have the Novice Certificate. " + (done.length ? "You hold " + done.length + " Professional certificate(s). " : "") + "Next I'd take <b>" + esc(best[0].name) + "</b>: you've already opened " + best[1] + " of its 5 lessons. Demand: " + esc(best[0].demand) + ". <a href=\"/academy-" + best[0].id + ".html\">Go →</a><br><br>Tell me your target role and I'll tailor the plan.");
  }
  function careerReply(t) {
    var low = t.toLowerCase(), hit = K.careers.map(function (c) { var s = toks(c.role).filter(function (w) { return low.indexOf(w) >= 0; }).length; return [s, c]; }).sort(function (a, b) { return b[0] - a[0]; })[0];
    if (!hit || !hit[0]) return false;
    say("For <b>" + esc(hit[1].role) + "</b> I'd take: " + hit[1].tracks.map(function (id) { var x = K.tracks.filter(function (y) { return y.id === id; })[0]; return '<a href="/academy-' + id + '.html">' + esc(x.short) + " (" + esc(x.code) + ")</a>"; }).join(" + ") + ", after the Novice Certificate.");
    return true;
  }
  function code() {
    var t = scopeTrack(), L = lessonEl(), items;
    if (L) items = Array.prototype.slice.call(L.querySelectorAll(".ac-incode li")).map(function (li) { return li.innerHTML; });
    else items = K.chunks.filter(function (c) { return c.kind === "code" && (!t || c.track === t); }).slice(0, 5).map(function (c) { return esc(c.text) + ' <a href="' + c.url + '">→</a>'; });
    say("Where this lives in the CAIN-42 codebase:<br>" + items.slice(0, 6).join("<br>"));
  }
  function submit() {
    var t = input.value.trim(); if (!t) return; input.value = "";
    me(t);
    if (socr) return socraticReply(t);
    if (curQuiz) { var L = t.trim().toUpperCase(), j = "ABCD".indexOf(L[0]); if (L.length <= 2 && j >= 0) { var row = log.querySelectorAll(".ag-opts"); grade(curQuiz, j, row[row.length - 1]); return; } }
    if ((agent.id === "career" || /career|job|role/i.test(t)) && careerReply(t)) return;
    if (/^(quiz|test) me/i.test(t)) return quiz();
    if (/teach/i.test(t) && lessonEl()) return teach();
    ask(t);
  }
  function ask(q, simple) {
    var tp = typing(), t = scopeTrack();
    var ctx = lessonEl() ? (lessonEl().querySelector("h1") || {}).textContent : "";
    teacherAI().then(function (on) {
      if (!on) return library();
      var prefix = "You are " + agent.name + ", the CAIN-42 Academy " + agent.role + "." + (ctx ? " Lesson: " + ctx + "." : "") + " Answer for a learner: ";
      return fetch("/api/teacher/ask", { method: "POST", credentials: "omit", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q: (prefix + q).slice(0, 500), mode: "novice" }) })
        .then(function (r) { return r.json(); }).then(function (b) {
          if (!b || !b.ok || !b.answer) throw 0;
          tp.remove(); say(esc(b.answer).replace(/\n/g, "<br>"), "AI mode · grounded in the CAIN-42 docs");
        }).catch(function () { library(); });
    });
    function library() {
      tp.remove();
      var hits = search(q, t, 3);
      if (!hits.length) { say("I couldn't find that in the Academy library. Try different words, or ask about a topic like capability tokens, MCP tool poisoning, PBFT, Merkle trees or the certificate ladder.", "Library mode"); return; }
      var top = hits[0];
      var more = hits.slice(1).map(function (c) { return '<a href="' + c.url + '">' + esc(c.title) + "</a>"; }).join(" · ");
      say(esc(top.text) + ' <a href="' + top.url + '">' + esc(top.title) + " →</a>" + (more ? "<br><br>Related: " + more : ""), "Library mode · retrieved from the Academy lessons (the site's AI backend is off)");
    }
  }

  /* ------------------------------------------------------------------ student study clock */
  var SS = load("cain-academy-student", null);
  var pill = null, lastAct = Date.now();
  ["click", "keydown", "scroll", "pointermove", "touchstart"].forEach(function (ev) { window.addEventListener(ev, function () { lastAct = Date.now(); }, { passive: true }); });
  function fmtH(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 3600) + "h " + ("0" + Math.floor(s % 3600 / 60)).slice(-2) + "m"; }
  function drawPill(st) {
    if (!pill) { pill = h("a", { class: "ag-pill", href: "/academy-student.html" }, h("i"), h("span")); document.body.appendChild(pill); }
    var p = Math.min(100, 100 * st.current_stretch_seconds / st.stretch_needed_seconds);
    pill.querySelector("i").style.setProperty("--p", p + "%");
    pill.classList.toggle("sus", st.status !== "active");
    pill.querySelector("span").textContent = st.status === "active" ? "Study " + fmtH(st.current_stretch_seconds) + " / 3h · key active" : "Key suspended · study " + fmtH(st.current_stretch_seconds) + " / 3h";
    window.dispatchEvent(new CustomEvent("cain-student", { detail: st }));
  }
  function beat() {
    SS = load("cain-academy-student", null);
    if (!SS || !SS.session) return;
    if (document.visibilityState !== "visible") return;
    fetch("/api/academy/student/beat", { method: "POST", credentials: "omit", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ session: SS.session, active: Date.now() - lastAct < 600000 }) })
      .then(function (r) { return r.json().then(function (b) { return { s: r.status, b: b }; }); }).then(function (x) {
        if (x.s === 401) { store("cain-academy-student", null); if (pill) pill.remove(); pill = null; return; }
        if (x.b && x.b.state) { drawPill(x.b.state); if (x.b.state.just_qualified && panel) say("🎉 You completed a 3-hour study session. Your free student key is active for the next 7 days."); }
      }, function () {});
  }
  if (SS && SS.session) { beat(); setInterval(beat, 60000); document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") beat(); }); }
  window.cainStudentBeat = beat;
})();
