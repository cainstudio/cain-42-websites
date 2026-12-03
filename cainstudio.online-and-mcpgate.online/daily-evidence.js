/* CAIN-42 Daily Evidence page. Reads only this site's own published files (clawx.click allows nothing else).
 * Every number shown is computed here from the signed chain files; nothing is typed in. */
(function () {
  "use strict";
  var CLAWX = /(^|\.)clawx\.click$/.test(location.hostname);
  var BUNDLE = CLAWX ? "/evidence/" : "/proof/bundle/";
  var CHAINS = [
    { key: "hourly-proof", cluster: "cain-mr-01", hosts: "3 hosts: Atlanta, Los Angeles (2), Miami" },
    { key: "hourly-proof-mr02", cluster: "cain-mr-02", hosts: "4 hosts in 4 regions: Atlanta, Los Angeles, Miami, San Jose" }
  ];
  var C = window.CainCanon;
  var cache = {};

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") e.textContent = attrs[k]; else if (k === "cls") e.className = attrs[k]; else e.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function badge(ok, text) { return el("span", { cls: "de-badge " + (ok === true ? "ok" : ok === false ? "bad" : "warn"), text: text }); }
  function link(href, text) { return el("a", { href: href, rel: "noopener", text: text }); }
  function ago(iso) {
    var s = (Date.now() - Date.parse(iso)) / 1000;
    if (!isFinite(s)) return "";
    if (s < 3600) return Math.round(s / 60) + " min ago";
    if (s < 172800) return (s / 3600).toFixed(1) + " h ago";
    return Math.round(s / 86400) + " days ago";
  }
  function getText(url) {
    return fetch(url, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error(url + ": HTTP " + r.status);
      return r.text();
    });
  }
  function getJSON(url) {
    if (!cache[url]) cache[url] = getText(url).then(JSON.parse);
    return cache[url];
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); return node; }

  /* ---------- 1. anchors ---------- */
  function renderAnchors() {
    var box = document.getElementById("de-anchors");
    Promise.all(CHAINS.map(function (ch) {
      return getJSON(BUNDLE + ch.key + "/rekor-anchors.json").then(function (d) { return { ch: ch, d: d }; },
        function (e) { return { ch: ch, err: e }; });
    })).then(function (rows) {
      clear(box);
      rows.forEach(function (r) {
        var card = el("div", { cls: "de-tile" }, [el("h3", { text: r.ch.cluster })]);
        if (r.err || !r.d.latest) {
          card.appendChild(badge(false, "no anchor published"));
          card.appendChild(el("p", { cls: "de-note", text: String(r.err || "the anchor list is empty") }));
        } else {
          var a = r.d.latest, stale = (Date.now() / 1000 - a.integrated_time) > 36 * 3600;
          card.appendChild(badge(!stale, stale ? "last anchor " + ago(a.integrated_time_utc) : "anchored " + ago(a.integrated_time_utc)));
          card.appendChild(el("dl", { cls: "de-dl" }, [
            el("dt", { text: "Anchored proof" }), el("dd", {}, [link(BUNDLE + r.ch.key + "/" + a.head_file, a.head_file), " (" + a.proofs_in_chain + " proofs in chain)"]),
            el("dt", { text: "Proof hash" }), el("dd", { cls: "de-mono", text: a.head_proof_hash }),
            el("dt", { text: "In Rekor since" }), el("dd", { text: a.integrated_time_utc }),
            el("dt", { text: "Rekor log index" }), el("dd", {}, [link(a.search_url, String(a.log_index)), " · ", link(a.entry_url, "raw entry")]),
            el("dt", { text: "Anchors so far" }), el("dd", { text: String(r.d.count) })
          ]));
        }
        box.appendChild(card);
      });
    });
  }

  /* ---------- 2. in-browser re-check ---------- */
  function genesis(cluster) {
    return C.sha256hex(C.canon(C.parse(JSON.stringify({ domain: "CAIN42/HOURLY-PROOF/v1", genesis: cluster }))));
  }
  async function checkChain(ch, depth, out) {
    var line = el("p", {}, [el("b", { text: ch.cluster + ": " }), "downloading index…"]);
    out.appendChild(line);
    function say(ok, msg) { clear(line); line.appendChild(el("b", { text: ch.cluster + ": " })); line.appendChild(badge(ok, ok === true ? "PASS" : ok === false ? "FAIL" : "…")); line.appendChild(document.createTextNode(" " + msg)); }
    try {
      var base = BUNDLE + ch.key + "/";
      var idx = await getJSON(base + "index.json");
      var anchors = null;
      try { anchors = await getJSON(base + "rekor-anchors.json"); } catch (e) { anchors = null; }
      var rows = idx.proofs, start = depth === "all" ? 0 : Math.max(0, rows.length - Number(depth));
      var prev = start === 0 ? await genesis(idx.cluster_id) : rows[start - 1].proof_hash;
      var nonop = 0;
      for (var i = start; i < rows.length; i++) {
        var text = await getText(base + rows[i].file);
        var h = await C.sha256hex(C.canonMember(text, "body"));
        var body = JSON.parse(text).body;
        if (h !== rows[i].proof_hash) return say(false, rows[i].file + ": its body does not hash to the listed proof_hash");
        if (body.previous_proof_hash !== prev) return say(false, rows[i].file + ": does not link to the proof before it");
        if (body.n !== i) return say(false, rows[i].file + ": out of order");
        if (body.verdict !== "OPERATIONAL") nonop++;
        prev = h;
        if ((i - start) % 12 === 0) say(null, "re-hashed " + (i - start + 1) + " of " + (rows.length - start));
      }
      var msg = (rows.length - start) + " proofs re-hashed and linked" + (start === 0 ? " from proof 0" : " (" + rows[start].file + " to " + rows[rows.length - 1].file + ")") +
        "; " + nonop + " of them not operational (kept in the chain)";
      if (anchors && anchors.anchors && anchors.anchors.length) {
        var missing = anchors.anchors.filter(function (a) {
          var r = rows.filter(function (x) { return x.file === a.head_file; })[0];
          return !r || r.proof_hash !== a.head_proof_hash;
        });
        if (missing.length) return say(false, msg + "; " + missing.length + " anchored proof(s) no longer match the chain");
        msg += "; all " + anchors.anchors.length + " anchored proofs are still in the chain unchanged";
      } else {
        msg += "; no anchor yet to compare against";
      }
      say(true, msg);
    } catch (e) {
      say(false, "could not complete: " + e.message);
    }
  }
  function wireCheck() {
    var btn = document.getElementById("de-run"), out = document.getElementById("de-check-out");
    btn.addEventListener("click", async function () {
      btn.disabled = true; clear(out);
      var depth = document.getElementById("de-depth").value;
      for (var k = 0; k < CHAINS.length; k++) await checkChain(CHAINS[k], depth, out);
      out.appendChild(el("p", { cls: "de-note", text: "Your browser checked hashes and links. To check the Rekor entries and every quorum certificate, run the commands in section 5." }));
      btn.disabled = false;
    });
  }

  /* ---------- 3. today ---------- */
  function tile(title, ok, label, lines, href) {
    var t = el("div", { cls: "de-tile" }, [el("h3", { text: title }), badge(ok, label)]);
    lines.forEach(function (l) { t.appendChild(el("p", { cls: "de-small", text: l })); });
    if (href) t.appendChild(el("p", { cls: "de-small" }, [link(href, "open the evidence")]));
    return t;
  }
  function renderToday() {
    var box = document.getElementById("de-today");
    var today = new Date().toISOString().slice(0, 10);
    var jobs = CHAINS.map(function (ch) {
      return getJSON(BUNDLE + ch.key + "/index.json").then(function (idx) {
        var rows = idx.proofs.filter(function (p) { return p.at.slice(0, 10) === today; });
        var op = rows.filter(function (p) { return p.verdict === "OPERATIONAL"; }).length;
        var last = idx.proofs[idx.proofs.length - 1];
        var fresh = (Date.now() - Date.parse(last.at)) < 3600 * 1000;
        return tile(ch.cluster + " hourly proofs", fresh && last.verdict === "OPERATIONAL",
          last.verdict + " · " + ago(last.at),
          [rows.length + " proofs today, " + op + " operational", ch.hosts, "latest: " + last.file + " at " + last.at],
          BUNDLE + ch.key + "/" + last.file);
      });
    });
    jobs.push(getJSON(BUNDLE + "restore-validation/latest.json").then(function (d) {
      var lines = ["run " + d.at + " (" + Math.round(d.duration_s / 60) + " min)"];
      d.clusters.forEach(function (c) {
        c.replicas.forEach(function (r) {
          var bad = Object.keys(r.checks || {}).filter(function (k) { return !r.checks[k].pass; });
          lines.push(r.replica + ": " + (r.pass ? "PASS" : "FAIL " + (bad.length ? bad.join(", ") + " — " + r.checks[bad[0]].detail : (r.error || ""))));
        });
      });
      return tile("Backup restore check (daily)", d.verdict === "PASS", d.verdict + " · " + ago(d.at), lines, BUNDLE + "restore-validation/latest.json");
    }));
    jobs.push(getJSON("/continuous-verification.json").then(function (d) {
      var l = d.latest;
      return tile("Live-surface checks (every 15 min)", l.passed === l.total, l.status + " · " + ago(l.at),
        l.checks.map(function (c) { return (c.pass ? "✓ " : "✗ ") + c.check + " — " + c.detail; }), "/continuous-verification.json");
    }));
    jobs.push(getJSON("/evidence/keystone-codebase-scan-ticks.json").then(function (d) {
      var t = d.ticks[d.ticks.length - 1], g = t.grades || {};
      return tile("Codebase self-check (every 42 s)", (Date.now() - Date.parse(t.at)) < 600000 && !g.STUB,
        "check #" + t.n + " · " + ago(t.at),
        [t.files + " files graded: " + (g.REAL || 0) + " real, " + (g.PARTIAL || 0) + " partial, " + (g.STUB || 0) + " stub", "chain head " + t.hash.slice(0, 16)],
        "/checks-itself.html");
    }));
    jobs.push(getJSON(BUNDLE + "integrity-monitor/latest.json").then(function (d) {
      var c = d.counts || {};
      var lines = ["run " + d.run_at, Object.keys(c).map(function (k) { return k + " " + c[k]; }).join(" · ")];
      (d.claims || []).filter(function (x) { return x.status === "FAIL" || x.status === "MISSING"; }).forEach(function (x) {
        lines.push(x.status + ": " + x.claim + (x.problems && x.problems.length ? " — " + x.problems[0] : ""));
      });
      return tile("Public-claims integrity (every 6 h)", d.result === "PASS", d.result + " · " + ago(d.run_at), lines, BUNDLE + "integrity-monitor/latest.json");
    }));
    Promise.all(jobs.map(function (p) { return p.catch(function (e) { return tile("Unavailable", false, "could not load", [e.message]); }); }))
      .then(function (tiles) { clear(box); tiles.forEach(function (t) { box.appendChild(t); }); });
  }

  /* ---------- 4. history ---------- */
  function renderHistory() {
    var tb = document.querySelector("#de-history tbody");
    Promise.all(CHAINS.map(function (ch) {
      return Promise.all([getJSON(BUNDLE + ch.key + "/index.json"),
        getJSON(BUNDLE + ch.key + "/rekor-anchors.json").catch(function () { return { anchors: [] }; })]);
    })).then(function (res) {
      var days = {};
      res.forEach(function (pair, ci) {
        pair[0].proofs.forEach(function (p) {
          var d = p.at.slice(0, 10), row = days[d] || (days[d] = { n: [0, 0], op: [0, 0], anchors: [] });
          row.n[ci]++; if (p.verdict === "OPERATIONAL") row.op[ci]++;
        });
        pair[1].anchors.forEach(function (a) {
          var d = a.integrated_time_utc.slice(0, 10), row = days[d] || (days[d] = { n: [0, 0], op: [0, 0], anchors: [] });
          row.anchors.push(a);
        });
      });
      clear(tb);
      Object.keys(days).sort().reverse().forEach(function (d) {
        var r = days[d], cells = [el("td", { text: d })];
        [0, 1].forEach(function (ci) {
          cells.push(el("td", { text: r.n[ci] ? String(r.n[ci]) : "–" }));
          var pct = r.n[ci] ? Math.round(100 * r.op[ci] / r.n[ci]) : null;
          cells.push(el("td", { cls: pct === null ? "" : pct === 100 ? "ok" : pct >= 90 ? "warn" : "bad", text: pct === null ? "–" : r.op[ci] + " (" + pct + "%)" }));
        });
        var ac = el("td");
        if (r.anchors.length) r.anchors.forEach(function (a, k) { if (k) ac.appendChild(document.createTextNode(" · ")); ac.appendChild(link(a.search_url, (a.cluster_id || a.chain) + " #" + a.log_index)); });
        else ac.textContent = d < "2026-11-02" ? "before anchoring began" : "–";
        cells.push(ac);
        tb.appendChild(el("tr", {}, cells));
      });
    }).catch(function (e) { clear(tb); tb.appendChild(el("tr", {}, [el("td", { colspan: "6", text: "Could not load: " + e.message })])); });
  }

  renderAnchors(); wireCheck(); renderToday(); renderHistory();
})();
