"use strict";
// Live line for the CAIN-42 homepages: the multi-region cluster's state as measured now,
// classified with the same rules as /api/v1/live-cluster/health. Nothing here is typed by hand.
(function () {
  const el = document.getElementById("c42-live-cluster");
  if (!el) return;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  async function tick() {
    try {
      const r = await fetch("/api/v1/live-cluster/status", { cache: "no-store" });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const s = await r.json(), up = s.replicas.filter(x => x.reachable);
      const byH = {};
      for (const x of up) (byH[x.commit_index] = byH[x.commit_index] || new Set()).add(x.application_state_hash);
      const fork = Object.values(byH).some(v => v.size > 1);
      const heights = new Set(up.map(x => x.commit_index)), views = new Set(up.map(x => x.view));
      let verdict = "HEALTHY", why = [];
      if (fork) { verdict = "HALTED"; why.push("replicas disagree at the same height"); }
      else if (up.length < 3) { verdict = "HALTED"; why.push(up.length + "/4 reachable, quorum is 3"); }
      else {
        if (up.length < 4) why.push((4 - up.length) + " replica(s) unreachable");
        if (heights.size > 1) {
          const top = Math.max(...heights), lag = up.filter(x => x.commit_index < top).map(x => x.node_id + " (" + x.region + ") at " + x.commit_index);
          why.push("lagging: " + lag.join(", "));
        }
        if (views.size > 1) why.push("replicas in different views");
        if (why.length) verdict = "DEGRADED";
      }
      const cls = verdict === "HEALTHY" ? "st-live" : verdict === "DEGRADED" ? "st-partial" : "st-none";
      const regions = [...new Set(up.map(x => x.region))].join(", ");
      el.innerHTML = 'Live cluster now: <span class="st ' + cls + '">' + verdict + "</span> " + up.length + "/4 replicas reachable in " +
        esc(regions) + " · height " + Math.max(...heights) + (why.length ? " · " + esc(why.join("; ")) : " · all four in agreement") +
        ' · <a href="/live-cluster.html">details</a>';
    } catch (e) { el.textContent = "Live cluster: status unavailable (" + e.message + ")"; }
  }
  tick(); setInterval(() => { if (!document.hidden) tick(); }, 15000);
})();

// Soak card: RUNNING only if the soak's own heartbeat is fresh; otherwise STOPPED (never a hand-written label).
(function () {
  const el = document.getElementById("c42-soak-live");
  if (!el) return;
  const base = el.getAttribute("data-base");
  async function tick() {
    try {
      const r = await fetch(base + "heartbeat.json", { cache: "no-store" });
      if (!r.ok) { el.textContent = "Soak: not started yet"; return; }
      const h = await r.json(), age = (Date.now() - Date.parse(h.at)) / 60000, c = h.counters || {};
      const state = h.state === "FINISHED" ? "FINISHED" : age < 10 ? "RUNNING" : "STOPPED";
      const cls = state === "STOPPED" ? "st-none" : "st-live";
      el.innerHTML = 'Soak: <span class="st ' + cls + '">' + state + "</span> " + h.elapsed_hours + " of " + h.planned_hours + " h · " +
        (c.allow || 0) + " committed · " + (c.faults || 0) + " replica kills · divergences " + (c.divergences || 0) +
        (state === "STOPPED" ? " · last heartbeat " + Math.round(age) + " min ago" : "");
    } catch (e) { el.textContent = "Soak: status unavailable"; }
  }
  tick(); setInterval(() => { if (!document.hidden) tick(); }, 60000);
})();

