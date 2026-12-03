/* CAIN-42 Work Station: 20 paid verification challenges (2026-11-01).
   Reads /workstation-challenges.json (built by scripts/workstation/build_verification_challenges.py).
   Nothing is posted automatically: each button copies the post and opens Upwork or Fiverr so the
   operator pastes and publishes it by hand. Progress ticks are per-browser conveniences only. */
(function () {
  "use strict";

  var root = document.querySelector('[data-chx="root"]');
  if (!root) return;

  var KEY = "cain.challenges.progress.2026-11-01";
  var DATA = null;
  var filter = "all";

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {} }
  var progress = load();

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function icon(slug) {
    var i = el("i", "cws-chx-icon");
    i.style.setProperty("--icon", "url('/workstation-icons/" + slug + ".svg')");
    i.setAttribute("aria-hidden", "true");
    return i;
  }
  function toast(msg) {
    var t = document.querySelector('[data-cws="toast"]');
    if (!t) return;
    t.textContent = msg; t.classList.add("cws-show");
    clearTimeout(t._chx); t._chx = setTimeout(function () { t.classList.remove("cws-show"); }, 2600);
  }
  function copy(text, done) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      done();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }
  function platform(name) {
    var ps = (DATA && DATA.platforms) || [];
    for (var i = 0; i < ps.length; i++) if (ps[i].name === name) return ps[i];
    return null;
  }

  var STEPS = [["upwork", "Upwork posted"], ["fiverr", "Fiverr posted"], ["hired", "Reviewer hired"], ["report", "Report in"]];

  function counts() {
    var c = { upwork: 0, fiverr: 0, hired: 0, report: 0 };
    (DATA.items || []).forEach(function (it) {
      var p = progress[it.id] || {};
      STEPS.forEach(function (s) { if (p[s[0]]) c[s[0]]++; });
    });
    return c;
  }

  function renderHead() {
    var s = DATA.stats || {}, bp = s.by_price || {};
    var head = el("header", "cws-chx-head");
    var left = el("div");
    left.appendChild(el("p", "cws-chx-eyebrow", "FIRME AI CORPORATION // VERIFICATION DESK // " + (DATA.operator || "").toUpperCase()));
    left.appendChild(el("h3", "cws-chx-title", (s.count || 0) + " PAID VERIFICATION CHALLENGES"));
    left.appendChild(el("p", "cws-chx-sub",
      "Independent reviewers try to break the technology we sell, one product per post. Every post names the paid offer it backs. " +
      "A published report with a real name on it is evidence a buyer can check. These are reviews, not certifications."));
    head.appendChild(left);

    var plats = el("div", "cws-chx-plats");
    (DATA.platforms || []).forEach(function (p) {
      var a = el("a", "cws-chx-plat");
      a.href = p.url; a.target = "_blank"; a.rel = "noopener"; a.title = p.how;
      a.appendChild(icon(p.icon));
      a.appendChild(el("span", null, p.name));
      plats.appendChild(a);
    });
    head.appendChild(plats);
    root.appendChild(head);

    var c = counts();
    var kp = el("div", "cws-chx-kpis");
    [
      ["Challenges", s.count || 0],
      ["Sold / frontier", ((s.by_batch || {})["1"] || {}).count + " / " + ((s.by_batch || {})["2"] || {}).count],
      ["If all hired", "$" + Number(s.total_usd || 0).toLocaleString("en-US")],
      ["$300 / $200 / $100", (bp["300"] || 0) + " / " + (bp["200"] || 0) + " / " + (bp["100"] || 0)],
      ["Upwork posted", c.upwork + "/" + s.count],
      ["Fiverr posted", c.fiverr + "/" + s.count],
      ["Reports in", c.report + "/" + s.count]
    ].forEach(function (k) {
      var d = el("div", "cws-chx-kpi");
      d.appendChild(el("b", null, String(k[1])));
      d.appendChild(el("span", null, k[0]));
      kp.appendChild(d);
    });
    root.appendChild(kp);

    var how = el("div", "cws-chx-how");
    (DATA.platforms || []).forEach(function (p) {
      var row = el("p");
      row.appendChild(icon(p.icon));
      var b = el("b", null, p.name + ": "); row.appendChild(b);
      row.appendChild(document.createTextNode(p.how));
      how.appendChild(row);
    });
    root.appendChild(how);

    var tabs = el("div", "cws-tabs");
    [["all", "All " + (s.count || 0)], ["b1", "Batch 1 · sold products"], ["b2", "Batch 2 · bleeding edge"], ["300", "$300"], ["200", "$200"], ["100", "$100"], ["todo", "Not posted yet"]].forEach(function (t) {
      var b = el("button", "cws-tab", t[1]);
      b.type = "button"; b.setAttribute("aria-selected", filter === t[0] ? "true" : "false");
      b.addEventListener("click", function () { filter = t[0]; render(); });
      tabs.appendChild(b);
    });
    root.appendChild(tabs);
  }

  function card(it) {
    var p = progress[it.id] || {};
    var c = el("article", "cws-chx-card cws-chx-p" + it.price);
    var top = el("div", "cws-chx-top");
    top.appendChild(el("span", "cws-chx-n", "#" + it.n + (it.batch === 2 ? " · BLEEDING EDGE" : " · SOLD PRODUCT")));
    top.appendChild(el("span", "cws-chx-price", "$" + it.price));
    c.appendChild(top);
    c.appendChild(el("h4", "cws-chx-name", it.title));
    c.appendChild(el("p", "cws-chx-prod", it.product));
    var sells = el("p", "cws-chx-sells");
    sells.appendChild(el("b", null, "Backs: "));
    sells.appendChild(document.createTextNode(it.sells));
    c.appendChild(sells);
    if (it.attach) c.appendChild(el("p", "cws-chx-attach", "📎 Attach: 24-hours/" + it.attach));

    var acts = el("div", "cws-chx-acts");
    function postBtn(name, slug) {
      var b = el("button", "cws-chx-btn cws-chx-go");
      b.type = "button";
      b.appendChild(icon(slug));
      b.appendChild(el("span", null, "COPY + OPEN " + name.toUpperCase()));
      b.addEventListener("click", function () {
        var pl = platform(name);
        copy(it.post, function () { toast("Post #" + it.n + " copied. Paste it into " + name + "."); });
        if (pl) window.open(pl.url, "_blank", "noopener");
      });
      return b;
    }
    acts.appendChild(postBtn("Upwork", "upwork"));
    acts.appendChild(postBtn("Fiverr", "fiverr"));
    var cp = el("button", "cws-chx-btn", "COPY POST");
    cp.type = "button";
    cp.addEventListener("click", function () { copy(it.post, function () { toast("Post #" + it.n + " copied."); }); });
    acts.appendChild(cp);
    var tg = el("button", "cws-chx-btn", "READ POST");
    tg.type = "button";
    acts.appendChild(tg);
    c.appendChild(acts);

    var pre = el("pre", "cws-chx-post");
    pre.textContent = it.post;
    pre.hidden = true;
    tg.addEventListener("click", function () { pre.hidden = !pre.hidden; tg.textContent = pre.hidden ? "READ POST" : "HIDE POST"; });
    c.appendChild(pre);

    var st = el("div", "cws-chx-steps");
    STEPS.forEach(function (s) {
      var lab = el("label");
      var cb = el("input"); cb.type = "checkbox"; cb.checked = !!p[s[0]];
      cb.addEventListener("change", function () {
        progress[it.id] = progress[it.id] || {};
        progress[it.id][s[0]] = cb.checked;
        save(progress); render();
      });
      lab.appendChild(cb);
      lab.appendChild(document.createTextNode(" " + s[1]));
      st.appendChild(lab);
    });
    c.appendChild(st);
    return c;
  }

  function render() {
    root.textContent = "";
    renderHead();
    var grid = el("div", "cws-chx-grid");
    (DATA.items || []).filter(function (it) {
      if (filter === "all") return true;
      if (filter === "b1") return it.batch === 1;
      if (filter === "b2") return it.batch === 2;
      if (filter === "todo") { var p = progress[it.id] || {}; return !p.upwork && !p.fiverr; }
      return String(it.price) === filter;
    }).forEach(function (it) { grid.appendChild(card(it)); });
    root.appendChild(grid);
    root.appendChild(el("p", "cws-chx-honesty", DATA.rule +
      " Ticks are saved in this browser only. A report counts as evidence only when the reviewer's name and the report are published."));
  }

  fetch("/workstation-challenges.json", { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function (d) { DATA = d; render(); })
    .catch(function (e) { root.textContent = ""; root.appendChild(el("p", "cws-small", "Could not load the challenges (" + e.message + ").")); });
})();
