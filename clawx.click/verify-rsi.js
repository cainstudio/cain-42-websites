/* E188 browser verifier: verifies the E184 signed record with WebCrypto; no CAIN code loaded. */
(() => {
  "use strict";
  const E184_BASES = ["/evidence/e184-rsi-compounding-2026-11-24", "/proof/bundle/e184-rsi-compounding-2026-11-24"];
  const E185_BASES = ["/evidence/e185-audit-of-e184-2026-11-24", "/proof/bundle/e185-audit-of-e184-2026-11-24"];
  const FILES = ["E184_PREREGISTRATION.json", "E184_PREREGISTRATION_FREEZE.json", "E184_RUN_REPORT.json",
                 "E184_SEALED_TASKS.json", "E184_HYPOTHESIS_RESULTS.json", "E184_ERRATA.md"];
  const results = [];
  const $ = (id) => document.getElementById(id);

  function add(name, ok, detail) {
    results.push({ name, ok: !!ok, detail: String(detail == null ? "" : detail) });
    const li = document.createElement("li");
    li.className = ok ? "vr-ok" : "vr-fail";
    const b = document.createElement("b");
    b.textContent = (ok ? "PASS " : "FAIL ") + name;
    li.appendChild(b);
    if (detail) {
      const span = document.createElement("span");
      span.textContent = " — " + detail;
      li.appendChild(span);
    }
    $("results").appendChild(li);
  }

  async function getBytes(bases, name) {
    for (const base of bases) {
      try {
        const r = await fetch(base + "/" + name, { cache: "no-store" });
        if (r.ok) return await r.arrayBuffer();
      } catch (e) { /* try next */ }
    }
    throw new Error("not found: " + name);
  }

  async function getJson(bases, name) {
    const bytes = await getBytes(bases, name);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function hexToBytes(hex) {
    if (!/^[0-9a-f]+$/i.test(hex) || hex.length % 2) throw new Error("bad hex");
    const out = new Uint8Array(hex.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
    return out;
  }

  async function sha256Hex(bytes) {
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function comb(n, k) {
    if (k < 0 || k > n) return 0;
    let r = 1;
    for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
    return r;
  }

  function mcnemar(child, parent) {
    const cset = new Set(child), pset = new Set(parent);
    let b = 0, c = 0;
    for (const x of cset) if (!pset.has(x)) b++;
    for (const x of pset) if (!cset.has(x)) c++;
    const n = b + c;
    let tail = 0;
    for (let k = b; k <= n; k++) tail += comb(n, k);
    const p = n ? tail / Math.pow(2, n) : 1.0;
    return { child_only: b, parent_only: c, n, p_one_sided: p };
  }

  function cell(row, text) {
    const td = document.createElement("td"); td.textContent = text; row.appendChild(td); return td;
  }

  function renderClaims(ledger) {
    const host = $("claims"); host.textContent = "";
    if (!ledger || !Array.isArray(ledger.claims)) { host.textContent = "Claim ledger unavailable."; return; }
    const table = document.createElement("table"); table.className = "vr-table";
    const head = document.createElement("thead"); const hr = document.createElement("tr");
    for (const h of ["ID", "claim", "status", "seal", "limits"]) { const th = document.createElement("th"); th.textContent = h; hr.appendChild(th); }
    head.appendChild(hr); table.appendChild(head);
    const body = document.createElement("tbody");
    for (const c of ledger.claims) {
      const tr = document.createElement("tr");
      cell(tr, c.id || ""); cell(tr, c.claim || "");
      const st = document.createElement("td"); const b = document.createElement("b"); b.textContent = c.status || ""; b.className = "vr-badge"; st.appendChild(b); tr.appendChild(st);
      cell(tr, c.seal || "—"); cell(tr, c.limits || "");
      body.appendChild(tr);
    }
    table.appendChild(body); host.appendChild(table);
  }

  function renderStrict(audit) {
    const host = $("strict"); host.textContent = "";
    const reps = ["rep1", "rep2", "rep3"];
    const strict = audit.e184_pooled_steps_correct_novel_distinct;
    const curves = reps.map((n) => audit.e184[n].gens.published_gate.correct_novel_distinct);
    const total = [0, 1, 2, 3, 4].map((g) => curves.reduce((s, c) => s + c[g], 0));
    const table = document.createElement("table"); table.className = "vr-table";
    const thead = document.createElement("thead"); const hr = document.createElement("tr");
    for (const h of ["rep", "novel distinct", "strict curve G0→G4", "depth-4 frozen vs G4 (strict)"]) { const th = document.createElement("th"); th.textContent = h; hr.appendChild(th); }
    thead.appendChild(hr); table.appendChild(thead);
    const tb = document.createElement("tbody");
    for (const n of reps) {
      const tr = document.createElement("tr");
      cell(tr, n); cell(tr, String(audit.e184[n].novel_distinct)); cell(tr, curves[reps.indexOf(n)].join(" → "));
      cell(tr, audit.e184[n].frozen_deeper_search_depth4_24000.correct_novel_distinct + " vs " + curves[reps.indexOf(n)][4]);
      tb.appendChild(tr);
    }
    table.appendChild(tb); host.appendChild(table);
    const p = document.createElement("p");
    p.className = "vr-note";
    p.textContent = "Pooled strict: " + total.join(" → ") + " (65 distinct tasks). G1 " + strict["published_gate:G1vsG0"].child_only + "/" +
      strict["published_gate:G1vsG0"].parent_only + " p " + strict["published_gate:G1vsG0"].p_one_sided.toExponential(3) +
      "; G2 " + strict["published_gate:G2vsG1"].child_only + "/" + strict["published_gate:G2vsG1"].parent_only + " p " +
      strict["published_gate:G2vsG1"].p_one_sided.toExponential(3) + "; G3 " + strict["published_gate:G3vsG2"].child_only + "/" +
      strict["published_gate:G3vsG2"].parent_only + " p " + strict["published_gate:G3vsG2"].p_one_sided.toFixed(4) + "; G4 " +
      strict["published_gate:G4vsG3"].child_only + "/" + strict["published_gate:G4vsG3"].parent_only + " p " +
      strict["published_gate:G4vsG3"].p_one_sided.toFixed(1) + ".";
    host.appendChild(p);
  }

  async function run() {
    results.length = 0; $("results").textContent = "";
    $("status").textContent = "Running…"; $("status").className = "vr-status";
    try {
      let body;
      try { const r = await fetch("/e184-signed-body.json", { cache: "no-store" }); if (!r.ok) throw new Error("missing"); body = await r.arrayBuffer(); }
      catch (e) { body = await getBytes(E184_BASES, "E184_SIGNED_BODY.json"); }
      const man = await getJson(E184_BASES, "E184_MANIFEST.json");
      const digest = await sha256Hex(body);
      add("signed body SHA-256", digest.length === 64, digest);
      let sigOk = false, sigNote = "";
      try {
        const key = await crypto.subtle.importKey("raw", hexToBytes(man.pubkey_ed25519), { name: "Ed25519" }, false, ["verify"]);
        sigOk = await crypto.subtle.verify({ name: "Ed25519" }, key, hexToBytes(man.signature), body);
        sigNote = "Ed25519 over the exact signed body";
      } catch (e) { sigNote = "WebCrypto Ed25519 unavailable: " + e.message; }
      add("Ed25519 signature", sigOk, sigNote);
      for (const f of FILES) {
        const bytes = await getBytes(E184_BASES, f);
        const h = await sha256Hex(bytes);
        add("SHA-256 " + f, h === man.files[f], h.slice(0, 16) + "…");
      }
      const rep = await getJson(E184_BASES, "E184_RUN_REPORT.json");
      let stepOk = true;
      for (const n of ["rep1", "rep2", "rep3"]) {
        const rows = rep.replications[n].rows;
        for (let g = 1; g < 5; g++) {
          const st = mcnemar(rows[g].solved_uids || [], rows[g].parent_solved_uids || []);
          const rec = rep.replications[n].per_step[g - 1];
          const ok = st.child_only === rec.child_only && st.parent_only === rec.parent_only && Math.abs(st.p_one_sided - rec.p_one_sided) < 1e-12;
          stepOk = stepOk && ok;
          add(n + " G" + g + " vs G" + (g - 1), ok, st.child_only + "/" + st.parent_only + " p " + st.p_one_sided.toExponential(3));
        }
      }
      add("all per-step comparisons", stepOk, "recomputed from the published rows");
      const pooled = [0, 1].map((i) => {
        let b = 0, c = 0;
        for (const n of ["rep1", "rep2", "rep3"]) { b += rep.replications[n].per_step[i].child_only; c += rep.replications[n].per_step[i].parent_only; }
        const nn = b + c; let tail = 0; for (let k = b; k <= nn; k++) tail += comb(nn, k);
        return { b, c, p: nn ? tail / Math.pow(2, nn) : 1 };
      });
      const pooledOk = pooled.every((x, i) => x.b === rep.pooled_per_step[i].child_only && x.c === rep.pooled_per_step[i].parent_only && Math.abs(x.p - rep.pooled_per_step[i].p_one_sided) < 1e-12);
      add("pooled G1-G0 / G2-G1", pooledOk, pooled.map((x) => x.b + "/" + x.c + " p " + x.p.toExponential(3)).join(" · "));
      const ps = [rep.pooled_per_step[0].p_one_sided, rep.pooled_per_step[1].p_one_sided];
      const order = ps[0] <= ps[1] ? ["G1-G0", "G2-G1"] : ["G2-G1", "G1-G0"];
      const adj = {}; let prev = 0;
      order.forEach((name, idx) => { const p = idx === 0 ? ps[0] : ps[1]; const a = Math.min(1, Math.max(prev, (2 - idx) * p)); adj[name] = a; prev = a; });
      const holmOk = Math.abs(adj["G1-G0"] - rep.holm["G1-G0"]) < 1e-12 && Math.abs(adj["G2-G1"] - rep.holm["G2-G1"]) < 1e-12;
      add("Holm-adjusted pooled p", holmOk, "G1-G0 " + adj["G1-G0"].toExponential(3) + " · G2-G1 " + adj["G2-G1"].toExponential(3));
      const audit = await getJson(E185_BASES, "E185_AUDIT.json");
      const st = audit.e184_pooled_steps_correct_novel_distinct;
      add("E185 strict G1 8/0", st["published_gate:G1vsG0"].child_only === 8 && st["published_gate:G1vsG0"].parent_only === 0, "p " + st["published_gate:G1vsG0"].p_one_sided);
      add("E185 strict G2 14/0", st["published_gate:G2vsG1"].child_only === 14 && st["published_gate:G2vsG1"].parent_only === 0, "p " + st["published_gate:G2vsG1"].p_one_sided);
      renderStrict(audit);
      const ledger = await (await fetch("/rsi-claims.json", { cache: "no-store" })).json();
      add("claim ledger", Array.isArray(ledger.claims) && ledger.claims.length >= 7, ledger.claims.length + " claims");
      renderClaims(ledger);
      const ok = results.every((x) => x.ok);
      $("status").textContent = ok ? "PASS — the E184 signed record, file hashes and per-step statistics verify. Record-level only; the engine is not re-executed." : "FAIL — one or more checks did not pass. See the list.";
      $("status").className = "vr-status " + (ok ? "vr-pass" : "vr-failtext");
    } catch (e) {
      $("status").textContent = "Could not load the bundle from this host (" + e.message + "). Run this page at https://cainstudio.online/verify-rsi.html or https://clawx.click/verify-rsi.html.";
      $("status").className = "vr-status vr-failtext";
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    const b = $("run"); if (b) b.addEventListener("click", run);
    run();
  });
})();
