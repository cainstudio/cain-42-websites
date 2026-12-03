/* CAIN-42 GMA certificate verifier core — WebCrypto only, no CAIN code.
 * Works in a browser (module) and in Node (>=20). The caller supplies the pinned public key.
 */
function canonValue(v) {
  if (v === null || typeof v !== "object") return v;
  if (Array.isArray(v)) return v.map(canonValue);
  const out = {};
  for (const k of Object.keys(v).sort()) out[k] = canonValue(v[k]);
  return out;
}
export function canon(v) { return JSON.stringify(canonValue(v)); }

function hexToBytes(hex) {
  if (hex.length % 2) throw new Error("odd hex");
  const b = new Uint8Array(hex.length / 2);
  for (let i = 0; i < b.length; i++) b[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return b;
}
function bytesToHex(b) { return [...b].map(x => x.toString(16).padStart(2, "0")).join(""); }

async function sha256Hex(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return bytesToHex(new Uint8Array(d));
}

export async function verifyGma({ cert, scope, snapshot, pubkeyHex }) {
  const checks = [];
  const add = (name, ok, detail = "") => checks.push({ check: name, ok: !!ok, detail: String(detail) });

  const body = {};
  for (const k of Object.keys(cert).sort()) if (k !== "signature") body[k] = cert[k];

  try {
    const key = await crypto.subtle.importKey("raw", hexToBytes(pubkeyHex),
      { name: "Ed25519" }, false, ["verify"]);
    const ok = await crypto.subtle.verify({ name: "Ed25519" }, key,
      hexToBytes(cert.signature), new TextEncoder().encode(canon(body)));
    add("certificate signature (Ed25519, pinned key)", ok);
  } catch (e) {
    add("certificate signature (Ed25519, pinned key)", false, e.message);
  }

  const rows = cert.rows;
  const root = await sha256Hex(canon(rows.map(r => [r.name, r.merkle_root, r.seal_number])));
  add("scope root recomputes from the rows", root === cert.scope_root, root);
  add("scope file matches the certificate",
    scope.scope_root === cert.scope_root &&
    JSON.stringify(scope.scope) === JSON.stringify(cert.scope));

  add("one unique row per bundle",
    rows.length === cert.scope.length &&
    JSON.stringify(rows.map(r => r.name).sort()) === JSON.stringify([...cert.scope].sort()));

  const bound = rows.every(r => {
    const s = snapshot.entries[r.name];
    return s && s.seal_number === r.seal_number && s.merkle_root === r.merkle_root &&
           s.verdict === r.seal_verdict;
  });
  add("every row is bound to the seal snapshot", bound);
  add("every seal is ALLOWED", rows.every(r => r.seal_verdict === "ALLOWED"));
  add("every Merkle root matches its seal", rows.every(r => r.merkle_matches_seal));
  add("every auditor exited 0 from a clean copy", rows.every(r => r.verifier_exit === 0));
  add("record_valid is implied by exit 0, seal and root",
    rows.every(r => r.record_valid === (r.verifier_exit === 0 && r.seal_verdict === "ALLOWED" && r.merkle_matches_seal)));
  add("all_valid is the conjunction", cert.all_valid === rows.every(r => r.record_valid));

  const c = cert.counts;
  const sum = (f) => rows.reduce((a, r) => a + (f(r) || 0), 0);
  add("counts agree with the rows",
    c.bundles === rows.length &&
    c.record_valid === rows.filter(r => r.record_valid).length &&
    c.negative === rows.filter(r => r.negative).length &&
    c.supported === rows.filter(r => r.verdict && !r.negative).length &&
    c.checks_passed === sum(r => r.checks_passed) &&
    c.checks_total === sum(r => r.checks_total));

  add("negatives are labelled and kept",
    rows.every(r => r.negative === (r.verdict === "NOT_SUPPORTED")) && c.negative >= 1);
  add("status line", cert.status === "AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL");
  add("no model calls claimed", cert.model_calls === 0);
  add("external review not claimed", cert.external_review === "NOT_OBTAINED");

  const failed = checks.filter(c_ => !c_.ok).map(c_ => c_.check);
  return { checks, passed: checks.length - failed.length, total: checks.length, failed };
}
