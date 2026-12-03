/* VAGI Behavior Suite v1 — renders the published evidence, never a hardcoded claim. */
(function () {
  "use strict";
  var mount = document.getElementById("vagi-suite-table");
  if (!mount) return;

  function pct(x) { return (Number(x) * 100).toFixed(1) + "%"; }
  function el(tag, text, cls) {
    var n = document.createElement(tag);
    if (text !== undefined) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }

  fetch("/vagi-suite.json", { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function (d) {
      mount.textContent = "";
      var p = el("p", "", "sub");
      p.appendChild(el("b", "500 held-out tasks, 10 domains. "));
      p.appendChild(document.createTextNode(
        "Library arm " + d.in_distribution.library.accepted + "/" + d.in_distribution.library.n +
        " (" + pct(d.in_distribution.library.rate) + "); no-procedure floor " +
        d.in_distribution.none.accepted + "/" + d.in_distribution.none.n +
        " (" + pct(d.in_distribution.none.rate) + "). Distribution-shift probe: " +
        d.distribution_shift.accepted + "/" + d.distribution_shift.n +
        " (" + pct(d.distribution_shift.rate) + ")."));
      mount.appendChild(p);

      var table = el("table");
      var head = el("tr");
      ["Domain", "In-distribution (50)", "Shift (10)"].forEach(function (h) { head.appendChild(el("th", h)); });
      table.appendChild(head);
      d.domains.forEach(function (name) {
        var tr = el("tr");
        tr.appendChild(el("td", name.replace(/_/g, " ")));
        var lib = d.in_distribution.per_domain[name] || {};
        var sh = d.distribution_shift.per_domain[name] || {};
        var a = el("td", (lib.accepted || 0) + "/" + (lib.n || 50) + " (" + pct(lib.rate || 0) + ")");
        var b = el("td", (sh.accepted || 0) + "/" + (sh.n || 10) + " (" + pct(sh.rate || 0) + ")");
        if (lib.met) a.className = "good"; else a.className = "bad";
        tr.appendChild(a); tr.appendChild(b);
        table.appendChild(tr);
      });
      mount.appendChild(table);

      var gate = el("p", "", "sub");
      gate.appendChild(el("b", "Gate G3: " + d.gate_g3.status + ". "));
      gate.appendChild(document.createTextNode(d.gate_g3.reason));
      mount.appendChild(gate);

      var links = el("p");
      [["Evidence bundle", d.evidence.bundle], ["Mirror", d.evidence.mirror]].forEach(function (x, i) {
        if (i) links.appendChild(document.createTextNode(" · "));
        var a = el("a", x[0]); a.href = x[1]; links.appendChild(a);
      });
      mount.appendChild(links);
    })
    .catch(function (e) {
      mount.textContent = "Evidence unavailable right now (" + e.message + "). The bundle is at /proof/bundle/vagi-suite-2026-11-18/.";
    });
})();
