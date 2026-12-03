/* CAIN-42 daily evidence: re-hash proofs in the visitor's browser.
 * A proof's hash is SHA-256 of Python's json.dumps(body, sort_keys=True, separators=(",", ":"), ensure_ascii=True).
 * JSON.parse loses how a number was written (1.0 becomes 1), so this parser keeps every number's exact text and
 * re-emits it, and escapes strings exactly as Python does. No dependencies. Also loaded by the Node test. */
(function (root) {
  "use strict";
  function parse(text) {
    var i = 0;
    function ws() { while (i < text.length && " \t\n\r".indexOf(text[i]) >= 0) i++; }
    function val() {
      ws();
      var c = text[i];
      if (c === "{") {
        i++; var o = {}; ws();
        if (text[i] === "}") { i++; return { t: "o", v: o }; }
        for (;;) {
          ws(); var k = str(); ws();
          if (text[i++] !== ":") throw new Error("expected : at " + i);
          o[k] = val(); ws();
          if (text[i] === ",") { i++; continue; }
          if (text[i++] !== "}") throw new Error("expected } at " + i);
          return { t: "o", v: o };
        }
      }
      if (c === "[") {
        i++; var a = []; ws();
        if (text[i] === "]") { i++; return { t: "a", v: a }; }
        for (;;) {
          a.push(val()); ws();
          if (text[i] === ",") { i++; continue; }
          if (text[i++] !== "]") throw new Error("expected ] at " + i);
          return { t: "a", v: a };
        }
      }
      if (c === '"') return { t: "s", v: str() };
      var m = /^(true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|NaN|-?Infinity)/.exec(text.slice(i, i + 400));
      if (!m) throw new Error("bad token at " + i);
      i += m[0].length;
      return { t: "n", v: m[0] };
    }
    function str() {
      if (text[i] !== '"') throw new Error("expected string at " + i);
      var j = i + 1;
      while (text[j] !== '"') { if (text[j] === "\\") j++; j++; }
      var s = JSON.parse(text.slice(i, j + 1));
      i = j + 1;
      return s;
    }
    var r = val(); ws();
    if (i !== text.length) throw new Error("trailing data at " + i);
    return r;
  }
  function pyStr(s) {
    var out = '"';
    for (var k = 0; k < s.length; k++) {
      var ch = s[k], code = s.charCodeAt(k);
      if (ch === '"') out += '\\"';
      else if (ch === "\\") out += "\\\\";
      else if (ch === "\n") out += "\\n";
      else if (ch === "\r") out += "\\r";
      else if (ch === "\t") out += "\\t";
      else if (ch === "\b") out += "\\b";
      else if (ch === "\f") out += "\\f";
      else if (code < 0x20 || code > 0x7e) out += "\\u" + ("0000" + code.toString(16)).slice(-4);
      else out += ch;
    }
    return out + '"';
  }
  function pyKeyCmp(a, b) {  // Python sorts str keys by code point; JS < compares UTF-16 units (same for the BMP)
    return a < b ? -1 : a > b ? 1 : 0;
  }
  function canon(node) {
    if (node.t === "s") return pyStr(node.v);
    if (node.t === "n") return node.v;
    if (node.t === "a") return "[" + node.v.map(canon).join(",") + "]";
    var keys = Object.keys(node.v).sort(pyKeyCmp);
    return "{" + keys.map(function (k) { return pyStr(k) + ":" + canon(node.v[k]); }).join(",") + "}";
  }
  /* canonical text of the member `key` of the top-level object in `text` (e.g. a proof's "body") */
  function canonMember(text, key) {
    var r = parse(text);
    if (r.t !== "o" || !(key in r.v)) throw new Error("no member " + key);
    return canon(r.v[key]);
  }
  async function sha256hex(s) {
    var d = await (root.crypto || globalThis.crypto).subtle.digest("SHA-256", new TextEncoder().encode(s));
    return Array.from(new Uint8Array(d)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  }
  var api = { parse: parse, canon: canon, canonMember: canonMember, sha256hex: sha256hex };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.CainCanon = api;
})(typeof window !== "undefined" ? window : globalThis);
