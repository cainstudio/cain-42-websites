/* VAGI evidence front panel — deterministic in-browser check (2026-11-18).
   Fetches /vagi-suite.json, recomputes SHA-256, re-checks headline counts.
   No CAIN code, no model call, no analytics. A mismatch is shown in red. */
(() => {
  const PINNED = window.VAGI_SUITE_SHA256 || "56876ef17f245a9d4c87a3684d6ab5a4385e55dc553291662b596521b9e2d122";
  const btn = document.getElementById("vagi-check");
  const out = document.getElementById("vagi-check-result");
  if (!btn || !out) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const hex = (buf) => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
  async function check() {
    btn.disabled = true;
    out.style.color = "#bbf7d0";
    out.textContent = "Fetching /vagi-suite.json and computing SHA-256…";
    try {
      const res = await fetch("/vagi-suite.json", { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const buf = await res.arrayBuffer();
      const digest = hex(await crypto.subtle.digest("SHA-256", buf));
      const d = JSON.parse(new TextDecoder().decode(buf));
      const ind = d.in_distribution || {}, sh = d.distribution_shift || {};
      const want = [
        ["sha256 matches the pinned digest", digest === PINNED, digest.slice(0, 16) + "…"],
        ["library 500/500", ind.library && ind.library.accepted === 500 && ind.library.n === 500, ind.library && ind.library.accepted + "/" + ind.library.n],
        ["no-procedure floor 72/500", ind.none && ind.none.accepted === 72 && ind.none.n === 500, ind.none && ind.none.accepted + "/" + ind.none.n],
        ["fixed procedure 112/500", ind.fixed && ind.fixed.accepted === 112 && ind.fixed.n === 500, ind.fixed && ind.fixed.accepted + "/" + ind.fixed.n],
        ["distribution shift 5/100", sh.accepted === 5 && sh.n === 100, sh.accepted + "/" + sh.n],
        ["10 domains, 50 tasks each", Array.isArray(d.domains) && d.domains.length === 10 && d.n_per_domain === 50, (d.domains || []).length + " domains"],
        ["every domain 50/50 in-distribution", Object.values(ind.per_domain || {}).every(x => x.accepted === 50 && x.n === 50), Object.keys(ind.per_domain || {}).length + " domains checked"]
      ];
      const ok = want.every(x => x[1]);
      out.style.color = ok ? "#86efac" : "#fca5a5";
      out.innerHTML = want.map(([label, pass, seen]) =>
        `<span style="display:inline-block;margin:2px 10px 2px 0;color:${pass ? "#86efac" : "#fca5a5"}">${pass ? "✓" : "✗"} ${esc(label)} <code style="color:#94a3b8">(${esc(seen)})</code></span>`
      ).join("") + (ok
        ? ' <b style="color:#86efac">— evidence verified in this browser.</b>'
        : ' <b style="color:#fca5a5">— one or more checks failed; open the raw bundle.</b>');
    } catch (e) {
      out.style.color = "#fca5a5";
      out.textContent = "Could not verify from this page (" + e.name + ": " + e.message + "). Open the raw bundle instead.";
    } finally {
      btn.disabled = false;
    }
  }
  btn.addEventListener("click", check);
  // Auto-run once so the panel proves itself on load; a failure remains visible in red.
  setTimeout(check, 250);
})();
