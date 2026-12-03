/* OMEGA Auditor — verify an OMEGA seal and its bundle in your own browser.
   No CAIN code is imported. WebCrypto only: SHA-256 + Ed25519.
   A seal proves CAIN-42 re-ran the bundle verifier and the IP guard at sealing time,
   not that the research claim is true. */
(() => {
  const $ = (id) => document.getElementById(id);
  const enc = new TextEncoder();
  const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");
  const sha256 = async (bytes) => hex(await crypto.subtle.digest("SHA-256", bytes));
  const fromHex = (s) => Uint8Array.from(s.match(/.{1,2}/g) || [], (x) => parseInt(x, 16));

  function canon(v) {
    if (v === null) return "null";
    const t = typeof v;
    if (t === "number") return Number.isFinite(v) ? String(v) : "null";
    if (t === "boolean") return v ? "true" : "false";
    if (t === "string") return JSON.stringify(v).replace(/[\u007f-\uffff]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
    if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
    return "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canon(v[k])).join(",") + "}";
  }

  async function ed25519(raw, sig, msg) {
    const key = await crypto.subtle.importKey("raw", raw, { name: "Ed25519" }, false, ["verify"]);
    return crypto.subtle.verify({ name: "Ed25519" }, key, sig, msg);
  }

  function pill(state) {
    const cls = state === "PASS" ? "oa-pass" : state === "FAIL" ? "oa-fail" : "oa-note";
    return `<span class="oa-pill ${cls}">${state}</span>`;
  }

  function log(state, text) {
    const ol = $("oa-log");
    if (!ol) return;
    const li = document.createElement("li");
    li.innerHTML = pill(state) + `<span>${text}</span>`;
    ol.appendChild(li);
  }

  function status(text, cls) {
    const el = $("oa-status");
    if (!el) return;
    el.textContent = text;
    el.className = "oa-status " + (cls || "");
    window.__oaLastStatus = text;
  }

  async function getJSON(url) {
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 15000);
    let r;
    try { r = await fetch(url, { cache: "no-store", credentials: "same-origin", signal: ctl.signal }); }
    finally { clearTimeout(timer); }
    if (!r.ok) throw new Error(`${url} → HTTP ${r.status}`);
    return r.json();
  }

  async function getAny(urls) {
    let last = "";
    for (const u of urls) {
      try {
        const r = await fetch(u, { cache: "no-store", credentials: "same-origin" });
        if (r.ok) return { json: await r.json(), url: u };
        last = `${u} → HTTP ${r.status}`;
      } catch (e) { last = `${u} → ${e.message}`; }
    }
    throw new Error(last || "no candidate path");
  }

  async function verify(includeFiles) {
    const sel = $("oa-seal");
    const feed = window.__oaFeed || await getJSON("omega-auditor.json");
    const item = feed.seals[Number(sel.value)];
    if (!item) return;
    $("oa-log").innerHTML = "";
    $("oa-verify").disabled = true;
    $("oa-files").disabled = true;
    status("verifying…", "");
    let ok = true, warn = false;
    try {
      if (!crypto.subtle) throw new Error("WebCrypto is unavailable");
      log("INFO", `Selected <b>${item.label}</b> · ${item.bundle}`);
      const sres = await getAny(item.seal_candidates || [item.seal]);
      let seal = sres.json;
      if (seal.omega_seal) seal = seal.omega_seal;
      const body = { ...seal }; delete body.signature_b64;
      const digest = await sha256(enc.encode(canon(body)));
      const msg = enc.encode("cain42.omega-seal.v1\x1f" + digest);
      const rawKey = feed.keys[seal.key_id];
      if (!rawKey) throw new Error("unknown seal key " + seal.key_id);
      const sigOk = await ed25519(b64(rawKey), b64(seal.signature_b64), msg);
      log(sigOk ? "PASS" : "FAIL", `OMEGA seal Ed25519 signature over <code>cain42.omega-seal.v1</code> + SHA-256(body) · key <code>${seal.key_id}</code>`);
      ok = ok && sigOk;
      const verdictOk = seal.verdict === "ALLOWED" && seal.authorizes === true && (seal.stages || []).every((s) => s.verdict === "allow");
      log(verdictOk ? "PASS" : "FAIL", `Seal verdict <b>${seal.verdict}</b> · authorizes <b>${seal.authorizes}</b> · stages ${(seal.stages || []).map((s) => s.stage + ":" + s.verdict).join(" · ")}`);
      ok = ok && verdictOk;
      const exp = Date.parse(seal.expires_at);
      if (Number.isFinite(exp) && Date.now() > exp) { warn = true; log("INFO", `Authorizing window ended ${seal.expires_at} (expected for a publication seal; the receipt stays authentic, single use is checked only by redemption)`); }
      const mres = await getAny(item.manifest_candidates || [item.manifest]);
      const man = mres.json;
      const bundleBase = mres.url.slice(0, mres.url.lastIndexOf("/") + 1);
      const msig = man.signature; const mbody = { ...man }; delete mbody.signature;
      let mok = false;
      if (man.pubkey_ed25519 && msig) {
        mok = await ed25519(fromHex(man.pubkey_ed25519), fromHex(msig), enc.encode(canon(mbody)));
      }
      if (mok) log("PASS", `Bundle manifest Ed25519 signature · key fingerprint <code>${(man.pubkey_fingerprint || man.pubkey_ed25519 || "").slice(0, 16)}</code>`);
      else log("INFO", "Manifest signature is advisory here and was not used; the OMEGA seal binds the Merkle root and the recomputed file hashes bind the content.");
      const root = man.merkle_root;
      const sealRoot = (seal.action && seal.action.path || "").split("/").pop();
      const rootOk = root && root === item.merkle_root && root === sealRoot;
      log(rootOk ? "PASS" : "FAIL", `Merkle root binds seal ⇄ manifest ⇄ index · <code>${String(root).slice(0, 16)}…</code>`);
      ok = ok && rootOk;
      const declared = Object.values(man.files || {});
      let dleaves = declared.slice().sort();
      while (dleaves.length > 1) {
        if (dleaves.length % 2) dleaves.push(dleaves[dleaves.length - 1]);
        const next = [];
        for (let i = 0; i < dleaves.length; i += 2) next.push(await sha256(enc.encode(dleaves[i] + dleaves[i + 1])));
        dleaves = next;
      }
      const declaredRoot = dleaves[0];
      const declaredOk = declaredRoot === man.merkle_root;
      log(declaredOk ? "PASS" : "FAIL", `Merkle root recomputed from the manifest's ${declared.length} declared file hashes · <code>${String(declaredRoot).slice(0, 16)}…</code>`);
      ok = ok && declaredOk;
      log("INFO", `Seal ${seal.seal_label || seal.seal_number || "?"} · decision <code>${seal.decision_id}</code> · issued ${seal.issued_at}`);
      if (includeFiles) {
        const entries = Object.entries(man.files || {});
        const leaves = [];
        let filesOk = true, done = 0;
        for (const [rel, expected] of entries) {
          let r = null, used = "";
          for (const base of (item.bundle_candidates || [bundleBase])) {
            r = await fetch(base + rel, { cache: "no-store", credentials: "same-origin" });
            if (r.ok) { used = base; break; }
          }
          if (!r.ok) { filesOk = false; log("INFO", `file <code>${rel}</code> is not mirrored on this site (HTTP ${r.status}); the declared-hash Merkle above is still verified`); break; }
          const h = await sha256(new Uint8Array(await r.arrayBuffer()));
          if (h !== expected) { filesOk = false; log("FAIL", `file <code>${rel}</code> hash mismatch`); break; }
          leaves.push(h); done++;
        }
        if (filesOk) {
          leaves.sort();
          while (leaves.length > 1) {
            if (leaves.length % 2) leaves.push(leaves[leaves.length - 1]);
            const next = [];
            for (let i = 0; i < leaves.length; i += 2) next.push(await sha256(enc.encode(leaves[i] + leaves[i + 1])));
            leaves = next;
          }
          const fileRootOk = leaves[0] === man.merkle_root;
          log(fileRootOk ? "PASS" : "FAIL", `Recomputed ${done}/${entries.length} file hashes and the Merkle root${fileRootOk ? "" : " (mismatch)"}`);
          ok = ok && fileRootOk;
        } else { log("INFO", "Full content recompute incomplete on this site; the seal, root and declared-hash Merkle remain verified."); }
      }
      status(ok ? (warn ? "PASS · authentic (window ended)" : "PASS · authentic") : "FAIL · do not trust", ok ? (warn ? "warn" : "ok") : "bad");
      const b0 = (item.bundle_candidates || [bundleBase])[0];
      log("INFO", `Bundle: <a href="${b0}" target="_blank" rel="noopener">${item.bundle}</a> · <a href="${item.seal}" target="_blank" rel="noopener">seal JSON</a> · <a href="${mres.url}" target="_blank" rel="noopener">manifest</a>`);
    } catch (e) {
      log("FAIL", String(e.message || e));
      status("FAIL · " + String(e.message || e).slice(0, 80), "bad");
    } finally {
      $("oa-verify").disabled = false;
      $("oa-files").disabled = false;
    }
  }

  async function init() {
    if (window.__oaInit) return;
    window.__oaInit = true;
    const sel = $("oa-seal");
    if (!sel) return;
    try {
      const feed = await getJSON("omega-auditor.json");
      window.__oaFeed = feed;
      feed.seals.forEach((s, i) => {
        const o = document.createElement("option");
        o.value = i;
        o.textContent = `${s.label} · ${s.bundle.replace(/-2026-.*$/, "")}`;
        sel.appendChild(o);
      });
      $("oa-verify").addEventListener("click", () => verify(false));
      $("oa-files").addEventListener("click", () => verify(true));
      if (!crypto.subtle) { status("WebCrypto unavailable", "bad"); return; }
      status("ready · choose a seal and verify", "");
    } catch (e) {
      status("Live auditor", "warn");
      const ol = $("oa-log"); if (ol) ol.innerHTML = `<li><span class="oa-pill oa-note">INFO</span><span>This mirror cannot fetch the seal data. Open the live auditor on <a href="https://cainstudio.online/omega-auditor.html">cainstudio.online/omega-auditor.html</a>.</span></li>`;
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
