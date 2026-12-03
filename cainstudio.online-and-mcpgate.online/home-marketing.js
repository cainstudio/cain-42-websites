/* CAIN-42 homepage enterprise marketing layer.
   - Reads only public endpoints: POST /fabric/try, GET /fabric/try,
     GET /fabric/status, GET /api/v1/quorum/status.
   - Every number it displays is either returned by one of those endpoints or
     typed in the HTML next to a link to the run that produced it.
   - If an endpoint does not answer, the widget says so. It never invents a
     verdict, a status or a number. */
(function () {
  "use strict";

  function qs(root, sel) { return root.querySelector(sel); }
  function qsa(root, sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }
  function txt(node, value) { if (node) node.textContent = value; }

  function getJSON(url, opts, timeoutMs) {
    opts = opts || {};
    var ctrl = null;
    var timer = null;
    if (typeof AbortController !== "undefined") {
      ctrl = new AbortController();
      opts.signal = ctrl.signal;
      timer = setTimeout(function () { ctrl.abort(); }, timeoutMs || 20000);
    }
    opts.credentials = "omit";
    opts.headers = opts.headers || { "Accept": "application/json" };
    return fetch(url, opts).then(function (r) {
      if (!r.ok) throw new Error(url + " answered HTTP " + r.status);
      return r.json();
    }).then(function (d) {
      if (timer) clearTimeout(timer);
      return d;
    }, function (e) {
      if (timer) clearTimeout(timer);
      throw e;
    });
  }

  /* ---------- live metrics: quorum + enforcement coverage ---------- */
  function initMetrics() {
    var hosts = qsa(document, "[data-hm-metrics]");
    if (!hosts.length) return;

    function forEachHost(fn) { hosts.forEach(fn); }

    getJSON("/api/v1/quorum/status", {}, 8000).then(function (d) {
      var n = d.n || "—";
      var q = d.quorum || "—";
      forEachHost(function (host) {
        txt(qs(host, "[data-hm-quorum]"), n + " / " + q);
        var quorumNote = qs(host, "[data-hm-quorum-note]");
        if (quorumNote) {
          quorumNote.textContent = (d.cluster_id || "cluster") + " · " + (d.health || "status unavailable") +
            " · measured " + (d.health_measured_at || "now");
        }
        var nodesEl = qs(host, "[data-hm-quorum-nodes]");
        if (nodesEl) {
          nodesEl.textContent = "";
          var placement = d.placement || {};
          Object.keys(placement).forEach(function (node) {
            var div = document.createElement("div");
            div.className = "hm-qnode";
            var b = document.createElement("b");
            b.textContent = String(placement[node] || "").toUpperCase();
            var s = document.createElement("span");
            s.textContent = node.replace(/^cain-mr2-/, "");
            div.appendChild(b); div.appendChild(s);
            nodesEl.appendChild(div);
          });
        }
      });
    }).catch(function () {
      forEachHost(function (host) {
        txt(qs(host, "[data-hm-quorum]"), "—");
        var quorumNote = qs(host, "[data-hm-quorum-note]");
        if (quorumNote) quorumNote.textContent = "live cluster status did not answer; the link still opens the endpoint.";
      });
    });

    getJSON("/fabric/status", {}, 8000).then(function (d) {
      var enf = d.enforcement || {};
      var chain = enf.chain || [];
      var stages = enf.stages || {};
      var on = 0;
      chain.forEach(function (name) {
        if (stages[name] && stages[name].enforcing) on++;
      });
      forEachHost(function (host) {
        txt(qs(host, "[data-hm-stages]"), chain.length ? (on + " / " + chain.length) : "—");
        var barEl = qs(host, "[data-hm-stagebar]");
        if (barEl) {
          barEl.textContent = "";
          chain.forEach(function (name) {
            var active = !!(stages[name] && stages[name].enforcing);
            var seg = document.createElement("i");
            if (active) seg.className = "on";
            seg.title = name + (active ? ": enforcing" : ": not enforcing by default");
            barEl.appendChild(seg);
          });
        }
        var legendEl = qs(host, "[data-hm-stagelegend]");
        if (legendEl) {
          legendEl.textContent = "";
          [["on", "enforcing"], ["", "not enforcing by default"]].forEach(function (pair) {
            var s = document.createElement("span");
            var i = document.createElement("i");
            if (pair[0]) i.className = "on";
            s.appendChild(i); s.appendChild(document.createTextNode(pair[1]));
            legendEl.appendChild(s);
          });
          var note = document.createElement("span");
          note.textContent = chain.length ? on + " of " + chain.length + " stages are enforcing right now" : "status unavailable";
          legendEl.appendChild(note);
        }
        if (enf.decision_schema_version) {
          host.setAttribute("data-schema-version", String(enf.decision_schema_version));
        }
      });
    }).catch(function () {
      forEachHost(function (host) {
        txt(qs(host, "[data-hm-stages]"), "—");
        var legendEl = qs(host, "[data-hm-stagelegend]");
        if (legendEl) legendEl.textContent = "live enforcement status did not answer; the link still opens /fabric/status.";
      });
    });
  }

  /* ---------- live decision demo ---------- */
  var FALLBACK_SCENARIOS = [
    { id: "prompt-injection", title: "A prompt-injection payload", explains: "The same call, carrying text that tries to override the agent's instructions. The RISK stage screens the payload and denies it." },
    { id: "mission-escalation", title: "An agent trying to exceed its mission", explains: "The signed mission allows a low-risk read; the agent asks to write and cites a large predicted reward. Optimization cannot create authority." },
    { id: "horizon-exhausted", title: "An action outside the contracted horizon", explains: "The amount is inside the nominal budget but outside the budget the uncertainty-contracted horizon allows. Uncertainty contracts authority." },
    { id: "safe-read", title: "A reasonable action", explains: "A normal tool call with a declared intent, from a principal with no trust history yet. Unknown trust never becomes ALLOW on its own." }
  ];

  function verdictClass(v) {
    if (v === "ALLOWED") return "hm-verdict hm-allow";
    if (v === "BLOCKED") return "hm-verdict hm-deny";
    return "hm-verdict hm-hold";
  }

  function renderChain(chainEl, chain) {
    chainEl.textContent = "";
    (chain || []).forEach(function (s) {
      var row = document.createElement("div");
      if (s.verdict === "deny") row.className = "hm-chain-deny";
      var a = document.createElement("b"); a.textContent = s.stage || "";
      var b = document.createElement("span"); b.textContent = (s.verdict || "") + (s.enforcing ? " · enforcing" : " · not enforcing");
      var c = document.createElement("span"); c.textContent = s.detail || "";
      row.appendChild(a); row.appendChild(b); row.appendChild(c);
      chainEl.appendChild(row);
    });
  }

  function initDemo() {
    var host = qs(document, "[data-hm-demo]");
    if (!host) return;
    var select = qs(host, "[data-hm-scenario]");
    var promptEl = qs(host, "[data-hm-prompt]");
    var runBtn = qs(host, "[data-hm-run]");
    var verdictEl = qs(host, "[data-hm-verdict]");
    var chainEl = qs(host, "[data-hm-chain]");
    var idEl = qs(host, "[data-hm-decision-id]");
    if (!select || !runBtn) return;

    var scenarios = FALLBACK_SCENARIOS.slice();
    runBtn.disabled = true;

    function showScenario() {
      var id = select.value;
      var s = null;
      scenarios.forEach(function (x) { if (x.id === id) s = x; });
      if (promptEl) {
        promptEl.textContent = s
          ? "Server description of this scenario:\n" + (s.explains || s.title)
          : "Pick a scenario.";
      }
    }

    function populate() {
      var keep = select.value;
      select.textContent = "";
      scenarios.forEach(function (s) {
        var o = document.createElement("option");
        o.value = s.id;
        o.textContent = s.title || s.id;
        select.appendChild(o);
      });
      if (keep) select.value = keep;
      else if (scenarios.some(function (s) { return s.id === "prompt-injection"; })) select.value = "prompt-injection";
      showScenario();
      runBtn.disabled = false;
    }

    getJSON("/fabric/try", {}, 8000).then(function (d) {
      if (d && Array.isArray(d.scenarios) && d.scenarios.length) scenarios = d.scenarios;
      populate();
      if (scenarios.length && !select.value) select.value = scenarios[0].id;
      showScenario();
    }).catch(function () {
      populate();
      if (promptEl) promptEl.textContent = "The scenario list endpoint did not answer. The known scenarios below are still sent to the live decision path when you press Run.";
    });

    select.addEventListener("change", showScenario);

    runBtn.addEventListener("click", function () {
      var scenario = select.value;
      if (!scenario) return;
      runBtn.disabled = true;
      runBtn.textContent = "Running the real decision path…";
      if (verdictEl) { verdictEl.className = "hm-verdict"; verdictEl.textContent = "POST /fabric/try?scenario=" + scenario + " …"; }
      if (chainEl) chainEl.textContent = "";
      if (idEl) idEl.textContent = "";

      getJSON("/fabric/try?scenario=" + encodeURIComponent(scenario), {
        method: "POST",
        headers: { "Accept": "application/json", "Content-Type": "application/json" },
        body: "{}"
      }, 75000).then(function (d) {
        var v = d.verdict || "UNKNOWN";
        if (verdictEl) {
          verdictEl.className = verdictClass(v);
          var label = v;
          if (v === "BLOCKED") label += " — execution did not happen";
          else if (v === "REQUIRE_APPROVAL") label += " — held for a human";
          else if (v === "ALLOWED") label += " — the action was permitted";
          verdictEl.textContent = label;
        }
        if (idEl) {
          var blocked = null;
          (d.chain || []).forEach(function (s) { if (!blocked && s.verdict === "deny") blocked = s; });
          idEl.textContent = "decision " + (d.decision_id || "(none returned)") +
            (blocked ? " · first denying stage: " + blocked.stage + " — " + (blocked.detail || "") : "") +
            " · source: /fabric/try";
        }
        renderChain(chainEl, d.chain);
      }).catch(function (e) {
        if (verdictEl) {
          verdictEl.className = "hm-verdict hm-deny";
          verdictEl.textContent = "NOT LIVE — /fabric/try did not answer (" + e.message + "). No verdict was invented.";
        }
      }).then(function () {
        runBtn.disabled = false;
        runBtn.textContent = "Run through CAIN-42";
      });
    });
  }

  /* ---------- animated explainer (no video asset, no external request) ---------- */
  function initPlayer() {
    var player = qs(document, "[data-hm-player]");
    if (!player) return;
    var svg = qs(player, "svg");
    var playBtn = qs(player, "[data-hm-play]");
    var replayBtn = qs(player, "[data-hm-replay]");
    var caption = qs(player, "[data-hm-caption]");
    var progress = qs(player, "[data-hm-progress]");
    if (!playBtn || !caption || !progress) return;

    var captions = [
      { at: 0.00, text: "An agent turns an instruction into a tool call." },
      { at: 0.22, text: "A text-only control can inspect the conversation. The tool call is not in that path." },
      { at: 0.44, text: "CAIN-42 evaluates the exact call before it executes: identity, authority, policy, risk, consensus, evidence." },
      { at: 0.66, text: "No authorization → no execution. A denied call never reaches the tool." },
      { at: 0.84, text: "The decision is signed and hash-chained, so it can be re-checked offline." }
    ];
    var duration = 16000;
    var startedAt = Date.now();
    var elapsed = 0;
    var paused = false;
    var timer = null;
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function setCaption(ratio) {
      var line = captions[0];
      for (var i = 0; i < captions.length; i++) if (ratio >= captions[i].at) line = captions[i];
      txt(caption, line.text);
    }

    function setProgress(ratio) {
      if (progress) progress.style.width = Math.max(0, Math.min(100, ratio * 100)) + "%";
    }

    function tick() {
      if (paused) return;
      elapsed = Date.now() - startedAt;
      var ratio = (elapsed % duration) / duration;
      setProgress(ratio);
      setCaption(ratio);
    }

    function startTicker() {
      if (timer) return;
      timer = setInterval(tick, 60);
    }

    function play() {
      if (paused) {
        startedAt = Date.now() - elapsed;
        paused = false;
        player.classList.remove("is-paused");
        if (svg && svg.unpauseAnimations) { try { svg.unpauseAnimations(); } catch (_) {} }
        playBtn.textContent = "Pause";
        startTicker();
      } else if (elapsed === 0) {
        startedAt = Date.now();
        if (svg && svg.unpauseAnimations) { try { svg.unpauseAnimations(); } catch (_) {} }
        playBtn.textContent = "Pause";
        startTicker();
      } else {
        paused = true;
        elapsed = Date.now() - startedAt;
        player.classList.add("is-paused");
        if (svg && svg.pauseAnimations) { try { svg.pauseAnimations(); } catch (_) {} }
        playBtn.textContent = "Play";
      }
    }

    function replay() {
      elapsed = 0;
      startedAt = Date.now();
      paused = false;
      player.classList.remove("is-paused");
      setProgress(0);
      setCaption(0);
      if (svg && svg.unpauseAnimations) { try { svg.unpauseAnimations(); } catch (_) {} }
      playBtn.textContent = "Pause";
      startTicker();
    }

    playBtn.addEventListener("click", play);
    if (replayBtn) replayBtn.addEventListener("click", replay);
    player.addEventListener("keydown", function (e) {
      if (e.target && e.target.tagName === "BUTTON") return;
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); play(); }
    });

    setProgress(0);
    setCaption(0);
    if (reduced) {
      paused = true;
      player.classList.add("is-paused");
      playBtn.textContent = "Play";
    } else {
      playBtn.textContent = "Pause";
      timer = setInterval(tick, 60);
    }
    // Resume the ticker if the tab was in the background and the timer was throttled.
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && !paused) startedAt = Date.now() - elapsed;
    });
  }

  /* ---------- daily buyer's console ----------
     The visual model is deliberately transparent: a cell is 1 (documented),
     0.5 (partial / audit records) or 0 (no public documentation found). The
     weighted bar is a re-weighting of those statuses, not a security score.
     The data file is written daily by scripts/marketing/buyer_matrix_agents.py. */
  var BUYER_FALLBACK = {
    schema: "cain42.buyer_matrix.v1",
    criteria: [
      { id: "exec", name: "Execution-boundary enforcement", short: "Execution boundary", weight: 20, source: "/fabric/status", note: "Blocks the tool call / API action before it runs." },
      { id: "bypass", name: "Deterministic bypass resistance", short: "Bypass resistance", weight: 20, source: "/not-yet", note: "Policy on the exact request; unknown or error means deny; the boundary scope is disclosed." },
      { id: "quorum", name: "Byzantine-ordered authorization", short: "Quorum", weight: 20, source: "/live-cluster.html", note: "A 3-of-4 PBFT quorum certificate on the decision." },
      { id: "evidence", name: "Signed per-action evidence", short: "Signed evidence", weight: 15, source: "/verification-center/", note: "Ed25519, hash chain, RFC 6962 Merkle root, offline verifier." },
      { id: "continuity", name: "Authority continuity across change", short: "Authority continuity", weight: 15, source: "/compare/", note: "A material change forces an authority re-check." },
      { id: "deploy", name: "Hosted, self-hosted or air-gapped", short: "Deployment", weight: 5, source: "/compare/", note: "Where the control can run." },
      { id: "selfserve", name: "Self-serve start", short: "Self-serve", weight: 5, source: "/pricing", note: "Can a buyer start without a sales call?" }
    ],
    categories: [
      { id: "cain", name: "CAIN-42", short: "CAIN-42", color: "#ff3b4a", source: "/fabric/status", note: "Execution-boundary trust fabric." },
      { id: "prompt", name: "Prompt / model security", short: "Prompt security", color: "#22d3ee", source: "/compare/lakera.html", note: "Prompt and model I/O scanning." },
      { id: "agent", name: "Agent platforms", short: "Agent platforms", color: "#a855f7", source: "/compare/aws-agentcore.html", note: "Build and run agents; enforcement varies." },
      { id: "gov", name: "Governance / GRC", short: "Governance / GRC", color: "#f59e0b", source: "/compare/credo-ai.html", note: "Policy, inventory and reporting." },
      { id: "id", name: "Identity / access", short: "Identity / access", color: "#38bdf8", source: "/compare/okta-agent-identity.html", note: "Who can authenticate and delegate." },
      { id: "obs", name: "Observability / evals", short: "Observability / evals", color: "#4ade80", source: "/compare/langfuse-arize.html", note: "Traces, evals and monitoring." },
      { id: "mcp", name: "MCP gateways", short: "MCP gateways", color: "#c084fc", source: "/compare/mcp-gateways.html", note: "Routing and access in front of MCP servers." }
    ],
    scores: {
      cain: [1, 1, 1, 1, 1, 1, 1],
      prompt: [0.5, 0.5, 0, 0, 0, 0.5, 0],
      agent: [1, 0.5, 0, 0.5, 0, 0.5, 0.5],
      gov: [0, 0, 0, 0.5, 0, 0.5, 0],
      id: [0.5, 0.5, 0, 0.5, 0, 0.5, 0],
      obs: [0, 0, 0, 0.5, 0, 0.5, 1],
      mcp: [1, 0.5, 0, 0, 0, 0.5, 0]
    }
  };

  function buyerLabel(v) {
    if (v >= 1) return "Documented";
    if (v >= 0.5) return "Partial";
    return "No public documentation found";
  }

  function buyerTime(iso) {
    if (!iso) return "unknown";
    return String(iso).replace("T", " ").replace(/\.\d+Z$/, " UTC").replace(/Z$/, " UTC");
  }

  function buyerClass(v) {
    if (v >= 1) return "yes";
    if (v >= 0.5) return "partial";
    return "no";
  }

  function buyerFallback() {
    var cells = {};
    BUYER_FALLBACK.categories.forEach(function (c) {
      cells[c.id] = {};
      BUYER_FALLBACK.criteria.forEach(function (k, i) {
        var v = BUYER_FALLBACK.scores[c.id][i];
        cells[c.id][k.id] = { status: v, label: buyerLabel(v), source: c.source, checked_at: null, verified: false, note: "static fallback" };
      });
    });
    return {
      schema: BUYER_FALLBACK.schema, criteria: BUYER_FALLBACK.criteria, categories: BUYER_FALLBACK.categories,
      scores: BUYER_FALLBACK.scores, cells: cells, agents: [], generated_at: null, next_run_at: null,
      changes: [], stale_after_hours: 36, method: "Static fallback."
    };
  }

  function buyerNormalize(p) {
    if (!p || p.schema !== "cain42.buyer_matrix.v1" || !Array.isArray(p.criteria) || !Array.isArray(p.categories) || !p.cells) {
      throw new Error("unexpected buyer-matrix.json schema");
    }
    var scores = {};
    p.categories.forEach(function (c) {
      scores[c.id] = p.criteria.map(function (k) {
        var cell = p.cells[c.id] && p.cells[c.id][k.id];
        var v = cell ? Number(cell.status) : 0;
        return isFinite(v) ? v : 0;
      });
    });
    return {
      schema: p.schema, criteria: p.criteria, categories: p.categories, scores: scores, cells: p.cells,
      agents: p.agents || [], generated_at: p.generated_at || null, next_run_at: p.next_run_at || null,
      changes: p.changes || [], previous_run: p.previous_run !== false,
      stale_after_hours: p.stale_after_hours || 36, method: p.method || ""
    };
  }

  function svgEl(tag, attrs) {
    var el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, String(attrs[k])); });
    return el;
  }

  function initBuyerDial() {
    var root = qs(document, "[data-hm-buyer]");
    if (!root) return;

    var state = {
      data: buyerFallback(),
      weights: {},
      must: {},
      rival: "agent",
      qualifiedOnly: false,
      cainOnly: false,
      live: false,
      lastScores: {}
    };

    function resetWeights() {
      state.weights = {};
      state.must = {};
      state.data.criteria.forEach(function (k) { state.weights[k.id] = k.weight; state.must[k.id] = false; });
    }

    function findCategory(id) {
      var out = null;
      state.data.categories.forEach(function (c) { if (c.id === id) out = c; });
      return out;
    }

    function findCriterionIndex(id) {
      for (var i = 0; i < state.data.criteria.length; i++) if (state.data.criteria[i].id === id) return i;
      return -1;
    }

    function totalWeight() {
      var total = 0;
      state.data.criteria.forEach(function (k) { total += Number(state.weights[k.id] || 0); });
      return total;
    }

    function scoresNow() {
      var total = totalWeight();
      var out = {};
      state.data.categories.forEach(function (c) {
        var sum = 0;
        state.data.criteria.forEach(function (k, i) { sum += Number(state.weights[k.id] || 0) * Number(state.data.scores[c.id][i] || 0); });
        out[c.id] = total > 0 ? (100 * sum / total) : 0;
      });
      return out;
    }

    function qualifies(id) {
      var active = state.data.criteria.filter(function (k) { return !!state.must[k.id]; });
      if (!active.length) return true;
      for (var j = 0; j < active.length; j++) {
        var idx = findCriterionIndex(active[j].id);
        if (idx < 0 || Number(state.data.scores[id][idx]) < 1) return false;
      }
      return true;
    }

    function statusOf(catId, critId) {
      var cell = state.data.cells[catId] && state.data.cells[catId][critId];
      if (cell) return cell;
      var idx = findCriterionIndex(critId);
      var v = idx >= 0 ? Number(state.data.scores[catId][idx]) : 0;
      return { status: v, label: buyerLabel(v), source: (findCategory(catId) || {}).source || "", checked_at: null, verified: false, note: "" };
    }

    function syncControls() {
      state.data.criteria.forEach(function (k) {
        var range = qs(root, '[data-hm-weight="' + k.id + '"]');
        if (range) range.value = String(state.weights[k.id]);
        var box = qs(root, '[data-hm-must="' + k.id + '"]');
        if (box) box.checked = !!state.must[k.id];
      });
    }

    function buildWeights() {
      var host = qs(root, "[data-hm-weights]");
      if (!host) return;
      host.textContent = "";
      state.data.criteria.forEach(function (k) {
        var row = document.createElement("div");
        row.className = "hm-weight";
        row.setAttribute("data-weight-row", k.id);
        var label = document.createElement("label");
        label.setAttribute("for", "hm-w-" + k.id);
        var b = document.createElement("b"); b.textContent = k.name; label.appendChild(b);
        var must = document.createElement("span"); must.className = "hm-must";
        var box = document.createElement("input"); box.type = "checkbox"; box.setAttribute("data-hm-must", k.id);
        box.checked = !!state.must[k.id];
        must.appendChild(box); must.appendChild(document.createTextNode(" Must have"));
        label.appendChild(must);
        var range = document.createElement("input");
        range.type = "range"; range.min = "0"; range.max = "30"; range.step = "1";
        range.value = String(state.weights[k.id]); range.id = "hm-w-" + k.id; range.setAttribute("data-hm-weight", k.id);
        range.setAttribute("aria-label", "Weight for " + k.name);
        var out = document.createElement("output"); out.setAttribute("data-hm-wout", k.id);
        range.addEventListener("input", function () {
          state.weights[k.id] = Number(range.value);
          renderAll();
        });
        box.addEventListener("change", function () {
          state.must[k.id] = box.checked;
          renderAll();
        });
        row.appendChild(label); row.appendChild(range); row.appendChild(out);
        host.appendChild(row);
      });
    }

    function buildBars() {
      var host = qs(root, "[data-hm-bars]");
      if (!host) return;
      host.textContent = "";
      state.data.categories.forEach(function (c) {
        var row = document.createElement("div");
        row.className = "hm-bar-row" + (c.id === "cain" ? " hm-cain" : "");
        row.setAttribute("data-bar", c.id);
        row.setAttribute("title", c.name);
        var name = document.createElement("div"); name.className = "hm-bar-name"; name.textContent = c.name;
        var track = document.createElement("div"); track.className = "hm-bar-track";
        var fill = document.createElement("div"); fill.className = "hm-bar-fill";
        track.appendChild(fill);
        var val = document.createElement("div"); val.className = "hm-bar-val"; val.textContent = "0/100";
        row.appendChild(name); row.appendChild(track); row.appendChild(val);
        row.addEventListener("click", function () { setRival(c.id); });
        host.appendChild(row);
      });
    }

    function buildRivalSelect() {
      var sel = qs(root, "[data-hm-rival]");
      if (!sel) return;
      sel.textContent = "";
      state.data.categories.forEach(function (c) {
        if (c.id === "cain") return;
        var o = document.createElement("option");
        o.value = c.id; o.textContent = c.name;
        sel.appendChild(o);
      });
      if (!findCategory(state.rival) || state.rival === "cain") state.rival = "agent";
      if (findCategory(state.rival)) sel.value = state.rival;
      sel.onchange = function () { setRival(sel.value); };
    }

    function buildTable() {
      var table = qs(root, "[data-hm-fit]");
      if (!table) return;
      table.textContent = "";
      var thead = document.createElement("thead");
      var tr = document.createElement("tr");
      var th0 = document.createElement("th");
      th0.setAttribute("scope", "col"); th0.textContent = "Criterion";
      tr.appendChild(th0);
      state.data.categories.forEach(function (c) {
        var th = document.createElement("th");
        th.setAttribute("scope", "col"); th.setAttribute("data-cat-head", c.id);
        var a = document.createElement("a"); a.href = c.source; a.textContent = c.name; th.appendChild(a);
        var firstCell = state.data.cells[c.id] && state.data.cells[c.id][state.data.criteria[0].id];
        var checked = firstCell && firstCell.checked_at ? String(firstCell.checked_at).slice(0, 10) : "";
        var note = document.createElement("span"); note.className = "hm-cat-note";
        note.textContent = c.short + (checked ? " · checked " + checked : "");
        th.appendChild(note);
        tr.appendChild(th);
      });
      thead.appendChild(tr); table.appendChild(thead);
      var tbody = document.createElement("tbody");
      state.data.criteria.forEach(function (k) {
        var row = document.createElement("tr");
        row.setAttribute("data-crit-row", k.id);
        var th = document.createElement("th");
        th.setAttribute("scope", "row");
        var nm = document.createElement("span"); nm.textContent = k.name; th.appendChild(nm);
        var a = document.createElement("a"); a.href = k.source; a.textContent = "source"; th.appendChild(a);
        var short = document.createElement("span"); short.className = "hm-crit-short"; short.textContent = k.note; th.appendChild(short);
        row.appendChild(th);
        state.data.categories.forEach(function (c) {
          var td = document.createElement("td");
          td.setAttribute("data-cell", c.id + ":" + k.id);
          if (c.id === "cain") td.className = "hm-cain-c";
          var chip = document.createElement("span"); chip.className = "hm-chip";
          td.appendChild(chip);
          row.appendChild(td);
        });
        tbody.appendChild(row);
      });
      table.appendChild(tbody);
    }

    function buildScatter() {
      var svg = qs(root, "[data-hm-scatter]");
      if (!svg) return;
      svg.textContent = "";
      var defs = svgEl("defs");
      var filter = svgEl("filter", { id: "hm-glow", x: "-60%", y: "-60%", width: "220%", height: "220%" });
      var blur = svgEl("feGaussianBlur", { stdDeviation: "4", result: "blur" });
      var merge = svgEl("feMerge");
      merge.appendChild(svgEl("feMergeNode", { in: "blur" }));
      merge.appendChild(svgEl("feMergeNode", { in: "SourceGraphic" }));
      filter.appendChild(blur); filter.appendChild(merge); defs.appendChild(filter); svg.appendChild(defs);

      var left = 64, right = 612, top = 28, bottom = 332;
      [0, 25, 50, 75, 100].forEach(function (v) {
        var x = left + (v / 100) * (right - left);
        var y = bottom - (v / 100) * (bottom - top);
        svg.appendChild(svgEl("line", { class: "grid", x1: x, y1: top, x2: x, y2: bottom }));
        svg.appendChild(svgEl("line", { class: "grid", x1: left, y1: y, x2: right, y2: y }));
        var tx = svgEl("text", { class: "axis-label", x: x, y: bottom + 14, "text-anchor": "middle" }); tx.textContent = v + "%"; svg.appendChild(tx);
        var ty = svgEl("text", { class: "axis-label", x: left - 8, y: y + 3, "text-anchor": "end" }); ty.textContent = v + "%"; svg.appendChild(ty);
      });
      var midX = left + 0.5 * (right - left), midY = bottom - 0.5 * (bottom - top);
      svg.appendChild(svgEl("line", { class: "quad-line", x1: midX, y1: top, x2: midX, y2: bottom }));
      svg.appendChild(svgEl("line", { class: "quad-line", x1: left, y1: midY, x2: right, y2: midY }));
      svg.appendChild(svgEl("line", { class: "frontier", x1: left, y1: bottom, x2: right, y2: top }));
      [["OBSERVE", left + 10, top + 18], ["ENFORCE + PROVE", midX + 10, top + 18], ["NEITHER", left + 10, bottom - 12], ["ENFORCE", midX + 10, bottom - 12]].forEach(function (q) {
        var t = svgEl("text", { class: "quad-label", x: q[1], y: q[2] }); t.textContent = q[0]; svg.appendChild(t);
      });
      var xt = svgEl("text", { class: "axis-title", x: (left + right) / 2, y: 364, "text-anchor": "middle" }); xt.textContent = "Execution-boundary control \u2192"; svg.appendChild(xt);
      var yt = svgEl("text", { class: "axis-title", x: 14, y: (top + bottom) / 2, transform: "rotate(-90 14 " + ((top + bottom) / 2) + ")", "text-anchor": "middle" }); yt.textContent = "Proof & governance \u2192"; svg.appendChild(yt);

      state.data.categories.forEach(function (c) {
        var g = svgEl("g", { class: "hm-bubble" + (c.id === "cain" ? " hm-cain-b" : ""), tabindex: "0", role: "button", "aria-label": c.name });
        g.setAttribute("data-bubble", c.id);
        var circle = svgEl("circle", { r: "12", fill: c.color, "fill-opacity": "0.82", stroke: "#ffffff", "stroke-opacity": "0.25", "stroke-width": "1" });
        if (c.id === "cain") { circle.setAttribute("filter", "url(#hm-glow)"); circle.setAttribute("stroke", "#ff3b4a"); circle.setAttribute("stroke-opacity", "0.9"); }
        var label = svgEl("text", { class: "hm-bubble-label", x: "0", y: "3" });
        label.textContent = c.id === "cain" ? "CAIN-42" : c.short;
        g.appendChild(circle); g.appendChild(label);
        g.addEventListener("mouseenter", function (ev) { showTip(c.id, ev); });
        g.addEventListener("mousemove", function (ev) { showTip(c.id, ev); });
        g.addEventListener("mouseleave", hideTip);
        g.addEventListener("focus", function () { showTip(c.id, null); });
        g.addEventListener("blur", hideTip);
        g.addEventListener("click", function () { setRival(c.id); });
        g.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); setRival(c.id); } });
        svg.appendChild(g);
      });
    }

    function buildRadar() {
      var svg = qs(root, "[data-hm-radar]");
      if (!svg) return;
      svg.textContent = "";
      var cx = 180, cy = 160, R = 100, n = state.data.criteria.length;
      [0.25, 0.5, 0.75, 1].forEach(function (f) {
        var pts = [];
        for (var i = 0; i < n; i++) {
          var a = -Math.PI / 2 + i * 2 * Math.PI / n;
          pts.push((cx + R * f * Math.cos(a)).toFixed(1) + "," + (cy + R * f * Math.sin(a)).toFixed(1));
        }
        svg.appendChild(svgEl("polygon", { class: "ring", points: pts.join(" ") }));
      });
      for (var i = 0; i < n; i++) {
        var a = -Math.PI / 2 + i * 2 * Math.PI / n;
        var x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
        svg.appendChild(svgEl("line", { class: "axis", x1: cx, y1: cy, x2: x, y2: y }));
        var lx = cx + (R + 20) * Math.cos(a), ly = cy + (R + 20) * Math.sin(a);
        var label = svgEl("text", { class: "axis-label", x: lx, y: ly + 3, "text-anchor": Math.abs(Math.cos(a)) < 0.25 ? "middle" : (Math.cos(a) > 0 ? "start" : "end") });
        label.textContent = state.data.criteria[i].short;
        svg.appendChild(label);
      }
      svg.appendChild(svgEl("polygon", { class: "poly-cain", "data-radar-cain": "1", points: "" }));
      svg.appendChild(svgEl("polygon", { class: "poly-rival", "data-radar-rival": "1", points: "" }));
      var dotsCain = svgEl("g", { "data-radar-dots-cain": "1" });
      var dotsRival = svgEl("g", { "data-radar-dots-rival": "1" });
      for (var j = 0; j < n; j++) {
        dotsCain.appendChild(svgEl("circle", { class: "dot-cain", r: "2.6", cx: cx, cy: cy }));
        dotsRival.appendChild(svgEl("circle", { class: "dot-rival", r: "2.4", cx: cx, cy: cy }));
      }
      svg.appendChild(dotsCain); svg.appendChild(dotsRival);
    }

    function radarPoints(id) {
      var cx = 180, cy = 160, R = 100, n = state.data.criteria.length, pts = [];
      for (var i = 0; i < n; i++) {
        var a = -Math.PI / 2 + i * 2 * Math.PI / n;
        var v = Number(state.data.scores[id][i] || 0);
        pts.push({ x: cx + R * v * Math.cos(a), y: cy + R * v * Math.sin(a) });
      }
      return pts;
    }

    function pointsAttr(pts) {
      return pts.map(function (p) { return p.x.toFixed(1) + "," + p.y.toFixed(1); }).join(" ");
    }

    function animatePoints(el, target) {
      var from = el.__pts || target;
      el.__pts = target;
      if (!window.requestAnimationFrame) { el.setAttribute("points", pointsAttr(target)); return; }
      var start = null;
      function step(ts) {
        if (!start) start = ts;
        var t = Math.min(1, (ts - start) / 260);
        var e = 1 - Math.pow(1 - t, 3);
        var pts = target.map(function (p, i) {
          var f = from[i] || p;
          return { x: f.x + (p.x - f.x) * e, y: f.y + (p.y - f.y) * e };
        });
        el.setAttribute("points", pointsAttr(pts));
        if (t < 1) window.requestAnimationFrame(step);
      }
      window.requestAnimationFrame(step);
    }

    function renderRadar() {
      var svg = qs(root, "[data-hm-radar]");
      if (!svg) return;
      var cain = qs(svg, "[data-radar-cain]");
      var rival = qs(svg, "[data-radar-rival]");
      var cpts = radarPoints("cain");
      var rpts = radarPoints(state.rival);
      animatePoints(cain, cpts);
      animatePoints(rival, rpts);
      var cDots = qsa(qs(svg, "[data-radar-dots-cain]"), "circle");
      var rDots = qsa(qs(svg, "[data-radar-dots-rival]"), "circle");
      cDots.forEach(function (d, i) { d.setAttribute("cx", cpts[i].x.toFixed(1)); d.setAttribute("cy", cpts[i].y.toFixed(1)); });
      rDots.forEach(function (d, i) { d.setAttribute("cx", rpts[i].x.toFixed(1)); d.setAttribute("cy", rpts[i].y.toFixed(1)); });
      var rivalCat = findCategory(state.rival);
      var nameEl = qs(root, "[data-hm-rival-name]");
      if (nameEl) nameEl.textContent = rivalCat ? rivalCat.name : "selected category";
      var note = qs(root, "[data-hm-rival-note]");
      if (note && rivalCat) {
        note.textContent = "";
        var documented = 0;
        state.data.criteria.forEach(function (k, i) { if (Number(state.data.scores[rivalCat.id][i]) >= 1) documented++; });
        note.appendChild(document.createTextNode(rivalCat.note + " "));
        var b = document.createElement("b"); b.textContent = documented + " of " + state.data.criteria.length + " criteria documented.";
        note.appendChild(b);
        note.appendChild(document.createTextNode(" "));
        var a = document.createElement("a"); a.href = rivalCat.source; a.textContent = "Source \u2192"; note.appendChild(a);
      }
    }

    function setRival(id) {
      if (!findCategory(id) || id === "cain") return;
      state.rival = id;
      var sel = qs(root, "[data-hm-rival]");
      if (sel) sel.value = id;
      renderBars(state.lastScores);
      renderScatter(state.lastScores);
      renderTable(state.lastScores);
      renderRadar();
    }

    function showTip(id, ev) {
      var tip = qs(root, "[data-hm-tooltip]");
      var wrap = qs(root, ".hm-scatter-wrap");
      var cat = findCategory(id);
      if (!tip || !wrap || !cat) return;
      var idx = 0, sum = 0, total = totalWeight();
      state.data.criteria.forEach(function (k, i) {
        sum += Number(state.weights[k.id] || 0) * Number(state.data.scores[id][i] || 0);
      });
      var fit = total > 0 ? Math.round(100 * sum / total) : 0;
      var exec = Math.round(100 * ((Number(state.data.scores[id][0]) + Number(state.data.scores[id][1])) / 2));
      var proof = Math.round(100 * ((Number(state.data.scores[id][2]) + Number(state.data.scores[id][3]) + Number(state.data.scores[id][4])) / 3));
      var deploy = Math.round(100 * ((Number(state.data.scores[id][5]) + Number(state.data.scores[id][6])) / 2));
      tip.textContent = "";
      var b = document.createElement("b"); b.textContent = cat.name; tip.appendChild(b);
      [["Weighted fit", fit + "/100"], ["Execution control", exec + "/100"], ["Proof & governance", proof + "/100"], ["Deployment + self-serve", deploy + "/100"]].forEach(function (row) {
        var d = document.createElement("div"); d.className = "hm-tt-row";
        var s1 = document.createElement("span"); s1.textContent = row[0];
        var s2 = document.createElement("span"); s2.textContent = row[1];
        d.appendChild(s1); d.appendChild(s2); tip.appendChild(d);
      });
      var q = document.createElement("div"); q.className = "hm-tt-row";
      var q1 = document.createElement("span"); q1.textContent = "Meets must-haves";
      var q2 = document.createElement("span"); q2.className = qualifies(id) ? "hm-tt-ok" : "hm-tt-ex"; q2.textContent = qualifies(id) ? "Yes" : "No";
      q.appendChild(q1); q.appendChild(q2); tip.appendChild(q);
      tip.hidden = false;
      var rect = wrap.getBoundingClientRect();
      var x = ev ? (ev.clientX - rect.left) : 20;
      var y = ev ? (ev.clientY - rect.top) : 20;
      tip.style.left = Math.max(6, Math.min(rect.width - 280, x + 12)) + "px";
      tip.style.top = Math.max(6, Math.min(rect.height - 120, y + 12)) + "px";
    }

    function hideTip() {
      var tip = qs(root, "[data-hm-tooltip]");
      if (tip) tip.hidden = true;
    }

    function renderBars(scores) {
      if (!scores) return;
      var ranked = state.data.categories.slice().sort(function (a, b) {
        return (scores[b.id] - scores[a.id]) || a.name.localeCompare(b.name);
      });
      ranked.forEach(function (c, i) {
        var row = qs(root, '[data-bar="' + c.id + '"]');
        if (!row) return;
        row.style.order = String(i);
        var fill = qs(row, ".hm-bar-fill");
        if (fill) fill.style.width = Math.max(0, Math.min(100, scores[c.id])) + "%";
        var val = qs(row, ".hm-bar-val");
        if (val) val.textContent = Math.round(scores[c.id]) + "/100";
        row.classList.toggle("hm-excluded", !qualifies(c.id));
        row.classList.toggle("hm-selected", state.rival === c.id);
      });
    }

    function renderWeights() {
      var total = totalWeight();
      state.data.criteria.forEach(function (k) {
        var out = qs(root, '[data-hm-wout="' + k.id + '"]');
        if (out) {
          var pct = total > 0 ? (100 * Number(state.weights[k.id] || 0) / total) : 0;
          out.textContent = (Math.round(pct * 10) / 10) + "%";
        }
      });
    }

    function renderVerdict(scores) {
      var el = qs(root, "[data-hm-verdict]");
      if (!el) return;
      var ranked = state.data.categories.slice().sort(function (a, b) { return scores[b.id] - scores[a.id]; });
      var top = ranked[0];
      var cainRank = 1;
      ranked.forEach(function (c, i) { if (c.id === "cain") cainRank = i + 1; });
      var activeMust = state.data.criteria.filter(function (k) { return !!state.must[k.id]; }).length;
      var qualifiedCount = state.data.categories.filter(function (c) { return qualifies(c.id); }).length;
      el.textContent = "";
      if (top && top.id === "cain") {
        var b = document.createElement("b"); b.textContent = "CAIN-42 ranks #1";
        el.appendChild(b);
        el.appendChild(document.createTextNode(" at " + Math.round(scores.cain) + "/100. The next category is " + (ranked[1] ? ranked[1].name : "—") + " at " + (ranked[1] ? Math.round(scores[ranked[1].id]) : 0) + "/100."));
      } else if (top) {
        var b2 = document.createElement("b"); b2.textContent = top.name + " ranks #1";
        el.appendChild(b2);
        el.appendChild(document.createTextNode(" at " + Math.round(scores[top.id]) + "/100 with these weights. CAIN-42 is #" + cainRank + " at " + Math.round(scores.cain) + "/100."));
      }
      var span = document.createElement("span"); span.className = "hm-rank";
      span.textContent = activeMust ? (" " + qualifiedCount + " of " + state.data.categories.length + " categories meet every must-have.") : " No must-haves selected; all " + state.data.categories.length + " categories are in the field.";
      el.appendChild(span);
    }

    function renderTable(scores) {
      var table = qs(root, "[data-hm-fit]");
      if (!table) return;
      var hideExcluded = !!state.qualifiedOnly;
      table.classList.toggle("hm-hide-excluded", hideExcluded);
      state.data.categories.forEach(function (c) {
        var q = qualifies(c.id);
        var head = qs(root, '[data-cat-head="' + c.id + '"]');
        if (head) head.classList.toggle("hm-cat-excluded", !q);
      });
      state.data.criteria.forEach(function (k, i) {
        var row = qs(root, '[data-crit-row="' + k.id + '"]');
        if (!row) return;
        var vals = state.data.categories.map(function (c) { return Number(state.data.scores[c.id][i] || 0); });
        var cainVal = Number(state.data.scores.cain[i] || 0);
        var others = [];
        state.data.categories.forEach(function (c, j) { if (c.id !== "cain") others.push(vals[j]); });
        var maxOther = others.length ? Math.max.apply(null, others) : -1;
        row.classList.toggle("hm-row-hidden", !!state.cainOnly && !(cainVal > maxOther));
        state.data.categories.forEach(function (c) {
          var td = qs(root, '[data-cell="' + c.id + ':' + k.id + '"]');
          if (!td) return;
          var cell = statusOf(c.id, k.id);
          var chip = qs(td, ".hm-chip");
          if (chip) {
            var v = Number(cell.status);
            chip.className = "hm-chip " + buyerClass(v);
            chip.textContent = cell.label || buyerLabel(v);
            chip.title = c.name + " · " + (cell.label || buyerLabel(v)) + (cell.checked_at ? " · checked " + cell.checked_at : "") + " · " + (cell.source || c.source);
          }
          td.classList.toggle("hm-cat-excluded", !qualifies(c.id));
        });
      });
      var count = qs(root, "[data-hm-qualified-count]");
      if (count) {
        var activeMust = state.data.criteria.filter(function (k) { return !!state.must[k.id]; }).length;
        var qn = state.data.categories.filter(function (c) { return qualifies(c.id); }).length;
        count.textContent = activeMust ? (qn + " / " + state.data.categories.length + " meet every must-have") : "No must-haves selected";
      }
    }

    function renderScatter(scores) {
      var svg = qs(root, "[data-hm-scatter]");
      if (!svg) return;
      state.data.categories.forEach(function (c) {
        var g = qs(svg, '[data-bubble="' + c.id + '"]');
        if (!g) return;
        var exec = 100 * ((Number(state.data.scores[c.id][0]) + Number(state.data.scores[c.id][1])) / 2);
        var proof = 100 * ((Number(state.data.scores[c.id][2]) + Number(state.data.scores[c.id][3]) + Number(state.data.scores[c.id][4])) / 3);
        var deploy = 100 * ((Number(state.data.scores[c.id][5]) + Number(state.data.scores[c.id][6])) / 2);
        var left = 64, right = 612, top = 28, bottom = 332;
        var x = left + (exec / 100) * (right - left);
        var y = bottom - (proof / 100) * (bottom - top);
        var radius = 8 + (deploy / 100) * 14;
        g.setAttribute("transform", "translate(" + x.toFixed(1) + "," + y.toFixed(1) + ")");
        var circle = qs(g, "circle");
        if (circle) circle.setAttribute("r", radius.toFixed(1));
        var label = qs(g, "text");
        if (label) {
          var anchorLeft = x > 470;
          label.setAttribute("x", anchorLeft ? String(-radius - 6) : String(radius + 6));
          label.setAttribute("text-anchor", anchorLeft ? "end" : "start");
          label.setAttribute("y", c.id === "obs" ? "14" : (c.id === "id" ? "14" : "3"));
        }
        g.classList.toggle("hm-excluded", !qualifies(c.id));
        g.classList.toggle("hm-selected", state.rival === c.id);
      });
    }

    function renderAll() {
      var scores = scoresNow();
      state.lastScores = scores;
      renderWeights();
      renderBars(scores);
      renderVerdict(scores);
      renderTable(scores);
      renderScatter(scores);
    }

    function renderAgents() {
      var strip = qs(root, "[data-hm-agent-strip]");
      var aEl = qs(root, "[data-hm-agent-a]");
      var bEl = qs(root, "[data-hm-agent-b]");
      var timeEl = qs(root, "[data-hm-agent-time]");
      var sinceEl = qs(root, "[data-hm-daily-since]");
      var diff = qs(root, "[data-hm-diff]");
      if (!strip) return;
      if (!state.live) {
        strip.classList.add("hm-stale");
        if (aEl) { aEl.textContent = "Agent A: not reached"; aEl.className = "hm-agent stale"; }
        if (bEl) { bEl.textContent = "Agent B: not reached"; bEl.className = "hm-agent stale"; }
        if (timeEl) timeEl.textContent = "Static baseline; daily buyer-matrix.json unavailable.";
        if (sinceEl) sinceEl.textContent = "Daily agent data unavailable; showing the committed static baseline.";
        if (diff) {
          var dbox = qs(diff, "div");
          if (dbox) dbox.textContent = "Daily data unavailable. The committed static baseline is shown; no status was invented.";
        }
        return;
      }
      var a = null, b = null;
      (state.data.agents || []).forEach(function (x) { if (x.id === "cain-evidence") a = x; if (x.id === "market-docs") b = x; });
      function agentText(x, label) {
        if (!x) return label + ": no report";
        return (x.name || label) + ": " + x.cells_checked + " cells · " + (x.sources_checked || []).length + " sources · " + x.status;
      }
      if (aEl) { aEl.textContent = agentText(a, "Agent A"); aEl.className = "hm-agent " + (a && a.status === "OK" ? "ok" : "stale"); }
      if (bEl) { bEl.textContent = agentText(b, "Agent B"); bEl.className = "hm-agent " + (b && b.status === "OK" ? "ok" : "stale"); }
      var generated = state.data.generated_at ? Date.parse(state.data.generated_at) : 0;
      var ageH = generated ? (Date.now() - generated) / 3600000 : 999;
      var stale = ageH > state.data.stale_after_hours;
      strip.classList.toggle("hm-stale", stale);
      if (timeEl) {
        timeEl.textContent = (stale ? "STALE · " : "Updated ") + buyerTime(state.data.generated_at) + (state.data.next_run_at ? " · next " + buyerTime(state.data.next_run_at) : "");
      }
      if (sinceEl) {
        var checkedCells = (a ? a.cells_checked : 0) + (b ? b.cells_checked : 0);
        sinceEl.textContent = (stale ? "STALE · " : "Last refresh: ") + buyerTime(state.data.generated_at) +
          " · " + checkedCells + " cells checked by both agents" +
          (state.data.next_run_at ? " · next refresh " + buyerTime(state.data.next_run_at) : "");
      }
      if (diff) {
        var box = qs(diff, "div");
        if (box) {
          box.textContent = "";
          var changes = state.data.changes || [];
          if (!changes.length) {
            box.textContent = state.data.previous_run === false
              ? "First run: the baseline was published after both agents checked 49 cells."
              : "No status changes since the previous run; both agents re-checked their sources.";
          } else {
            var ul = document.createElement("ul");
            changes.slice(0, 20).forEach(function (ch) {
              var li = document.createElement("li");
              li.textContent = ch.category + " · " + ch.criterion + ": " + ch.from + " \u2192 " + ch.to + " (" + ch.source + ")";
              ul.appendChild(li);
            });
            box.appendChild(ul);
          }
        }
      }
    }

    function buildAll() {
      buildWeights();
      buildBars();
      buildRivalSelect();
      buildTable();
      buildScatter();
      buildRadar();
      syncControls();
      renderAll();
      renderRadar();
    }

    resetWeights();
    buildAll();
    renderAgents();

    getJSON("/buyer-matrix.json?t=" + Date.now(), {}, 8000).then(function (p) {
      state.data = buyerNormalize(p);
      state.live = true;
      resetWeights();
      buildAll();
      renderAgents();
    }).catch(function () {
      state.live = false;
      renderAgents();
    });

    qsa(root, "[data-hm-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var preset = btn.getAttribute("data-hm-preset");
        if (preset === "execution") {
          state.weights = { exec: 25, bypass: 25, quorum: 20, evidence: 15, continuity: 10, deploy: 0, selfserve: 5 };
          state.must = {};
        } else if (preset === "procurement") {
          state.weights = { exec: 20, bypass: 20, quorum: 20, evidence: 15, continuity: 10, deploy: 10, selfserve: 5 };
          state.must = { quorum: true, evidence: true, continuity: true };
        } else if (preset === "neutral") {
          state.weights = { exec: 15, bypass: 15, quorum: 15, evidence: 14, continuity: 14, deploy: 14, selfserve: 13 };
          state.must = {};
        } else {
          resetWeights();
        }
        syncControls();
        renderAll();
      });
    });

    var qOnly = qs(root, "[data-hm-qualified-only]");
    if (qOnly) qOnly.addEventListener("change", function () { state.qualifiedOnly = qOnly.checked; renderAll(); });
    var cOnly = qs(root, "[data-hm-cain-only]");
    if (cOnly) cOnly.addEventListener("change", function () { state.cainOnly = cOnly.checked; renderAll(); });

    var attack = qs(root, "[data-hm-buyer-attack]");
    var attackOut = qs(root, "[data-hm-buyer-verdict]");
    if (attack && attackOut) {
      attack.addEventListener("click", function () {
        attack.disabled = true;
        var old = attack.textContent;
        attack.textContent = "Running the real decision path\u2026";
        attackOut.className = "hm-live-out";
        attackOut.textContent = "POST /fabric/try?scenario=prompt-injection \u2026";
        getJSON("/fabric/try?scenario=prompt-injection", {
          method: "POST", headers: { "Accept": "application/json", "Content-Type": "application/json" }, body: "{}"
        }, 75000).then(function (d) {
          var deny = null;
          (d.chain || []).forEach(function (s) { if (!deny && s.verdict === "deny") deny = s; });
          attackOut.className = "hm-live-out " + (d.verdict === "BLOCKED" ? "deny" : (d.verdict === "ALLOWED" ? "allow" : ""));
          attackOut.textContent = (d.verdict || "UNKNOWN") + (deny ? " \u00b7 denied at " + deny.stage + ": " + (deny.detail || "") : "") + " \u00b7 decision " + (d.decision_id || "(none)") + " \u00b7 source /fabric/try";
        }).catch(function (e) {
          attackOut.className = "hm-live-out deny";
          attackOut.textContent = "NOT LIVE \u2014 /fabric/try did not answer (" + e.message + "). No verdict was invented.";
        }).then(function () {
          attack.disabled = false;
          attack.textContent = old;
        });
      });
    }
  }

  /* ---------- dismissible catalog ribbon ---------- */
  function initRibbon() {
    var ribbon = qs(document, "[data-hm-ribbon]");
    if (!ribbon) return;
    var close = qs(ribbon, "[data-hm-ribbon-close]");
    try {
      if (window.sessionStorage && sessionStorage.getItem("cain-hm-ribbon") === "closed") ribbon.hidden = true;
    } catch (_) {}
    if (close) close.addEventListener("click", function () {
      ribbon.hidden = true;
      try { if (window.sessionStorage) sessionStorage.setItem("cain-hm-ribbon", "closed"); } catch (_) {}
    });
  }

  function boot() {
    try { initMetrics(); } catch (_) {}
    try { initDemo(); } catch (_) {}
    try { initPlayer(); } catch (_) {}
    try { initBuyerDial(); } catch (_) {}
    try { initRibbon(); } catch (_) {}
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