// Operational proof every 30 minutes: a signed, hash-chained proof that a real write committed with a verified quorum
// certificate. Shown as PROVEN only if the latest proof is OPERATIONAL and under 1 hour old.
["c42-hourly", "c42-hourly-mr02"].forEach(function (id) {
  const el = document.getElementById(id);
  if (!el) return;
  const base = el.getAttribute("data-base");
  const label = el.getAttribute("data-label") || "Operational proof (every 30 min)";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  async function tick() {
    try {
      const r = await fetch(base + "latest.json", { cache: "no-store" });
      if (!r.ok) { el.textContent = label + ": none published yet"; return; }
      const p = await r.json(), b = p.body, ageMin = (Date.now() - Date.parse(b.at)) / 60000;
      const proven = b.verdict === "OPERATIONAL" && ageMin < 60;   // proofs run every 30 min
      const w = b.write || {};
      el.innerHTML = label + ': <span class="st ' + (proven ? "st-live" : "st-none") + '">' +
        (proven ? "PROVEN OPERATIONAL" : (b.verdict === "OPERATIONAL" ? "NOT PROVEN FOR " + (ageMin / 60).toFixed(1) + " h" : esc(b.verdict))) +
        "</span> " + Math.round(ageMin) + " min ago · proof #" + b.n + " · write committed at sequence " + esc(w.sequence) +
        ", quorum certificate signed by " + (w.signers || []).length + " members in " + esc((w.signer_regions || []).join(", ")) +
        ' · <a href="' + base + "proof-" + String(b.n).padStart(6, "0") + '.json">signed proof</a> · <a href="' + base + 'REPRODUCE.txt">verify the chain</a>';
    } catch (e) { el.textContent = label + ": unavailable"; }
  }
  tick(); setInterval(() => { if (!document.hidden) tick(); }, 60000);
});

// Quorum-QaaS LIVE badge on the PBFT Cluster card: read from /api/v1/quorum/status
// on every load. LIVE only while a 3-of-4 quorum is committing (HEALTHY or DEGRADED);
// HALTED or an unreachable status shows as such, never as LIVE.
(function () {
  const box = document.querySelector("[data-qaas-live]");
  if (!box) return;
  if (!document.getElementById("qaas-live-style")) {
    const st = document.createElement("style");
    st.id = "qaas-live-style";
    st.textContent =
      ".qaas-live{display:flex;align-items:center;gap:9px;margin:2px 0 10px;font-size:13px}" +
      ".qaas-live-k{color:#9aa3b8}" +
      ".qaas-live-dot{width:10px;height:10px;border-radius:50%;background:#39ff14;" +
      "box-shadow:0 0 6px #39ff14,0 0 14px #39ff14;animation:qaas-dot 2.8s ease-in-out infinite}" +
      ".qaas-live-txt{font-weight:900;letter-spacing:.14em;color:#b6ff9e;" +
      "text-shadow:0 0 4px #39ff14,0 0 10px #39ff14,0 0 22px #39ff14,0 0 40px #1fd60a;" +
      "animation:qaas-glow 2.8s ease-in-out infinite}" +
      ".qaas-live-bad{font-weight:800;letter-spacing:.08em;color:#ff5c5c}" +
      "@keyframes qaas-glow{0%,100%{text-shadow:0 0 3px #39ff14,0 0 7px #39ff14,0 0 14px #1fd60a;opacity:.85}" +
      "50%{text-shadow:0 0 6px #39ff14,0 0 16px #39ff14,0 0 32px #39ff14,0 0 56px #1fd60a;opacity:1}}" +
      "@keyframes qaas-dot{0%,100%{transform:scale(.85);box-shadow:0 0 4px #39ff14,0 0 8px #39ff14;opacity:.75}" +
      "50%{transform:scale(1.15);box-shadow:0 0 8px #39ff14,0 0 20px #39ff14,0 0 34px #1fd60a;opacity:1}}" +
      "@media (prefers-reduced-motion:reduce){.qaas-live-dot,.qaas-live-txt{animation:none}}";
    document.head.appendChild(st);
  }
  const span = (cls, text) => { const e = document.createElement("span"); e.className = cls; if (text) e.textContent = text; return e; };
  function render(health) {
    box.textContent = "";
    box.appendChild(span("qaas-live-k", "Quorum-QaaS cluster"));
    if (health === "HEALTHY" || health === "DEGRADED") {
      box.appendChild(span("qaas-live-dot"));
      box.appendChild(span("qaas-live-txt", "LIVE"));
    } else {
      box.appendChild(span("qaas-live-bad", health || "UNAVAILABLE"));
    }
    box.hidden = false;
  }
  async function tick() {
    try {
      const r = await fetch("/api/v1/quorum/status", { cache: "no-store" });
      if (!r.ok) throw new Error("HTTP " + r.status);
      render((await r.json()).health);
    } catch (e) { render("UNAVAILABLE"); }
  }
  tick(); setInterval(() => { if (!document.hidden) tick(); }, 60000);
})();
