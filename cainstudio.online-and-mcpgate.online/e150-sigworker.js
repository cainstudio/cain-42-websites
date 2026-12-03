/* CAIN-42 E150 signature-check worker: a same-origin file so strict Content-Security-Policies (script-src 'self') allow it. */
self.onmessage = async function (e) {
  var d = e.data, te = new TextEncoder();
  function u(h) { var a = new Uint8Array(h.length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(h.substr(2 * i, 2), 16); return a; }
  var k = await crypto.subtle.importKey("raw", u(d.pub), { name: "Ed25519" }, false, ["verify"]), ok = 0;
  for (var i = 0; i < d.items.length; i += 256) {
    var b = d.items.slice(i, i + 256);
    var r = await Promise.all(b.map(function (x) { return crypto.subtle.verify({ name: "Ed25519" }, k, u(x[0]), te.encode(x[1])); }));
    ok += r.filter(Boolean).length;
    self.postMessage({ progress: i + b.length, ok: ok });
  }
  self.postMessage({ done: true, ok: ok });
};
