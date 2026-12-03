/* Superorganism Lab — WebCrypto verification of the sealed E370 doctrine, plus quorum arithmetic. */
(() => {
  const BASE = "/proof/bundle/e370-superorganism-doctrine-v2-2026-11-26/";
  const hex = (buf) => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
  const status = document.getElementById("verify-status");
  const detail = document.getElementById("verify-detail");
  async function verify() {
    try {
      if (!(window.crypto && window.crypto.subtle)) throw new Error("WebCrypto unavailable");
      const [manTxt, bodyTxt, repTxt] = await Promise.all([
        fetch(BASE + "E370_MANIFEST.json", { cache: "no-store" }).then(r => { if (!r.ok) throw new Error("manifest HTTP " + r.status); return r.text(); }),
        fetch(BASE + "E370_SIGNED_BODY.json", { cache: "no-store" }).then(r => r.text()),
        fetch(BASE + "E370_RUN_REPORT.json", { cache: "no-store" }).then(r => r.text()),
      ]);
      const man = JSON.parse(manTxt);
      const body = new TextEncoder().encode(bodyTxt);
      const sig = Uint8Array.from(man.signature.match(/../g).map(h => parseInt(h, 16)));
      const pub = Uint8Array.from(man.pubkey_ed25519.match(/../g).map(h => parseInt(h, 16)));
      const key = await crypto.subtle.importKey("raw", pub, { name: "Ed25519" }, false, ["verify"]);
      const sigOk = await crypto.subtle.verify({ name: "Ed25519" }, key, sig, body);
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(repTxt));
      const fileOk = hex(digest) === man.files["E370_RUN_REPORT.json"];
      const signed = JSON.parse(bodyTxt);
      const rootOk = signed.merkle_root === man.merkle_root;
      const ok = sigOk && fileOk && rootOk;
      status.textContent = ok ? "SIGNATURE VALID · FILE HASH MATCHES · DOCTRINE VERIFIED" : "VERIFICATION FAILED";
      detail.textContent = `Ed25519 ${sigOk ? "PASS" : "FAIL"} · run-report SHA-256 ${fileOk ? "PASS" : "FAIL"} · Merkle ${rootOk ? "PASS" : "FAIL"} · verdict ${signed.headline ? "recorded" : "missing"}`;
    } catch (e) {
      status.textContent = "VERIFICATION UNAVAILABLE";
      detail.textContent = String(e && e.message ? e.message : e);
    }
  }
  function quorum() {
    const m = Number(document.getElementById("m").value);
    const rho = Number(document.getElementById("r").value) / 100;
    document.getElementById("mval").textContent = String(m);
    document.getElementById("rval").textContent = Math.round(rho * 100) + "%";
    // 5 oracles, 3 honest sharing the channel, m colluders always lying.
    const liesWithoutChannel = m;
    const liesWithChannel = m + 3;
    const wrong = (liesWithoutChannel > 2.5 ? 1 : 0) * (1 - rho) + (liesWithChannel > 2.5 ? 1 : 0) * rho;
    document.getElementById("wrong").textContent = (100 * wrong).toFixed(0) + "%";
    document.getElementById("measured").textContent = m === 2 && rho >= 0.05 ? "2/24 at 5%" : (m <= 2 && rho === 0 ? "22/24 independent" : "see E366");
  }
  document.getElementById("m").addEventListener("input", quorum);
  document.getElementById("r").addEventListener("input", quorum);
  quorum();
  verify();
})();
