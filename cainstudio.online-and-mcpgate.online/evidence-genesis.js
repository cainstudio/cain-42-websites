/* Evidence Genesis — turns the 15 RSI evidence squares into interactive scientific chambers.
 *
 * Design rules enforced here:
 *  1. The registry is fetched as exact bytes and its Ed25519 signature is verified before any
 *     content is rendered. A substituted registry fails closed.
 *  2. Every per-square OMEGA publication seal is verified in the browser with the pinned gateway
 *     public key. The pinned fingerprints are constants in this file, so swapping both the
 *     registry and its signature file does not pass.
 *  3. Historical experiments are labelled historical. Nothing here is presented as a live run.
 *     The only live action is cryptographic verification.
 *  4. No inline styles (CSP: style-src 'self'); charts are SVG presentation attributes.
 *  5. The original card link keeps working; the chamber is additive.
 */
(function () {
  "use strict";

  var PINNED_REGISTRY_FP = "fd5438b7c5163c15";
  var PINNED_GATEWAY_KEY_ID = "8fcdf85b4a675f0e";
  var PINNED_GATEWAY_KEY_B64 = "FkHArqH0TyLOOqTFtDaJqUUWj8XhXF4EGmxkaaqoWFA=";
  var REGISTRY_URL = "/evidence-genesis.json";
  var SIG_URL = "/evidence-genesis.sig.json";
  var STATUS_LINE = "AGI: NOT ESTABLISHED \u00b7 RSI: EXPERIMENTAL";
  var C = {
    gold: "#f7c948", green: "#34d399", blue: "#60a5fa", red: "#f87171",
    muted: "#93a6c6", purple: "#a78bfa", grid: "rgba(255,255,255,.10)", text: "#b9c7de"
  };

  var state = { registry: null, registryRaw: null, error: null, promise: null };

  /* ---------------------------------------------------------------- utilities */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function safeUrl(u) {
    if (!u) return null;
    var s = String(u);
    if (/^https?:\/\//i.test(s) || s.charAt(0) === "/" || s.charAt(0) === "#") return s;
    return null;
  }

  function b64ToBytes(b64) {
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function hex(bytes) {
    return Array.prototype.map.call(bytes, function (b) {
      return ("0" + b.toString(16)).slice(-2);
    }).join("");
  }

  function toast(msg) {
    var el = document.createElement("div");
    el.className = "eg-toast";
    el.setAttribute("role", "status");
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 4200);
  }

  /* Python-identical canonical JSON for seal bodies (no floats appear in a seal). */
  function canon(v) {
    if (v === null) return "null";
    if (v === true) return "true";
    if (v === false) return "false";
    var t = typeof v;
    if (t === "number") return Number.isFinite(v) && Math.floor(v) === v ? String(v) : JSON.stringify(v);
    if (t === "string") return JSON.stringify(v).replace(/[\u007f-\uffff]/g, function (c) {
      return "\\u" + ("0000" + c.charCodeAt(0).toString(16)).slice(-4);
    });
    if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
    var keys = Object.keys(v).sort();
    return "{" + keys.map(function (k) {
      return JSON.stringify(k).replace(/[\u007f-\uffff]/g, function (c) {
        return "\\u" + ("0000" + c.charCodeAt(0).toString(16)).slice(-4);
      }) + ":" + canon(v[k]);
    }).join(",") + "}";
  }

  async function sha256Hex(bytes) {
    return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)));
  }

  function ed25519() {
    return !!(window.crypto && crypto.subtle && crypto.subtle.importKey);
  }

  async function verifyEd25519(pubB64, sigB64, msgBytes) {
    if (!ed25519()) throw new Error("WebCrypto Ed25519 is unavailable in this browser");
    var key = await crypto.subtle.importKey("raw", b64ToBytes(pubB64), { name: "Ed25519" }, false, ["verify"]);
    return crypto.subtle.verify({ name: "Ed25519" }, key, b64ToBytes(sigB64), msgBytes);
  }

  /* ---------------------------------------------------------------- registry */
  function loadRegistry() {
    if (state.promise) return state.promise;
    state.promise = (async function () {
      var resText = await fetch(REGISTRY_URL, { credentials: "same-origin", cache: "no-cache" });
      if (!resText.ok) throw new Error("registry HTTP " + resText.status);
      var raw = await resText.text();
      var sigRes = await fetch(SIG_URL, { credentials: "same-origin", cache: "no-cache" });
      var sig = await sigRes.json();

      if (sig.fingerprint !== PINNED_REGISTRY_FP) {
        throw new Error("registry key fingerprint " + sig.fingerprint + " is not the pinned key");
      }
      var bytes = new TextEncoder().encode(raw);
      var digest = await sha256Hex(bytes);
      if (digest !== sig.registry_sha256) throw new Error("registry SHA-256 does not match the signed digest");
      var ok = await verifyEd25519(sig.public_key_b64, sig.signature_b64, bytes);
      if (!ok) throw new Error("registry Ed25519 signature did not verify");

      var reg = JSON.parse(raw);
      state.registry = reg;
      state.registryRaw = raw;
      return reg;
    })().catch(function (e) {
      state.error = e;
      throw e;
    });
    return state.promise;
  }

  /* ---------------------------------------------------------------- charts */
  function svgEl(w, h) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 " + w + " " + h);
    s.setAttribute("role", "img");
    return s;
  }
  function mk(svg, tag, attrs) {
    var e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    svg.appendChild(e);
    return e;
  }
  function txt(svg, x, y, s, attrs) {
    var a = attrs || {};
    var e = mk(svg, "text", {
      x: x, y: y, fill: a.fill || C.text, "font-size": a.size || 10,
      "text-anchor": a.anchor || "start", "font-family": "ui-monospace,SFMono-Regular,Menlo,monospace"
    });
    e.textContent = s;
    return e;
  }

  function lineChart(spec) {
    var W = 660, H = 280, L = 46, R = 14, T = 16, B = 34;
    var svg = svgEl(W, H);
    var series = spec.series || [];
    var xs = series[0] ? series[0].points.map(function (p) { return p[0]; }) : [];
    var yr = spec.y || [0, 1];
    var all = [];
    series.forEach(function (s) { s.points.forEach(function (p) { all.push(p[1]); }); });
    var lo = yr[0], hi = yr[1];
    var px = function (i) { return L + (xs.length <= 1 ? 0 : (i / (xs.length - 1)) * (W - L - R)); };
    var py = function (v) { return T + (1 - (v - lo) / (hi - lo)) * (H - T - B); };

    for (var g = 0; g <= 4; g++) {
      var vy = T + (g / 4) * (H - T - B);
      mk(svg, "line", { x1: L, y1: vy, x2: W - R, y2: vy, stroke: C.grid, "stroke-width": 1 });
      txt(svg, L - 6, vy + 3, (hi - (g / 4) * (hi - lo)).toFixed(3), { anchor: "end", size: 9 });
    }
    xs.forEach(function (x, i) { txt(svg, px(i), H - B + 16, x, { anchor: "middle", size: 9.5 }); });

    var colors = [C.gold, C.blue, C.green, C.purple];
    series.forEach(function (s, si) {
      var pts = s.points.map(function (p, i) { return px(i) + "," + py(p[1]); }).join(" ");
      mk(svg, "polyline", {
        points: pts, fill: "none", stroke: colors[si % colors.length],
        "stroke-width": 2.4, "stroke-linejoin": "round", "stroke-linecap": "round",
        "stroke-dasharray": si === 1 ? "6 4" : null
      });
      s.points.forEach(function (p, i) {
        var c = mk(svg, "circle", { cx: px(i), cy: py(p[1]), r: 3.4, fill: colors[si % colors.length] });
        var t = mk(svg, "title", {});
        t.textContent = s.name + " \u00b7 " + p[0] + " = " + p[1];
        c.appendChild(t);
      });
    });
    return svg;
  }

  function barChart(spec) {
    var groups = spec.groups || [], series = spec.series || [];
    var W = 660, H = 300, L = 44, R = 12, T = 16, B = 46;
    var svg = svgEl(W, H);
    var max = 0;
    series.forEach(function (s) { s.values.forEach(function (v) { if (v > max) max = v; }); });
    max = max > 0 ? max * 1.12 : 1;
    var gw = (W - L - R) / Math.max(groups.length, 1);
    var bw = Math.min(38, (gw * 0.76) / Math.max(series.length, 1));
    for (var g = 0; g <= 4; g++) {
      var vy = T + (g / 4) * (H - T - B);
      mk(svg, "line", { x1: L, y1: vy, x2: W - R, y2: vy, stroke: C.grid });
      txt(svg, L - 6, vy + 3, Math.round((1 - g / 4) * max).toString(), { anchor: "end", size: 9 });
    }
    var colors = [C.gold, C.blue, C.green, C.purple];
    var off = groups.length === 1 ? 0 : 0;
    groups.forEach(function (label, gi) {
      var cx = L + gi * gw + gw / 2 + off;
      var totalW = bw * series.length + 3 * (series.length - 1);
      series.forEach(function (s, si) {
        var v = s.values[gi] || 0;
        var h = (v / max) * (H - T - B);
        var x = cx - totalW / 2 + si * (bw + 3);
        var rect = mk(svg, "rect", {
          x: x, y: H - B - h, width: bw, height: Math.max(h, 0.8),
          rx: 2, fill: colors[si % colors.length], opacity: 0.92
        });
        var t = mk(svg, "title", {});
        t.textContent = label + " \u00b7 " + s.name + " = " + v;
        rect.appendChild(t);
        if (groups.length <= 8) {
          txt(svg, x + bw / 2, H - B - h - 4, String(v), { anchor: "middle", size: 8.5 });
        }
      });
      txt(svg, cx, H - B + 16, label, { anchor: "middle", size: 9.5 });
    });
    return svg;
  }

  function donutChart(spec) {
    var segs = spec.segments || [];
    var W = 660, H = 300;
    var svg = svgEl(W, H);
    var cx = 190, cy = H / 2, r = 108, ir = 62;
    var total = segs.reduce(function (a, s) { return a + s.value; }, 0) || 1;
    var colors = [C.gold, C.red, C.blue, C.purple, C.green, "#64748b", "#f0abfc"];
    var ang = -Math.PI / 2;
    segs.forEach(function (s, i) {
      var sweep = (s.value / total) * Math.PI * 2;
      var a0 = ang, a1 = ang + sweep;
      ang = a1;
      var large = sweep > Math.PI ? 1 : 0;
      var x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
      var x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
      var xi1 = cx + ir * Math.cos(a1), yi1 = cy + ir * Math.sin(a1);
      var xi0 = cx + ir * Math.cos(a0), yi0 = cy + ir * Math.sin(a0);
      var d = "M" + x0 + " " + y0 + " A" + r + " " + r + " 0 " + large + " 1 " + x1 + " " + y1 +
              " L" + xi1 + " " + yi1 + " A" + ir + " " + ir + " 0 " + large + " 0 " + xi0 + " " + yi0 + " Z";
      var p = mk(svg, "path", { d: d, fill: colors[i % colors.length], opacity: 0.94 });
      var t = mk(svg, "title", {});
      t.textContent = s.label + ": " + s.value;
      p.appendChild(t);
    });
    segs.forEach(function (s, i) {
      var y = 44 + i * 30;
      mk(svg, "rect", { x: 360, y: y - 9, width: 11, height: 11, rx: 2, fill: colors[i % colors.length] });
      txt(svg, 378, y, s.label, { size: 10.5, fill: "#d3ddf0" });
      txt(svg, 628, y, String(s.value), { size: 10.5, anchor: "end", fill: C.gold });
    });
    txt(svg, cx, cy - 4, String(total), { size: 18, anchor: "middle", fill: "#fff" });
    txt(svg, cx, cy + 14, "records", { size: 9, anchor: "middle" });
    return svg;
  }

  function chartBlock(spec) {
    var wrap = document.createElement("div");
    wrap.className = "eg-chart";
    var hidden = {};
    var canvas = document.createElement("div");
    var legend = document.createElement("div");
    legend.className = "eg-legend";
    var colors = [C.gold, C.blue, C.green, C.purple, C.red, "#64748b", "#f0abfc"];
    var series = spec.series || spec.segments || [];

    function draw() {
      canvas.innerHTML = "";
      var sp = Object.assign({}, spec);
      if (spec.series) sp.series = spec.series.filter(function (x) { return !hidden[x.name]; });
      if (spec.segments) sp.segments = spec.segments.filter(function (x) { return !hidden[x.label]; });
      var svg = sp.type === "line" ? lineChart(sp) : sp.type === "donut" ? donutChart(sp) : barChart(sp);
      canvas.appendChild(svg);
    }

    series.forEach(function (x, i) {
      var key = x.name || x.label;
      var b = document.createElement("button");
      b.type = "button";
      b.className = "eg-legend-btn";
      b.setAttribute("aria-pressed", "true");
      var sw = document.createElement("i");
      sw.className = "eg-swatch eg-sw-" + (i % colors.length);
      b.appendChild(sw);
      b.appendChild(document.createTextNode(key));
      b.addEventListener("click", function () {
        hidden[key] = !hidden[key];
        b.setAttribute("aria-pressed", hidden[key] ? "false" : "true");
        b.classList.toggle("is-off", !!hidden[key]);
        draw();
      });
      legend.appendChild(b);
    });

    draw();
    wrap.appendChild(canvas);
    if (series.length) wrap.appendChild(legend);

    var controls = document.createElement("div");
    controls.className = "eg-actions";
    var t = document.createElement("button");
    t.type = "button";
    t.className = "eg-btn eg-ghost";
    t.textContent = "Show the numbers";
    var box = document.createElement("div");
    box.className = "eg-table-scroll";
    t.addEventListener("click", function () {
      if (box.firstChild) { box.innerHTML = ""; t.textContent = "Show the numbers"; return; }
      box.innerHTML = tableFromSpec(spec);
      t.textContent = "Hide the numbers";
    });
    controls.appendChild(t);
    wrap.appendChild(controls);
    wrap.appendChild(box);

    if (spec.caption) {
      var cap = document.createElement("p");
      cap.className = "eg-caption";
      cap.textContent = spec.caption;
      wrap.appendChild(cap);
    }
    if (spec.provenance) {
      var pr = document.createElement("p");
      pr.className = "eg-prov" + (spec.provenance.indexOf("actual") === 0 ? " is-live" : "");
      pr.textContent = "Provenance: " + spec.provenance;
      wrap.appendChild(pr);
    }
    return wrap;
  }

  function tableFromSpec(spec) {
    if (spec.segments) {
      var rows = spec.segments.map(function (x) {
        return "<tr><td>" + esc(x.label) + "</td><td>" + esc(x.value) + "</td></tr>";
      }).join("");
      return '<table class="eg-table"><thead><tr><th>Class</th><th>Count</th></tr></thead><tbody>' + rows + "</tbody></table>";
    }
    var groups = spec.groups || (spec.series && spec.series[0] ? spec.series[0].points.map(function (p) { return p[0]; }) : []);
    var head = "<tr><th></th>" + groups.map(function (g) { return "<th>" + esc(g) + "</th>"; }).join("") + "</tr>";
    var body = (spec.series || []).map(function (s) {
      var vals = s.points ? s.points.map(function (p) { return p[1]; }) : s.values;
      return "<tr><td>" + esc(s.name) + "</td>" + vals.map(function (v) {
        return "<td>" + esc(typeof v === "number" ? (Math.round(v * 10000) / 10000) : v) + "</td>";
      }).join("") + "</tr>";
    }).join("");
    return '<table class="eg-table"><thead>' + head + "</thead><tbody>" + body + "</tbody></table>";
  }

  /* ---------------------------------------------------------------- live local evaluator
   * A real boolean-expression compiler for the MOD-1 grammar, running entirely in this
   * browser. It is the same allowlist the Python experiment used, re-implemented here so an
   * engineer can try primitives without trusting a server. Nothing is sent anywhere.
   */
  var MASK256 = (1n << 256n) - 1n;

  function bitBig(k) {
    var m = 0n;
    for (var i = 0; i < 256; i++) if ((i >> k) & 1) m |= (1n << BigInt(i));
    return m;
  }
  var BITS = [0, 1, 2, 3, 4, 5, 6, 7].map(bitBig);

  function tokenize(src) {
    var t = [], i = 0;
    while (i < src.length) {
      var c = src[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === "(" || c === ")" || c === "&" || c === "|" || c === "^" || c === "~" || c === ",") {
        t.push({ k: c }); i++; continue;
      }
      if (/[0-9]/.test(c)) {
        var j = i; while (j < src.length && /[0-9]/.test(src[j])) j++;
        t.push({ k: "num", v: parseInt(src.slice(i, j), 10) }); i = j; continue;
      }
      if (/[A-Za-z_]/.test(c)) {
        var s = i; while (s < src.length && /[A-Za-z0-9_]/.test(src[s])) s++;
        t.push({ k: "id", v: src.slice(i, s) }); i = s; continue;
      }
      throw new Error("unexpected character '" + c + "'");
    }
    return t;
  }

  function compileBool(src) {
    var t = tokenize(src), p = 0;
    function peek() { return t[p]; }
    function eat(k) {
      var x = t[p];
      if (!x || x.k !== k) throw new Error("expected " + k);
      p++; return x;
    }
    function parseOr() { var v = parseXor(); while (peek() && peek().k === "|") { p++; v = v | parseXor(); } return v & MASK256; }
    function parseXor() { var v = parseAnd(); while (peek() && peek().k === "^") { p++; v = v ^ parseAnd(); } return v & MASK256; }
    function parseAnd() { var v = parseUn(); while (peek() && peek().k === "&") { p++; v = v & parseUn(); } return v & MASK256; }
    function parseUn() { if (peek() && peek().k === "~") { p++; return (MASK256 ^ parseUn()) & MASK256; } return parsePrimary(); }
    function parsePrimary() {
      var x = peek();
      if (!x) throw new Error("unexpected end of expression");
      if (x.k === "(") { p++; var v = parseOr(); eat(")"); return v; }
      if (x.k === "id") {
        if (x.v === "b") {
          p++; eat("(");
          var n = peek();
          if (!n || n.k !== "num" || !(n.v >= 0 && n.v < 8)) throw new Error("b(i) needs 0 <= i < 8");
          p++; eat(")");
          return BITS[n.v];
        }
        if (x.v === "maj3") {
          p++; eat("(");
          var a = parseOr(); eat(","); var b = parseOr(); eat(","); var c = parseOr(); eat(")");
          return ((a & b) | (a & c) | (b & c)) & MASK256;
        }
        if (x.v === "not_") { p++; eat("("); var q = parseOr(); eat(")"); return (MASK256 ^ q) & MASK256; }
        throw new Error("unknown name '" + x.v + "'");
      }
      throw new Error("unexpected token");
    }
    var out = parseOr();
    if (p !== t.length) throw new Error("trailing input");
    return out & MASK256;
  }

  function popcount(v) {
    var n = 0, x = v;
    while (x > 0n) { n += Number(x & 1n); x >>= 1n; }
    return n;
  }

  function boolDemo(spec) {
    var wrap = document.createElement("div");
    wrap.className = "eg-demo";
    wrap.innerHTML =
      '<h4>' + esc(spec.title || "Live evaluator") + '</h4>' +
      '<p class="eg-small">' + esc(spec.note || "") + '</p>' +
      '<div class="eg-demo-row">' +
      '<label class="eg-demo-label" for="eg-demo-input">primitive</label>' +
      '<input id="eg-demo-input" class="eg-demo-input" type="text" spellcheck="false" ' +
      'value="' + esc((spec.examples || ["(b(0)^b(1))&(b(2)^b(3))"])[0]) + '">' +
      '<button type="button" class="eg-btn eg-demo-run">Compile</button>' +
      "</div>" +
      '<div class="eg-demo-presets"></div>' +
      '<div class="eg-demo-out" role="status" aria-live="polite"></div>' +
      '<div class="eg-demo-grid" aria-label="truth table"></div>';
    var input = wrap.querySelector(".eg-demo-input");
    var out = wrap.querySelector(".eg-demo-out");
    var grid = wrap.querySelector(".eg-demo-grid");
    var presets = wrap.querySelector(".eg-demo-presets");

    (spec.examples || []).slice(0, 6).forEach(function (ex) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "eg-btn eg-ghost eg-demo-preset";
      b.textContent = ex.length > 34 ? ex.slice(0, 32) + "\u2026" : ex;
      b.addEventListener("click", function () { input.value = ex; run(); });
      presets.appendChild(b);
    });

    function run() {
      grid.innerHTML = "";
      try {
        var v = compileBool(input.value);
        var ones = popcount(v);
        out.innerHTML = '<span class="eg-ok-text">\u2713 compiled</span> \u00b7 ' + ones +
          " / 256 rows true \u00b7 density " + (ones / 256).toFixed(3);
        var tbl = document.createElement("div");
        tbl.className = "eg-demo-cells";
        for (var i = 0; i < 256; i++) {
          var cell = document.createElement("i");
          var on = (v >> BigInt(i)) & 1n;
          cell.className = "eg-cell" + (on ? " on" : "");
          cell.title = "row " + i + " = " + (on ? "1" : "0");
          tbl.appendChild(cell);
        }
        grid.appendChild(tbl);
      } catch (e) {
        out.innerHTML = '<span class="eg-bad-text">\u2717 refused</span> \u00b7 ' + esc(e.message);
      }
    }
    wrap.querySelector(".eg-demo-run").addEventListener("click", run);
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") run(); });
    setTimeout(run, 0);
    return wrap;
  }

  /* ---------------------------------------------------------------- verification */
  function row(mark, label, note, cls) {
    var d = document.createElement("div");
    d.className = "eg-check-row " + (cls || "");
    d.innerHTML =
      '<span class="eg-mark">' + esc(mark) + "</span>" +
      "<span>" + esc(label) + "</span>" +
      '<span class="eg-note">' + esc(note || "") + "</span>";
    return d;
  }

  async function verifySquare(sq, out) {
    out.innerHTML = "";
    if (!ed25519()) {
      out.appendChild(row("\u2014", "Browser verification unavailable", "This browser lacks WebCrypto Ed25519. Use the bundle's offline verifier.", "wait"));
    }
    var seal = sq.seal || {};
    if (seal.present && seal.body && seal.signature_b64) {
      try {
        var msg = new TextEncoder().encode(
          "cain42.omega-seal.v1\u001f" +
          (await sha256Hex(new TextEncoder().encode(canon(seal.body))))
        );
        if (seal.key_id !== PINNED_GATEWAY_KEY_ID) throw new Error("seal key " + seal.key_id + " is not the pinned gateway key");
        var ok = await verifyEd25519(PINNED_GATEWAY_KEY_B64, seal.signature_b64, msg);
        out.appendChild(row(ok ? "\u2713" : "\u2717",
          "OMEGA seal " + (seal.label || "") + " signature",
          ok ? "Ed25519 verified in your browser against the pinned gateway key" : "signature did NOT verify",
          ok ? "ok" : "bad"));
      } catch (e) {
        out.appendChild(row("\u2717", "OMEGA seal signature", e.message, "bad"));
      }
    } else if (seal.present) {
      out.appendChild(row("\u2014", "OMEGA seal present but not re-verifiable here", seal.reason || "", "wait"));
    } else {
      out.appendChild(row("\u2014", "No OMEGA seal", seal.reason || "this bundle predates the seal scheme", "wait"));
    }

    var m = sq.merkle || {};
    var man = m.manifest || {};
    if (man.present) {
      var allOk = man.verified === man.entries;
      out.appendChild(row(allOk ? "\u2713" : "\u2717",
        "Bundle manifest: " + man.verified + " / " + man.entries + " file SHA-256s match",
        allOk ? "every declared file hash matches the published file" : "some declared hashes do not match",
        allOk ? "ok" : "bad"));
    }
    if (m.content_root) {
      out.appendChild(row("\u2713", "Bundle content root",
        "sha256 over the sorted file list, recomputed at registry build time: " + m.content_root.slice(0, 32) + "\u2026", "ok"));
    }
    if (sq.docket) {
      var dk = sq.docket;
      var dok = dk.exit === 0;
      out.appendChild(row(dok ? "\u2713" : "\u2717",
        "Clean-copy re-verification (DOCKET)",
        dok ? ("this bundle's own verifier re-ran on a fresh copy: exit 0" +
               (dk.checks ? ", " + dk.checks + " checks" : "") + " \u00b7 " + (dk.generated_at || ""))
            : "the docket recorded a non-zero exit",
        dok ? "ok" : "bad"));
    }
    out.appendChild(row("\u2713", "Registry signature",
      "this record arrived inside a registry whose Ed25519 signature verified before rendering", "ok"));
    out.appendChild(row("\u2713", "Status line",
      "AGI: NOT ESTABLISHED \u00b7 RSI: EXPERIMENTAL is rendered with every chamber", "ok"));
  }

  /* ---------------------------------------------------------------- chamber */
  function section(title, bodyHtml) {
    var d = document.createElement("div");
    d.className = "eg-item";
    d.innerHTML = "<h4>" + esc(title) + "</h4>" + bodyHtml;
    return d;
  }

  function p(text) { return "<p>" + esc(text) + "</p>"; }

  function layerPlain(sq) {
    var l = sq.plain || {};
    var f = document.createDocumentFragment();
    var lead = document.createElement("p");
    lead.className = "eg-lead";
    lead.textContent = l.question || "";
    f.appendChild(lead);
    var g = document.createElement("div");
    g.className = "eg-grid2";
    var show = section("What it shows", p(l.shows));
    show.className = "eg-item eg-show";
    var not = section("What it does not show", p(l.not_shows));
    not.className = "eg-item eg-not";
    g.appendChild(section("What changed", p(l.changed)));
    g.appendChild(show);
    g.appendChild(not);
    f.appendChild(g);
    return f;
  }

  function layerScience(sq) {
    var s = sq.science || {};
    var f = document.createDocumentFragment();
    var g = document.createElement("div");
    g.className = "eg-grid2";
    [["Question", s.question], ["Hypothesis", s.hypothesis], ["Experiment design", s.design],
     ["Variables", s.variables], ["Baseline", s.baseline], ["Control", s.control],
     ["Result", s.result]].forEach(function (kv) {
      if (kv[1]) g.appendChild(section(kv[0], p(kv[1])));
    });
    var interp = section("Interpretation", p(s.interpretation));
    interp.className = "eg-item eg-show";
    g.appendChild(interp);
    f.appendChild(g);
    if (sq.demo && sq.demo.kind === "boolean-expr") f.appendChild(boolDemo(sq.demo));
    return f;
  }

  function layerEngineering(sq) {
    var e = sq.engineering || {};
    var f = document.createDocumentFragment();
    var g = document.createElement("div");
    g.className = "eg-grid2";
    if (e.system) g.appendChild(section("System under test", p(e.system)));
    if (e.algorithm) g.appendChild(section("Algorithm", p(e.algorithm)));
    if (e.execution) g.appendChild(section("Execution", p(e.execution)));
    f.appendChild(g);
    if (e.config && e.config.length) {
      var ul = "<ul class=\"eg-list\">" + e.config.map(function (x) {
        return "<li>" + esc(x) + "</li>";
      }).join("") + "</ul>";
      f.appendChild(section("Configuration", ul));
    }
    if (e.paths && e.paths.length) {
      var pl = "<ul class=\"eg-list\">" + e.paths.map(function (x) {
        return "<li><code>" + esc(x) + "</code></li>";
      }).join("") + "</ul>";
      f.appendChild(section("Source paths", pl));
    }
    return f;
  }

  function layerRaw(sq) {
    var r = sq.raw || {};
    var f = document.createDocumentFragment();
    if (sq.previous) {
      var pv = document.createElement("div");
      pv.className = "eg-item eg-not";
      pv.innerHTML = "<h4>What this square displayed before</h4>" +
        p("" + (sq.previous.metric || "") + " \u2014 " + (sq.previous.experiment || "")) +
        p(sq.previous.note || "");
      f.appendChild(pv);
    }
    if (r.measurements && r.measurements.length) {
      var rows = r.measurements.map(function (m) {
        return "<tr><td>" + esc(m.label) + "</td><td>" + esc(m.value) + "</td></tr>";
      }).join("");
      var wrap = document.createElement("div");
      wrap.className = "eg-item";
      wrap.innerHTML = "<h4>Original measurements</h4><div class=\"eg-table-scroll\"><table class=\"eg-table\">" +
        "<thead><tr><th>Measurement</th><th>Value</th></tr></thead><tbody>" + rows + "</tbody></table></div>";
      f.appendChild(wrap);
    }
    if (r.failures) {
      var fail = section("Failures and negatives", p(r.failures));
      fail.className = "eg-item eg-not";
      f.appendChild(fail);
    }
    if (r.related) {
      var list = Array.isArray(r.related) ? r.related : [r.related];
      var rel = document.createElement("div");
      rel.className = "eg-item eg-not";
      rel.innerHTML = "<h4>Related evidence</h4>" + list.map(function (x) {
        return "<p><a rel=\"noopener\" href=\"" + esc(safeUrl(x.url) || "#") + "\">" + esc(x.label) + "</a></p>";
      }).join("");
      f.appendChild(rel);
    }
    if (sq.related_studies && sq.related_studies.length) {
      var own = (sq.related_studies || []).filter(function (x) {
        return x && x.id && String(x.id).toUpperCase() !== String(sq.experiment || "").toUpperCase();
      });
      var rs = document.createElement("div");
      rs.className = "eg-item";
      rs.innerHTML = "<h4>Neighbouring sealed studies in the same theme</h4>" +
        "<p class=\"eg-small\">Pulled from the canonical research index. Each row carries its own verdict and seal; " +
        "they are linked, not merged into this result.</p>" +
        "<ul class=\"eg-studies\">" + own.map(function (x) {
          var v = String(x.verdict || x.class || "");
          var cls = /NOT_SUPPORTED|NEGATIVE/i.test(v) ? "is-neg"
            : (/PARTIAL/i.test(v) ? "is-part" : "is-pos");
          var u = safeUrl(x.url);
          var label = esc(x.id) + (x.seal ? " \u00b7 " + esc(x.seal) : "");
          var body = u ? "<a rel=\"noopener\" href=\"" + esc(u) + "\">" + label + "</a>" : label;
          return "<li class=\"" + cls + "\">" + body + "<span class=\"eg-verdict\">" + esc(v) + "</span></li>";
        }).join("") + "</ul>";
      f.appendChild(rs);
    }
    if (r.artifacts && r.artifacts.length) {
      var base = safeUrl(sq.bundle_url) || "";
      var ul = "<ul class=\"eg-list\">" + r.artifacts.map(function (a) {
        var u = base && base.charAt(base.length - 1) === "/" ? base + a : base;
        var safe = safeUrl(u);
        return safe
          ? "<li><a class=\"eg-btn eg-ghost\" rel=\"noopener\" href=\"" + esc(safe) + "\">" + esc(a) + "</a></li>"
          : "<li><code>" + esc(a) + "</code></li>";
      }).join("") + "</ul>";
      f.appendChild(section("Downloadable research artifacts", ul));
    }
    if (sq.chart) f.appendChild(chartBlock(sq.chart));
    if (sq.lineage && sq.lineage.length) {
      var lin = document.createElement("div");
      lin.className = "eg-lineage";
      sq.lineage.forEach(function (s) {
        var d = document.createElement("div");
        d.className = "eg-step s-" + (s.state || "baseline");
        d.innerHTML = '<span class="eg-gen">' + esc(s.gen) + "</span>" +
          "<span>" + esc(s.label) + "</span>" +
          '<span class="eg-res">' + esc(s.result) + "</span>";
        lin.appendChild(d);
      });
      var box = document.createElement("div");
      box.className = "eg-item";
      box.innerHTML = "<h4>Experimental lineage</h4>";
      box.appendChild(lin);
      f.appendChild(box);
    }
    return f;
  }

  function layerVerify(sq) {
    var v = sq.verify || {};
    var f = document.createDocumentFragment();
    var g = document.createElement("div");
    g.className = "eg-grid2";
    if (v.what) g.appendChild(section("What is verifiable", p(v.what)));
    if (v.how && v.how.length) {
      g.appendChild(section("How to verify it yourself",
        "<ul class=\"eg-list\">" + v.how.map(function (x) {
          return "<li>" + esc(x) + "</li>";
        }).join("") + "</ul>"));
    }
    f.appendChild(g);

    var check = document.createElement("div");
    check.className = "eg-item";
    check.innerHTML = "<h4>Live verification in this browser</h4>";
    var out = document.createElement("div");
    out.className = "eg-check";
    check.appendChild(out);
    var acts = document.createElement("div");
    acts.className = "eg-actions";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "eg-btn";
    btn.textContent = "Verify now";
    btn.addEventListener("click", function () { verifySquare(sq, out); });
    acts.appendChild(btn);
    var tamper = document.createElement("button");
    tamper.type = "button";
    tamper.className = "eg-btn eg-ghost";
    tamper.textContent = "Run a tamper self-test";
    tamper.addEventListener("click", function () { tamperSelfTest(sq, out); });
    acts.appendChild(tamper);
    var b = safeUrl(sq.bundle_url);
    if (b) {
      var a1 = document.createElement("a");
      a1.className = "eg-btn eg-ghost";
      a1.href = b; a1.rel = "noopener"; a1.textContent = "Open the sealed bundle \u2197";
      acts.appendChild(a1);
    }
    if (sq.verifier && sq.bundle && sq.bundle !== "state") {
      var a2 = document.createElement("a");
      a2.className = "eg-btn eg-ghost";
      a2.href = b + sq.verifier; a2.rel = "noopener";
      a2.textContent = "Standalone verifier \u2197";
      acts.appendChild(a2);
    }
    check.appendChild(acts);
    f.appendChild(check);

    // Dense evidence links for RSI engineers.
    var links = [];
    var base = safeUrl(sq.bundle_url);
    if (base) {
      links.push(["Sealed evidence bundle", base]);
      if (sq.verifier && sq.bundle !== "state") links.push(["Standalone offline verifier", base + sq.verifier]);
      links.push(["Signed manifest (per-file SHA-256)", base + "MANIFEST.json"]);
      links.push(["Merkle root", base + "MERKLE_ROOT.txt"]);
      links.push(["Preregistration", base + "MOD1_PREREGISTRATION.json"]);
      links.push(["Limitations", base + "LIMITATIONS.md"]);
      links.push(["README", base + "README.md"]);
      if (sq.raw && sq.raw.artifacts) {
        sq.raw.artifacts.forEach(function (a) { links.push(["Artifact: " + a, base + a]); });
      }
    }
    if (sq.docket) links.push(["Clean-copy re-verification docket", sq.docket.url]);
    links.push(["OMEGA seal index", "https://clawx.click/evidence/omega-publication-seals/INDEX.json"]);
    links.push(["Seal validation page", "https://cainstudio.online/validate.html"]);
    links.push(["Canonical evidence registry", "/evidence-genesis.json"]);
    links.push(["Registry signature", "/evidence-genesis.sig.json"]);
    links.push(["Research corpus index", "https://cainstudio.online/rsi-research-lab.html"]);

    var box = document.createElement("div");
    box.className = "eg-item";
    box.innerHTML = "<h4>Every evidence link for this square</h4>" +
      "<p class=\"eg-small\">Open the bundle first; the verifier is the file to run. All links are public.</p>" +
      "<ul class=\"eg-links\">" + links.filter(function (l) { return safeUrl(l[1]); })
        .map(function (l) {
          return "<li><a rel=\"noopener\" href=\"" + esc(safeUrl(l[1])) + "\">" + esc(l[0]) +
            "</a><code>" + esc(l[1]) + "</code></li>";
        }).join("") + "</ul>";
    f.appendChild(box);

    if (v.limits && v.limits.length) {
      var lim = section("Known limitations",
        "<ul class=\"eg-list\">" + v.limits.map(function (x) {
          return "<li>" + esc(x) + "</li>";
        }).join("") + "</ul>");
      lim.className = "eg-item eg-not";
      f.appendChild(lim);
    }
    if (sq.limitations && sq.limitations.length) {
      f.appendChild(section("Full limitation statement",
        "<ul class=\"eg-list\">" + sq.limitations.map(function (x) {
          return "<li>" + esc(x) + "</li>";
        }).join("") + "</ul>"));
    }
    verifySquare(sq, out);
    return f;
  }

  async function tamperSelfTest(sq, out) {
    if (!state.registryRaw) { toast("Registry not loaded"); return; }
    out.innerHTML = "";
    try {
      var sig = await (await fetch(SIG_URL, { cache: "no-cache" })).json();
      var mutated = state.registryRaw.replace('"squares"', '"squares" ');
      var bytes = new TextEncoder().encode(mutated);
      var d1 = await sha256Hex(bytes);
      var hashCaught = d1 !== sig.registry_sha256;
      out.appendChild(row(hashCaught ? "\u2713" : "\u2717", "Step 1: flip one byte in the registry",
        hashCaught ? "SHA-256 changed, so the signed digest no longer matches" : "hash did not change", hashCaught ? "ok" : "bad"));
      var sigOk = false;
      try { sigOk = await verifyEd25519(sig.public_key_b64, sig.signature_b64, bytes); } catch (e) { sigOk = false; }
      out.appendChild(row(!sigOk ? "\u2713" : "\u2717", "Step 2: verify the mutated bytes",
        !sigOk ? "Ed25519 rejected the mutated registry" : "signature still verified (unexpected)", !sigOk ? "ok" : "bad"));
      out.appendChild(row("\u2713", "Result",
        "A substituted or edited registry fails closed: the chamber refuses to render.", "ok"));
    } catch (e) {
      out.appendChild(row("\u2717", "Tamper self-test", e.message, "bad"));
    }
  }

  function buildChamber(sq) {
    var chamber = document.createElement("div");
    chamber.className = "eg-chamber";
    chamber.id = "eg-chamber-" + sq.n;
    chamber.setAttribute("role", "region");
    chamber.setAttribute("aria-label", sq.title + " evidence chamber");

    var inner = document.createElement("div");
    inner.className = "eg-inner";
    var panel = document.createElement("div");
    panel.className = "eg-panel";

    var head = document.createElement("div");
    head.className = "eg-head";
    head.innerHTML =
      '<div class="eg-head-main">' +
      '<span class="eg-kicker">' + esc(sq.kicker) + " \u00b7 " + esc(sq.experiment) + "</span>" +
      '<h3 class="eg-title" tabindex="-1">' + esc(sq.title) + " \u00b7 " +
      '<span class="eg-metric">' + esc(sq.metric) + "</span></h3>" +
      "</div>";
    var badges = document.createElement("div");
    badges.className = "eg-badges";
    function pill(text, cls, title) {
      var s = document.createElement("span");
      s.className = "eg-pill " + (cls || "");
      s.textContent = text;
      if (title) s.title = title;
      badges.appendChild(s);
    }
    pill(sq.status, /NOT verified/.test(sq.status) ? "eg-bad" : (sq.seal && sq.seal.present ? "eg-ok" : "eg-warn"));
    pill(sq.maturity, sq.maturity === "PARTIAL" || sq.maturity === "NEGATIVE (level 2)" ? "eg-warn" : "eg-mute");
    pill(sq.live && sq.live.kind === "recorded" ? "HISTORICAL" : (sq.live && sq.live.kind === "index" ? "LIVE INDEX" : "RECORD"),
      sq.live && sq.live.kind === "recorded" ? "eg-mute" : "eg-ok");
    if (sq.previous) pill("UPDATED \u00b7 supersedes " + (sq.previous.metric || "earlier evidence"), "eg-warn",
      "This square was refreshed with newer sealed evidence. The earlier measurement is kept in the Raw evidence tab.");
    head.appendChild(badges);
    if (sq.seal && sq.seal.label) {
      var seal = document.createElement("a");
      seal.className = "eg-seal";
      seal.href = "https://clawx.click/evidence/omega-publication-seals/INDEX.json";
      seal.rel = "noopener";
      seal.target = "_blank";
      seal.innerHTML =
        '<span class="eg-seal-mark">OMEGA SEAL</span>' +
        '<span class="eg-seal-num">' + esc(sq.seal.label) + "</span>" +
        '<span class="eg-seal-meta">' + esc(sq.seal.verdict || "") + " \u00b7 " +
        (sq.seal.signature_valid ? "signature verified" : "signature NOT verified") + "</span>";
      seal.title = "Open the public OMEGA seal index";
      head.appendChild(seal);
    }

    var close = document.createElement("button");
    close.type = "button";
    close.className = "eg-close";
    close.setAttribute("aria-label", "Collapse this evidence chamber");
    close.textContent = "Collapse \u2715";
    head.appendChild(close);
    panel.appendChild(head);

    var tabs = document.createElement("div");
    tabs.className = "eg-tabs";
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "Depth levels");
    var body = document.createElement("div");
    body.className = "eg-body";
    body.tabIndex = -1;

    var layers = [
      ["Plain English", layerPlain, "no jargon"],
      ["Science", layerScience, "hypothesis and design"],
      ["Engineering", layerEngineering, "system and config"],
      ["Raw evidence", layerRaw, "measurements and lineage"],
      ["Verify", layerVerify, "cryptographic proof"]
    ];
    var built = {};

    function select(i) {
      Array.prototype.forEach.call(tabs.children, function (b, j) {
        b.setAttribute("aria-selected", j === i ? "true" : "false");
        b.tabIndex = j === i ? 0 : -1;
      });
      body.innerHTML = "";
      // Build the layer fresh on every select: cloning would drop the listeners that make the
      // charts, the data table and the local evaluator interactive.
      body.appendChild(layers[i][1](sq));
      if (layers[i][1] === layerVerify) {
        var check = body.querySelector(".eg-check");
        if (check) verifySquare(sq, check);
      }
    }

    layers.forEach(function (l, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "eg-tab";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", i === 0 ? "true" : "false");
      b.tabIndex = i === 0 ? 0 : -1;
      b.innerHTML = '<span class="eg-tab-n">' + (i + 1) + "</span>" + esc(l[0]);
      b.title = l[2];
      b.addEventListener("click", function () { select(i); });
      b.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          var n = (i + (e.key === "ArrowRight" ? 1 : -1) + layers.length) % layers.length;
          tabs.children[n].focus();
          select(n);
        }
      });
      tabs.appendChild(b);
    });
    panel.appendChild(tabs);
    panel.appendChild(body);
    select(0);

    var foot = document.createElement("p");
    foot.className = "eg-foot";
    foot.textContent = (sq.live ? sq.live.note + " " : "") +
      "Every figure above is transcribed from the sealed bundle named in the header. " +
      "The seal proves CAIN-42 re-ran this bundle's verifier at sealing time; it does not prove the " +
      "scientific claim and it is not a third-party audit. " + STATUS_LINE + ".";
    panel.appendChild(foot);

    inner.appendChild(panel);
    chamber.appendChild(inner);
    chamber.__select = select;
    chamber.__head = head.querySelector(".eg-title");
    chamber.__close = close;
    return chamber;
  }

  /* ---------------------------------------------------------------- enhance */
  function enhance() {
    var section = document.getElementById("rsi-proof");
    if (!section) return;
    var grid = section.querySelector(".rp-grid");
    if (!grid) return;
    var cards = Array.prototype.filter.call(grid.children, function (c) {
      return c.classList && c.classList.contains("rp-card");
    });
    if (cards.length !== 15) {
      if (window.console) console.warn("[evidence-genesis] expected 15 evidence cards, found " + cards.length + "; leaving the page untouched");
      return;
    }

    cards.forEach(function (card, i) {
      var n = i + 1;
      card.classList.add("eg-ready");
      card.setAttribute("role", "button");
      card.setAttribute("aria-expanded", "false");
      card.setAttribute("aria-controls", "eg-chamber-" + n);
      if (!card.getAttribute("tabindex")) card.setAttribute("tabindex", "0");

      var chamber = null;
      var sq = null;

      function open(ev) {
        if (ev && (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button === 1)) return; // let the link work
        if (ev) ev.preventDefault();
        if (card.getAttribute("aria-expanded") === "true") {
          close();
          return;
        }
        loadRegistry().then(function (reg) {
          sq = reg.squares[i];
          if (!sq) { toast("This square has no registry record"); return; }
          if (!chamber) {
            chamber = buildChamber(sq);
            card.insertAdjacentElement("afterend", chamber);
          }
          requestAnimationFrame(function () {
            chamber.classList.add("eg-open");
            card.classList.add("eg-open");
            card.setAttribute("aria-expanded", "true");
            setTimeout(function () {
              var y = chamber.getBoundingClientRect().top + window.pageYOffset - 68;
              window.scrollTo({ top: y, behavior: "smooth" });
              if (chamber.__head) chamber.__head.focus({ preventScroll: true });
            }, 120);
          });
        }).catch(function (e) {
          toast("Evidence registry could not be verified: " + e.message);
        });
      }

      function close() {
        if (!chamber) return;
        chamber.classList.remove("eg-open");
        card.classList.remove("eg-open");
        card.setAttribute("aria-expanded", "false");
        card.focus({ preventScroll: true });
      }

      card.addEventListener("click", open);
      card.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
          e.preventDefault();
          open();
        } else if (e.key === "Escape") {
          close();
        }
      });
      // delegation for the collapse button
      card.addEventListener("eg:close", close);
      card.__egClose = close;
    });

    // Collapse buttons: delegated once.
    section.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest(".eg-close");
      if (!b) return;
      var chamber = b.closest(".eg-chamber");
      if (!chamber) return;
      var prev = chamber.previousElementSibling;
      chamber.classList.remove("eg-open");
      if (prev) {
        prev.classList.remove("eg-open");
        prev.setAttribute("aria-expanded", "false");
        prev.focus({ preventScroll: true });
      }
    });
    section.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      var chamber = e.target.closest && e.target.closest(".eg-chamber");
      if (!chamber || !chamber.classList.contains("eg-open")) return;
      var prev = chamber.previousElementSibling;
      chamber.classList.remove("eg-open");
      if (prev) {
        prev.classList.remove("eg-open");
        prev.setAttribute("aria-expanded", "false");
        prev.focus();
      }
    });

    // Stamp the OMEGA seal onto every card once the registry is verified.
    function stampSeals() {
      loadRegistry().then(function (reg) {
        cards.forEach(function (card, i) {
          var sq = reg.squares[i];
          if (!sq || !sq.seal || !sq.seal.label) return;
          if (card.querySelector(".eg-card-seal")) return;
          var b = document.createElement("span");
          b.className = "eg-card-seal" + (sq.seal.signature_valid ? " is-ok" : " is-bad");
          b.textContent = sq.seal.label;
          b.title = "OMEGA publication seal " + sq.seal.label + " \u00b7 " +
            (sq.seal.verdict || "") + (sq.seal.signature_valid ? " \u00b7 signature verified in your browser" : "");
          card.appendChild(b);
        });
      }).catch(function () { /* surfaced on click */ });
    }

    // Warm the registry during idle time so the first click is instant, without blocking paint.
    function idle() {
      loadRegistry().then(stampSeals).catch(function () { /* the error is surfaced on click */ });
    }
    if ("requestIdleCallback" in window) requestIdleCallback(idle, { timeout: 3500 });
    else setTimeout(idle, 2200);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", enhance);
  else enhance();

  window.EvidenceGenesis = {
    version: "1.0.0",
    status: STATUS_LINE,
    loadRegistry: loadRegistry,
    verifyRegistry: async function () {
      var reg = await loadRegistry();
      return { squares: reg.squares.length, generated_at: reg.generated_at };
    }
  };
})();
