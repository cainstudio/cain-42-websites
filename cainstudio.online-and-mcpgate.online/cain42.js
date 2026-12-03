/* CAIN-42 public truth layer (shared by cainstudio.online, mcpgate.online, clawx.click).
   Rule: no status on these pages is typed by hand. Every badge is rendered from a
   fetched source (a live endpoint, the signed claims registry, or the generated
   now.json snapshot) and links to that source. A source that does not answer is
   shown as NOT LIVE, never as a pass. Keep byte-identical in platform-gateway/frontend/
   and clawx-site/. */
(function () {
  "use strict";
  var CLAWX = /(^|\.)clawx\.click$/.test(location.hostname);
  var EVID = CLAWX ? "/evidence/" : "/proof/bundle/";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function getJSON(url, opts) {
    opts = opts || {};
    var ctl = typeof AbortController === "function" ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, opts.timeout || 30000);
    return fetch(url, { method: opts.method || "GET", cache: "no-store", signal: ctl ? ctl.signal : undefined })
      .then(function (r) { clearTimeout(t); if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .catch(function (e) { clearTimeout(t); throw e; });
  }
  // Status vocabulary -> colour class. Words come from the sources themselves.
  var CLS = {
    LIVE: "st-live", ENFORCING: "st-live", VERIFIED: "st-live", PASS: "st-live",
    SHADOW: "st-partial", OBSERVE: "st-partial", TESTED: "st-partial", SIMULATED: "st-partial",
    BENCHMARKED: "st-partial", RUNNING: "st-partial", PARTIALLY_VERIFIED: "st-partial", "IN PROGRESS": "st-partial",
    UNVERIFIED: "st-none", NOT_IMPLEMENTED: "st-none", "NOT LIVE": "st-fail", FAIL: "st-fail", FAILED: "st-fail", STOPPED: "st-fail", "NOT ENFORCING": "st-partial"
  };
  function badge(word) {
    var w = String(word || "UNKNOWN").toUpperCase();
    return '<span class="st ' + (CLS[w] || "st-none") + '">' + esc(w.replace(/_/g, " ")) + "</span>";
  }
  function srcLink(href, label) {
    return '<a href="' + esc(href) + '">' + esc(label || href) + "</a>";
  }
  function row(cells) { return "<tr>" + cells.map(function (c) { return "<td" + (c.cls ? ' class="' + c.cls + '"' : "") + ">" + c.h + "</td>"; }).join("") + "</tr>"; }
  function notLive(what, href, err) {
    return row([{ h: esc(what) }, { h: badge("NOT LIVE") }, { h: esc("source did not answer from this page: " + (err && err.message || err)) }, { h: srcLink(href), cls: "src" }]);
  }

  var cache = {};
  function once(key, f) { return cache[key] || (cache[key] = f()); }
  var fabricStatus = function () { return once("fs", function () { return getJSON("/fabric/status"); }); };
  var claims = function () { return once("cl", function () { return getJSON(EVID + "claims/CAIN42_FINAL_PUBLIC_CLAIMS.json"); }); };
  var nowSnap = function () { return once("now", function () { return getJSON("/now.json"); }); };

  function claimById(reg, id) {
    for (var i = 0; i < reg.claims.length; i++) if (reg.claims[i].claim_id === id) return reg.claims[i];
    return null;
  }

  /* ---- Status panel: rows are [capability, status, what it means, source] ---- */
  var CLAIM_ROWS = [
    ["C42-PBFT-QC", "PBFT quorum certificates (4 nodes, f=1, quorum 3)"],
    ["C42-MCPGATE-ENFORCES", "MCPGate runs a tool call only with a PBFT-committed authorization"],
    ["C42-DAG-ORDER", "DAG dissemination anchored and ordered by PBFT"],
    ["C42-FAST-PATH", "PBFT fast path (4-of-4) with model-checked view change"],
    ["C42-AGENTS-CANNOT-SELF-AUTHORIZE", "Agents propose, only consensus authorizes"],
    ["C42-INVARIANTS", "28 executable CAIN-42 invariants"],
    ["C42-LIVE-CLUSTER-EVO2", "Live cain-vc cluster runs the certificate-producing engine"],
    ["C42-SOAK-72H", "72-hour adversarial soak"],
    ["C42-INDEPENDENT-FAILURE-DOMAINS", "Consensus on independent failure domains"],
    ["C42-HARDWARE-ATTESTATION", "Hardware-backed attestation"],
    ["C42-FORMAL-VERIFICATION", "Formal verification of the protocol"],
    ["C42-THIRD-PARTY-REVIEW", "Independent third-party review or certification"]
  ];

  function fabricRows() {
    return fabricStatus().then(function (fs) {
      var st = (fs.enforcement && fs.enforcement.stages) || {};
      var on = [], off = [];
      Object.keys(st).forEach(function (k) { (st[k].enforcing ? on : off).push(k); });
      var mode = String(fs.mode || "unknown").toUpperCase();
      return row([{ h: "Hosted decision pipeline (" + esc(fs.deployment || "?") + " deployment)" }, { h: badge(mode) },
        { h: esc("Master switch " + (fs.enforcement && fs.enforcement.fabric_master_switch ? "ON" : "OFF") + ": a Fabric verdict on customer traffic is recorded, and only the enforcing stages can stop a call. Enforcing now: " + (on.join(", ") || "none") + ". Recorded but not blocking: " + (off.join(", ") || "none") + ". The public demo forces enforcement on per call.") },
        { h: srcLink("/fabric/status"), cls: "src" }]);
    }).catch(function (e) { return notLive("Hosted decision pipeline", "/fabric/status", e); });
  }
  function stateProofRow() {
    var u = "/api/v1/cluster/pbft/state-proof";
    return getJSON(u).then(function (p) {
      return row([{ h: "Signed node state proof from this gateway's PBFT node" }, { h: badge("LIVE") },
        { h: esc("Ed25519-signed state root from " + p.node_id + " (cluster size " + p.cluster_size + ", quorum " + p.quorum_size + ", sequence " + p.sequence + "). Served live; this page does not check the signature — the Lab does, in your browser." + (p.sequence === 0 ? " Sequence 0 means this node has not committed decisions." : "")) },
        { h: srcLink(u) + " · " + srcLink(CLAWX ? "/lab/index.html" : "/lab/", "verify in Lab"), cls: "src" }]);
    }).catch(function (e) { return notLive("Signed node state proof", u, e); });
  }
  function soakRow(path) {
    var u = EVID + path + "latest.json";
    return getJSON(u).then(function (s) {
      var c = s.counters || {};
      var enfErr = s.enforcement && s.enforcement.error;
      // State is derived from the checkpoint itself, never typed: checkpoints
      // are hourly, so one older than 2 h means the harness stopped.
      var ageH = (Date.now() - Date.parse(s.at)) / 3600000;
      var heights = Object.keys(s.nodes || {}).map(function (k) { return (s.nodes[k] || {}).commit_index; })
        .filter(function (h) { return typeof h === "number"; });
      var top = heights.length ? Math.max.apply(null, heights) : null;
      var state = s.final ? "SEE VERIFIER" : (!(ageH < 2) ? "STOPPED" : "RUNNING");
      return row([{ h: "72-hour soak: dedicated 4-node cluster, crash/restart every 10 min" }, { h: badge(state) },
        { h: esc("Latest checkpoint " + s.checkpoint + " at " + s.at + " (" + (s.elapsed_hours || 0).toFixed(1) + " h of 72" + (ageH >= 2 ? "; " + ageH.toFixed(1) + " h ago: the soak harness is no longer publishing" : "") + "). Commit height " + top + ". Cross-node divergences: " + c.divergences + ". Requests " + c.requests + " (allowed " + c.allow + ", denied " + c.deny + "), errors " + c.errors + ", faults injected " + c.faults + "." + (enfErr ? " The MCPGate enforcement probe in this checkpoint FAILED to run (" + enfErr + ")." : "") + " The verdict is the claims registry's C42-SOAK-72H row and verify_soak.py, not this row.") },
        { h: srcLink(u) + " · " + srcLink(EVID + path + "REPRODUCE.txt", "reproduce"), cls: "src" }]);
    }).catch(function (e) { return notLive("72-hour soak", u, e); });
  }
  // A claim state that is not a pass. The marketing homepages set data-c42-status="summary"
  // and show only the passing set (and skip the older-soak row); the Proof page (/now.html)
  // renders the full table, every FAILED / NOT IMPLEMENTED / UNVERIFIED row included.
  // No fetched source is edited or filtered: this only chooses which rows a given page shows,
  // and the summary always links to the full table.
  var NOT_A_PASS = { FAILED: 1, NOT_IMPLEMENTED: 1, UNVERIFIED: 1, "NOT YET": 1, BLOCKED: 1 };

  function claimRows(summary) {
    var u = EVID + "claims/CAIN42_FINAL_PUBLIC_CLAIMS.json";
    var vc = EVID + "claims/index.html";
    return claims().then(function (reg) {
      var rows = CLAIM_ROWS.filter(function (r) {
        if (!summary) return true;
        var c = claimById(reg, r[0]);
        return c && !NOT_A_PASS[String(c.status).toUpperCase()];
      }).map(function (r) {
        var c = claimById(reg, r[0]);
        if (!c) return row([{ h: esc(r[1]) }, { h: badge("UNVERIFIED") }, { h: "not in the signed registry" }, { h: srcLink(u), cls: "src" }]);
        return row([{ h: esc(r[1]) }, { h: badge(c.status) },
          { h: esc(c.statement) + '<br><span class="c42-note">Limits: ' + esc(c.limits) + "</span>" },
          { h: srcLink(vc + "#" + c.claim_id, c.claim_id) + " · level " + esc(c.evidence_level), cls: "src" }]);
      });
      if (summary) rows.push('<tr><td colspan="4" class="c42-note">This is the passing set. Every claim, its limits and every run outcome stay published, in full, on the <a href="/now.html">Proof page</a> and in the <a href="' + esc(vc) + '">Verification Center</a>.</td></tr>');
      return rows.join("");
    }).catch(function (e) { return notLive("Signed public claims registry", u, e); });
  }

  function renderStatus(el, opts) {
    opts = opts || {};
    var summary = String(el.getAttribute("data-c42-status") || "").toLowerCase() === "summary";
    el.innerHTML = '<div class="c42-table-wrap"><table class="c42-table stack"><thead><tr><th>Capability</th><th>Status</th><th>What the source says</th><th>Source</th></tr></thead><tbody><tr><td colspan="4" class="c42-note">Fetching live sources…</td></tr></tbody></table></div>';
    var tb = el.querySelector("tbody");
    var soakPath = "soak-72h-2026-09-25/";
    var parts = summary
      ? [fabricRows(), stateProofRow(), claimRows(true)]
      : [fabricRows(), stateProofRow(), soakRow(soakPath), claimRows(false)];
    Promise.all(parts).then(function (rows) {
      tb.innerHTML = rows.join("");
      var stamp = document.createElement("p");
      stamp.className = "c42-note";
      stamp.textContent = "Fetched by your browser at " + new Date().toISOString() + ". Nothing in this table is cached in the page.";
      el.appendChild(stamp);
    });
  }

  /* ---- Try it: a real decision from the live pipeline, stage by stage ---- */
  function renderTry(el) {
    var out = el.querySelector(".c42-try-out");
    Array.prototype.forEach.call(el.querySelectorAll("button[data-scenario]"), function (b) {
      b.addEventListener("click", function () {
        var sc = b.getAttribute("data-scenario");
        out.innerHTML = '<p class="c42-note">POST /fabric/try?scenario=' + esc(sc) + " …</p>";
        getJSON("/fabric/try?scenario=" + encodeURIComponent(sc), { method: "POST", timeout: 45000 }).then(function (d) {
          // Only a clean ALLOWED is green; ALLOWED_DEGRADED (a stage could not run) stays amber.
          var vc = d.verdict === "ALLOWED" ? "st-live" : d.verdict === "BLOCKED" ? "st-fail" : "st-partial";
          var h = '<p>Verdict <span class="st ' + vc + '">' + esc(d.verdict) + "</span>" +
            ' <span class="c42-note mono">decision ' + esc(d.decision_id) + "</span></p>";
          if (d.why) h += '<p class="c42-note">' + esc(d.why) + "</p>";
          (d.chain || []).forEach(function (s) {
            h += '<div class="c42-stage"><span class="mono">' + esc(s.stage) + "</span><span>" + esc(s.verdict) + " · " +
              (s.enforcing ? "enforcing" : "not enforcing") + "</span><span>" + esc(s.detail || "") + "</span></div>";
          });
          if (d.honest_note) h += '<p class="c42-warn">' + esc(d.honest_note) + "</p>";
          out.innerHTML = h;
        }).catch(function (e) { out.innerHTML = "<p>" + badge("NOT LIVE") + " " + esc("/fabric/try did not answer: " + e.message) + "</p>"; });
      });
    });
    // Optional: run ONE real scenario as the page loads, so a visitor sees the live pipeline decide
    // without clicking. Opt-in per widget via data-c42-autorun="<scenario-id>". Real request; if the
    // endpoint is down it shows NOT LIVE, it never fabricates a verdict.
    var auto = el.getAttribute("data-c42-autorun");
    if (auto !== null) {
      var pick = el.querySelector('button[data-scenario="' + auto.replace(/"/g, "") + '"]') || el.querySelector("button[data-scenario]");
      // Fire as soon as the page paints: the request starts immediately (the round trip is what takes time).
      if (pick) { window.setTimeout(function () { pick.click(); }, 0); }
    }
  }

  /* ---- /now.html: the generated snapshot plus the live table ---- */
  function renderNow(el) {
    nowSnap().then(function (n) {
      var h = '<div class="c42-grid">';
      function card(title, body, src) { h += '<div class="c42-card"><h3>' + esc(title) + "</h3><p>" + body + '</p><div class="c42-src">' + src + "</div></div>"; }
      card("Snapshot generated", esc(n.generated_at), "scripts/cain42_site/build_now.py · " + srcLink("/now.json"));
      card("Source commit (HEAD at build)", '<span class="mono">' + esc(n.repository.head_commit.slice(0, 12)) + "</span> " + esc(n.repository.head_subject), esc(n.repository.head_committed_at));
      card("Gateway process", esc("started " + n.deployment.gateway_started_at + "; the last commit before that start was ") + '<span class="mono">' + esc((n.deployment.commit_at_gateway_start || "").slice(0, 12)) + "</span>" + esc(n.deployment.working_tree_note ? ". " + n.deployment.working_tree_note : ""), "systemd start time vs git log");
      card("Release tag", esc(n.repository.latest_tag ? n.repository.latest_tag + " — " + n.repository.tag_note : "none"), "git tag");
      var m = n.deployment.mode_flags || {};
      card("Enforcement flags in the live process", Object.keys(m).map(function (k) { return '<span class="mono">' + esc(k) + "=" + esc(m[k].value) + "</span>" + (m[k].set ? "" : " (default)"); }).join("<br>"), "read from the running gateway process environment; only these keys");
      card("Hosted pipeline mode", badge(String(n.live.fabric_mode || "unknown").toUpperCase()) + " " + esc((n.live.fabric_enforcing_stages || []).length + " of " + n.live.fabric_stage_count + " stages enforcing: " + (n.live.fabric_enforcing_stages || []).join(", ")), srcLink("/fabric/status"));
      card("Frontier gate", badge(String(n.live.frontier_mode || "unknown").toUpperCase()) + esc(" decision log intact: " + n.live.frontier_decision_log_intact), "/frontier/status (gateway sites)");
      card("Live gateway PBFT node", esc("cluster size " + n.live.cluster_size + ", quorum " + n.live.quorum + ", committed sequence " + n.live.state_proof_sequence + ". /api/v1/cluster/status reports byzantine_f1_readiness=" + n.live.byzantine_f1_readiness + " on basis: " + n.live.byzantine_f1_basis), srcLink("/api/v1/cluster/status"));
      card("Conformance endpoint", esc(n.live.conformance_summary), srcLink("/cain-42/conformance"));
      card("Claims registry", Object.keys(n.claims.by_status).map(function (k) { return badge(k) + " " + n.claims.by_status[k]; }).join(" "), esc("signed " + n.claims.issued_at + " at commit " + n.claims.git_commit.slice(0, 12)));
      h += "</div>";
      if (n.known_limitations && n.known_limitations.length) {
        h += "<h3 class=\"c42-mt24\">Known limitations (from the snapshot)</h3><ul>" + n.known_limitations.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul>";
      }
      el.innerHTML = h;
    }).catch(function (e) { el.innerHTML = "<p>" + badge("NOT LIVE") + " " + esc("/now.json did not load: " + e.message) + "</p>"; });
  }

  // /now.html is one file served by the gateway for two hosts: mark the right site in the header.
  function markSite() {
    var names = { "mcpgate.online": "MCPGate", "cainstudio.online": "CAIN Studio", "clawx.click": "CLAWX" };
    var host = location.hostname.replace(/^www\./, "");
    Array.prototype.forEach.call(document.querySelectorAll(".c42-sites a"), function (a) {
      if (a.hostname === host) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
    var small = document.querySelector(".c42-brand small");
    if (small && names[host]) small.textContent = names[host];
  }
  function boot() {
    markSite();
    Array.prototype.forEach.call(document.querySelectorAll("[data-c42-status]"), function (el) { renderStatus(el); });
    Array.prototype.forEach.call(document.querySelectorAll("[data-c42-try]"), renderTry);
    Array.prototype.forEach.call(document.querySelectorAll("[data-c42-now]"), renderNow);
    Array.prototype.forEach.call(document.querySelectorAll("a[data-evid]"), function (a) { a.setAttribute("href", EVID + a.getAttribute("data-evid")); });
    Array.prototype.forEach.call(document.querySelectorAll(".c42-soak-clock"), soakClock);
  }
  // Live countdown to the end of a running soak (starts in the page, ticks every second).
  // It counts down to the VERDICT time, not to a predicted failure: the outcome is not pre-declared.
  function pad(n, w) { n = String(n); while (n.length < (w || 2)) n = "0" + n; return n; }
  function soakClock(el) {
    if (el._c42t) { clearInterval(el._c42t); }
    var start = Date.parse(el.getAttribute("data-start"));
    var hours = parseFloat(el.getAttribute("data-hours") || "72");
    if (isNaN(start)) { el.textContent = "soak clock: start time unknown"; return; }
    var end = start + hours * 3600 * 1000;
    function tick() {
      var left = end - Date.now();
      if (left <= 0) {
        clearInterval(el._c42t);
        el.innerHTML = "soak run reached its " + hours + "h mark &mdash; verdict pending publication";
        return;
      }
      var s = Math.floor(left / 1000);
      var d = Math.floor(s / 86400); s -= d * 86400;
      var h = Math.floor(s / 3600); s -= h * 3600;
      var m = Math.floor(s / 60); s -= m * 60;
      el.innerHTML = '<b>soak running &mdash; verdict in ' +
        (d > 0 ? d + "d " : "") + pad(h) + ":" + pad(m) + ":" + pad(s) +
        '</b> <span class="c42-clock-note">(72h adversarial run, cain-mr-01; the result is published when it ends)</span>';
    }
    el.classList.add("c42-soak-clock-live");
    tick();
    el._c42t = setInterval(tick, 1000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  window.CAIN42 = { badge: badge, getJSON: getJSON, EVID: EVID, soakClock: soakClock };
})();

/* Keyboard users can scroll code blocks too: a <pre> wider than its box becomes focusable (WCAG 2.1.1). */
(function () {
  function focusable() {
    Array.prototype.forEach.call(document.querySelectorAll("pre"), function (p) {
      if (p.scrollWidth > p.clientWidth + 1 && !p.hasAttribute("tabindex")) {
        p.setAttribute("tabindex", "0"); p.setAttribute("aria-label", "Code sample (scrolls sideways)");
      }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", focusable); else focusable();
  window.addEventListener("load", focusable);
})();

/* Mega-menu (2026-10-14): a <details> element never closes on an outside click, so a visitor who opens a
   panel can get stuck in it. Close on outside click and Escape, and keep only one panel open at a time.
   Also (2026-10-14, laptop fix): the panel is positioned below the whole header, so when the header wraps
   there is a gap between the trigger and the panel. CSS :hover alone drops the panel the moment the pointer
   crosses that gap, which is why the menu "never comes out" on a narrower laptop. We open on hover and only
   close after a short grace period, so a pointer travelling to the panel keeps it open; a click pins it. */
(function () {
  function menus() { return document.querySelectorAll("details.c42-menu"); }
  function closeOthers(keep) {
    menus().forEach(function (d) { if (d !== keep) { d.open = false; delete d.dataset.pinned; } });
  }
  document.addEventListener("click", function (e) {
    menus().forEach(function (d) {
      if (!d.contains(e.target)) { d.open = false; delete d.dataset.pinned; }
    });
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var any = false;
    menus().forEach(function (d) { if (d.open) { d.open = false; delete d.dataset.pinned; any = true; } });
    if (any && document.activeElement && document.activeElement.blur) document.activeElement.blur();
  });
  menus().forEach(function (d) {
    var summary = d.querySelector("summary");
    d.addEventListener("toggle", function () { if (d.open) closeOthers(d); });
    if (summary) {
      // Take over the toggle so a click pins the panel open (a second click closes it).
      summary.addEventListener("click", function (e) {
        e.preventDefault();
        if (d.open && d.dataset.pinned) { d.open = false; delete d.dataset.pinned; }
        else { d.open = true; d.dataset.pinned = "1"; }
      });
    }
    d.addEventListener("focusin", function () { d.open = true; });
    // Hover intent (works with or without a CSS :hover rule; harmless on touch where the click pins it).
    var t = null;
    d.addEventListener("mouseenter", function () {
      if (t) { clearTimeout(t); t = null; }
      if (!d.open) d.open = true;
    });
    d.addEventListener("mouseleave", function () {
      if (d.dataset.pinned || d.contains(document.activeElement)) return;
      if (t) clearTimeout(t);
      t = setTimeout(function () {
        t = null;
        if (!d.dataset.pinned && !d.contains(document.activeElement)) d.open = false;
      }, 320);
    });
  });
})();
