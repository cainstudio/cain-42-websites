/* CAIN record verifier: checks any CAIN signed record in the browser (or Node 20+), with Web Crypto Ed25519.
 *
 * Two record shapes are recognised:
 *   A. {body, sha256, signature (hex), public_key (hex)}           -- jail receipts, RewardGuard, package watch,
 *      AIUC-1 maps, delegation, held-out, eval runs, redaction, oversight. Canonical form: Python
 *      json.dumps(body, sort_keys=True, separators=(",", ":"), ensure_ascii=False).
 *   B. {..., record_sha256, signature: {public_key_b64, sig_b64}}   -- PROOFLOOP eval / precision / self-audit
 *      records. Canonical form: the record minus record_sha256/signature (and signed_payload_b64), json.dumps
 *      sort_keys + compact separators, ensure_ascii=True.
 * Numbers are re-emitted exactly as written in the file (JSON.parse would turn 1.0 into 1 and break the bytes).
 * The key in the record is checked against a pinned key when one is given; without a pin, a valid signature only
 * proves the record was not changed since whoever holds that key signed it.
 */
(function (root) {
  "use strict";

  // ---- a JSON parser that keeps number lexemes -------------------------------------------------------------
  function parse(text) {
    let i = 0;
    const ws = () => { while (i < text.length && " \t\n\r".includes(text[i])) i++; };
    function val() {
      ws();
      const c = text[i];
      if (c === "{") {
        i++; const o = { t: "o", v: [] }; ws();
        if (text[i] === "}") { i++; return o; }
        for (;;) {
          ws(); const k = str(); ws();
          if (text[i++] !== ":") throw new Error("expected : at " + i);
          o.v.push([k, val()]); ws();
          if (text[i] === ",") { i++; continue; }
          if (text[i++] !== "}") throw new Error("expected } at " + i);
          return o;
        }
      }
      if (c === "[") {
        i++; const a = { t: "a", v: [] }; ws();
        if (text[i] === "]") { i++; return a; }
        for (;;) {
          a.v.push(val()); ws();
          if (text[i] === ",") { i++; continue; }
          if (text[i++] !== "]") throw new Error("expected ] at " + i);
          return a;
        }
      }
      if (c === '"') return { t: "s", v: str() };
      const m = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(text.slice(i));
      if (m) { i += m[0].length; return { t: "n", v: m[0] }; }
      for (const [w, t, v] of [["true", "b", true], ["false", "b", false], ["null", "z", null]])
        if (text.startsWith(w, i)) { i += w.length; return { t, v }; }
      throw new Error("bad JSON at " + i);
    }
    function str() {
      if (text[i] !== '"') throw new Error("expected string at " + i);
      let j = i + 1;
      while (text[j] !== '"') { if (text[j] === "\\") j++; j++; if (j >= text.length) throw new Error("open string"); }
      const s = JSON.parse(text.slice(i, j + 1)); i = j + 1; return s;
    }
    const out = val(); ws();
    if (i !== text.length) throw new Error("trailing data");
    return out;
  }

  // ---- Python-compatible canonical serialisation ----------------------------------------------------------
  function pyStr(s, ascii) {
    let out = '"';
    for (const ch of s) {
      const c = ch.codePointAt(0);
      if (ch === '"') out += '\\"';
      else if (ch === "\\") out += "\\\\";
      else if (ch === "\n") out += "\\n";
      else if (ch === "\r") out += "\\r";
      else if (ch === "\t") out += "\\t";
      else if (ch === "\b") out += "\\b";
      else if (ch === "\f") out += "\\f";
      else if (c < 0x20 || (ascii && c > 0x7e)) {
        if (c > 0xffff) { const h = Math.floor((c - 0x10000) / 0x400) + 0xd800, l = ((c - 0x10000) % 0x400) + 0xdc00;
          out += "\\u" + h.toString(16).padStart(4, "0") + "\\u" + l.toString(16).padStart(4, "0"); }
        else out += "\\u" + c.toString(16).padStart(4, "0");
      } else out += ch;
    }
    return out + '"';
  }
  function canon(n, ascii) {
    switch (n.t) {
      case "o": return "{" + n.v.slice().sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
        .map(([k, v]) => pyStr(k, ascii) + ":" + canon(v, ascii)).join(",") + "}";
      case "a": return "[" + n.v.map((x) => canon(x, ascii)).join(",") + "]";
      case "s": return pyStr(n.v, ascii);
      case "n": return n.v;
      case "b": return n.v ? "true" : "false";
      default: return "null";
    }
  }
  const get = (o, k) => (o && o.t === "o" ? (o.v.find(([kk]) => kk === k) || [])[1] : undefined);
  const plain = (n) => (n === undefined ? undefined : n.t === "s" || n.t === "b" ? n.v : n.t === "n" ? Number(n.v) :
    n.t === "z" ? null : n.t === "a" ? n.v.map(plain) : Object.fromEntries(n.v.map(([k, v]) => [k, plain(v)])));
  const hex = (h) => Uint8Array.from(h.match(/../g) || [], (x) => parseInt(x, 16));
  const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const toHex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
  const subtle = (root.crypto || globalThis.crypto).subtle;

  async function sha256Hex(bytes) { return toHex(await subtle.digest("SHA-256", bytes)); }
  async function edVerify(pub, sig, msg) {
    try {
      const k = await subtle.importKey("raw", pub, { name: "Ed25519" }, false, ["verify"]);
      return await subtle.verify({ name: "Ed25519" }, k, sig, msg);
    } catch (e) { return false; }
  }

  async function verifyRecord(text, pinned) {
    const checks = [];
    const add = (name, ok, detail) => checks.push({ name, ok, detail: detail || "" });
    let tree;
    try { tree = parse(text.trim()); } catch (e) { return { ok: false, format: "unreadable", checks: [{ name: "JSON", ok: false, detail: e.message }] }; }
    const enc = new TextEncoder();
    let format, pubBytes, sigBytes, payload, claimedHash;
    const body = get(tree, "body"), sigN = get(tree, "signature");
    if (body && sigN && sigN.t === "s") {
      format = "A";
      payload = enc.encode(canon(body, false));
      claimedHash = plain(get(tree, "sha256"));
      pubBytes = hex(String(plain(get(tree, "public_key")) || ""));
      sigBytes = hex(sigN.v);
    } else if (sigN && sigN.t === "o" && get(tree, "record_sha256")) {
      format = "B";
      const rest = { t: "o", v: tree.v.filter(([k]) => !["record_sha256", "signature", "signed_payload_b64"].includes(k)) };
      payload = enc.encode(canon(rest, true));
      claimedHash = plain(get(tree, "record_sha256"));
      pubBytes = b64(String(plain(get(sigN, "public_key_b64")) || ""));
      sigBytes = b64(String(plain(get(sigN, "sig_b64")) || ""));
    } else {
      return { ok: false, format: "unknown", checks: [{ name: "FORMAT", ok: false, detail: "not a CAIN signed record" }] };
    }
    const h = await sha256Hex(payload);
    add("HASH", h === claimedHash, h.slice(0, 16) + "...");
    add("SIG", await edVerify(pubBytes, sigBytes, payload), "Ed25519");
    const keyHex = toHex(pubBytes), keyFp = "SHA256:" + (await sha256Hex(pubBytes));
    if (pinned) {
      const p = pinned.trim();
      add("PIN", p === keyHex || p === keyFp || p === btoa(String.fromCharCode(...pubBytes)), "pinned key matches");
    } else add("PIN", true, "no key pinned: the signature proves integrity, not who signed");
    const b = plain(body || tree) || {};
    return { ok: checks.every((c) => c.ok), format, checks, key_fingerprint: keyFp,
             schema: b.schema || null, verdict: b.verdict || b.status || null };
  }

  const api = { verifyRecord, _canon: (t, a) => canon(parse(t), a) };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.CainVerify = api;
})(typeof window !== "undefined" ? window : globalThis);
