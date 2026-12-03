/* CAIN-42 library pages (/products, /explore): the interactive layer.
   - .cl-bar     breadcrumb + search across every library page (/explore/search.json, loaded on first use), Ctrl/Cmd-K
   - .cl-live    probes the product's own links from the visitor's browser, right now
   - .cl-try     fires a real decision through the live pipeline (POST /fabric/try, throwaway demo tenant, rate limited)
   - .cl-verify  downloads the bundle's SHA256SUMS and the files behind the page and hashes them locally (WebCrypto)
   Nothing here is simulated: every number shown comes from a request made by this page. */
(function () {
  "use strict";
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function words(s) { return (s || "").toLowerCase().match(/[a-z0-9]+/g) || []; }
  function ms(t0) { return Math.round(performance.now() - t0) + " ms"; }

  /* ---------------------------------------------------------------- search + breadcrumb */
  var IDX = null, idxP = null;
  function loadIndex() {
    if (!idxP) idxP = fetch("/explore/search.json", { credentials: "omit" }).then(function (r) { return r.json(); })
      .then(function (d) { IDX = d; return d; });
    return idxP;
  }
  function urlOf(row) {
    var u = row[1];
    if (typeof u === "string") return u;
    var b = IDX.bundles[u[0]][0];
    return "/explore/" + b + (row[3] === "i" ? "/invariants/" : "/claims/") + encodeURIComponent(u[1]);
  }
  var KIND = { x: "Index", p: "Product", s: "Service", n: "Niche", f: "Family", b: "Bundle", l: "List", i: "Invariant", c: "Claim", a: "API", o: "API call", m: "Schema", r: "Recipe" };
  var BOOST = { x: 4, p: 3, n: 2.5, f: 2.2, s: 2, b: 2, l: 1, c: 1.2, i: 1, a: 3, o: 2.4, m: 1.4, r: 2.6 };

  function find(q) {
    var t = words(q).filter(function (w) { return w.length > 1; });
    if (!t.length) return [];
    var out = [];
    for (var i = 0; i < IDX.pages.length; i++) {
      var row = IDX.pages[i], title = row[0].toLowerCase(), s = 0, all = true;
      for (var j = 0; j < t.length; j++) {
        var k = title.indexOf(t[j]);
        if (k < 0) { all = false; break; }
        s += (k === 0 || title[k - 1] === " " || title[k - 1] === ":") ? 2 : 1;
      }
      if (all) out.push([s * (BOOST[row[3]] || 1) - title.length / 400, row]);
    }
    out.sort(function (a, b) { return b[0] - a[0]; });
    return out.slice(0, 12).map(function (x) { return x[1]; });
  }

  function bar(nav) {
    var crumbs = [];
    try { crumbs = JSON.parse(nav.getAttribute("data-crumbs") || "[]"); } catch (e) { /* keep empty */ }
    var trail = el("div", "cl-crumbs");
    crumbs.forEach(function (c, i) {
      if (i) trail.appendChild(el("span", "cl-sep", "›"));
      var a = el("a", null, c[0]); a.href = c[1];
      if (i === crumbs.length - 1) a.setAttribute("aria-current", "page");
      trail.appendChild(a);
    });
    var box = el("div", "cl-search");
    var q = el("input", "cl-q"); q.type = "search"; q.autocomplete = "off";
    q.placeholder = "Search every CAIN-42 page…"; q.setAttribute("aria-label", "Search every CAIN-42 page");
    var hint = el("kbd", "cl-kbd", /Mac/.test(navigator.platform) ? "⌘K" : "Ctrl K");
    var list = el("ul", "cl-results"); list.hidden = true; list.setAttribute("role", "listbox");
    box.appendChild(q); box.appendChild(hint); box.appendChild(list);
    var pill = el("a", "cl-pill", "cluster \u2026"); pill.href = "/live-cluster.html";
    pill.title = "The live PBFT consensus cluster that signs decisions, polled from your browser";
    var asJson = null;
    if (/^\/(products\/[^/]+|explore\/.+)$/.test(location.pathname) && !/\.(json|xml|txt)$/.test(location.pathname)) {
      asJson = el("a", "cl-pill", "{ } JSON"); asJson.href = location.pathname + "?format=json";
      asJson.title = "This page as structured JSON, for your own tools and AI agents (see /explore/llms.txt)";
    }
    nav.appendChild(trail); nav.appendChild(pill); if (asJson) nav.appendChild(asJson); nav.appendChild(box);
    clusterBeat(pill);
    var sel = -1, rows = [];
    function show() {
      list.textContent = "";
      if (!q.value.trim()) { list.hidden = true; return; }
      if (!IDX) { list.hidden = false; list.appendChild(el("li", "cl-dim", "Loading the index of every page…")); loadIndex().then(show); return; }
      rows = find(q.value); sel = rows.length ? 0 : -1;
      list.hidden = false;
      if (!rows.length) { list.appendChild(el("li", "cl-dim", "No page matches. Try fewer words.")); return; }
      rows.forEach(function (r, i) {
        var li = el("li", i === sel ? "cl-on" : null); li.setAttribute("role", "option");
        var a = el("a"); a.href = urlOf(r);
        a.appendChild(el("span", "cl-k", KIND[r[3]] || ""));
        a.appendChild(el("span", "cl-t", r[0]));
        li.appendChild(a); list.appendChild(li);
      });
      var more = el("li", "cl-dim", IDX.pages_total + " pages indexed"); list.appendChild(more);
    }
    function move(d) {
      if (!rows.length) return;
      sel = (sel + d + rows.length) % rows.length;
      Array.prototype.forEach.call(list.children, function (li, i) { li.classList.toggle("cl-on", i === sel); });
    }
    var tm;
    q.addEventListener("focus", function () { loadIndex(); });
    q.addEventListener("input", function () { clearTimeout(tm); tm = setTimeout(show, 90); });
    q.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
      else if (e.key === "Enter" && sel >= 0 && rows[sel]) { location.href = urlOf(rows[sel]); }
      else if (e.key === "Escape") { q.value = ""; show(); q.blur(); }
    });
    document.addEventListener("click", function (e) { if (!box.contains(e.target)) list.hidden = true; });
    document.addEventListener("keydown", function (e) {
      if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) { e.preventDefault(); q.focus(); q.select(); }
    });
  }

  /* ---------------------------------------------------------------- live cluster pill (same source as the console) */
  function clusterBeat(pill) {
    var last = 0;
    function tick() {
      if (document.hidden) return;
      fetch("/api/v1/live-cluster/status", { cache: "no-store", credentials: "omit" }).then(function (r) {
        if (!r.ok) throw new Error(r.status); return r.json();
      }).then(function (s) {
        var h = 0; (s.replicas || []).forEach(function (x) { if ((x.commit_index || 0) > h) h = x.commit_index; });
        var agree = !s.agreement || s.agreement.same_state !== false, ok = s.replicas_reachable >= (s.quorum || 3) && agree;
        pill.textContent = (ok ? "\u25cf " : "\u25cb ") + s.cluster_id + " \u00b7 " + s.replicas_reachable + "/" + s.n +
          " replicas \u00b7 commit #" + (h ? h.toLocaleString() : "\u2014");
        pill.className = "cl-pill " + (ok ? "cl-ok" : "cl-warn") + (last && h !== last ? " cl-tick" : "");
        last = h || last;
      }).catch(function () { pill.textContent = "\u25cb cluster status unavailable"; pill.className = "cl-pill cl-warn"; });
    }
    tick(); setInterval(tick, 12000);
  }

  /* ---------------------------------------------------------------- live link probes */
  var LABEL = { open: "Product", docs: "Documentation", api: "API", mcp: "MCP endpoint" };
  function live(box) {
    var links = {};
    try { links = JSON.parse(box.getAttribute("data-links") || "{}"); } catch (e) { /* none */ }
    var tbl = el("table", "tp-table cl-live-t"), tb = el("tbody");
    tbl.appendChild(tb); box.appendChild(tbl);
    Object.keys(links).forEach(function (k) {
      var u = links[k], tr = el("tr"), st = el("td", "cl-dim", "checking…");
      tr.appendChild(el("td", null, LABEL[k] || k));
      var td = el("td"), a = el("a", null, u); a.href = u; td.appendChild(a); tr.appendChild(td); tr.appendChild(st);
      tb.appendChild(tr);
      var same = u.indexOf("http") !== 0 || new URL(u).origin === location.origin, t0 = performance.now();
      var p = same ? fetch(u, { credentials: "omit", method: k === "mcp" ? "POST" : "GET", redirect: "follow",
                                headers: k === "mcp" ? { "Content-Type": "application/json" } : {},
                                body: k === "mcp" ? '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' : undefined })
                   : fetch(u, { mode: "no-cors", credentials: "omit" });
      p.then(function (r) {
        if (!same) { st.textContent = "reachable · " + ms(t0); st.className = "cl-ok"; return; }
        var ok = r.status < 400 || r.status === 401 || r.status === 402 || r.status === 405;
        st.textContent = (ok ? "answering" : "error") + " · HTTP " + r.status + " · " + ms(t0) +
          (r.status === 401 ? " (needs your API key)" : "");
        st.className = ok ? "cl-ok" : "cl-bad";
        // A public JSON answer is shown as it is right now: the product's own data, not a description of it.
        if (r.status === 200 && (k === "api" || k === "mcp") && /json/.test(r.headers.get("content-type") || "")) {
          return r.text().then(function (txt) {
            var pretty = txt;
            try { pretty = JSON.stringify(JSON.parse(txt), null, 1); } catch (e) { /* keep raw */ }
            var d = el("details", "cl-preview"), sm = el("summary", null, "What the " + (LABEL[k] || k) + " returns right now (" +
              txt.length.toLocaleString() + " bytes)");
            var pre = el("pre"), code = el("code", null, pretty.length > 2400 ? pretty.slice(0, 2400) + "\n\u2026" : pretty);
            pre.appendChild(code); d.appendChild(sm); d.appendChild(pre);
            box.appendChild(d);
          });
        }
      }).catch(function () { st.textContent = "unreachable from your browser · " + ms(t0); st.className = "cl-bad"; });
    });
  }

  /* ---------------------------------------------------------------- real decision */
  function tryPanel(box) {
    var ids = (box.getAttribute("data-scenarios") || "").split(",").filter(Boolean);
    var btns = el("div", "cl-btns"), out = el("div", "cl-out"); out.setAttribute("aria-live", "polite");
    box.appendChild(btns); box.appendChild(out);
    var titles = {};
    fetch("/fabric/try?scenario=list", { credentials: "omit" }).then(function (r) { return r.json(); }).then(function (d) {
      (d.scenarios || []).forEach(function (s) { titles[s.id] = s; });
      Array.prototype.forEach.call(btns.children, function (b) { var s = titles[b.dataset.id]; if (s) { b.textContent = s.title; b.title = s.explains || ""; } });
    }).catch(function () {});
    ids.forEach(function (id) {
      var b = el("button", "cl-btn", id.replace(/-/g, " ")); b.type = "button"; b.dataset.id = id;
      b.onclick = function () { run(id, b); };
      btns.appendChild(b);
    });
    function run(id, b) {
      Array.prototype.forEach.call(btns.children, function (x) { x.disabled = true; });
      out.textContent = ""; out.appendChild(el("p", "cl-dim", "Sending the action through the live pipeline…"));
      var t0 = performance.now();
      fetch("/fabric/try?scenario=" + encodeURIComponent(id), { method: "POST", credentials: "omit" })
        .then(function (r) { return r.json().then(function (d) { return [r.status, d]; }); })
        .then(function (x) { render(x[0], x[1], t0); })
        .catch(function (e) { out.textContent = ""; out.appendChild(el("p", "cl-bad", "The request failed: " + e)); })
        .then(function () { Array.prototype.forEach.call(btns.children, function (x) { x.disabled = false; }); });
    }
    function render(status, d, t0) {
      out.textContent = "";
      if (status >= 400 || !d.chain) { out.appendChild(el("p", "cl-bad", "HTTP " + status + ": " + JSON.stringify(d.detail || d).slice(0, 300))); return; }
      var head = el("p", "cl-verdict");
      head.appendChild(el("b", d.blocked ? "cl-bad" : (d.verdict === "ALLOW" ? "cl-ok" : "cl-warn"), d.verdict));
      head.appendChild(document.createTextNode("  · decision " + d.decision_id + " · " + ms(t0) + " round trip" +
        (d.blocked_by && d.blocked_by.length ? " · blocked by " + d.blocked_by.join(", ") : "")));
      out.appendChild(head);
      var t = el("table", "tp-table"), th = el("thead"), hr = el("tr");
      ["Stage", "Verdict", "Enforcing", "Detail"].forEach(function (h) { hr.appendChild(el("th", null, h)); });
      th.appendChild(hr); t.appendChild(th);
      var tb = el("tbody");
      d.chain.forEach(function (c) {
        var tr = el("tr");
        tr.appendChild(el("td", null, c.stage));
        tr.appendChild(el("td", c.verdict === "allow" ? "cl-ok" : (c.verdict === "deny" ? "cl-bad" : "cl-warn"), c.ran === false ? "skipped" : c.verdict));
        tr.appendChild(el("td", null, c.enforcing ? "yes" : "recorded"));
        tr.appendChild(el("td", null, c.detail || ""));
        tb.appendChild(tr);
      });
      t.appendChild(tb);
      out.appendChild(pipeline(d.chain));
      var det = el("details", "cl-stages"); det.appendChild(el("summary", null, "Every stage, with its reason")); det.appendChild(t);
      out.appendChild(det);
      var c = d.consensus || {}, ev = (d.evidence || {}).integrity || {};
      var facts = el("dl", "cl-facts");
      function fact(k, v) { if (v == null || v === "") return; facts.appendChild(el("dt", null, k)); facts.appendChild(el("dd", null, String(v))); }
      fact("Consensus cluster", c.cluster_id); fact("Sequence / view", c.sequence != null ? c.sequence + " / " + c.view : null);
      fact("Quorum certificate digest", c.quorum_certificate_digest);
      fact("Stored record intact", ev.found ? (ev.intact && ev.digest_matches ? "yes: stored digest equals recomputed digest" : "NO") : null);
      fact("Record digest", ev.stored_digest); fact("Mode", d.mode); fact("Demo calls left this window", d.rate_limit_remaining);
      out.appendChild(facts);
      var anc = ev.consensus_anchor || {};
      if (anc.anchored && anc.signers) {
        out.appendChild(el("p", "cl-ok", "Ordered by the " + anc.cluster_id + " consensus cluster at sequence " + anc.sequence +
          ", co-signed by " + anc.signers.length + " replicas: " + anc.signers.join(", ") + "."));
      }
      var sig = ev.record_signature || {};
      if (sig.signature_b64 && ev.stored_digest) out.appendChild(sigCheck(ev.stored_digest, sig));
      if (d.honest_note) out.appendChild(el("p", "cl-dim", d.honest_note));
    }
  }

  /* the 17 stages as a pipeline: each chip appears in order, coloured by the verdict the pipeline really returned */
  function pipeline(chain) {
    var row = el("ol", "cl-pipe");
    chain.forEach(function (c, i) {
      var v = c.ran === false ? "skipped" : c.verdict;
      var li = el("li", "cl-chip " + (v === "allow" ? "cl-chip-ok" : v === "deny" ? "cl-chip-bad" : "cl-chip-warn"));
      li.appendChild(el("b", null, c.stage)); li.appendChild(el("span", null, v));
      li.title = (c.enforcing ? "enforcing: " : "recorded: ") + (c.detail || "");
      li.style.animationDelay = (i * 70) + "ms";
      row.appendChild(li);
    });
    return row;
  }

  /* Ed25519 signature over the decision record's digest, checked in this browser against the key published at
     /fabric/decision-signing-key (fetched separately). Message = domain + 0x1F + digest hex, as /docs/evidence-spec. */
  var keyP = null;
  function b64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function sigCheck(digest, sig) {
    var box = el("div", "cl-sig"), line = el("p", "cl-dim", "Checking the Ed25519 signature in your browser\u2026");
    box.appendChild(line);
    if (!(window.crypto && crypto.subtle)) { line.textContent = "This browser has no WebCrypto; verify offline with /docs/evidence-spec."; return box; }
    if (!keyP) keyP = fetch("/fabric/decision-signing-key", { credentials: "omit" }).then(function (r) { return r.json(); });
    var pub, ck;
    function verify(dig) {
      var msg = new TextEncoder().encode(pub.domain + "\x1f" + dig);
      return crypto.subtle.verify({ name: "Ed25519" }, ck, b64(sig.signature_b64), msg);
    }
    keyP.then(function (k) {
      pub = k;
      if (k.algorithm !== "ed25519") throw new Error("unexpected algorithm " + k.algorithm);
      return crypto.subtle.importKey("raw", b64(k.public_key_b64), { name: "Ed25519" }, false, ["verify"]);
    }).then(function (key) { ck = key; return verify(digest); }).then(function (ok) {
      line.className = ok ? "cl-ok" : "cl-bad";
      line.textContent = ok
        ? "\u2714 Ed25519 signature verified in your browser: record digest " + digest.slice(0, 16) + "\u2026 signed by key " +
          pub.key_id + (sig.key_id === pub.key_id ? "" : " (the record names key " + sig.key_id + ")") + "."
        : "\u2718 The signature did NOT verify against the published key.";
      if (!ok) return;
      var b = el("button", "cl-btn", "Tamper test: flip one bit of the digest"); b.type = "button";
      var res = el("p", "cl-dim");
      b.onclick = function () {
        var last = parseInt(digest.slice(-1), 16) ^ 1, bad = digest.slice(0, -1) + last.toString(16);
        verify(bad).then(function (ok2) {
          res.className = ok2 ? "cl-bad" : "cl-ok";
          res.textContent = ok2 ? "Unexpected: the altered digest verified." :
            "\u2714 Rejected: digest \u2026" + bad.slice(-8) + " (one bit changed) fails the same signature. Any edit to the record is detectable.";
        });
      };
      box.appendChild(b); box.appendChild(res);
    }).catch(function (e) {
      line.className = "cl-warn";
      line.textContent = /Ed25519|NotSupported|Unrecognized|not supported/i.test(String(e && (e.name + e.message)))
        ? "This browser cannot verify Ed25519 yet (Chrome 137+, Firefox 129+, Safari 17+ can). Verify offline: /docs/evidence-spec."
        : "Signature check could not run: " + (e && e.message);
    });
    return box;
  }

  /* ---------------------------------------------------------------- in-browser verification */
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); }
  function verify(box) {
    var base = box.getAttribute("data-base"), want = (box.getAttribute("data-files") || "").split(",").filter(Boolean);
    var row = box.getAttribute("data-row");
    var b = el("button", "cl-btn", "Verify now"); b.type = "button";
    var out = el("div", "cl-out"); out.setAttribute("aria-live", "polite");
    box.appendChild(b); box.appendChild(out);
    if (!(window.crypto && crypto.subtle)) { b.disabled = true; out.appendChild(el("p", "cl-dim", "This browser has no WebCrypto; use the bundle's verifier instead.")); return; }
    b.onclick = function () {
      b.disabled = true; out.textContent = "";
      var t0 = performance.now();
      fetch(base + "SHA256SUMS", { credentials: "omit" }).then(function (r) { if (!r.ok) throw new Error("SHA256SUMS: HTTP " + r.status); return r.text(); })
        .then(function (txt) {
          var sums = {};
          txt.split("\n").forEach(function (l) { var m = l.match(/^([0-9a-f]{64})\s+\*?(.+)$/); if (m) sums[m[2].trim()] = m[1]; });
          var files = want[0] === "*" ? Object.keys(sums).slice(0, 80) : want;
          var t = el("table", "tp-table"), tb = el("tbody"); t.appendChild(tb); out.appendChild(t);
          var good = 0, done = 0, rowText = null;
          return Promise.all(files.map(function (f) {
            var tr = el("tr"), st = el("td", "cl-dim", "hashing…");
            tr.appendChild(el("td", null, f)); tr.appendChild(st); tb.appendChild(tr);
            if (!sums[f]) { st.textContent = "not listed in SHA256SUMS"; st.className = "cl-warn"; done++; return null; }
            return fetch(base + f, { credentials: "omit" }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.arrayBuffer(); })
              .then(function (buf) {
                if (row && !rowText) { try { rowText = new TextDecoder().decode(buf); } catch (e) { /* ignore */ } }
                return crypto.subtle.digest("SHA-256", buf);
              })
              .then(function (dg) {
                var h = hex(dg), ok = h === sums[f]; done++; if (ok) good++;
                st.textContent = ok ? "match · " + h.slice(0, 16) + "…" : "MISMATCH: got " + h.slice(0, 16) + "…";
                st.className = ok ? "cl-ok" : "cl-bad";
              }).catch(function (e) { done++; st.textContent = "could not fetch: " + e.message; st.className = "cl-bad"; });
          })).then(function () {
            var p = el("p", good === files.length ? "cl-ok" : "cl-bad",
              good + " of " + files.length + " file(s) match the published manifest · " + ms(t0));
            out.insertBefore(p, out.firstChild);
            if (row && rowText) {
              var found = null;
              try {
                var j = JSON.parse(rowText), list = j.rows || j.checks || j.invariants || j.claims || [];
                found = list.filter(function (x) { return x && (x.id === row || x.claim_id === row); })[0] || null;
              } catch (e) { /* not JSON */ }
              out.appendChild(el("p", found ? "cl-ok" : "cl-warn", found
                ? "Record " + row + " read from the file you just hashed: " + JSON.stringify(found).slice(0, 400)
                : "Record " + row + " was not found by id in the hashed file."));
            }
          });
        })
        .catch(function (e) { out.appendChild(el("p", "cl-bad", "Verification could not run: " + e.message)); })
        .then(function () { b.disabled = false; b.textContent = "Verify again"; });
    };
  }

  /* Signed public claims registry: the same check as /proof/bundle/claims/ (verification-center.js, verify_claims.py):
     sha256 of the canonical registry body must equal registry_digest, and the Ed25519 signature over that digest must
     verify against the evidence-root key published beside it; then this claim's artifacts are re-hashed. */
  function jstr(s) { return JSON.stringify(s).replace(/[\u007f-\uffff]/g, function (c) { return "\\u" + ("000" + c.charCodeAt(0).toString(16)).slice(-4); }); }
  function canon(o) {
    if (o === null) return "null";
    if (Array.isArray(o)) return "[" + o.map(canon).join(",") + "]";
    if (typeof o === "object") return "{" + Object.keys(o).sort().map(function (k) { return jstr(k) + ":" + canon(o[k]); }).join(",") + "}";
    if (typeof o === "string") return jstr(o);
    return JSON.stringify(o);
  }
  function sha(buf) { return crypto.subtle.digest("SHA-256", buf).then(hex); }
  function claimSig(box) {
    var id = box.getAttribute("data-claim"), base = box.getAttribute("data-base");
    var b = el("button", "cl-btn", "Verify this claim"); b.type = "button";
    var out = el("div", "cl-out"); box.appendChild(b); box.appendChild(out);
    b.onclick = function () {
      b.disabled = true; out.textContent = "";
      var reg, key, line = function (cls, t) { out.appendChild(el("p", cls, t)); };
      Promise.all([fetch(base + "CAIN42_FINAL_PUBLIC_CLAIMS.json", { cache: "no-store" }).then(function (r) { return r.json(); }),
                   fetch(base + "evidence-root.pub.json", { cache: "no-store" }).then(function (r) { return r.json(); })])
        .then(function (x) {
          reg = x[0]; key = x[1].public_key_b64;
          var body = {}; Object.keys(reg).forEach(function (k) { if (k !== "registry_digest" && k !== "signature_b64") body[k] = reg[k]; });
          return sha(new TextEncoder().encode(canon(body)));
        })
        .then(function (d) {
          if (d !== reg.registry_digest) { line("cl-bad", "\u2718 The registry content hashes to " + d.slice(0, 16) + "\u2026 but its signed digest is " + String(reg.registry_digest).slice(0, 16) + "\u2026: edited after signing."); throw 0; }
          line("cl-ok", "\u2714 Registry content matches its digest " + d.slice(0, 16) + "\u2026 (canonical JSON, SHA-256, computed here).");
          if (reg.evidence_root_public_key_b64 !== key) { line("cl-bad", "\u2718 The registry names a different key than the published evidence-root key."); throw 0; }
          return crypto.subtle.importKey("raw", b64(key), { name: "Ed25519" }, false, ["verify"])
            .then(function (k) { return crypto.subtle.verify({ name: "Ed25519" }, k, b64(reg.signature_b64), new TextEncoder().encode(reg.registry_digest)); });
        })
        .then(function (ok) {
          if (!ok) { line("cl-bad", "\u2718 The Ed25519 signature does not verify against the evidence-root key."); throw 0; }
          line("cl-ok", "\u2714 Ed25519 signature over the registry verified against evidence-root key " + key.slice(0, 12) + "\u2026");
          var c = (reg.claims || []).filter(function (x) { return x.claim_id === id; })[0];
          if (!c) { line("cl-warn", "This claim is not in the current registry (it may have been superseded)."); throw 0; }
          return Promise.all((c.artifacts || []).map(function (a) {
            return fetch("/proof/bundle/" + a.bundle + "/" + a.file, { cache: "no-store" })
              .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.arrayBuffer(); }).then(sha)
              .then(function (got) { return [a, got === a.sha256 ? "match" : "TAMPERED"]; }, function (e) { return [a, "unreachable: " + e.message]; });
          })).then(function (res) {
            var t = el("table", "tp-table"), tb = el("tbody"); t.appendChild(tb);
            res.forEach(function (x) {
              var tr = el("tr"); tr.appendChild(el("td", null, x[0].bundle + "/" + x[0].file));
              tr.appendChild(el("td", x[1] === "match" ? "cl-ok" : "cl-bad", x[1] + " \u00b7 " + x[0].sha256.slice(0, 16) + "\u2026")); tb.appendChild(tr);
            });
            out.appendChild(t);
            var tam = res.some(function (x) { return x[1] === "TAMPERED"; }), all = res.every(function (x) { return x[1] === "match"; });
            line(all ? "cl-ok" : "cl-bad", (all ? "VALID" : tam ? "TAMPERED" : "UNVERIFIED") + ": " + id +
              (all ? " \u2014 signed, and every artifact is the published one. VALID means authentic and unchanged; it does not upgrade the claim's status (" + c.status + ")." : ""));
          });
        })
        .catch(function (e) { if (e !== 0) line("cl-bad", "Verification could not run: " + (e && e.message)); })
        .then(function () { b.disabled = false; b.textContent = "Verify again"; });
    };
  }

  /* one tooltip for every chart mark ([data-tip]); also on keyboard focus */
  function tips() {
    var tip = null;
    function show(e) {
      var t = e.target.closest && e.target.closest("[data-tip]"); if (!t) return;
      if (!tip) { tip = el("div", "cl-tip"); document.body.appendChild(tip); }
      tip.textContent = t.getAttribute("data-tip"); tip.hidden = false;
      var r = t.getBoundingClientRect(), x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top;
      tip.style.left = Math.min(x + 12, innerWidth - tip.offsetWidth - 8) + "px"; tip.style.top = (y - tip.offsetHeight - 10) + "px";
    }
    function hide(e) { if (tip && (!e.relatedTarget || !(e.relatedTarget.closest && e.relatedTarget.closest("[data-tip]")))) tip.hidden = true; }
    document.addEventListener("mousemove", show); document.addEventListener("focusin", show);
    document.addEventListener("mouseout", hide); document.addEventListener("focusout", hide);
  }

  function boot() {
    if (document.querySelector("[data-tip]")) tips();
    Array.prototype.forEach.call(document.querySelectorAll(".cl-claimsig"), claimSig);
    Array.prototype.forEach.call(document.querySelectorAll(".cl-bar"), bar);
    Array.prototype.forEach.call(document.querySelectorAll(".cl-live"), live);
    Array.prototype.forEach.call(document.querySelectorAll(".cl-try"), tryPanel);
    Array.prototype.forEach.call(document.querySelectorAll(".cl-verify"), verify);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
