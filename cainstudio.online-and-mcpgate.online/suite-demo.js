/* Live explorer for the CAIN Studio Suite: the products imported from the San Jose node.
   The list is /suite/catalog.json (only products that passed the sandboxed start-up probe). Every run is a real
   request through /suite/{product}/{path} to that product, started on demand in its own sandbox on our host; the
   request form is built from the product's own live OpenAPI document. Nothing here is simulated: a product that
   fails or refuses is shown failing or refusing. */
(function () {
  "use strict";
  var sec = document.getElementById("studio-suite");
  if (!sec || sec.querySelector(".ss")) return;
  // The suite route is served by the cainstudio.online gateway; other sites call it there.
  var BASE = /(^|\.)cainstudio\.online$|^localhost$|^127\./.test(location.hostname) ? "" : "https://cainstudio.online";
  var mount = sec.querySelector("[data-suite-mount]") || sec.querySelector(".c42-wrap") || sec;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function pretty(text) {
    try { return JSON.stringify(JSON.parse(text), null, 2); } catch (e) { return text; }
  }

  // ---- request samples from the product's own OpenAPI schemas ----
  function resolve(doc, s) {
    var seen = 0;
    while (s && s.$ref && seen++ < 20) {
      var parts = s.$ref.replace(/^#\//, "").split("/"), cur = doc;
      for (var i = 0; i < parts.length && cur; i++) cur = cur[parts[i].replace(/~1/g, "/").replace(/~0/g, "~")];
      s = cur;
    }
    return s || {};
  }
  function sample(doc, s, depth) {
    s = resolve(doc, s);
    if (depth > 6) return null;
    if (s.example !== undefined) return s.example;
    if (Array.isArray(s.examples) && s.examples.length) return s.examples[0];
    if (s["default"] !== undefined) return s["default"];
    if (s["const"] !== undefined) return s["const"];
    if (Array.isArray(s["enum"]) && s["enum"].length) return s["enum"][0];
    if (s.allOf) {
      var merged = {};
      s.allOf.forEach(function (x) { var v = sample(doc, x, depth + 1); if (v && typeof v === "object") Object.assign(merged, v); });
      return merged;
    }
    var alt = s.anyOf || s.oneOf;
    if (alt) {
      var pick = alt.filter(function (x) { return resolve(doc, x).type !== "null"; })[0] || alt[0];
      return sample(doc, pick, depth + 1);
    }
    var t = Array.isArray(s.type) ? s.type.filter(function (x) { return x !== "null"; })[0] : s.type;
    if (!t && s.properties) t = "object";
    if (t === "object") {
      var o = {}, props = s.properties || {};
      Object.keys(props).forEach(function (k) { o[k] = sample(doc, props[k], depth + 1); });
      return o;
    }
    if (t === "array") {
      if (!s.items) return [];
      // minItems honoured; numbers vary (a flat series of 1s is not a usable price or measurement series)
      var out = [];
      for (var i = 0; i < Math.max(1, s.minItems | 0); i++) out.push(sample(doc, s.items, depth + 1));
      if (out.every(function (v) { return typeof v === "number"; }))
        out = out.map(function (v, i) { return Number.isInteger(v) ? v + i : Math.round((v + i * 0.5 + (i % 5) * 0.3) * 1e4) / 1e4; });
      return out;
    }
    if (t === "integer") return s.minimum != null ? s.minimum : 1;
    if (t === "number") return s.minimum != null ? s.minimum : 1.0;
    if (t === "boolean") return false;
    if (t === "string") {
      if (s.format === "date-time") return new Date().toISOString();
      if (s.format === "date") return new Date().toISOString().slice(0, 10);
      if (s.format === "email") return "demo@example.com";
      if (s.format === "uri" || s.format === "url") return "https://example.com";
      if (s.format === "uuid") return "00000000-0000-4000-8000-000000000000";
      return s.title ? "demo " + String(s.title).toLowerCase() : "demo";
    }
    return null;
  }

  // ---- layout ----
  var wrap = el("div", "ss");
  var left = el("div", "ss-pane"), right = el("div", "ss-pane");
  var head = el("div", "ss-head");
  head.appendChild(el("b", null, "Products"));
  var count = el("span", "ss-count", "loading…");
  head.appendChild(count);
  var search = el("input", "ss-search");
  search.type = "search";
  search.placeholder = "Search the suite (name, description, operation)";
  search.setAttribute("aria-label", "Search the suite");
  var list = el("div", "ss-list");
  list.setAttribute("role", "listbox");
  left.appendChild(head); left.appendChild(search); left.appendChild(list);
  right.appendChild(el("p", "ss-empty", "Pick a product on the left to call it live."));
  wrap.appendChild(left); wrap.appendChild(right);
  mount.appendChild(wrap);

  var products = [], items = [], current = null, specs = {};

  function renderList() {
    var q = search.value.trim().toLowerCase(), shown = 0;
    items.forEach(function (it) {
      var hit = !q || it.hay.indexOf(q) >= 0;
      it.node.hidden = !hit;
      if (hit) shown++;
    });
    count.textContent = shown === products.length ? products.length + " live" : shown + " of " + products.length;
  }

  function spec(p) {
    if (!specs[p]) {
      specs[p] = fetch(BASE + "/suite/" + encodeURIComponent(p) + "/openapi.json", {headers: {accept: "application/json"}})
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; });
    }
    return specs[p];
  }

  function select(prod) {
    current = prod.product;
    items.forEach(function (it) { it.node.setAttribute("aria-selected", it.p === prod ? "true" : "false"); });
    try { history.replaceState(null, "", "#suite=" + encodeURIComponent(prod.product)); } catch (e) {}
    right.textContent = "";
    right.appendChild(el("p", "ss-title", prod.title));
    right.appendChild(el("p", "ss-desc", prod.description || "No description in the product's own API document."));

    var ops = prod.operations.filter(function (o) { return o.method === "GET" || o.method === "POST"; });
    right.appendChild(el("label", "ss-label", "Operation (" + ops.length + " callable from the homepage)"));
    var sel = el("select", "ss-select");
    sel.setAttribute("aria-label", "Operation");
    ops.forEach(function (o, i) {
      var opt = el("option", null, o.method + " " + o.path + (o.summary ? "  —  " + o.summary : ""));
      opt.value = String(i);
      sel.appendChild(opt);
    });
    // Open on the call verify_suite_demos.py found working for this product (catalog "demo").
    var demo = prod.demo || null;
    var preferred = demo ? ops.findIndex(function (o) { return o.method === demo.method && o.path === demo.path; }) : -1;
    if (preferred < 0) preferred = ops.findIndex(function (o) { return o.method === "POST" && o.path.indexOf("{") < 0; });
    if (preferred < 0) preferred = ops.findIndex(function (o) { return o.path.indexOf("{") < 0; });
    sel.value = String(Math.max(0, preferred));
    right.appendChild(sel);

    var form = el("div");
    right.appendChild(form);
    var row = el("div", "ss-row");
    var run = el("button", "ss-run", "Run live");
    run.type = "button";
    var status = el("span", "ss-status", "");
    row.appendChild(run); row.appendChild(status);
    right.appendChild(row);
    var out = el("pre", "ss-out", "");
    out.hidden = true;
    right.appendChild(out);
    right.appendChild(el("p", "ss-note", "Each run is a real request to " + prod.product +
      ", started on demand in its own sandbox (no outbound network, 320 MB). The first call to a product that is not running can take a few seconds while it starts. Billing, account and key paths are not forwarded."));

    var fields = {}, bodyBox = null;
    function build() {
      var op = ops[+sel.value];
      form.textContent = ""; fields = {}; bodyBox = null;
      if (!op) return;
      var names = (op.path.match(/\{[^}]+\}/g) || []).map(function (x) { return x.slice(1, -1); });
      if (demo && op.method === demo.method && op.path === demo.path) {
        // The verified call: its path values, query and body exactly as they were checked.
        var re = new RegExp("^" + op.path.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{[^}]+\}/g, "([^/]+)") + "$");
        var got = re.exec(demo.filled_path || "") || [];
        names.forEach(function (n, i) { addField(n, "path", got[i + 1] ? decodeURIComponent(got[i + 1]) : "demo"); });
        Object.keys(demo.query || {}).forEach(function (k) { addField(k, "query", String(demo.query[k])); });
        if (op.method === "POST") addBody(JSON.stringify(demo.body == null ? {} : demo.body, null, 2));
        return;
      }
      names.forEach(function (n) { addField(n, "path", "demo"); });
      var mine = current;
      spec(prod.product).then(function (doc) {
        if (current !== mine || ops[+sel.value] !== op) return;
        var item = doc && doc.paths && doc.paths[op.path] && doc.paths[op.path][op.method.toLowerCase()];
        if (!item) {
          if (op.method === "POST") addBody("{}");
          return;
        }
        (item.parameters || []).map(function (p) { return resolve(doc, p); }).forEach(function (p) {
          if (p["in"] === "path" && fields[p.name]) {
            var v = sample(doc, p.schema || {}, 0);
            if (v != null && fields[p.name].value === "demo") fields[p.name].value = String(v);
          } else if (p["in"] === "query" && p.required) {
            var q = sample(doc, p.schema || {}, 0);
            addField(p.name, "query", q == null ? "" : String(q));
          }
        });
        if (op.method === "POST") {
          var rb = resolve(doc, item.requestBody || {}), content = rb.content || {};
          var js = content["application/json"];
          addBody(js ? JSON.stringify(sample(doc, js.schema || {}, 0), null, 2) : "{}");
        }
      });
    }
    function addField(name, where, value) {
      form.appendChild(el("label", "ss-label", name + " (" + where + ")"));
      var inp = el("input", "ss-param");
      inp.value = value;
      inp.setAttribute("aria-label", name);
      inp.dataset.where = where;
      fields[name] = inp;
      form.appendChild(inp);
    }
    function addBody(text) {
      form.appendChild(el("label", "ss-label", "JSON body (generated from the product's own schema; edit freely)"));
      bodyBox = el("textarea", "ss-input");
      bodyBox.spellcheck = false;
      bodyBox.value = text;
      form.appendChild(bodyBox);
    }
    sel.addEventListener("change", function () { out.hidden = true; status.textContent = ""; build(); });
    build();

    run.addEventListener("click", function () {
      var op = ops[+sel.value];
      if (!op) return;
      var path = op.path, query = [];
      Object.keys(fields).forEach(function (n) {
        var f = fields[n];
        if (f.dataset.where === "path") path = path.replace("{" + n + "}", encodeURIComponent(f.value));
        else if (f.value !== "") query.push(encodeURIComponent(n) + "=" + encodeURIComponent(f.value));
      });
      var init = {method: op.method, headers: {accept: "application/json"}};
      if (op.method === "POST") {
        var txt = bodyBox ? bodyBox.value : "{}";
        try { JSON.parse(txt); } catch (e) { status.className = "ss-status ss-bad"; status.textContent = "The body is not valid JSON: " + e.message; return; }
        init.body = txt;
        init.headers["content-type"] = "application/json";
      }
      var url = BASE + "/suite/" + encodeURIComponent(prod.product) + path + (query.length ? "?" + query.join("&") : "");
      run.disabled = true;
      status.className = "ss-status";
      status.textContent = "calling " + op.method + " " + path + " …";
      var t0 = performance.now();
      fetch(url, init).then(function (r) {
        return r.text().then(function (text) {
          var ms = Math.round(performance.now() - t0);
          status.className = "ss-status " + (r.ok ? "ss-ok" : "ss-bad");
          status.textContent = "HTTP " + r.status + " in " + ms + " ms" + (r.status === 429 ? " (demo rate limit reached; try again later)" : "");
          out.hidden = false;
          out.textContent = pretty(text).slice(0, 40000) || "(empty response)";
        });
      }).catch(function (e) {
        status.className = "ss-status ss-bad";
        status.textContent = "network error: " + e.message;
      }).then(function () { run.disabled = false; });
    });
  }

  fetch(BASE + "/suite/catalog.json", {headers: {accept: "application/json"}})
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function (cat) {
      products = (cat.products || []).filter(function (p) {
        return (p.operations || []).some(function (o) { return o.method === "GET" || o.method === "POST"; });
      });
      products.forEach(function (p) {
        var b = el("button", "ss-item");
        b.type = "button";
        b.setAttribute("role", "option");
        b.appendChild(el("b", null, p.title));
        b.appendChild(el("code", null, p.product + " · " + p.operation_count + " ops"));
        b.addEventListener("click", function () { select(p); });
        list.appendChild(b);
        items.push({node: b, p: p, hay: (p.title + " " + p.product + " " + (p.description || "") + " " +
          p.operations.map(function (o) { return o.path + " " + (o.summary || ""); }).join(" ")).toLowerCase()});
      });
      renderList();
      var m = /[#&]suite=([^&]+)/.exec(location.hash);
      var want = m && decodeURIComponent(m[1]);
      var hit = want && products.filter(function (p) { return p.product === want; })[0];
      if (hit) select(hit);
    })
    .catch(function (e) { count.textContent = "the suite listing could not be loaded (" + e.message + ")"; });
  search.addEventListener("input", renderList);
})();
