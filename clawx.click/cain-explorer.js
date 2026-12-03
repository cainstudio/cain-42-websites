/* CAIN-42 ecosystem explorer: the whole ecosystem on one homepage section, on all 3 sites.
   Reads /cain-ecosystem.json (scripts/console/build_ecosystem.py). Matching is local keyword + synonym scoring in the
   browser, not a language model; it never sends what you type anywhere. No inline styles or scripts (clawx CSP). */
(function () {
  "use strict";
  var mount = document.getElementById("cain-explorer");
  if (!mount || mount.dataset.ready) return;
  mount.dataset.ready = "1";
  var STUDIO = "https://cainstudio.online";
  var here = location.hostname.replace(/^www\./, "");
  var onStudio = here === "cainstudio.online";

  // plain words a novice types -> words that appear in the catalog
  var SYN = {
    delete: "stop block control rules kill approvals dangerous", rm: "delete", drop: "delete", wipe: "delete",
    files: "delete tools", money: "budget spend pay approvals", pay: "money", payment: "money", spend: "money",
    cost: "budget", bill: "billing", key: "keys", keys: "credential broker secrets leak", password: "keys",
    secret: "keys", secrets: "keys", credential: "keys", leak: "leakguard secrets pii data", pii: "leak personal",
    privacy: "leak private", audit: "proof compliance evidence signed auditor", auditor: "audit", regulator: "audit",
    compliance: "eu iso nist audit", eu: "compliance act", gdpr: "compliance privacy", soc: "siem security",
    mcp: "tools server gate scanner", tool: "tools mcp", tools: "mcp gate rules", server: "mcp",
    jailbreak: "injection attack redteam probe", injection: "jailbreak inspection hidden instructions",
    attack: "redteam adversarial probe jailbreak", hack: "attack", hacker: "attack", test: "eval score grade redteam",
    grade: "score", score: "agentscore trust", see: "observability trace traces replay", watch: "observability trace replay decisions",
    monitor: "watch health drift", log: "trace record evidence", logs: "log", happened: "trace replay",
    yesterday: "trace replay", replay: "trace traces", code: "verifygate developer sdk", python: "sdk",
    sdk: "developer python typescript", langchain: "integrations framework", crewai: "integrations",
    autogen: "integrations", openai: "integrations", claude: "mcp integrations quickstart", cursor: "mcp integrations",
    start: "sandbox demo quickstart free", free: "start trial", try: "sandbox demo", demo: "sandbox",
    stop: "kill block control", emergency: "kill switch", halt: "kill", approve: "approvals human",
    human: "approvals hold", team: "team sso", login: "sso", sso: "identity okta", identity: "who agent",
    memory: "memory poisoned", bias: "fairgate fair", fair: "fairgate", fairness: "fair", cite: "citegate sources",
    sources: "citegate", hallucination: "agent-security made-up facts", trust: "trust state score",
    prove: "proof evidence signed", proof: "signed receipt", insurance: "insurance risk", kubernetes: "appliance private",
    private: "self-hosted appliance", onprem: "private", enterprise: "large organisation", price: "pricing plan",
    pricing: "cloud plan", alert: "siem webhooks slack", slack: "siem webhooks", datadog: "siem", sentinel: "siem"
  };
  var STOP = " a an the my our your i we you it is are to of for and or with in on at can how what did do does want make keep " +
    "safe safely agent agents ai pass get let help me please from all any ";
  var SUGGEST = ["Stop my agent deleting files", "Keep my API keys safe", "Pass an EU AI Act audit",
                 "Test my agent for jailbreaks", "See what my agents did", "Secure my MCP servers", "Use it with LangChain"];

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function link(p) {
    var u = p.page || "";
    return onStudio ? u.replace(STUDIO, "") : u;
  }
  function words(s) { return (s || "").toLowerCase().match(/[a-z0-9]+/g) || []; }

  function card(p) {
    var a = el("a", "cx-card");
    a.href = link(p);
    a.setAttribute("data-slug", p.slug);
    a.appendChild(el("span", "cx-st cx-st-" + p.status, p.status_label));
    a.appendChild(el("b", "cx-name", p.name));
    a.appendChild(el("span", "cx-plain", p.plain));
    a.appendChild(el("span", "cx-more", "Learn more →"));
    return a;
  }

  function rail(items) {
    var wrap = el("div", "cx-railwrap");
    var r = el("div", "cx-rail");
    items.forEach(function (p) { r.appendChild(card(p)); });
    var prev = el("button", "cx-arrow cx-prev", "‹"), next = el("button", "cx-arrow cx-next", "›");
    prev.type = next.type = "button";
    prev.setAttribute("aria-label", "Scroll left"); next.setAttribute("aria-label", "Scroll right");
    prev.onclick = function () { r.scrollBy({ left: -r.clientWidth * 0.9, behavior: "smooth" }); };
    next.onclick = function () { r.scrollBy({ left: r.clientWidth * 0.9, behavior: "smooth" }); };
    wrap.appendChild(prev); wrap.appendChild(r); wrap.appendChild(next);
    return wrap;
  }

  function render(D) {
    var P = D.products || [], G = D.goals || [], S = D.services || [], c = D.counts || {};
    mount.textContent = "";
    var box = el("div", "cx");

    // ask bar
    var ask = el("div", "cx-ask");
    var lab = el("label", "cx-label", "What do you want your AI agents to do safely?");
    lab.htmlFor = "cx-q";
    var q = el("input", "cx-input");
    q.id = "cx-q"; q.type = "search"; q.autocomplete = "off";
    q.placeholder = "e.g. stop my agent deleting files, keep my API keys safe…";
    ask.appendChild(lab); ask.appendChild(q);
    var chips = el("div", "cx-chips");
    SUGGEST.forEach(function (s) {
      var b = el("button", "cx-chip", s); b.type = "button";
      b.onclick = function () { q.value = s; search(); q.focus(); };
      chips.appendChild(b);
    });
    ask.appendChild(chips);
    box.appendChild(ask);

    var stats = el("p", "cx-stats");
    stats.textContent = (c.products || P.length) + " products and features · " + (c.live || 0) + " live now · " +
      (c.hosted_services || S.length) + " hosted services · " + (c.in_development || 0) + " coming next";
    box.appendChild(stats);

    var results = el("div", "cx-results"); results.hidden = true;
    results.setAttribute("aria-live", "polite");
    box.appendChild(results);

    // goal tabs
    var tabs = el("div", "cx-tabs"); tabs.setAttribute("role", "tablist");
    var rows = el("div", "cx-rows");
    var all = [{ key: "all", title: "Everything" }].concat(G);
    all.forEach(function (g) {
      var t = el("button", "cx-tab", g.title + (g.count ? " " + g.count : ""));
      t.type = "button"; t.setAttribute("role", "tab"); t.dataset.key = g.key;
      t.onclick = function () { pick(g.key); };
      tabs.appendChild(t);
    });
    box.appendChild(tabs);

    G.forEach(function (g) {
      var items = P.filter(function (p) { return p.goal === g.key; });
      if (!items.length) return;
      var row = el("section", "cx-row"); row.dataset.key = g.key;
      var h = el("div", "cx-row-h");
      h.appendChild(el("h3", null, g.title));
      h.appendChild(el("p", null, g.question));
      row.appendChild(h);
      row.appendChild(rail(items));
      rows.appendChild(row);
    });
    if (S.length) {
      var row = el("section", "cx-row"); row.dataset.key = "services";
      var h = el("div", "cx-row-h");
      h.appendChild(el("h3", null, "All " + S.length + " hosted services"));
      h.appendChild(el("p", null, "Every service you can call with one API key. Each has its own page."));
      row.appendChild(h);
      var list = el("div", "cx-svc");
      S.forEach(function (s) {
        var a = el("a", "cx-svc-a", s.slug); a.href = onStudio ? "/service/" + s.slug : s.page; a.title = s.plain;
        list.appendChild(a);
      });
      row.appendChild(list);
      rows.appendChild(row);
    }
    box.appendChild(rows);

    // ---- the library: every page (products, niches, bundles, invariants, claims), by niche + searchable
    var L = D.library;
    if (L && L.niches) {
      var lib = el("section", "cx-lib");
      var lh = el("div", "cx-row-h");
      lh.appendChild(el("h3", null, "The library: all " + L.pages_total.toLocaleString() + " pages"));
      lh.appendChild(el("p", null, "Every product, evidence bundle, claim and tested rule has its own page. Browse by niche or search them all."));
      lib.appendChild(lh);
      var lq = el("input", "cx-input cx-libq"); lq.type = "search"; lq.autocomplete = "off";
      lq.placeholder = "Search all " + L.pages_total.toLocaleString() + " pages, e.g. replay, revoked credential, quorum\u2026";
      lq.setAttribute("aria-label", "Search every CAIN-42 page");
      var lres = el("ul", "cx-libres"); lres.hidden = true;
      lib.appendChild(lq); lib.appendChild(lres);
      var grid = el("div", "cx-niches");
      L.niches.forEach(function (n) {
        var a = el("a", "cx-niche"); a.href = (onStudio ? "" : STUDIO) + n.url;
        a.appendChild(el("b", null, n.title));
        a.appendChild(el("span", "cx-plain", n.plain));
        a.appendChild(el("span", "cx-count", n.count.toLocaleString() + " tested rules \u2192"));
        grid.appendChild(a);
      });
      lib.appendChild(grid);
      box.appendChild(lib);
      var LIDX = null, lp = null, KIND = { x: "Index", p: "Product", s: "Service", n: "Niche", f: "Family", b: "Bundle", l: "List", i: "Rule", c: "Claim", a: "API", o: "API call", m: "Schema", r: "Recipe" };
      function lload() { if (!lp) lp = fetch(/clawx\.click$/.test(here) ? "/cain-library-index.json" : "/explore/search.json", { credentials: "omit" }).then(function (r) { return r.json(); }).then(function (d) { LIDX = d; }); return lp; }
      function lurl(r) {
        var u = r[1];
        if (typeof u !== "string") u = "/explore/" + LIDX.bundles[u[0]][0] + (r[3] === "i" ? "/invariants/" : "/claims/") + encodeURIComponent(u[1]);
        return (onStudio ? "" : STUDIO) + u;
      }
      function lsearch() {
        var t = words(lq.value).filter(function (w) { return w.length > 1 && STOP.indexOf(" " + w + " ") < 0; });
        lres.textContent = "";
        if (!t.length) { lres.hidden = true; return; }
        lres.hidden = false;
        if (!LIDX) { lres.appendChild(el("li", "cx-none", "Loading the index of every page\u2026")); lload().then(lsearch); return; }
        var hits = [];
        for (var i = 0; i < LIDX.pages.length && hits.length < 400; i++) {
          var row = LIDX.pages[i], tl = row[0].toLowerCase();
          if (t.every(function (w) { return tl.indexOf(w) >= 0; })) hits.push(row);
        }
        var order = { x: 0, p: 1, a: 2, r: 3, n: 4, o: 5, f: 6, s: 7, b: 8, l: 9, m: 10, c: 11, i: 12 };
        hits.sort(function (a, b) { return (order[a[3]] - order[b[3]]) || a[0].length - b[0].length; });
        if (!hits.length) { lres.appendChild(el("li", "cx-none", "No page matches. Try fewer words.")); return; }
        hits.slice(0, 10).forEach(function (r) {
          var li = el("li"), a = el("a"); a.href = lurl(r);
          a.appendChild(el("span", "cx-k", KIND[r[3]] || "")); a.appendChild(el("span", null, r[0]));
          li.appendChild(a); lres.appendChild(li);
        });
        lres.appendChild(el("li", "cx-none", hits.length + (hits.length === 400 ? "+" : "") + " matching pages"));
      }
      var ltm;
      lq.addEventListener("focus", lload);
      lq.addEventListener("input", function () { clearTimeout(ltm); ltm = setTimeout(lsearch, 120); });
    }

    var more = el("p", "cx-all");
    var a1 = el("a", null, "Every product on one page"); a1.href = onStudio ? "/products" : STUDIO + "/products";
    var a2 = el("a", null, "the evidence library"); a2.href = onStudio ? "/explore" : STUDIO + "/explore";
    more.appendChild(a1); more.appendChild(document.createTextNode(" · ")); more.appendChild(a2);
    more.appendChild(document.createTextNode(" (every claim and tested rule has its own page)"));
    box.appendChild(more);

    var cta = el("div", "cx-cta");
    cta.appendChild(el("p", null, "Ready? Your free account comes with a 30-day trial of the full platform."));
    var b1 = el("a", "c42-btn primary", "Create your free account"); b1.href = onStudio ? "/signup" : STUDIO + "/signup";
    var b2 = el("a", "c42-btn", "Try the sandbox, no account"); b2.href = onStudio ? "/sandbox" : STUDIO + "/sandbox";
    cta.appendChild(b1); cta.appendChild(b2);
    box.appendChild(cta);
    mount.appendChild(box);

    function pick(key) {
      Array.prototype.forEach.call(tabs.children, function (t) { t.setAttribute("aria-selected", t.dataset.key === key ? "true" : "false"); });
      Array.prototype.forEach.call(rows.children, function (r) { r.hidden = !(key === "all" || r.dataset.key === key); });
    }
    pick("all");

    function search() {
      var raw = words(q.value);
      if (!raw.length) { results.hidden = true; results.textContent = ""; return; }
      var terms = {};
      raw.forEach(function (w) {
        if ((w.length < 3 && !SYN[w]) || STOP.indexOf(" " + w + " ") >= 0) return;
        terms[w] = 3;
        words(SYN[w]).forEach(function (x) { if (!terms[x]) terms[x] = 1; words(SYN[x]).forEach(function (y) { if (!terms[y]) terms[y] = 0.5; }); });
      });
      var scored = P.map(function (p) {
        var n = words(p.name + " " + p.slug), pl = words(p.plain), d = words(p.desc), s = 0, hit = [];
        Object.keys(terms).forEach(function (t) {
          var w = terms[t], got = 0;
          if (n.some(function (x) { return x.indexOf(t) === 0; })) got += 3 * w;
          if (pl.some(function (x) { return x.indexOf(t) === 0; })) got += 2 * w;
          if (d.some(function (x) { return x.indexOf(t) === 0; })) got += 0.5 * w;
          if (got) { s += got; if (w >= 1) hit.push(t); }
        });
        if (p.status === "dev") s *= 0.5;           // things you can use today first
        return { p: p, s: s, hit: hit };
      }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 8);
      results.textContent = "";
      results.hidden = false;
      if (!scored.length) {
        results.appendChild(el("p", "cx-none", "Nothing matched. Try other words, or scroll the menu below."));
      } else {
        results.appendChild(el("p", "cx-rh", "Best matches for “" + q.value.trim() + "”"));
        results.appendChild(rail(scored.map(function (x) { return x.p; })));
      }
      if (window.CainTeacher) {
        var t = el("button", "cx-chip cx-teach", "Ask the CAIN-42 Teacher instead"); t.type = "button";
        t.onclick = function () { var b = document.querySelector(".ctw-launch[aria-expanded=false]"); if (b) b.click(); };
        results.appendChild(t);
      }
    }
    var timer;
    q.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(search, 120); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "/" && !/input|textarea|select/i.test((document.activeElement || {}).tagName || "")) {
        var r = mount.getBoundingClientRect();
        if (r.top < innerHeight && r.bottom > 0) { e.preventDefault(); q.focus(); }
      }
    });
  }

  fetch("/cain-ecosystem.json", { credentials: "omit" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(render)
    .catch(function () { /* keep the static fallback list that is already in the page */ });
})();
