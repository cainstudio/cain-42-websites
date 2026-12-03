/* CAIN-42 Teacher: the chatbot on cainstudio.online, mcpgate.online and clawx.click.
 *
 * Answers by retrieval over /cain-teacher-knowledge.json (built by scripts/cain42_teacher/build_knowledge.py from the
 * public docs, the SDK README and the course). Everything runs in the browser: replies take well under a second,
 * and the bot can only say what the official sources say. When nothing matches it says so and points to the docs.
 *
 * Two modes (novice / AI engineer), a 14-lesson course with quizzes, synthesized sounds (Web Audio, no files)
 * with a mute switch, and a Docs button. No inline styles or handlers: clawx.click's CSP allows only same-origin
 * scripts and stylesheets.
 */
(function () {
  "use strict";
  if (window.__cainTeacher) return;
  window.__cainTeacher = true;

  var SCRIPT = document.currentScript;
  var VER = (SCRIPT && SCRIPT.getAttribute("data-kv")) || "1";
  var DOCS_URL = "/docs/current-state";
  var KEY = { mode: "cain-teacher-mode", sound: "cain-teacher-sound", lesson: "cain-teacher-lesson",
              log: "cain-teacher-log", open: "cain-teacher-open" };

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function sstore(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }

  var state = {
    mode: store(KEY.mode) || "",               // "novice" | "engineer" | "" (not chosen yet)
    sound: store(KEY.sound) !== "off",
    lesson: parseInt(store(KEY.lesson) || "0", 10) || 0,
    kb: null, kbLoading: null, idx: null,
    ai: null                                   // null = unknown, true/false after GET /api/teacher/status
  };

  /* ---------------- sound: synthesized, short, quiet ---------------- */
  var AC = null;
  function ac() {
    if (!state.sound) return null;
    try {
      if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === "suspended") AC.resume();
      return AC;
    } catch (e) { return null; }
  }
  function tone(ctx, o) {
    var t = ctx.currentTime + (o.at || 0);
    var osc = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(o.f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + o.d);
    f.type = "lowpass"; f.frequency.setValueAtTime(o.lp || 4200, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.v || 0.05, t + Math.min(0.02, o.d / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.d);
    osc.connect(f); f.connect(g); g.connect(ctx.destination);
    osc.start(t); osc.stop(t + o.d + 0.02);
  }
  var SOUNDS = {
    open:  function (c) { tone(c, { f: 220, to: 880, d: 0.28, type: "sawtooth", lp: 1800, v: 0.035 });
                          tone(c, { f: 660, to: 1320, d: 0.22, at: 0.08, v: 0.03 }); },
    close: function (c) { tone(c, { f: 880, to: 200, d: 0.22, type: "sawtooth", lp: 1500, v: 0.03 }); },
    send:  function (c) { tone(c, { f: 1200, to: 1800, d: 0.07, type: "square", lp: 3000, v: 0.025 }); },
    recv:  function (c) { [880, 1175, 1568].forEach(function (f, i) { tone(c, { f: f, d: 0.16, at: i * 0.055, type: "triangle", v: 0.035 }); });
                          tone(c, { f: 3136, to: 2093, d: 0.25, at: 0.14, v: 0.012 }); },
    tick:  function (c) { tone(c, { f: 2400, d: 0.025, type: "square", lp: 5000, v: 0.008 }); },
    good:  function (c) { [523, 659, 784, 1047].forEach(function (f, i) { tone(c, { f: f, d: 0.18, at: i * 0.06, type: "triangle", v: 0.04 }); }); },
    bad:   function (c) { tone(c, { f: 220, to: 150, d: 0.25, type: "sawtooth", lp: 900, v: 0.035 }); },
    mode:  function (c) { tone(c, { f: 740, to: 990, d: 0.1, type: "triangle", v: 0.03 }); }
  };
  function play(name) { var c = ac(); if (c && SOUNDS[name]) { try { SOUNDS[name](c); } catch (e) { /* audio is optional */ } } }

  /* ---------------- text helpers ---------------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function safeUrl(u) {
    u = String(u || "").trim();
    if (/^https:\/\//i.test(u) || /^\/(?!\/)/.test(u) || /^#/.test(u)) return u;
    if (/^\.\/[a-z0-9_-]+(\.md)?$/i.test(u)) return "/docs/" + u.replace(/^\.\//, "").replace(/\.md$/, "");
    return "";
  }
  function inline(s) {
    var out = esc(s);
    out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
    out = out.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
    out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, t, u) {
      var href = safeUrl(u.replace(/&amp;/g, "&"));
      return href ? '<a href="' + esc(href) + '" target="_blank" rel="noopener">' + t + "</a>" : t;
    });
    return out;
  }
  // Small, safe markdown subset: fenced code, tables, lists, paragraphs, inline code/bold/links. Input is escaped first.
  function md(text) {
    var lines = String(text || "").replace(/\r/g, "").split("\n"), html = [], i = 0;
    while (i < lines.length) {
      var l = lines[i];
      if (/^```/.test(l)) {
        var code = []; i++;
        while (i < lines.length && !/^```/.test(lines[i])) { code.push(lines[i]); i++; }
        i++;
        html.push('<pre><button type="button" class="ctw-copy">Copy</button><code>' + esc(code.join("\n")) + "</code></pre>");
        continue;
      }
      if (/^\s*\|/.test(l)) {
        var rows = [];
        while (i < lines.length && /^\s*\|/.test(lines[i])) { rows.push(lines[i]); i++; }
        rows = rows.filter(function (r) { return !/^\s*\|[\s:|-]+\|\s*$/.test(r); });
        html.push("<table>" + rows.map(function (r, n) {
          var cells = r.trim().replace(/^\||\|$/g, "").split("|");
          var tag = n === 0 ? "th" : "td";
          return "<tr>" + cells.map(function (c) { return "<" + tag + ">" + inline(c.trim()) + "</" + tag + ">"; }).join("") + "</tr>";
        }).join("") + "</table>");
        continue;
      }
      if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
        var ordered = /^\s*\d+\./.test(l), items = [];
        while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*([-*]|\d+\.)\s+/, "")); i++; }
        html.push((ordered ? "<ol>" : "<ul>") + items.map(function (x) { return "<li>" + inline(x) + "</li>"; }).join("") + (ordered ? "</ol>" : "</ul>"));
        continue;
      }
      if (/^#{1,6}\s/.test(l)) { html.push("<p><b>" + inline(l.replace(/^#+\s*/, "")) + "</b></p>"); i++; continue; }
      if (/^>\s?/.test(l)) { html.push("<p>" + inline(l.replace(/^>\s?/, "")) + "</p>"); i++; continue; }
      if (!l.trim()) { i++; continue; }
      var para = [];
      while (i < lines.length && lines[i].trim() && !/^(```|\s*\||\s*([-*]|\d+\.)\s|#{1,6}\s|>)/.test(lines[i])) { para.push(lines[i]); i++; }
      html.push("<p>" + inline(para.join(" ")) + "</p>");
    }
    return html.join("");
  }

  /* ---------------- retrieval (BM25 over the knowledge pack) ---------------- */
  var STOP = {};
  ("a an and are as at be but by can do does for from how i if in into is it its me my of on or our so that the their " +
   "then there these this to was we what when where which who why will with you your about any should would could " +
   "tell explain please show give get use using want need know").split(" ").forEach(function (w) { STOP[w] = 1; });
  var SYN = {
    install: ["pip", "wheel", "cainstudio"], setup: ["install", "quickstart"], start: ["quickstart"],
    price: ["pricing", "free", "tier"], cost: ["pricing", "free", "tier"], pricing: ["free", "tier"],
    mcp: ["mcpgate"], approve: ["approval", "approvals"], approval: ["approve", "require_approval"],
    block: ["blocked", "deny"], deny: ["blocked", "rule"], fast: ["speed", "latency", "benchmarks"],
    speed: ["latency", "benchmarks", "decision"], slow: ["latency", "benchmarks"], latency: ["speed", "benchmarks", "consensus", "decision"],
    competitor: ["competitors", "zenity", "noma"], competitors: ["zenity", "noma", "rivals"], rival: ["competitors"],
    different: ["competitors", "differs"], unique: ["competitors"], verify: ["evidence", "signature"],
    proof: ["evidence", "signature"], signature: ["evidence", "signed"], stand: ["cain", "cognitive"],
    acronym: ["cain", "cognitive"], name: ["cain", "cognitive"], key: ["agent", "keys", "signup"],
    trust: ["trusted", "unknown", "earned"], rule: ["tool", "rules", "policy"], policy: ["policies", "rules"],
    langchain: ["langgraph", "protect"], typescript: ["npm", "node"], node: ["typescript"], js: ["typescript"],
    stage: ["stages", "chain"], stages: ["chain"], pbft: ["consensus", "cluster", "quorum"], cluster: ["consensus", "pbft"],
    sdk: ["cainstudio", "guard"], decorator: ["guard"], python: ["sdk", "cainstudio"], selfhost: ["self", "hosted", "helm"],
    egress: ["allowlist", "destination"], siem: ["splunk", "forwarding"], live: ["current", "state"], today: ["current", "state"]
  };
  function stem(w) {
    if (w.length > 5 && /ing$/.test(w)) return w.slice(0, -3);
    if (w.length > 4 && /ed$/.test(w)) return w.slice(0, -2);
    if (w.length > 3 && /ies$/.test(w)) return w.slice(0, -3) + "y";
    if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) return w.slice(0, -1);
    return w;
  }
  function tokens(s, expand) {
    var raw = String(s || "").toLowerCase().match(/[a-z0-9_]+(?:-[a-z0-9_]+)*/g) || [], out = [];
    raw.forEach(function (w) {
      var parts = w.indexOf("-") > 0 || w.indexOf("_") > 0 ? [w].concat(w.split(/[-_]/)) : [w];
      parts.forEach(function (p) {
        if (!p || STOP[p] || p.length < 2) return;
        out.push(stem(p));
        if (expand && SYN[p]) SYN[p].forEach(function (x) { out.push(stem(x)); });
      });
    });
    return out;
  }
  function entryText(e) { return [e.text || "", e.novice || "", e.engineer || ""].join(" "); }
  function buildIndex(entries) {
    var df = {}, docs = [], total = 0;
    entries.forEach(function (e, n) {
      var tf = {}, tt = tokens(e.title), bt = tokens(entryText(e)), at = tokens((e.aliases || []).join(" ")), len = 0;
      tt.forEach(function (t) { tf[t] = (tf[t] || 0) + 3; len += 3; });
      at.forEach(function (t) { tf[t] = (tf[t] || 0) + 2; len += 2; });   // the words visitors actually type (FAQ)
      bt.forEach(function (t) { tf[t] = (tf[t] || 0) + 1; len += 1; });
      Object.keys(tf).forEach(function (t) { df[t] = (df[t] || 0) + 1; });
      docs.push({ n: n, tf: tf, len: len }); total += len;
    });
    return { df: df, docs: docs, avg: total / Math.max(1, docs.length), N: docs.length };
  }
  // faq: curated answers to the questions visitors ask first (fabric.FABRIC_FAQ), ranked above everything else.
  var KIND_W = { faq: 2.2, term: 1.5, lesson: 1.25, doc: 1.0, changelog: 0.55 };
  // Title match: how much of the question (without synonyms) the entry's title covers, and whether it is exact.
  function titleBonus(e, qBase) {
    if (!qBase.length) return 0;
    var tt = tokens(e.title.replace(/^\d+\.\s*/, "")), set = {}, hit = 0;
    tt.forEach(function (t) { set[t] = 1; });
    qBase.forEach(function (t) { if (set[t]) hit++; });
    if (!hit) return 0;
    var cover = hit / qBase.length, exact = hit === qBase.length && tt.length === qBase.length;
    return (exact ? 12 : 0) + cover * 5 * Math.min(1, hit / Math.max(1, tt.length) + 0.5);
  }
  // One group per meaningful word of the question: the word's stem plus its synonyms' stems.
  function wordGroups(q) {
    var raw = String(q || "").toLowerCase().match(/[a-z0-9_]+(?:-[a-z0-9_]+)*/g) || [], groups = [];
    raw.forEach(function (w) {
      if (STOP[w] || w.length < 2) return;
      var g = [stem(w)].concat((SYN[w] || []).map(stem));
      if (w.indexOf("-") > 0 || w.indexOf("_") > 0) w.split(/[-_]/).forEach(function (p) { if (p && !STOP[p]) g.push(stem(p)); });
      groups.push(g);
    });
    return groups;
  }
  function search(q, mode) {
    var ix = state.idx, qt = tokens(q, true), qBase = tokens(q, false), groups = wordGroups(q), scores = [];
    if (!qt.length) return [];
    ix.docs.forEach(function (d) {
      // Relevance gate: an entry must cover at least half of the question's meaningful words (synonyms count), so one
      // coincidental word ("world" in "Who won the World Cup?") is never enough for an answer.
      if (groups.length >= 2) {
        var covered = 0;
        groups.forEach(function (g) { for (var k = 0; k < g.length; k++) { if (d.tf[g[k]]) { covered++; break; } } });
        if (covered / groups.length < 0.5) return;
      }
      var s = 0;
      qt.forEach(function (t) {
        var f = d.tf[t]; if (!f) return;
        var idf = Math.log(1 + (ix.N - ix.df[t] + 0.5) / (ix.df[t] + 0.5));
        s += idf * (f * 2.2) / (f + 1.2 * (0.25 + 0.75 * d.len / ix.avg));
      });
      if (s > 0) {
        var e = state.kb.entries[d.n], w = KIND_W[e.kind] || 1;
        s += titleBonus(e, qBase);
        if (/historical/i.test(e.title)) w *= 0.35;   // superseded figures rank below current ones
        if (mode === "novice" && (e.kind === "term" || e.kind === "lesson")) w *= 1.35;
        if (mode === "engineer" && e.kind === "doc") w *= 1.1;
        scores.push({ e: e, s: s * w });
      }
    });
    scores.sort(function (a, b) { return b.s - a.s; });
    return scores.slice(0, 6);
  }

  function loadKB() {
    if (state.kb) return Promise.resolve(state.kb);
    if (state.kbLoading) return state.kbLoading;
    state.kbLoading = fetch("/cain-teacher-knowledge.json?v=" + encodeURIComponent(VER), { credentials: "omit" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (kb) { state.kb = kb; state.idx = buildIndex(kb.entries); return kb; })
      .catch(function (e) { state.kbLoading = null; throw e; });
    return state.kbLoading;
  }

  /* ---------------- answers ---------------- */
  var MIN_SCORE = 2.2;
  function trimText(t, max) {
    if (t.length <= max) return t;
    var cut = t.lastIndexOf("\n\n", max);
    if (cut < max * 0.5) cut = t.lastIndexOf(". ", max);
    var s = t.slice(0, cut > 0 ? cut + 1 : max);
    if ((s.match(/```/g) || []).length % 2) s += "\n```";
    return s + "\n\n…";
  }
  function answer(q) {
    var hits = search(q, state.mode);
    if (!hits.length || hits[0].s < MIN_SCORE) {
      return { html: md("I'm the CAIN-42 Teacher, so I only teach CAIN-42, and I only answer from the official CAIN-42 " +
        "docs and course. I don't have a verified answer for that, and I won't guess. Try rephrasing, start the course, " +
        "or read the [official docs](" + DOCS_URL + ")."),
        chips: ["Start the course", "What is CAIN-42?", "How do I install the SDK?", "How is CAIN different?"] };
    }
    var top = hits[0].e, mode = state.mode || "novice";
    // In novice mode prefer a plain-language lesson or term when one matches reasonably well.
    if (mode === "novice" && top.kind !== "term" && top.kind !== "lesson" && top.kind !== "faq") {
      for (var i = 1; i < hits.length; i++) {
        if ((hits[i].e.kind === "term" || hits[i].e.kind === "lesson") && hits[i].s >= hits[0].s * 0.5) { top = hits[i].e; break; }
      }
    }
    var body, tag;
    if (top.kind === "term" || top.kind === "lesson" || top.kind === "faq") {
      body = mode === "novice" ? top.novice : top.engineer;
      tag = top.kind === "lesson" ? "From the course" : top.kind === "faq" ? "Answer" : "Concept";
    } else {
      body = top.text; tag = top.kind === "changelog" ? "From the changelog" : "From the docs";
    }
    var html = '<span class="ctw-tag">' + esc(tag) + "</span>" + "<p><b>" + esc(top.title) + "</b></p>" + md(trimText(body, mode === "novice" ? 6000 : 9000));
    var links = [];
    if (top.url) links.push('<a href="' + esc(safeUrl(top.url)) + '" target="_blank" rel="noopener">Read in the docs ↗</a>');
    if (top.kind === "lesson") links.push('<a href="#" data-ct-lesson="' + top.n + '">Open this lesson</a>');
    html += '<div class="ctw-src">' + links.join("") + "</div>";
    var chips = [], seen = {};
    seen[top.title] = 1;
    hits.forEach(function (h) { if (!seen[h.e.title] && chips.length < 3) { seen[h.e.title] = 1; chips.push(h.e.title); } });
    return { html: html, chips: chips };
  }

  /* ---------------- AI answers (server-side, grounded in the same docs; optional) ---------------- */
  var AI_TIMEOUT_MS = 45000;
  function aiStatus() {
    if (state.ai !== null) return Promise.resolve(state.ai);
    return fetch("/api/teacher/status", { credentials: "omit" }).then(function (r) { return r.ok ? r.json() : { ai: false }; })
      .then(function (s) { state.ai = !!(s && s.ai); state.stream = !!(s && s.stream); setFoot(); return state.ai; })
      .catch(function () { state.ai = false; setFoot(); return false; });
  }
  function history() {
    var out = [];
    Array.prototype.slice.call(log.querySelectorAll(".ctw-msg:not(.ctw-typing)"), -6).forEach(function (m) {
      out.push({ role: m.classList.contains("ctw-me") ? "user" : "bot", text: m.innerText.slice(0, 600) });
    });
    return out.slice(0, -1);                   // the last entry is the question being asked
  }
  function aiAsk(q) {
    if (state.ai === false || !window.fetch || !window.AbortController) return Promise.reject(new Error("off"));
    var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, AI_TIMEOUT_MS);
    return fetch("/api/teacher/ask", {
      method: "POST", credentials: "omit", signal: ctl.signal, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q: q, mode: state.mode || "novice", history: history() })
    }).then(function (r) {
      clearTimeout(timer);
      return r.json().catch(function () { return { ok: false }; }).then(function (b) {
        if (b && b.reason === "ai_disabled") { state.ai = false; setFoot(); }
        if (!r.ok || !b || !b.ok || !b.answer) throw new Error((b && b.reason) || "failed");
        return b;
      });
    }, function (e) { clearTimeout(timer); throw e; });
  }
  /* Streaming answer: words appear as they are written. Resolves with {answer, sources} once done; rejects before
     the first word (the caller then tries aiAsk, then the docs-only answer). onText gets the text so far. */
  function aiStream(q, onText) {
    if (state.ai === false || !state.stream || !window.fetch || !window.AbortController || !window.TextDecoder)
      return Promise.reject(new Error("off"));
    var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, AI_TIMEOUT_MS);
    return fetch("/api/teacher/stream", {
      method: "POST", credentials: "omit", signal: ctl.signal, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q: q, mode: state.mode || "novice", history: history() })
    }).then(function (r) {
      if (!r.ok || !r.body) { clearTimeout(timer); throw new Error("http " + r.status); }
      var reader = r.body.getReader(), dec = new TextDecoder(), buf = "", text = "", done = null;
      function pump() {
        return reader.read().then(function (chunk) {
          if (chunk.done) {
            clearTimeout(timer);
            if (done && text) return { answer: text, sources: done.sources || [] };
            if (text) return { answer: text, sources: [], partial: true };
            throw new Error("empty");
          }
          buf += dec.decode(chunk.value, { stream: true });
          var events = buf.split("\n\n"); buf = events.pop();
          events.forEach(function (ev) {
            var line = ev.replace(/^data: /, ""); if (!line) return;
            var m; try { m = JSON.parse(line); } catch (e) { return; }
            if (m.t === "delta") { text += m.text; onText(text); }
            else if (m.t === "done") done = m;
            else if (m.t === "error" && !text) throw new Error(m.reason || "failed");
            else if (m.t === "error") done = { sources: [], partial: true };
          });
          return pump();
        });
      }
      return pump();
    }, function (e) { clearTimeout(timer); throw e; });
  }
  function aiHtml(b) {
    var html = '<span class="ctw-tag">AI answer · grounded in the CAIN-42 docs</span>' + md(b.answer);
    var links = (b.sources || []).map(function (s) {
      var u = safeUrl(s.url); return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(s.title) + " ↗</a>" : "";
    }).join("");
    if (links) html += '<div class="ctw-src">' + links + "</div>";
    return html;
  }

  /* ---------------- UI ---------------- */
  var ICON = {
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18"/></svg>',
    soundOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13"/></svg>',
    soundOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2V5z"/><path d="M4 19a2 2 0 002 2h13"/></svg>'
  };

  var root = document.createElement("div");
  root.className = "ctw";
  root.innerHTML =
    '<div class="ctw-panel" role="dialog" aria-label="CAIN-42 Teacher" hidden>' +
      '<div class="ctw-head"><span class="ctw-orb" aria-hidden="true">' + ICON.spark + '</span>' +
        '<div class="ctw-title"><b>CAIN-42 Teacher</b><span class="ctw-sub">ONLINE</span></div>' +
        '<a class="ctw-ib ctw-docs" href="' + DOCS_URL + '" target="_blank" rel="noopener" title="Open the official CAIN-42 documentation">' + ICON.book + '<span>Docs</span></a>' +
        '<button type="button" class="ctw-ib ctw-snd" aria-pressed="true" title="Sound on/off"></button>' +
        '<button type="button" class="ctw-ib ctw-x" title="Close" aria-label="Close">' + ICON.close + '</button></div>' +
      '<div class="ctw-modes" role="group" aria-label="Teaching mode">' +
        '<button type="button" class="ctw-mode" data-mode="novice" aria-pressed="false">Novice</button>' +
        '<button type="button" class="ctw-mode" data-mode="engineer" aria-pressed="false">AI engineer</button></div>' +
      '<div class="ctw-log" aria-live="polite"></div>' +
      '<form class="ctw-form"><label class="ctw-sr" hidden>Ask</label>' +
        '<textarea class="ctw-input" rows="1" maxlength="500" placeholder="Ask anything about CAIN-42…" aria-label="Ask the CAIN-42 Teacher"></textarea>' +
        '<button type="submit" class="ctw-send" aria-label="Send">' + ICON.send + '</button></form>' +
      '<div class="ctw-foot"></div>' +
    '</div>' +
    '<button type="button" class="ctw-launch" aria-expanded="false" aria-label="Open the CAIN-42 Teacher"><span class="ctw-orb" aria-hidden="true">' + ICON.spark + '</span><b>Learn CAIN-42</b></button>';

  var panel = root.querySelector(".ctw-panel"), log = root.querySelector(".ctw-log"), form = root.querySelector(".ctw-form"),
      input = root.querySelector(".ctw-input"), launch = root.querySelector(".ctw-launch"), snd = root.querySelector(".ctw-snd");

  function setFoot() {
    var f = root.querySelector(".ctw-foot"); if (!f) return;
    f.textContent = state.ai
      ? "AI answers are generated from the official CAIN-42 docs. Your question is sent to our server and Anthropic's API to answer it."
      : "Answers come only from the official CAIN-42 docs and course. Nothing you type leaves your browser.";
  }
  function setSoundBtn() { snd.innerHTML = state.sound ? ICON.soundOn : ICON.soundOff; snd.setAttribute("aria-pressed", String(state.sound)); snd.setAttribute("aria-label", state.sound ? "Mute sounds" : "Turn sounds on"); }
  function setModeBtns() {
    Array.prototype.forEach.call(root.querySelectorAll(".ctw-mode"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-mode") === state.mode)); });
  }
  setSoundBtn(); setModeBtns(); setFoot();

  function scroll() { log.scrollTop = log.scrollHeight; }
  function add(html, who, cls) {
    var d = document.createElement("div");
    d.className = "ctw-msg " + (who === "me" ? "ctw-me" : "ctw-bot") + (cls ? " " + cls : "");
    d.innerHTML = html; log.appendChild(d); scroll(); persist(); return d;
  }
  function chips(list) {
    if (!list || !list.length) return;
    var d = document.createElement("div"); d.className = "ctw-chips";
    list.forEach(function (c) { var b = document.createElement("button"); b.type = "button"; b.className = "ctw-chip"; b.textContent = c; b.setAttribute("data-ct-ask", c); d.appendChild(b); });
    log.appendChild(d); scroll(); persist();
  }
  function persist() { sstore(KEY.log, log.innerHTML.slice(-60000)); }
  function typing() { var d = document.createElement("div"); d.className = "ctw-msg ctw-bot ctw-typing"; d.innerHTML = "<i></i><i></i><i></i>"; log.appendChild(d); scroll(); return d; }

  function greet() {
    if (!state.mode) {
      add("<p><b>Hi! I’m the CAIN-42 Teacher.</b> I can take you from zero to building with CAIN-42. How should I explain things?</p>" +
          '<div class="ctw-pick">' +
          '<button type="button" class="ctw-pickbtn" data-ct-pick="novice"><b>I’m new to this</b><span>Plain language, no jargon. What CAIN does and why it matters.</span></button>' +
          '<button type="button" class="ctw-pickbtn" data-ct-pick="engineer"><b>I’m an AI engineer</b><span>APIs, SDK, stages, fields and commands you can run.</span></button></div>', "bot");
    } else {
      add("<p>Welcome back. You're in <b>" + (state.mode === "novice" ? "Novice" : "AI engineer") + "</b> mode" +
          (state.lesson ? ", on lesson " + (state.lesson + 1) + " of the course" : "") + ". Ask me anything, or pick up the course.</p>", "bot");
      chips([state.lesson ? "Continue the course" : "Start the course", "What is CAIN-42?", "How do I install the SDK?", "How is CAIN different?"]);
    }
  }

  function pickMode(m) {
    state.mode = m; store(KEY.mode, m); setModeBtns(); play("mode");
    add(m === "novice"
      ? "<p>Great, I'll keep it simple. The fastest way to learn is the <b>course</b>: 14 short lessons with a quick question after each. Or just ask me anything.</p>"
      : "<p>Engineer mode on: exact endpoints, fields and commands. The <b>course</b> takes you from your first decision to production in 14 lessons; or ask about any API, stage or SDK call.</p>", "bot");
    chips(["Start the course", "What is CAIN-42?", "How do I install the SDK?", "What are the 17 stages?"]);
  }

  /* ---------------- course ---------------- */
  function lessonEntry(n) { return state.kb.entries.filter(function (e) { return e.kind === "lesson" && e.n === n; })[0]; }
  function showLesson(n) {
    var lessons = state.kb.lessons.length;
    if (n >= lessons) {
      add("<p><b>You've finished the CAIN-42 course.</b> You now know the decision chain, keys and agents, the SDK, approvals, trust, rules, MCPGate, evidence, the cluster and the production checklist.</p>" +
          "<p>Next: build something real with the <a href=\"/docs/quickstart\" target=\"_blank\" rel=\"noopener\">Quickstart</a>, or ask me about anything in the docs.</p>", "bot");
      state.lesson = 0; store(KEY.lesson, "0"); play("good"); return;
    }
    state.lesson = n; store(KEY.lesson, String(n));
    var e = lessonEntry(n), mode = state.mode || "novice";
    var pct = Math.round(((n + 1) / lessons) * 100);
    var html = '<span class="ctw-tag">Lesson ' + (n + 1) + " of " + lessons + "</span>" +
      '<div class="ctw-prog"><i class="ctw-w' + pct + '"></i></div>' +
      "<p><b>" + esc(e.title.replace(/^\d+\.\s*/, "")) + "</b></p>" + md(mode === "novice" ? e.novice : e.engineer);
    if (e.try && e.try.length && mode === "engineer") {
      html += "<p><b>Try it</b></p>" + md("```\n" + e.try.join("\n") + "\n```");
    }
    var q = e.quiz;
    html += '<div class="ctw-quiz" data-ct-quiz="' + n + '"><b>Check: ' + esc(q.q) + "</b>" +
      q.options.map(function (o, i) { return '<button type="button" class="ctw-opt" data-ct-opt="' + i + '">' + esc(o) + "</button>"; }).join("") +
      '<div class="ctw-why" hidden></div></div>';
    html += '<div class="ctw-src"><a href="' + esc(safeUrl(e.url)) + '" target="_blank" rel="noopener">Read the docs for this ↗</a></div>';
    var d = add(html, "bot", "ctw-lesson");
    var bar = d.querySelector(".ctw-prog i"); if (bar) bar.style.width = pct + "%";   // CSSOM, allowed under CSP
  }
  function answerQuiz(btn) {
    var box = btn.closest(".ctw-quiz"), n = parseInt(box.getAttribute("data-ct-quiz"), 10), e = lessonEntry(n);
    var pick = parseInt(btn.getAttribute("data-ct-opt"), 10), ok = pick === e.quiz.answer;
    Array.prototype.forEach.call(box.querySelectorAll(".ctw-opt"), function (b, i) {
      b.disabled = true; if (i === e.quiz.answer) b.classList.add("ok"); else if (b === btn) b.classList.add("no");
    });
    var why = box.querySelector(".ctw-why"); why.hidden = false;
    why.textContent = (ok ? "Correct. " : "Not quite. ") + e.quiz.why;
    play(ok ? "good" : "bad"); persist();
    chips([n + 1 < state.kb.lessons.length ? "Next lesson" : "Finish the course", "Repeat this lesson", "Ask a question"]);
  }

  /* ---------------- flow ---------------- */
  function ask(text) {
    text = String(text || "").trim(); if (!text) return;
    add("<p>" + esc(text) + "</p>", "me"); play("send");
    var low = text.toLowerCase();
    var t = typing(), started = Date.now();
    loadKB().then(function () {
      var delay = 0;   // answers show as soon as they are found (a simulated typing pause of up to 0.8 s was removed 2026-10-13)
      setTimeout(function () {
        t.remove();
        if (/^(start|continue|resume)( the)? course$/.test(low) || low === "start the course" || low === "continue the course") { showLesson(state.lesson || 0); play("recv"); return; }
        if (low === "next lesson" || low === "finish the course") { showLesson(state.lesson + 1); play("recv"); return; }
        if (low === "repeat this lesson") { showLesson(state.lesson); play("recv"); return; }
        if (low === "ask a question") { add("<p>Go ahead: type any question about CAIN-42 below.</p>", "bot"); input.focus(); play("recv"); return; }
        var local = answer(text);
        if (!state.ai || /only teach CAIN-42/.test(local.html)) {   // AI off, or plainly off-topic: answer locally
          add(local.html, "bot"); chips(local.chips); play("recv"); return;
        }
        var t2 = typing(), live = null, raf = 0, latest = "", finished = false;
        function paint() { raf = 0; if (finished) return; live.innerHTML = '<span class="ctw-tag">AI answer · writing…</span>' + md(latest); scroll(); }
        aiStream(text, function (soFar) {
          if (!live) { t2.remove(); live = add("", "bot"); }
          latest = soFar; if (!raf) raf = (window.requestAnimationFrame || setTimeout)(paint);
        }).then(function (b) {
          finished = true;
          if (!live) { t2.remove(); live = add("", "bot"); }
          live.innerHTML = aiHtml(b); persist(); scroll(); chips(local.chips); play("recv");
        }, function () {
          finished = true;
          if (live) { live.innerHTML = '<span class="ctw-tag">AI answer (interrupted)</span>' + md(latest); persist(); return; }
          aiAsk(text).then(function (b) {
            t2.remove(); add(aiHtml(b), "bot"); chips(local.chips); play("recv");
          }, function () {
            t2.remove(); add(local.html, "bot"); chips(local.chips); play("recv");
          });
        });
      }, delay);
    }).catch(function () {
      t.remove();
      add(md("I couldn't load my knowledge pack just now. The [official docs](" + DOCS_URL + ") have everything I know."), "bot");
    });
  }

  var FADE_AFTER_MS = 60000, fadeTimer = null;
  function armFade() {                            // (re)start the 60 s "not clicked" countdown
    clearTimeout(fadeTimer);
    fadeTimer = setTimeout(function () {
      if (!panel.hidden) return;                  // open right now: do not fade
      if (root.classList.contains("ctw-mini")) return;  // the corner circle stays available at all times
      root.classList.add("ctw-fading");           // fades out slowly via CSS
      setTimeout(function () { if (panel.hidden && root.classList.contains("ctw-fading")) root.hidden = true; }, 4200);
    }, FADE_AFTER_MS);
  }
  function disarmFade() { clearTimeout(fadeTimer); root.classList.remove("ctw-fading"); root.hidden = false; }
  function open() {
    disarmFade();
    launch.classList.remove("ctw-pulse"); sstore("cain-teacher-engaged", "1");
    panel.hidden = false; launch.setAttribute("aria-expanded", "true"); sstore(KEY.open, "1"); play("open");
    if (!log.childNodes.length) {
      var saved = sstore(KEY.log);
      if (saved) { log.innerHTML = saved; scroll(); } else greet();
    }
    loadKB().catch(function () {});
    aiStatus();
    setTimeout(function () { input.focus(); }, 60);
  }
  function close() { panel.hidden = true; launch.setAttribute("aria-expanded", "false"); sstore(KEY.open, "0"); play("close"); launch.focus(); }

  launch.addEventListener("click", function () { if (panel.hidden) open(); else close(); });
  root.querySelector(".ctw-x").addEventListener("click", close);
  snd.addEventListener("click", function () { state.sound = !state.sound; store(KEY.sound, state.sound ? "on" : "off"); setSoundBtn(); play("mode"); });
  root.querySelector(".ctw-modes").addEventListener("click", function (ev) {
    var b = ev.target.closest(".ctw-mode"); if (b) pickMode(b.getAttribute("data-mode"));
  });
  log.addEventListener("click", function (ev) {
    var t = ev.target, b;
    if ((b = t.closest("[data-ct-pick]"))) { pickMode(b.getAttribute("data-ct-pick")); return; }
    if ((b = t.closest("[data-ct-ask]"))) { ask(b.getAttribute("data-ct-ask")); return; }
    if ((b = t.closest("[data-ct-opt]")) && !b.disabled) { answerQuiz(b); return; }
    if ((b = t.closest("[data-ct-lesson]"))) { ev.preventDefault(); loadKB().then(function () { showLesson(parseInt(b.getAttribute("data-ct-lesson"), 10)); play("recv"); }); return; }
    if ((b = t.closest(".ctw-copy"))) {
      var code = b.parentNode.querySelector("code"); if (!code) return;
      var done = function () { b.textContent = "Copied"; play("tick"); setTimeout(function () { b.textContent = "Copy"; }, 1400); };
      if (navigator.clipboard) navigator.clipboard.writeText(code.textContent).then(done, function () {}); else done();
    }
  });
  form.addEventListener("submit", function (ev) { ev.preventDefault(); var v = input.value; input.value = ""; input.style.height = ""; ask(v); });
  input.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event("submit")); return; }
    if (ev.key.length === 1 && Math.random() < 0.35) play("tick");
  });
  input.addEventListener("input", function () { input.style.height = ""; input.style.height = Math.min(120, input.scrollHeight) + "px"; });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && !panel.hidden) close(); });

  // Homepages: the Teacher is a centrepiece. A larger launcher, and any element with
  // data-cain-teacher-open (e.g. a homepage button) opens it. The old "Become a CAIN-42
  // developer" teaser was removed on 2026-11-02; it no longer pops up on page load.
  var isHome = !!document.querySelector(".c42-top");
  document.addEventListener("click", function (ev) {
    var t = ev.target.closest && ev.target.closest("[data-cain-teacher-open]");
    if (t) { ev.preventDefault(); if (panel.hidden) open(); }
  });

  // Interactive docs (2026-10-13): on /docs/ pages, load the "Run this request" buttons and the guided try-it panel.
  // No ?v= on purpose: without one the file is revalidated (ETag), not cached as immutable, so updates reach browsers.
  if (/^\/docs\//.test(location.pathname) && !document.querySelector('script[src^="/cain-docs-try.js"]')) {
    var dt = document.createElement("script"); dt.src = "/cain-docs-try.js"; dt.defer = true; document.head.appendChild(dt);
  }
  function mount() {
    if (isHome) { root.classList.add("ctw-home"); launch.querySelector("b").textContent = "Learn CAIN-42 · free course"; }
    if (!sstore("cain-teacher-engaged")) launch.classList.add("ctw-pulse");   // glow until the first open this session
    document.body.appendChild(root);
    // On homepages the launcher collapses to a small circle in the corner 15 s after load. It stays a live link to the
    // Teacher at all times, so the inactivity fade is disarmed and the mini state is exempt from it.
    if (isHome) setTimeout(function () { root.classList.add("ctw-mini"); disarmFade(); }, 15000);
    // Not clicked within 60 s: fade the launcher away slowly (4 s), then remove it from the page.
    // Any click on it, any interaction with the widget, or opening the Teacher cancels the fade and
    // re-arms it, so an engaged visitor never loses it.
    armFade();
    root.addEventListener("pointerdown", disarmFade, { passive: true });
    input.addEventListener("keydown", disarmFade);
    if (sstore(KEY.open) === "1") { aiStatus(); panel.hidden = false; launch.setAttribute("aria-expanded", "true"); var saved = sstore(KEY.log); if (saved) { log.innerHTML = saved; scroll(); } else greet(); }
  }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);

  // For tests and the evidence page: the same retrieval the widget uses.
  window.CainTeacher = { ask: function (q, mode) { return loadKB().then(function () { var m = state.mode; state.mode = mode || m || "engineer"; var a = answer(q); state.mode = m; return a; }); } };
})();
