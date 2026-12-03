/* "Measured on our own code" strip: FALSEWORK self-check + KEYSTONE campaign numbers, live, with proof.
   Every figure is read from this site's published evidence (no typed-in numbers):
     /evidence/keystone-codebase-scan-live.json   status of the 42-second self-check (rewritten every check)
     /evidence/keystone-codebase-scan-ticks.json  the last 120 checks, each SHA-256 chained to the one before
     /evidence/keystone-codebase-scan-2026-10-15/summary.json  the signed KEYSTONE campaign bundle
   Proof, in the visitor's browser: every published check is re-hashed with WebCrypto SHA-256 (rule: sha256 of the
   check's own fields as sorted-key compact JSON) and must carry the previous check's hash. Each NEW check is rebuilt
   from the live status plus the previous hash and must hash to the live chain head before it is shown as verified.
   A check is shown as passed only when: its hash verifies, it links to the previous check, it ran within 3 intervals
   of it, and no file grades STUB (code that fakes a result). Open findings are shown as they are.
   The "last N s ago · next in N s" counter ticks every second from the real last_checked_at; the live file is
   re-read just after each check is due (every 5 s while one is late). Values are inserted with textContent. */
(function () {
  "use strict";
  var LIVE = "/evidence/keystone-codebase-scan-live.json";
  var TICKS = "/evidence/keystone-codebase-scan-ticks.json";
  var SUMMARY = "/evidence/keystone-codebase-scan-2026-10-15/summary.json";
  var ROWS = 6;
  var roots = document.querySelectorAll("[data-measured-strip]");
  if (!roots.length) return;

  if (!document.getElementById("ms-style")) {      // clawx.click's CSP allows only self-hosted stylesheets, so no inline <style>
    var me = document.querySelector('script[src*="measured-strip.js"]');
    var lk = document.createElement("link");
    lk.id = "ms-style"; lk.rel = "stylesheet";
    lk.href = "/measured-strip.css" + (me && me.src.indexOf("?") > 0 ? me.src.slice(me.src.indexOf("?")) : "");
    document.head.appendChild(lk);
  }

  function n(x) { return typeof x === "number" ? x.toLocaleString("en-US") : "—"; }
  function ago(iso) {
    var s = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
    return s < 90 ? s + " s ago" : s < 5400 ? Math.round(s / 60) + " min ago" : Math.round(s / 3600) + " h ago";
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function get(u) { return fetch(u, { cache: "no-store", credentials: "omit" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  function flash(e) { if (e && e.animate) e.animate([{ background: "rgba(57,255,20,.28)" }, { background: "transparent" }], { duration: 1800, easing: "ease-out" }); }

  // json.dumps(v, sort_keys=True, separators=(",", ":")) with ensure_ascii, as scripts/keystone_campaign/watch.py hashes it
  function canon(v) {
    if (v === null) return "null";
    if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
    if (typeof v === "object") return "{" + Object.keys(v).sort().map(function (k) { return canon(k) + ":" + canon(v[k]); }).join(",") + "}";
    if (typeof v === "string") return JSON.stringify(v).replace(/[\u007f-￿]/g, function (c) { return "\\u" + ("000" + c.charCodeAt(0).toString(16)).slice(-4); });
    return JSON.stringify(v);
  }
  function sha256hex(s) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
    });
  }
  function hashOf(t) { var body = {}; Object.keys(t).forEach(function (k) { if (k !== "hash") body[k] = t[k]; }); return sha256hex(canon(body)); }

  var live = null, sum = null, chain = [], verifiedHere = 0, failures = 0, seen = {}, views = [];

  // verdict for chain[i]; chain entries are {t, hashOk}
  function verdict(i) {
    var c = chain[i], p = i ? chain[i - 1] : null, iv = (live && live.interval_s) || 42;
    if (!c.hashOk) return { ok: false, why: "hash does not match its contents" };
    if (p && c.t.prev !== p.t.hash) return { ok: false, why: "does not link to check #" + n(p.t.n) };
    if (p && Date.parse(c.t.at) - Date.parse(p.t.at) > 3 * iv * 1000) {
      return { ok: false, late: true, why: "late: " + Math.round((Date.parse(c.t.at) - Date.parse(p.t.at)) / 60000) + " min after check #" + n(p.t.n) };
    }
    if (!c.t.grades || c.t.grades.STUB !== 0) return { ok: false, why: (c.t.grades ? c.t.grades.STUB : "?") + " STUB files" };
    return { ok: true };
  }

  function clockText() {
    var iv = live.interval_s || 42, age = Math.max(0, Math.round((Date.now() - Date.parse(live.last_checked_at)) / 1000)), due = iv - age;
    return "self-checks, SHA-256 chained · last " + ago(live.last_checked_at) +
      (age < 3 * iv ? (due > 0 ? " · next in " + due + " s" : " · next due now") : "");
  }

  function build(root) {
    var v = { root: root };
    root.hidden = true;
    var box = el("div", "ms");
    var k = el("p", "ms-k");
    v.dot = el("span", "ms-dot"); v.kt = el("span", null, "Measured on our own code");
    k.appendChild(v.dot); k.appendChild(v.kt); box.appendChild(k);
    var hl = el("p", "ms-hl"); v.hla = el("a", null, "CAIN-42 checks its own code every 42 seconds."); v.hla.href = "/checks-itself.html";
    hl.appendChild(v.hla); box.appendChild(hl);
    v.h = el("p", "ms-h"); box.appendChild(v.h);
    v.g = el("div", "ms-g"); box.appendChild(v.g);
    v.stats = {};
    [["files", ""], ["grades", "REAL / PARTIAL / STUB files"], ["findings", "open FALSEWORK findings"], ["ticks", ""], ["ks", ""]].forEach(function (s) {
      var d = el("div", "ms-s"), b = el("b", null, "—"), sp = el("span", null, s[1]);
      d.appendChild(b); d.appendChild(sp); d.hidden = true; v.g.appendChild(d);
      v.stats[s[0]] = { d: d, b: b, sp: sp };
    });
    var pf = el("div", "ms-p");
    var pk = el("p", "ms-pk"); pk.appendChild(el("span", "ms-dot on")); pk.appendChild(el("span", null, "Live proof · re-verified in your browser"));
    pf.appendChild(pk);
    v.pv = el("p", "ms-pv", "Re-hashing the published checks with SHA-256…"); pf.appendChild(v.pv);
    v.pl = el("ol", "ms-pl"); pf.appendChild(v.pl);
    pf.appendChild(el("p", "ms-pc", "A check passes when its record re-hashes to the published SHA-256, it carries the hash of the check before it, " +
      "it ran on schedule, and no file grades STUB (code that fakes a result). Change one character of any check and every link after it breaks."));
    box.appendChild(pf);
    var f = el("p", "ms-f");
    var a1 = el("a", null, "Verify the whole chain yourself"); a1.href = "/checks-itself.html#tools";
    var a2 = el("a", null, "the 120 latest checks (JSON)"); a2.href = TICKS;
    var a3 = el("a", null, "live status JSON"); a3.href = LIVE;
    var a4 = el("a", null, "signed evidence and offline verifier"); a4.href = "/evidence/keystone-codebase-scan-2026-10-15/";
    [a1, " · ", a2, " · ", a3, " · ", a4].forEach(function (x) { f.appendChild(typeof x === "string" ? document.createTextNode(x) : x); });
    box.appendChild(f);
    root.textContent = "";
    root.appendChild(box);
    return v;
  }

  function stat(v, key, val, label, isNewTick) {
    var s = v.stats[key];
    if (val == null) { s.d.hidden = true; return; }
    if (s.b.textContent !== val) { s.b.textContent = val; if (isNewTick) flash(s.d); }
    if (label != null) s.sp.textContent = label;
    s.d.hidden = false;
  }

  function paint(newNs) {
    var fresh = live && (Date.now() - Date.parse(live.last_checked_at)) < 3 * (live.interval_s || 42) * 1000;
    views.forEach(function (v) {
      v.root.hidden = !live;        // evidence unreachable: show nothing rather than placeholders
      if (!live) return;
      v.dot.className = "ms-dot" + (fresh ? " on" : "");
      v.kt.textContent = "Measured on our own code" + (live ? (fresh ? " · live" : " · self-check paused") : "");
      var iv = (live && live.interval_s) || 42;
      v.hla.textContent = "CAIN-42 checks its own code every " + iv + " seconds.";
      v.h.textContent = "We point our own tools at CAIN-42. FALSEWORK re-checks the codebase every " + iv +
        " seconds for code that fakes a result, and KEYSTONE only applies a fix it has proved: sandboxed tests must fail on the old code and pass on the new.";
      var isNew = newNs.length > 0;
      if (live) {
        var gr = live.grades || {};
        stat(v, "files", n(live.files_tracked), "Python files re-checked every " + iv + " s", isNew);
        stat(v, "grades", n(gr.REAL) + " / " + n(gr.PARTIAL) + " / " + n(gr.STUB), null, isNew);
        stat(v, "findings", n(live.findings), null, isNew);
        stat(v, "ticks", n(live.tick_n), clockText(), isNew);
      }
      var ks = sum && sum.keystone, out = (ks && ks.by_outcome) || {};
      stat(v, "ks", ks ? n(out.proved) : null, "KEYSTONE fixes proved and applied (" + n(out.not_proved) + " not proved, so not applied)", false);

      if (!chain.length) return;
      var passed = 0, late = 0;
      for (var i = 0; i < chain.length; i++) { var vd = verdict(i); if (vd.ok) passed++; else if (vd.late) late++; }
      var newest = chain[chain.length - 1], nv = verdict(chain.length - 1);
      var head = live && live.chain_head === newest.t.hash;
      v.pv.className = "ms-pv " + (failures || !nv.ok ? "bad" : "good");
      v.pv.textContent = (nv.ok ? "✓ Check #" + n(newest.t.n) + " passed. " : "✗ Check #" + n(newest.t.n) + ": " + nv.why + ". ") +
        n(verifiedHere) + " checks re-hashed in this browser since you opened the page; " + n(passed) + " of the latest " + n(chain.length) +
        " passed" + (late ? ", " + n(late) + " ran late" : "") + (failures ? ", " + n(failures) + " failed verification" : "") +
        (head ? ". Newest check = live chain head." : ".");
      v.pl.textContent = "";
      for (var j = chain.length - 1; j >= Math.max(0, chain.length - ROWS); j--) {
        var c = chain[j], d = verdict(j), t = c.t;
        var li = el("li", d.ok ? "ok" : (d.late ? "late" : "bad"));
        li.appendChild(el("b", null, d.ok ? "✓ passed" : (d.late ? "! late" : "✗ failed")));
        li.appendChild(el("span", "ms-pn", "#" + n(t.n)));
        li.appendChild(el("span", null, (t.at || "").slice(11, 19) + " UTC · " + n(t.files) + " files · " + n(t.grades && t.grades.STUB) +
          " STUB · " + n(t.rescanned) + " re-scanned" + (d.ok ? "" : " · " + d.why)));
        var code = el("code", null, t.hash.slice(0, 12) + "… ← " + String(t.prev).slice(0, 12) + "…");
        code.title = "hash " + t.hash + "\nprev " + t.prev;
        li.appendChild(code);
        v.pl.appendChild(li);
        if (newNs.indexOf(t.n) >= 0) flash(li);
      }
    });
  }

  // Verify a list of published checks; returns the n of every check not seen before.
  function absorb(ticks) {
    return Promise.all(ticks.map(hashOf)).then(function (hs) {
      var added = [];
      chain = ticks.map(function (t, i) {
        var ok = hs[i] === t.hash;
        if (!seen[t.n]) { seen[t.n] = true; verifiedHere++; added.push(t.n); if (!ok) failures++; }
        return { t: t, hashOk: ok };
      });
      return added;
    });
  }

  // A new check: rebuild its record from the live status + previous hash; it must hash to the live chain head.
  function extend(l) {
    var last = chain[chain.length - 1].t;
    var t = { domain: last.domain, n: l.tick_n, at: l.last_checked_at, prev: last.hash, files: l.files_tracked, grades: l.grades,
              findings: l.findings, rescanned: l.rescanned_this_tick, pending: l.pending_rescan };
    return hashOf(t).then(function (h) {
      if (h !== l.chain_head) return null;           // not reconstructible (e.g. a field changed): fall back to the published list
      t.hash = h;
      seen[t.n] = true; verifiedHere++;
      chain.push({ t: t, hashOk: true });
      if (chain.length > 120) chain.shift();
      return [t.n];
    });
  }

  var timer = null;
  function schedule() {
    clearTimeout(timer);
    var wait = live ? Date.parse(live.last_checked_at) + ((live.interval_s || 42) + 3) * 1000 - Date.now() : 42000;
    timer = setTimeout(load, Math.min(60000, Math.max(5000, wait)));
  }
  function refreshChain() { return get(TICKS).then(function (d) { return d && d.ticks && d.ticks.length ? absorb(d.ticks) : []; }); }

  function load() {
    if (document.hidden) { schedule(); return; }
    get(LIVE).then(function (l) {
      if (l) live = l;
      if (!crypto || !crypto.subtle) return [];
      if (!chain.length) return refreshChain().then(function () { return []; });   // first load: nothing flashes
      var last = chain[chain.length - 1].t.n;
      if (!l || l.tick_n === last) return [];
      if (l.tick_n === last + 1) return extend(l).then(function (r) { return r || refreshChain(); });
      return refreshChain();
    }).then(function (added) { paint(added || []); }, function () { paint([]); }).then(schedule, schedule);
  }

  views = Array.prototype.map.call(roots, build);
  get(SUMMARY).then(function (s) { sum = s; if (live) paint([]); });
  setInterval(function () {
    if (!live) return;
    views.forEach(function (v) { v.stats.ticks.sp.textContent = clockText(); });
  }, 1000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) load(); });
  load();
})();
