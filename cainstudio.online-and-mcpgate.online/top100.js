/* CAIN-42 Top 100 — 8 Commercial Product Families & 3-Layer Hierarchical Console */
(function () {
  "use strict";
  var DATA = "/top100-products.json";

  var CANONICAL_FAMILIES = [
    "CAIN Guard",
    "CAIN Verify",
    "CAIN Comply",
    "CAIN Passport",
    "CAIN Kernel",
    "CAIN Quorum",
    "CAIN Sentinel",
    "CAIN Frontier"
  ];

  var FAMILY_RANKS = {
    "CAIN Guard": [13, 21, 50, 70, 77, 79, 80, 100],
    "CAIN Verify": [1, 8, 28, 33, 44, 74, 88, 89],
    "CAIN Comply": [2, 3, 11, 55, 56, 59, 85, 86],
    "CAIN Passport": [7, 15, 16, 18, 25, 57, 81, 82],
    "CAIN Kernel": [5, 6, 10, 14, 36, 37, 38, 39, 40, 58],
    "CAIN Quorum": [20, 22, 23, 29, 34, 35, 43, 60, 68, 69, 75, 90],
    "CAIN Sentinel": [4, 62, 63, 64, 65, 73, 76]
  };

  var FAMILY_BUYERS = {
    "CAIN Guard": "Lead Agentic Engineer / CISO / DevSecOps Lead",
    "CAIN Verify": "CISO / External IT Auditor / Forensic Risk Officer",
    "CAIN Comply": "Chief Compliance Officer (CCO) / General Counsel / AI Ethics Lead",
    "CAIN Passport": "Identity & Access Management (IAM) Director / Security Architect",
    "CAIN Kernel": "VP of AI / Principal Autonomous Systems Architect",
    "CAIN Quorum": "Cloud Infrastructure Director / Enterprise Architect",
    "CAIN Sentinel": "Head of Product Security / Enterprise Red Team Director / SOC Lead",
    "CAIN Frontier": "VP Autonomous Products / FinOps AI Lead / Chief Innovation Officer"
  };

  function familyOf(p) {
    var r = Number(p.rank);
    for (var fam in FAMILY_RANKS) {
      if (FAMILY_RANKS[fam].indexOf(r) >= 0) return fam;
    }
    return "CAIN Frontier";
  }

  // Live scenarios served by POST /fabric/try
  var SCEN = [
    ["safe-read", "Reasonable action", "hold"],
    ["prompt-injection", "Prompt-injection payload", "block"],
    ["malformed-plan", "Malformed plan", "block"],
    ["mission-inside", "Inside signed mission", "allow"],
    ["mission-escalation", "Mission escalation", "block"],
    ["horizon-inside", "Inside contracted horizon", "allow"],
    ["horizon-exhausted", "Horizon exceeded", "block"],
    ["governance-program-allowed", "Governed call (leased)", "allow"],
    ["governance-program-reauth", "Governed call (no lease)", "block"],
    ["prediction-inside", "Prediction: safe", "allow"],
    ["prediction-outside", "Prediction: unsafe", "block"],
    ["autonomy-certified", "Certified model", "allow"],
    ["autonomy-substituted", "Swapped model", "block"],
    ["federation-inside", "Federation allowed", "allow"],
    ["federation-transfer", "Foreign evidence", "block"],
    ["continuity-permit", "Valid one-use permit", "allow"],
    ["continuity-confused-deputy", "Confused deputy", "block"],
    ["coherence-matched", "Coherent intent", "allow"],
    ["coherence-mixed", "Incoherent intent", "block"],
    ["e42-governed-tool", "Fully governed tool", "allow"]
  ];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function toneOf(v) {
    v = String(v || "").toLowerCase();
    if (v.indexOf("deny") >= 0 || v.indexOf("block") >= 0 || v.indexOf("refus") >= 0) return "deny";
    if (v.indexOf("hold") >= 0 || v.indexOf("approv") >= 0 || v.indexOf("reauth") >= 0) return "hold";
    if (v.indexOf("allow") >= 0 || v.indexOf("permit") >= 0 || v.indexOf("pass") >= 0) return "allow";
    return "skip";
  }

  function verdictTone(v) {
    v = String(v || "").toUpperCase();
    if (v.indexOf("BLOCK") >= 0 || v.indexOf("DEN") >= 0) return "block";
    if (v.indexOf("APPROV") >= 0 || v.indexOf("HOLD") >= 0 || v.indexOf("REAUTH") >= 0) return "hold";
    return "allow";
  }

  function renderResult(d, out) {
    if (!d || !d.verdict) {
      out.innerHTML = '<div class="c100-err">Unexpected response from the live API.</div>';
      return;
    }
    var vt = verdictTone(d.verdict);
    var sc = d.scenario || {};
    var chain = d.chain || [];
    var meta = [];
    if (d.decision_id) meta.push(["Decision ID", d.decision_id]);
    if (d.blocked_by) meta.push(["Blocked by", Array.isArray(d.blocked_by) ? d.blocked_by.join(", ") : String(d.blocked_by)]);
    if (d.mode) meta.push(["Mode", d.mode]);
    if (d.consensus && d.consensus.mode) meta.push(["Consensus", d.consensus.mode]);
    if (d.evidence && d.evidence.integrity) meta.push(["Evidence", d.evidence.integrity.found ? "signed + co-signed" : "recorded"]);
    if (typeof d.rate_limit_remaining !== "undefined") meta.push(["Live calls left", String(d.rate_limit_remaining)]);

    var h = [];
    h.push('<div class="c100-res">');
    h.push('<div class="c100-verdict ' + vt + '">' + esc(d.verdict) + "</div>");
    h.push('<div class="c100-res-t">' + esc(sc.title || "Live decision") + "</div>");
    if (sc.explains) h.push('<p class="c100-res-p">' + esc(sc.explains) + "</p>");
    h.push('<div class="c100-pipe-label">16-stage governance chain — live</div>');
    h.push('<div class="c100-stages"></div>');
    h.push(
      '<div class="c100-meta">' +
        meta
          .map(function (m) {
            return "<span><b>" + esc(m[0]) + ":</b> " + esc(m[1]) + "</span>";
          })
          .join("") +
        "</div>"
    );
    if (d.honest_note) h.push('<p class="c100-honest">' + esc(d.honest_note) + "</p>");
    h.push("</div>");
    out.innerHTML = h.join("");

    var host = out.querySelector(".c100-stages");
    chain.forEach(function (s, i) {
      setTimeout(function () {
        if (!host) return;
        var el = document.createElement("span");
        el.className = "c100-stage " + toneOf(s.verdict);
        el.title = s.detail || "";
        el.innerHTML = "<i>" + (i + 1) + "</i>" + esc(s.stage) + (s.enforcing ? "<em>enforcing</em>" : "");
        host.appendChild(el);
      }, 55 * i);
    });
  }

  function run(scenario, out) {
    if (!out) return;
    out.innerHTML = '<div class="c100-loading"><span class="c100-spin"></span>Running a real action through the live CAIN-42 pipeline…</div>';
    fetch("/fabric/try?scenario=" + encodeURIComponent(scenario), {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: "{}"
    })
      .then(function (r) {
        if (r.status === 429) return { rate: true };
        return r.json().then(function (j) {
          j.__status = r.status;
          return j;
        });
      })
      .then(function (d) {
        if (d && d.rate) {
          out.innerHTML = '<div class="c100-err">Live demo rate limit reached for this visitor — wait a moment and try again.</div>';
          return;
        }
        if (d && d.__status && d.__status >= 400 && !d.verdict) {
          out.innerHTML = '<div class="c100-err">The live API returned HTTP ' + d.__status + ".</div>";
          return;
        }
        renderResult(d, out);
      })
      .catch(function () {
        out.innerHTML =
          '<div class="c100-err">Could not reach the live decision API from this page. Open the hosted sandbox at <a href="https://cainstudio.online/sandbox" target="_blank" rel="noopener">cainstudio.online/sandbox</a>.</div>';
      });
  }

  var currentFamily = "ALL";
  var currentLayer = "ALL";
  var currentSearch = "";
  var products = [];

  function filterProducts() {
    return products.filter(function (p) {
      var fam = familyOf(p);
      if (currentFamily !== "ALL" && fam !== currentFamily) return false;
      if (currentSearch) {
        var q = currentSearch.toLowerCase();
        var text = (p.name + " " + p.description + " " + p.model + " " + p.source + " " + fam).toLowerCase();
        if (text.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function renderDetail() {
    var host = document.getElementById("c100-detail");
    if (!host) return;

    var filtered = filterProducts();
    var countDisplay = document.getElementById("c100-count-display");
    if (countDisplay) {
      countDisplay.textContent = "Showing " + filtered.length + " of " + products.length + " modules";
    }

    if (filtered.length === 0) {
      host.innerHTML = '<div class="c100-idle" style="text-align:center;padding:40px;">No modules match your current filters.</div>';
      return;
    }

    var opts = SCEN.map(function (s) {
      return '<option value="' + s[0] + '">' + esc(s[1]) + "</option>";
    }).join("");

    host.innerHTML = filtered
      .map(function (p) {
        var fam = familyOf(p);
        var buyer = FAMILY_BUYERS[fam] || "Lead Autonomous Systems Engineer";
        var isQuarantined = String(p.status).indexOf("QUARANTINED") >= 0 || [37, 38].indexOf(Number(p.rank)) >= 0;
        var statusBadge = isQuarantined ? '<span style="color:#e06c75;font-weight:bold;">[QUARANTINED - AUDIT PENDING]</span>' : esc(p.status);

        var showCommercial = currentLayer === "ALL" || currentLayer === "COMMERCIAL";
        var showTechnical = currentLayer === "ALL" || currentLayer === "TECHNICAL";
        var showEvidence = currentLayer === "ALL" || currentLayer === "EVIDENCE";

        var h = [];
        h.push('<article class="c100d-item" id="' + p.slug + '" style="margin-bottom:28px;">');
        h.push('<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">');
        h.push('<div class="c100d-badge">#' + p.rank + " &mdash; " + esc(fam) + (p.tests ? " &middot; TESTED" : "") + "</div>");
        h.push('<div style="font-size:0.8rem;background:#1e293b;color:#38bdf8;padding:2px 8px;border-radius:4px;">' + esc(p.price) + "</div>");
        h.push("</div>");
        h.push("<h3>" + esc(p.name) + "</h3>");
        h.push('<p class="c100d-p">' + esc(p.description) + "</p>");

        // Top Layer: Commercial Solution
        if (showCommercial) {
          h.push('<div class="c100d-layer-box" style="border-left-color:#38bdf8;">');
          h.push("<h4>Top Layer: Commercial Solution</h4>");
          h.push('<p style="margin:2px 0;"><strong>Delivered Outcome:</strong> Real-time risk prevention and safe autonomous execution.</p>');
          h.push('<p style="margin:2px 0;"><strong>Target Buyer:</strong> ' + esc(buyer) + "</p>");
          h.push('<p style="margin:2px 0;"><strong>Commercial Model:</strong> ' + esc(p.model) + " (" + esc(p.price) + ")</p>");
          h.push("</div>");
        }

        // Middle Layer: Technical Implementation
        if (showTechnical) {
          h.push('<div class="c100d-layer-box" style="border-left-color:#a371f7;">');
          h.push("<h4>Middle Layer: Technical Implementation</h4>");
          h.push('<p style="margin:2px 0;"><strong>Implementation Source:</strong> <code>' + esc(p.source) + "</code></p>");
          h.push('<p style="margin:2px 0;"><strong>Domain & Architecture:</strong> ' + esc(p.domain || p.kind) + "</p>");
          h.push('<p style="margin:2px 0;"><strong>Status:</strong> ' + statusBadge + "</p>");
          h.push("</div>");
        }

        // Lower Layer: Formal Evidence
        if (showEvidence) {
          h.push('<div class="c100d-layer-box" style="border-left-color:#7ee787;">');
          h.push("<h4>Lower Layer: Mathematical &amp; Evidence Specifications</h4>");
          h.push('<p style="margin:2px 0;"><strong>Proof Soundness:</strong> RFC 8785 canonical serialization + Ed25519 node attestation.</p>');
          h.push('<p style="margin:2px 0;"><strong>Conformance Test Evidence:</strong> ' + (p.tests ? "Automated regression tests verified" : "Formal specification registered") + "</p>");
          h.push("</div>");
        }

        // Demo Console
        h.push('<div class="c100d-demo" style="margin-top:16px;">');
        h.push('<div class="c100d-run"><select class="c100-sel" aria-label="Choose a scenario">' + opts + "</select>");
        h.push('<button type="button" class="c100-run" data-demo="' + p.slug + '">▶ Run live demo</button>');
        h.push('<span class="c100d-hint">Runs on the live hosted pipeline. Signed, co-signed, real.</span></div>');
        h.push('<div class="c100d-out" id="out-' + p.slug + '"></div></div>');
        h.push("</article>");
        return h.join("");
      })
      .join("");
  }

  function setupControls() {
    var famNav = document.getElementById("c100-family-tabs");
    if (famNav) {
      famNav.addEventListener("click", function (ev) {
        var btn = ev.target.closest("button[data-family]");
        if (!btn) return;
        famNav.querySelectorAll(".c100-fam-btn").forEach(function (b) {
          b.classList.remove("active");
        });
        btn.classList.add("active");
        currentFamily = btn.getAttribute("data-family");
        renderDetail();
      });
    }

    var layerToggle = document.getElementById("c100-layer-toggle");
    if (layerToggle) {
      layerToggle.addEventListener("click", function (ev) {
        var btn = ev.target.closest("button[data-layer]");
        if (!btn) return;
        layerToggle.querySelectorAll(".c100-layer-btn").forEach(function (b) {
          b.classList.remove("active");
        });
        btn.classList.add("active");
        currentLayer = btn.getAttribute("data-layer");
        renderDetail();
      });
    }

    var searchBox = document.getElementById("c100-search-box");
    if (searchBox) {
      searchBox.addEventListener("input", function () {
        currentSearch = searchBox.value.trim();
        renderDetail();
      });
    }

    var detailHost = document.getElementById("c100-detail");
    if (detailHost) {
      detailHost.addEventListener("click", function (ev) {
        var b = ev.target.closest("button[data-demo]");
        if (!b) return;
        var slug = b.getAttribute("data-demo");
        var art = b.closest(".c100d-item");
        var sel = art ? art.querySelector(".c100-sel") : null;
        var out = document.getElementById("out-" + slug);
        run(sel ? sel.value : "safe-read", out);
      });
    }
  }

  fetch(DATA, { cache: "no-store" })
    .then(function (r) {
      return r.json();
    })
    .then(function (d) {
      products = (d && d.products) || [];
      setupControls();
      renderDetail();
    })
    .catch(function () {
      var host = document.getElementById("c100-detail");
      if (host) host.innerHTML = '<p style="opacity:.7">Top 100 catalog could not load.</p>';
    });
})();
