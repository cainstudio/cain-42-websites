/* One live console for every service in the homepage's "All 105" list (#products).
   Each run is a real call through /api/v1/catalog-demo/{slug}/run to the running service; nothing is simulated
   here, and a service that is down or refuses is shown as exactly that. */
(function () {
  "use strict";
  var API = "/api/v1/catalog-demo";
  // Service pages live on cainstudio.online; mcpgate.online and clawx.click link there.
  var HOME = /(^|\.)cainstudio\.online$|^localhost$|^127\./.test(location.hostname) ? "" : "https://cainstudio.online";
  var SVC = 'a[href*="/service/"]';
  function slugOf(a) { var m = /\/service\/([a-z0-9-]+)\/?$/.exec(a.getAttribute("href") || ""); return m && m[1]; }
  var sec = document.getElementById("products");
  if (!sec || sec.querySelector(".cd")) return;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function pretty(v) {
    if (v == null) return "";
    if (typeof v === "string") return v;
    try { return JSON.stringify(v, null, 2); } catch (e) { return String(v); }
  }

  // Categories come from the list already on the page (h3 + the links after it).
  var cats = [], catOf = {};
  sec.querySelectorAll("h3").forEach(function (h) {
    if (!/\(\d+\)\s*$/.test(h.textContent)) return;   // category headings read "Evidence (7)"; product cards don't
    var p = h.nextElementSibling, slugs = [];
    while (p && p.tagName !== "H3") {
      p.querySelectorAll(SVC).forEach(function (a) {
        var s = slugOf(a);
        if (s && !catOf[s]) { catOf[s] = h.textContent.replace(/\s*\(\d+\)\s*$/, ""); slugs.push(s); }
      });
      p = p.nextElementSibling;
    }
    if (slugs.length) cats.push({ name: catOf[slugs[0]], slugs: slugs });
  });

  var root = el("div", "cd");
  root.setAttribute("aria-label", "Run any catalog service live");
  var left = el("div", "cd-pane"), right = el("div", "cd-pane");
  var head = el("div", "cd-head");
  head.appendChild(el("b", null, "Run any service live"));
  var count = el("span", "cd-count", "loading…");
  head.appendChild(count);
  var search = el("input", "cd-search");
  search.type = "search";
  search.placeholder = "Search services (e.g. redact, budget, Z3, contract)";
  search.setAttribute("aria-label", "Search services");
  var list = el("div", "cd-list");
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", "Services");
  left.appendChild(head); left.appendChild(search); left.appendChild(list);

  var title = el("p", "cd-title", "Pick a service");
  var calls = el("div", "cd-calls", "Every run makes real calls to the running service and shows its unedited replies.");
  var label = el("label", "cd-label"); label.hidden = true;
  var input = el("textarea", "cd-input"); input.hidden = true;
  label.htmlFor = input.id = "cd-input";
  var row = el("div", "cd-row");
  var run = el("button", "cd-run", "Run live"); run.type = "button"; run.disabled = true;
  var page = el("a", "cd-link", "API page"); page.hidden = true;
  var slow = el("span", "cd-slow"); slow.hidden = true;
  row.appendChild(run); row.appendChild(page); row.appendChild(slow);
  var out = el("div", "cd-out");
  out.setAttribute("aria-live", "polite");
  var note = el("p", "cd-note", "Runs use a shared public demo identity, so please don't type anything private. "
    + "Limits: 120 runs per hour per visitor; services that use a language model, 10.");
  right.appendChild(title); right.appendChild(calls); right.appendChild(label); right.appendChild(input);
  right.appendChild(row); right.appendChild(out); right.appendChild(note);
  root.appendChild(left); root.appendChild(right);

  var anchor = sec.querySelector(".c42-sub") || sec.querySelector("h2");
  if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(root, anchor.nextSibling);
  else sec.insertBefore(root, sec.firstChild);

  var demos = {}, current = null, items = {};

  function select(slug, focusRun) {
    var d = demos[slug];
    if (!d) return;
    current = slug;
    Object.keys(items).forEach(function (s) { items[s].setAttribute("aria-selected", s === slug ? "true" : "false"); });
    title.textContent = slug + ": " + d.title;
    calls.textContent = d.calls.join("  →  ");
    if (d.input) {
      label.hidden = input.hidden = false;
      label.textContent = d.input.label;
      input.value = d.input.default;
    } else {
      label.hidden = input.hidden = true;
      input.value = "";
    }
    slow.hidden = !d.slow;
    slow.textContent = d.slow ? "Uses a small CPU language model: can take a minute, and may time out under load." : "";
    page.hidden = false;
    page.href = HOME + "/service/" + slug;
    run.disabled = false;
    out.textContent = "";
    if (focusRun) run.focus();
  }

  function renderList() {
    var q = search.value.trim().toLowerCase();
    list.textContent = "";
    var shown = 0;
    cats.forEach(function (c) {
      var hits = c.slugs.filter(function (s) {
        var d = demos[s];
        return d && (!q || s.indexOf(q) >= 0 || d.title.toLowerCase().indexOf(q) >= 0 || c.name.toLowerCase().indexOf(q) >= 0);
      });
      if (!hits.length) return;
      list.appendChild(el("div", "cd-cat", c.name));
      hits.forEach(function (s) {
        var b = items[s];
        list.appendChild(b);
        shown++;
      });
    });
    count.textContent = shown + " of " + Object.keys(demos).length;
  }

  function chip(status) {
    if (status === "ok") return el("span", "cd-chip cd-ok", "LIVE: the service answered");
    if (status === "refused") return el("span", "cd-chip cd-no", "LIVE: the service answered, and said no");
    return el("span", "cd-chip cd-err", "ERROR: see the step below");
  }

  function render(res) {
    out.textContent = "";
    var top = el("div", "cd-row");
    top.appendChild(chip(res.status));
    top.appendChild(el("span", "cd-sum", res.steps.length + " real call" + (res.steps.length === 1 ? "" : "s")
      + " in " + res.total_ms + " ms"));
    out.appendChild(top);
    // The step that decides (a reply with a decision or verdict) is shown up front, not left in a closed box.
    var decisive = -1;
    res.steps.forEach(function (s, i) {
      var r = s.reply;
      if (decisive < 0 && r && typeof r === "object" && typeof (r.decision || r.verdict) === "string") decisive = i;
    });
    if (decisive >= 0) {
      var dr = res.steps[decisive].reply;
      out.appendChild(el("div", "cd-sum", "Decision: " + (dr.decision || dr.verdict)
        + (typeof dr.reason === "string" ? " — " + dr.reason : "")));
    }
    res.steps.forEach(function (s, i) {
      var cls = "cd-step" + (s.status == null || s.status >= 500 ? " cd-s5" : s.status >= 400 ? " cd-s4" : "");
      var box = el("div", cls);
      var h = el("div", "cd-step-h");
      h.appendChild(el("b", null, s.status == null ? "—" : String(s.status)));
      h.appendChild(el("span", null, s.call));
      if (s.ms != null) h.appendChild(el("small", null, s.ms + " ms"));
      box.appendChild(h);
      if (s.error) box.appendChild(el("div", "cd-sum", s.error));
      if (s.reply !== undefined) {
        var det = el("details");
        if (i === res.steps.length - 1 || i === decisive) det.open = true;
        det.appendChild(el("summary", null, "Reply"));
        det.appendChild(el("pre", "cd-pre", pretty(s.reply)));
        box.appendChild(det);
      }
      if (s.request != null) {
        var rq = el("details");
        rq.appendChild(el("summary", null, "Request"));
        rq.appendChild(el("pre", "cd-pre", pretty(s.request)));
        box.appendChild(rq);
      }
      out.appendChild(box);
    });
  }

  run.addEventListener("click", function () {
    if (!current) return;
    var slug = current;
    run.disabled = true;
    run.textContent = "Running…";
    out.textContent = "";
    out.appendChild(el("div", "cd-sum", "Calling " + slug + "…"));
    var body = demos[slug].input ? { input: input.value } : {};
    fetch(API + "/" + encodeURIComponent(slug) + "/run", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; },
                           function () { return { ok: false, status: r.status, j: null }; });
    }).then(function (r) {
      if (slug !== current) return;
      if (r.ok && r.j && r.j.steps) { render(r.j); return; }
      out.textContent = "";
      var d = r.j && r.j.detail;
      var msg = typeof d === "string" ? d : d && (d.detail || d.error) ? (d.detail || d.error) : "HTTP " + r.status;
      out.appendChild(chip("failed"));
      out.appendChild(el("div", "cd-sum", msg));
    }).catch(function () {
      if (slug !== current) return;
      out.textContent = "";
      out.appendChild(chip("failed"));
      out.appendChild(el("div", "cd-sum", "The request did not reach the server."));
    }).then(function () {
      run.disabled = false;
      run.textContent = "Run live";
    });
  });

  search.addEventListener("input", renderList);

  fetch(API + "/list").then(function (r) { return r.json(); }).then(function (j) {
    j.demos.forEach(function (d) { demos[d.slug] = d; });
    // Services in the list that have no category heading still get a place in the picker.
    var orphans = Object.keys(demos).filter(function (s) { return !catOf[s]; });
    if (orphans.length) cats.push({ name: "More", slugs: orphans });
    Object.keys(demos).forEach(function (s) {
      var b = el("button", "cd-item");
      b.type = "button";
      b.setAttribute("role", "option");
      b.setAttribute("aria-selected", "false");
      b.appendChild(el("code", null, s));
      b.appendChild(el("span", null, demos[s].title));
      b.addEventListener("click", function () { select(s, true); });
      items[s] = b;
    });
    renderList();
    // A small run button next to each service link in the list below.
    sec.querySelectorAll(SVC).forEach(function (a) {
      var s = slugOf(a);
      if (!s || !demos[s] || (a.nextSibling && a.nextSibling.className === "cd-play")) return;
      var p = el("button", "cd-play", "▶");
      p.type = "button";
      p.title = "Run " + s + " live";
      p.setAttribute("aria-label", "Run " + s + " live");
      p.addEventListener("click", function () {
        select(s, true);
        root.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      a.parentNode.insertBefore(p, a.nextSibling);
    });
    var m = /[#&]run=([a-z0-9-]+)/.exec(location.hash);
    var first = m && demos[m[1]] ? m[1] : (demos["pii-redactor"] ? "pii-redactor" : Object.keys(demos)[0]);
    select(first, false);
    if (m && demos[m[1]]) root.scrollIntoView({ block: "start" });   // a shared #run= link lands on the console
  }).catch(function () {
    count.textContent = "unavailable";
    title.textContent = "The live console could not load the service list.";
  });
})();
