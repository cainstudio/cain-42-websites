/* Live-status badges for every product on the cainstudio.online homepage.
   Green "LIVE" (pulsing neon) only when that product's own production route
   answers this visitor's browser right now and passes a product-specific check
   (signed ledger chain valid, heartbeat fresh, container probe live, maturity
   not simulated/hardware-less). Everything else, including any probe that fails
   or times out, gets the amber caution dot. Nothing here is typed by hand as live. */
(function () {
  "use strict";

  var CAUTION_MATURITY = ["SIMULATED", "NO_HARDWARE", "REFERENCE_IMPLEMENTATION", "CALLER_ASSERTED_INPUTS"];

  function css() {
    if (document.getElementById("c42-lb-style")) return;
    var st = document.createElement("style");
    st.id = "c42-lb-style";
    st.textContent =
      ".c42-lb{display:inline-flex;align-items:center;gap:8px;margin-left:12px;vertical-align:middle;" +
      "font:900 .62em/1 system-ui,-apple-system,Segoe UI,sans-serif;letter-spacing:.14em;white-space:nowrap}" +
      ".c42-lb-dot{width:10px;height:10px;border-radius:50%;flex:none}" +
      ".c42-lb-sm{margin-left:6px;gap:5px;font-size:.68em}.c42-lb-sm .c42-lb-dot{width:7px;height:7px}" +
      ".c42-lb-live .c42-lb-dot{background:#39ff14;box-shadow:0 0 6px #39ff14,0 0 14px #39ff14;animation:c42-lb-gdot 2.8s ease-in-out infinite}" +
      ".c42-lb-live .c42-lb-txt{color:#b6ff9e;text-shadow:0 0 4px #39ff14,0 0 10px #39ff14,0 0 22px #39ff14,0 0 40px #1fd60a;" +
      "animation:c42-lb-glow 2.8s ease-in-out infinite}" +
      ".c42-lb-caution .c42-lb-dot{background:#ffb300;box-shadow:0 0 6px #ffb300,0 0 14px #ff9500;animation:c42-lb-adot 2.8s ease-in-out infinite}" +
      "@keyframes c42-lb-glow{0%,100%{text-shadow:0 0 3px #39ff14,0 0 7px #39ff14,0 0 14px #1fd60a;opacity:.85}" +
      "50%{text-shadow:0 0 6px #39ff14,0 0 16px #39ff14,0 0 32px #39ff14,0 0 56px #1fd60a;opacity:1}}" +
      "@keyframes c42-lb-gdot{0%,100%{transform:scale(.85);box-shadow:0 0 4px #39ff14,0 0 8px #39ff14;opacity:.75}" +
      "50%{transform:scale(1.15);box-shadow:0 0 8px #39ff14,0 0 20px #39ff14,0 0 34px #1fd60a;opacity:1}}" +
      "@keyframes c42-lb-adot{0%,100%{transform:scale(.85);box-shadow:0 0 4px #ffb300,0 0 8px #ff9500;opacity:.75}" +
      "50%{transform:scale(1.15);box-shadow:0 0 8px #ffd000,0 0 20px #ffb300,0 0 34px #ff8c00;opacity:1}}" +
      "@media (prefers-reduced-motion:reduce){.c42-lb-dot,.c42-lb-txt{animation:none}}";
    document.head.appendChild(st);
  }

  function badge(heading, live, small) {
    if (!heading) return;
    var old = heading.querySelector(":scope > .c42-lb");
    if (old) old.remove();
    var b = document.createElement("span");
    b.className = "c42-lb " + (live ? "c42-lb-live" : "c42-lb-caution") + (small ? " c42-lb-sm" : "");
    var dot = document.createElement("span");
    dot.className = "c42-lb-dot";
    b.appendChild(dot);
    if (live) {
      var t = document.createElement("span");
      t.className = "c42-lb-txt";
      t.textContent = "LIVE";
      b.appendChild(t);
      b.title = "Live: this product's production route answered your browser just now";
    } else {
      b.title = "Caution: not confirmed live by a production check";
      b.setAttribute("aria-label", "caution");
    }
    heading.appendChild(b);
  }

  var cache = {};
  function getJSON(url) {
    if (!cache[url]) {
      var ctl = window.AbortController ? new AbortController() : null;
      var timer = ctl ? setTimeout(function () { ctl.abort(); }, 10000) : null;
      cache[url] = fetch(url, { cache: "no-store", credentials: "omit", headers: { Accept: "application/json" },
                                signal: ctl ? ctl.signal : undefined })
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .finally(function () { if (timer) clearTimeout(timer); });
    }
    return cache[url];
  }

  // Resolve a check to true/false; any error is caution, never live.
  function check(url, ok) {
    return getJSON(url).then(function (d) { return !!ok(d); }).catch(function () { return false; });
  }

  function apply(heading, promise, small) {
    if (!heading) return;
    promise.then(function (live) { badge(heading, live, small); });
  }

  function h2(id) { var s = document.getElementById(id); return s && s.querySelector("h2"); }

  var ledgerOk = function (d) { return d.chain && d.chain.valid === true && d.ledger && d.ledger.records > 0; };
  var hasEngine = function (d) { return typeof d.engine === "string" && d.engine.length > 0; };
  var operational = function (d) { return d.status === "OPERATIONAL"; };

  var catalog = getJSON("/catalog").then(function (d) {
    var m = {};
    (d.services || []).forEach(function (s) {
      m[s.slug] = s.available === true && s.status === "live" && !/not deployed/i.test(s.description || "");
    });
    return m;
  }).catch(function () { return {}; });
  var ALIASES = { "multi-agent-incident-tracer": "multi-agent-failure-tracer" };   // main.py SERVICE_SLUG_ALIASES
  function inCatalog(slugs) {
    return catalog.then(function (m) { return slugs.every(function (s) { return m[ALIASES[s] || s] === true; }); });
  }

  var quorumLive = function (d) { return d.health === "HEALTHY" || d.health === "DEGRADED"; };

  var badged = typeof WeakSet === "function" ? new WeakSet() : null;
  function services() {
    Array.prototype.forEach.call(document.querySelectorAll('a[href^="/service/"]'), function (a) {
      if (badged) { if (badged.has(a)) return; badged.add(a); }
      var slug = a.getAttribute("href").replace(/^\/service\//, "").split(/[?#\/]/)[0];
      if (!slug) return;
      var card = a.closest(".c42-card");
      if (card) {
        var h = card.querySelector("h3");
        if (h && !h.querySelector(":scope > .c42-lb")) apply(h, inCatalog([slug]));
        return;
      }
      if (a.querySelector(".c42-lb")) return;
      apply(a, inCatalog([slug]), true);
    });
  }

  function run() {
    css();

    // Flagship sections, each with its own production route.
    apply(h2("quorum-qaas"), check("/api/v1/quorum/status", quorumLive));
    apply(h2("keystone"), check("/keystone/stats", ledgerOk));
    apply(h2("mcpgate-keystone"), check("/mcpgate-keystone/stats", ledgerOk));
    apply(h2("mcp-attestor"), check("/mcp-attestor/stats", ledgerOk));
    apply(h2("vericoding-keystone"), check("/vericoding-keystone/stats", ledgerOk));
    apply(h2("codebase-scan"), check("/evidence/keystone-codebase-scan-live.json", function (d) {
      return Date.now() - Date.parse(d.last_checked_at) < 5 * 60 * 1000;   // the 42 s timer is running
    }));

    // Guards (carve-outs).
    var guards = {
      "carveout-autonomy-section": ["/api/v1/autonomy-guards/drone-airspace/status", hasEngine],
      "carveout-a2a-section": ["/api/v1/a2a-trust-guard/status", hasEngine],
      "carveout-browserfirewall-section": ["/api/v1/browser-agent-firewall/status", hasEngine],
      "carveout-paymentmandate-section": ["/api/v1/payment-mandate-guard/status", hasEngine],
      "carveout-guardstack-section": ["/api/v1/mcpgate/guard-stack/status", hasEngine],
      "carveout-supplychain-section": ["/api/v1/supply-chain-guard/status", hasEngine],
      "carveout-trifecta-section": ["/api/v1/trifecta-guard/status", hasEngine],
      "carveout-toolguard-section": ["/api/v1/mcp-tool-guard/status", hasEngine],
      "carveout-killswitch-section": ["/api/v1/quarantine/status", function (d) { return d.ledger && d.ledger.ok === true; }],
      "carveout-skillsandbox-section": ["/api/v1/clawx/skills/catalog", function (d) {
        var list = Array.isArray(d) ? d : (d.skills || d.catalog || []);
        return list.length > 0;
      }],
      "carveout-memoryfirewall-section": ["/api/v1/memory-firewall/status", operational],
      "carveout-swarmcollusion-section": ["/api/v1/swarm-collusion/status", operational]
    };
    Object.keys(guards).forEach(function (id) { apply(h2(id), check(guards[id][0], guards[id][1])); });

    // No production check that earns LIVE: a human-led service, a browser demo
    // that does not run the SDK, and a wizard whose empty assessment scores 100%.
    ["cain-guard-section", "compliance-wizard-promo"].forEach(function (id) { badge(h2(id), false); });
    var audits = document.getElementById("commercial-audits-section");
    if (audits) Array.prototype.forEach.call(audits.querySelectorAll("h3"), function (h) { badge(h, false); });

    // Premier Suite cards.
    var premier = {
      "premier-falsework": inCatalog(["cainwitness"]),
      "premier-scenic": inCatalog(["trajectorygate"]),
      "premier-nullius": check("/fabric/atlas/status", function (d) { return d.grants_authority === false; }),
      "premier-sallyport": inCatalog(["talos-coder"]),
      "premier-quorum-qaas": check("/api/v1/quorum/status", quorumLive)
    };
    Object.keys(premier).forEach(function (id) {
      var c = document.getElementById(id);
      apply(c && c.querySelector("h3"), premier[id]);
    });

    // Frontier products: route answers and the engine does not declare itself
    // simulated, hardware-less, a reference implementation or caller-asserted.
    var frontier = [["OpenShell", "openshell"], ["MemVault", "memvault"], ["VIGIL", "vigil"], ["SCITT", "scitt"],
      ["Hardware Sentry", "hardware-sentry"], ["RIG:", "rig"], ["Digital Twin", "digital-twin"],
      ["ExploitGym", "exploit-shield"], ["Epistemic Quorum", "epistemic-quorum"], ["Steganographic", "steganography"],
      ["Proof-Carrying", "pcc"], ["Speculative", "speculative"], ["Cartel", "cartel"], ["PolicyForge", "policy-forge"],
      ["Actuation", "actuation"], ["zkAgent", "zk"], ["PathCorrection", "path-correction"],
      ["LatentGuard", "latent-guard"], ["SwarmGossip", "swarm-gossip"], ["CXL-Sentry", "cxl-sentry"]];
    var fp = document.getElementById("frontier-products");
    if (fp) Array.prototype.forEach.call(fp.querySelectorAll("h3"), function (h) {
      var hit = frontier.filter(function (f) { return h.textContent.indexOf(f[0]) >= 0; })[0];
      if (!hit) { badge(h, false); return; }
      apply(h, check("/fabric/" + hit[1] + "/status", function (d) {
        return d.status === "operational" && CAUTION_MATURITY.indexOf(d.maturity) < 0;
      }));
    });

    // Hosted services: the gateway's 60 s probe of that service's container.
    // Cards get the badge on their heading; inline service links (menus, ticker,
    // lists, including ones other scripts add later) get a compact one.
    services();
    var pending = null;
    new MutationObserver(function () {
      if (pending) return;
      pending = setTimeout(function () { pending = null; services(); }, 250);
    }).observe(document.body, { childList: true, subtree: true });



    // Capability cards: the "Live" ones are re-checked against the endpoint or
    // service their signed capability audit names; every other card is caution.
    var capProbe = {
      "TEE Attestation": inCatalog(["tee-verifier"]),
      "PBFT Cluster": check("/api/v1/quorum/status", quorumLive),
      "Global Trust Mesh": check("/api/v1/quorum/status", quorumLive),
      "Production Cluster": check("/fabric/status", function (d) { return !!d.dependencies; }),
      "Agent Hypervisor (ZoD)": check("/api/v1/mcpgate/guard-stack/status", hasEngine),
      "Sovereign AI Control": check("/api/v1/control/sovereign/status", function (d) { return !!d.timestamp; }),
      "Shadow AI Discovery": inCatalog(["shadow-agent-scanner"]),
      "Autonomic Self-Healing": check("/api/v1/quarantine/status", function (d) { return d.ledger && d.ledger.ok === true; }),
      "Multi-Jurisdiction Compliance": inCatalog(["legal-auditor"]),
      "A2A + MCP Protocol": check("/api/v1/a2a-trust-guard/status", hasEngine),
      "Third-Party AI Governance": check("/api/v1/mcp-tool-guard/status", hasEngine),
      "Delegation Marketplace": inCatalog(["agent-marketplace"]),
      "Agent SRE": inCatalog(["agent-debugger", "observability"]),
      "Vertical Solutions": check("/api/v1/marketplace/packs", function (d) { return (d.packs || d.items || d).length > 0; }),
      "Policy Cards": check("/fabric/policy-cards", function (d) { return !!d; })
    };
    var caps = document.getElementById("capabilities");
    if (caps) Array.prototype.forEach.call(caps.querySelectorAll(".c42-card"), function (card) {
      var h = card.querySelector("h3"), eb = card.querySelector(".c42-eyebrow");
      if (!h || h.querySelector(":scope > .c42-lb")) return;
      var name = h.textContent.trim(), probe = capProbe[name];
      if (eb && eb.textContent.trim() === "Live" && probe) apply(h, probe);
      else badge(h, false);
    });

    // Top 100: IP and commercial candidates with no production check behind them.
    badge(h2("cain-top100"), false);
    var t100 = document.getElementById("cain-top100");
    if (t100) {
      var mark = function () {
        Array.prototype.forEach.call(t100.querySelectorAll("article.c100d-item > h3, article.tg-card > h3"), function (h) {
          if (!h.querySelector(":scope > .c42-lb")) badge(h, false);
        });
      };
      mark();
      new MutationObserver(mark).observe(t100, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();
