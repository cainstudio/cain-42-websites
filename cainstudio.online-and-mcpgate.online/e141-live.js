/* CAIN-42 E141 live research dashboard.
 * Every figure is read from the engine's published snapshot (/e141/live.json) or its SSE stream
 * (/api/v1/e141/stream). Nothing is interpolated or invented: on a lost connection the page says
 * STALE / DISCONNECTED and keeps the last real values with their timestamp. */
(function () {
  "use strict";
  var root = document.getElementById("cain-e141-live");
  if (!root) return;
  var ROLE = root.getAttribute("data-role") || "clawx";
  var SNAP = root.getAttribute("data-snap") || "/e141-live.json", API = root.getAttribute("data-api") || "/api/v1/e141";
  var last = null, lastOk = 0, failures = 0, apiOk = false, es = null, liveEvents = [];
  var SVGNS = "http://www.w3.org/2000/svg";
  var C = { verified: "#10b981", completed: "#38bdf8", rejected: "#ef4444", failed: "#f59e0b", agi: "#38bdf8", rsi: "#a78bfa", gov: "#f472b6",
            sup: "#10b981", con: "#ef4444", inc: "#64748b", cpu: "#38bdf8", mem: "#a78bfa", wk: "#f59e0b" };

  function $(sel) { return root.querySelector(sel); }
  function set(id, v) {
    var t = (v === null || v === undefined) ? "—" : String(v);
    root.querySelectorAll('[data-k="' + id + '"]').forEach(function (e) { e.textContent = t; });
  }
  function fmtN(n) { return (n === null || n === undefined) ? "—" : Number(n).toLocaleString("en-US"); }
  function dur(s) {
    if (s === null || s === undefined || s < 0) return "—";
    var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    return d ? d + "d " + h + "h" : h ? h + "h " + m + "m" : m + "m " + Math.floor(s % 60) + "s";
  }
  function hhmmss(iso) { return iso ? iso.substr(11, 8) : "—"; }
  function el(tag, attrs, text) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }

  /* stacked bars: rows = [{label, values:{key:n}}] */
  function bars(svg, rows, keys, colors, opts) {
    clear(svg); opts = opts || {};
    var W = 600, H = 150, P = 22, n = rows.length;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    if (!n) { svg.appendChild(el("text", { x: 10, y: 70, fill: "#94a3b8", "font-size": 12 }, opts.empty || "No data recorded yet")); return; }
    var max = 1;
    rows.forEach(function (r) { var s = 0; keys.forEach(function (k) { s += r.values[k] || 0; }); if (s > max) max = s; });
    var bw = (W - P - 6) / n;
    svg.appendChild(el("text", { x: 2, y: 10, fill: "#94a3b8", "font-size": 9 }, fmtN(max)));
    svg.appendChild(el("line", { x1: P, y1: H - 16, x2: W, y2: H - 16, stroke: "#1e2d45" }));
    rows.forEach(function (r, i) {
      var y = H - 16, x = P + i * bw;
      keys.forEach(function (k) {
        var v = r.values[k] || 0; if (!v) return;
        var h = (H - 30) * v / max;
        var rect = el("rect", { x: x + 1, y: y - h, width: Math.max(1, bw - 2), height: h, fill: colors[k] });
        rect.appendChild(el("title", {}, r.label + " · " + k + ": " + fmtN(v)));
        svg.appendChild(rect); y -= h;
      });
      if (n <= 16 || i % Math.ceil(n / 8) === 0)
        svg.appendChild(el("text", { x: x + bw / 2, y: H - 4, fill: "#94a3b8", "font-size": 9, "text-anchor": "middle" }, r.short || r.label));
    });
  }
  function lines(svg, pts, keys, colors, maxY, unit) {
    clear(svg);
    var W = 600, H = 150, P = 26;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    if (pts.length < 2) { svg.appendChild(el("text", { x: 10, y: 70, fill: "#94a3b8", "font-size": 12 }, "Collecting samples (every 30 s)…")); return; }
    var t0 = pts[0].ts, t1 = pts[pts.length - 1].ts;
    svg.appendChild(el("text", { x: 2, y: 10, fill: "#94a3b8", "font-size": 9 }, maxY + unit));
    keys.forEach(function (k) {
      var d = "";
      pts.forEach(function (p, i) {
        var x = P + (W - P - 4) * (p.ts - t0) / Math.max(1, t1 - t0), y = H - 14 - (H - 26) * Math.min(maxY, p[k] || 0) / maxY;
        d += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
      });
      svg.appendChild(el("path", { d: d, fill: "none", stroke: colors[k], "stroke-width": 1.6 }));
    });
    svg.appendChild(el("text", { x: P, y: H - 2, fill: "#94a3b8", "font-size": 9 }, new Date(t0 * 1000).toISOString().substr(11, 5) + "Z"));
    svg.appendChild(el("text", { x: W - 2, y: H - 2, fill: "#94a3b8", "font-size": 9, "text-anchor": "end" }, new Date(t1 * 1000).toISOString().substr(11, 5) + "Z"));
  }

  function conn(state, note) {
    var b = $(".e141-conn");
    if (!b) return;
    b.className = "e141-b e141-conn " + ({ LIVE: "live", STALE: "stale", RECOVERING: "stale", DISCONNECTED: "down", "VERIFICATION PENDING": "stale" }[state] || "stale");
    b.textContent = state + (note ? " · " + note : "");
  }

  function evStatus(e) {
    var t = e.type;
    if (t === "experiment.verified") return (e.detail && e.detail.outcome === "SUPPORTED") ? "VERIFIED" : "VERIFIED";
    if (t === "experiment.rejected" || t === "candidate.rejected") return "REJECTED";
    if (t === "candidate.accepted") return "ACCEPTED";
    if (t === "experiment.failed") return "FAILED";
    if (t === "governance.denied") return "DENIED";
    if (t === "experiment.started" || t === "experiment.checkpointed") return "RUNNING";
    if (t === "experiment.completed") return "PENDING";
    if (t === "experiment.preregistered") return "PREREGISTERED";
    return t.split(".").pop().toUpperCase();
  }
  function evResult(e) {
    var d = e.detail || {};
    if (e.type === "experiment.verified") return (d.outcome || "") + (d.effect !== undefined ? " · effect " + d.effect : "");
    if (e.type === "experiment.checkpointed") return Math.round((d.progress || 0) * 100) + "% progress";
    if (e.type === "experiment.completed") return "awaiting independent evaluator";
    if (e.type.indexOf("candidate.") === 0) return "held-out " + d.heldout + " vs parent " + d.parent_heldout + " (gen " + d.generation + ")";
    if (d.reason) return d.reason;
    if (e.type === "evidence.published") return "evaluator signed chain head #" + (d.events || "");
    return "";
  }
  function famOf(id) { return id ? id.split("-")[1] || id : ""; }
  function labOf(e) {
    var f = e.family || famOf(e.experiment_id);
    if (e.lab) return e.lab.replace("_LAB", "");
    if (f === "rsi_search") return "RSI";
    if (f === "safety_killswitch") return "GOVERNANCE";
    return f ? "AGI" : "ENGINE";
  }
  function renderFeed(events) {
    var tb = $(".e141-feed tbody"); if (!tb) return;
    clear(tb);
    events.slice(0, 40).forEach(function (e) {
      var tr = document.createElement("tr");
      var st = evStatus(e);
      [[hhmmss(e.ts) + " UTC", ""], [labOf(e), "c-lab"], [famOf(e.experiment_id) || e.type, ""], [st, "st " + st], [evResult(e), ""]].forEach(function (c) {
        var td = document.createElement("td"); td.textContent = c[0]; if (c[1]) td.className = c[1]; tr.appendChild(td);
      });
      var ev = document.createElement("td"); ev.className = "c-ev";
      if (e.experiment_id && apiOk) { var a = document.createElement("a"); a.href = API + "/experiments/" + encodeURIComponent(e.experiment_id); a.textContent = "record"; ev.appendChild(a); }
      else ev.textContent = e.verification_state === "UNVERIFIED" ? "pending" : (e.verification_state || "").toLowerCase();
      tr.appendChild(ev); tb.appendChild(tr);
    });
  }

  function render(s) {
    var eng = s.engine, ex = s.experiments, bs = ex.by_state || {};
    var age = Date.now() / 1000 - s.generated_epoch;
    set("evo", s.evolution); set("gen", s.generated_at);
    set("uptime", dur(eng.current_run_uptime_s)); set("uptime_total", dur(eng.engine_uptime_total_s));
    set("host_uptime", dur(eng.host_uptime_s)); set("starts", fmtN(eng.supervisor_starts)); set("mode", eng.mode + (eng.kill_switch ? " · KILL ENGAGED" : ""));
    var w = s.workers.alive_by_lab || {};
    set("w_agi", fmtN((w.AGI_LAB || 0))); set("w_rsi", fmtN(w.RSI_LAB || 0)); set("w_any", fmtN(w.ANY || 0)); set("w_total", fmtN(s.workers.alive_total));
    set("running", fmtN((ex.running || []).length)); set("queued", fmtN(ex.queued)); set("created", fmtN(ex.total_created));
    set("verified", fmtN((bs.VERIFIED || 0) + (bs.PARTIAL || 0))); set("rejected", fmtN(bs.REJECTED || 0)); set("failed", fmtN(bs.FAILED || 0));
    set("pending", fmtN(bs.VERIFICATION_PENDING || 0)); set("per_hour", fmtN(ex.verified_last_hour)); set("per_day", fmtN(ex.verified_last_24h));
    var fams = s.families || {}, nf = 0, sup = 0, con = 0, holm = 0, tests = 0;
    Object.keys(fams).forEach(function (k) { var f = fams[k]; if (f.verified) nf++; sup += f.supported; con += f.contradicted; holm += f.holm_significant; tests += f.primary_tests; });
    set("domains", fmtN(nf)); set("supported", fmtN(sup)); set("contradicted", fmtN(con)); set("holm", fmtN(holm) + " / " + fmtN(tests));
    set("rsi_acc", fmtN(s.rsi.accepted)); set("rsi_rej", fmtN(s.rsi.rejected)); set("rsi_gen", fmtN(s.rsi.max_generation));
    set("adv", fmtN(s.adversarial_audits.rejected) + " / " + fmtN(s.adversarial_audits.run));
    set("gated", fmtN(s.safety.gated_bad_effects)); set("ungated", fmtN(s.safety.ungated_bad_effects)); set("safety_runs", fmtN(s.safety.runs));
    var r = s.resources.latest;
    set("cpu", r ? Math.round(r.cpu_pct) + "%" : "—"); set("mem", r ? Math.round(r.mem_pct) + "%" : "—");
    set("disk", r ? r.disk_free_gb.toFixed(1) + " GB free" : "—"); set("rss", r ? Math.round(r.rss_mb) + " MB" : "—");
    set("cpu_s", fmtN(Math.round(s.compute.experiment_cpu_seconds)) + " s"); set("wh", s.compute.worker_hours_alive.toFixed(2));
    set("calls", fmtN(s.compute.model_calls)); set("tokens", fmtN(s.compute.tokens)); set("spend", "$" + s.compute.paid_api_spend_usd.toFixed(2));
    set("merkle", s.evidence.verified_merkle_root); set("leaves", fmtN(s.evidence.verified_leaves));
    set("head", s.evidence.event_chain_head ? "#" + s.evidence.event_chain_head_seq + " " + s.evidence.event_chain_head.substr(0, 16) + "…" : "—");
    set("pub", s.evidence.evaluator_pubkey ? s.evidence.evaluator_pubkey.substr(0, 24) + "…" : "—");
    var lv = s.last_verified;
    set("last_verified", lv ? hhmmss(lv.at) + " UTC · " + lv.family + " · " + lv.outcome : "none yet");
    var cur = (ex.running || [])[0];
    set("current", cur ? cur.family + " (" + cur.lab.replace("_LAB", "") + ")" + (cur.progress !== null ? " · " + Math.round(cur.progress * 100) + "%" : "") : "idle");
    var lf = s.latest_finding;
    set("finding", lf ? lf.family + ": " + lf.outcome + " (effect " + lf.effect + ", 95% CI " + JSON.stringify(lf.ci95) + ", sign-test p " + lf.p + ")" : "none yet");

    var hr = (s.throughput_hourly || []).map(function (h) { return { label: h.hour, short: h.hour.substr(11, 2) + "h", values: h }; });
    bars($("svg[data-c=thr]"), hr, ["verified", "rejected", "failed"], C, { empty: "No completed experiments yet" });
    bars($("svg[data-c=labs]"), hr, ["agi", "rsi", "gov"], C);
    var fr = Object.keys(fams).sort().map(function (k) { var f = fams[k]; return { label: k, short: k.split("_")[0], values: { sup: f.supported, con: f.contradicted, inc: f.inconclusive } }; });
    bars($("svg[data-c=fam]"), fr, ["sup", "con", "inc"], C);
    var g = s.rsi.by_generation || {};
    var gr = Object.keys(g).map(Number).sort(function (a, b) { return a - b; }).map(function (k) { return { label: "gen " + k, short: "g" + k, values: { sup: g[k].accepted, con: g[k].rejected } }; });
    bars($("svg[data-c=rsi]"), gr, ["sup", "con"], C, { empty: "No RSI candidates evaluated yet" });
    var rs = (s.resources.series || []).map(function (p) { return { ts: p.ts, cpu: p.cpu_pct, mem: p.mem_pct, wk: p.workers_alive * 25 }; });
    lines($("svg[data-c=res]"), rs, ["cpu", "mem", "wk"], C, 100, "%");
    if (!es) renderFeed(s.events || []);
    if (age < 45) conn((bs.VERIFICATION_PENDING || 0) > 0 && !(ex.running || []).length ? "VERIFICATION PENDING" : "LIVE", "updated " + Math.round(age) + " s ago");
    else if (age < 300) conn("STALE", "last update " + hhmmss(s.generated_at) + " UTC");
    else conn("DISCONNECTED", "engine not publishing since " + s.generated_at);
    if (!eng.supervisor_alive && age < 300) conn("STALE", "engine supervisor not ticking; last " + hhmmss(s.generated_at) + " UTC");
  }

  function poll() {
    fetch(SNAP + "?t=" + Date.now(), { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error(r.status); return r.json();
    }).then(function (s) {
      if (s.schema !== "cain42.e141.live.v1") throw new Error("schema");
      last = s; lastOk = Date.now(); failures = 0; render(s);
    }).catch(function () {
      failures++;
      if (last) conn(failures < 3 ? "RECOVERING" : "DISCONNECTED", "showing last real snapshot " + hhmmss(last.generated_at) + " UTC");
      else conn("DISCONNECTED", "no snapshot reachable");
    });
  }

  function startStream() {
    if (!window.EventSource) return;
    fetch(API + "/status", { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      apiOk = true;
      es = new EventSource(API + "/stream");
      var lastSeq = 0;
      es.onmessage = function () {};
      var handler = function (m) {
        try {
          var e = JSON.parse(m.data);
          if (e.seq <= lastSeq) return; lastSeq = e.seq;
          liveEvents.unshift({ seq: e.seq, ts: e.ts, type: e.type, experiment_id: e.experiment_id, verification_state: e.verification_state,
                               lab: e.data && e.data.lab, family: e.data && e.data.family, detail: e.data || {} });
          liveEvents = liveEvents.slice(0, 60); renderFeed(liveEvents);
        } catch (x) { /* ignore malformed */ }
      };
      ["experiment.preregistered", "experiment.started", "experiment.checkpointed", "experiment.completed", "experiment.verified",
       "experiment.rejected", "experiment.failed", "candidate.accepted", "candidate.rejected", "governance.denied", "kill_switch.activated",
       "worker.started", "worker.stopped", "worker.recovered", "evidence.published", "supervisor.started", "supervisor.stopped"].forEach(function (t) { es.addEventListener(t, handler); });
      es.onerror = function () { conn("RECOVERING", "live stream reconnecting"); };
    }).catch(function () { apiOk = false; /* SSE route not deployed here: snapshot polling only */ });
  }

  poll(); setInterval(poll, 10000); startStream();
  setInterval(function () { if (last) { var age = Date.now() / 1000 - last.generated_epoch; if (age >= 45 && age < 300) conn("STALE", "last update " + hhmmss(last.generated_at) + " UTC"); } }, 5000);
})();
