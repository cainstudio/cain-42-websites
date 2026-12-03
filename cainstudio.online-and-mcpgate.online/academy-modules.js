/* CAIN Academy: 500 learning modules wall (standalone, does not touch the floating bubbles). */
(function () {
  "use strict";
  if (window.__cainModules) return;
  window.__cainModules = 1;
  var DATA = null, loading = false, wall = null, filter = "all", liveOnly = false;
  var KEY = "cain-academy-modules-v1", P = {};
  try { P = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { P = {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} }
  function el(t, a, kids) {
    var e = document.createElement(t); a = a || {};
    for (var k in a) { if (k === "text") e.textContent = a[k]; else if (k === "html") e.innerHTML = a[k]; else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), a[k]); else if (a[k] != null) e.setAttribute(k, a[k]); }
    kids = Array.prototype.slice.call(arguments, 2);
    kids.forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  var css = document.createElement("style");
  css.textContent = ".cam-btn{position:fixed;left:8px;bottom:8px;z-index:9991;background:#0a0306;color:#ff9aa2;border:1px solid #ff2a3d;border-radius:6px;padding:4px 6px;font:800 7px/1.2 ui-monospace,Menlo,monospace;cursor:pointer;box-shadow:0 0 7px rgba(255,42,61,.5)}" +
    ".cam-wall{position:fixed;inset:0;z-index:10001;background:rgba(4,7,14,.96);color:#eef1f8;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;padding:18px}" +
    ".cam-head{display:flex;gap:12px;align-items:center}.cam-head h3{flex:1;margin:0;font-size:24px}.cam-x{border:1px solid #3a2430;background:#150a10;color:#fff;border-radius:8px;padding:8px 12px;cursor:pointer}" +
    ".cam-bar{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.cam-search{flex:1;min-width:220px;background:#040711;border:1px solid #2b3760;color:#fff;border-radius:8px;padding:9px 12px}" +
    ".cam-chip{border:1px solid #2b3760;background:#0d1328;color:#b4bdd6;border-radius:999px;padding:6px 10px;font:700 11px ui-monospace,monospace;cursor:pointer}.cam-chip.on{background:#22d3ee;color:#04121a}" +
    ".cam-grid{flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px;align-content:start}" +
    ".cam-card{text-align:left;background:#0d1328;border:1px solid #1a2342;border-radius:10px;padding:10px;color:#eef1f8;cursor:pointer}.cam-card:hover{border-color:#22d3ee}.cam-card b{display:block;font-size:13px}.cam-card small{color:#8b95b2;font-size:10.5px}.cam-card i{font-style:normal;color:#3fb68b;font-size:10.5px}" +
    ".cam-modal{position:fixed;inset:5% 10%;z-index:10002;background:#060a17;border:1px solid #ff2a3d;border-radius:14px;padding:18px;overflow:auto;color:#eef1f8;font-family:Inter,system-ui,sans-serif}" +
    ".cam-modal h4{margin:0 0 6px}.cam-modal p{line-height:1.5}.cam-q{margin:12px 0;padding:10px;border:1px solid #1a2342;border-radius:8px}.cam-opt{display:block;width:100%;text-align:left;margin:4px 0;padding:7px 9px;background:#0d1328;border:1px solid #2b3760;color:#eef1f8;border-radius:6px;cursor:pointer}.cam-opt.ok{border-color:#3fb68b}.cam-opt.no{border-color:#ff4d5e}";
  document.head.appendChild(css);

  function passed(id) { return !!(P[id] && P[id].pass); }
  function count() { return DATA ? DATA.lessons.filter(function (l) { return passed(l.id); }).length : 0; }
  function load(cb) {
    if (DATA) return cb();
    if (loading) return setTimeout(function () { load(cb); }, 150);
    loading = true;
    var s = document.createElement("script"); s.src = "/academy-500.js?v=2";
    s.onload = function () { DATA = window.CAIN_ACADEMY_EVOLUTION; loading = false; cb(); };
    s.onerror = function () { loading = false; alert("The 500 modules could not load right now."); };
    document.head.appendChild(s);
  }
  function openModule(L) {
    var m = el("div", { class: "cam-modal" });
    var close = el("button", { class: "cam-x", text: "✕ Close", onclick: function () { m.remove(); } });
    m.appendChild(el("div", { class: "cam-head" }, el("h4", { text: L.title }), close));
    m.appendChild(el("p", { text: L.plain }));
    m.appendChild(el("p", { text: "Status: " + (L.status || "—") + " · Track: " + L.track }));
    if (L.link) m.appendChild(el("p", {}, el("a", { href: L.link, target: "_blank", rel: "noopener", text: "Open the published page ↗", style: "color:#22d3ee" })));
    var score = 0, answered = 0;
    L.q.forEach(function (q, i) {
      var box = el("div", { class: "cam-q" });
      if (q[0] === "mc") {
        box.appendChild(el("b", { text: (i + 1) + ". " + q[1] }));
        q[2].forEach(function (opt, k) { box.appendChild(el("button", { class: "cam-opt", type: "button", text: opt, onclick: function (ev) { var right = k === q[3]; ev.target.classList.add(right ? "ok" : "no"); if (right) score++; answered++; if (answered === 3) finish(); } })); });
      } else if (q[0] === "tf") {
        box.appendChild(el("b", { text: (i + 1) + ". True or false: " + q[1] }));
        [["TRUE", true], ["FALSE", false]].forEach(function (o) { box.appendChild(el("button", { class: "cam-opt", type: "button", text: o[0], onclick: function (ev) { var right = o[1] === q[2]; ev.target.classList.add(right ? "ok" : "no"); if (right) score++; answered++; if (answered === 3) finish(); } })); });
      } else {
        box.appendChild(el("b", { text: (i + 1) + ". " + q[1] }));
        box.appendChild(el("p", { text: "Correct order: " + q[2].join(" → ") }));
        answered++;
      }
      m.appendChild(box);
    });
    function finish() {
      P[L.id] = { pass: score === L.q.length }; save();
      m.appendChild(el("p", { text: score === L.q.length ? "✓ Module complete." : "Best score: " + score + "/" + L.q.length, style: "color:#3fb68b" }));
      refresh();
    }
    document.body.appendChild(m);
  }
  function refresh() {
    if (!wall) return;
    wall.querySelector("[data-count]").textContent = count() + " of " + DATA.lessons.length + " complete";
    var term = wall.querySelector(".cam-search").value.toLowerCase(), grid = wall.querySelector(".cam-grid");
    grid.textContent = "";
    DATA.lessons.forEach(function (L, i) {
      if (filter !== "all" && L.track !== filter) return;
      if (liveOnly && !L.live_ok) return;
      if (term && (L.title + " " + L.plain + " " + (L.tag || "")).toLowerCase().indexOf(term) < 0) return;
      grid.appendChild(el("button", { class: "cam-card", type: "button", onclick: function () { openModule(L); } },
        el("small", { text: "#" + (i + 1) + " · " + L.track }), el("b", { text: L.title }), el("small", { text: L.tag || "" }), el("i", { text: passed(L.id) ? "✓ complete" : "not started" })));
    });
  }
  function openWall() {
    load(function () {
      if (!DATA || !DATA.lessons) return;
      if (wall) { wall.remove(); wall = null; return; }
      wall = el("div", { class: "cam-wall" });
      var head = el("div", { class: "cam-head" }, el("h3", { text: "CAIN Academy · 500 learning modules" }), el("span", { "data-count": "count" }), el("button", { class: "cam-x", text: "✕ Close", onclick: function () { wall.remove(); wall = null; } }));
      var search = el("input", { class: "cam-search", type: "search", placeholder: "Search 500 modules…" });
      var chips = el("div", { class: "cam-bar" });
      [["all", "All 500"], ["products", "Products"], ["services", "Services"], ["agentic75", "Agentic 75"], ["doctrine", "Doctrine"]].forEach(function (c) {
        var b = el("button", { class: "cam-chip" + (c[0] === "all" ? " on" : ""), type: "button", text: c[1], onclick: function () { filter = c[0]; Array.prototype.forEach.call(chips.children, function (x) { x.classList.remove("on"); }); b.classList.add("on"); refresh(); } });
        chips.appendChild(b);
      });
      var live = el("button", { class: "cam-chip", type: "button", text: "● Live now", onclick: function () { liveOnly = !liveOnly; live.classList.toggle("on", liveOnly); refresh(); } });
      chips.appendChild(live);
      wall.appendChild(head); wall.appendChild(el("div", { class: "cam-bar" }, search, chips));
      wall.appendChild(el("div", { class: "cam-grid" }));
      document.body.appendChild(wall);
      search.addEventListener("input", refresh);
      refresh();
    });
  }
  function boot() {
    var b = el("button", { class: "cam-btn", type: "button", text: "🧬 500 learning modules", onclick: openWall });
    document.body.appendChild(b);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  window.cainModules = { open: openWall, count: count };
})();
