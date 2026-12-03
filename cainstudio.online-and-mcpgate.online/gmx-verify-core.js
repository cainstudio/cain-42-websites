/* CAIN-42 GBX succession verifier core — WebCrypto only, no CAIN code.
 * Verifies a successor certificate: its signature, the predecessor's signature, and the monotone
 * carry rules (no member dropped, no Merkle root or seal swapped, no NOT_SUPPORTED upgraded).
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
async function verifySig(pubkeyHex, signatureHex, obj) {
  const key = await crypto.subtle.importKey("raw", hexToBytes(pubkeyHex), { name: "Ed25519" }, false, ["verify"]);
  return crypto.subtle.verify({ name: "Ed25519" }, key, hexToBytes(signatureHex),
    new TextEncoder().encode(canon(obj)));
}

export async function verifyGmx({ cert, predecessor, pubkeyHex }) {
  const checks = [];
  const add = (name, ok, detail = "") => checks.push({ check: name, ok: !!ok, detail: String(detail) });

  const sbody = {}; for (const k of Object.keys(cert).sort()) if (k !== "signature") sbody[k] = cert[k];
  const pbody = {}; for (const k of Object.keys(predecessor).sort()) if (k !== "signature") pbody[k] = predecessor[k];
  try { add("successor signature (Ed25519, pinned key)", await verifySig(pubkeyHex, cert.signature, sbody)); }
  catch (e) { add("successor signature (Ed25519, pinned key)", false, e.message); }
  try { add("predecessor signature (Ed25519, pinned key)", await verifySig(pubkeyHex, predecessor.signature, pbody)); }
  catch (e) { add("predecessor signature (Ed25519, pinned key)", false, e.message); }

  add("predecessor scope root matches its block",
    cert.predecessor.scope_root === predecessor.scope_root);

  const prow = Object.fromEntries(predecessor.rows.map(r => [r.name, r]));
  const srow = Object.fromEntries(cert.rows.map(r => [r.name, r]));
  const missing = Object.keys(prow).filter(n => !(n in srow));
  add("no predecessor member is dropped", missing.length === 0, missing.join(","));
  const swapped = Object.keys(prow).filter(n => n in srow &&
    (srow[n].merkle_root !== prow[n].merkle_root || srow[n].seal_number !== prow[n].seal_number ||
     srow[n].seal_verdict !== prow[n].seal_verdict));
  add("no predecessor Merkle root or seal is swapped", swapped.length === 0, swapped.join(","));
  const upgraded = Object.keys(prow).filter(n => prow[n].verdict === "NOT_SUPPORTED" &&
    srow[n] && srow[n].verdict !== "NOT_SUPPORTED");
  add("no NOT_SUPPORTED verdict is upgraded", upgraded.length === 0, upgraded.join(","));

  const added = cert.rows.filter(r => !(r.name in prow));
  add("added members are record-valid", added.every(r => r.record_valid), String(added.length));
  add("added members have an ALLOWED seal and a matching root",
    added.every(r => r.seal_verdict === "ALLOWED" && r.merkle_matches_seal));

  add("one unique row per member",
    cert.rows.length === new Set(cert.rows.map(r => r.name)).size && cert.rows.length === cert.scope.length);
  const root = await sha256Hex(canon(cert.rows.map(r => [r.name, r.merkle_root, r.seal_number])));
  add("scope root recomputes from the rows", root === cert.scope_root, root);
  add("all_valid is the conjunction", cert.all_valid === cert.rows.every(r => r.record_valid));

  const c = cert.counts;
  const sum = f => cert.rows.reduce((a, r) => a + (f(r) || 0), 0);
  add("counts agree with the rows",
    c.bundles === cert.rows.length &&
    c.record_valid === cert.rows.filter(r => r.record_valid).length &&
    c.negative === cert.rows.filter(r => r.negative).length &&
    c.supported === cert.rows.filter(r => r.verdict && !r.negative).length &&
    c.added === added.length && c.carried === Object.keys(prow).length &&
    c.checks_passed === sum(r => r.checks_passed) && c.checks_total === sum(r => r.checks_total));

  add("negatives are labelled and kept",
    cert.rows.every(r => r.negative === (r.verdict === "NOT_SUPPORTED")) && c.negative >= 1);
  add("status line", cert.status === "AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL");
  add("no model calls claimed", cert.model_calls === 0);
  add("external review not claimed", cert.external_review === "NOT_OBTAINED");

  const failed = checks.filter(x => !x.ok).map(x => x.check);
  return { checks, passed: checks.length - failed.length, total: checks.length, failed };
}
