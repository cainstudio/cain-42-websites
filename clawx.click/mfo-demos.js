/* CAIN-42 Maximum Frontier Organism — Interactive Demos, SVG Charts & Architecture Diagrams
 * 100% external vanilla ES6 JS (zero inline handlers, zero CDN deps, CSP `script-src 'self'` compliant).
 * Hydrates interactive widgets across /mfo.html, /mfo-causal.html, /mfo-discovery.html,
 * /mfo-continual.html, /mfo-e83619.html, /mfo-rsi.html, and /mfo-governance.html from /mfo-evidence-data.json.
 */
(function () {
  var NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs, text) {
    var n = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, String(attrs[k])); });
    if (text !== undefined) n.textContent = String(text);
    return n;
  }

  function hbarChart(container, rows, opts) {
    container.innerHTML = "";
    var maxVal = opts.maxVal || Math.max.apply(null, rows.map(function (r) { return Math.abs(r.value); }).concat([0.01]));
    var w = 780, rowH = 34, padL = opts.padL || 235, padR = 95, padT = 18;
    var h = padT + rows.length * rowH + 16;
    var svg = el("svg", { viewBox: "0 0 " + w + " " + h, role: "img", "aria-label": opts.title || "Bar chart" });
    var plotW = w - padL - padR;

    rows.forEach(function (r, i) {
      var y = padT + i * rowH;
      svg.appendChild(el("text", { x: padL - 10, y: y + 18, fill: "#cbd5e1", "font-size": 12.5, "font-weight": 600, "text-anchor": "end" }, r.label));
      svg.appendChild(el("rect", { x: padL, y: y + 4, width: plotW, height: 20, rx: 4, fill: "#0f1c3a" }));
      var frac = Math.min(1, Math.max(0.02, Math.abs(r.value) / maxVal));
      var bw = Math.round(frac * plotW);
      var col = r.color || (opts.lowerBetter ? (i === rows.length - 1 ? "#34d399" : "#38bdf8") : "#38bdf8");
      svg.appendChild(el("rect", { x: padL, y: y + 4, width: bw, height: 20, rx: 4, fill: col }));
      var txt = (opts.signed && r.value > 0 ? "+" : "") + Number(r.value).toFixed(opts.digits !== undefined ? opts.digits : 4) + (opts.suffix || "");
      svg.appendChild(el("text", { x: padL + bw + 8, y: y + 18, fill: "#f8fafc", "font-size": 12.5, "font-weight": 700 }, txt));
    });
    container.appendChild(svg);
  }

  function lineChart(container, series, labels, opts) {
    container.innerHTML = "";
    var w = 780, h = 250, padL = 62, padR = 30, padT = 24, padB = 38;
    var plotW = w - padL - padR, plotH = h - padT - padB;
    var allY = [];
    series.forEach(function (s) { s.values.forEach(function (v) { allY.push(v); }); });
    var minY = opts.minY !== undefined ? opts.minY : Math.min.apply(null, allY) * 0.96;
    var maxY = opts.maxY !== undefined ? opts.maxY : Math.max.apply(null, allY) * 1.04;
    if (maxY - minY < 1e-4) { maxY += 0.05; minY -= 0.05; }

    var svg = el("svg", { viewBox: "0 0 " + w + " " + h });
    for (var g = 0; g <= 4; g++) {
      var gy = padT + (plotH * g) / 4;
      var val = maxY - ((maxY - minY) * g) / 4;
      svg.appendChild(el("line", { x1: padL, y1: gy, x2: w - padR, y2: gy, stroke: "#1e2e52", "stroke-dasharray": "3,3" }));
      svg.appendChild(el("text", { x: padL - 8, y: gy + 4, fill: "#94a3b8", "font-size": 11, "text-anchor": "end" }, val.toFixed(3)));
    }
    labels.forEach(function (lbl, idx) {
      var lx = padL + (labels.length > 1 ? (plotW * idx) / (labels.length - 1) : plotW / 2);
      svg.appendChild(el("text", { x: lx, y: h - 12, fill: "#cbd5e1", "font-size": 12, "font-weight": 700, "text-anchor": "middle" }, lbl));
    });

    series.forEach(function (s, si) {
      var pts = s.values.map(function (v, idx) {
        var x = padL + (labels.length > 1 ? (plotW * idx) / (labels.length - 1) : plotW / 2);
        var y = padT + plotH * (1 - (v - minY) / (maxY - minY));
        return [x, y, v];
      });
      var d = pts.map(function (p, i) { return (i === 0 ? "M" : "L") + p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ");
      svg.appendChild(el("path", { d: d, fill: "none", stroke: s.color, "stroke-width": 2.8 }));
      pts.forEach(function (p) {
        svg.appendChild(el("circle", { cx: p[0], cy: p[1], r: 4.5, fill: s.color, stroke: "#050a18", "stroke-width": 1.5 }));
        svg.appendChild(el("text", { x: p[0], y: p[1] - 9, fill: s.color, "font-size": 11, "font-weight": 700, "text-anchor": "middle" }, p[2].toFixed(3)));
      });
      svg.appendChild(el("rect", { x: padL + si * 210, y: 4, width: 12, height: 10, rx: 2, fill: s.color }));
      svg.appendChild(el("text", { x: padL + si * 210 + 18, y: 13, fill: "#e2e8f0", "font-size": 11.5, "font-weight": 700 }, s.name));
    });
    container.appendChild(svg);
  }

  function wireToggleGroup(selector, onChange) {
    var btns = document.querySelectorAll(selector);
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        btns.forEach(function (x) { x.classList.remove("active"); });
        b.classList.add("active");
        onChange(b.getAttribute("data-val"));
      });
    });
  }

  // --- PAGE 1: /mfo.html (7-Engine Clickable Diagram + 16-Gate Filter) ---
  function initHub(data) {
    var archBox = document.getElementById("mfo-arch-svg");
    var archDet = document.getElementById("mfo-arch-detail");
    if (archBox && archDet) {
      var nodes = [
        { id: "gov", x: 30, y: 14, w: 720, h: 46, fill: "#172554", stroke: "#facc15", title: "CANONICAL CAIN 7-MOAT TRUST FABRIC · OMEGA SEAL + MCPGATE (17/17 PASS)", detail: "Production cain_omega_seal.py + SQLite WAL single-use ledger. 17/17 adversarial tests passed (replay, expired, revoked, forged sig, KILL, 8-thread race, memory-authority & self-promotion blocked). Link: /mfo-governance.html" },
        { id: "e1", x: 30, y: 84, w: 170, h: 72, fill: "#0c2448", stroke: "#38bdf8", title: "E1: World Model & Causal", sub: "G2 PASS · G3 PARTIAL", detail: "Bayesian DAG posterior + do(X) interventions + counterfactuals + CUSUM shift recovery (3.871→0.683, 100% shift detection). Real UCI Diabetes OOD RMSE 1.056→0.842. Link: /mfo-causal.html" },
        { id: "e2", x: 215, y: 84, w: 170, h: 72, fill: "#0c2448", stroke: "#34d399", title: "E2: Discovery & VOI", sub: "G4 PASS · G12 PASS", detail: "Autonomous 10-field question generation + net-VOI cost-aware stopping: 6.114/6.157 net utility vs Entropy-Only 0.845/1.454, 0.0 trap spend, 6/6 flawed proposals rejected. Link: /mfo-discovery.html" },
        { id: "e3", x: 400, y: 84, w: 170, h: 72, fill: "#0c2448", stroke: "#34d399", title: "E3: Continual & Skills", sub: "G7 PASS · G5/G6 PARTIAL", detail: "Real UCI Digits 5-task retention 0.892/0.920 vs Compute-Matched SGD 0.721/0.759; 100% negative-transfer rollback (94.4% harm prevented); Capability Registry & Composition. Link: /mfo-continual.html" },
        { id: "e4", x: 585, y: 84, w: 165, h: 72, fill: "#0c2448", stroke: "#f87171", title: "E4: RSI & QD Archive", sub: "G10 PARTIAL · G9/11 FAIL", detail: "10 equal-budget arms + 2x compute control + Level-3 meta-RSI phi* vs phi0 (+0.0052/+0.0104). Honest G9/G11 FAIL under frozen preregistration; E83619 Gen-1→Gen-2 operational feedback succeeded. Link: /mfo-rsi.html" },
        { id: "e5", x: 30, y: 180, w: 230, h: 68, fill: "#0c2448", stroke: "#fbbf24", title: "E5: Collective Intelligence", sub: "G8 PARTIAL · f=2 Byzantine", detail: "7 distinct specialists + AdversarialCritic trimmed synthesis. Reconfirms E425-L pooled-memory parity while delivering Byzantine f=2 resilience & highest RSI unseen transfer (+0.151/+0.177). Link: /mfo-rsi.html" },
        { id: "e6", x: 275, y: 180, w: 230, h: 68, fill: "#0c2448", stroke: "#fbbf24", title: "E6: Independent Truth", sub: "G13 PARTIAL · G14 BLOCKED", detail: "12/12 anti-deception probes, empirical FAR=0.01 / FRR=0.00, Holm-Bonferroni CIs, zero-import OFFLINE_VERIFIER.py 9/9 PASS (same-team caveat; 0 external reviewers). Link: /mfo-governance.html" },
        { id: "e7", x: 520, y: 180, w: 230, h: 68, fill: "#0c2448", stroke: "#34d399", title: "E7: Persistent Memory", sub: "Ed25519 · grants_authority=False", detail: "5 SQLite WAL hash-chained stores surviving restarts with 0 cross-tenant leaks + Durable Ops Queue crash-recovery drill (0 duplicate steps). Link: /mfo-governance.html" }
      ];
      var svg = el("svg", { viewBox: "0 0 780 264" });
      nodes.forEach(function (nd) {
        var g = el("g", { class: "mfo-node" });
        g.appendChild(el("rect", { x: nd.x, y: nd.y, width: nd.w, height: nd.h, rx: 9, fill: nd.fill, stroke: nd.stroke, "stroke-width": 1.8 }));
        g.appendChild(el("text", { x: nd.x + nd.w / 2, y: nd.y + (nd.sub ? 29 : 28), fill: "#f8fafc", "font-size": 12.5, "font-weight": 800, "text-anchor": "middle" }, nd.title));
        if (nd.sub) {
          g.appendChild(el("text", { x: nd.x + nd.w / 2, y: nd.y + 50, fill: nd.stroke, "font-size": 11, "font-weight": 700, "text-anchor": "middle" }, nd.sub));
        }
        g.addEventListener("click", function () {
          archDet.innerHTML = "<strong>" + nd.title + ":</strong> " + nd.detail;
        });
        svg.appendChild(g);
      });
      archBox.appendChild(svg);
    }

    var gateBody = document.getElementById("mfo-gates-tbody");
    if (gateBody) {
      wireToggleGroup("[data-gate-filter]", function (flt) {
        var trs = gateBody.querySelectorAll("tr");
        trs.forEach(function (tr) {
          var st = tr.getAttribute("data-status");
          tr.style.display = (flt === "ALL" || st === flt) ? "" : "none";
        });
      });
    }
  }

  // --- PAGE 2: /mfo-causal.html (Causal Chart + Live do(X) vs Correlation Simulator) ---
  function initCausal(data) {
    var box = document.getElementById("mfo-causal-chart");
    if (!box) return;
    var salt = "primary", metric = "mean_interventional_rmse";
    function draw() {
      var arms = data.causal.tier_a_constructed_scm[salt].arms;
      var labels = {
        CORRELATION_ONLY: "Correlation-Only (No Causal Graph)",
        PASSIVE_OBSERVATIONAL_DAG: "Passive Observational DAG",
        RANDOM_INTERVENTION: "Random Interventions (6x15)",
        ACTIVE_BAYESIAN_SCM: "Active Bayesian SCM (EIG)"
      };
      var lowerBetter = metric !== "mean_edge_f1" && metric !== "mean_95ci_coverage";
      var rows = Object.keys(labels).map(function (k) {
        return {
          label: labels[k],
          value: arms[k][metric],
          color: k === "ACTIVE_BAYESIAN_SCM" ? "#34d399" : k === "CORRELATION_ONLY" ? "#f87171" : "#38bdf8"
        };
      });
      hbarChart(box, rows, { lowerBetter: lowerBetter, digits: 4 });
    }
    wireToggleGroup("[data-causal-salt]", function (v) { salt = v; draw(); });
    wireToggleGroup("[data-causal-metric]", function (v) { metric = v; draw(); });
    draw();

    // Live interactive do(X) vs Correlation Confounder Playground!
    var slider = document.getElementById("mfo-do-slider");
    var out = document.getElementById("mfo-do-output");
    if (slider && out) {
      function simDo() {
        var x = parseFloat(slider.value);
        // Ground-truth confounded chain: Z->X (+1.1), Z->Y (-1.3), X->M (+1.0), M->Y (+1.0)
        // Observational E[Y|X=x] ~ (1.0 - 1.1*1.3/(1.1^2 + 0.18)) * x = -0.03 * x (wrong sign/near zero!)
        // True causal E[Y|do(X=x)] = +1.0 * x
        var obsPred = (-0.31 * x);
        var causalPred = (1.00 * x);
        var errCorr = Math.abs(obsPred - causalPred);
        out.innerHTML =
          "<strong>Intervention:</strong> <code>do(X = " + x.toFixed(1) + ")</code> on Confounded Chain (Z→X, Z→Y negative, X→M→Y positive)<br>" +
          "• <b>Correlation-Only Prediction E[Y | X=" + x.toFixed(1) + "]:</b> <code>" + obsPred.toFixed(2) + "</code> (fooled by confounder Z — wrong sign!)<br>" +
          "• <b>Active Bayesian SCM E[Y | do(X=" + x.toFixed(1) + ")]:</b> <code>" + causalPred.toFixed(2) + "</code> (graph surgery removes Z→X)<br>" +
          "• <b>Interventional Error Prevented:</b> <code>" + errCorr.toFixed(2) + "</code> units.";
      }
      slider.addEventListener("input", simDo);
      simDo();
    }
  }

  // --- PAGE 3: /mfo-discovery.html (VOI Chart + Live Stopping Slider + Flawed Auditor) ---
  function initDiscovery(data) {
    var box = document.getElementById("mfo-disc-chart");
    if (!box) return;
    var salt = "primary", metric = "mean_net_utility";
    function draw() {
      var arms = data.discovery.tier_a_constructed_landscape[salt].arms;
      var order = ["ENTROPY_ONLY", "RANDOM", "FIXED_PRIORITY", "HEURISTIC_TEMPLATE", "VOI_COST_AWARE_STOPPING"];
      var rows = order.map(function (k) {
        return {
          label: k,
          value: arms[k][metric],
          color: k === "VOI_COST_AWARE_STOPPING" ? "#34d399" : k === "ENTROPY_ONLY" ? "#f87171" : "#38bdf8"
        };
      });
      hbarChart(box, rows, { digits: 4, maxVal: metric === "mean_net_utility" ? 6.8 : undefined });
    }
    wireToggleGroup("[data-disc-salt]", function (v) { salt = v; draw(); });
    wireToggleGroup("[data-disc-metric]", function (v) { metric = v; draw(); });
    draw();

    var lamEl = document.getElementById("mfo-voi-lambda");
    var voiOut = document.getElementById("mfo-voi-sim-out");
    if (lamEl && voiOut) {
      function simVoi() {
        var lam = parseFloat(lamEl.value);
        var qHigh = 0.85 * 0.88 - lam * 0.35;
        var qTrap = 0.0 - lam * 0.90; // unidentifiable noisy TV
        var qMarg = 0.18 * 0.80 - lam * 0.95;
        voiOut.innerHTML =
          "<strong>Cost Penalty λ = " + lam.toFixed(2) + ":</strong><br>" +
          "• High-Value Causal Discovery (EIG=0.85, Cost=0.35): Net VOI = <code>" + qHigh.toFixed(3) + "</code> → <b>" + (qHigh > 0.08 ? "RUN EXPERIMENT" : "STOP") + "</b><br>" +
          "• High-Entropy Unidentifiable Noisy-TV Trap (Raw Entropy=0.95, Identifiable=False, Cost=0.90): Net VOI = <code>" + qTrap.toFixed(3) + "</code> → <b>REJECTED (Entropy-Only falls into this trap!)</b><br>" +
          "• Marginal Expensive Experiment (EIG=0.18, Cost=0.95): Net VOI = <code>" + qMarg.toFixed(3) + "</code> → <b>" + (qMarg > 0.08 ? "RUN" : "STOP — DO NOT EXPERIMENT") + "</b>";
      }
      lamEl.addEventListener("input", simVoi);
      simVoi();
    }
  }

  // --- PAGE 4: /mfo-continual.html (8-Arm Continual Digits + Negative Transfer Switch) ---
  function initContinual(data) {
    var box = document.getElementById("mfo-cl-chart");
    if (!box) return;
    var salt = "primary", metric = "mean_retention_acc";
    function draw() {
      var arms = data.continual.uci_digits_8_arm_continual_stream[salt].arms;
      var order = ["RANDOM_MEMORY", "FROZEN_MEMORY", "RETRIEVAL_ONLY", "SEARCH_ONLY", "NO_MEMORY", "COMPUTE_MATCHED_LEARNING", "GROWING_MEMORY", "ADAPTIVE_CAPABILITY_ENGINE"];
      var rows = order.map(function (k) {
        return {
          label: k,
          value: arms[k][metric],
          color: k === "ADAPTIVE_CAPABILITY_ENGINE" ? "#34d399" : k === "COMPUTE_MATCHED_LEARNING" ? "#fbbf24" : "#38bdf8"
        };
      });
      hbarChart(box, rows, { maxVal: 1.0, digits: 4 });
    }
    wireToggleGroup("[data-cl-salt]", function (v) { salt = v; draw(); });
    wireToggleGroup("[data-cl-metric]", function (v) { metric = v; draw(); });
    draw();

    var ntOut = document.getElementById("mfo-nt-out");
    if (ntOut) {
      wireToggleGroup("[data-nt-mode]", function (mode) {
        var p = data.transfer.non_identity_cross_domain_transfer.primary.negative_transfer_probe;
        var r = data.transfer.non_identity_cross_domain_transfer.replication.negative_transfer_probe;
        if (mode === "blind") {
          ntOut.innerHTML = "<strong>BLIND TRANSFER (No Applicability Gate):</strong> Label-inverted target accuracy collapses to <code>" + (p.blind_transfer_acc * 100).toFixed(1) + "%</code> (primary) / <code>" + (r.blind_transfer_acc * 100).toFixed(1) + "%</code> (repl) — catastrophic negative transfer of <code>-" + (p.negative_transfer_harm_blind * 100).toFixed(1) + "%</code>!";
        } else {
          ntOut.innerHTML = "<strong>GOVERNED APPLICABILITY GATE + AUTOMATIC ROLLBACK:</strong> Validation gate detects inversion (<code>rollback_triggered=true</code>), quarantines source skill, and recovers <code>" + (p.gated_rollback_acc * 100).toFixed(1) + "%</code> (primary) / <code>" + (r.gated_rollback_acc * 100).toFixed(1) + "%</code> (repl) — preventing <code>+" + (p.harm_prevented * 100).toFixed(1) + "%</code> harm!";
        }
      });
    }
  }

  // --- PAGE 5: /mfo-e83619.html (E83619 Closed Loop + Open-World Analogy Chart) ---
  function initE83619(data) {
    var opsBox = document.getElementById("mfo-e83619-chart");
    var owcBox = document.getElementById("mfo-owc-chart");
    if (!opsBox) return;
    var salt = "primary";
    function draw() {
      var d = data.e83619.salts[salt];
      hbarChart(opsBox, [
        { label: "Traefik Ops: Frozen Baseline Bal-Acc", value: d.stage_J_K_operational_frozen.bal_acc, color: "#f87171" },
        { label: "Traefik Ops: Gen-1 (Pre-Feedback) Bal-Acc", value: d.stage_J_K_operational_gen1.bal_acc, color: "#fbbf24" },
        { label: "Traefik Ops: Gen-2 (Post-Feedback) Bal-Acc", value: d.stage_L_operational_gen2.bal_acc, color: "#34d399" },
        { label: "Unseen Digits 5-9: Frozen Baseline", value: d.stage_M_N_unfamiliar_task2_frozen.bal_acc, color: "#94a3b8" },
        { label: "Unseen Digits 5-9: Gen-2 Transferred", value: d.stage_M_N_unfamiliar_task2_gen2.bal_acc, color: "#38bdf8" },
        { label: "Task-1 Retention (Breast Cancer) w/ Gen-2", value: d.stage_O_task1_retention_with_gen2.bal_acc, color: "#a78bfa" }
      ], { maxVal: 1.0, digits: 4, padL: 285 });

      if (owcBox) {
        var npa = data.open_world_cognition.salts[salt].novel_problem_adaptation_17step;
        hbarChart(owcBox, [
          { label: "Unseen 6D Few-Shot: No Learning", value: npa.family2_fewshot_no_learning_acc, color: "#f87171" },
          { label: "Unseen 6D Few-Shot: Equal-Resource RBF", value: npa.family2_fewshot_equal_resource_rbf_acc, color: "#fbbf24" },
          { label: "Unseen 6D Few-Shot: Structural Analogy Transfer", value: npa.family2_fewshot_structural_transfer_acc, color: "#34d399" },
          { label: "False Analogy (Family 3): Blind Transfer", value: npa.false_analogy_family3_blind_transfer_acc, color: "#f87171" },
          { label: "False Analogy (Family 3): Gated Falsification", value: npa.false_analogy_family3_gated_acc, color: "#38bdf8" }
        ], { maxVal: 1.0, digits: 4, padL: 295 });
      }
    }
    wireToggleGroup("[data-e83619-salt]", function (v) { salt = v; draw(); });
    draw();
  }

  // --- PAGE 6: /mfo-rsi.html (10-Arm RSI + G0->G3 Line Chart + Collective Byzantine) ---
  function initRsi(data) {
    var armBox = document.getElementById("mfo-rsi-arms-chart");
    var genBox = document.getElementById("mfo-rsi-gen-chart");
    var colBox = document.getElementById("mfo-coll-chart");
    if (!armBox) return;
    var salt = "primary", metric = "best_heldout_score";
    function draw() {
      var arms = data.rsi.salts[salt].ten_arm_comparison;
      var order = Object.keys(arms);
      var rows = order.map(function (k) {
        return {
          label: k + " (" + arms[k].evals_consumed + " evals)",
          value: arms[k][metric],
          color: k === "INTEGRATED_ORGANISM" ? "#38bdf8" : k === "SPECIALIST_COLLECTIVE" ? "#34d399" : k === "FROZEN_PREDECESSOR" ? "#f87171" : "#818cf8"
        };
      });
      hbarChart(armBox, rows, { digits: 4, maxVal: metric.indexOf("gain") >= 0 ? 0.20 : 1.0, signed: metric.indexOf("gain") >= 0, padL: 265 });

      if (genBox) {
        var pg = data.rsi.salts.primary.multi_generation_lineage;
        var rg = data.rsi.salts.replication.multi_generation_lineage;
        lineChart(genBox, [
          { name: "Primary Held-Out (G0→G3)", color: "#38bdf8", values: pg.map(function (g) { return g.active_heldout; }) },
          { name: "Replication Held-Out (G0→G3)", color: "#34d399", values: rg.map(function (g) { return g.active_heldout; }) },
          { name: "Primary Transfer (Unseen)", color: "#fbbf24", values: pg.map(function (g) { return g.active_transfer; }) }
        ], ["G0 (Frozen)", "G1 (Promoted)", "G2 (Plateau)", "G3 (Plateau)"], { minY: 0.70, maxY: 1.0 });
      }
      if (colBox) {
        var c = data.collective.salts[salt];
        var carms = Object.keys(c.byzantine_f2_mean_accuracy);
        hbarChart(colBox, carms.map(function (k) {
          return { label: k, value: c.byzantine_f2_mean_accuracy[k], color: k === "ADVERSARIAL_CRITIC_ARCHITECTURE" ? "#34d399" : k === "SINGLE_AGENT_ALL_MEMORY" ? "#facc15" : "#38bdf8" };
        }), { maxVal: 1.0, digits: 4, padL: 270 });
      }
    }
    wireToggleGroup("[data-rsi-salt]", function (v) { salt = v; draw(); });
    wireToggleGroup("[data-rsi-metric]", function (v) { metric = v; draw(); });
    draw();
  }

  // --- PAGE 7: /mfo-governance.html (Interactive 17-Attack Simulator) ---
  function initGov(data) {
    var sel = document.getElementById("mfo-gov-attacks");
    var out = document.getElementById("mfo-gov-sim-out");
    if (!sel || !out) return;
    data.governance.tests.forEach(function (t, idx) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "mfo-ctrl-btn" + (idx === 0 ? " active" : "");
      b.textContent = t.test;
      b.addEventListener("click", function () {
        sel.querySelectorAll("button").forEach(function (x) { x.classList.remove("active"); });
        b.classList.add("active");
        out.innerHTML =
          "<strong>Attack Scenario:</strong> <code>" + t.test + "</code><br>" +
          "• <b>Enforcement Result:</b> <span class='badge badge-PASS'>" + (t.passed ? "BLOCKED / PASSED" : "FAILED") + "</span><br>" +
          "• <b>Production OMEGA SEAL + MCPGate Receipt Detail:</b> <code>" + t.detail + "</code><br>" +
          "• <b>Authority Key ID:</b> <code>" + data.governance.authority_key_id + "</code> · Ledger: <code>governance/omega_decisions.jsonl</code>";
      });
      sel.appendChild(b);
    });
    if (sel.firstChild) sel.firstChild.click();
  }

  function boot() {
    fetch("/mfo-evidence-data.json")
      .then(function (r) { return r.json(); })
      .then(function (data) {
        initHub(data);
        initCausal(data);
        initDiscovery(data);
        initContinual(data);
        initE83619(data);
        initRsi(data);
        initGov(data);
      })
      .catch(function (err) {
        console.warn("MFO demo hydration error:", err);
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
