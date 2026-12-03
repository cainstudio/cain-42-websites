/* CAIN-42 AGI-RSI Live Evidence Portal Extension — Maximum Frontier Organism & E83619 Live Lab
 * Renders inside #cain-portal on all 4 homepages (cainstudio.online, mcpgate.online, clawx.click, HF Space).
 * 100% CSP-safe (no inline event handlers or eval).
 */
(function () {
  function mount() {
    var portal = document.getElementById("cain-portal");
    if (!portal || document.getElementById("mfo-portal-live-panel")) return;
    var wrap = portal.querySelector(".cp-w") || portal;

    var box = document.createElement("div");
    box.id = "mfo-portal-live-panel";
    box.className = "mfo-portal-box";

    var head = document.createElement("div");
    head.className = "mfo-portal-head";
    head.innerHTML =
      '<span><span class="mfo-flash-pill">LIVE EVIDENCE FLASH · NEW 2026-11-29</span> ' +
      '<strong>Maximum Frontier Organism + E83619 Closed-Loop Activation</strong></span>' +
      '<span><a href="/mfo.html">Open Full Interactive Hub →</a> · <a href="/mfo-canonical-feed.json">Canonical JSON</a></span>';
    box.appendChild(head);

    var tabs = document.createElement("div");
    tabs.className = "mfo-portal-tabs";
    var body = document.createElement("div");
    body.className = "mfo-portal-body";

    var views = [
      {
        id: "overview",
        label: "16 Gates Snapshot",
        html:
          '<b>6 PASS · 7 PARTIAL · 2 FAIL · 1 BLOCKED</b> (0 inflated grades). ' +
          'PASS: <b>G1</b> Baseline, <b>G2</b> World Model, <b>G4</b> Discovery, <b>G7</b> Continual Digits Retention, <b>G12</b> Research Judgment, <b>G15</b> OMEGA/MCPGate 17/17. ' +
          'Honest FAIL: <b>G9</b> First-Order RSI &amp; <b>G11</b> Multi-Gen Ceiling Plateau. BLOCKED: <b>G14</b> (0 external reviewers). ' +
          '<a href="/mfo.html">Interactive 16-Gate Explorer →</a>'
      },
      {
        id: "e83619",
        label: "E83619 Closed Loop",
        html:
          'Research discovered Gen-1 on UCI Breast Cancer → OMEGA SEAL activated it on real Traefik HTTP logs → ' +
          'operational feedback detected <b>83.3% / 100% FNR</b> → autonomously trained Gen-2 cutting real FNR to <b>5.6% / 13.3%</b> ' +
          '(bal_acc <b>0.573→0.843 / 0.490→0.785</b>) and transferred after SQLite restart to unseen imbalanced UCI Digits 5–9! ' +
          '<a href="/mfo-e83619.html">Interactive 16-Stage Flowchart →</a>'
      },
      {
        id: "causal",
        label: "Causal & VOI Labs",
        html:
          'Engine 1 Bayesian SCM cuts interventional RMSE <b>0.848→0.444</b> (primary) &amp; <b>0.874→0.350</b> (repl), detects 100% abrupt shifts (<b>3.871→0.683</b>), ' +
          'and cuts real UCI Diabetes OOD RMSE <b>1.056→0.842</b>. Engine 2 VOI stops early 100% with <b>0.0 trap spend</b> (6.114 vs Entropy 0.845). ' +
          '<a href="/mfo-causal.html">Causal Lab →</a> · <a href="/mfo-discovery.html">VOI Lab →</a>'
      },
      {
        id: "rsi",
        label: "RSI & Collective",
        html:
          '10 equal-budget arms + 2× compute control on real UCI &amp; Traefik: Level-3 Meta-RSI <code>phi*</code> beat <code>phi0</code> on both salts ' +
          '(<b>+0.00516 / +0.01043</b>, <b>G10 PARTIAL</b>); <code>SPECIALIST_COLLECTIVE</code> led unseen transfer (<b>+0.151 / +0.177</b>); ' +
          'G9/G11 reported honestly as <b>FAIL</b> under frozen prereg thresholds. <a href="/mfo-rsi.html">RSI &amp; Byzantine Charts →</a>'
      },
      {
        id: "gov",
        label: "Governance 17/17",
        html:
          'Production <code>cain_omega_seal.py</code> + SQLite WAL single-use ledger passed <b>17/17</b> adversarial attacks ' +
          '(replay, expired, revoked, forged sig, KILL/post-KILL, 8-thread race, memory-authority &amp; self-promotion refusals). ' +
          'Zero-import <code>OFFLINE_VERIFIER.py</code>: <b>9/9 PASS</b> · <b>13/13 pytest PASS</b>. <a href="/mfo-governance.html">Attack Simulator →</a>'
      }
    ];

    function render(idx) {
      var btns = tabs.querySelectorAll("button");
      for (var i = 0; i < btns.length; i++) {
        btns[i].classList.toggle("active", i === idx);
      }
      body.innerHTML = views[idx].html;
    }

    views.forEach(function (v, idx) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "mfo-portal-tab" + (idx === 0 ? " active" : "");
      b.textContent = v.label;
      b.addEventListener("click", function () { render(idx); });
      tabs.appendChild(b);
    });

    box.appendChild(tabs);
    box.appendChild(body);
    render(0);
    wrap.appendChild(box);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
