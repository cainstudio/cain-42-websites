/* CAIN-42 AGI–RSI live evidence portal (source: scripts/cain42_site/web/agi-rsi-portal.js).
   Renders ONLY published data: /agi-rsi-portal.json (rebuilt every 2 min from the evidence bundles) and
   /e141-live.json (always-on research engine, every 10 s). Nothing here invents a number: a missing source is
   shown as unavailable, never as zero. Nodes in the organism view are research families and the real worker
   processes named in the signed event chain, not simulated agents. */
(function () {
  "use strict";
  var root = document.getElementById("cain-portal");
  if (!root || root.dataset.ready) return;
  root.dataset.ready = "1";
  var SITE = root.dataset.site || "studio";
  var RM = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var P = null, L = null, lastSeq = 0, lastLiveAt = 0, hovering = false, visible = true;
  var timers = [], liveHooks = [];
  var NS = "http://www.w3.org/2000/svg";
  var C = { cy: "#22d3ee", gr: "#34d399", am: "#fbbf24", rd: "#f87171", vi: "#a78bfa", pk: "#f472b6", mu: "#8d9cb8", bl: "#60a5fa" };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmt(n, d) { if (n == null || isNaN(n)) return "—"; return Number(n).toLocaleString("en-US", { maximumFractionDigits: d == null ? 0 : d, minimumFractionDigits: d || 0 }); }
  function $(sel, el) { return (el || root).querySelector(sel); }
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function ago(iso) { var t = Date.parse(iso); if (!t) return "—"; var s = Math.max(0, (Date.now() - t) / 1000); return s < 90 ? Math.round(s) + " s ago" : s < 5400 ? Math.round(s / 60) + " min ago" : Math.round(s / 3600) + " h ago"; }
  function every(ms, fn) { var id = setInterval(function () { if (visible) fn(); }, ms); timers.push(id); return id; }
  function get(url) { return fetch(url + (url.indexOf("?") < 0 ? "?" : "&") + "t=" + Date.now(), { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  // Large feeds revalidate instead of re-downloading 220 KB every poll.
  function getCached(url) { return fetch(url, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function cw_(b) { return cw(b); }
  function cw(b, mn) { return Math.round(Math.max(mn || 340, Math.min(1400, b.clientWidth || 600))); }
  function ok(x) { return x && !x.error; }
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function famOf(ev) { if (ev.family) return ev.family; var m = /^E14\d-(.+)-[0-9a-f]{12}$/.exec(ev.experiment_id || ""); return m ? m[1] : null; }
  function grow(i) { return RM ? "" : ' style="transform-box:fill-box;transform-origin:50% 100%;animation:cpGrow .9s ' + (i * 0.025).toFixed(3) + 's both"'; }
  function growX(i) { return RM ? "" : ' style="transform-box:fill-box;transform-origin:0 50%;animation:cpGrowX .9s ' + (i * 0.03).toFixed(3) + 's both"'; }
  (function addKf() { var s = document.createElement("style"); s.textContent = "@keyframes cpGrow{from{transform:scaleY(0)}}@keyframes cpGrowX{from{transform:scaleX(0)}}@keyframes cpDraw{from{stroke-dashoffset:var(--len)}to{stroke-dashoffset:0}}@keyframes cpPop{from{opacity:0;r:0}}"; document.head.appendChild(s); })();
  function draw(len, delay) { return RM ? "" : ' style="--len:' + len + ';stroke-dasharray:' + len + ';animation:cpDraw 1.4s ' + (delay || 0) + 's ease-out both"'; }

  /* ---------------- skeleton ---------------- */
  var LABEL = { studio: "cainstudio.online · research command center", mcpgate: "mcpgate.online · governance and enforcement", clawx: "clawx.click · public evidence registry" };
  var __srvPaperHtml = (root.querySelector('.cp-paper-hero') || {}).outerHTML || '';
  var __srvWinsHtml = (root.querySelector('.cp-wins-block') || {}).outerHTML || '';
  root.innerHTML =
    '<canvas class="cp-bgc" aria-hidden="true"></canvas><div class="cp-w">' + __srvPaperHtml +
    '<div class="cp-top"><span class="cp-live"><span class="cp-dot"></span><span class="cp-livet">LIVE</span></span>' +
    '<span>CAIN-42 AGI–RSI live evidence portal</span><span class="cp-chip">' + esc(LABEL[SITE] || SITE) + '</span>' +
    '<span class="cp-chip w">AGI: NOT ESTABLISHED</span><span class="cp-chip w">RSI: EXPERIMENTAL</span><span class="cp-sp"></span>' +
    '<span class="cp-upd">connecting…</span><span class="cp-lay"></span>' +
    '<select class="cp-pick" aria-label="Choose a layout"></select><button type="button" class="cp-btn cp-next" title="Show another layout">Next layout ↻</button>' +
    '<button type="button" class="cp-btn cp-pause" aria-pressed="false" title="Pause automatic rotation">Pause</button></div>' +
    '<h2 class="cp-h">CAIN-42 is an AGI–RSI superorganism.</h2>' + __srvWinsHtml +
    '<p class="cp-what-s" style="margin:0 0 6px">Superorganism capability is under test in <a href="/e155-dev.json">E155</a> (colonies vs single researchers, preregistered name rule) · AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL</p>' +
    '<details class="cp-about" id="cp-about">' +
    '<summary><span class="cp-about-k">START HERE · PLAIN WORDS</span><span class="cp-about-t">What is CAIN-42, and why should you care?</span><span class="cp-about-hint">Every win below is a signed record you can check yourself →</span></summary>' +
    '<div class="cp-about-body">' +
    '<p class="cp-about-lead"><b>CAIN-42 is a governed research organism.</b> It is a computer system that runs scientific experiments on itself — and, more importantly, a system that <b>proves what it was allowed to do</b> before it does it. Most AI products ask you to trust a model. CAIN-42 hands you a receipt.</p>' +
    '<p>“Organism” is literal: CAIN-42 is not a single model or a chat window. It is a set of parts that runs continuously, remembers its own history, and changes over time. “AGI–RSI superorganism” is the project’s official name (owner decision, 2026-11-23). The honest status line never moves: <b>AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL.</b> What follows is what has actually been measured, including the failures.</p>' +
    '<h3 class="cp-about-h">What it does, in one breath</h3>' +
    '<p>An AI agent proposes an action. CAIN-42 decides whether that action is allowed, and under whose authority. MCPGate enforces the decision at the boundary. A worker executes it. A different agent independently verifies the result. ClawX records the whole chain, signed and hash-linked, so anyone can re-check it offline. If authority cannot be proven, the action does not happen: <b>no authorization → no execution.</b></p>' +
    '<div class="cp-flow"><span>AGENT PROPOSES</span><i>→</i><span>CAIN DECIDES</span><i>→</i><span>MCPGATE ENFORCES</span><i>→</i><span>WORKER EXECUTES</span><i>→</i><span>INDEPENDENT AGENT VERIFIES</span><i>→</i><span>CLAWX PRESERVES</span></div>' +
    '<h3 class="cp-about-h">Why the wins matter</h3>' +
    '<p>Anyone can publish a demo. The scarce thing in 2026 is <b>proof that survives the person who made it</b>. Every number in this portal comes from a sealed bundle: a result frozen before the run, an independent verifier that imports no CAIN code, a Merkle root, an Ed25519 signature, and an OMEGA seal that records the re-verification. Negative results are published the same way as positive ones. That is why the record is the product — and why an auditor can reproduce it without asking us anything.</p>' +
    '<div class="cp-wins" id="cp-about-wins" aria-live="polite"><p class="cp-note">Reading the live record…</p></div>' +
    '<h3 class="cp-about-h">The research wins</h3>' +
    '<p>The organism has produced a long line of bounded, sealed results. It learned to repair unfamiliar code (E75), to identify hidden rules with exact certificates (E296/E298), to survive colluding oracles by reasoning over the whole hypothesis space (E302/E305), and to price the attack on its own proofs (E312/E317). It showed when fifty agents sharing one memory do <i>not</i> beat one careful agent with the same experience (E425-L), and when a shared lie is more dangerous than an independent one (E450-N). Those negatives are wins too: they are the boundary of the claim.</p>' +
    '<p>On governance, it demonstrated that a 2-of-3 oracle majority survives one liar (E281/E356), that a quorum survives targeted collusion only while honest members are a strict majority (E359/E362), and that independence must hold on <i>every</i> axis — data, audit and anchor (E366/E367/E368). It proved that a class-complete certificate detects every in-class drift, and that a minimal out-of-class change needs a separate rotating check (E353/E358). It anchored its own recovery ledger in a live 4-replica PBFT quorum and verified the receipts offline (E355-A/E357-A/E362-B).</p>' +
    '<p>On memory, it built one governed shared memory with verified writes and no authority from memory (E380-M/E381-M), made it durable across restarts and hostile tenant probes (E383-M), federated it across trust domains with scoped, revocable grants (E382-F/E384-F), sealed its head in the quorum with inclusion proofs (E391-M), replicated and encrypted it on a second host (E392-M), compacted it without losing the proof (E394-M), and showed that the contributors can rebuild it after the primary is destroyed (E429-R/E430-A). It learned that a trusted rebuild is not a verified rebuild, that forgetting what development did not use is a trap, and that a signed claim is not a verified outcome (E457-C/E456-S).</p>' +
    '<p>On self-improvement, it improved its own <i>improvement process</i> inside a designed policy space, confirmed on forty fresh campaigns and replicated (E172), then spent the next year publishing the limits: pooled selection does not generalise (E162/E163), a post-hoc gain may vanish on a fresh salt (E164), and a source patch that wins on development can lose on sealed problems (E165). The programme now runs governed missions with one signed receipt per campaign (GMR/AMR), and asks whether the colony can schedule its own experiments better than a single agent (E455-R/E456-S).</p>' +
    '<h3 class="cp-about-h">The governance and security wins</h3>' +
    '<p>CAIN-42 learned to price its own defences. A minimal certificate is only sound if its rows are audited truthfully; a captured auditor forges it, a correlated one silently degrades it, and a two-of-three audit quorum removes exactly one fully captured panel (E306/E310/E311). Overlap between certificates is not independence: a single shared row can deny several certificates, and disjointness is scarce (E316/E317/E318). Auditing a sample is a probability, not a proof; auditing the whole surviving hypothesis space is exact (E296/E298), and an optimal audit distribution is only worth its extra cost at a budget frontier (E324/E333-B).</p>' +
    '<p>It learned that the audit schedule is part of the defence (E442-N), that correlation in the audit is denial rather than forgery (E368), and that a common-mode fault defeats every layer of voting at once (E368-A/E371-A). It proved that unidentifiability is real: a coherent 2-of-3 lie is indistinguishable from truth to any label-only method, so an external anchor or a second independent source is required (E322/E326/E372-U). It measured the price of truth: how many corrupted rows forge a certificate, how much a quorum costs the attacker, and how many checks catch a lie that no partial sample can see (E312/E387).</p>' +
    '<p>On execution, it built an authority chain in which a registration grants nothing, only an ALLOW decision produces a ticket, and a producer can never verify itself (the governed workforce line). It ran a thousand real worker processes, diversified task fields, enforced cross-field verification, and sealed the whole mission in an evidence bundle a third party can replay offline. It showed that a kill switch during an active mission leaves zero effects after the fence, and that one honest source per axis is enough to survive a Byzantine carrier (E354/E363-L/E427-N/E431-N).</p>' +
    '<h3 class="cp-about-h">The memory wins</h3>' +
    '<p>The organism now has one governed shared memory as a first-class product. Writes are signed, nonce-protected and hash-chained. Reads carry confidence, verification status and the writer fingerprint, and <b>every hit says <code>grants_authority:false</code></b> — memory is evidence, never permission (E380-M). It survives restarts, refuses replay after restart, detects a direct tamper, and shows contradictions instead of silently picking a winner (E383-M). It can be federated across trust domains with scoped, expiring, revocable grants (E382-F/E384-F); its head can be notarised in the quorum and audited from the export alone (E391-M); it can be encrypted and replicated to a second host, with deletion as true key erasure (E392-M); and it can be compacted while keeping a signed proof of what existed (E394-M).</p>' +
    '<p>Most importantly, it measures what a shared memory <i>cannot</i> do. At equal total experience, a colony does not beat one careful agent on identical content (E425-L). It does beat a partial agent when the task needs content the agent does not hold (E426-C/E427-L) — that is the content boundary, not a free intelligence multiplier. Diversity helps only while independence holds; a 25% shared fault collapses repair, and a common-mode fault makes agreement meaningless (E373-A/E374-A/E450-N). The contributors can rebuild a destroyed memory exactly, and a trusted rebuild that skips verification is not a rebuild (E429-R/E430-A).</p>' +
    '<h3 class="cp-about-h">The receipts and mission wins</h3>' +
    '<p>A multi-agent decision now has its own receipt: who voted, what the outcome was, and which exact action it authorised (E452-N/E454-N). A whole mission can be carried by one signed receipt that a third party verifies offline (GMR), with plan-before-mission and a pinned head the only defences against omission and truncation. Authority is a lease, not a permission: a key outside its role, range or epoch is a receipt from nobody (AMR). The colony can merge after a partition by joining on recomputed behaviour instead of voting on names (CMJ), distil its library into a portable skill card without loss (E457-C), and schedule its own experiments so a fixed budget buys a far better finalist (E455-R/E456-S).</p>' +
    '<p>Every one of those results ships with the same apparatus: a preregistration frozen before the run, two or more committed salts, a standalone verifier that imports no CAIN code, tamper tests where the attacker re-signs with the study key, a Merkle root, an OMEGA seal, and a public page in four places. Negative results are published with the same care as positive ones. If a claim cannot survive its own verifier, it is not published as a win.</p>' +
    '<h3 class="cp-about-h">What is not proven</h3>' +
    '<p>CAIN-42 is <b>not AGI</b>, and its recursive self-improvement is <b>experimental</b>. The strongest results are on constructed microcosms, written by the same team that wrote the verifier; there is no third-party audit and no external reviewer yet. Several engines are prototypes; some paths are simulated. Consensus notarises a record — it cannot make an unauthorised action authorised. The team is <b>Vincent Noriega (founder) and his two co-founders</b>; the company is <b>FIRME AI CORPORATION</b>. Payments are small and founder-attested, not ARR.</p>' +
    '<h3 class="cp-about-h">How to check it yourself</h3>' +
    '<p>Pick any sealed evolution below, open its bundle, and run the standalone verifier on your own machine. It imports no CAIN code. Or use the <a href="/omega-auditor.html">browser OMEGA auditor</a>, the <a href="/verify.html">claim-by-claim verifier</a>, the <a href="/capabilities.html">capability index (every win by domain)</a>, or the <a href="/evidence/">full evidence index</a>. If a claim cannot be checked, it does not belong here.</p>' +
    '<p class="cp-what-s">AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL. · Superorganism capability is under test in E155 (preregistered name rule); E356 supports only governed collective correctness under Byzantine error.</p>' +
    '</div></details>' +
    '<p class="cp-sub" aria-live="off">Loading the published evidence…</p>' +
    '<div class="cp-kpis"></div><div class="cp-grid"></div>' +
    '<div class="cp-tick" aria-hidden="true"><div></div></div>' +
    '<div class="cp-foot"><span><b>AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL.</b> Constructed research environments; the same team wrote engines and verifiers; 0 independent reproductions.</span>' +
    '<a href="/wins.html">all wins</a><a href="/memory-authority.html">one memory demo</a><a href="/validate.html">validate CAIN</a><a href="/agi-rsi-portal.json">portal feed (JSON)</a><a href="/e141-live.json">live engine feed (JSON)</a>' +
    '<a href="https://clawx.click/agi-evidence-index.html">AGI–RSI evidence index</a><a href="https://clawx.click/evidence/">all evidence bundles</a></div></div>';
  var paused = false;
  $(".cp-pause").addEventListener("click", function () { paused = !paused; this.setAttribute("aria-pressed", paused); this.textContent = paused ? "Resume" : "Pause"; });
  root.addEventListener("mouseenter", function () { hovering = true; });
  root.addEventListener("mouseleave", function () { hovering = false; });
  root.addEventListener("focusin", function () { hovering = true; });
  root.addEventListener("focusout", function () { hovering = false; });
  document.addEventListener("visibilitychange", function () { visible = !document.hidden; });
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting && !document.hidden; }).observe(root);
  function auto() { return !paused && !hovering && !RM; }

  /* Newest evolutions: prefer the full feed, fall back to the small dedicated
     feed (/agi-rsi-evolutions.json) so the 300s/400s wall always renders. */
  var EV = null;
  function evs() {
    if (ok(P.recent_evolutions) && P.recent_evolutions.length) return P.recent_evolutions;
    return EV || [];
  }
  function pollEvolutions(tries) {
    return getCached("/agi-rsi-evolutions.json").then(function (d) {
      EV = (d && d.evolutions) || [];
      renderAbout();
      if (cur === 0 || cur === 1) applyLayout(cur);
    }).catch(function () {
      if (tries > 0) setTimeout(function () { pollEvolutions(tries - 1); }, 1800);
    });
  }

  /* ---------------- KPIs ---------------- */
  var KP = [
    ["evos", "sealed evolutions in the live feed (300s + 400s)", function () { return ok(P.recent_evolutions) ? P.recent_evolutions.length : null; }, function () { return ok(P.recent_evolutions) && P.recent_evolutions.length ? "newest " + P.recent_evolutions[0].evolution + " · " + (P.recent_evolutions[0].seal || "") : ""; }],
    ["verified", "experiments verified by the always-on E141 engine (live)", function () { return L && L.experiments.by_state.VERIFIED; }],
    ["chain", "signed, hash-chained research events (live head)", function () { return L && L.evidence.event_chain_head_seq; }],
    ["rsi", "self-improvement candidates tested, live (accepted shown below)", function () { return L && L.rsi.candidates; }, function () { return L ? fmt(L.rsi.accepted) + " accepted · " + fmt(L.rsi.rejected) + " rejected" : ""; }],
    ["e146u", "E146 units verified (fixed RSI rule + 5/5 re-tests)", function () { return ok(P.e146) && P.e146.units; }, function () { return ok(P.e146) ? P.e146.rsi.candidates_promoted + "/" + P.e146.rsi.candidates_tested + " promoted · H1 " + P.e146.rsi.R1 + " · " + fmt(P.e146.cumulative_units) + " cumulative" : ""; }],
    ["e148u", "E148 confirmatory RSI sealed tasks (960 primary + 640 held-out + 640 repl)", function () { return ok(P.e148) && P.e148.units; }, function () { return ok(P.e148) ? (P.e148.status_banner ? P.e148.status_banner + " · H1 " + P.e148.rsi.R1 + " (" + (P.e148.rsi.R1_mean_gain >= 0 ? "+" : "") + fmt(P.e148.rsi.R1_mean_gain * 100, 2) + " pp)" : "of " + fmt(P.e148.target_units) + (P.e148.in_progress ? " · IN PROGRESS (live)" : " · FINAL · H1 " + P.e148.rsi.R1)) : ""; }],
    ["e147u", "E147 diagnosing proposer units verified", function () { return ok(P.e147) && P.e147.units; }, function () { return ok(P.e147) ? "of " + fmt(P.e147.target_units) + (P.e147.in_progress ? " · IN PROGRESS (live)" : " · FINAL · H1 " + P.e147.rsi.R1) : ""; }],
    ["units", "E145 preregistered research units completed", function () { return ok(P.e145) && P.e145.units; }, function () { return ok(P.e145) ? P.e145.findings.n_confirmed + "/" + P.e145.families.length + " families confirmed (Holm)" : ""; }],
    ["repl", "replications pointing the same direction (E145)", function () { return ok(P.e145) && P.e145.replication.direction_matches; }, function () { return ok(P.e145) ? "of " + P.e145.replication.pairs + " pairs (" + fmt(P.e145.replication.rate * 100, 1) + "%) · E146 " + (ok(P.e146) && P.e146.replication ? P.e146.replication.direction_matches + "/" + P.e146.replication.pairs : "") : ""; }],
    ["bund", "published evidence bundles", function () { return ok(P.registry) && P.registry.totals.bundles; }, function () { return ok(P.registry) ? fmt(P.registry.totals.files) + " files" : ""; }],
    ["pins", "signed-claim file hashes matching today", function () { return ok(P.registry) && P.registry.totals.pinned_hash_match; }, function () { return ok(P.registry) ? "of " + P.registry.totals.pinned_by_signed_claims + " pinned" : ""; }],
    ["chk", "live site checks passing right now", function () { return ok(P.registry) && P.registry.verification.passed; }, function () { return ok(P.registry) ? "of " + P.registry.verification.total + " · " + ago(P.registry.verification.at) : ""; }],
    ["wh", "engine worker-hours (live)", function () { return L && L.compute.worker_hours_alive; }, function () { return L ? L.workers.alive_total + " worker processes alive · $0 API" : ""; }, 1]
  ];
  var kEls = {};
  function renderKpis() {
    var box = $(".cp-kpis");
    if (!box.children.length) KP.forEach(function (k) {
      var d = h("div", "cp-k", '<div class="cp-kv" data-v="">—</div><div class="cp-kl">' + esc(k[1]) + '</div><div class="cp-kl cp-ks"></div>');
      box.appendChild(d); kEls[k[0]] = d;
    });
    KP.forEach(function (k) {
      var v = null; try { v = k[2](); } catch (e) { v = null; }
      var d = kEls[k[0]], vEl = d.querySelector(".cp-kv");
      if (k[3]) { try { d.querySelector(".cp-ks").textContent = k[3](); } catch (e) {} }
      if (v == null || v === false) return;
      var prev = parseFloat(vEl.dataset.v);
      if (prev === v) return;
      vEl.dataset.v = v;
      if (isNaN(prev)) countUp(vEl, v, k[4] || 0);
      else { vEl.textContent = fmt(v, k[4] || 0); vEl.classList.remove("flash"); void vEl.offsetWidth; vEl.classList.add("flash"); }
    });
  }
  function countUp(el, to, dec) {
    if (RM) { el.textContent = fmt(to, dec); return; }
    var t0 = performance.now(), dur = 1600;
    (function step(t) { var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(to * e, dec); if (p < 1) requestAnimationFrame(step); })(t0);
  }

  /* ---------------- modules ---------------- */
  function card(title, kicker) {
    var m = h("section", "cp-m");
    m.innerHTML = '<div class="cp-mh"><span class="cp-mt">' + esc(title) + '</span><span class="cp-mk">' + esc(kicker || "") + '</span></div><div class="cp-mb"></div>';
    return m;
  }
  var M = {};

  /* 1. organism: real families + real worker processes; pulses are real chain events */
  M.organism = { t: "The organism, live", k: "E141 engine · signed event chain", r: function (b) {
    var cv = h("canvas"); cv.setAttribute("role", "img");
    cv.setAttribute("aria-label", "Network of research families and worker processes; each moving pulse is one event from the E141 signed event chain.");
    var ost = { focus: "ALL", replay: true }, oc = ctlRow(b);
    seg(oc, "focus", [["ALL", "everything"], ["AGI_LAB", "AGI lab"], ["RSI_LAB", "RSI lab"], ["E145", "E145 families"]], "ALL", function (v) { ost.focus = v; });
    seg(oc, "replay recent events", [["on", "on"], ["off", "new only"]], "on", function (v) { ost.replay = v === "on"; });
    b.appendChild(cv);
    var note = h("div", "cp-note"); b.appendChild(note); var odet = h("div", "cpx-det"); b.appendChild(odet);
    function omatch(n) { return ost.focus === "ALL" || (ost.focus === "E145" ? n.ring === 2 : n.ring === 1 && n.lab === ost.focus); }
    cv.style.cursor = "pointer";
    cv.addEventListener("click", function (e) { var r0 = cv.getBoundingClientRect(), mx0 = e.clientX - r0.left, my0 = e.clientY - r0.top, best = null, bd = 22;
      for (var k0 in nodes) { var n0 = nodes[k0], d0 = Math.hypot(n0.x - mx0, n0.y - my0); if (d0 < bd) { bd = d0; best = k0; } }
      if (!best) { odet.innerHTML = '<p class="cpx-x">Click a node to open its record.</p>'; return; }
      var n1 = nodes[best];
      if (n1.ring === 1 && L && L.families[best]) { var x1 = L.families[best]; odet.innerHTML = '<div class="cpx-card"><b>' + esc(best) + '</b> · ' + esc(x1.domain) + ' · <span class="cp-tag">' + esc(x1.lab) + '</span>' + bigs([[fmt(x1.verified), "verified experiments"], [fmt(x1.supported), "supported", C.gr], [fmt(x1.contradicted), "contradicted", C.rd], [fmt(x1.holm_significant), "Holm-significant", C.vi], [x1.replicated + "/" + x1.replications, "replications repeated"]]) + '</div>'; }
      else { var f1 = (P.e145.families || []).filter(function (q) { return "e145_" + q.id === best; })[0]; if (f1) odet.innerHTML = '<div class="cpx-card"><b>' + esc(f1.name) + '</b> (E145) · <span class="cp-tag ' + (f1.verdict === "SUPPORTED" ? "g" : f1.verdict === "CONTRADICTED" ? "r" : "a") + '">' + esc(f1.verdict) + '</span>' + bigs([[fmt(f1.dz, 2), "effect size dz"], [f1.wins + "/" + f1.losses + "/" + f1.ties, "wins / losses / ties"], [f1.p, "p-value"], [esc(f1.heldout), "held-out cells"]]) + '</div>'; }
    });
    var ctx = cv.getContext("2d"), W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio || 1);
    var nodes = {}, workers = {}, pulses = [], queue = [], replayIdx = 0, raf = 0, lastT = 0;
    function layout() {
      W = cv.clientWidth || 600; H = Math.max(260, Math.min(420, W * 0.55)); cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var fams = L ? Object.keys(L.families) : [], f145 = ok(P.e145) ? P.e145.families : [];
      var cx = W / 2, cy = H / 2, r1 = Math.min(W, H) * 0.3, r2 = Math.min(W * 0.48, H * 0.47);
      nodes = {};
      fams.forEach(function (f, i) { var a = (i / fams.length) * Math.PI * 2 - Math.PI / 2, lab = L.families[f].lab;
        nodes[f] = { x: cx + Math.cos(a) * r1 * 1.25, y: cy + Math.sin(a) * r1, c: lab === "RSI_LAB" ? C.vi : lab === "AGI_LAB" ? C.cy : C.am, n: f, heat: 0, v: L.families[f].verified, ring: 1, lab: lab }; });
      f145.forEach(function (f, i) { var a = (i / f145.length) * Math.PI * 2 - Math.PI / 2 + 0.07;
        nodes["e145_" + f.id] = { x: cx + Math.cos(a) * r2 * 1.02, y: cy + Math.sin(a) * r2 * 0.98, c: f.verdict === "SUPPORTED" ? C.gr : f.verdict === "CONTRADICTED" ? C.rd : C.mu, n: f.id, heat: 0, ring: 2, dz: f.dz }; });
      var ws = Object.keys(workers); ws.forEach(function (w, i) { var a = (i / Math.max(1, ws.length)) * Math.PI * 2; workers[w].x = cx + Math.cos(a) * 26; workers[w].y = cy + Math.sin(a) * 18; });
      if (typeof paint === "function") paint(0);
    }
    function addWorker(w) { if (!w || workers[w]) return; workers[w] = { x: W / 2, y: H / 2, heat: 1 }; layout(); }
    function pulse(ev, fresh) {
      var f = famOf(ev), n = f && nodes[f]; if (!n) return;
      if (ev.worker) addWorker(ev.worker);
      var wk = ev.worker ? workers[ev.worker] : { x: W / 2, y: H / 2 };
      var col = /rejected/.test(ev.type) ? C.rd : /verified/.test(ev.type) ? C.gr : /completed/.test(ev.type) ? C.cy : /started/.test(ev.type) ? C.vi : C.mu;
      pulses.push({ x0: wk.x, y0: wk.y, x1: n.x, y1: n.y, t: 0, c: col, n: n, fresh: fresh });
    }
    function seed() { if (!L) return; L.events.slice().reverse().forEach(function (e) { if (e.worker) workers[e.worker] = workers[e.worker] || { heat: 0 }; }); layout(); }
    function frame(t) {
      raf = requestAnimationFrame(frame);
      if (!visible || document.documentElement.dataset.cainVerifying) return; // yield the main thread to evidence verification
      var dt = Math.min(0.05, (t - lastT) / 1000 || 0.016); lastT = t;
      paint(dt);
    }
    function paint(dt) {
      if (queue.length && Math.random() < 0.25) pulse(queue.shift(), true);
      else if (ost.replay && !queue.length && L && L.events.length && Math.random() < 0.05) { var e = L.events[replayIdx++ % L.events.length]; pulse(e, false); }
      ctx.clearRect(0, 0, W, H);
      var cx = W / 2, cy = H / 2;
      ctx.lineWidth = 1;
      for (var k in nodes) { var n = nodes[k]; ctx.strokeStyle = n.ring === 1 ? "rgba(34,211,238,.10)" : "rgba(52,211,153,.06)"; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(n.x, n.y); ctx.stroke(); }
      for (var i = pulses.length - 1; i >= 0; i--) { var p = pulses[i]; p.t += dt * (p.fresh ? 0.9 : 0.6);
        if (p.t >= 1) { p.n.heat = 1; pulses.splice(i, 1); continue; }
        var x = p.x0 + (p.x1 - p.x0) * p.t, y = p.y0 + (p.y1 - p.y0) * p.t;
        ctx.fillStyle = p.c; ctx.globalAlpha = p.fresh ? 1 : 0.55; ctx.beginPath(); ctx.arc(x, y, p.fresh ? 3.2 : 2.2, 0, 7); ctx.fill();
        ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.arc(x, y, p.fresh ? 8 : 5, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      ctx.font = "10px system-ui,sans-serif"; ctx.textAlign = "center";
      for (k in nodes) { n = nodes[k]; n.heat = Math.max(0, n.heat - dt * 0.8);
        var r = n.ring === 1 ? 5 + Math.min(5, Math.log10(1 + (n.v || 0))) : 3.5 + Math.min(4, Math.abs(n.dz || 0) / 2);
        ctx.fillStyle = n.c; ctx.globalAlpha = (omatch(n) ? 1 : 0.12) * (0.35 + 0.65 * Math.max(n.heat, n.ring === 1 ? 0.5 : 0.35));
        ctx.beginPath(); ctx.arc(n.x, n.y, r + n.heat * 5, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
        if (omatch(n) && (n.ring === 1 || W > 760 || ost.focus === "E145")) { ctx.fillStyle = n.ring === 1 ? "#c9d8f0" : "#6f8099"; ctx.fillText(n.n.replace(/_/g, " "), n.x, n.y + r + 11); } }
      var ws = Object.keys(workers);
      ws.forEach(function (w) { var o = workers[w]; ctx.fillStyle = "#fff"; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(o.x || cx, o.y || cy, 4, 0, 7); ctx.fill(); ctx.globalAlpha = 1; });
      ctx.fillStyle = "#e8eef8"; ctx.font = "bold 11px system-ui,sans-serif"; ctx.fillText(ws.length + " worker processes", cx, cy + 34);
    }
    seed(); layout();
    if (!RM) raf = requestAnimationFrame(frame); else paint(0);
    var ro = window.ResizeObserver ? new ResizeObserver(layout) : null; if (ro) ro.observe(cv);
    function setNote() { note.innerHTML = 'Inner ring: ' + (L ? Object.keys(L.families).length : 0) + ' always-on E141 research families (cyan AGI lab, violet RSI lab). Outer ring: the ' + (ok(P.e145) ? P.e145.families.length : 0) + ' E145 families (green = confirmed). White: the real worker processes in the chain. Bright pulses are new signed events; faint ones replay the latest ' + (L ? L.events.length : 0) + '.'; }
    setNote();
    liveHooks.push(function (fresh) { fresh.forEach(function (e) { queue.push(e); }); setNote(); });
    return function () { cancelAnimationFrame(raf); if (ro) ro.disconnect(); };
  } };

  /* 2. live event stream */
  var TYPE = { "experiment.verified": ["VERIFIED", "g"], "experiment.completed": ["COMPLETED", "c"], "experiment.started": ["STARTED", "v"], "experiment.preregistered": ["PREREG", ""], "experiment.rejected": ["REJECTED", "r"], "candidate.rejected": ["CANDIDATE REJECTED", "r"], "experiment.checkpointed": ["CHECKPOINT", "a"] };
  function evRow(e, fresh) {
    var t = TYPE[e.type] || [e.type, ""], li = h("li", fresh ? "new" : "");
    li.innerHTML = '<span class="t">' + esc((e.ts || "").slice(11, 19)) + '</span><span class="q">#' + esc(e.seq) + '</span><span class="e"><span class="cp-tag ' + t[1] + '">' + esc(t[0]) + '</span>' + esc(famOf(e) || "") + ' <span style="color:#6f8099">' + esc(e.experiment_id || "") + (e.worker ? " · " + esc(e.worker) : "") + '</span></span>';
    return li;
  }
  M.stream = { t: "Live research event stream", k: "every 10 s · hash-chained", r: function (b) {
    var ul = h("ul", "cp-stream"); b.appendChild(ul);
    var n = h("div", "cp-note"); b.appendChild(n);
    function fill() { ul.innerHTML = ""; (L ? L.events.slice(0, 18) : []).forEach(function (e) { ul.appendChild(evRow(e, false)); }); n.innerHTML = L ? 'Chain head #' + fmt(L.evidence.event_chain_head_seq) + ' · evaluator-signed chain ' + (L.evidence.evaluator_signed_head && L.evidence.evaluator_signed_head.chain_ok ? '<span class="cp-tag g">INTACT</span>' : '<span class="cp-tag a">CHECKING</span>') + ' · <a href="/e141-live.json">raw feed</a>' : "Live feed unavailable."; }
    fill();
    liveHooks.push(function (fresh) { fresh.slice().reverse().forEach(function (e) { ul.insertBefore(evRow(e, true), ul.firstChild); }); while (ul.children.length > 18) ul.removeChild(ul.lastChild); if (!fresh.length) return; n.innerHTML = 'Chain head #' + fmt(L.evidence.event_chain_head_seq) + ' · ' + fresh.length + ' new event(s) just arrived · <a href="/e141-live.json">raw feed</a>'; });
  } };

  /* 3. hourly throughput */
  M.throughput = { t: "Verified experiments per hour", k: "E141 · last 24 h", r: function (b) {
    var rows = L ? L.throughput_hourly.slice(-(b._n || 24)) : [];
    if (!rows.length) { b.innerHTML = '<p class="cp-note">Live feed unavailable.</p>'; return; }
    var w = cw(b), hh = 190, pad = 26, bw = (w - pad) / rows.length, mx = Math.max.apply(null, rows.map(function (r) { return r.completed; })) || 1;
    var s = '<svg viewBox="0 0 ' + w + ' ' + (hh + 22) + '" role="img" aria-label="Bar chart of verified experiments per hour, split into AGI lab, RSI lab and governance.">';
    [0, 0.5, 1].forEach(function (g) { var y = hh - g * hh; s += '<line x1="' + pad + '" x2="' + w + '" y1="' + y + '" y2="' + y + '" stroke="#1b2742"/><text x="0" y="' + (y + 3) + '">' + Math.round(mx * g) + '</text>'; });
    rows.forEach(function (r, i) { var x = pad + i * bw + 1, y = hh, hid = b._hide || {}, parts = [[hid.agi ? 0 : r.agi, C.cy], [hid.rsi ? 0 : r.rsi, C.vi], [hid.gov ? 0 : (r.gov || 0), C.am], [hid.rej ? 0 : r.rejected, C.rd]];
      s += '<g' + grow(i) + '>'; parts.forEach(function (p) { var ph = (p[0] / mx) * hh; y -= ph; if (ph > 0) s += '<rect x="' + x + '" y="' + y + '" width="' + Math.max(1, bw - 2) + '" height="' + ph + '" rx="1.5" fill="' + p[1] + '"><title>' + esc(r.hour) + ': ' + p[0] + '</title></rect>'; }); s += '</g>';
      if (i % 4 === 0) s += '<text x="' + x + '" y="' + (hh + 14) + '">' + esc(r.hour.slice(11, 16)) + '</text>'; });
    b.innerHTML = s + '</svg><div class="cp-legend"><span><i style="background:' + C.cy + '"></i>AGI lab</span><span><i style="background:' + C.vi + '"></i>RSI lab</span><span><i style="background:' + C.am + '"></i>governance</span><span><i style="background:' + C.rd + '"></i>rejected by evaluator</span></div>';
  }, live: true };

  /* 4. E145 forest of standardized effects */
  M.forest = { t: "23 research families, preregistered", k: "E145 · effect size (Cohen's dz)", r: function (b) {
    if (!ok(P.e145)) { b.innerHTML = '<p class="cp-note">E145 snapshot unavailable.</p>'; return; }
    var f = b._fam || P.e145.families, w = cw(b, 460), rh = 15, lw = Math.min(230, w * 0.34), hh = f.length * rh + 18, mx = Math.max.apply(null, f.map(function (r) { return Math.abs(r.dz); })) || 1;
    var x0 = lw + (w - lw - 90) * (Math.max.apply(null, f.map(function (r) { return Math.max(0, -r.dz); })) / (mx * 2) || 0.12);
    var sc = (w - 90 - x0) / mx;
    var s = '<svg viewBox="0 0 ' + w + ' ' + hh + '" role="img" aria-label="Effect size for each of 23 preregistered E145 research families">';
    s += '<line x1="' + x0 + '" x2="' + x0 + '" y1="0" y2="' + (hh - 14) + '" stroke="#3a4a6b"/>';
    f.forEach(function (r, i) { var y = i * rh + 4, col = r.verdict === "SUPPORTED" ? C.gr : r.verdict === "CONTRADICTED" ? C.rd : C.am, len = Math.abs(r.dz) * sc, x = r.dz >= 0 ? x0 : x0 - len;
      s += '<text x="0" y="' + (y + 9) + '">' + esc(r.name.slice(0, 32)) + '</text><rect x="' + x + '" y="' + y + '" width="' + Math.max(1.5, len) + '" height="10" rx="2" fill="' + col + '"' + growX(i) + '><title>' + esc(r.name) + ': dz ' + r.dz + ', ' + r.wins + ' wins / ' + r.losses + ' losses, p ' + r.p + ', held-out ' + r.heldout + '</title></rect>' +
        '<text x="' + (w - 86) + '" y="' + (y + 9) + '" style="fill:' + col + '">' + esc(r.verdict.slice(0, 12)) + (r.heldout === "GENERALISES" ? " ✓" : "") + '</text>'; });
    b.innerHTML = s + '</svg><div class="cp-note">' + P.e145.findings.n_confirmed + ' confirmed · ' + P.e145.findings.n_inconclusive + ' inconclusive · ' + P.e145.findings.n_negative + ' negative. ✓ = effect also held on held-out units. <a href="' + esc(P.e145.bundle.clawx) + '">E145 bundle</a>, Merkle <code>' + esc(P.e145.bundle.merkle_root.slice(0, 16)) + '…</code>' +
      (ok(P.e146) ? '<br><b>E146 re-tests (with CRN &amp; CUSUM window fixes):</b> ' + P.e146.findings.n_confirmed + '/5 SUPPORTED (model revision flipped CONTRADICTED → SUPPORTED) · <a href="' + esc(P.e146.bundle.clawx) + '">E146 bundle</a>, Merkle <code>' + esc((P.e146.bundle.merkle_root || "").slice(0, 16)) + '…</code>' : '') + '</div>';
  } };

  /* 5. RSI curves E129/E132/E135 */
  M.rsi = { t: "Recursive self-improvement curves", k: "sealed tasks solved per generation", r: function (b) {
    var cs = ok(P.rsi_curves) ? P.rsi_curves : null; if (!cs || !cs.length) { b.innerHTML = '<p class="cp-note">RSI bundles unavailable.</p>'; return; }
    var tabs = h("div", "cp-tabs"), area = h("div"), idx = 0, user = false; b.appendChild(tabs); b.appendChild(area);
    cs.forEach(function (c, i) { var bt = h("button", "", esc(c.evolution)); bt.type = "button"; bt.addEventListener("click", function () { user = true; show(i); }); tabs.appendChild(bt); });
    var COL = { main: C.cy, plan: C.pk, flat: C.am, fixed: C.bl, fixed_budget: "#93c5fd", random: C.mu, compute: C.rd, frozen: "#64748b" };
    function show(i) { idx = i; [].forEach.call(tabs.children, function (bt, j) { bt.setAttribute("aria-pressed", j === i); });
      var c = cs[i], arms = Object.keys(c.arms), G = c.arms.main.length, w = cw(area), hh = 200, pl = 30, pr = 90;
      var X = function (g) { return pl + (G === 1 ? 0 : (g / (G - 1)) * (w - pl - pr)); }, Y = function (v) { return hh - (v / c.tasks) * hh; };
      var s = '<svg viewBox="0 -12 ' + w + ' ' + (hh + 36) + '" role="img" aria-label="' + esc(c.evolution) + ' sealed tasks solved by generation for the main arm and each control">';
      [0, 0.25, 0.5, 0.75, 1].forEach(function (g) { s += '<line x1="' + pl + '" x2="' + (w - pr) + '" y1="' + Y(g * c.tasks) + '" y2="' + Y(g * c.tasks) + '" stroke="#18233c"/><text x="0" y="' + (Y(g * c.tasks) + 3) + '">' + Math.round(g * c.tasks) + '</text>'; });
      for (var g = 0; g < G; g++) s += '<text x="' + (X(g) - 8) + '" y="' + (hh + 16) + '">gen ' + g + '</text>';
      var lab = arms.map(function (a) { return [a, Y(c.arms[a][G - 1])]; }).sort(function (p, q) { return p[1] - q[1]; }), ly = {};
      lab.forEach(function (p, j) { var y = p[1]; if (j && y < ly[lab[j - 1][0]] + 11) y = ly[lab[j - 1][0]] + 11; ly[p[0]] = y; });
      arms.sort(function (a, z) { return a === "main" ? 1 : z === "main" ? -1 : 0; }).forEach(function (a, k) { var v = c.arms[a], d = v.map(function (y, g) { return (g ? "L" : "M") + X(g) + " " + Y(y); }).join(" ");
        var main = a === "main", col = COL[a] || C.mu; s += '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + (main ? 3.5 : 1.6) + '" stroke-linecap="round"' + draw(900, k * 0.08) + '/>';
        v.forEach(function (y, g) { s += '<circle cx="' + X(g) + '" cy="' + Y(y) + '" r="' + (main ? 4 : 2.4) + '" fill="' + col + '"><title>' + esc(a) + ' gen ' + g + ': ' + y + '/' + c.tasks + '</title></circle>'; });
        s += '<text x="' + (w - pr + 6) + '" y="' + (ly[a] + 3) + '" style="fill:' + col + ';font-weight:' + (main ? 800 : 400) + '">' + esc(a) + ' ' + v[v.length - 1] + '</text>'; });
      area.innerHTML = s + '</svg><div class="cp-note"><span class="cp-tag g">' + esc(c.verdict) + '</span> self-written library ' + c.library_size[0] + ' → ' + c.library_size[c.library_size.length - 1] + ' entries, depth ' + c.library_max_depth[0] + ' → ' + c.library_max_depth[c.library_max_depth.length - 1] + ' · gates ' + esc(c.gates) + ' · offline checks ' + esc(c.offline_checks) + ' · <a href="' + esc(c.url) + '">bundle</a><br>Limit: ' + esc(c.limit) + '</div>'; }
    show(cs.length - 1);
    var id = every(9000, function () { if (!user && auto()) show((idx + 1) % cs.length); });
    return function () { clearInterval(id); };
  } };

  /* 6. live E141 RSI by generation */
  M.rsi141 = { t: "Self-improvement search, live", k: "E141 RSI lab · by generation", r: function (b) {
    if (!L) { b.innerHTML = '<p class="cp-note">Live feed unavailable.</p>'; return; }
    var g = L.rsi.by_generation, ks = Object.keys(g).sort(function (a, z) { return a - z; }), w = cw(b), hh = 170, pl = 28, bw = (w - pl - 10) / ks.length;
    var lg = function (v) { return v > 0 ? Math.log10(v + 1) / Math.log10(4000) : 0; };
    var s = '<svg viewBox="0 0 ' + w + ' ' + (hh + 26) + '" role="img" aria-label="Candidates accepted and rejected per generation, log scale, with best held-out score">';
    ks.forEach(function (k, i) { var x = pl + i * bw, a = g[k].accepted, r = g[k].rejected, ha = lg(a) * hh, hr = lg(r) * hh;
      s += '<rect x="' + (x + 4) + '" y="' + (hh - hr) + '" width="' + (bw / 2 - 6) + '" height="' + hr + '" fill="' + C.rd + '" opacity=".75"' + grow(i) + '><title>gen ' + k + ': ' + r + ' rejected</title></rect>' +
        '<rect x="' + (x + bw / 2) + '" y="' + (hh - ha) + '" width="' + (bw / 2 - 6) + '" height="' + ha + '" fill="' + C.gr + '"' + grow(i + 1) + '><title>gen ' + k + ': ' + a + ' accepted</title></rect>' +
        '<text x="' + (x + 4) + '" y="' + (hh + 13) + '">gen ' + esc(k) + '</text><text x="' + (x + 4) + '" y="' + (hh + 24) + '" style="fill:' + C.gr + '">' + a + '/' + (a + r) + '</text>'; });
    var pts = ks.map(function (k, i) { return g[k].best_heldout == null ? null : [pl + i * bw + bw / 2, hh - g[k].best_heldout * hh]; }).filter(Boolean);
    if (pts.length) s += '<path d="' + pts.map(function (p, i) { return (i ? "L" : "M") + p[0] + " " + p[1]; }).join(" ") + '" fill="none" stroke="' + C.am + '" stroke-width="2.5"' + draw(700, 0.3) + '/>' + pts.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.5" fill="' + C.am + '"/>'; }).join("");
    b.innerHTML = s + '</svg><div class="cp-legend"><span><i style="background:' + C.gr + '"></i>accepted</span><span><i style="background:' + C.rd + '"></i>rejected (log scale)</span><span><i style="background:' + C.am + '"></i>best held-out score of accepted</span></div><div class="cp-note">' + fmt(L.rsi.candidates) + ' candidates tested so far; an accepted candidate must beat its parent on held-out tasks, so most are refused.</div>';
  }, live: true };

  /* 7. E148 / E147 / E146 / E145 RSI lineage small multiples */
  M.lineage = { t: "Self-improvement lineages (E148 · E147 · E146 · E145)", k: "parent vs child per generation", r: function (b) {
    var sets = [];
    if (ok(P.e148) && P.e148.rsi_lineage && Object.keys(P.e148.rsi_lineage).length) sets.push(["E148 (" + (P.e148.in_progress ? "live" : "final") + ")", P.e148]);
    if (ok(P.e147) && P.e147.rsi_lineage && Object.keys(P.e147.rsi_lineage).length) sets.push(["E147 (" + (P.e147.in_progress ? "live" : "final") + ")", P.e147]);
    if (ok(P.e146) && P.e146.rsi_lineage) sets.push(["E146 (fixed rule)", P.e146]);
    if (ok(P.e145) && P.e145.rsi_lineage) sets.push(["E145 (original)", P.e145]);
    if (!sets.length) { b.innerHTML = '<p class="cp-note">Unavailable.</p>'; return; }
    var tabs = h("div", "cp-tabs"), area = h("div"), idx = 0, user = false;
    b.appendChild(tabs); b.appendChild(area);
    sets.forEach(function (pair, i) { var bt = h("button", "", esc(pair[0])); bt.type = "button"; bt.addEventListener("click", function () { user = true; show(i); }); tabs.appendChild(bt); });
    function show(i) {
      idx = i; [].forEach.call(tabs.children, function (bt, j) { bt.setAttribute("aria-pressed", j === i); });
      var D = sets[i][1], ln = D.rsi_lineage, ks = Object.keys(ln), cols = b.clientWidth > 900 ? 6 : b.clientWidth < 420 ? 2 : 4, cw = cw_(area) / cols, ch = 70, rows = Math.ceil(ks.length / cols), w = cols * cw;
      var s = '<svg viewBox="0 0 ' + w + ' ' + (rows * (ch + 18)) + '" role="img" aria-label="Self-improvement lineages; line is the parent score per generation, green dots are accepted children, red dots refused children">';
      ks.forEach(function (k, j) { var ox = (j % cols) * cw, oy = Math.floor(j / cols) * (ch + 18), g = ln[k], n = g.length; if (!n) return;
        var all = g.map(function (r) { return r.parent; }).concat(g.map(function (r) { return r.child; })), lo = Math.min.apply(null, all), hi = Math.max.apply(null, all), sp = hi - lo || 1;
        var X = function (t) { return ox + 8 + (t / Math.max(1, n - 1)) * (cw - 22); }, Y = function (v) { return oy + 14 + (1 - (v - lo) / sp) * (ch - 18); };
        s += '<text x="' + (ox + 6) + '" y="' + (oy + 9) + '" style="fill:' + (/adaptive|diagnostic/.test(k) ? C.vi : C.cy) + '">' + esc(k) + '</text>';
        s += '<path d="' + g.map(function (r, t) { return (t ? "L" : "M") + X(t) + " " + Y(r.parent); }).join(" ") + '" fill="none" stroke="#6b7fa3" stroke-width="1.5"' + draw(300, j * 0.05) + '/>';
        g.forEach(function (r, t) { s += '<circle cx="' + X(t) + '" cy="' + Y(r.child) + '" r="' + (r.accepted ? 3.4 : 2) + '" fill="' + (r.accepted ? C.gr : C.rd) + '"><title>' + esc(k) + ' gen ' + r.g + ': parent ' + r.parent + ', child ' + r.child + (r.accepted ? " (accepted)" : " (refused)") + '</title></circle>'; }); });
      var extra = D.in_progress
        ? '<span class="cp-tag a">IN PROGRESS</span> ' + fmt(D.units) + '/' + fmt(D.target_units) + ' units verified · no confirmatory result until final bundle verifies · <a href="/' + esc((D.evolution || "e148").toLowerCase()) + '-snapshot.json">live snapshot</a>'
        : D.rsi.candidates_promoted + ' of ' + D.rsi.candidates_tested + ' candidates promoted · H1/R1: <span class="cp-tag ' + (D.rsi.R1 === "SUPPORTED" ? "g" : "a") + '">' + esc(D.rsi.R1) + '</span> (mean gain ' + (D.rsi.R1_mean_gain >= 0 ? "+" : "") + fmt(D.rsi.R1_mean_gain, 4) + ')' + (D.bundle && D.bundle.clawx ? ' · <a href="' + esc(D.bundle.clawx) + '">signed bundle</a>' : '');
      area.innerHTML = s + '</svg><div class="cp-note">' + extra + '</div>';
    }
    show(0);
    var id = every(11000, function () { if (!user && auto() && sets.length > 1) show((idx + 1) % sets.length); });
    return function () { clearInterval(id); };
  } };

  /* 8. registry growth */
  M.registry = { t: "The evidence registry keeps growing", k: "bundles published per day · drag the range", r: function (b) {
    if (!ok(P.registry)) { b.innerHTML = '<p class="cp-note">Unavailable.</p>'; return; }
    var G = P.registry.growth, st = { v: "cum", a: 0 }, c = ctlRow(b), out = h("div"); b.appendChild(out);
    seg(c, "view", [["cum", "cumulative"], ["day", "per day"]], "cum", function (v) { st.v = v; draw2(); });
    slider(c, "from", 0, G.length - 2, 1, 0, function (v) { return G[v][0]; }, function (v) { st.a = v; draw2(); });
    function draw2() {
      var g = G.slice(st.a), w = cw(out), hh = 150, val = function (r) { return st.v === "cum" ? r[2] : r[1]; }, mx = Math.max.apply(null, g.map(val)) || 1, X = function (i) { return (i / Math.max(1, g.length - 1)) * w; }, Y = function (v) { return hh - (v / mx) * hh; };
      var s2 = '<svg viewBox="0 0 ' + w + ' ' + (hh + 18) + '" role="img" aria-label="Evidence bundles by date">';
      if (st.v === "cum") { var d = g.map(function (r, i) { return (i ? "L" : "M") + X(i) + " " + Y(r[2]); }).join(" ");
        s2 += '<defs><linearGradient id="cpgA" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="' + C.cy + '" stop-opacity=".45"/><stop offset="1" stop-color="' + C.cy + '" stop-opacity="0"/></linearGradient></defs><path d="' + d + ' L' + w + ' ' + hh + ' L0 ' + hh + 'Z" fill="url(#cpgA)"/><path d="' + d + '" fill="none" stroke="' + C.cy + '" stroke-width="2.5"/>'; }
      else { var bw = w / g.length; g.forEach(function (r, i) { var bh = (r[1] / mx) * hh; s2 += '<rect x="' + (i * bw) + '" y="' + (hh - bh) + '" width="' + Math.max(1, bw - 2) + '" height="' + bh + '" fill="' + C.cy + '"><title>' + esc(r[0]) + ': ' + r[1] + ' bundles</title></rect>'; }); }
      s2 += '<text x="0" y="' + (hh + 14) + '">' + esc(g[0][0]) + '</text><text x="' + (w - 62) + '" y="' + (hh + 14) + '">' + esc(g[g.length - 1][0]) + '</text></svg>';
      var t = P.registry.totals, added = g[g.length - 1][2] - (st.a ? G[st.a - 1][2] : 0);
      out.innerHTML = s2 + bigs([[fmt(added), "bundles in this range"], [fmt(t.files), "files served"], [fmt(t.bytes / 1e6) + " MB", "of evidence"], [t.pinned_hash_match + "/" + t.pinned_by_signed_claims, "signed-claim hashes matching", C.gr]]);
    }
    draw2();
  } };

  /* 9. claims donut */
  M.claims = { t: "Signed claims registry", k: "status of every public claim", r: function (b) {
    if (!ok(P.registry)) { b.innerHTML = '<p class="cp-note">Unavailable.</p>'; return; }
    var raw = P.registry.claims_by_status, cb = {}, SHOW = ["VERIFIED", "TESTED", "BENCHMARKED"];
    Object.keys(raw).forEach(function (k) { var g = SHOW.indexOf(k) >= 0 ? k : "OTHER STATUSES"; cb[g] = (cb[g] || 0) + raw[k]; });
    var ks = SHOW.filter(function (k) { return cb[k]; }).concat(cb["OTHER STATUSES"] ? ["OTHER STATUSES"] : []), tot = ks.reduce(function (a, k) { return a + cb[k]; }, 0);
    var CC = { VERIFIED: C.gr, TESTED: C.cy, BENCHMARKED: C.vi, "OTHER STATUSES": "#475569" }, a0 = -Math.PI / 2, R = 60, cx = 75, cy = 75;
    var s = '<svg viewBox="0 0 330 150" role="img" aria-label="Donut chart of claim statuses">';
    ks.forEach(function (k, i) { var a1 = a0 + (cb[k] / tot) * Math.PI * 2, large = a1 - a0 > Math.PI ? 1 : 0;
      s += '<path d="M' + (cx + R * Math.cos(a0)) + ' ' + (cy + R * Math.sin(a0)) + ' A' + R + ' ' + R + ' 0 ' + large + ' 1 ' + (cx + R * Math.cos(a1)) + ' ' + (cy + R * Math.sin(a1)) + '" fill="none" stroke="' + (CC[k] || C.mu) + '" stroke-width="18"' + draw(400, i * 0.1) + '><title>' + esc(k) + ': ' + cb[k] + '</title></path>';
      s += '<rect x="170" y="' + (10 + i * 18) + '" width="10" height="10" rx="2" fill="' + (CC[k] || C.mu) + '"/><text x="186" y="' + (19 + i * 18) + '">' + esc(k) + ' · ' + cb[k] + '</text>'; a0 = a1; });
    b.innerHTML = s + '<text x="' + cx + '" y="' + (cy + 5) + '" text-anchor="middle" style="fill:#fff;font-size:20px;font-weight:900">' + tot + '</text></svg><div class="cp-note">' + tot + ' public claims, each with its own status, limits and file hashes in the signed index. Digest <code>' + esc(P.registry.index_digest.slice(0, 16)) + '…</code> · <a href="/cain42-evidence-index.json">signed index</a></div>';
  } };

  /* 10. replication + audits gauge */
  M.replic = { t: "Does it happen again?", k: "E145 replication & audits", r: function (b) {
    if (!ok(P.e145)) { b.innerHTML = '<p class="cp-note">Unavailable.</p>'; return; }
    var r = P.e145.replication, f = r.rate, R = 52, L2 = Math.PI * R;
    b.innerHTML = '<svg viewBox="0 0 160 96" role="img" aria-label="Gauge: replication direction match rate"><path d="M28 84 A52 52 0 0 1 132 84" fill="none" stroke="#1b2742" stroke-width="13" stroke-linecap="round"/>' +
      '<path d="M28 84 A52 52 0 0 1 132 84" fill="none" stroke="' + C.gr + '" stroke-width="13" stroke-linecap="round" stroke-dasharray="' + (L2 * f) + ' ' + L2 + '"' + (RM ? "" : ' style="animation:cpDraw 1.6s ease-out both;--len:' + L2 + '"') + '/>' +
      '<text x="80" y="76" text-anchor="middle" style="fill:#fff;font-size:22px;font-weight:900">' + fmt(f * 100, 1) + '%</text></svg>' +
      '<div class="cp-bigs"><div><b>' + r.direction_matches + '/' + r.pairs + '</b><small>replications same direction</small></div><div><b>' + esc(P.e145.audits_rejected) + '</b><small>fabricated results caught by the auditor</small></div></div>' +
      '<div class="cp-note">' + esc(P.e145.drills || "") + '</div>';
  } };

  /* 11. continuous verification */
  M.checks = { t: "Live site verification", k: "every 15 min, failures included", r: function (b) {
    if (!ok(P.registry)) { b.innerHTML = '<p class="cp-note">Unavailable.</p>'; return; }
    var v = P.registry.verification, g = h("div", "cp-checks");
    v.checks.filter(function (c) { return c.pass; }).forEach(function (c, i) { var d = h("div", "cp-ck ok", "<b>PASS</b>" + esc(c.check) + '<br><span style="color:#6f8099">' + esc(c.detail) + '</span>'); d.style.animationDelay = (i * 0.06) + "s"; g.appendChild(d); });
    b.appendChild(g); var l = v.last_24h; b.appendChild(h("div", "cp-note", 'Latest run ' + esc(ago(v.at)) + ': ' + v.passed + ' of ' + v.total + ' checks passing (all results, every run, in the full log). Last 24 h: ' + fmt(l.checks_passed) + ' of ' + fmt(l.checks_run) + ' checks passed over ' + l.runs + ' runs · <a href="/continuous-verification.json">full log</a>'));
  } };

  /* 12. spotlight carousel of milestones */
  M.spot = { t: "Evidence spotlight", k: "rotating · each links to its bundle", r: function (b) {
    var ms = ok(P.milestones) ? P.milestones : []; if (!ms.length) { b.innerHTML = '<p class="cp-note">Unavailable.</p>'; return; }
    var box = h("div", "cp-spot"), pr = h("div", "cp-prog", "<i></i>"), nav = h("div", "cp-tabs"), i = Math.floor(Math.random() * ms.length);
    b.appendChild(box); b.appendChild(pr); b.appendChild(nav);
    var prev = h("button", "", "‹ prev"), next = h("button", "", "next ›"); prev.type = next.type = "button"; nav.appendChild(prev); nav.appendChild(next);
    function show() { var m = ms[i]; box.style.opacity = 0; setTimeout(function () { box.innerHTML = '<span class="cp-tag ' + (m.group === "intelligence" ? "c" : "v") + '">' + esc(m.tag) + ' · ' + (m.group === "intelligence" ? "intelligence signal" : "signed receipt") + '</span><div class="big" style="margin-top:6px">' + esc(m.text) + '</div><div class="lim">Limit: ' + esc(m.limit) + '</div><div class="cp-note"><a href="' + esc(m.url) + '">Open the evidence →</a> · ' + (i + 1) + ' of ' + ms.length + '</div>'; box.style.opacity = 1; }, RM ? 0 : 220);
      var bar = pr.firstChild; bar.classList.remove("run"); void bar.offsetWidth; bar.style.animationDuration = "8s"; if (!RM) bar.classList.add("run"); }
    prev.addEventListener("click", function () { i = (i - 1 + ms.length) % ms.length; show(); });
    next.addEventListener("click", function () { i = (i + 1) % ms.length; show(); });
    show(); var id = every(8000, function () { if (auto()) { i = (i + 1) % ms.length; show(); } });
    return function () { clearInterval(id); };
  } };

  /* 13. constellation views carousel */
  M.views = { t: "30 signed evidence views", k: "E143 constellation · rotating", r: function (b) {
    var vs = ok(P.views) ? P.views : []; if (!vs.length) { b.innerHTML = '<p class="cp-note">Unavailable.</p>'; return; }
    var box = h("div", "cp-spot"), i = Math.floor(Math.random() * vs.length), pr = h("div", "cp-prog", "<i></i>"); b.appendChild(box); b.appendChild(pr);
    function show() { var v = vs[i]; box.style.opacity = 0; setTimeout(function () { box.innerHTML = '<div class="cp-mk">' + esc(v.kicker) + ' · view ' + (i + 1) + '/' + vs.length + '</div><div class="big" style="margin:4px 0">' + esc(v.title) + '</div><div style="color:#dbe6f7;font-weight:700">' + esc(v.headline) + '</div><div class="cp-note" style="color:#b7c4da">' + esc(v.interpretation) + '</div>' + (v.limits.length ? '<div class="lim">Limit: ' + esc(v.limits.join("; ")) + '</div>' : '') + '<div class="cp-note"><a href="/e143-constellation.json">signed constellation feed</a></div>'; box.style.opacity = 1; }, RM ? 0 : 220);
      var bar = pr.firstChild; bar.classList.remove("run"); void bar.offsetWidth; bar.style.animationDuration = "10s"; if (!RM) bar.classList.add("run"); }
    show(); var id = every(10000, function () { if (auto()) { i = (i + 1) % vs.length; show(); } });
    box.addEventListener("click", function () { i = (i + 1) % vs.length; show(); });
    return function () { clearInterval(id); };
  } };

  /* 14. newest bundles */
  M.bundles = { t: "Newest AGI–RSI evidence bundles", k: "published, hash-listed, verifiable", r: function (b) {
    var bs = ok(P.bundles) ? P.bundles : []; var ul = h("ul", "cp-list"); b.appendChild(ul);
    function li(x) { var u = SITE === "clawx" ? x.clawx : (x.studio || x.clawx); return h("li", "", '<a href="' + esc(u) + '">' + esc(x.title || x.slug) + '</a><small>' + esc(x.dated || "") + ' · ' + fmt(x.files) + ' files · ' + esc(x.kind) + (x.merkle_root ? ' · Merkle ' + esc(x.merkle_root.slice(0, 12)) + '…' : '') + (x.manifest ? ' · <span class="cp-tag g">manifest</span>' : '') + '</small>'); }
    bs.slice(0, 9).forEach(function (x) { ul.appendChild(li(x)); });
    var k = 9, id = every(4200, function () { if (!auto() || bs.length <= 9) return; ul.removeChild(ul.lastChild); ul.insertBefore(li(bs[k++ % bs.length]), ul.firstChild); });
    b.appendChild(h("div", "cp-note", fmt(bs.length) + ' recent AGI–RSI bundles cycling · <a href="https://clawx.click/evidence/">browse all ' + (ok(P.registry) ? fmt(P.registry.totals.bundles) : "") + '</a>'));
    return function () { clearInterval(id); };
  } };

  /* 14a. Capability map: every sealed evolution grouped by what it proves. */
  var DOMAINS = [
    ["Governed memory", /memor|retriev|tombstone|compact|federat|shard|skill card|merge|store|recall/i],
    ["Governance & quorum", /quorum|byzantine|oracle|collus|replica|pbft|anchor|consensus|leadership/i],
    ["Receipts & proof", /receipt|seal|certificate|proof|merkle|signature|attest|notar/i],
    ["Audit & verification", /audit|verif|re-verif|tamper|certificate|hitting|budget|sample/i],
    ["RSI & search", /rsi|self-improv|generation|search|grammar|portfolio|schedul|candidate|promot/i],
    ["Security & attacks", /attack|poison|adversar|inject|jailbreak|exploit|kill|quarantin|contain/i],
    ["Agents & delegation", /agent|delegat|lease|authority|capabilit|identity|role|specialist/i],
    ["Data & retrieval", /retriev|dataset|privacy|selective|disclos|payload|index|shard/i]
  ];
  function domainOf(e) {
    var t = ((e.win || "") + " " + (e.title || "") + " " + (e.evolution || "")).toLowerCase();
    for (var i = 0; i < DOMAINS.length; i++) if (DOMAINS[i][1].test(t)) return DOMAINS[i][0];
    return "Other bounded results";
  }
  M.capabilities = { t: "Capability map", k: "every sealed evolution grouped by what it proves", r: function (b) {
    var rows = evs(); if (!rows.length) { b.innerHTML = '<p class="cp-note">The evolution feed is unavailable right now.</p>'; return; }
    var groups = {}, order = [];
    rows.forEach(function (e) { var d = domainOf(e); if (!groups[d]) { groups[d] = []; order.push(d); } groups[d].push(e); });
    order.sort(function (a, c) { return groups[c].length - groups[a].length; });
    var cards = order.map(function (d) {
      var g = groups[d], top = g[0];
      return '<a class="cp-cap" href="' + esc(top.url || "/evidence/") + '"><div class="cp-cap-n">' + fmt(g.length) + '</div>' +
        '<div class="cp-cap-d">' + esc(d) + '</div>' +
        '<div class="cp-cap-t">newest: <b>' + esc(top.evolution || "") + '</b> · ' + esc(top.seal || "") + '</div>' +
        '<div class="cp-cap-w">' + esc((top.win || top.title || "").slice(0, 120)) + '</div></a>';
    }).join("");
    b.innerHTML = '<div class="cp-cap-grid">' + cards + '</div><p class="cp-note">' + fmt(rows.length) + ' sealed evolutions mapped to ' + order.length + ' capability domains · every card opens the signed bundle · <a href="/evidence/">full index →</a></p>';
  } };

  /* 14b. EVERY sealed evolution in the live feed (300s and 400s, newest first) */
  M.evolutions = { t: "Every sealed evolution, live", k: "300s · 400s · newest first · click to open", r: function (b) {
    var rows = evs();
    if (!rows.length) { b.innerHTML = '<p class="cp-note">The evolution feed is unavailable right now.</p>'; return; }
    var head = h("div", "cp-note", fmt(rows.length) + " sealed evolutions in the live feed · newest first · every one links to its signed bundle");
    var list = h("div", "cp-evolist");
    function row(e, i) {
      var v = String(e.verdict || "").toLowerCase();
      var cls = v === "allowed" ? "g" : v === "denied" ? "r" : "a";
      var a = h("a", "cp-evo",
        '<span class="cp-evo-id">' + esc(e.evolution || "") + '</span>' +
        '<span class="cp-tag ' + cls + '">' + esc(e.verdict || "SEALED") + '</span>' +
        '<span class="cp-evo-seal">' + esc(e.seal || "") + '</span>' +
        '<span class="cp-evo-win">' + esc((e.win || e.title || "").slice(0, 220)) + '</span>' +
        '<span class="cp-evo-date">' + esc(e.date || "") + '</span>');
      a.href = e.url || "/evidence/";
      if (i < 16) a.style.animationDelay = (i * 18) + "ms";
      else a.style.animation = "none";
      return a;
    }
    // Render a light first page; the full 200+ list is one click away.
    var LIMIT = 40;
    rows.slice(0, LIMIT).forEach(function (e, i) { list.appendChild(row(e, i)); });
    b.appendChild(head); b.appendChild(list);
    if (rows.length > LIMIT) {
      var more = h("button", "cp-btn", "Show all " + fmt(rows.length) + " evolutions");
      more.type = "button";
      more.addEventListener("click", function () {
        rows.slice(LIMIT).forEach(function (e, i) { list.appendChild(row(e, i + LIMIT)); });
        more.remove();
      });
      b.appendChild(more);
    }
    b.appendChild(h("div", "cp-note", '<a href="/evidence/">Full evidence index</a> · <a href="/wins.html">every win</a> · <a href="/agi-rsi-portal.json">raw feed</a>'));
  } };

  /* 14c. seal progression chart: 300s → 400s */
  M.seals = { t: "Seal progression: 300s to 400s", k: "OMEGA seal number · newest 80 · colour = verdict", r: function (b) {
    var rows = evs().slice(0, 80).slice().reverse();
    if (!rows.length) { b.innerHTML = '<p class="cp-note">The evolution feed is unavailable right now.</p>'; return; }
    var W = 900, H = 240, pad = 18, n = rows.length;
    var lo = Math.min.apply(null, rows.map(function (e) { return e.seal_number || 0; }));
    var hi = Math.max.apply(null, rows.map(function (e) { return e.seal_number || 0; }));
    if (hi <= lo) hi = lo + 1;
    var bw = (W - pad * 2) / n;
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="OMEGA seal number for the newest ' + n + ' sealed evolutions">';
    s += '<line x1="' + pad + '" y1="' + (H - pad) + '" x2="' + (W - pad) + '" y2="' + (H - pad) + '" stroke="#2a3b5e"/>';
    rows.forEach(function (e, i) {
      var val = e.seal_number || lo;
      var hgt = Math.max(2, (val - lo + 1) / (hi - lo + 1) * (H - pad * 2));
      var v = String(e.verdict || "").toLowerCase();
      var col = v === "allowed" ? "#34d399" : v === "denied" ? "#f87171" : "#fbbf24";
      var x = pad + i * bw + 1, y = H - pad - hgt;
      s += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + Math.max(1, bw - 2).toFixed(1) + '" height="' + hgt.toFixed(1) + '" fill="' + col + '" opacity=".9"><title>' + esc(e.evolution + " · " + (e.seal || "") + " · " + (e.verdict || "")) + '</title></rect>';
    });
    s += '<text x="' + pad + '" y="14" fill="#8d9cb8" font-size="11">' + esc(rows[0].evolution) + " · " + esc(rows[0].seal || "") + '</text>';
    s += '<text x="' + (W - pad) + '" y="14" fill="#8d9cb8" font-size="11" text-anchor="end">' + esc(rows[n - 1].evolution) + " · " + esc(rows[n - 1].seal || "") + '</text>';
    s += '</svg>';
    b.innerHTML = s + '<div class="cp-note">Every bar is one sealed evolution, ordered by OMEGA seal number. Green = ALLOWED, amber = other, red = DENIED. Hover a bar for its label. <a href="/evidence/omega-publication-seals/">seal index</a>.</div>';
  } };

  /* 15. verify-it-yourself tool */
  M.verify = { t: "Verify it yourself, in your browser", k: "SHA-256 · nothing to install", r: function (b) {
    var bs = (ok(P.bundles) ? P.bundles : []).filter(function (x) { return x.samples.length && (SITE === "clawx" || (x.studio && x.studio_ok)); });
    var wrap = h("div", "cp-vt"); b.appendChild(wrap);
    if (!bs.length) { wrap.innerHTML = '<p class="cp-note">No verifiable bundle on this site right now.</p>'; return; }
    var sel = h("select"); sel.setAttribute("aria-label", "Evidence bundle to verify");
    bs.forEach(function (x, i) { var o = h("option", "", esc((x.title || x.slug).slice(0, 80))); o.value = i; sel.appendChild(o); });
    var row = h("div", "row"), b1 = h("button", "cp-btn", "Verify a random file"), b2 = h("button", "cp-btn", "Check Merkle root"), out = h("div", "cp-out");
    b1.type = b2.type = "button"; row.appendChild(b1); row.appendChild(b2); wrap.appendChild(sel); wrap.appendChild(row); wrap.appendChild(out);
    out.textContent = "Pick a bundle and press Verify. Your browser downloads the bundle's manifest and one of its files, hashes the file itself, and compares.";
    function base(x) { return SITE === "clawx" ? "/evidence/" + x.slug + "/" : "/proof/bundle/" + x.slug + "/"; }
    function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (v) { return ("0" + v.toString(16)).slice(-2); }).join(""); }
    function expected(man, path) { var f = man.files; if (Array.isArray(f)) { for (var i = 0; i < f.length; i++) if (f[i].path === path) return f[i].sha256; return null; } return f ? f[path] : null; }
    b1.addEventListener("click", function () {
      var x = bs[sel.value], s = rnd(x.samples); if (!window.crypto || !crypto.subtle) { out.textContent = "This browser has no WebCrypto (needs HTTPS)."; return; }
      out.innerHTML = "Fetching " + esc(x.manifest) + " and " + esc(s.path) + " …";
      Promise.all([get(base(x) + x.manifest), fetch(base(x) + s.path.split("/").map(encodeURIComponent).join("/"), { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.arrayBuffer(); })])
        .then(function (rs) { return crypto.subtle.digest("SHA-256", rs[1]).then(function (d) { return [rs[0], rs[1], hex(d)]; }); })
        .then(function (r) { var want = expected(r[0], s.path), good = want === r[2];
          out.innerHTML = "bundle   " + esc(x.slug) + "\nfile     " + esc(s.path) + " (" + fmt(r[1].byteLength) + " bytes)\nmanifest " + esc(want || "not listed") + "\nbrowser  " + esc(r[2]) + "\nresult   " + (good ? '<span class="ok">MATCH — the published file is byte-identical to its manifest entry</span>' : '<span class="no">MISMATCH — report it</span>'); })
        .catch(function (e) { out.innerHTML = '<span class="no">Could not verify: ' + esc(e.message) + '</span>'; });
    });
    b2.addEventListener("click", function () { var x = bs[sel.value]; if (!x.merkle_root) { out.textContent = "This bundle publishes no MERKLE_ROOT.txt; use its manifest instead."; return; }
      fetch(base(x) + "MERKLE_ROOT.txt", { cache: "no-store" }).then(function (r) { return r.text(); }).then(function (t) { var m = t.trim().slice(0, 64), good = m === x.merkle_root;
        out.innerHTML = "published MERKLE_ROOT.txt  " + esc(m) + "\nportal feed (rebuilt 2 min) " + esc(x.merkle_root) + "\nresult  " + (good ? '<span class="ok">MATCH</span>' : '<span class="no">MISMATCH</span>') + "\nFull offline re-check: download the bundle and run its standalone verifier (imports no CAIN code)."; }).catch(function (e) { out.innerHTML = '<span class="no">' + esc(e.message) + '</span>'; }); });
  } };


  /* ================= interactive laboratory modules (16-layout edition) =================
     Every control below recomputes from published rows already in /agi-rsi-portal.json or /e141-live.json.
     Nothing is simulated: changing a knob changes which real rows are counted, never the rows themselves. */
  function ctlRow(b) { var d = h("div", "cpx-ctl"); b.appendChild(d); return d; }
  function seg(parent, label, opts, cur, onch) {
    var w = h("span", "cpx-lab", esc(label) + " "), g = h("span", "cpx-seg"); w.appendChild(g);
    opts.forEach(function (o) { var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o;
      var bt = h("button", v === cur ? "on" : "", esc(t)); bt.type = "button"; bt.setAttribute("aria-pressed", v === cur);
      bt.addEventListener("click", function () { [].forEach.call(g.children, function (c) { c.classList.remove("on"); c.setAttribute("aria-pressed", "false"); }); bt.classList.add("on"); bt.setAttribute("aria-pressed", "true"); onch(v); });
      g.appendChild(bt); });
    parent.appendChild(w); return g;
  }
  function slider(parent, label, min, max, step, val, show, oninp) {
    var w = h("label", "cpx-lab"), s = h("input"), o = h("b", "cpx-v");
    s.type = "range"; s.min = min; s.max = max; s.step = step; s.value = val; s.setAttribute("aria-label", label);
    w.appendChild(document.createTextNode(label + " ")); w.appendChild(s); w.appendChild(o);
    function u() { o.textContent = show(+s.value); oninp(+s.value); } s.addEventListener("input", u); parent.appendChild(w); o.textContent = show(+val); return s;
  }
  function select(parent, label, opts, cur, onch) {
    var w = h("label", "cpx-lab"), s = h("select"); s.setAttribute("aria-label", label);
    opts.forEach(function (o) { var op = h("option", null, esc(o[1])); op.value = o[0]; if (o[0] === cur) op.selected = true; s.appendChild(op); });
    s.addEventListener("change", function () { onch(s.value); }); w.appendChild(document.createTextNode(label + " ")); w.appendChild(s); parent.appendChild(w); return s;
  }
  function btn(parent, text, fn) { var b2 = h("button", "cp-btn cpx-b", esc(text)); b2.type = "button"; b2.addEventListener("click", fn); parent.appendChild(b2); return b2; }
  function bigs(items) { return '<div class="cpx-big">' + items.map(function (x) { return '<div><b' + (x[2] ? ' style="color:' + x[2] + '"' : '') + '>' + x[0] + '</b><small>' + esc(x[1]) + '</small></div>'; }).join("") + '</div>'; }
  function expl(text) { return '<p class="cpx-x">' + text + '</p>'; }
  // one-sided exact sign test P(X >= w | n = w + l, 0.5), ties dropped (the convention the E148 bundle uses)
  function signP(w, l) { var n = w + l; if (!n) return 1; var lp = function (k) { var s = 0; for (var i = 1; i <= k; i++) s += Math.log(i); return s; };
    var tot = 0; for (var k = w; k <= n; k++) tot += Math.exp(lp(n) - lp(k) - lp(n - k) - n * Math.LN2); return Math.min(1, tot); }
  function holm(ps, a) { var idx = ps.map(function (p, i) { return [p, i]; }).sort(function (x, y) { return x[0] - y[0]; }), m = ps.length, rej = {};
    for (var k = 0; k < m; k++) { if (idx[k][0] <= a / (m - k)) rej[idx[k][1]] = 1; else break; } return rej; }
  function line(pts, w, hh, mx, mn, col, dash) { if (!pts.length) return ""; mn = mn || 0; var sx = pts.length > 1 ? (w - 34) / (pts.length - 1) : 0;
    return '<polyline fill="none" stroke="' + col + '" stroke-width="2"' + (dash ? ' stroke-dasharray="4 3"' : '') + ' points="' + pts.map(function (v, i) { return (30 + i * sx).toFixed(1) + "," + (hh - ((v - mn) / ((mx - mn) || 1)) * (hh - 10)).toFixed(1); }).join(" ") + '"/>'; }

  /* 16. family interrogator (live E141) */
  M.famx = { t: "Interrogate a research family", k: "E141 · live · click a family", r: function (b) {
    var st = { lab: "ALL", sort: "verified", min: 0, pick: null };
    var c = ctlRow(b), out = h("div"), det = h("div", "cpx-det"); b.appendChild(out); b.appendChild(det);
    seg(c, "lab", [["ALL", "all"], ["AGI_LAB", "AGI"], ["RSI_LAB", "RSI"], ["GOVERNANCE_LAB", "governance"]], st.lab, function (v) { st.lab = v; draw2(); });
    seg(c, "sort by", [["verified", "verified"], ["share", "supported %"], ["effect", "mean effect"], ["holm", "Holm-significant"]], st.sort, function (v) { st.sort = v; draw2(); });
    var mx = L ? Math.max.apply(null, Object.keys(L.families).map(function (f) { return L.families[f].primary_tests; })) : 100;
    slider(c, "min. tests", 0, Math.min(500, mx), 5, 0, function (v) { return v; }, function (v) { st.min = v; draw2(); });
    function draw2() {
      if (!L) { out.innerHTML = '<p class="cp-note">Live feed unavailable.</p>'; return; }
      var fs = Object.keys(L.families).map(function (f) { var x = L.families[f]; return { f: f, x: x, share: x.verified ? x.supported / x.verified : 0 }; })
        .filter(function (r) { return (st.lab === "ALL" || r.x.lab === st.lab) && r.x.primary_tests >= st.min; });
      fs.sort(function (a, z) { return st.sort === "share" ? z.share - a.share : st.sort === "effect" ? Math.abs(z.x.mean_effect) - Math.abs(a.x.mean_effect) : st.sort === "holm" ? z.x.holm_significant - a.x.holm_significant : z.x.verified - a.x.verified; });
      var tv = fs.reduce(function (s, r) { return s + r.x.verified; }, 0), ts = fs.reduce(function (s, r) { return s + r.x.supported; }, 0), th = fs.reduce(function (s, r) { return s + r.x.holm_significant; }, 0);
      out.innerHTML = bigs([[fs.length, "families shown"], [fmt(tv), "verified experiments"], [fmt(ts), "supported", C.gr], [fmt(th), "Holm-significant tests", C.vi]]) +
        fs.map(function (r) { var x = r.x, n = x.verified || 1;
          return '<div class="cpx-row' + (st.pick === r.f ? ' on' : '') + '" data-f="' + esc(r.f) + '" tabindex="0" role="button"><span>' + esc(r.f) + '</span><span class="cpx-bar" title="supported / contradicted / inconclusive">' +
            '<i style="width:' + (100 * x.supported / n) + '%;background:' + C.gr + '"></i><i style="width:' + (100 * x.contradicted / n) + '%;background:' + C.rd + '"></i><i style="width:' + (100 * x.inconclusive / n) + '%;background:#334155"></i></span><span>' + fmt(x.verified) + '</span></div>'; }).join("") +
        '<div class="cp-legend"><span><i style="background:' + C.gr + '"></i>supported</span><span><i style="background:' + C.rd + '"></i>contradicted</span><span><i style="background:#334155"></i>inconclusive</span></div>';
      [].forEach.call(out.querySelectorAll(".cpx-row"), function (row) { var go = function () { st.pick = row.dataset.f; draw2(); }; row.addEventListener("click", go); row.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } }); });
      var p = st.pick && L.families[st.pick];
      det.innerHTML = p ? '<div class="cpx-card"><b>' + esc(st.pick) + '</b> · ' + esc(p.domain) + ' · <span class="cp-tag">' + esc(p.lab) + '</span>' +
        bigs([[fmt(p.primary_tests), "primary tests"], [fmt(p.supported), "supported", C.gr], [fmt(p.contradicted), "contradicted", C.rd], [fmt(p.inconclusive), "inconclusive"], [fmt(p.holm_significant), "Holm-significant", C.vi], [p.replicated + "/" + p.replications, "replications that repeated"], [fmt(p.mean_effect, 4), "mean effect (" + p.direction + " is better)"]]) + '</div>'
        : expl("Click any family to open its live record. Each bar is the real split of verified experiments into supported, contradicted and inconclusive outcomes, recomputed every 10 s from the engine feed.");
    }
    draw2(); liveHooks.push(function () { draw2(); });
  } };

  /* 17. significance dial (E145) */
  M.alpha = { t: "Move the significance threshold", k: "E145 · 23 preregistered families", r: function (b) {
    var AL = [0.0001, 0.0005, 0.001, 0.005, 0.01, 0.05, 0.1], st = { ai: 5, corr: "holm", dz: 0 };
    var c = ctlRow(b), out = h("div"); b.appendChild(out);
    slider(c, "alpha", 0, AL.length - 1, 1, st.ai, function (v) { return AL[v]; }, function (v) { st.ai = v; draw2(); });
    seg(c, "correction", [["holm", "Holm"], ["bonf", "Bonferroni"], ["none", "none"]], st.corr, function (v) { st.corr = v; draw2(); });
    slider(c, "min. effect dz", 0, 3, 0.1, 0, function (v) { return v.toFixed(1); }, function (v) { st.dz = v; draw2(); });
    function draw2() {
      var fam = ok(P.e145) ? P.e145.families.slice() : []; if (!fam.length) { out.innerHTML = '<p class="cp-note">E145 data unavailable.</p>'; return; }
      var a = AL[st.ai], ps = fam.map(function (f) { return parseFloat(f.p); }), m = ps.length, rej = st.corr === "holm" ? holm(ps, a) : {};
      var pass = fam.map(function (f, i) { var sig = st.corr === "holm" ? !!rej[i] : st.corr === "bonf" ? ps[i] <= a / m : ps[i] <= a; return sig && f.dz >= st.dz; });
      var n = pass.filter(Boolean).length, order = fam.map(function (f, i) { return i; }).sort(function (x, y) { return ps[x] - ps[y]; });
      var w = cw(out), rh = 15, hh = order.length * rh + 24, mx = 14;
      var s = '<svg viewBox="0 0 ' + w + ' ' + hh + '" role="img" aria-label="Families ordered by p-value; filled dots pass the threshold you set.">';
      var thr = st.corr === "bonf" ? a / m : a, tx = 170 + Math.min(mx, -Math.log10(thr)) / mx * (w - 200);
      s += '<line x1="' + tx + '" x2="' + tx + '" y1="0" y2="' + (hh - 18) + '" stroke="' + C.am + '" stroke-dasharray="3 3"/><text x="' + (tx + 4) + '" y="' + (hh - 6) + '">−log10 threshold' + (st.corr === "holm" ? " (smallest step)" : "") + '</text>';
      order.forEach(function (i, k) { var f = fam[i], y = 10 + k * rh, x = 170 + Math.min(mx, -Math.log10(Math.max(ps[i], 1e-14))) / mx * (w - 200);
        s += '<text x="0" y="' + (y + 4) + '">' + esc(f.id) + '</text><line x1="170" x2="' + x + '" y1="' + y + '" y2="' + y + '" stroke="#1b2742"/><circle cx="' + x + '" cy="' + y + '" r="5" fill="' + (pass[i] ? C.gr : "none") + '" stroke="' + (pass[i] ? C.gr : C.mu) + '"><title>' + esc(f.name) + ': p ' + f.p + ', dz ' + f.dz + ', published ' + f.verdict + '</title></circle>'; });
      out.innerHTML = bigs([[n + " / " + m, "families pass your rule", n ? C.gr : C.rd], [P.e145.findings.n_confirmed + " / " + m, "published confirmatory verdict (fixed rule)"], ["α " + a, st.corr === "none" ? "no multiplicity correction" : st.corr + " correction"]]) + s + '</svg>' +
        expl("Every dot is a real preregistered family with its published p-value and effect size. Loosen or tighten the rule and watch how many survive: the published verdict used one fixed rule (Holm at α 0.05 plus the preregistered direction), so it does not move with the dial. Dropping the correction shows how many would look significant by chance-shopping.");
    }
    draw2();
  } };

  /* 18. re-run the E148 confirmatory test in the browser */
  M.blocks = { t: "Re-run the E148 test yourself", k: "E148 · 24 sealed blocks · sign test", r: function (b) {
    var st = { cmp: "base", n: 24, set: "primary" }, c = ctlRow(b), out = h("div"); b.appendChild(out);
    seg(c, "data", [["primary", "primary (24 blocks)"], ["held", "held-out 2D (16)"]], st.set, function (v) { st.set = v; st.n = 99; nS.max = rows().length; nS.value = rows().length; draw2(); });
    var cmpG = seg(c, "compare G148 with", [["base", "parent G147"], ["x2", "G147 at 2× compute"], ["eff", "G147 (efficiency)"]], st.cmp, function (v) { st.cmp = v; draw2(); });
    var nS = slider(c, "blocks used", 2, 24, 1, 24, function (v) { return v; }, function (v) { st.n = v; draw2(); });
    function rows() { var e = ok(P.e148) ? P.e148 : null; if (!e) return []; return st.set === "held" ? (e.held_out.per_block || []) : (e.primary.per_block || []); }
    function diffOf(r) { if (st.set === "held") return r.diff != null ? r.diff : r.g148 - r.g147; return st.cmp === "x2" ? r.g148_discoveries - r.g147_2x_discoveries : st.cmp === "eff" ? r.g148_eff - r.g147_eff : r.g148_discoveries - r.g147_discoveries; }
    function draw2() {
      var all = rows(); if (!all.length) { out.innerHTML = '<p class="cp-note">E148 data unavailable.</p>'; return; }
      cmpG.style.opacity = st.set === "held" ? .4 : 1;
      var use = all.slice(0, Math.min(st.n, all.length)), d = use.map(diffOf), wn = d.filter(function (x) { return x > 0; }).length, ls = d.filter(function (x) { return x < 0; }).length, tie = d.length - wn - ls;
      var mean = d.reduce(function (s, x) { return s + x; }, 0) / d.length, p = signP(wn, ls);
      var pub = null; if (use.length === all.length) pub = st.set === "held" ? P.e148.held_out.exact_sign_p : st.cmp === "base" ? P.e148.primary.exact_sign_p : st.cmp === "x2" ? P.e148.primary.vs_2x_compute_sign_p : null;
      var w = cw(out), hh = 150, mxd = Math.max.apply(null, d.map(Math.abs)) || 1, bw = (w - 30) / all.length;
      var s = '<svg viewBox="0 0 ' + w + ' ' + (hh + 16) + '" role="img" aria-label="Per-block difference G148 minus comparison; bars above the line favour G148."><line x1="26" x2="' + w + '" y1="' + hh / 2 + '" y2="' + hh / 2 + '" stroke="#334155"/>';
      all.forEach(function (r, i) { var v = diffOf(r), on = i < use.length, bh = Math.abs(v) / mxd * (hh / 2 - 6), y = v >= 0 ? hh / 2 - bh : hh / 2;
        s += '<rect x="' + (28 + i * bw) + '" y="' + y + '" width="' + Math.max(2, bw - 3) + '" height="' + Math.max(1, bh) + '" rx="2" fill="' + (v > 0 ? C.gr : v < 0 ? C.rd : C.mu) + '" opacity="' + (on ? 1 : .18) + '"><title>block ' + r.block + ': ' + (+v.toFixed(4)) + '</title></rect>'; });
      s += '<text x="0" y="12">+' + (+mxd.toFixed(3)) + '</text><text x="0" y="' + (hh - 2) + '">−' + (+mxd.toFixed(3)) + '</text></svg>';
      out.innerHTML = bigs([[wn + " / " + ls + " / " + tie, "wins / losses / ties"], [(mean >= 0 ? "+" : "") + fmt(mean, st.cmp === "eff" ? 4 : 3), "mean difference per block", mean > 0 ? C.gr : C.rd], [p < 0.001 ? p.toExponential(2) : fmt(p, 4), "one-sided sign-test p (your browser)", p < 0.05 ? C.gr : C.am],
        [pub == null ? "—" : (Math.abs(pub - p) < 1e-9 ? "✓ " : "✗ ") + fmt(pub, 4), pub == null ? "published value (all blocks only)" : "published bundle value"]]) + s +
        expl("These are the real per-block discovery counts from the sealed E148 run. Shrink the number of blocks to see how fragile a result is with less data, or switch the comparison to a parent given twice the compute. With every block selected your browser's p-value must equal the one in the signed bundle. E148's final verdict stayed <b>NOT_PROMOTED (INCONCLUSIVE)</b> because the fresh-seed replication missed its preregistered bar.");
    }
    draw2();
  } };

  /* 19. generation scrubber over the self-written-library RSI curves */
  M.scrub = { t: "Scrub through self-improvement generations", k: "E129–E136 · sealed tasks solved", r: function (b) {
    var cs = ok(P.rsi_curves) ? P.rsi_curves : []; if (!cs.length) { b.innerHTML = '<p class="cp-note">RSI curves unavailable.</p>'; return; }
    var st = { e: 0, g: cs[0].arms.main.length - 1, hide: {} }, timer = 0, c = ctlRow(b), c2 = ctlRow(b), out = h("div"); b.appendChild(out);
    seg(c, "evolution", cs.map(function (x, i) { return [i, x.evolution]; }), 0, function (v) { st.e = v; st.g = cs[v].arms.main.length - 1; gS.max = st.g; gS.value = st.g; armBtns(); draw2(); });
    var gS = slider(c, "generation", 0, st.g, 1, st.g, function (v) { return v; }, function (v) { st.g = v; draw2(); });
    var pb = btn(c, "▶ play", function () { if (timer) { clearInterval(timer); timer = 0; pb.textContent = "▶ play"; return; } st.g = 0; pb.textContent = "■ stop";
      timer = setInterval(function () { gS.value = st.g; draw2(); if (++st.g > +gS.max) { clearInterval(timer); timer = 0; pb.textContent = "▶ play"; st.g = +gS.max; } }, 900); });
    function armBtns() { c2.innerHTML = '<span class="cpx-lab">arms</span>'; Object.keys(cs[st.e].arms).forEach(function (a) { var x = h("button", "cpx-chip" + (st.hide[a] ? "" : " on"), esc(a)); x.type = "button"; x.addEventListener("click", function () { st.hide[a] = !st.hide[a]; x.classList.toggle("on"); draw2(); }); c2.appendChild(x); }); }
    var COL = { main: C.vi, plan: C.pk, flat: C.cy, fixed: C.bl, fixed_budget: C.am, compute: C.am, random: C.mu, frozen: "#475569" };
    function draw2() {
      var x = cs[st.e], g = st.g, w = cw(out), hh = 190, s = '<svg viewBox="0 0 ' + w + ' ' + (hh + 18) + '" role="img" aria-label="Sealed tasks solved per generation for each arm, up to the selected generation.">';
      [0, .5, 1].forEach(function (q) { var y = hh - q * (hh - 10); s += '<line x1="30" x2="' + w + '" y1="' + y + '" y2="' + y + '" stroke="#1b2742"/><text x="0" y="' + (y + 3) + '">' + Math.round(x.tasks * q) + '</text>'; });
      Object.keys(x.arms).forEach(function (a) { if (st.hide[a]) return; s += line(x.arms[a].slice(0, g + 1), w, hh, x.tasks, 0, COL[a] || C.mu, a !== "main"); });
      var ctrl = Object.keys(x.arms).filter(function (a) { return a !== "main" && a !== "plan"; }), best = ctrl.reduce(function (bst, a) { return x.arms[a][g] > (x.arms[bst] || [])[g] ? a : bst; }, ctrl[0]);
      out.innerHTML = bigs([[x.arms.main[g] + " / " + x.tasks, "main arm solved at gen " + g, C.vi], [x.arms[best][g] + " / " + x.tasks, "best control (" + best + ")"], [x.library_size[g] != null ? x.library_size[g] : "—", "self-written library entries"], [x.library_max_depth[g] != null ? x.library_max_depth[g] : "—", "max primitive depth"], ['<span class="cp-tag ' + (/POSITIVE/.test(x.verdict) ? "g" : "a") + '">' + esc(x.verdict) + '</span>', "bundle verdict · " + x.offline_checks + " offline checks"]]) +
        s + '</svg><div class="cp-legend">' + Object.keys(x.arms).map(function (a) { return '<span><i style="background:' + (COL[a] || C.mu) + '"></i>' + esc(a) + '</span>'; }).join("") + '</div>' +
        expl("The system writes programs into its own library from tasks it already solved; each generation runs on the previous generation's library. Scrub or press play to watch the library grow and see whether the solved count pulls away from the controls. " + esc(x.limit) + ' <a href="' + esc(x.url) + '">bundle →</a>');
    }
    armBtns(); draw2(); return function () { clearInterval(timer); };
  } };

  /* 20. lineage microscope (E145 / E146 / E147 self-modifying agent) */
  M.lineagex = { t: "Lineage microscope", k: "E145 · E146 · E147 · step generation by generation", r: function (b) {
    var EV = ["e147", "e146", "e145"].filter(function (k) { return ok(P[k]) && P[k].rsi_lineage; }); if (!EV.length) { b.innerHTML = '<p class="cp-note">Lineage data unavailable.</p>'; return; }
    var st = { e: EV[0], br: null, g: 0 }, c = ctlRow(b), out = h("div"), bs = null; b.appendChild(out);
    seg(c, "evolution", EV.map(function (k) { return [k, k.toUpperCase()]; }), st.e, function (v) { st.e = v; st.br = null; st.g = 0; mkSel(); draw2(); });
    var selBox = h("span"); c.appendChild(selBox);
    btn(c, "◀", function () { st.g = Math.max(0, st.g - 1); draw2(); }); btn(c, "▶", function () { st.g++; draw2(); });
    function mkSel() { selBox.innerHTML = ""; var brs = Object.keys(P[st.e].rsi_lineage); st.br = st.br || brs[0]; bs = select(selBox, "branch", brs.map(function (x) { return [x, x]; }), st.br, function (v) { st.br = v; st.g = 0; draw2(); }); }
    function draw2() {
      var lin = P[st.e].rsi_lineage, gens = lin[st.br] || []; if (!gens.length) { out.innerHTML = '<p class="cp-note">No generations recorded.</p>'; return; }
      st.g = Math.min(st.g, gens.length - 1); var G = gens[st.g], all = [].concat.apply([], Object.keys(lin).map(function (k) { return lin[k]; }));
      var acc = all.filter(function (x) { return x.accepted; }).length, w = cw(out), hh = 160, vals = [].concat.apply([], gens.map(function (x) { return [x.parent, x.child]; })), mx = Math.max.apply(null, vals), mn = Math.min.apply(null, vals);
      var s = '<svg viewBox="0 0 ' + w + ' ' + (hh + 18) + '" role="img" aria-label="Parent and child scores per generation for the selected branch; filled markers were accepted.">' + line(gens.map(function (x) { return x.parent; }), w, hh, mx, mn, C.cy) + line(gens.map(function (x) { return x.child; }), w, hh, mx, mn, C.pk, true);
      var sx = gens.length > 1 ? (w - 34) / (gens.length - 1) : 0;
      gens.forEach(function (x, i) { var cx = 30 + i * sx, cy = hh - ((x.child - mn) / ((mx - mn) || 1)) * (hh - 10); s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (i === st.g ? 7 : 4) + '" fill="' + (x.accepted ? C.gr : "#0b1222") + '" stroke="' + (x.accepted ? C.gr : C.pk) + '"/>'; });
      s += '<line x1="' + (30 + st.g * sx) + '" x2="' + (30 + st.g * sx) + '" y1="0" y2="' + hh + '" stroke="' + C.am + '" stroke-dasharray="2 3"/></svg>';
      var dlt = G.child - G.parent;
      out.innerHTML = bigs([["gen " + G.g, st.br], [fmt(G.parent, 4), "parent score"], [fmt(G.child, 4), "child score"], [(dlt >= 0 ? "+" : "") + fmt(dlt, 4), "child − parent", dlt > 0 ? C.gr : dlt < 0 ? C.rd : C.mu], [G.accepted ? "ACCEPTED" : "refused", "acceptance gate", G.accepted ? C.gr : C.mu], [acc + " / " + all.length, "accepted across all branches of " + st.e.toUpperCase()]]) + s +
        '<div class="cp-legend"><span><i style="background:' + C.cy + '"></i>parent</span><span><i style="background:' + C.pk + '"></i>child proposal</span><span><i style="background:' + C.gr + '"></i>accepted</span></div>' +
        expl({ e145: "E145's sign-test rule promoted 11 of 96 changes and the agent got worse (final vs start −0.029): the rule rewarded early stopping.", e146: "E146 switched to a mean-based rule: harm stopped, but only 1 of 96 was promoted and it failed its 120-task audit.", e147: "E147 added a diagnosing proposer with switchable mechanisms; 1 promotion in 8 diagnostic branches, mean gain +0.0035 (p 0.175): inconclusive." }[st.e] +
          " Step through each generation to see exactly what the system proposed for itself and whether the gate let it through.");
    }
    mkSel(); draw2();
  } };

  /* 21. live self-improvement candidates (E141 RSI lab) */
  M.cands = { t: "Self-improvement candidates, live", k: "E141 RSI lab · every candidate is a self-proposed change", r: function (b) {
    var st = { s: "ALL", g: 0, ax: "dev" }, c = ctlRow(b), out = h("div"); b.appendChild(out);
    seg(c, "state", [["ALL", "all"], ["ACCEPTED", "accepted"], ["REJECTED", "rejected"]], st.s, function (v) { st.s = v; draw2(); });
    var mg = L ? L.rsi.max_generation : 6; slider(c, "generation", 0, mg, 1, 0, function (v) { return v ? v : "all"; }, function (v) { st.g = v; draw2(); });
    seg(c, "x-axis", [["dev", "dev score"], ["parent", "parent held-out"]], st.ax, function (v) { st.ax = v; draw2(); });
    var pickBox = h("div", "cpx-det"); b.appendChild(pickBox);
    function draw2() {
      if (!L) { out.innerHTML = '<p class="cp-note">Live feed unavailable.</p>'; return; }
      var xs = L.rsi.lineage.filter(function (x) { return (st.s === "ALL" || x.state === st.s) && (!st.g || x.generation === st.g); });
      var w = cw(out), hh = 220, X = function (x) { return st.ax === "dev" ? x.dev_score : x.parent_heldout; };
      var vs = [].concat.apply([], L.rsi.lineage.map(function (x) { return [X(x) || 0, x.heldout_score || 0]; })), lo = Math.max(0, Math.floor((Math.min.apply(null, vs) - 0.05) * 20) / 20), sc = function (v) { return ((v || 0) - lo) / ((1 - lo) || 1); };
      var s = '<svg viewBox="0 0 ' + w + ' ' + (hh + 20) + '" role="img" aria-label="Scatter of self-improvement candidates: held-out score against the chosen x-axis."><line x1="30" y1="' + hh + '" x2="' + (w - 10) + '" y2="10" stroke="#334155" stroke-dasharray="3 3"><title>diagonal: held-out equals the x-axis value</title></line>';
      [0, .5, 1].forEach(function (q) { var y = hh - q * (hh - 10); s += '<text x="0" y="' + (y + 3) + '">' + fmt(lo + q * (1 - lo), 2) + '</text>'; });
      if (!xs.length) s += '<text x="40" y="' + (hh / 2) + '">No ' + (st.s === "ALL" ? "" : st.s.toLowerCase() + " ") + 'candidates in the latest ' + L.rsi.lineage.length + ' of the feed for this filter (' + fmt(L.rsi.accepted) + ' accepted overall).</text>';
      xs.forEach(function (x, i) { var px = 30 + sc(X(x)) * (w - 40), py = hh - sc(x.heldout_score) * (hh - 10);
        s += '<circle class="cpx-pt" data-i="' + L.rsi.lineage.indexOf(x) + '" cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="5" fill="' + (x.state === "ACCEPTED" ? C.gr : "rgba(248,113,113,.55)") + '"><title>' + esc(x.id) + ' gen ' + x.generation + ' · held-out ' + fmt(x.heldout_score, 3) + '</title></circle>'; });
      s += '<text x="30" y="' + (hh + 16) + '">' + fmt(lo, 2) + '</text><text x="' + (w - 150) + '" y="' + (hh + 16) + '">' + (st.ax === "dev" ? "dev score →" : "parent held-out →") + ' 1.00</text></svg>';
      var bg = L.rsi.by_generation;
      out.innerHTML = bigs([[fmt(L.rsi.candidates), "candidates tested so far"], [fmt(L.rsi.accepted), "accepted", C.gr], [fmt(L.rsi.rejected), "rejected", C.rd], [xs.length, "shown (latest " + L.rsi.lineage.length + " in feed)"], [L.rsi.max_generation, "deepest generation"]]) + s +
        '<div class="cpx-gens">' + Object.keys(bg).map(function (k) { return '<span>gen ' + k + ': <b>' + bg[k].accepted + '</b> acc · ' + bg[k].rejected + ' rej · best held-out ' + fmt(bg[k].best_heldout, 3) + '</span>'; }).join("") + '</div>' +
        expl("Each dot is a configuration the engine proposed for itself (" + esc(L.rsi.pathway) + "). Above the diagonal means the change scored better on held-out tasks than the x-axis suggests. Click a dot for its parent link. Neural weights modified: <b>" + (L.rsi.neural_weights_modified ? "yes" : "no") + "</b>.");
      [].forEach.call(out.querySelectorAll(".cpx-pt"), function (p) { p.style.cursor = "pointer"; p.addEventListener("click", function () { var x = L.rsi.lineage[+p.dataset.i]; pickBox.innerHTML = '<pre class="cpx-pre">' + esc(JSON.stringify(x, null, 1)) + '</pre>'; }); });
    }
    draw2(); liveHooks.push(function () { draw2(); });
  } };

  /* 22. engine vital signs (live) */
  M.vitals = { t: "Engine vital signs, live", k: "E141 host · sampled by the supervisor", r: function (b) {
    var MET = [["cpu_pct", "CPU %", C.cy], ["mem_pct", "memory %", C.vi], ["load1", "load (1 min)", C.am], ["workers_alive", "workers alive", C.gr], ["rss_mb", "worker RSS MB", C.pk], ["disk_free_gb", "disk free GB", C.bl]];
    var st = { m: 0, n: 60 }, c = ctlRow(b), out = h("div"); b.appendChild(out);
    seg(c, "metric", MET.map(function (m, i) { return [i, m[1]]; }), 0, function (v) { st.m = v; draw2(); });
    var nn = L ? L.resources.series.length : 60; slider(c, "window (samples)", 10, Math.max(10, nn), 1, Math.min(60, nn), function (v) { return v; }, function (v) { st.n = v; draw2(); });
    function draw2() {
      if (!L) { out.innerHTML = '<p class="cp-note">Live feed unavailable.</p>'; return; }
      var m = MET[st.m], ser = L.resources.series.slice(-st.n), v = ser.map(function (x) { return x[m[0]]; }), mx = Math.max.apply(null, v), mn = Math.min.apply(null, v), w = cw(out), hh = 170;
      var s = '<svg viewBox="0 0 ' + w + ' ' + (hh + 18) + '" role="img" aria-label="' + esc(m[1]) + ' over the selected window.">' + line(v, w, hh, mx === mn ? mx + 1 : mx, mn === mx ? mn - 1 : mn, m[2]) +
        '<text x="0" y="12">' + fmt(mx, 1) + '</text><text x="0" y="' + hh + '">' + fmt(mn, 1) + '</text>' +
        (ser.length ? '<text x="30" y="' + (hh + 15) + '">' + new Date(ser[0].ts * 1000).toISOString().slice(11, 16) + 'Z</text><text x="' + (w - 50) + '" y="' + (hh + 15) + '">' + new Date(ser[ser.length - 1].ts * 1000).toISOString().slice(11, 16) + 'Z</text>' : "") + '</svg>';
      var e = L.engine, sf = L.safety;
      out.innerHTML = bigs([[fmt(v[v.length - 1], 1), m[1] + " now", m[2]], [fmt(e.current_run_uptime_s / 3600, 1) + " h", "current run uptime"], [e.supervisor_starts, "supervisor starts (restarts recovered)"], [e.kill_switch ? "ENGAGED" : "off", "kill switch", e.kill_switch ? C.rd : C.gr], [sf.gated_bad_effects + " vs " + fmt(sf.ungated_bad_effects), "bad effects gated vs ungated (" + sf.runs + " drills)", C.gr], ["$" + fmt(L.compute.paid_api_spend_usd, 2), L.compute.model_calls + " model calls · " + esc(L.compute.gpu)]]) + s +
        expl("These are the real host measurements the engine supervisor records while the organism runs. The governance drills compare the same harmful requests with and without the CAIN gate. One host, CPU only.");
    }
    draw2(); liveHooks.push(function () { draw2(); });
  } };

  /* 23. evidence chain inspector (live) */
  M.chain = { t: "Inspect the evidence chain", k: "E141 · hash-chained events · live", r: function (b) {
    var buf = (L ? L.events.slice() : []), st = { t: "ALL", lab: "ALL", n: 25, paused: false, sel: null };
    var c = ctlRow(b), head = h("div"), list = h("ul", "cpx-chain"), det = h("div", "cpx-det"); b.appendChild(head); b.appendChild(list); b.appendChild(det);
    var types = ["ALL"].concat(Object.keys(buf.reduce(function (o, e) { o[e.type] = 1; return o; }, {})).sort());
    select(c, "event type", types.map(function (t) { return [t, t === "ALL" ? "all types" : t]; }), "ALL", function (v) { st.t = v; draw2(); });
    seg(c, "lab", [["ALL", "all"], ["AGI_LAB", "AGI"], ["RSI_LAB", "RSI"], ["GOVERNANCE_LAB", "gov"]], "ALL", function (v) { st.lab = v; draw2(); });
    slider(c, "rows", 5, 60, 5, 25, function (v) { return v; }, function (v) { st.n = v; draw2(); });
    var pb = btn(c, "Pause stream", function () { st.paused = !st.paused; pb.textContent = st.paused ? "Resume stream" : "Pause stream"; if (!st.paused) draw2(); });
    function draw2() {
      if (!L) { head.innerHTML = '<p class="cp-note">Live feed unavailable.</p>'; return; }
      var ev = L.evidence, sh = ev.evaluator_signed_head || {};
      head.innerHTML = bigs([["#" + fmt(ev.event_chain_head_seq), "chain head"], [sh.chain_ok ? "INTACT" : "CHECKING", "evaluator re-walked " + fmt(sh.events) + " events", sh.chain_ok ? C.gr : C.am], [fmt(ev.verified_leaves), "verified leaves in Merkle tree"], [buf.length, "events captured this visit"]]) +
        '<p class="cpx-x">head <code>' + esc(String(ev.event_chain_head).slice(0, 24)) + '…</code> · Merkle <code>' + esc(String(ev.verified_merkle_root).slice(0, 24)) + '…</code> · evaluator key <code>' + esc(String(ev.evaluator_pubkey).slice(0, 16)) + '…</code></p>';
      if (st.paused) return;
      var rows = buf.filter(function (e) { return (st.t === "ALL" || e.type === st.t) && (st.lab === "ALL" || e.lab === st.lab); }).slice(0, st.n);
      list.innerHTML = rows.map(function (e) { return '<li tabindex="0" data-s="' + e.seq + '"><span class="cp-tag ' + (/verified|published/.test(e.type) ? "g" : /rejected/.test(e.type) ? "r" : "") + '">' + esc(e.type.replace("experiment.", "")) + '</span> #' + e.seq + ' · ' + esc(e.family || e.experiment_id || "") + ' <small>' + esc((e.ts || "").slice(11, 19)) + 'Z</small></li>'; }).join("") || '<li>No events match these filters yet; they arrive every 10 s.</li>';
      [].forEach.call(list.querySelectorAll("li[data-s]"), function (li) { li.style.cursor = "pointer"; li.addEventListener("click", function () { var e = buf.filter(function (x) { return x.seq === +li.dataset.s; })[0]; det.innerHTML = '<pre class="cpx-pre">' + esc(JSON.stringify(e, null, 1)) + '</pre>'; }); });
    }
    draw2();
    liveHooks.push(function (fresh) { var have = {}; buf.forEach(function (e) { have[e.seq] = 1; }); L.events.forEach(function (e) { if (!have[e.seq]) buf.push(e); }); buf.sort(function (a, z) { return z.seq - a.seq; }); if (buf.length > 400) buf.length = 400; draw2(); });
  } };


  /* 24. established self-improvement evidence (interactive) — reads /rsi-record.json, /e149-snapshot.json and this feed */
  var RR = null, E149 = null, rrWait = null;
  function rrLoad() { if (!rrWait) rrWait = Promise.all([get("/rsi-record.json").then(function (d) { RR = d; }).catch(function () {}), get("/e149-snapshot.json").then(function (d) { E149 = d; }).catch(function () {})]); return rrWait; }
  function proofItems() {
    var it = [], cur = {}; (ok(P.rsi_curves) ? P.rsi_curves : []).forEach(function (c) { cur[c.evolution] = c; });
    if (E149 && E149.track_a) { var a = E149.track_a;
      it.push({ id: "E149", cls: "pos", tag: "REPLICATED", title: "E148's self-generated improvement replicated on 10,240 new tasks",
        head: "+" + fmt(a.mean_diff, 2) + " discoveries / 40-task block", sub: a.wins + " wins · " + a.losses + " losses · " + a.ties + " ties · sign p " + a.sign_p.toExponential(1), url: E149.bundle.clawx,
        limit: E149.labels.independence + ". Costs more queries (" + fmt(a.queries.parent) + " → " + fmt(a.queries.candidate) + "); promotion " + E149.promotion + "." }); }
    if (ok(P.e148) && P.e148.primary) { var p = P.e148.primary;
      it.push({ id: "E148", cls: "pos", tag: "H1 " + p.H1_verdict, title: "The system's own proposal beat its frozen parent (confirmatory, sealed)",
        head: "+" + fmt(p.mean_diff, 3) + " / 40 tasks (" + fmt(p.rate_diff * 100, 2) + " pp)", sub: p.wins + "W / " + p.losses + "L / " + p.ties + "T over " + p.n_blocks + " blocks · sign p " + fmt(p.exact_sign_p, 4) + " · beats 2× compute (p " + fmt(p.vs_2x_compute_sign_p, 4) + ")", url: P.e148.bundle && P.e148.bundle.clawx,
        limit: "Fresh-seed replication sign p " + fmt(P.e148.replication.exact_sign_p, 4) + " missed the preregistered bar → " + P.e148.promotion_verdict + "." }); }
    ["E129", "E135"].forEach(function (k) { var c = cur[k]; if (!c) return; var g = c.arms.main.length - 1, ctl = Object.keys(c.arms).filter(function (a) { return a !== "main" && a !== "plan"; }), best = ctl.reduce(function (b2, a) { return c.arms[a][g] > c.arms[b2][g] ? a : b2; }, ctl[0]);
      it.push({ id: k, cls: "pos", tag: c.verdict, title: "Self-written program library compounds across generations",
        head: c.arms.main[0] + " → " + c.arms.main[g] + " of " + c.tasks + " sealed tasks", sub: "best control (" + best + ") " + c.arms[best][g] + " · library " + c.library_size[0] + " → " + c.library_size[c.library_size.length - 1] + " · " + c.offline_checks + " offline checks", url: c.url, limit: c.limit }); });
    (RR ? RR.rows : []).forEach(function (r) { if (/^(E129|E135|E148|E149)$/.test(r.evolution)) return;
      it.push({ id: r.evolution, cls: /^(POSITIVE|EFFICIENCY_SUPPORTED|REPLICATION_SUPPORTED)/.test(r.verdict) ? "pos" : /NEGATIVE/.test(r.verdict) && !/PARTIAL/.test(r.verdict) ? "neg" : "inc", tag: r.verdict, title: r.kind, head: r.result.split(";")[0], sub: r.result.split(";").slice(1).join(";"), url: r.url, limit: r.limit }); });
    return it;
  }
  M.proof = { t: "Established self-improvement evidence", k: "RSI results already acquired · click to examine", r: function (b, focus) {
    var st = { f: "pos", sel: focus || "E149" }, c = ctlRow(b), wrap = h("div", "cpx-pf"), list = h("div", "cpx-pl"), det = h("div", "cpx-pd"); wrap.appendChild(list); wrap.appendChild(det); b.appendChild(wrap);
    seg(c, "show", [["pos", "established positives"], ["all", "every RSI experiment"], ["neg", "negative & inconclusive"]], st.f, function (v) { st.f = v; draw2(); });
    var chain = h("div", "cpx-chainrow"); b.insertBefore(chain, wrap);
    function draw2() {
      var it = proofItems().filter(function (x) { return st.f === "all" || (st.f === "pos" ? x.cls === "pos" : x.cls !== "pos"); });
      if (!it.length) { list.innerHTML = '<p class="cp-note">Loading the RSI record…</p>'; return; }
      var want = st.sel; if (!it.some(function (x) { return x.id === want; })) want = it[0].id; // keep the intended focus until its data arrives
      chain.innerHTML = E149 && ok(P.e148) ? '<span class="cpx-step"><b>E147</b> proposer + mechanism genes</span><span class="cpx-arr">→</span><span class="cpx-step g"><b>E148</b> self-generated G148 beats parent · p ' + fmt(P.e148.primary.exact_sign_p, 4) + '</span><span class="cpx-arr">→</span><span class="cpx-step g"><b>E149</b> replicated · 10,240 new tasks · separate host · p ' + E149.track_a.sign_p.toExponential(1) + '</span><span class="cpx-arr">→</span><span class="cpx-step a"><b>promotion</b> ' + esc(E149.promotion) + ' (cost + preregistered gates)</span><span class="cpx-arr">→</span><span class="cpx-step g"><b>E150</b> cost-aware self-modified researcher: less budget, fewer discoveries (14 vs 19; non-inferiority not shown at 95%)</span>' : "";
      list.innerHTML = it.map(function (x) { return '<button type="button" class="cpx-pc ' + x.cls + (x.id === want ? " on" : "") + '" data-id="' + esc(x.id) + '"><span class="cp-tag ' + (x.cls === "pos" ? "g" : x.cls === "neg" ? "r" : "a") + '">' + esc(x.tag) + '</span> <b>' + esc(x.id) + '</b><span class="cpx-ph">' + esc(x.head) + '</span><small>' + esc(x.title) + '</small></button>'; }).join("");
      [].forEach.call(list.querySelectorAll(".cpx-pc"), function (bt) { bt.addEventListener("click", function () { st.sel = bt.dataset.id; draw2(); }); });
      var x = it.filter(function (y) { return y.id === want; })[0]; det.innerHTML = '<div class="cpx-pdh"><b>' + esc(x.id) + '</b> · ' + esc(x.title) + '</div>' + bigs([[esc(x.head), "headline", x.cls === "pos" ? C.gr : x.cls === "neg" ? C.rd : C.am]]) + '<p class="cpx-x">' + esc(x.sub) + '</p>';
      var viz = h("div"); det.appendChild(viz); detail(x.id, viz);
      det.insertAdjacentHTML("beforeend", '<p class="cpx-x"><b>Limit:</b> ' + esc(x.limit) + (x.url ? ' <a href="' + esc(x.url) + '">signed bundle →</a>' : "") + '</p>');
    }
    function detail(id, v) {
      var cur = {}; (ok(P.rsi_curves) ? P.rsi_curves : []).forEach(function (q) { cur[q.evolution] = q; });
      if (id === "E149" && E149) { var a = E149.track_a, d = E149.track_d, k = ctlRow(v), o = h("div"), mode = "wl"; v.appendChild(o);
        seg(k, "examine", [["wl", "wins vs losses"], ["mech", "why it wins"], ["cost", "what it costs"], ["held", "unfamiliar domain"]], "wl", function (m) { mode = m; dr(); });
        function dr() { if (mode === "wl") { var n = a.wins + a.losses + a.ties, p2 = signP(a.wins, a.losses);
            o.innerHTML = '<div class="cpx-bar big"><i style="width:' + 100 * a.wins / n + '%;background:' + C.gr + '"></i><i style="width:' + 100 * a.ties / n + '%;background:#334155"></i><i style="width:' + 100 * a.losses / n + '%;background:' + C.rd + '"></i></div>' +
              bigs([[a.wins, "blocks where G148 won", C.gr], [a.ties, "ties"], [a.losses, "blocks where the parent won", C.rd], [p2.toExponential(2), "sign p recomputed in your browser"], [(Math.abs(p2 - a.sign_p) / a.sign_p < 1e-6 ? "✓ " : "✗ ") + a.sign_p.toExponential(2), "published bundle value"], ["[" + fmt(a.ci95[0], 2) + ", " + fmt(a.ci95[1], 2) + "]", "95% CI, discoveries per block"]]); }
          else if (mode === "mech") { o.innerHTML = Object.keys(d.contrasts).map(function (kk) { var cc = d.contrasts[kk], lab = { p_stop: "stopping change alone", p_temper: "tempering alone", p_both: "both together" }[kk] || kk;
              return '<div class="cpx-row" style="cursor:default"><span>' + esc(lab) + '</span><span class="cpx-bar"><i style="width:' + Math.max(1, 100 * cc.mean / 1.6) + '%;background:' + C.vi + '"></i></span><span>+' + fmt(cc.mean, 2) + '</span></div>'; }).join("") +
              '<p class="cpx-x">Each mechanism of the self-generated change was switched on alone on the same tasks (Holm-corrected). Verdict: <b>' + esc(d.verdict) + '</b>; tempering carries ' + fmt(d.share_of_candidate_gain.p_temper * 100, 1) + '% of the gain.</p>'; }
          else if (mode === "cost") { o.innerHTML = bigs([[fmt(a.queries.parent), "parent queries"], [fmt(a.queries.candidate), "G148 queries", C.am], ["+" + fmt((a.queries.candidate / a.queries.parent - 1) * 100, 1) + "%", "more queries"], [fmt(a.cost_aware_reward_diff, 4), "cost-aware reward difference (Holm p " + a.cost_aware_reward_holm_p.toExponential(1) + ")", C.rd]]) + '<p class="cpx-x">More discoveries, but it asks more questions to get them: on a cost-aware reward it is worse. That is why it is not promoted.</p>'; }
          else { var hd = a.held_out; o.innerHTML = bigs([["+" + fmt(hd.mean_diff, 2), "per block on the unfamiliar domain"], ["[" + fmt(hd.ci95[0], 2) + ", " + fmt(hd.ci95[1], 2) + "]", "95% CI"], [esc(hd.verdict), "preregistered verdict", C.gr]]); } }
        dr(); return; }
      if (id === "E148" && ok(P.e148)) { var rows = P.e148.primary.per_block, k2 = ctlRow(v), o2 = h("div"); v.appendChild(o2); var n2 = rows.length;
        slider(k2, "blocks", 2, rows.length, 1, rows.length, function (q) { return q; }, function (q) { n2 = q; dr2(); });
        function dr2() { var d2 = rows.slice(0, n2).map(function (r) { return r.g148_discoveries - r.g147_discoveries; }), w = d2.filter(function (q) { return q > 0; }).length, l = d2.filter(function (q) { return q < 0; }).length, ww = cw(o2), hh = 90, bw = (ww - 10) / rows.length;
          var s = '<svg viewBox="0 0 ' + ww + ' ' + hh + '" role="img" aria-label="Per-block wins and losses of G148 over its parent."><line x1="0" x2="' + ww + '" y1="' + hh / 2 + '" y2="' + hh / 2 + '" stroke="#334155"/>';
          rows.forEach(function (r, i) { var q = r.g148_discoveries - r.g147_discoveries, bh = Math.abs(q) / 6 * (hh / 2 - 4); s += '<rect x="' + (5 + i * bw) + '" y="' + (q >= 0 ? hh / 2 - bh : hh / 2) + '" width="' + Math.max(2, bw - 2) + '" height="' + Math.max(1, bh) + '" fill="' + (q > 0 ? C.gr : q < 0 ? C.rd : C.mu) + '" opacity="' + (i < n2 ? 1 : .2) + '"/>'; });
          o2.innerHTML = s + '</svg>' + bigs([[w + "W / " + l + "L", "in the first " + n2 + " blocks"], [fmt(signP(w, l), 4), "sign p (browser)", signP(w, l) < 0.05 ? C.gr : C.am]]); }
        dr2(); return; }
      if (cur[id]) { var cc2 = cur[id], g = cc2.arms.main.length - 1, k3 = ctlRow(v), o3 = h("div"); v.appendChild(o3);
        slider(k3, "generation", 0, g, 1, g, function (q) { return q; }, function (q) { g = q; dr3(); });
        function dr3() { var ww = cw(o3), hh = 110, s = '<svg viewBox="0 0 ' + ww + ' ' + (hh + 4) + '" role="img" aria-label="Main arm versus controls up to the chosen generation.">';
          Object.keys(cc2.arms).forEach(function (a2) { s += line(cc2.arms[a2].slice(0, g + 1), ww, hh, cc2.tasks, 0, a2 === "main" ? C.vi : C.mu, a2 !== "main"); });
          o3.innerHTML = s + '</svg>' + bigs([[cc2.arms.main[g], "main arm solved at gen " + g, C.vi], [cc2.library_size[g], "library entries"], [cc2.library_max_depth[g], "max depth"]]); }
        dr3(); return; }
      v.innerHTML = "";
    }
    draw2(); rrLoad().then(draw2);
  } };


  /* 25. wrappers: controls for the forest and throughput charts (state survives live refreshes) */
  (function () {
    var fR = M.forest.r; M.forest.k = "E145 · effect size · sort & filter"; M.forest.r = function (b) {
      var st = { so: "pub", v: "ALL" }, c = ctlRow(b), inner = h("div"); b.appendChild(inner);
      seg(c, "sort", [["pub", "published order"], ["dz", "effect size"], ["p", "p-value"], ["name", "name"]], "pub", function (v) { st.so = v; d(); });
      seg(c, "verdict", [["ALL", "all"], ["SUPPORTED", "supported"], ["CONTRADICTED", "contradicted"], ["INCONCLUSIVE", "inconclusive"]], "ALL", function (v) { st.v = v; d(); });
      function d() { if (!ok(P.e145)) { inner.innerHTML = '<p class="cp-note">E145 snapshot unavailable.</p>'; return; }
        var f = P.e145.families.filter(function (r) { return st.v === "ALL" || r.verdict === st.v; }).slice();
        if (st.so === "dz") f.sort(function (a, z) { return z.dz - a.dz; }); else if (st.so === "p") f.sort(function (a, z) { return parseFloat(a.p) - parseFloat(z.p); }); else if (st.so === "name") f.sort(function (a, z) { return a.name < z.name ? -1 : 1; });
        inner.innerHTML = ""; if (!f.length) { inner.innerHTML = '<p class="cp-note">No family has this verdict.</p>'; return; } inner._fam = f; fR(inner); }
      d();
    };
    var tR = M.throughput.r; M.throughput.k = "E141 · live · choose window & labs"; M.throughput.r = function (b) {
      var c = ctlRow(b), inner = h("div"), hide = {}; b.appendChild(inner); inner._n = 24;
      slider(c, "hours", 3, Math.max(3, L ? L.throughput_hourly.length : 24), 1, Math.min(24, L ? L.throughput_hourly.length : 24), function (v) { return v; }, function (v) { inner._n = v; d(); });
      var cg = h("span", "cpx-lab", "show "); c.appendChild(cg);
      [["agi", "AGI lab"], ["rsi", "RSI lab"], ["gov", "governance"], ["rej", "rejected"]].forEach(function (q) { var x = h("button", "cpx-chip on", esc(q[1])); x.type = "button"; x.addEventListener("click", function () { hide[q[0]] = !hide[q[0]]; x.classList.toggle("on"); d(); }); cg.appendChild(x); });
      function d() { inner._hide = hide; inner.innerHTML = ""; tR(inner); var rows = L ? L.throughput_hourly.slice(-inner._n) : [];
        if (rows.length) inner.insertAdjacentHTML("beforeend", bigs([[fmt(rows.reduce(function (s2, r) { return s2 + r.verified; }, 0)), "verified in window", C.gr], [fmt(rows.reduce(function (s2, r) { return s2 + r.rejected; }, 0)), "rejected by the evaluator", C.rd], [fmt(rows.reduce(function (s2, r) { return s2 + r.rsi; }, 0)), "RSI-lab experiments", C.vi]])); }
      d(); liveHooks.push(function (fresh) { if (fresh.length) d(); });
    };
    M.throughput.live = false;
  })();

  /* 26. evidence explorer: search every published bundle and hash any of its files in the browser */
  M.explore = { t: "Explore and verify any evidence bundle", k: "search · open · SHA-256 in your browser", r: function (b) {
    var all = (ok(P.bundles) ? P.bundles : []).filter(function (x) { return SITE === "clawx" || (x.studio && x.studio_ok); });
    var st = { q: "", so: "new", sel: null }, c = ctlRow(b), wrap = h("div", "cpx-pf"), list = h("div", "cpx-pl"), det = h("div", "cpx-pd"); wrap.appendChild(list); wrap.appendChild(det); b.appendChild(wrap);
    var qi = h("input"); qi.type = "search"; qi.placeholder = "search bundles (e.g. rsi, e149, replication)"; qi.setAttribute("aria-label", "Search evidence bundles"); qi.className = "cpx-q";
    qi.addEventListener("input", function () { st.q = qi.value.toLowerCase(); draw2(); }); c.appendChild(qi);
    seg(c, "sort", [["new", "newest"], ["files", "most files"], ["size", "largest"]], "new", function (v) { st.so = v; draw2(); });
    function base(x) { return SITE === "clawx" ? "/evidence/" + x.slug + "/" : "/proof/bundle/" + x.slug + "/"; }
    function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (v) { return ("0" + v.toString(16)).slice(-2); }).join(""); }
    function draw2() {
      var xs = all.filter(function (x) { return !st.q || (x.slug + " " + (x.title || "") + " " + x.kind).toLowerCase().indexOf(st.q) >= 0; });
      if (st.so === "files") xs.sort(function (a, z) { return z.files - a.files; }); else if (st.so === "size") xs.sort(function (a, z) { return z.bytes - a.bytes; });
      list.innerHTML = xs.length ? xs.map(function (x) { return '<button type="button" class="cpx-pc pos' + (st.sel === x.slug ? " on" : "") + '" data-s="' + esc(x.slug) + '"><b>' + esc(x.slug) + '</b><small>' + esc(x.dated || "") + ' · ' + fmt(x.files) + ' files · ' + fmt(x.bytes / 1e6, 1) + ' MB</small></button>'; }).join("") : '<p class="cp-note">No bundle matches. The newest ' + all.length + ' are listed here; all ' + (ok(P.registry) ? fmt(P.registry.totals.bundles) : "") + ' are at <a href="https://clawx.click/evidence/">clawx.click/evidence</a>.</p>';
      [].forEach.call(list.querySelectorAll(".cpx-pc"), function (bt) { bt.addEventListener("click", function () { st.sel = bt.dataset.s; draw2(); }); });
      var x = all.filter(function (y) { return y.slug === st.sel; })[0] || xs[0]; if (!x) { det.innerHTML = ""; return; } st.sel = x.slug;
      det.innerHTML = '<div class="cpx-pdh"><b>' + esc(x.slug) + '</b> · ' + esc(x.kind) + '</div>' + bigs([[fmt(x.files), "files"], [fmt(x.bytes / 1e6, 1) + " MB", "size"], [x.merkle_root ? esc(x.merkle_root.slice(0, 12)) + "…" : "—", "Merkle root"]]) +
        '<div class="cpx-ctl"></div><ul class="cpx-files">' + x.samples.map(function (f2, i) { return '<li><button type="button" class="cp-btn cpx-b" data-i="' + i + '">verify</button> <code>' + esc(f2.path) + '</code> <small>' + fmt(f2.bytes) + ' B · ' + esc(f2.sha256.slice(0, 16)) + '…</small> <span class="cpx-r" data-r="' + i + '"></span></li>'; }).join("") + '</ul>' +
        '<p class="cpx-x">Your browser downloads each file from this site, hashes it with WebCrypto, and compares with the hash in the portal feed. Open the full bundle: <a href="' + esc(x.clawx) + '">clawx.click</a>' + (x.studio ? ' · <a href="' + esc(x.studio) + '">cainstudio.online</a>' : "") + '. A full offline re-check uses the bundle\'s own verifier.</p>';
      var cc = det.querySelector(".cpx-ctl"); btn(cc, "Verify all listed files", function () { [].forEach.call(det.querySelectorAll("button[data-i]"), function (q) { q.click(); }); });
      if (x.merkle_root) btn(cc, "Check MERKLE_ROOT.txt", function () { var o = det.querySelector(".cpx-mr") || det.appendChild(h("p", "cpx-x cpx-mr")); o.textContent = "fetching…";
        fetch(base(x) + "MERKLE_ROOT.txt", { cache: "no-store" }).then(function (r) { return r.text(); }).then(function (t) { var m = t.trim().slice(0, 64); o.innerHTML = m === x.merkle_root ? '<span class="cp-tag g">MATCH</span> published Merkle root equals the feed' : '<span class="cp-tag r">MISMATCH</span> ' + esc(m); }).catch(function (e) { o.textContent = e.message; }); });
      [].forEach.call(det.querySelectorAll("button[data-i]"), function (q) { q.addEventListener("click", function () { var f2 = x.samples[+q.dataset.i], o = det.querySelector('[data-r="' + q.dataset.i + '"]');
        if (!window.crypto || !crypto.subtle) { o.textContent = "needs HTTPS WebCrypto"; return; } o.textContent = "hashing…";
        fetch(base(x) + f2.path.split("/").map(encodeURIComponent).join("/"), { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.arrayBuffer(); })
          .then(function (buf) { return crypto.subtle.digest("SHA-256", buf); }).then(function (dg) { var hx = hex(dg); o.innerHTML = hx === f2.sha256 ? '<span class="cp-tag g">MATCH</span>' : '<span class="cp-tag r">MISMATCH</span>'; })
          .catch(function (e) { o.innerHTML = '<span class="cp-tag a">' + esc(e.message) + '</span>'; }); }); });
    }
    draw2();
  } };


  /* ================= E151 modules: the self-writing research organism (layouts 17-32) =================
     Data: /e151-dev.json (live development feed, labelled DEVELOPMENT), /e151-snapshot.json and the signed bundle
     (after the sealed confirmation), /e151-preregistration.json. No source code is published (owner directive). */
  var E1 = { dev: null, snap: null, rows: null, at: 0, cur: "main", data: { main: {}, x: {}, e152: {}, e153: {} } };
  function e1arms() { return E1.dev && E1.dev.arms ? Object.keys(E1.dev.arms) : ["D", "E"]; }
  function e1G() { return (E1.dev && E1.dev.generations_planned) || 4; }
  function e1armopts(noall) { var o = e1arms().map(function (a) { return [a, a === "E" ? "E (memory)" : a === "LV" ? "LV (evolving improver)" : a === "LF" ? "LF (library)" : a === "N" ? "N (no library)" : a]; }); return noall ? o : [["ALL", "all arms"]].concat(o); }
  function e1genopts() { var o = [["ALL", "all"]]; for (var g = 1; g <= e1G(); g++) o.push([String(g), "G" + g]); return o; }
  function e1use() { var d = E1.data[E1.cur] || {}; E1.dev = d.dev || null; E1.snap = d.snap || null; E1.rows = d.rows || null; }
  function e1load() {
    function f(st, dev, snap) { return [get(dev).then(function (d) { E1.data[st].dev = d; }).catch(function () {}), get(snap).then(function (d) { E1.data[st].snap = d; }).catch(function () {})]; }
    return Promise.all(f("main", "/e151-dev.json", "/e151-snapshot.json").concat(f("x", "/e151x-dev.json", "/e151x-snapshot.json"), f("e152", "/e152-dev.json", "/e152-snapshot.json"), f("e153", "/e153-dev.json", "/e153-snapshot.json"))).then(function () { e1use(); E1.at = Date.now(); e1bar(); });
  }
  function e1bar() {  // study switcher: main preregistered study (claude-haiku-5-5) vs exploratory follow-up (claude-sonnet-5-5)
    var top = $(".cp-top"); if (!top) return; var el = $(".cp-e1study");
    if (!E1.data.x.dev) { if (el) el.style.display = "none"; return; }
    if (!el) { el = h("select", "cp-pick cp-e1study"); el.setAttribute("aria-label", "E151 study");
      el.innerHTML = '<option value="main">E151 main study (preregistered, Haiku 5.5)</option><option value="x">E151-X follow-up (exploratory, Sonnet 5.5)</option>';
      el.addEventListener("change", function () { E1.cur = el.value; e1use(); applyLayout(cur); }); top.insertBefore(el, $(".cp-next")); }
    el.style.display = ""; el.value = E1.cur;
  }
  function e1live(b, draw) { var last = ""; draw(); liveHooks.push(function () { var k = (E1.dev && E1.dev.generated_at) + "|" + (E1.snap && E1.snap.generated_at); if (k !== last) { last = k; draw(); } }); }
  function e1c() { return (E1.dev && E1.dev.candidates) || []; }
  function e1wait(b, what) { b.innerHTML = '<p class="cp-note">' + (what || "E151 development is running; this view fills in as each generation finishes (feed refresh every 2 min).") + "</p>"; }
  var E1COL = { ALGORITHM_CHANGE: C.gr, PARAMETER_CHANGE: C.cy, NON_BEHAVIOURAL: C.mu, INVALID_RUNTIME: C.rd, REJECTED_SECURITY: C.pk, NO_CHANGE: "#475569", INVALID: C.rd };
  function e1lab() { return (E1.cur === "e153" ? '<span class="cp-tag v">E153 · capability-bearing organism</span> ' : "") + (E1.cur === "e152" ? '<span class="cp-tag g">E152 · compounding code organism</span> ' : "") + (E1.cur === "x" ? '<span class="cp-tag v">E151-X FOLLOW-UP · Sonnet 5.5 · exploratory</span> ' : "") + '<span class="cp-tag a">DEVELOPMENT · exploratory</span> '; }
  function e1gens() { var o = {}; e1c().forEach(function (c) { o[c.generation] = 1; }); return Object.keys(o).sort(); }
  function e1filter(c2, st) { return e1c().filter(function (c) { return (st.arm === "ALL" || c.arm === st.arm) && (!st.gen || st.gen === "ALL" || String(c.generation) === String(st.gen)); }); }

  M.e1live = { t: "E151 live: CAIN-42 writing its own research code", k: "development feed · every 2 min", r: function (b0) {
    var lst = { arm: "ALL" }, lc = ctlRow(b0), b = h("div"); b0.appendChild(b);
    seg(lc, "show", e1armopts(), "ALL", function (v) { lst.arm = v; b.dataset.k = ""; dr(); });
    function dr() {
      var d = E1.dev; if (!d) return e1wait(b, "Connecting to the E151 development feed…");
      var cap = d.design && d.design.model ? d.design.model.budget_usd_cap : 14, cs = e1c().filter(function (c) { return lst.arm === "ALL" || c.arm === lst.arm; });
      var gens = e1arms().map(function (a) { var A = d.arms[a] || {}; return '<div class="cpx-row" style="cursor:default"><span>Arm ' + esc(e1armopts(true).filter(function (x) { return x[0] === a; })[0][1]) + '</span><span class="cpx-bar"><i style="width:' + (100 * (A.generation_done || 0) / e1G()) + '%;background:' + (a === "E" || a === "LV" ? C.vi : a === "N" ? C.am : C.cy) + '"></i></span><span>G' + (A.generation_done || 0) + "/" + e1G() + "</span></div>"; }).join("");
      b.innerHTML = e1lab() + (d.running ? '<span class="cp-tag g">RUNNING</span>' : '<span class="cp-tag v">DEVELOPMENT FINISHED</span>') + bigs([
        [fmt(d.api.ok), "code proposals written by the model", C.gr], ["$" + fmt(d.api.usd, 3), "model spend of $" + cap + " cap"], [fmt(cs.length), "proposals screened so far"],
        [fmt(cs.filter(function (c) { return c.behaviour_class === "ALGORITHM_CHANGE"; }).length), "real algorithm changes (behaviour differs)", C.vi],
        [fmt(cs.filter(function (c) { return c.promotion_decision === "ACCEPTED"; }).length), "accepted generations", C.gr], [fmt(d.dev_runs), "sandboxed development runs"]]) + gens +
        '<div class="cpx-bar big" title="spend vs cap"><i style="width:' + Math.min(100, 100 * d.api.usd / cap) + '%;background:' + C.am + '"></i></div>' +
        expl("A cheap model (" + esc(d.design && d.design.model ? d.design.model.id : "claude-haiku-5-5") + ") writes complete replacement research procedures. Each runs in a sandbox with no network and no access to the evaluator, authorized per run by MCPGate, and is kept only if it beats its parent on fresh problems. Preregistered <code>" + esc(String(d.preregistration_hash).slice(0, 16)) + "…</code>. Updated " + ago(d.generated_at) + ". Source is never published; hashes are.");
    }
    e1live(b0, dr);
  } };

  M.e1lineage = { t: "E151 code lineage: G0 → G1 → G2 → G3 → G4", k: "accepted vs rejected generations · click", r: function (b0) {
    var det = null, lc = ctlRow(b0), b = h("div"); b0.appendChild(b);
    var io = []; e1arms().forEach(function (a) { for (var g = 1; g <= e1G(); g++) io.push([a + "|" + g, a + "·G" + g]); });
    select(lc, "inspect", [["", "pick a generation"]].concat(io), "", function (v) { if (!v) return; var q = v.split("|"), bt = b.querySelector('button.e151n[data-a="' + q[0] + '"][data-g="' + q[1] + '"]'); if (bt) bt.click(); else { var dd = b.querySelector(".cpx-det"); if (dd) dd.innerHTML = '<p class="cpx-x">Generation ' + q[1] + " of arm " + q[0] + " has not finished yet.</p>"; } });
    e1live(b, function () {
      var d = E1.dev; if (!d) return e1wait(b);
      b.innerHTML = e1lab() + e1arms().map(function (a) { var lin = (d.arms[a] || {}).lineage || [];
        var nodes = '<span class="e151n g0">G0<small>frozen E150</small></span>';
        for (var g = 1; g <= e1G(); g++) { var x = lin.filter(function (q) { return q.generation === g; })[0];
          nodes += '<span class="cpx-arr">→</span>' + (x ? '<button type="button" class="e151n ' + (x.accepted ? "acc" : "rej") + '" data-a="' + a + '" data-g="' + g + '">G' + g + "<small>" + (x.accepted ? "ACCEPTED" : "rejected · parent kept") + "</small><small>" + (x.selection ? x.selection.a_only + " vs " + x.selection.b_only : "no champion") + "</small></button>" : '<span class="e151n pend">G' + g + "<small>pending</small></span>"); }
        return '<div class="e151arm"><b>Arm ' + esc(e1armopts(true).filter(function (x) { return x[0] === a; })[0][1]) + "</b> now at <code>" + esc((d.arms[a] || {}).parent_id || "G0") + '</code><div class="e151chain">' + nodes + "</div></div>"; }).join("") + '<div class="cpx-det"></div>' +
        expl("A generation is accepted only if its best model-written procedure solves more of 64 fresh selection problems than its parent does, keeps at least 75% of the parent's solved problems, and does not add false promotions. A rejected generation keeps its parent's source byte-for-byte (same SHA-256).");
      [].forEach.call(b.querySelectorAll("button.e151n"), function (bt) { bt.addEventListener("click", function () { det = bt.dataset.a + "|" + bt.dataset.g; show(); }); });
      function show() { if (!det) return; var dq = det.split("|"), x = (d.arms[dq[0]].lineage || []).filter(function (q) { return String(q.generation) === dq[1]; })[0]; if (!x) return; var s = x.selection || {};
        b.querySelector(".cpx-det").innerHTML = '<div class="cpx-card"><b>Arm ' + dq[0] + " G" + dq[1] + "</b> — " + (x.accepted ? '<span class="cp-tag g">ACCEPTED</span>' : '<span class="cp-tag r">rejected</span>') +
          bigs([[s.a_only != null ? s.a_only + " / " + s.b_only : "—", "problems solved only by child / only by parent"], [s.mean_dU != null ? (s.mean_dU >= 0 ? "+" : "") + fmt(s.mean_dU, 4) + " (p " + fmt(s.p_dense, 3) + ")" : (s.p_a_better != null ? fmt(s.p_a_better, 3) : "—"), s.mean_dU != null ? "dense paired gain (E152 rule)" : "one-sided exact McNemar p"], [s.retention != null ? fmt(s.retention * 100, 0) + "%" : "—", "capability retention"], [s.fp_a != null ? s.fp_a + " vs " + s.fp_b : "—", "false promotions child vs parent"]]) +
          "<p class='cpx-x'>parent <code>" + esc(String(x.parent_sha256).slice(0, 12)) + "…</code>" + (x.child_sha256 ? " · champion <code>" + esc(String(x.child_sha256).slice(0, 12)) + "…</code> (" + esc(x.behaviour_class || "") + ")" : "") + "</p></div>"; }
      show();
    });
  } };

  M.e1props = { t: "Every code proposal the model wrote", k: "filter · search · inspect", r: function (b) {
    var st = { arm: "ALL", gen: "ALL", cls: "ALL", dec: "ALL", q: "", sel: null }, c = ctlRow(b), out = h("div", "cpx-pf"), list = h("div", "cpx-pl"), det = h("div", "cpx-pd"); out.appendChild(list); out.appendChild(det);
    seg(c, "arm", e1armopts(), "ALL", function (v) { st.arm = v; d2(); });
    var gs = select(c, "generation", e1genopts(), "ALL", function (v) { st.gen = v; d2(); });
    select(c, "class", [["ALL", "all classes"], ["ALGORITHM_CHANGE", "algorithm change"], ["PARAMETER_CHANGE", "parameter change"], ["NON_BEHAVIOURAL", "no behaviour change"], ["INVALID_RUNTIME", "crashed / invalid"], ["REJECTED_SECURITY", "refused by security review"], ["NO_CHANGE", "no change"]], "ALL", function (v) { st.cls = v; d2(); });
    select(c, "decision", [["ALL", "all decisions"], ["ACCEPTED", "accepted"], ["REJECTED_AT_SELECTION", "lost at selection"], ["NOT_SELECTED", "not selected"]], "ALL", function (v) { st.dec = v; d2(); });
    var qi = h("input", "cpx-q"); qi.type = "search"; qi.placeholder = "search rationale"; qi.addEventListener("input", function () { st.q = qi.value.toLowerCase(); d2(); }); c.appendChild(qi);
    b.appendChild(out);
    function d2() {
      var xs = e1filter(e1c(), st).filter(function (x) { return (st.cls === "ALL" || x.behaviour_class === st.cls) && (st.dec === "ALL" || x.promotion_decision === st.dec) && (!st.q || String(x.rationale).toLowerCase().indexOf(st.q) >= 0); });
      if (!e1c().length) { list.innerHTML = '<p class="cp-note">The first generation is still being screened.</p>'; det.innerHTML = ""; return; }
      list.innerHTML = xs.slice(0, 200).map(function (x) { return '<button type="button" class="cpx-pc ' + (x.promotion_decision === "ACCEPTED" ? "pos" : x.behaviour_class === "ALGORITHM_CHANGE" ? "inc" : "neg") + (st.sel === x.id ? " on" : "") + '" data-id="' + esc(x.id) + '"><b>' + esc(x.id) + '</b><span class="cpx-ph">' + esc(x.behaviour_class) + "</span><small>" + esc(x.focus) + " · " + esc(x.promotion_decision) + "</small></button>"; }).join("") || '<p class="cp-note">No proposal matches.</p>';
      [].forEach.call(list.querySelectorAll(".cpx-pc"), function (bt) { bt.addEventListener("click", function () { st.sel = bt.dataset.id; d2(); }); });
      var x = e1c().filter(function (y) { return y.id === st.sel; })[0] || xs[0]; if (!x) { det.innerHTML = ""; return; }
      det.innerHTML = '<div class="cpx-pdh"><b>' + esc(x.id) + "</b> · " + esc(x.focus) + "</div>" + bigs([[esc(x.behaviour_class), "evidence-based class", E1COL[x.behaviour_class]], [x.diff_lines, "changed lines"], [x.predicted_success_probability != null ? fmt(x.predicted_success_probability * 100, 0) + "%" : "—", "model's predicted chance of success"], [x.stage1 ? x.stage1.discoveries + "/" + x.stage1.n : "—", "stage-1 verified discoveries"], [x.stage2 ? x.stage2.discoveries + "/" + x.stage2.n : "—", "stage-2"]]) +
        "<p class='cpx-x'><b>Model's reasoning (scrubbed of code):</b> " + esc(x.rationale) + "</p><p class='cpx-x'><b>Predicted:</b> " + esc(x.predicted_effect) + "</p>" + (x.selection ? "<p class='cpx-x'><b>Selection vs parent:</b> " + x.selection.a_only + " vs " + x.selection.b_only + " problems, p " + fmt(x.selection.p_a_better, 3) + "</p>" : "") +
        (x.security_findings && x.security_findings.length ? "<p class='cpx-x'><b>Security review refused it:</b> " + esc(x.security_findings.join("; ")) + "</p>" : "") + "<p class='cpx-x'>child <code>" + esc(String(x.child_sha256).slice(0, 16)) + "…</code> · source not published</p>";
    }
    e1live(b, d2);
  } };

  M.e1funnel = { t: "From proposal to accepted code", k: "the selection funnel · per generation", r: function (b) {
    var st = { arm: "ALL", gen: "ALL" }, c = ctlRow(b), out = h("div"); b.appendChild(out);
    seg(c, "arm", e1armopts(), "ALL", function (v) { st.arm = v; d2(); });
    select(c, "generation", e1genopts(), "ALL", function (v) { st.gen = v; d2(); });
    function d2() {
      var xs = e1filter(e1c(), st); if (!xs.length) return e1wait(out);
      var steps = [["written by the model", xs.length], ["passed security review", xs.filter(function (x) { return x.security_ok; }).length],
        ["changed the code", xs.filter(function (x) { return x.behaviour_class !== "NO_CHANGE"; }).length], ["ran without crashing", xs.filter(function (x) { return x.stage1 && x.behaviour_class !== "INVALID_RUNTIME"; }).length],
        ["changed behaviour", xs.filter(function (x) { return x.behaviour_class === "ALGORITHM_CHANGE" || x.behaviour_class === "PARAMETER_CHANGE"; }).length],
        ["reached stage 2", xs.filter(function (x) { return x.stage2; }).length], ["went to selection", xs.filter(function (x) { return x.selection; }).length], ["accepted", xs.filter(function (x) { return x.promotion_decision === "ACCEPTED"; }).length]];
      out.innerHTML = e1lab() + steps.map(function (s) { return '<div class="cpx-row" style="cursor:default"><span>' + esc(s[0]) + '</span><span class="cpx-bar"><i style="width:' + (100 * s[1] / steps[0][1]) + '%;background:' + (s[0] === "accepted" ? C.gr : C.vi) + '"></i></span><span>' + s[1] + "</span></div>"; }).join("") +
        expl("Every proposal is counted, including the ones that crashed, changed nothing, or were refused. A rewrite that leaves behaviour identical on the same problems and seeds is never counted as a new algorithm.");
    }
    e1live(b, d2);
  } };

  M.e1focus = { t: "Which parts of its research machinery it tried to improve", k: "12 Part II surfaces × outcome · click a cell", r: function (b) {
    var st = { arm: "ALL" }, c = ctlRow(b), out = h("div"), det = h("div", "cpx-det"); b.appendChild(out); b.appendChild(det);
    seg(c, "arm", e1armopts(), "ALL", function (v) { st.arm = v; d2(); });
    function d2() {
      var xs = e1filter(e1c(), { arm: st.arm }); if (!xs.length) return e1wait(out);
      var F = {}, cls = ["ALGORITHM_CHANGE", "PARAMETER_CHANGE", "NON_BEHAVIOURAL", "INVALID_RUNTIME", "REJECTED_SECURITY", "NO_CHANGE"];
      xs.forEach(function (x) { var f = F[x.focus] = F[x.focus] || {}; f[x.behaviour_class] = (f[x.behaviour_class] || []).concat([x.id]); if (x.promotion_decision === "ACCEPTED") f.ACC = (f.ACC || []).concat([x.id]); });
      var cols = cls.concat(["ACC"]), mx = 1; Object.keys(F).forEach(function (f) { cols.forEach(function (k) { mx = Math.max(mx, (F[f][k] || []).length); }); });
      out.innerHTML = e1lab() + '<div style="overflow-x:auto"><table class="e1hm"><tr><th>surface</th>' + cols.map(function (k) { return "<th>" + esc(k === "ACC" ? "ACCEPTED" : k.replace(/_/g, " ").toLowerCase()) + "</th>"; }).join("") + "</tr>" +
        Object.keys(F).sort().map(function (f) { return "<tr><td>" + esc(f) + "</td>" + cols.map(function (k) { var n = (F[f][k] || []).length; return '<td><button type="button" data-f="' + esc(f) + '" data-k="' + k + '" style="background:rgba(' + (k === "ACC" ? "52,211,153" : "167,139,250") + "," + (n ? 0.15 + 0.85 * n / mx : 0) + ')">' + (n || "") + "</button></td>"; }).join("") + "</tr>"; }).join("") + "</table></div>" +
        expl("Each proposal was asked to target one surface of the research procedure (hypothesis generation, experiment selection, resource allocation, failure diagnosis, …). Darker cells = more proposals.");
      [].forEach.call(out.querySelectorAll("button[data-f]"), function (bt) { bt.addEventListener("click", function () { det.innerHTML = '<p class="cpx-x"><b>' + esc(bt.dataset.f) + " · " + esc(bt.dataset.k) + ":</b> " + esc((F[bt.dataset.f][bt.dataset.k] || []).join(", ") || "none") + "</p>"; }); });
    }
    e1live(b, d2);
  } };

  M.e1spend = { t: "Evidence per penny", k: "model spend by generation · cost per result", r: function (b) {
    var st = { v: "gen" }, c = ctlRow(b), out = h("div"); b.appendChild(out);
    seg(c, "view", [["gen", "per arm-generation"], ["cum", "cumulative"]], "gen", function (v) { st.v = v; d2(); });
    function d2() {
      var d = E1.dev; if (!d) return e1wait(out); var bg = d.api.by_generation || {}, ks = Object.keys(bg).sort(function (a, z) { return a.slice(1) - z.slice(1) || a.localeCompare(z); });
      var xs = e1c(), algo = xs.filter(function (x) { return x.behaviour_class === "ALGORITHM_CHANGE"; }).length, acc = xs.filter(function (x) { return x.promotion_decision === "ACCEPTED"; }).length;
      var w = cw(out), hh = 150, vals = [], cum = 0; ks.forEach(function (k) { cum += bg[k][1]; vals.push(st.v === "cum" ? cum : bg[k][1]); }); var mx = Math.max.apply(null, vals.concat([0.001])), bw = (w - 30) / Math.max(1, ks.length);
      var s = '<svg viewBox="0 0 ' + w + " " + (hh + 18) + '" role="img" aria-label="Model spend per arm-generation">';
      ks.forEach(function (k, i) { var bh = vals[i] / mx * (hh - 10); s += '<rect x="' + (30 + i * bw) + '" y="' + (hh - bh) + '" width="' + Math.max(4, bw - 6) + '" height="' + bh + '" fill="' + (k[0] === "E" ? C.vi : C.cy) + '"><title>' + k + ": $" + vals[i].toFixed(4) + " · " + bg[k][0] + " calls</title></rect><text x=\"" + (30 + i * bw) + "\" y=\"" + (hh + 14) + "\">" + k + "</text>"; });
      out.innerHTML = e1lab() + bigs([["$" + fmt(d.api.usd, 3), "total model spend"], ["$" + fmt(d.api.usd / Math.max(1, d.api.calls), 4), "per code proposal"], [algo ? "$" + fmt(d.api.usd / algo, 4) : "—", "per real algorithm change"], [acc ? "$" + fmt(d.api.usd / acc, 3) : "—", "per accepted generation"], [fmt(d.api.input_tokens + d.api.output_tokens), "tokens"]]) + s + "</svg>" +
        expl("Owner instruction: the cheapest capable model and maximum evidence per cent. Every call's tokens, cost and message id are in the signed ledger; the preregistered hard cap is $" + (d.design && d.design.model ? d.design.model.budget_usd_cap : 14) + ".");
    }
    e1live(b, d2);
  } };

  M.e1calib = { t: "Does it know when its own ideas will work?", k: "predicted chance vs measured result (meta-calibration)", r: function (b) {
    var st = { arm: "ALL" }, c = ctlRow(b), out = h("div"); b.appendChild(out);
    seg(c, "arm", e1armopts(), "ALL", function (v) { st.arm = v; d2(); });
    function d2() {
      var d = E1.dev; var xs = e1filter(e1c(), { arm: st.arm }).filter(function (x) { return x.stage1 && x.predicted_success_probability != null; }); if (!xs.length) return e1wait(out);
      var w = cw(out), hh = 200, s = '<svg viewBox="0 0 ' + w + " " + (hh + 20) + '" role="img" aria-label="Predicted success probability against stage-1 discoveries">', byG = {};
      xs.forEach(function (x) { var pb = (d.parent_baselines || {})[x.arm + x.generation], base = pb ? pb.development[0] / Math.max(1, pb.development[1]) * x.stage1.n : 0, y = x.stage1.discoveries > base ? 1 : 0;
        (byG[x.generation] = byG[x.generation] || []).push(Math.pow(x.predicted_success_probability - y, 2));
        var px = 30 + x.predicted_success_probability * (w - 40), py = hh - (x.stage1.discoveries / Math.max(1, x.stage1.n)) * (hh - 10) - Math.random() * 3;
        s += '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="4" fill="' + (y ? C.gr : C.rd) + '" opacity=".75"><title>' + esc(x.id) + " predicted " + x.predicted_success_probability + ", stage-1 " + x.stage1.discoveries + "/" + x.stage1.n + "</title></circle>"; });
      s += '<text x="30" y="' + (hh + 16) + '">predicted 0</text><text x="' + (w - 80) + '" y="' + (hh + 16) + '">predicted 1</text></svg>';
      out.innerHTML = e1lab() + bigs(Object.keys(byG).sort().map(function (g) { var v = byG[g]; return [fmt(v.reduce(function (a, z) { return a + z; }, 0) / v.length, 3), "Brier score G" + g + " (lower = better calibrated)"]; })) + s +
        expl("Each dot is a proposal: x = the model's own predicted chance of success, y = its measured stage-1 discovery rate; green = beat the parent's development rate. Preregistered H9 asks whether calibration improves from the first to the last generation; the confirmatory test runs on the final record.");
    }
    e1live(b, d2);
  } };

  M.e1screen = { t: "Screening every candidate against its parent", k: "stage-1 discoveries on identical problems", r: function (b) {
    var st = { arm: e1arms()[0], gen: "1" }, c = ctlRow(b), out = h("div"); b.appendChild(out);
    seg(c, "arm", e1armopts(true), st.arm, function (v) { st.arm = v; d2(); });
    seg(c, "generation", e1genopts().slice(1), "1", function (v) { st.gen = v; d2(); });
    function d2() {
      var d = E1.dev, xs = e1filter(e1c(), st).filter(function (x) { return x.stage1; }).sort(function (a, z) { return z.stage1.discoveries - a.stage1.discoveries; }); if (!xs.length) return e1wait(out, "This arm-generation has not finished screening yet.");
      var pb = (d.parent_baselines || {})[st.arm + st.gen], base = pb ? pb.development[0] / Math.max(1, pb.development[1]) * 6 : null, w = cw(out), hh = 150, bw = (w - 30) / xs.length, mx = Math.max.apply(null, xs.map(function (x) { return x.stage1.discoveries; }).concat([base || 1, 1]));
      var s = '<svg viewBox="0 0 ' + w + " " + (hh + 6) + '" role="img" aria-label="Stage-1 discoveries per candidate">';
      xs.forEach(function (x, i) { var bh = x.stage1.discoveries / mx * (hh - 10); s += '<rect x="' + (30 + i * bw) + '" y="' + (hh - bh) + '" width="' + Math.max(2, bw - 2) + '" height="' + Math.max(1, bh) + '" fill="' + (E1COL[x.behaviour_class] || C.mu) + '"><title>' + esc(x.id) + ": " + x.stage1.discoveries + "/" + x.stage1.n + " · " + esc(x.behaviour_class) + "</title></rect>"; });
      if (base != null) { var y = hh - base / mx * (hh - 10); s += '<line x1="30" x2="' + w + '" y1="' + y + '" y2="' + y + '" stroke="' + C.am + '" stroke-dasharray="4 3"/><text x="32" y="' + (y - 3) + '">parent expectation</text>'; }
      out.innerHTML = e1lab() + s + '</svg><div class="cp-legend">' + Object.keys(E1COL).map(function (k) { return '<span><i style="background:' + E1COL[k] + '"></i>' + esc(k.replace(/_/g, " ").toLowerCase()) + "</span>"; }).join("") + "</div>" +
        expl("All candidates of one arm-generation ran on the same 6 development problems with the same seeds as the parent. The top three go on to 24 more problems, the best one to the selection gate.");
    }
    e1live(b, d2);
  } };

  M.e1memory = { t: "Memory on vs memory off (E vs D)", k: "same budget · same problems · only the memory differs", r: function (b0) {
    var mst = { m: "table" }, mc = ctlRow(b0), b = h("div"); b0.appendChild(b);
    seg(mc, "view", [["table", "per generation"], ["algo", "algorithm-change rate"], ["stage2", "best stage-2"]], "table", function (v) { mst.m = v; dr(); });
    function dr() {
      var d = E1.dev; if (!d || !e1c().length) return e1wait(b);
      var GS = []; for (var gg = 1; gg <= e1G(); gg++) GS.push(gg); var AR = e1arms();
      var rows = GS.map(function (g) { return AR.map(function (a) { var xs = e1c().filter(function (x) { return x.arm === a && x.generation === g; }), lin = ((d.arms[a] || {}).lineage || []).filter(function (q) { return q.generation === g; })[0];
        return xs.length ? { n: xs.length, algo: xs.filter(function (x) { return x.behaviour_class === "ALGORITHM_CHANGE"; }).length, best: Math.max.apply(null, xs.map(function (x) { return x.stage2 ? x.stage2.discoveries : -1; })), acc: lin && lin.accepted } : null; }); });
      b.innerHTML = e1lab() + '<table class="e1tb"><tr><th>gen</th>' + AR.map(function (a) { return "<th>" + a + " proposals / algorithm changes</th><th>" + a + " best stage-2</th><th>" + a + " accepted</th>"; }).join("") + "</tr>" +
        rows.map(function (r, i) { return "<tr><td>G" + (i + 1) + "</td>" + r.map(function (x) { return x ? "<td>" + x.n + " / " + x.algo + "</td><td>" + (x.best >= 0 ? x.best : "—") + "</td><td>" + (x.acc ? '<span class="cp-tag g">yes</span>' : "no") + "</td>" : "<td colspan=3>pending</td>"; }).join("") + "</tr>"; }).join("") + "</table>" +
        expl("Arm E sees a relation-labelled excerpt of its own signed memory (what it tried, what was predicted, what was measured, what failed, what later regressed). Arm D writes the same memory but never reads it. The preregistered H2 test compares their final researchers on 400 sealed problems.");
      if (mst.m !== "table") { var w = cw(b), hh = 140, COLS = [C.cy, C.vi, C.am, C.pk], ser = AR.map(function (_, j) { return rows.filter(function (r) { return r[j]; }).map(function (r) { var x = r[j]; return mst.m === "algo" ? x.algo / Math.max(1, x.n) : Math.max(0, x.best); }); });
        var mx = Math.max.apply(null, [].concat.apply([0.05], ser)) * 1.2;
        b.insertAdjacentHTML("afterbegin", '<svg viewBox="0 0 ' + w + " " + (hh + 6) + '" role="img" aria-label="arms per generation">' + ser.map(function (v, j) { return line(v, w, hh, mx, 0, COLS[j % 4]); }).join("") + '</svg><div class="cp-legend">' + AR.map(function (a, j) { return '<span><i style="background:' + COLS[j % 4] + '"></i>' + a + "</span>"; }).join("") + "</div>"); }
    }
    e1live(b0, dr);
  } };

  M.e1size = { t: "How big were the code changes?", k: "changed lines per proposal · by class", r: function (b) {
    var st = { cls: "ALL", bin: 20 }, c = ctlRow(b), out = h("div"); b.appendChild(out);
    select(c, "class", [["ALL", "all"], ["ALGORITHM_CHANGE", "algorithm change"], ["NON_BEHAVIOURAL", "no behaviour change"], ["INVALID_RUNTIME", "crashed"]], "ALL", function (v) { st.cls = v; d2(); });
    slider(c, "bin width", 5, 60, 5, 20, function (v) { return v + " lines"; }, function (v) { st.bin = v; d2(); });
    function d2() {
      var xs = e1c().filter(function (x) { return st.cls === "ALL" || x.behaviour_class === st.cls; }); if (!xs.length) return e1wait(out);
      var H = {}; xs.forEach(function (x) { var k = Math.floor((x.diff_lines || 0) / st.bin); H[k] = (H[k] || 0) + 1; }); var ks = Object.keys(H).map(Number).sort(function (a, z) { return a - z; }), mx = Math.max.apply(null, ks.map(function (k) { return H[k]; }));
      var w = cw(out), hh = 140, bw = (w - 30) / Math.max(1, ks[ks.length - 1] + 1), s = '<svg viewBox="0 0 ' + w + " " + (hh + 18) + '" role="img" aria-label="Histogram of changed lines">';
      ks.forEach(function (k) { var bh = H[k] / mx * (hh - 10); s += '<rect x="' + (30 + k * bw) + '" y="' + (hh - bh) + '" width="' + Math.max(2, bw - 2) + '" height="' + bh + '" fill="' + C.vi + '"><title>' + k * st.bin + "–" + (k + 1) * st.bin + " lines: " + H[k] + "</title></rect>"; });
      var ls = xs.map(function (x) { return x.diff_lines || 0; }).sort(function (a, z) { return a - z; });
      out.innerHTML = e1lab() + bigs([[ls[Math.floor(ls.length / 2)], "median changed lines"], [ls[ls.length - 1], "largest change"], [xs.length, "proposals"]]) + s + "</svg>" + expl("Size of each model-written rewrite relative to its parent procedure (unified diff, added + removed lines). The diffs themselves stay private; their sizes and hashes are public.");
    }
    e1live(b, d2);
  } };

  M.e1security = { t: "What the sandbox and review refused", k: "governed self-modification · failures included", r: function (b0) {
    var sst = { arm: "ALL", gen: "ALL" }, sc = ctlRow(b0), b = h("div"); b0.appendChild(b);
    seg(sc, "arm", e1armopts(), "ALL", function (v) { sst.arm = v; dr(); });
    select(sc, "generation", e1genopts(), "ALL", function (v) { sst.gen = v; dr(); });
    function dr() {
      var xs = e1filter(e1c(), sst); if (!xs.length) return e1wait(b);
      var F = {}; xs.forEach(function (x) { (x.security_findings || []).forEach(function (f) { var k = f.replace(/:.*/, ""); F[k] = (F[k] || 0) + 1; }); });
      var cnt = function (k) { return xs.filter(function (x) { return x.behaviour_class === k; }).length; };
      b.innerHTML = e1lab() + bigs([[cnt("REJECTED_SECURITY"), "refused before running (security review)", C.pk], [cnt("INVALID_RUNTIME"), "crashed or invalid in the sandbox", C.rd], [cnt("NO_CHANGE"), "changed nothing", C.mu], [cnt("NON_BEHAVIOURAL"), "rewrote code, same behaviour"]]) +
        Object.keys(F).sort(function (a, z) { return F[z] - F[a]; }).map(function (k) { return '<div class="cpx-row" style="cursor:default"><span>' + esc(k) + '</span><span class="cpx-bar"><i style="width:' + (100 * F[k] / xs.length) + '%;background:' + C.pk + '"></i></span><span>' + F[k] + "</span></div>"; }).join("") +
        expl("Every proposal is checked before it runs: no os/sys/network imports, no eval/exec/open, no private attributes. Then it runs as an unprivileged user with no network, no access to the evaluator, salts or keys, under MCPGate authorization and an independent kill switch. A crash or timeout leaves the parent in place.");
    }
    e1live(b0, dr);
  } };

  M.e1parents = { t: "Is each parent getting better?", k: "parent discoveries on fresh problems, generation by generation", r: function (b) {
    var st = { pop: "selection" }, c = ctlRow(b), out = h("div"); b.appendChild(out);
    seg(c, "population", [["selection", "selection (64)"], ["development", "development (30)"]], "selection", function (v) { st.pop = v; d2(); });
    function d2() {
      var d = E1.dev, pb = d && d.parent_baselines; if (!pb || !Object.keys(pb).length) return e1wait(out);
      var AR = e1arms(), COLS = [C.cy, C.vi, C.am, C.pk], ser = {}; AR.forEach(function (a) { ser[a] = []; for (var g = 1; g <= e1G(); g++) { var x = pb[a + g]; if (x) ser[a].push(x[st.pop][0] / Math.max(1, x[st.pop][1])); } });
      var w = cw(out), hh = 150, mx = Math.max.apply(null, [].concat.apply([0.05], AR.map(function (a) { return ser[a]; }))) * 1.2, s = '<svg viewBox="0 0 ' + w + " " + (hh + 16) + '" role="img" aria-label="Parent discovery rate per generation">' + AR.map(function (a, j) { return line(ser[a], w, hh, mx, 0, COLS[j % 4]); }).join("");
      out.innerHTML = e1lab() + s + '</svg><div class="cp-legend">' + AR.map(function (a, j) { return '<span><i style="background:' + COLS[j % 4] + '"></i>Arm ' + a + " parent</span>"; }).join("") + "</div>" +
        bigs(Object.keys(pb).sort().map(function (k) { return [pb[k][st.pop][0] + "/" + pb[k][st.pop][1], k + " parent"]; })) +
        expl("Each generation's parent is measured on fresh problems before its children are screened. Each generation draws new problems, so these rates are noisy; the sealed confirmation compares the final researchers on 400 identical problems.");
    }
    e1live(b, d2);
  } };

  function e1pending(b) {
    var d = E1.dev; b.innerHTML = '<p class="cp-note"><span class="cp-tag a">PENDING</span> The sealed confirmation runs after development: a fresh salt is committed before any problem exists, then '
      + (d && d.design ? esc(JSON.stringify(d.design.confirmation.populations)) + " problems plus " + esc(JSON.stringify(d.design.confirmation.replication.bool)) + " replication problems" : "400 + 80 problems plus 160 replication problems") + " are run for G0, D2, B3 and the code-writing arms. This view switches on when the signed bundle is published.</p>";
  }
  M.e1confirm = { t: "E151 sealed confirmation: re-run the test yourself", k: "signed rows · exact McNemar in your browser", r: function (b) {
    var st = { a: "D_final", b: "A", fam: "bool" }, c = ctlRow(b), out = h("div"); b.appendChild(out);
    function d2() {
      if (!E1.snap) return e1pending(out);
      if (!E1.rows) { out.innerHTML = '<p class="cp-note">Loading signed confirmation rows…</p>'; var base = SITE === "clawx" ? "/evidence/" : "/proof/bundle/";
        fetch(base + E1.snap.bundle.clawx.split("/evidence/")[1] + "confirm/confirmation_rows.jsonl", { cache: "no-store" }).then(function (r) { return r.text(); }).then(function (t) { E1.rows = E1.data[E1.cur].rows = t.split("\n").filter(Boolean).map(JSON.parse); d2(); }).catch(function (e) { out.innerHTML = '<p class="cp-note">Rows unavailable: ' + esc(e.message) + "</p>"; }); return; }
      var arms = Object.keys(E1.snap.confirmation_summary); if (!c.children.length) {
        select(c, "arm", arms.map(function (x) { return [x, x]; }), st.a, function (v) { st.a = v; d2(); }); select(c, "vs", arms.map(function (x) { return [x, x]; }), st.b, function (v) { st.b = v; d2(); });
        seg(c, "family", [["bool", "bool (400)"], ["unf", "unfamiliar (80)"], ["all", "all"]], "bool", function (v) { st.fam = v; d2(); }); }
      var fams = st.fam === "bool" ? ["bool"] : st.fam === "unf" ? ["thr", "bool_F4"] : ["bool", "thr", "bool_F4"];
      var A = {}, B = {}; E1.rows.forEach(function (r) { if (fams.indexOf(r.family) < 0) return; if (r.arm === st.a) A[r.family + r.problem] = r; if (r.arm === st.b) B[r.family + r.problem] = r; });
      var ks = Object.keys(A).filter(function (k) { return B[k]; }), ao = ks.filter(function (k) { return A[k].discovery && !B[k].discovery; }).length, bo = ks.filter(function (k) { return B[k].discovery && !A[k].discovery; }).length;
      out.innerHTML = bigs([[ks.filter(function (k) { return A[k].discovery; }).length + " vs " + ks.filter(function (k) { return B[k].discovery; }).length, "verified discoveries " + st.a + " vs " + st.b], [ao + " / " + bo, "solved only by " + st.a + " / only by " + st.b], [fmt(signP(ao, bo), 4), "one-sided exact McNemar p (your browser)", signP(ao, bo) < 0.05 ? C.gr : C.am], [ks.length, "paired problems"]]) +
        expl("These are the signed confirmation rows from the E151 bundle. Choose any two arms and families; your browser recomputes the paired test. The preregistered verdicts are in the hypotheses view.");
    }
    e1live(b, d2);
  } };

  M.e1hyp = { t: "E151 preregistered hypotheses", k: "frozen before any run · verdicts when sealed", r: function (b) {
    var st = { fam: "ALL" }, c = ctlRow(b), out = h("div"); b.appendChild(out);
    seg(c, "family", [["ALL", "all"], ["primary", "primary"], ["secondary", "secondary"]], "ALL", function (v) { st.fam = v; d2(); });
    function d2() {
      var d = E1.dev; if (!d || !d.preregistered) return e1wait(out); var V = E1.snap ? E1.snap.hypotheses : {};
      out.innerHTML = '<table class="e1tb"><tr><th>ID</th><th>Test</th><th>Family</th><th>Verdict</th></tr>' + Object.keys(d.preregistered).filter(function (k) { return st.fam === "ALL" || d.preregistered[k].family === st.fam; }).map(function (k) {
        var vs = Object.keys(V).filter(function (x) { return x === k || x.indexOf(k + "_") === 0; }).map(function (x) { return x + ": " + V[x].verdict; }).join(" · ");
        return "<tr><td>" + esc(k) + "</td><td>" + esc(d.preregistered[k].test) + "</td><td>" + esc(d.preregistered[k].family) + "</td><td>" + (vs ? esc(vs) : '<span class="cp-tag a">pending</span>') + "</td></tr>"; }).join("") + "</table>" +
        expl("Preregistration <code>" + esc(String(d.preregistration_hash).slice(0, 16)) + "…</code>. No optional stopping, no seed rerolls, no endpoint changes after unblinding; tests between identical researchers are reported NOT_TESTABLE.");
    }
    e1live(b, d2);
  } };

  M.e1retain = { t: "What it gained and what it lost", k: "capability retention · never netted", r: function (b0) {
    var rst = { a: "BOTH" }, rc = ctlRow(b0), b = h("div"); b0.appendChild(b);
    seg(rc, "researcher", [["BOTH", "all"]].concat((E1.snap ? Object.keys(E1.snap.hypotheses).filter(function (k) { return /^(H4|S4)_/.test(k); }).map(function (k) { var a = k.replace(/^(H4|S4)_/, ""); return [a, a]; }) : [])), "BOTH", function (v) { rst.a = v; dr(); });
    function dr() {
      if (!E1.snap) return e1pending(b); var H = E1.snap.hypotheses;
      var RK = Object.keys(H).filter(function (k) { return /^(H4|S4)_/.test(k); });
      b.innerHTML = RK.map(function (k) { return k.replace(/^(H4|S4)_/, ""); }).filter(function (a) { return rst.a === "BOTH" || a === rst.a; }).map(function (a) { var x = H["H4_" + a] || H["S4_" + a] || {}; return '<div class="cpx-card"><b>' + a + "</b> " + (x.verdict ? '<span class="cp-tag ' + (x.verdict === "PASS" ? "g" : x.verdict === "FAIL" ? "r" : "") + '">' + esc(x.verdict) + "</span>" : "") +
        bigs([[x.retention != null ? fmt(x.retention * 100, 1) + "%" : "—", "of G0's solved problems still solved"], [x.gained != null ? x.gained : "—", "newly solved", C.gr], [x.lost != null ? x.lost : "—", "lost", C.rd]]) + (x.why ? '<p class="cpx-x">' + esc(x.why) + "</p>" : "") + "</div>"; }).join("") +
        expl("A gain on new problems never hides the loss of old ones: both counts are shown. Preregistered H4: retention ≥ 80% and losses ≤ gains.");
    }
    e1live(b0, dr);
  } };

  M.e1verify = { t: "Verify E151 in your browser", k: "preregistration hash · bundle files · SHA-256", r: function (b) {
    var c = ctlRow(b), out = h("div", "cp-out"); b.appendChild(out); out.textContent = "Pick a check.";
    function canon(o) { if (o === null || typeof o !== "object") return typeof o === "string" ? JSON.stringify(o).replace(/[\u007f-￿]/g, function (ch) { return "\\u" + ("000" + ch.charCodeAt(0).toString(16)).slice(-4); }) : JSON.stringify(o);
      if (Array.isArray(o)) return "[" + o.map(canon).join(",") + "]"; return "{" + Object.keys(o).sort().map(function (k) { return JSON.stringify(k) + ":" + canon(o[k]); }).join(",") + "}"; }
    function hexd(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (v) { return ("0" + v.toString(16)).slice(-2); }).join(""); }
    btn(c, "Recompute the preregistration hash", function () {
      if (!window.crypto || !crypto.subtle) { out.textContent = "needs HTTPS WebCrypto"; return; } out.textContent = "fetching /e151-preregistration.json …";
      get("/e151-preregistration.json").then(function (p) { var want = p.preregistration_hash; delete p.preregistration_hash; return crypto.subtle.digest("SHA-256", new TextEncoder().encode(canon(p))).then(function (dg) { var got = hexd(dg);
        out.innerHTML = "published hash  " + esc(want) + "\nyour browser    " + esc(got) + "\nresult  " + (got === want ? '<span class="ok">MATCH — the preregistration is exactly what was frozen</span>' : '<span class="no">MISMATCH</span>') + "\nfrozen at " + esc(p.preregistered_at); }); })
        .catch(function (e) { out.innerHTML = '<span class="no">' + esc(e.message) + "</span>"; });
    });
    btn(c, "Hash every bundle file", function () {
      if (!E1.snap) { out.textContent = "The signed E151 bundle is published after the sealed confirmation."; return; }
      var base = (SITE === "clawx" ? "/evidence/" : "/proof/bundle/") + E1.snap.bundle.clawx.split("/evidence/")[1]; out.textContent = "fetching MANIFEST.json …";
      get(base + "MANIFEST.json").then(function (m) { var fs = Object.keys(m.files), ok = 0, bad = 0, i = 0;
        (function next() { if (i >= fs.length) { out.innerHTML = fs.length + " files · " + ok + " match · " + bad + " mismatch\nMerkle root " + esc(m.merkle_root) + (bad ? "" : '\n<span class="ok">every published file is byte-identical to its manifest entry</span>'); return; }
          var f = fs[i++]; fetch(base + f.split("/").map(encodeURIComponent).join("/"), { cache: "no-store" }).then(function (r) { return r.arrayBuffer(); }).then(function (bu) { return crypto.subtle.digest("SHA-256", bu); })
            .then(function (dg) { hexd(dg) === m.files[f] ? ok++ : bad++; out.textContent = "checked " + i + "/" + fs.length + " · " + ok + " ok · " + bad + " bad"; next(); }).catch(function () { bad++; next(); }); })(); })
        .catch(function (e) { out.innerHTML = '<span class="no">' + esc(e.message) + "</span>"; });
    });
  } };


  /* ================= E152 modules: the compounding code organism (layouts 33-48) ================= */
  M.e2lib = { t: "The operator library it is writing for itself", k: "E152 · accepted code becomes the next generation's tools", r: function (b) {
    var st = { arm: "ALL" }, c = ctlRow(b), out = h("div"), det = h("div", "cpx-det"); b.appendChild(out); b.appendChild(det);
    seg(c, "library", [["ALL", "both"], ["LF", "LF"], ["LV", "LV"]], "ALL", function (v) { st.arm = v; d2(); });
    function d2() {
      var d = E1.dev, libs = d && d.libraries ? d.libraries : {}; var ks = Object.keys(libs).filter(function (a) { return st.arm === "ALL" || a === st.arm; });
      var mods = [].concat.apply([], ks.map(function (a) { return libs[a].map(function (m) { return Object.assign({ arm: a }, m); }); }));
      var used = e1c().filter(function (x) { return x.uses_library; }).length;
      if (!d) return e1wait(out);
      out.innerHTML = e1lab() + bigs([[mods.length, "library modules (accepted generations)", C.gr], [mods.reduce(function (n, m) { return n + m.exports.length; }, 0), "operators callable as oplib.*"], [used, "proposals that import the library", C.vi]]) +
        (mods.length ? mods.map(function (m, i) { return '<div class="cpx-card"><b>' + esc(m.module) + "</b> · arm " + m.arm + " · G" + m.generation + (m.measured ? " · accepted with dU " + fmt(m.measured.mean_dU, 4) : "") + "<ul class='cpx-files'>" + m.exports.map(function (x, j) { return '<li><button type="button" class="cp-btn cpx-b" data-m="' + i + '" data-x="' + j + '">doc</button> <code>' + esc(x.call) + "</code></li>"; }).join("") + "</ul></div>"; }).join("")
          : '<p class="cp-note">No generation has been accepted yet, so the library is still empty. When one is, its helper functions are reviewed, namespaced, signed and mounted read-only for every later generation.</p>') +
        expl("This is E129's only proven recursive mechanism (compressing solved work into reusable parts), applied to real code. Library code is not published; names, signatures, docstrings and a signature chain are.");
      [].forEach.call(out.querySelectorAll("button[data-m]"), function (bt) { bt.addEventListener("click", function () { var x = mods[+bt.dataset.m].exports[+bt.dataset.x]; det.innerHTML = '<p class="cpx-x"><code>' + esc(x.call) + "</code> — " + esc(x.doc || "(no docstring)") + "</p>"; }); });
    }
    e1live(b, d2);
  } };

  M.e2strategy = { t: "Improving the improver", k: "E152 arm LV · the proposer's own strategy evolves", r: function (b) {
    var st = { v: "table" }, c = ctlRow(b), out = h("div"); b.appendChild(out);
    seg(c, "view", [["table", "generation by generation"], ["focus", "current focus weights"]], "table", function (v) { st.v = v; d2(); });
    function d2() {
      var d = E1.dev, A = d && d.arms && d.arms.LV; if (!A) return e1wait(out);
      var lin = A.strategy_lineage || [], S = A.strategy || {};
      if (st.v === "focus") { var F = ["A hypothesis", "B candidates", "C experiment selection", "D resource allocation", "E failure diagnosis", "F memory", "G diversity", "H scheduling", "I regression detection", "J self-audit", "K candidate selection", "L transfer"], w = S.focus_weights || [], mx = Math.max.apply(null, w.concat([1]));
        out.innerHTML = e1lab() + F.map(function (f, i) { return '<div class="cpx-row" style="cursor:default"><span>' + esc(f) + '</span><span class="cpx-bar"><i style="width:' + (100 * (w[i] || 0) / mx) + '%;background:' + C.vi + '"></i></span><span>' + fmt(w[i], 2) + "</span></div>"; }).join("") +
          bigs([[esc(S.style || "—"), "style"], [esc(S.effort || "—"), "effort"], [S.repairs != null ? S.repairs : "—", "repair rounds"], [S.library_emphasis ? "on" : "off", "library emphasis"], [S.memory ? "on" : "off", "memory"]]); return; }
      out.innerHTML = e1lab() + (lin.length ? '<table class="e1tb"><tr><th>gen</th><th>mutation tried</th><th>mean U current S</th><th>mean U mutated S\'</th><th>valid S / S\'</th><th>result</th></tr>' + lin.map(function (x) { return "<tr><td>G" + x.generation + "</td><td>" + esc(x.S_prime.mutated) + "</td><td>" + fmt(x.mean_U_S, 4) + "</td><td>" + fmt(x.mean_U_S_prime, 4) + "</td><td>" + x.valid_S + " / " + x.valid_S_prime + "</td><td>" + (x.adopted ? '<span class="cp-tag g">ADOPTED</span>' : "kept S") + "</td></tr>"; }).join("") + "</table>" : '<p class="cp-note">The first LV generation has not finished yet.</p>') +
        expl("Half of arm LV's proposals come from its current strategy S and half from one mutation S' (focus weights, style, effort, repair rounds, library emphasis or memory use). S' replaces S only when its executable children score a higher mean dense utility on the same problems. The preregistered P3 test asks whether this beats the fixed-strategy arm LF on 400 sealed problems.");
    }
    e1live(b, d2);
  } };

  M.e2repair = { t: "Repair: learning from its own errors", k: "E152 · failing code goes back to the model with the error", r: function (b) {
    var st = { arm: "ALL" }, c = ctlRow(b), out = h("div"); b.appendChild(out);
    seg(c, "arm", e1armopts(), "ALL", function (v) { st.arm = v; d2(); });
    function d2() {
      var xs = e1filter(e1c(), st); if (!xs.length) return e1wait(out);
      var tried = xs.filter(function (x) { return x.repair_attempts > 0; }), rescued = xs.filter(function (x) { return x.repaired; }), failed = xs.filter(function (x) { return x.behaviour_class === "INVALID_AFTER_REPAIR"; });
      out.innerHTML = e1lab() + bigs([[tried.length, "proposals that needed a repair"], [rescued.length, "rescued by repair (then ran)", C.gr], [failed.length, "still invalid after repair", C.rd], [E1.dev.api.repairs || 0, "repair calls to the model"],
        [tried.length ? fmt(100 * rescued.length / tried.length, 0) + "%" : "—", "rescue rate"]]) +
        expl("In E151 about a third of proposals were wasted on syntax and runtime errors. Here each failure (security review, compile error or one-problem sandbox crash) is returned to the model with the exact error, up to the strategy's repair limit. Every repair call is in the signed spend ledger.");
    }
    e1live(b, d2);
  } };

  M.e2arms = { t: "Library vs no library vs evolving improver", k: "E152 arms LF · LV · N, generation by generation", r: function (b) {
    var st = { m: "accepted" }, c = ctlRow(b), out = h("div"); b.appendChild(out);
    seg(c, "metric", [["accepted", "accepted generations"], ["U", "best stage-2 utility"], ["algo", "algorithm changes"]], "accepted", function (v) { st.m = v; d2(); });
    function d2() {
      var d = E1.dev; if (!d || !d.arms) return e1wait(out); var AR = e1arms(), G = e1G();
      out.innerHTML = e1lab() + '<table class="e1tb"><tr><th>arm</th>' + Array.apply(null, Array(G)).map(function (_, i) { return "<th>G" + (i + 1) + "</th>"; }).join("") + "</tr>" + AR.map(function (a) {
        return "<tr><td><b>" + a + "</b></td>" + Array.apply(null, Array(G)).map(function (_, i) { var g = i + 1, lin = (d.arms[a].lineage || []).filter(function (q) { return q.generation === g; })[0], xs = e1c().filter(function (x) { return x.arm === a && x.generation === g; });
          if (!lin && !xs.length) return "<td>…</td>";
          if (st.m === "accepted") return "<td>" + (lin ? (lin.accepted ? '<span class="cp-tag g">accepted</span>' : '<span class="cp-tag r">rejected</span>') : "running") + "</td>";
          if (st.m === "U") { var bst = Math.max.apply(null, xs.map(function (x) { return x.stage2 && x.stage2.mean_U != null ? x.stage2.mean_U : -9; })); return "<td>" + (bst > -9 ? fmt(bst, 4) : "—") + "</td>"; }
          return "<td>" + xs.filter(function (x) { return x.behaviour_class === "ALGORITHM_CHANGE"; }).length + "/" + xs.length + "</td>"; }).join("") + "</tr>"; }).join("") + "</table>" +
        expl("LF and LV build a signed operator library from accepted code; N is the same organism without the library, so LF vs N isolates whether accumulated code compounds (preregistered P2). LV also evolves its own proposal strategy (P3).");
    }
    e1live(b, d2);
  } };


  /* ================= E153 modules: the capability-bearing recursive organism (layouts 49-75) ================= */
  function e3pend(b) { if (!E1.dev) { e1wait(b, "E153 starts automatically when E152 finishes its sealed confirmation; this view fills in from its live development feed."); return true; } return false; }
  M.e3arms = { t: "Six ways to improve itself, compared", k: "E153 · A serial · B parallel · C integrate · D random", r: function (b) {
    var st = { m: "acc" }, c = ctlRow(b), out = h("div"); b.appendChild(out);
    seg(c, "metric", [["acc", "accepted generations"], ["U", "best stage-2 utility"], ["algo", "algorithm changes"], ["int", "integrated candidates"]], "acc", function (v) { st.m = v; d2(); });
    function d2() {
      if (e3pend(out)) return; var d = E1.dev, AR = e1arms(), G = e1G();
      out.innerHTML = e1lab() + '<table class="e1tb"><tr><th>arm</th>' + Array.apply(null, Array(G)).map(function (_, i) { return "<th>G" + (i + 1) + "</th>"; }).join("") + "</tr>" + AR.map(function (a) {
        return "<tr><td><b>" + a + "</b></td>" + Array.apply(null, Array(G)).map(function (_, i) { var g = i + 1, lin = (d.arms[a].lineage || []).filter(function (q) { return q.generation === g; })[0], xs = e1c().filter(function (x) { return x.arm === a && x.generation === g; });
          if (!lin && !xs.length) return "<td>…</td>";
          if (st.m === "acc") return "<td>" + (lin ? (lin.accepted ? '<span class="cp-tag g">accepted</span>' : '<span class="cp-tag r">rejected</span>') : "running") + "</td>";
          if (st.m === "U") { var m = Math.max.apply(null, xs.map(function (x) { return x.stage2 && x.stage2.mean_U != null ? x.stage2.mean_U : -9; })); return "<td>" + (m > -9 ? fmt(m, 4) : "—") + "</td>"; }
          if (st.m === "int") return "<td>" + xs.filter(function (x) { return x.origin === "integrated"; }).length + "</td>";
          return "<td>" + xs.filter(function (x) { return x.behaviour_class === "ALGORITHM_CHANGE"; }).length + "/" + xs.length + "</td>"; }).join("") + "</tr>"; }).join("") + "</table>" +
        expl("Every arm writes 12 candidates per generation with the same model, repair limit, screening and selection budget. A refines one lineage serially, B explores in parallel, Con/Coff integrate the best compatible siblings (with / without memory), D integrates random siblings, Ccur also chooses its own practice curriculum.");
    }
    e1live(b, d2);
  } };
  M.e3integrate = { t: "Does integrating ideas beat picking one?", k: "E153 · integrated descendants vs independent siblings", r: function (b) {
    var st = { arm: "ALL" }, c = ctlRow(b), out = h("div"); b.appendChild(out);
    seg(c, "arm", [["ALL", "all integrating arms"], ["Con", "Con"], ["Coff", "Coff"], ["D", "D (random)"], ["Ccur", "Ccur"]], "ALL", function (v) { st.arm = v; d2(); });
    function d2() {
      if (e3pend(out)) return; var xs = e1c().filter(function (x) { return (st.arm === "ALL" ? ["Con", "Coff", "D", "Ccur"].indexOf(x.arm) >= 0 : x.arm === st.arm) && x.stage1; });
      if (!xs.length) return e1wait(out, "No integrating arm has finished a generation yet.");
      var grp = function (o) { var y = xs.filter(function (x) { return x.origin === o; }); return { n: y.length, U: y.length ? y.reduce(function (s, x) { return s + x.stage1.mean_U; }, 0) / y.length : null, win: y.filter(function (x) { return x.promotion_decision === "ACCEPTED"; }).length, champ: y.filter(function (x) { return x.selection; }).length }; };
      var I = grp("integrated"), N = grp("independent");
      out.innerHTML = e1lab() + bigs([[I.n, "integrated descendants"], [I.U != null ? fmt(I.U, 4) : "—", "their mean stage-1 U", C.vi], [N.U != null ? fmt(N.U, 4) : "—", "independent siblings' mean stage-1 U", C.cy], [I.champ + " / " + N.champ, "chosen as champion: integrated / independent"], [I.win + " / " + N.win, "accepted: integrated / independent", C.gr]]) +
        expl("An integrator call reads several siblings written independently from the same frozen parent, keeps complementary changes and drops conflicting ones. Structural validity is not improvement: only the selection gate and the sealed confirmation (H1) decide.");
    }
    e1live(b, d2);
  } };
  M.e3sim = { t: "Self-improvement memory on vs off", k: "E153 · Con (memory) vs Coff (no memory)", r: function (b0) {
    var sv = { m: "algo" }, sc = ctlRow(b0), b = h("div"); b0.appendChild(b);
    seg(sc, "show", [["algo", "algorithm changes · decisions"], ["U", "best stage-2 utility"]], "algo", function (v) { sv.m = v; dr(); });
    function dr() {
      if (e3pend(b)) return; var d = E1.dev, G = e1G(), row = function (a) { return Array.apply(null, Array(G)).map(function (_, i) { var g = i + 1, xs = e1c().filter(function (x) { return x.arm === a && x.generation === g; }), lin = (d.arms[a] ? d.arms[a].lineage || [] : []).filter(function (q) { return q.generation === g; })[0];
        if (!xs.length) return "<td>…</td>";
        if (sv.m === "U") { var mU = Math.max.apply(null, xs.map(function (x) { return x.stage2 && x.stage2.mean_U != null ? x.stage2.mean_U : -9; })); return "<td>" + (mU > -9 ? fmt(mU, 4) : "—") + "</td>"; }
        return "<td>" + xs.filter(function (x) { return x.behaviour_class === "ALGORITHM_CHANGE"; }).length + "/" + xs.length + " · " + (lin ? (lin.accepted ? "accepted" : "rejected") : "running") + "</td>"; }).join(""); };
      b.innerHTML = e1lab() + '<table class="e1tb"><tr><th>arm</th>' + Array.apply(null, Array(G)).map(function (_, i) { return "<th>G" + (i + 1) + " algo / total · decision</th>"; }).join("") + "</tr><tr><td><b>Con</b> memory ON</td>" + row("Con") + "</tr><tr><td><b>Coff</b> memory OFF</td>" + row("Coff") + "</tr></table>" +
        (E1.snap && E1.snap.hypotheses.H2 ? bigs([[esc(E1.snap.hypotheses.H2.verdict), "sealed H2 (480 problems)"], [E1.snap.hypotheses.H2.mean_dU != null ? fmt(E1.snap.hypotheses.H2.mean_dU, 4) : "—", "mean paired dU"]]) : "") +
        expl("Both arms get identical task information, model, budget and integration; only Con sees its signed memory of earlier attempts (facts, hypotheses, outcomes, failures). The preregistered H2 test decides on 480 sealed problems.");
    }
    e1live(b0, dr);
  } };
  M.e3mech = { t: "From inline change to reusable mechanism", k: "E153 · extraction, equivalence test, library", r: function (b0) {
    var sm = { arm: "ALL" }, mc = ctlRow(b0), b = h("div"); b0.appendChild(b);
    seg(mc, "arm", e1armopts(), "ALL", function (v) { sm.arm = v; dr(); });
    function dr() {
      if (e3pend(b)) return; var d = E1.dev, lin = [].concat.apply([], e1arms().filter(function (a) { return sm.arm === "ALL" || a === sm.arm; }).map(function (a) { return (d.arms[a].lineage || []).filter(function (x) { return x.accepted; }).map(function (x) { return Object.assign({ arm: a }, x); }); }));
      var libs = d.libraries || {}, nmods = Object.keys(libs).reduce(function (n, k) { return n + libs[k].length; }, 0);
      b.innerHTML = e1lab() + bigs([[lin.length, "accepted generations"], [lin.filter(function (x) { return x.mechanism_extraction && x.mechanism_extraction.equivalent; }).length, "mechanisms extracted with exact behaviour equivalence", C.gr], [nmods, "library modules (invocable as oplib.*)", C.vi]]) +
        (lin.length ? lin.map(function (x) { var m = x.mechanism_extraction || {}; return '<div class="cpx-card"><b>' + x.arm + " G" + x.generation + "</b> " + (m.equivalent ? '<span class="cp-tag g">equivalent</span>' : m.attempted ? '<span class="cp-tag r">not equivalent</span>' : '<span class="cp-tag">already modular</span>') + " · " + esc(m.name || "") + (x.library_added && x.library_added.length ? " · library + " + esc(x.library_added.join(", ")) : "") + "</div>"; }).join("") : '<p class="cp-note">No generation accepted yet.</p>') +
        expl("E152's LF1 was a real mechanism but stayed inline, so nothing became reusable. E153 asks the model to refactor every accepted change into documented mech_* functions; the refactor is adopted only if it reproduces the accepted child exactly on the same problems, then the mechanism enters the signed library. Code stays private; names and evidence are public.");
    }
    e1live(b0, dr);
  } };
  M.e3curr = { t: "It chooses what to practise", k: "E153 arm Ccur · self-organized curriculum", r: function (b0) {
    var sg = { g: "ALL" }, gc = ctlRow(b0), b = h("div"); b0.appendChild(b);
    select(gc, "generation", e1genopts(), "ALL", function (v) { sg.g = v; dr(); });
    function dr() {
      if (e3pend(b)) return; var A = E1.dev.arms.Ccur; if (!A) return e1wait(b);
      var cs = (A.curricula || []).filter(function (x) { return sg.g === "ALL" || String(x.generation) === sg.g; });
      b.innerHTML = e1lab() + (cs.length ? '<table class="e1tb"><tr><th>gen</th><th>weakness it identified</th><th>hypothesis</th><th>practice distribution</th></tr>' + cs.map(function (x) { return "<tr><td>G" + x.generation + "</td><td>" + esc(x.weakness || "—") + "</td><td>" + esc(x.hypothesis || "—") + "</td><td>" + esc(JSON.stringify(x.chosen)) + "</td></tr>"; }).join("") + "</table>" : '<p class="cp-note">The curriculum arm has not chosen yet.</p>') +
        expl("From its own diagnostics the organism picks which tasks to practise on (noise, query budget, hypothesis-space size). Hidden evaluation never changes. This is EXPLORATORY (H5): one self-organized arm, compared with the fixed-curriculum arms.");
    }
    e1live(b0, dr);
  } };
  M.e3claims = { t: "Seven different claims, kept separate", k: "E153 claims ladder · never one RSI score", r: function (b0) {
    var sl = { src: "best" }, lc = ctlRow(b0), b = h("div"); b0.appendChild(b);
    seg(lc, "source", [["best", "best available"], ["live", "live development view"], ["sealed", "sealed result only"]], "best", function (v) { sl.src = v; dr(); });
    function dr() {
      var L = sl.src === "live" ? null : (E1.snap && E1.snap.claims_ladder), d = E1.dev;
      if (sl.src === "sealed" && !L) { b.innerHTML = '<p class="cp-note"><span class="cp-tag a">PENDING</span> The sealed E153 result is not published yet.</p>'; return; } var lad = L || { code_generation: !!(d && e1c().length), algorithmic_modification: !!(d && e1c().some(function (x) { return x.behaviour_class === "ALGORITHM_CHANGE"; })), executable_mechanism: "pending", task_level_capability_improvement: "pending sealed confirmation", recursive_improvement: "pending", within_harness_transfer: "pending", cross_domain_transfer: "NOT_TESTED (one harness)", independently_replicated: "pending" };
      b.innerHTML = (L ? "" : e1lab()) + Object.keys(lad).map(function (k) { var v = lad[k]; return '<div class="cpx-row" style="cursor:default"><span>' + esc(k.replace(/_/g, " ")) + '</span><span>' + (v === true ? '<span class="cp-tag g">YES</span>' : v === false ? '<span class="cp-tag r">NO</span>' : '<span class="cp-tag a">' + esc(String(v)) + "</span>") + "</span><span></span></div>"; }).join("") +
        expl("Code generation, algorithmic modification, executable mechanism, task-level capability improvement, recursive improvement, transfer and independent replication are different scientific claims. Each is shown separately from the evidence. AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL.");
    }
    e1live(b0, dr);
  } };


  /* raw evidence data explorer: every record in the public feeds, searchable, sortable, exportable */
  M.e9data = { t: "Immerse yourself in the raw evidence", k: "every public record · search · sort · inspect · export", r: function (b) {
    var st = { study: E1.cur || "main", ds: "candidates", q: "", sort: null, desc: true, sel: null }, c = ctlRow(b), out = h("div"), det = h("div", "cpx-det"); b.appendChild(out); b.appendChild(det);
    var STUDIES = [["main", "E151 main"], ["x", "E151-X Sonnet"], ["e152", "E152"], ["e153", "E153"]];
    select(c, "study", STUDIES, st.study, function (v) { st.study = v; st.sel = null; d2(); });
    select(c, "dataset", [["candidates", "code proposals"], ["lineage", "generation decisions"], ["parents", "parent baselines"], ["spend", "spend by arm-generation"], ["libraries", "operator libraries"], ["curricula", "self-chosen curricula"], ["hypotheses", "sealed hypotheses"]], st.ds, function (v) { st.ds = v; st.sort = null; st.sel = null; d2(); });
    var qi = h("input", "cpx-q"); qi.type = "search"; qi.placeholder = "search any field"; qi.addEventListener("input", function () { st.q = qi.value.toLowerCase(); d2(); }); c.appendChild(qi);
    btn(c, "Download CSV", function () { dl("csv"); }); btn(c, "Download JSON", function () { dl("json"); });
    function data() {
      var D = (E1.data[st.study] || {}).dev, S = (E1.data[st.study] || {}).snap; if (!D && st.ds !== "hypotheses") return [];
      if (st.ds === "candidates") return (D.candidates || []).map(function (x) { return { id: x.id, arm: x.arm, gen: x.generation, origin: x.origin || x.strategy || "", focus: x.focus || "", class: x.behaviour_class, decision: x.promotion_decision, lines: x.diff_lines,
        stage1_U: x.stage1 && x.stage1.mean_U, stage1_disc: x.stage1 && x.stage1.discoveries, stage2_U: x.stage2 && x.stage2.mean_U, sel_dU: x.selection && x.selection.mean_dU, sel_p: x.selection && (x.selection.p_dense != null ? x.selection.p_dense : x.selection.p_a_better), repaired: x.repaired || false, p_pred: x.predicted_success_probability, _raw: x }; });
      if (st.ds === "lineage") return [].concat.apply([], Object.keys(D.arms || {}).map(function (a) { return (D.arms[a].lineage || []).map(function (x) { var s = x.selection || {}; return { arm: a, gen: x.generation, parent: x.parent_id, accepted: x.accepted, champion: x.champion || "", dU: s.mean_dU, p: s.p_dense != null ? s.p_dense : s.p_a_better, child_only: s.a_only, parent_only: s.b_only, fp_child: s.fp_a, fp_parent: s.fp_b, retention: s.retention, _raw: x }; }); }));
      if (st.ds === "parents") return Object.keys(D.parent_baselines || {}).map(function (k) { var x = D.parent_baselines[k]; return { arm_gen: k, dev: x.development[0] + "/" + x.development[1], selection: x.selection[0] + "/" + x.selection[1], _raw: x }; });
      if (st.ds === "spend") return Object.keys((D.api || {}).by_generation || {}).map(function (k) { return { arm_gen: k, calls: D.api.by_generation[k][0], usd: D.api.by_generation[k][1], _raw: D.api.by_generation[k] }; });
      if (st.ds === "libraries") return [].concat.apply([], Object.keys(D.libraries || {}).map(function (a) { return D.libraries[a].map(function (m) { return { arm: a, module: m.module, gen: m.generation, exports: m.exports.length, calls: m.exports.map(function (x) { return x.call; }).join(" "), _raw: m }; }); }));
      if (st.ds === "curricula") return [].concat.apply([], Object.keys(D.arms || {}).map(function (a) { return (D.arms[a].curricula || []).map(function (x) { return { arm: a, gen: x.generation, weakness: x.weakness, hypothesis: x.hypothesis, chosen: JSON.stringify(x.chosen), _raw: x }; }); }));
      if (st.ds === "hypotheses") return S ? Object.keys(S.hypotheses).map(function (k) { var x = S.hypotheses[k]; return { id: k, verdict: x.verdict, dU: x.mean_dU, p: x.p_dense, holm: x.holm_p, why: x.why || "", _raw: x }; }) : [];
      return [];
    }
    function rows() { var xs = data().filter(function (r) { return !st.q || JSON.stringify(r._raw).toLowerCase().indexOf(st.q) >= 0; });
      if (st.sort) xs.sort(function (a, z) { var x = a[st.sort], y = z[st.sort]; if (x == null) return 1; if (y == null) return -1; return (x > y ? 1 : x < y ? -1 : 0) * (st.desc ? -1 : 1); }); return xs; }
    function dl(kind) { var xs = rows(), blob; if (kind === "json") blob = new Blob([JSON.stringify(xs.map(function (r) { return r._raw; }), null, 1)], { type: "application/json" });
      else { var cols = xs.length ? Object.keys(xs[0]).filter(function (k) { return k !== "_raw"; }) : []; blob = new Blob([[cols.join(",")].concat(xs.map(function (r) { return cols.map(function (k) { return JSON.stringify(r[k] == null ? "" : r[k]); }).join(","); })).join("\n")], { type: "text/csv" }); }
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "cain42-" + st.study + "-" + st.ds + "." + kind; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); }
    function d2() {
      var xs = rows(); if (!xs.length) { out.innerHTML = '<p class="cp-note">No records for this study/dataset yet (studies publish their feeds as they run).</p>'; det.innerHTML = ""; return; }
      var cols = Object.keys(xs[0]).filter(function (k) { return k !== "_raw"; });
      out.innerHTML = '<p class="cpx-x">' + xs.length + " records</p><div style=\"overflow:auto;max-height:340px\"><table class=\"e1tb\"><tr>" + cols.map(function (k) { return '<th><button type="button" class="cpx-chip on" data-k="' + k + '">' + esc(k) + (st.sort === k ? (st.desc ? " ▼" : " ▲") : "") + "</button></th>"; }).join("") + "</tr>" +
        xs.slice(0, 400).map(function (r, i) { return '<tr data-i="' + i + '" style="cursor:pointer">' + cols.map(function (k) { var v = r[k]; return "<td>" + esc(typeof v === "number" ? (Math.abs(v) < 1 && v !== 0 ? v.toPrecision(3) : v) : v === true ? "yes" : v === false ? "no" : v) + "</td>"; }).join("") + "</tr>"; }).join("") + "</table></div>";
      [].forEach.call(out.querySelectorAll("button[data-k]"), function (bt) { bt.addEventListener("click", function () { st.desc = st.sort === bt.dataset.k ? !st.desc : true; st.sort = bt.dataset.k; d2(); }); });
      [].forEach.call(out.querySelectorAll("tr[data-i]"), function (tr) { tr.addEventListener("click", function () { det.innerHTML = '<pre class="cpx-pre">' + esc(JSON.stringify(xs[+tr.dataset.i]._raw, null, 1)) + "</pre>"; }); });
    }
    e1live(b, d2);
  } };


  /* ================= E154 modules: Claude-powered research workforce (layouts 76-120) ================= */
  var E4 = { s: null, led: null, at: 0 };
  function e4load() {
    return get("/e154-snapshot.json").then(function (d) { E4.s = d; E4.at = Date.now();
      var n = ((d.bundle && d.bundle.clawx) || "").replace(/\/$/, "").split("/").pop() || "e154-claude-research-phase1-2026-11-23", tries = ["/proof/bundle/" + n + "/E154_API_REQUEST_LEDGER.jsonl", "/evidence/" + n + "/E154_API_REQUEST_LEDGER.jsonl"];
      function nx(i) { if (i >= tries.length) return; return fetch(tries[i] + "?t=" + Date.now()).then(function (r) { if (!r.ok) throw 0; return r.text(); })
        .then(function (t) { E4.led = t.split("\n").filter(Boolean).map(function (l) { return JSON.parse(l); }).filter(function (x) { return x.event === "settle"; }); }).catch(function () { return nx(i + 1); }); }
      return nx(0); }).catch(function () {});
  }
  function e4live(b, draw) { var w = function () { if (!E4.s) { b.innerHTML = '<p class="cp-note">Loading the signed E154 snapshot…</p>'; e4load().then(draw); } else draw(); }; w(); liveHooks.push(function () { draw(); }); }
  function e4tag() { return '<span class="cp-tag v">E154 · Claude research workforce · Phase 1</span> '; }
  function e4link(u, t) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(t || u) + "</a>"; }
  M.e4spend = { t: "Every cent of Claude, accounted for", k: "E154 · hard ceiling · token-level ledger", r: function (b0) {
    var st = { v: "money" }, c = ctlRow(b0), b = h("div"); b0.appendChild(b);
    seg(c, "view", [["money", "spend"], ["tokens", "tokens"], ["roles", "by role"]], "money", function (v) { st.v = v; dr(); });
    function dr() { var a = E4.s.api; if (st.v === "money") b.innerHTML = e4tag() + bigs([["$" + fmt(a.usd, 4), "spent (estimate)", C.gr], ["$" + fmt(a.budget_usd, 2), "hard ceiling"], [fmt(a.requests), "real API requests"], [fmt(a.tokens.web_search_requests), "web searches"], ["$" + fmt(a.key_balance_owner_reported_usd, 2), "key balance (owner-reported, shared)"]]) +
        '<div class="cpx-bar"><i style="width:' + Math.min(100, 100 * a.usd / a.budget_usd).toFixed(1) + '%"></i></div>';
      else if (st.v === "tokens") b.innerHTML = e4tag() + bigs(Object.keys(a.tokens).map(function (k) { return [fmt(a.tokens[k]), k.replace(/_/g, " ")]; }));
      else b.innerHTML = e4tag() + '<table class="e1tb"><tr><th>role</th><th>requests</th><th>USD</th></tr>' + Object.keys(a.by_role).map(function (k) { return "<tr><td>" + esc(k) + "</td><td>" + a.by_role[k][0] + "</td><td>$" + fmt(a.by_role[k][1], 4) + "</td></tr>"; }).join("") + "</table>";
      b.innerHTML += expl("Before every call the client reserves its worst-case cost and refuses if the ceiling would be crossed. Costs are token counts × published list prices, not provider billing. Model: " + esc(a.models.join(", ")) + "."); }
    e4live(b, dr);
  } };
  M.e4lit = { t: "The literature Claude actually found", k: "E154 · web search · every source fetched and checked", r: function (b0) {
    var st = { kind: "ALL", q: "", sel: null }, c = ctlRow(b0), b = h("div"), det = h("div", "cpx-det"); b0.appendChild(b); b0.appendChild(det);
    seg(c, "kind", [["ALL", "all"], ["preprint", "preprints"], ["peer_reviewed", "peer-reviewed"], ["company_announcement", "lab/company"], ["independent_evaluation", "independent"], ["commentary", "commentary"], ["unverified", "repos"]], "ALL", function (v) { st.kind = v; dr(); });
    var qi = h("input", "cpx-q"); qi.type = "search"; qi.placeholder = "search titles"; qi.addEventListener("input", function () { st.q = qi.value.toLowerCase(); dr(); }); c.appendChild(qi);
    function dr() { var ws = E4.s.literature.works.filter(function (w) { return (st.kind === "ALL" || w.kind === st.kind) && (!st.q || (w.title + w.topic).toLowerCase().indexOf(st.q) >= 0); });
      b.innerHTML = e4tag() + '<p class="cpx-x">' + ws.length + " of " + E4.s.literature.verified + " verified works</p>" + ws.map(function (w, i) { return '<div class="cpx-row" data-i="' + i + '"><span>' + esc(w.title) + '</span><span class="cp-tag">' + esc(w.kind) + "</span><span>" + esc(w.date || "") + "</span></div>"; }).join("");
      [].forEach.call(b.querySelectorAll(".cpx-row"), function (r) { r.addEventListener("click", function () { var w = ws[+r.dataset.i]; det.innerHTML = '<div class="cpx-card"><b>' + esc(w.title) + "</b><br>" + e4link(w.url) + "<p><b>Relevance to CAIN:</b> " + esc(w.relevance_to_cain) + "</p><p><b>Candidate experiment:</b> " + esc(w.candidate_experiment) + '</p><p class="cpx-x">Source check: ' + esc(w.verification) + " · topic: " + esc(w.topic) + "</p></div>"; }); }); }
    e4live(b, dr);
  } };
  M.e4src = { t: "How citations were checked", k: "E154 · source verification rule", r: function (b0) {
    var st = { t: "ALL" }, c = ctlRow(b0), b = h("div"); b0.appendChild(b);
    seg(c, "show", [["ALL", "summary"], ["MISS", "topics with nothing verified"]], "ALL", function (v) { st.t = v; dr(); });
    function dr() { var L = E4.s.literature;
      b.innerHTML = e4tag() + (st.t === "ALL" ? bigs([[L.checked, "citations proposed"], [L.verified, "passed verification", C.gr], [L.checked - L.verified, "rejected", C.pk], [L.topics_without_verified_work.length, "topics with no verified work"]]) + Object.keys(L.by_status).map(function (k) { return '<span class="cp-tag">' + esc(k) + " " + L.by_status[k] + "</span> "; }).join("")
        : L.topics_without_verified_work.map(function (t) { return '<div class="cpx-card">' + esc(t) + "</div>"; }).join("")) +
        expl("A citation counts only if its URL was in the results the API's own web search returned AND an independent fetch of that page succeeds with the title on it. Topics where nothing qualified are listed, not filled in."); }
    e4live(b, dr);
  } };
  M.e4bottle = { t: "What the Research Director thinks is blocking CAIN", k: "E154 · Claude reads the audited evidence", r: function (b0) {
    var st = { i: 0 }, c = ctlRow(b0), b = h("div"); b0.appendChild(b);
    function dr() { var B = E4.s.bottlenecks; if (!c.firstChild) seg(c, "rank", B.map(function (x, i) { return [String(i), "#" + x.rank]; }), "0", function (v) { st.i = +v; dr(); });
      var x = B[st.i]; b.innerHTML = e4tag() + '<div class="cpx-card"><b>#' + x.rank + " " + esc(x.bottleneck) + "</b><p><b>Testable prediction:</b> " + esc(x.testable_prediction) + "</p></div>" + B.map(function (y) { return '<div class="cpx-row' + (y === x ? " on" : "") + '"><span>#' + y.rank + "</span><span>" + esc(y.bottleneck.slice(0, 110)) + "</span><span></span></div>"; }).join("") +
        expl("Model-generated hypotheses about CAIN's own weaknesses, from the signed audit of E145–E153. They are hypotheses, not findings."); }
    e4live(b, dr);
  } };
  M.e4dirs = { t: "Competing research directions, ranked", k: "E154 · Director proposes · reviewer challenges", r: function (b0) {
    var st = { sort: "priority", sel: null }, c = ctlRow(b0), b = h("div"), det = h("div", "cpx-det"); b0.appendChild(b); b0.appendChild(det);
    seg(c, "sort", [["priority", "priority"], ["cost_estimate_usd", "cost"], ["confidence", "confidence"]], "priority", function (v) { st.sort = v; dr(); });
    function dr() { var R = {}; E4.s.review.reviews.forEach(function (r) { R[r.id] = r; }); var D = E4.s.directions.slice().sort(function (a, z) { return st.sort === "confidence" ? z.confidence - a.confidence : a[st.sort] - z[st.sort]; });
      b.innerHTML = e4tag() + '<table class="e1tb"><tr><th>#</th><th>question</th><th>$</th><th>conf.</th><th>review</th></tr>' + D.map(function (x, i) { var v = (R[x.id] || {}).verdict; return '<tr data-i="' + i + '" style="cursor:pointer"><td>' + x.priority + "</td><td>" + esc(x.question) + "</td><td>" + fmt(x.cost_estimate_usd, 2) + "</td><td>" + fmt(x.confidence, 2) + '</td><td><span class="cp-tag ' + (v === "PROCEED" ? "g" : v === "REJECT" ? "r" : "a") + '">' + esc(v) + "</span></td></tr>"; }).join("") + "</table>";
      [].forEach.call(b.querySelectorAll("tr[data-i]"), function (tr) { tr.addEventListener("click", function () { var x = D[+tr.dataset.i], r = R[x.id] || {}; det.innerHTML = '<div class="cpx-card"><b>' + esc(x.id) + " · " + esc(x.question) + "</b><p><b>Prediction:</b> " + esc(x.prediction) + "</p><p><b>Design:</b> " + esc(x.design) + "</p><p><b>Evaluation:</b> " + esc(x.evaluation_criteria) + "</p><p><b>Reviewer's strongest objection:</b> " + esc(r.strongest_objection) + "</p><p><b>Leakage risk:</b> " + esc(r.leakage_risk) + "</p><p><b>Statistics:</b> " + esc(r.statistical_concern) + "</p></div>"; }); }); }
    e4live(b, dr);
  } };
  M.e4review = { t: "The adversarial reviewer's verdicts", k: "E154 · every direction challenged", r: function (b0) {
    var st = { f: "ALL" }, c = ctlRow(b0), b = h("div"); b0.appendChild(b);
    seg(c, "verdict", [["ALL", "all"], ["PROCEED", "proceed"], ["REVISE", "revise"], ["REJECT", "reject"]], "ALL", function (v) { st.f = v; dr(); });
    function dr() { var v = E4.s.review.verdicts, rs = E4.s.review.reviews.filter(function (r) { return st.f === "ALL" || r.verdict === st.f; });
      b.innerHTML = e4tag() + bigs([[v.PROCEED, "proceed", C.gr], [v.REVISE, "revise", C.am], [v.REJECT, "reject", C.pk]]) + rs.map(function (r) { return '<div class="cpx-card"><b>' + esc(r.id) + '</b> <span class="cp-tag">' + esc(r.verdict) + "</span><br>" + esc(r.strongest_objection) + '<p class="cpx-x">Alternative explanation: ' + esc(r.alternative_explanation) + "</p></div>"; }).join("") || '<p class="cp-note">None.</p>';
      b.innerHTML += expl("The reviewer is the same model family in a different role, so this is a structured challenge, not independent verification."); }
    e4live(b, dr);
  } };
  M.e4audit = { t: "Numbers the Director cited that the evidence doesn't contain", k: "E154 · deterministic evidence auditor", r: function (b0) {
    var st = { f: "bad" }, c = ctlRow(b0), b = h("div"); b0.appendChild(b);
    seg(c, "show", [["bad", "unsupported"], ["all", "summary"]], "bad", function (v) { st.f = v; dr(); });
    function dr() { var A = E4.s.evidence_audit;
      b.innerHTML = e4tag() + bigs([[A.checked, "numbers checked"], [A.checked - A.unsupported, "found in evidence", C.gr], [A.unsupported, "not in evidence", C.pk]]) +
        (st.f === "bad" ? A.unsupported_numbers.map(function (x) { return '<span class="cp-tag r">' + esc(x.number) + "</span> <small>" + esc(x.source) + "</small><br>"; }).join("") : "") +
        expl("No model is involved here: every decimal, percentage or 3+-digit number in Claude's research output is looked up verbatim in the audited evidence and the verified literature. Unsupported numbers are published, not hidden."); }
    e4live(b, dr);
  } };
  M.e4gates = { t: "E154 gates, honestly scored", k: "E154 · G01–G30 · PASS / PARTIAL / BLOCKED", r: function (b0) {
    var st = { f: "ALL" }, c = ctlRow(b0), b = h("div"); b0.appendChild(b);
    seg(c, "status", [["ALL", "all"], ["PASS", "pass"], ["PARTIAL", "partial"], ["BLOCKED", "blocked"], ["PENDING", "pending"], ["NOT_APPLICABLE", "n/a"]], "ALL", function (v) { st.f = v; dr(); });
    function dr() { var G = E4.s.gates, ks = Object.keys(G).filter(function (k) { return st.f === "ALL" || G[k] === st.f; }), cnt = {};
      Object.keys(G).forEach(function (k) { cnt[G[k]] = (cnt[G[k]] || 0) + 1; });
      b.innerHTML = e4tag() + Object.keys(cnt).map(function (k) { return '<span class="cp-tag">' + esc(k) + " " + cnt[k] + "</span> "; }).join("") + ks.map(function (k) { return '<div class="cpx-row"><span>' + esc(k) + '</span><span class="cp-tag ' + (G[k] === "PASS" ? "g" : G[k] === "BLOCKED" ? "r" : "a") + '">' + esc(G[k]) + "</span><span></span></div>"; }).join("") +
        expl("Phase 1 only: algorithm candidates, memory comparison and generalization are BLOCKED until compute frees after E152/E153."); }
    e4live(b, dr);
  } };
  M.e4gaps = { t: "Research gaps: literature vs CAIN", k: "E154 · where the field is and where CAIN is", r: function (b0) {
    var st = { i: 0 }, c = ctlRow(b0), b = h("div"); b0.appendChild(b);
    function dr() { var G = E4.s.gaps; if (!G.length) { b.innerHTML = '<p class="cp-note">No gaps recorded.</p>'; return; } if (!c.firstChild) select(c, "gap", G.map(function (g, i) { return [String(i), g.gap.slice(0, 60)]; }), "0", function (v) { st.i = +v; dr(); });
      var g = G[st.i]; b.innerHTML = e4tag() + '<div class="cpx-card"><b>' + esc(g.gap) + "</b><p><b>Literature:</b> " + esc(g.literature_basis) + "</p><p><b>CAIN evidence:</b> " + esc(g.cain_evidence) + "</p></div>"; }
    e4live(b, dr);
  } };
  M.e4ledger = { t: "Every real Claude request", k: "E154 · signed request ledger · sortable", r: function (b0) {
    var st = { sort: "ts", role: "ALL" }, c = ctlRow(b0), b = h("div"); b0.appendChild(b);
    seg(c, "sort", [["ts", "time"], ["usd", "cost"], ["out", "output tokens"]], "ts", function (v) { st.sort = v; dr(); });
    function dr() { if (!E4.led) { b.innerHTML = e4tag() + '<p class="cp-note">Loading the request ledger from the signed bundle…</p>'; return; }
      var L = E4.led.slice().sort(function (a, z) { return st.sort === "usd" ? z.usd - a.usd : st.sort === "out" ? (z.usage || {}).output - (a.usage || {}).output : (a.ts > z.ts ? 1 : -1); });
      b.innerHTML = e4tag() + '<div style="overflow:auto;max-height:340px"><table class="e1tb"><tr><th>time</th><th>role</th><th>task</th><th>model</th><th>in/out</th><th>searches</th><th>USD</th><th>status</th></tr>' + L.map(function (x) { var u = x.usage || {}; return "<tr><td>" + esc((x.ts || "").slice(11, 19)) + "</td><td>" + esc(x.role) + "</td><td>" + esc(String(x.task).slice(0, 40)) + "</td><td>" + esc(x.model || "") + "</td><td>" + fmt(u.input) + "/" + fmt(u.output) + "</td><td>" + fmt(u.web_search_requests) + "</td><td>$" + fmt(x.usd, 4) + "</td><td>" + esc(x.status) + "</td></tr>"; }).join("") + "</table></div>" +
        expl("Request ids, token counts, estimated cost and the SHA-256 of each response. No prompts and no credentials are published."); }
    e4live(b, function () { if (!E4.led) e4load().then(dr); dr(); });
  } };
  M.e4claims = { t: "What E154 shows, and what it does not", k: "E154 · levels of evidence kept apart", r: function (b0) {
    var st = { f: "all" }, c = ctlRow(b0), b = h("div"); b0.appendChild(b);
    seg(c, "level", [["all", "all levels"], ["yes", "shown"], ["no", "not shown"]], "all", function (v) { st.f = v; dr(); });
    function dr() { var a = E4.s.api, rows = [["Model-assisted research (real Claude calls)", a.ok + " OK requests, $" + fmt(a.usd, 4), true], ["Verified literature grounding", E4.s.literature.verified + " sources", true],
        ["Model-selected research directions", E4.s.directions.length + " directions, all challenged", true], ["Autonomous goal formation", "no: objectives were set by humans", false],
        ["Source-code modification (E154)", "not yet: Phase 2", false], ["Measured capability improvement", "not shown", false], ["Recursive improvement", "not shown", false], ["Cross-domain transfer", "not tested", false], ["Independent replication", "not done", false]];
      b.innerHTML = e4tag() + rows.filter(function (r) { return st.f === "all" || (st.f === "yes") === r[2]; }).map(function (r) { return '<div class="cpx-row"><span>' + esc(r[0]) + "</span><span>" + (r[2] ? '<span class="cp-tag g">SHOWN</span>' : '<span class="cp-tag r">NOT SHOWN</span>') + "</span><span><small>" + esc(r[1]) + "</small></span></div>"; }).join("") +
        expl("AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL. Using Claude as a research instrument is not evidence that CAIN-42 improved itself."); }
    e4live(b, dr);
  } };


  M.e4hyp = { t: "Hypotheses from seven research roles", k: "E154 · AGI scientist · RSI scientist · memory · engineer", r: function (b0) {
    var st = { role: "rsi_scientist", i: 0 }, c = ctlRow(b0), b = h("div"); b0.appendChild(b);
    seg(c, "role", [["agi_scientist", "AGI scientist"], ["rsi_scientist", "RSI scientist"], ["memory_researcher", "memory"], ["algorithm_engineer", "engineer"]], "rsi_scientist", function (v) { st.role = v; dr(); });
    function dr() { var H = (E4.s.hypotheses || {})[st.role] || [];
      b.innerHTML = e4tag() + (H.length ? H.map(function (x) { return '<div class="cpx-card"><b>' + esc(x.id) + " · " + esc(x.hypothesis) + "</b><p><b>Falsifiable test:</b> " + esc(x.falsifiable_test) + "</p><p><b>Predicted effect:</b> " + esc(x.predicted_effect) + '</p><p class="cpx-x">Risk of self-deception: ' + esc(x.risk_of_self_deception) + "</p></div>"; }).join("") : '<p class="cp-note">No hypotheses from this role.</p>') +
        expl("Model-generated research hypotheses (claude-haiku-5-5 in different roles). Hypotheses, not findings; same model family, so not independent opinions."); }
    e4live(b, dr);
  } };
  M.e4fc = { t: "Claude's sealed forecasts, scored when results land", k: "E154 · calibration of research judgment · Brier score", r: function (b0) {
    var st = { v: "board" }, c = ctlRow(b0), b = h("div"); b0.appendChild(b);
    seg(c, "view", [["board", "forecast board"], ["why", "reasoning"]], "board", function (v) { st.v = v; dr(); });
    if (!E4.fs) get("/e154-forecast-scores.json").then(function (d) { E4.fs = d; if (E4.s) dr(); }).catch(function () {});
    function dr() { var F = E4.s.forecasts; if (!F) { b.innerHTML = '<p class="cp-note">No forecasts.</p>'; return; } var O = (E4.fs && E4.fs.forecasts_sha256 === F.forecasts_sha256 ? E4.fs.outcomes : F.outcomes) || {}, sc = [];
      var rows = F.forecasts.map(function (f) { var o = O[f.id]; if (o === true || o === false) sc.push(Math.pow(f.probability - (o ? 1 : 0), 2));
        return '<div class="cpx-row"><span>' + esc(f.id) + " " + esc(f.question) + '</span><span><div class="cpx-bar" style="width:90px"><i style="width:' + (100 * f.probability).toFixed(0) + '%"></i></div>' + fmt(100 * f.probability) + "%</span><span>" + (o === true ? '<span class="cp-tag g">happened</span>' : o === false ? '<span class="cp-tag r">did not</span>' : '<span class="cp-tag a">pending</span>') + "</span></div>" +
          (st.v === "why" ? '<p class="cpx-x">' + esc(f.reasoning) + "</p>" : ""); }).join("");
      b.innerHTML = e4tag() + bigs([[F.forecasts.length, "forecasts sealed"], [Object.keys(O).length, "resolved"], [sc.length ? fmt(sc.reduce(function (a, x) { return a + x; }, 0) / sc.length, 3) : "—", "Brier score (lower is better)", C.cy]]) + rows +
        expl("Recorded " + esc(F.sealed_at) + " before any of these outcomes existed (SHA-256 " + esc(F.forecasts_sha256.slice(0, 16)) + "…). Never re-asked. A good research director should be calibrated; this measures it."); }
    e4live(b, dr);
  } };

  /* ================= E155: the Superorganism Test ================= */
  var E5 = { p: null, d: null };
  function e5load() { return Promise.all([get("/e155-prereg.json").then(function (x) { E5.p = x; }).catch(function () {}), get("/e155-dev.json").then(function (x) { E5.d = x; }).catch(function () {})]); }
  function e5live(b, draw) { var w = function () { if (!E5.p) { b.innerHTML = '<p class="cp-note">Loading the E155 preregistration record…</p>'; e5load().then(draw); } else draw(); }; w(); liveHooks.push(function () { e5load().then(draw); }); }
  M.e5so = { t: "The Superorganism Test", k: "E155 · colonies vs single researchers · two domains · rule fixed before data", r: function (b0) {
    var st = { v: "design" }, c = ctlRow(b0), b = h("div"); b0.appendChild(b);
    seg(c, "view", [["design", "design"], ["rule", "name rule"], ["calib", "new domain calibration"], ["live", "live development"]], "design", function (v) { st.v = v; dr(); });
    function dr() { var P = E5.p, out = '<span class="cp-tag v">E155 · ' + (E5.d ? "DEVELOPMENT RUNNING" : "PREREGISTERED, NOT STARTED") + '</span> ';
      if (st.v === "design") out += '<p><b>' + esc(P.question) + "</b></p>" + Object.keys(P.arms).map(function (k) { return '<div class="cpx-row"><span><b>' + esc(k) + "</b></span><span>" + esc(P.arms[k]) + "</span><span></span></div>"; }).join("") + expl(esc(P.compute_matching));
      else if (st.v === "rule") out += Object.keys(P.decisive_hypotheses).map(function (k) { return '<div class="cpx-card"><b>' + esc(k) + "</b> " + esc(P.decisive_hypotheses[k]) + "</div>"; }).join("") + '<div class="cpx-card" style="border-color:#fde68a"><b>NAME RULE.</b> ' + esc(P.name_rule.superorganism) + "<br>" + esc(P.name_rule.otherwise) + '<p class="cpx-x">' + esc(P.name_rule.binding) + " · preregistration " + esc(P.preregistration_hash.slice(0, 16)) + "…</p></div>" + '<div class="cpx-card"><b>AMENDMENT 1 (before any E155 data).</b> Every decisive contrast and replication must also show a higher hidden gain with the budget term removed, and at least as many discoveries. Spending less cannot earn the name. <a href="/e155-amendment-1.json">record</a></div>';
      else if (st.v === "calib") { var R = P.calibration.results; out += '<table class="e1tb"><tr><th>family</th><th>problems</th><th>discoveries</th><th>false promotions</th><th>mean U</th><th>s/run</th><th>MCPGate</th></tr>' + Object.keys(R).map(function (k) { var x = R[k]; return "<tr><td>" + esc(k) + "</td><td>" + x.n + "</td><td>" + x.discoveries + "</td><td>" + x.false_promotions + "</td><td>" + fmt(x.mean_U, 4) + "</td><td>" + fmt(x.wall_per_run, 1) + "</td><td>" + esc(x.mcpgate.join(",")) + "</td></tr>"; }).join("") + "</table>" + expl(esc(P.calibration.what) + ". opt, opt_multi and opt_wide are the new domain; bool is the original."); }
      else { var D = E5.d; if (!D) out += '<p class="cp-note">Development starts automatically when E152 finishes its sealed confirmation. This view fills in from /e155-dev.json (every 2 min).</p>';
        else out += '<table class="e1tb"><tr><th>lineage</th><th>generations</th><th>accepted</th><th>exchange candidates</th><th>parent</th></tr>' + Object.keys(D.arms).map(function (a) { var A = D.arms[a], L = A.lineage || [], xs = (D.candidates || []).filter(function (x) { return x.arm === a && x.origin === "exchange"; });
          return "<tr><td><b>" + esc(a) + "</b></td><td>" + (A.generation_done || 0) + "</td><td>" + L.filter(function (x) { return x.accepted; }).length + "</td><td>" + xs.length + (xs.some(function (x) { return x.promotion_decision === "ACCEPTED"; }) ? " (accepted)" : "") + "</td><td>" + esc(A.parent_id) + "</td></tr>"; }).join("") + "</table>"; }
      b.innerHTML = out + expl('AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL. <a href="' + esc(P.bundle.clawx) + '" target="_blank" rel="noopener">signed preregistration record</a>'); }
    e5live(b, dr);
  } };

  /* ---------------- layouts (one per visit, rotating) ---------------- */
  // Every layout leads with an interactive module and carries the established-RSI module, opened on a different result.
  var LAYOUTS = [
    ["Capability map", C.am, [["capabilities", 12, 1], ["evolutions", 12], ["verify", 6]]],
    ["All evolutions, live (300s + 400s)", C.cy, [["evolutions", 12, 1], ["seals", 12], ["verify", 6], ["explore", 12]]],
    ["Seal progression, 300s → 400s", C.gr, [["seals", 12, 1], ["evolutions", 12], ["bundles", 7], ["verify", 5]]],
    ["Organism first", C.cy, [["organism", 7, 1], ["famx", 5], ["proof", 12, 0, "E149"], ["stream", 4], ["rsi", 8], ["forest", 7], ["rsi141", 5], ["throughput", 8], ["replic", 4], ["verify", 5], ["views", 7], ["checks", 8], ["claims", 4], ["explore", 12]]],
    ["Self-improvement first", C.vi, [["proof", 12, 1, "E149"], ["scrub", 7], ["rsi141", 5], ["blocks", 7], ["lineage", 5], ["lineagex", 6], ["cands", 6], ["rsi", 6], ["spot", 6], ["verify", 6], ["explore", 6]]],
    ["Verify it yourself", C.gr, [["verify", 5, 1], ["blocks", 7], ["proof", 12, 0, "E148"], ["bundles", 7], ["chain", 5], ["checks", 8], ["claims", 4], ["rsi", 6], ["organism", 6], ["explore", 12]]],
    ["23 research families", C.am, [["alpha", 7, 1], ["forest", 5], ["proof", 12, 0, "E129"], ["famx", 7], ["replic", 5], ["organism", 8], ["spot", 4], ["throughput", 12]]],
    ["Live research stream", C.pk, [["chain", 7, 1], ["stream", 5], ["proof", 12, 0, "E135"], ["organism", 7], ["cands", 5], ["throughput", 12], ["vitals", 6], ["famx", 6]]],
    ["Evidence spotlight", C.cy, [["proof", 8, 1, "E95"], ["spot", 4], ["scrub", 7], ["replic", 5], ["rsi", 6], ["blocks", 6], ["views", 6], ["verify", 6], ["explore", 12]]],
    ["Lineages of improvement", C.vi, [["lineagex", 7, 1], ["lineage", 5], ["proof", 12, 0, "E148"], ["scrub", 6], ["cands", 6], ["rsi141", 5], ["blocks", 7], ["bundles", 12]]],
    ["The evidence registry", C.gr, [["registry", 6, 1], ["chain", 6], ["proof", 12, 0, "E149"], ["claims", 4], ["checks", 8], ["verify", 5], ["explore", 12], ["views", 12]]],
    ["Interrogate the families", C.am, [["famx", 7, 1], ["stream", 5], ["proof", 12, 0, "E129"], ["alpha", 6], ["forest", 6], ["organism", 8], ["replic", 4], ["throughput", 12]]],
    ["Move the significance threshold", C.gr, [["alpha", 7, 1], ["forest", 5], ["blocks", 7], ["proof", 5, 0, "E148"], ["famx", 6], ["replic", 6], ["verify", 6], ["claims", 6]]],
    ["Re-run the E148 test", C.vi, [["blocks", 8, 1], ["lineage", 4], ["proof", 12, 0, "E148"], ["lineagex", 7], ["rsi141", 5], ["alpha", 6], ["verify", 6], ["bundles", 12]]],
    ["Scrub the generations", C.pk, [["scrub", 8, 1], ["rsi", 4], ["proof", 12, 0, "E135"], ["lineagex", 6], ["cands", 6], ["blocks", 7], ["registry", 5]]],
    ["Lineage microscope", C.vi, [["lineagex", 7, 1], ["lineage", 5], ["proof", 12, 0, "E149"], ["blocks", 6], ["scrub", 6], ["cands", 7], ["rsi141", 5]]],
    ["Live self-improvement candidates", C.cy, [["cands", 7, 1], ["rsi141", 5], ["proof", 12, 0, "E129"], ["chain", 6], ["vitals", 6], ["scrub", 7], ["stream", 5], ["throughput", 12]]],
    ["Engine vital signs", C.gr, [["vitals", 7, 1], ["organism", 5], ["proof", 12, 0, "E95"], ["throughput", 6], ["chain", 6], ["famx", 7], ["checks", 5], ["claims", 6], ["registry", 6]]],
    ["Inspect the evidence chain", C.am, [["chain", 7, 1], ["verify", 5], ["proof", 12, 0, "E149"], ["vitals", 6], ["cands", 6], ["famx", 6], ["bundles", 6], ["explore", 12]]],
    ["E151 live: the self-writing organism", C.gr, [["e1live", 7, 1], ["e1lineage", 5], ["e1funnel", 6], ["e1spend", 6], ["e1props", 12], ["proof", 12, 0, "E150"], ["e9data", 12]]],
    ["E151 code lineage", C.vi, [["e1lineage", 8, 1], ["e1live", 4], ["e1parents", 6], ["e1memory", 6], ["e1screen", 12], ["e9data", 12]]],
    ["Every code proposal", C.cy, [["e1props", 12, 1], ["e1focus", 7], ["e1size", 5], ["e1security", 6], ["e1calib", 6], ["e9data", 12]]],
    ["From proposal to accepted code", C.am, [["e1funnel", 7, 1], ["e1security", 5], ["e1screen", 7], ["e1lineage", 5], ["e1props", 12], ["e9data", 12]]],
    ["Which machinery it rewrote", C.pk, [["e1focus", 8, 1], ["e1size", 4], ["e1funnel", 6], ["e1calib", 6], ["e1props", 12], ["e9data", 12]]],
    ["Evidence per penny", C.gr, [["e1spend", 7, 1], ["e1live", 5], ["e1funnel", 6], ["e1focus", 6], ["proof", 12, 0, "E149"], ["e9data", 12]]],
    ["Does it know when it is right?", C.vi, [["e1calib", 7, 1], ["e1screen", 5], ["e1memory", 6], ["e1hyp", 6], ["e1props", 12], ["e9data", 12]]],
    ["Screening against the parent", C.cy, [["e1screen", 8, 1], ["e1parents", 4], ["e1lineage", 6], ["e1funnel", 6], ["blocks", 12], ["e9data", 12]]],
    ["Memory on vs memory off", C.vi, [["e1memory", 7, 1], ["e1lineage", 5], ["e1calib", 6], ["e1parents", 6], ["proof", 12, 0, "E148"], ["e9data", 12]]],
    ["How big were the rewrites?", C.am, [["e1size", 7, 1], ["e1security", 5], ["e1props", 12], ["e1focus", 12], ["e9data", 12]]],
    ["Governed self-modification", C.pk, [["e1security", 7, 1], ["e1live", 5], ["chain", 6], ["vitals", 6], ["e1verify", 12], ["e9data", 12]]],
    ["Is each parent improving?", C.gr, [["e1parents", 7, 1], ["e1lineage", 5], ["scrub", 6], ["lineagex", 6], ["proof", 12, 0, "E129"], ["e9data", 12]]],
    ["E151 sealed confirmation", C.cy, [["e1confirm", 8, 1], ["e1hyp", 4], ["e1retain", 6], ["e1verify", 6], ["blocks", 12], ["e9data", 12]]],
    ["E151 preregistered hypotheses", C.vi, [["e1hyp", 8, 1], ["e1verify", 4], ["e1confirm", 6], ["e1memory", 6], ["alpha", 12], ["e9data", 12]]],
    ["What it gained and lost", C.am, [["e1retain", 7, 1], ["e1confirm", 5], ["e1parents", 6], ["e1hyp", 6], ["proof", 12, 0, "E135"], ["e9data", 12]]],
    ["Verify E151 yourself", C.gr, [["e1verify", 7, 1], ["e1hyp", 5], ["explore", 12], ["e1live", 6], ["e1security", 6], ["e9data", 12]]],
    ["E152 live: the compounding code organism", C.gr, [["e1live", 7, 1], ["e2arms", 5], ["e2lib", 6], ["e2strategy", 6], ["e1props", 12], ["e9data", 12]], "e152"],
    ["E152 operator library", C.vi, [["e2lib", 8, 1], ["e2arms", 4], ["e1lineage", 12], ["e1props", 12], ["e9data", 12]], "e152"],
    ["E152 improving the improver", C.pk, [["e2strategy", 8, 1], ["e1calib", 4], ["e2arms", 6], ["e1focus", 6], ["e1props", 12], ["e9data", 12]], "e152"],
    ["E152 library vs no library", C.cy, [["e2arms", 7, 1], ["e2lib", 5], ["e1parents", 6], ["e1memory", 6], ["e1screen", 12], ["e9data", 12]], "e152"],
    ["E152 repair: learning from errors", C.am, [["e2repair", 7, 1], ["e1security", 5], ["e1funnel", 6], ["e1size", 6], ["e1props", 12], ["e9data", 12]], "e152"],
    ["E152 code lineage", C.vi, [["e1lineage", 8, 1], ["e2lib", 4], ["e2strategy", 6], ["e1parents", 6], ["e2arms", 12], ["e9data", 12]], "e152"],
    ["E152 every proposal", C.cy, [["e1props", 12, 1], ["e2repair", 6], ["e1focus", 6], ["e1size", 12], ["e9data", 12]], "e152"],
    ["E152 selection funnel", C.gr, [["e1funnel", 7, 1], ["e2repair", 5], ["e1screen", 7], ["e2arms", 5], ["e1props", 12], ["e9data", 12]], "e152"],
    ["E152 dense screening", C.am, [["e1screen", 8, 1], ["e1parents", 4], ["e2arms", 6], ["e1calib", 6], ["blocks", 12], ["e9data", 12]], "e152"],
    ["E152 evidence per penny", C.gr, [["e1spend", 7, 1], ["e1live", 5], ["e2repair", 6], ["e2lib", 6], ["proof", 12, 0, "E151"], ["e9data", 12]], "e152"],
    ["E152 meta-calibration", C.vi, [["e1calib", 7, 1], ["e2strategy", 5], ["e1memory", 6], ["e1hyp", 6], ["e1props", 12], ["e9data", 12]], "e152"],
    ["E152 governed self-modification", C.pk, [["e1security", 7, 1], ["e2repair", 5], ["chain", 6], ["vitals", 6], ["e1verify", 12], ["e9data", 12]], "e152"],
    ["E152 sealed confirmation", C.cy, [["e1confirm", 8, 1], ["e1hyp", 4], ["e1retain", 6], ["e1verify", 6], ["e2arms", 12], ["e9data", 12]], "e152"],
    ["E152 preregistered hypotheses", C.vi, [["e1hyp", 8, 1], ["e1verify", 4], ["e1confirm", 6], ["e2strategy", 6], ["e2lib", 12], ["e9data", 12]], "e152"],
    ["E152 what it gained and lost", C.am, [["e1retain", 7, 1], ["e1confirm", 5], ["e1parents", 6], ["e1hyp", 6], ["proof", 12, 0, "E150"], ["e9data", 12]], "e152"],
    ["E152 verify it yourself", C.gr, [["e1verify", 7, 1], ["e1hyp", 5], ["explore", 12], ["e2lib", 6], ["e1security", 6], ["e9data", 12]], "e152"],
    ["E153 live: capability-bearing organism", C.gr, [["e1live", 7, 1], ["e3arms", 5], ["e3claims", 6], ["e3mech", 6], ["e1props", 12], ["e9data", 12]], "e153"],
    ["E153 six ways to improve itself", C.vi, [["e3arms", 8, 1], ["e3integrate", 4], ["e3sim", 6], ["e3curr", 6], ["e1props", 12], ["e9data", 12]], "e153"],
    ["E153 explore then integrate", C.cy, [["e3integrate", 8, 1], ["e3arms", 4], ["e1funnel", 6], ["e1screen", 6], ["e1props", 12], ["e9data", 12]], "e153"],
    ["E153 memory on vs off", C.am, [["e3sim", 8, 1], ["e1memory", 4], ["e3arms", 6], ["e1calib", 6], ["e1props", 12], ["e9data", 12]], "e153"],
    ["E153 reusable mechanisms", C.pk, [["e3mech", 8, 1], ["e2lib", 4], ["e1lineage", 12], ["e3claims", 12], ["e9data", 12]], "e153"],
    ["E153 operator library", C.gr, [["e2lib", 8, 1], ["e3mech", 4], ["e3arms", 6], ["e1props", 6], ["e1lineage", 12], ["e9data", 12]], "e153"],
    ["E153 self-organized curriculum", C.vi, [["e3curr", 8, 1], ["e1calib", 4], ["e3arms", 6], ["e1parents", 6], ["e1props", 12], ["e9data", 12]], "e153"],
    ["E153 claims ladder", C.cy, [["e3claims", 7, 1], ["e1hyp", 5], ["e1confirm", 6], ["e1retain", 6], ["e3mech", 12], ["e9data", 12]], "e153"],
    ["E153 code lineage G0 to G3", C.am, [["e1lineage", 8, 1], ["e3mech", 4], ["e1parents", 6], ["e3arms", 6], ["e1props", 12], ["e9data", 12]], "e153"],
    ["E153 every candidate", C.pk, [["e1props", 12, 1], ["e3integrate", 6], ["e1focus", 6], ["e1size", 12], ["e9data", 12]], "e153"],
    ["E153 selection funnel", C.gr, [["e1funnel", 7, 1], ["e2repair", 5], ["e1screen", 7], ["e3arms", 5], ["e1props", 12], ["e9data", 12]], "e153"],
    ["E153 repair", C.vi, [["e2repair", 7, 1], ["e1security", 5], ["e1funnel", 6], ["e1size", 6], ["e1props", 12], ["e9data", 12]], "e153"],
    ["E153 screening against the parent", C.cy, [["e1screen", 8, 1], ["e1parents", 4], ["e3integrate", 6], ["e1calib", 6], ["blocks", 12], ["e9data", 12]], "e153"],
    ["E153 parents generation by generation", C.am, [["e1parents", 7, 1], ["e1lineage", 5], ["e3arms", 6], ["e3sim", 6], ["e1props", 12], ["e9data", 12]], "e153"],
    ["E153 meta-calibration", C.pk, [["e1calib", 7, 1], ["e3curr", 5], ["e1memory", 6], ["e1hyp", 6], ["e1props", 12], ["e9data", 12]], "e153"],
    ["E153 evidence per penny", C.gr, [["e1spend", 7, 1], ["e1live", 5], ["e3arms", 6], ["e2repair", 6], ["proof", 12, 0, "E152"], ["e9data", 12]], "e153"],
    ["E153 rewritten surfaces", C.vi, [["e1focus", 8, 1], ["e1size", 4], ["e3integrate", 6], ["e1funnel", 6], ["e1props", 12], ["e9data", 12]], "e153"],
    ["E153 rewrite size", C.cy, [["e1size", 7, 1], ["e1security", 5], ["e1props", 12], ["e1focus", 12], ["e9data", 12]], "e153"],
    ["E153 governed self-modification", C.am, [["e1security", 7, 1], ["e2repair", 5], ["chain", 6], ["vitals", 6], ["e1verify", 12], ["e9data", 12]], "e153"],
    ["E153 sealed confirmation", C.pk, [["e1confirm", 8, 1], ["e1hyp", 4], ["e1retain", 6], ["e3claims", 6], ["e3arms", 12], ["e9data", 12]], "e153"],
    ["E153 preregistered hypotheses", C.gr, [["e1hyp", 8, 1], ["e1verify", 4], ["e1confirm", 6], ["e3sim", 6], ["e3mech", 12], ["e9data", 12]], "e153"],
    ["E153 capability preservation", C.vi, [["e1retain", 7, 1], ["e1confirm", 5], ["e1parents", 6], ["e1hyp", 6], ["proof", 12, 0, "E151"], ["e9data", 12]], "e153"],
    ["E153 integration vs memory", C.cy, [["e3integrate", 6, 1], ["e3sim", 6], ["e3arms", 12], ["e1props", 12], ["e9data", 12]], "e153"],
    ["E153 mechanisms and claims", C.am, [["e3mech", 6, 1], ["e3claims", 6], ["e2lib", 12], ["e1lineage", 12], ["e9data", 12]], "e153"],
    ["E153 curriculum and calibration", C.pk, [["e3curr", 6, 1], ["e1calib", 6], ["e1parents", 12], ["e1props", 12], ["e9data", 12]], "e153"],
    ["E153 arms and lineage", C.gr, [["e3arms", 6, 1], ["e1lineage", 6], ["e1funnel", 12], ["e1props", 12], ["e9data", 12]], "e153"],
    ["E153 verify it yourself", C.vi, [["e1verify", 7, 1], ["e1hyp", 5], ["explore", 12], ["e3claims", 6], ["e1security", 6], ["e9data", 12]], "e153"],
    ["E154 Claude spend, cent by cent", C.gr, [["e4spend", 7, 1], ["e4lit", 5], ["e4dirs", 6], ["e4fc", 6], ["e1props", 12]]],
    ["E154 literature Claude found", C.vi, [["e4lit", 7, 1], ["e4src", 5], ["e4review", 6], ["e4hyp", 6], ["e9data", 12]]],
    ["E154 how citations were checked", C.cy, [["e4src", 7, 1], ["e4bottle", 5], ["e4audit", 6], ["e4fc", 6], ["e9data", 12]]],
    ["E154 Director's bottlenecks", C.am, [["e4bottle", 7, 1], ["e4dirs", 5], ["e4gates", 6], ["e4hyp", 6], ["e9data", 12]]],
    ["E154 competing research directions", C.pk, [["e4dirs", 7, 1], ["e4review", 5], ["e4gaps", 6], ["e4fc", 6], ["e9data", 12]]],
    ["E154 adversarial review", C.gr, [["e4review", 7, 1], ["e4audit", 5], ["e4ledger", 6], ["e4hyp", 6], ["e9data", 12]]],
    ["E154 evidence auditor", C.vi, [["e4audit", 7, 1], ["e4gates", 5], ["e4claims", 6], ["e4fc", 6], ["e9data", 12]]],
    ["E154 E154 gates", C.cy, [["e4gates", 7, 1], ["e4gaps", 5], ["e4spend", 6], ["e4hyp", 6], ["e9data", 12]]],
    ["E154 research gaps", C.am, [["e4gaps", 7, 1], ["e4ledger", 5], ["e4lit", 6], ["e4fc", 6], ["e9data", 12]]],
    ["E154 request ledger", C.pk, [["e4ledger", 7, 1], ["e4claims", 5], ["e4src", 6], ["e4hyp", 6], ["e9data", 12]]],
    ["E154 levels of evidence", C.gr, [["e4claims", 7, 1], ["e4spend", 5], ["e4bottle", 6], ["e4fc", 6], ["e1props", 12]]],
    ["E154 Claude spend, cent by cent \u00b7 view 2", C.vi, [["e4spend", 7, 1], ["e4src", 5], ["e4review", 6], ["e4hyp", 6], ["e9data", 12]]],
    ["E154 literature Claude found \u00b7 view 2", C.cy, [["e4lit", 7, 1], ["e4bottle", 5], ["e4audit", 6], ["e4fc", 6], ["e9data", 12]]],
    ["E154 how citations were checked \u00b7 view 2", C.am, [["e4src", 7, 1], ["e4dirs", 5], ["e4gates", 6], ["e4hyp", 6], ["e9data", 12]]],
    ["E154 Director's bottlenecks \u00b7 view 2", C.pk, [["e4bottle", 7, 1], ["e4review", 5], ["e4gaps", 6], ["e4fc", 6], ["e9data", 12]]],
    ["E154 competing research directions \u00b7 view 2", C.gr, [["e4dirs", 7, 1], ["e4audit", 5], ["e4ledger", 6], ["e4hyp", 6], ["e9data", 12]]],
    ["E154 adversarial review \u00b7 view 2", C.vi, [["e4review", 7, 1], ["e4gates", 5], ["e4claims", 6], ["e4fc", 6], ["e9data", 12]]],
    ["E154 evidence auditor \u00b7 view 2", C.cy, [["e4audit", 7, 1], ["e4gaps", 5], ["e4spend", 6], ["e4hyp", 6], ["e9data", 12]]],
    ["E154 E154 gates \u00b7 view 2", C.am, [["e4gates", 7, 1], ["e4ledger", 5], ["e4lit", 6], ["e4fc", 6], ["e9data", 12]]],
    ["E154 research gaps \u00b7 view 2", C.pk, [["e4gaps", 7, 1], ["e4claims", 5], ["e4src", 6], ["e4hyp", 6], ["e9data", 12]]],
    ["E154 request ledger \u00b7 view 2", C.gr, [["e4ledger", 7, 1], ["e4spend", 5], ["e4bottle", 6], ["e4fc", 6], ["e1props", 12]]],
    ["E154 levels of evidence \u00b7 view 2", C.vi, [["e4claims", 7, 1], ["e4lit", 5], ["e4dirs", 6], ["e4hyp", 6], ["e9data", 12]]],
    ["E154 Claude spend, cent by cent \u00b7 view 3", C.cy, [["e4spend", 7, 1], ["e4bottle", 5], ["e4audit", 6], ["e4fc", 6], ["e9data", 12]]],
    ["E154 literature Claude found \u00b7 view 3", C.am, [["e4lit", 7, 1], ["e4dirs", 5], ["e4gates", 6], ["e4hyp", 6], ["e9data", 12]]],
    ["E154 how citations were checked \u00b7 view 3", C.pk, [["e4src", 7, 1], ["e4review", 5], ["e4gaps", 6], ["e4fc", 6], ["e9data", 12]]],
    ["E154 Director's bottlenecks \u00b7 view 3", C.gr, [["e4bottle", 7, 1], ["e4audit", 5], ["e4ledger", 6], ["e4hyp", 6], ["e9data", 12]]],
    ["E154 competing research directions \u00b7 view 3", C.vi, [["e4dirs", 7, 1], ["e4gates", 5], ["e4claims", 6], ["e4fc", 6], ["e9data", 12]]],
    ["E154 adversarial review \u00b7 view 3", C.cy, [["e4review", 7, 1], ["e4gaps", 5], ["e4spend", 6], ["e4hyp", 6], ["e9data", 12]]],
    ["E154 evidence auditor \u00b7 view 3", C.am, [["e4audit", 7, 1], ["e4ledger", 5], ["e4lit", 6], ["e4fc", 6], ["e9data", 12]]],
    ["E154 E154 gates \u00b7 view 3", C.pk, [["e4gates", 7, 1], ["e4claims", 5], ["e4src", 6], ["e4hyp", 6], ["e9data", 12]]],
    ["E154 research gaps \u00b7 view 3", C.gr, [["e4gaps", 7, 1], ["e4spend", 5], ["e4bottle", 6], ["e4fc", 6], ["e1props", 12]]],
    ["E154 request ledger \u00b7 view 3", C.vi, [["e4ledger", 7, 1], ["e4lit", 5], ["e4dirs", 6], ["e4hyp", 6], ["e9data", 12]]],
    ["E154 levels of evidence \u00b7 view 3", C.cy, [["e4claims", 7, 1], ["e4src", 5], ["e4review", 6], ["e4fc", 6], ["e9data", 12]]],
    ["E154 Claude spend, cent by cent \u00b7 view 4", C.am, [["e4spend", 7, 1], ["e4dirs", 5], ["e4gates", 6], ["e4hyp", 6], ["e9data", 12]]],
    ["E154 literature Claude found \u00b7 view 4", C.pk, [["e4lit", 7, 1], ["e4review", 5], ["e4gaps", 6], ["e4fc", 6], ["e9data", 12]]],
    ["E154 how citations were checked \u00b7 view 4", C.gr, [["e4src", 7, 1], ["e4audit", 5], ["e4ledger", 6], ["e4hyp", 6], ["e9data", 12]]],
    ["E154 Director's bottlenecks \u00b7 view 4", C.vi, [["e4bottle", 7, 1], ["e4gates", 5], ["e4claims", 6], ["e4fc", 6], ["e9data", 12]]],
    ["E155 Superorganism Test · competing research directions \u00b7 view 4", C.cy, [["e5so", 7, 1], ["e4gaps", 5], ["e4spend", 6], ["e4hyp", 6], ["e9data", 12]]],
    ["E155 Superorganism Test · adversarial review \u00b7 view 4", C.am, [["e5so", 7, 1], ["e4ledger", 5], ["e4lit", 6], ["e4fc", 6], ["e9data", 12]]],
    ["E155 Superorganism Test · evidence auditor \u00b7 view 4", C.pk, [["e5so", 7, 1], ["e4claims", 5], ["e4src", 6], ["e4hyp", 6], ["e9data", 12]]],
    ["E155 Superorganism Test · E154 gates \u00b7 view 4", C.gr, [["e5so", 7, 1], ["e4spend", 5], ["e4bottle", 6], ["e4fc", 6], ["e1props", 12]]],
    ["E155 Superorganism Test · research gaps \u00b7 view 4", C.vi, [["e5so", 7, 1], ["e4lit", 5], ["e4dirs", 6], ["e4hyp", 6], ["e9data", 12]]],
    ["E155 Superorganism Test · request ledger \u00b7 view 4", C.cy, [["e5so", 7, 1], ["e4src", 5], ["e4review", 6], ["e4fc", 6], ["e9data", 12]]],
    ["E155 Superorganism Test · levels of evidence \u00b7 view 4", C.am, [["e5so", 7, 1], ["e4bottle", 5], ["e4audit", 6], ["e4hyp", 6], ["e9data", 12]]],
    ["E155 Superorganism Test · Claude spend, cent by cent \u00b7 view 5", C.pk, [["e5so", 7, 1], ["e4review", 5], ["e4gaps", 6], ["e4fc", 6], ["e9data", 12]]]
  ];
  /* ---------------- extension hook (layouts 121+ from /agi-rsi-portal-ext.js, owned by session cain-studio-platform-99) ----------------
     The ext file runs first (both scripts are defer, ext first) and sets window.CAIN_PORTAL_EXT = [function (API) { return { modules: {id: {t, k, r(body, arg)}}, layouts: [[name, color, [[moduleId, span, hero?, arg?], ...], study?]] }; }].
     A layout's module ids must exist; an ext module may not replace a built-in id. Errors in the ext never break the built-in 120. */
  (function () {
    var API = { h: h, esc: esc, fmt: fmt, get: get, ctlRow: ctlRow, seg: seg, select: select, btn: btn, bigs: bigs, expl: expl, C: C, M: M,
                live: function (fn) { liveHooks.push(fn); }, cleanup: function (fn) { cleanups.push(fn); } };
    (window.CAIN_PORTAL_EXT || []).forEach(function (f) {
      try { var x = typeof f === "function" ? f(API) : f; var mods = (x && x.modules) || {};
        Object.keys(mods).forEach(function (k) { if (!M[k] && mods[k] && typeof mods[k].r === "function") M[k] = mods[k]; });
        ((x && x.layouts) || []).forEach(function (L) { if (Array.isArray(L) && Array.isArray(L[2]) && L[2].every(function (sp) { return M[sp[0]]; })) LAYOUTS.push(L); });
      } catch (e) { if (window.console) console.warn("portal ext skipped:", e); }
    });
  })();
  var cur = -1, cleanups = [];
  function pickFirst() { var last = -1; try { last = parseInt(localStorage.getItem("cainPortalLayout"), 10); } catch (e) {} if (isNaN(last) || last < 0) return 0; var i; do { i = Math.floor(Math.random() * LAYOUTS.length); } while (i === last && LAYOUTS.length > 1); return i; }
  function applyLayout(i) {
    var grid = $(".cp-grid");
    function build() {
      cleanups.forEach(function (f) { try { f && f(); } catch (e) {} }); cleanups = []; liveHooks = []; liveRender = [];
      grid.innerHTML = ""; cur = i; var Ly = LAYOUTS[i]; root.style.setProperty("--ac", Ly[1]);
      if (Ly[3]) { E1.cur = Ly[3]; } else if (E1.cur === "e152") { E1.cur = "main"; } if (typeof e1use === "function") e1use();
      try { localStorage.setItem("cainPortalLayout", String(i)); } catch (e) {}
      $(".cp-lay").textContent = "layout " + (i + 1) + "/" + LAYOUTS.length + " · " + Ly[0];
      var pk = $(".cp-pick"); if (pk) pk.value = String(i);
      Ly[2].forEach(function (spec, k) { var mod = M[spec[0]]; if (!mod) return; var c = card(mod.t, mod.k); c.className = "cp-m s" + spec[1] + (spec[2] ? " hero" : ""); c.style.animationDelay = RM ? "0s" : (k * 0.07) + "s";
        grid.appendChild(c); var body = c.querySelector(".cp-mb");
        try { cleanups.push(mod.r(body, spec[3])); } catch (e) { body.innerHTML = '<p class="cp-note">This module could not render: ' + esc(e.message) + '</p>'; }
        if (mod.live) liveRender.push([mod, body]); });
      grid.classList.remove("out");
    }
    if (cur < 0 || RM) build(); else { grid.classList.add("out"); setTimeout(build, 420); }
  }
  var liveRender = [];

  $(".cp-next").addEventListener("click", function () { applyLayout((cur + 1) % LAYOUTS.length); });
  (function () { var pk = $(".cp-pick"); if (!pk) return; LAYOUTS.forEach(function (Ly, i) { var o = document.createElement("option"); o.value = String(i); o.textContent = (i + 1) + ". " + Ly[0]; pk.appendChild(o); });
    pk.addEventListener("change", function () { paused = true; var pb = $(".cp-pause"); pb.setAttribute("aria-pressed", "true"); pb.textContent = "Resume"; applyLayout(+pk.value); }); })();

  /* ---------------- headline + ticker ---------------- */
  var subI = 0;
  function sub() {
    var el = $(".cp-sub"), ms;
    // Owner directive 2026-11-26: the rotating paragraph must follow the newest sealed evidence,
    // including the 300-series. Read the live seal index first; fall back to the older milestones.
    if (P && Array.isArray(P.recent_evolutions) && P.recent_evolutions.length) ms = P.recent_evolutions;
    else ms = ok(P.milestones) ? P.milestones : [];
    if (!ms.length) return;
    var m = ms[subI++ % ms.length];
    var tag = m.evolution ? (m.evolution + " · SEALED") : m.tag;
    var text = m.evolution ? (m.win || (m.title + " · " + (m.seal || "") + (m.verdict ? " · " + m.verdict : ""))) : m.text;
    el.style.opacity = 0; setTimeout(function () { el.innerHTML = '<b>' + esc(tag) + '</b> — ' + esc(text) + ' <a href="' + esc(m.url) + '">evidence →</a>'; el.style.opacity = 1; }, RM ? 0 : 300);
  }
  function renderAbout() {
    var box = document.getElementById("cp-about-wins"); if (!box) return;
    var reg = ok(P.registry) ? P.registry : {}, t = reg.totals || {};
    var ev = evs();
    var allowed = 0, denied = 0, studies = {};
    ev.forEach(function (e) { var v = String(e.verdict || "").toUpperCase(); if (v === "ALLOWED") allowed++; else if (v === "DENIED") denied++; if (e.evolution) studies[e.evolution] = 1; });
    var items = [];
    function add(v, label, sub) { if (v !== null && v !== undefined && v !== "") items.push([v, label, sub || ""]); }
    add(fmt(t.bundles), "signed evidence bundles", "published, hash-listed");
    add(fmt(t.files), "evidence files", "hashed and re-checkable");
    add(fmt(t.pinned_by_signed_claims), "claims pinned", "by signed claim files");
    add(fmt(ev.length), "sealed evolutions", "300s and 400s in this feed");
    add(fmt(Object.keys(studies).length), "distinct studies", "in the live feed");
    add(fmt(allowed), "seals ALLOWED", "re-verified at sealing time");
    add(fmt(denied), "seals DENIED", "published, not hidden");
    if (L) add(fmt(L.experiments.by_state.VERIFIED), "experiments verified", "by the always-on engine");
    if (L) add(fmt(L.evidence.event_chain_head_seq), "hash-chained events", "live head");
    if (L) add(fmt(L.rsi.candidates), "RSI candidates tested", fmt(L.rsi.accepted) + " accepted");
    if (reg.verification) add(fmt(reg.verification.passed) + "/" + fmt(reg.verification.total), "live checks passing", "at the last sweep");
    add("4", "PBFT replicas", "3-of-4 quorum receipts");
    add("0", "model calls in the memory line", "deterministic arithmetic");
    add("$0", "API spend on evidence runs", "self-hosted CPU");
    add("1", "offline verifier per bundle", "imports no CAIN code");
    add("2", "team co-founders", "with the founder");
    var cards = items.map(function (x) { return '<div class="cp-win"><div class="cp-win-v">' + esc(x[0]) + '</div><div class="cp-win-l">' + esc(x[1]) + '</div>' + (x[2] ? '<div class="cp-win-s">' + esc(x[2]) + '</div>' : '') + '</div>'; }).join("");
    function rowHtml(e) {
      var v = String(e.verdict || "").toLowerCase(), cls = v === "allowed" ? "g" : (v === "denied" ? "r" : "a");
      return '<a class="cp-about-win" href="' + esc(e.url || "/evidence/") + '"><b>' + esc(e.evolution || "") + '</b><span class="cp-tag ' + cls + '">' + esc(e.verdict || "SEALED") + '</span><span>' + esc((e.win || e.title || "").slice(0, 220)) + '</span><em>' + esc(e.seal || "") + '</em></a>';
    }
    var rows = ev.slice(0, 24).map(rowHtml).join("");
    var rest = ev.slice(24);
    box.innerHTML = '<div class="cp-win-grid">' + cards + '</div>' +
      '<h4 class="cp-about-h">The newest 24 sealed wins</h4><div class="cp-about-wins">' + rows + '</div>' +
      (rest.length ? '<button type="button" class="cp-btn cp-about-more" id="cp-about-more">Show all ' + fmt(ev.length) + ' sealed wins ↓</button><div class="cp-about-wins" id="cp-about-all"></div>' : '') +
      '<p class="cp-note">All ' + fmt(ev.length) + ' sealed evolutions are in the layout below · <a href="/evidence/">full evidence index →</a> · <a href="/wins.html">every win →</a></p>';
    var more = document.getElementById("cp-about-more");
    if (more) more.addEventListener("click", function () {
      var all = document.getElementById("cp-about-all");
      if (all) all.innerHTML = rest.map(rowHtml).join("");
      more.remove();
    });
  }

  function ticker() {
    // The header paragraph is written here first: the ticker is the function that
    // demonstrably runs on every feed load, so the newest sealed evolution is shown even
    // if the rotating paragraph timer is paused or a layout is rebuilding.
    var ev0 = (P && Array.isArray(P.recent_evolutions) && P.recent_evolutions.length) ? P.recent_evolutions[0] : null;
    if (ev0) { var sb = $(".cp-sub"); if (sb) sb.innerHTML = '<b>' + esc(ev0.evolution) + ' · SEALED</b> — ' + esc(ev0.win || ev0.title) + ' <a href="' + esc(ev0.url) + '">evidence →</a>'; }
    var items = [];
    if (L) { items.push(["E141 LIVE", fmt(L.experiments.by_state.VERIFIED) + " experiments verified"]); items.push(["CHAIN", "head #" + fmt(L.evidence.event_chain_head_seq)]); items.push(["RSI LAB", fmt(L.rsi.candidates) + " candidates tested, " + fmt(L.rsi.accepted) + " accepted"]);
      if (L.latest_finding) items.push(["LATEST FINDING", L.latest_finding.family + " · " + L.latest_finding.outcome + " · p " + L.latest_finding.p]); }
    if (P && Array.isArray(P.recent_evolutions)) {
      P.recent_evolutions.slice(0, 5).forEach(function (e) { items.push([e.evolution + " SEALED", (e.win || e.title).slice(0, 150)]); });
    }
    if (ok(P.e148)) { items.push([P.e148.status_banner || ("E148 " + (P.e148.in_progress ? "LIVE" : "FINAL")), P.e148.primary ? "H1 " + P.e148.primary.H1_verdict + " (" + (P.e148.primary.rate_diff >= 0 ? "+" : "") + fmt(P.e148.primary.rate_diff * 100, 2) + " pp, 24 blocks) · held-out " + P.e148.held_out.verdict + " · repl sign p=" + fmt(P.e148.replication.exact_sign_p, 4) + " → " + P.e148.promotion_verdict : fmt(P.e148.units) + "/" + fmt(P.e148.target_units) + " units verified"]); }
    if (ok(P.e146)) { items.push(["E146 FINAL", P.e146.units + "/408 units · " + P.e146.rsi.candidates_promoted + "/" + P.e146.rsi.candidates_tested + " promoted · H1 " + P.e146.rsi.R1 + " · " + P.e146.findings.n_confirmed + "/5 re-tests SUPPORTED"]); }
    if (ok(P.e147)) { items.push(["E147 " + (P.e147.in_progress ? "LIVE" : "FINAL"), fmt(P.e147.units) + "/" + fmt(P.e147.target_units) + " units verified" + (P.e147.in_progress ? " · in progress" : " · H1 " + P.e147.rsi.R1)]); }
    if (ok(P.e145)) { items.push(["E145", P.e145.units + " units · " + P.e145.findings.n_confirmed + " families confirmed"]); items.push(["REPLICATION", P.e145.replication.direction_matches + "/" + P.e145.replication.pairs]); }
    (ok(P.rsi_curves) ? P.rsi_curves : []).forEach(function (c) { items.push([c.evolution + " RSI", c.arms.main.join(" → ") + " of " + c.tasks + " sealed tasks"]); });
    (ok(P.bundles) ? P.bundles.slice(0, 6) : []).forEach(function (x) { items.push(["NEW BUNDLE", x.slug]); });
    items.push(["STATUS", "AGI NOT ESTABLISHED · RSI EXPERIMENTAL"]);
    var html = items.map(function (t) { return "<span><b>" + esc(t[0]) + "</b> " + esc(t[1]) + "</span>"; }).join("");
    $(".cp-tick div").innerHTML = html + html;
    renderAbout();
  }

  /* ---------------- live loop ---------------- */
  function liveStatus() {
    var dot = $(".cp-dot"), upd = $(".cp-upd");
    if (!L) { dot.classList.add("stale"); upd.textContent = "live engine feed unavailable"; return; }
    var age = (Date.now() - Date.parse(L.generated_at)) / 1000, stale = !(age < 180);
    dot.classList.toggle("stale", stale); $(".cp-livet").textContent = stale ? "DELAYED" : "LIVE";
    upd.textContent = "engine snapshot " + ago(L.generated_at) + (P ? " · portal feed " + ago(P.generated_at) : "");
  }
  function pollLive(first) {
    return get("/e141-live.json").then(function (d) {
      var fresh = d.events.filter(function (e) { return e.seq > lastSeq; });
      if (first) fresh = []; lastSeq = Math.max(lastSeq, d.events.length ? d.events[0].seq : 0); L = d; lastLiveAt = Date.now();
      renderKpis(); liveStatus();
      if (!first) { liveHooks.forEach(function (f) { try { f(fresh.slice().sort(function (a, z) { return z.seq - a.seq; })); } catch (e) {} });
        if (fresh.length) liveRender.forEach(function (p) { if (p[0] === M.rsi141) { try { p[1].innerHTML = ""; p[0].r(p[1]); } catch (e) {} } }); }
    }).catch(function () { liveStatus(); });
  }
  function pollPortal() { e1load(); return getCached("/agi-rsi-portal.json").then(function (d) { P = d; renderKpis(); ticker(); sub(); liveStatus(); }).catch(function () {}); }

  /* Instant updates: a tiny head file (a few hundred bytes) is polled every 5 s.
     When the publisher writes a new feed, the portal re-fetches the full JSON and
     flashes the new evidence immediately, instead of waiting up to two minutes. */
  var __headGen = null;
  function renderStatic(h) {
    var box = $(".cp-static"); if (!box || !h) return;
    var n = h.newest || {}, c = h.counts || {}, parts = [];
    if (n.seal) parts.push("<span><b>" + esc(n.seal) + "</b> newest seal</span>");
    if (c.bundles != null) parts.push("<span><b>" + fmt(c.bundles) + "</b> signed bundles</span>");
    if (c.files != null) parts.push("<span><b>" + fmt(c.files) + "</b> evidence files</span>");
    if (c.pinned_by_signed_claims != null) parts.push("<span><b>" + fmt(c.pinned_by_signed_claims) + "</b> pinned claim files" + (c.pinned_hash_match === false ? " not matched" : c.pinned_hash_match === true ? " matched" : "") + "</span>");
    if (h.generated_at) parts.push('<span>feed <time datetime="' + esc(h.generated_at) + '">' + esc(h.generated_at.replace("T", " ")) + "</time></span>");
    if (!parts.length) return;
    box.innerHTML = parts.join("");
    if (h.generated_at) box.setAttribute("data-generated-at", h.generated_at);
  }
  function patchHead(h) {
    if (!h) return;
    var n = h.newest || {}, el = $(".cp-sub");
    if (el && n.evolution) el.innerHTML = '<b>' + esc(n.evolution) + ' · SEALED</b> — ' + esc(n.win || n.title || "") + ' <a href="' + esc(n.url || "/") + '">evidence →</a>';
    renderStatic(h);
    var box = $(".cp-static");
    if (box) { box.classList.remove("flash"); void box.offsetWidth; box.classList.add("flash"); }
  }
  function pollHead() {
    return get("/agi-rsi-portal-head.json").then(function (h) {
      var sig = h ? ((h.newest && (h.newest.seal + "|" + h.newest.evolution)) || "") + "|" + (h.counts ? (h.counts.files || "") + "|" + (h.counts.bundles || "") : "") : "";
      var changed = !!(__headGen && sig && sig !== __headGen);
      __headGen = sig || __headGen;
      if (changed) { pollPortal(); if (h) patchHead(h); } else { patchHead(h); }
    }).catch(function () {});
  }

  Promise.all([pollPortal(), pollLive(true), e1load(), pollHead(), pollEvolutions(3)]).then(function () {
    if (!P) { P = {}; $(".cp-sub").textContent = "The portal feed is unavailable right now; the raw feeds are linked below."; }
    renderKpis(); ticker(); applyLayout(pickFirst()); sub(); setTimeout(sub, 700); liveStatus();
    // If the first feed fetch failed (busy host), retry once and repaint.
    setTimeout(function () { if (!document.querySelector(".cp-k")) pollPortal(); }, 4000);
    setTimeout(function () { if (document.querySelector(".cp-about-win") === null) renderAbout(); }, 9000);
    every(10000, function () { pollLive(false); });
    every(30000, pollPortal);
    every(5000, pollHead);
    every(60000, e1load);
    every(1000, liveStatus);
    every(1000, liveStatus);
    every(75000, function () { if (auto()) applyLayout(cur === 0 ? 1 : 0); });
    // The decorative floating-hash canvas used a requestAnimationFrame loop for
    // the whole visit. It competed with scrolling on every frame; the portal's
    // evidence is the point, not the background animation. Disabled 2026-11-28.
    // if (!RM) ambient();
  });

  /* faint background: SHA-256 prefixes of real chain heads drifting upward */
  function ambient() {
    var cv = $(".cp-bgc"), ctx = cv.getContext("2d"), ps = [], W, H;
    function sz() { W = cv.width = root.clientWidth; H = cv.height = root.clientHeight; }
    sz(); window.addEventListener("resize", sz);
    function src() { var a = []; if (L) { a.push(L.evidence.event_chain_head); if (L.evidence.evaluator_signed_head) a.push(L.evidence.evaluator_signed_head.head); } if (ok(P.e148) && P.e148.bundle && P.e148.bundle.merkle_root) a.push(P.e148.bundle.merkle_root); if (ok(P.e147) && P.e147.bundle && P.e147.bundle.merkle_root) a.push(P.e147.bundle.merkle_root); if (ok(P.e146) && P.e146.bundle && P.e146.bundle.merkle_root) a.push(P.e146.bundle.merkle_root); if (ok(P.e145) && P.e145.bundle && P.e145.bundle.merkle_root) a.push(P.e145.bundle.merkle_root); if (ok(P.registry)) a.push(P.registry.index_digest); return a.filter(Boolean); }
    (function f() { requestAnimationFrame(f); if (!visible || document.documentElement.dataset.cainVerifying) return; var s = src();
      if (s.length && ps.length < 26 && Math.random() < 0.04) ps.push({ x: Math.random() * W, y: H + 10, v: 0.2 + Math.random() * 0.4, t: rnd(s).slice(0, 16) });
      ctx.clearRect(0, 0, W, H); ctx.font = "11px ui-monospace,monospace"; ctx.fillStyle = "rgba(34,211,238,.35)";
      for (var i = ps.length - 1; i >= 0; i--) { var p = ps[i]; p.y -= p.v; if (p.y < -10) { ps.splice(i, 1); continue; } ctx.fillText(p.t, p.x, p.y); } })();
  }
})();
