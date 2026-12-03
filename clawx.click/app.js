(function () {
  function el(t, txt, cls) { var e = document.createElement(t); if (txt !== undefined) e.textContent = txt; if (cls) e.className = cls; return e; }
  function get(u, cb) { fetch(u, { cache: "no-store" }).then(function (r) { return r.json(); }).then(cb).catch(function () { cb(null); }); }
  var st = document.getElementById("status");
  if (st) get("/clawx-status.json", function (d) {
    var tb = st.querySelector("tbody"); tb.textContent = "";
    if (!d) { var r = el("tr"); var c = el("td", "status check unavailable", "bad"); c.colSpan = 4; r.appendChild(c); tb.appendChild(r); return; }
    d.sites.forEach(function (s) {
      var r = el("tr"); r.appendChild(el("td", s.host));
      r.appendChild(el("td", s.dns || "no answer"));
      r.appendChild(el("td", s.https_ok ? "HTTP " + s.http_status : (s.error || "not answering"), s.https_ok ? "ok" : "bad"));
      r.appendChild(el("td", new Date(d.checked_at * 1000).toLocaleTimeString())); tb.appendChild(r);
    });
  });
  var rt = document.getElementById("runtime");
  if (rt) get("/health", function (d) {
    rt.textContent = "";
    if (!d) { rt.appendChild(el("span", "The shared CAIN runtime did not answer on this site.", "bad")); return; }
    rt.appendChild(el("span", "Shared CAIN runtime: ", "note")); rt.appendChild(el("b", String(d.status || "unknown") + (d.service ? " · " + d.service : ""), d.status === "healthy" ? "ok" : "bad"));
    rt.appendChild(el("span", " — the same gateway that serves cainstudio.online and mcpgate.online.", "note"));
  });
  var inv = document.getElementById("inv");
  if (inv) {
    get("/evidence/clawx20_invariants.json", function (d) {
      if (!d) return; var tb = inv.querySelector("tbody");
      d.invariants.forEach(function (i) {
        var r = el("tr"); r.appendChild(el("td", String(i.n))); r.appendChild(el("td", i.title));
        r.appendChild(el("td", i.status, i.status === "PROVEN" ? "ok" : "bad"));
        var c = el("td"); i.tests.slice(0, 3).forEach(function (t) { c.appendChild(el("code", t)); c.appendChild(el("br")); });
        if (i.tests.length > 3) c.appendChild(el("code", "+" + (i.tests.length - 3) + " more")); r.appendChild(c); tb.appendChild(r);
      });
      var sm = document.getElementById("summary"); if (!sm) return;
      [["Invariants proven", d.proven + " / " + d.total], ["Failed", String(d.failed)], ["Not proven", String(d.not_proven)]].forEach(function (p) {
        var c = el("div", undefined, "card"); c.appendChild(el("div", p[1], "big")); c.appendChild(el("div", p[0], "note")); sm.appendChild(c);
      });
      get("/evidence/clawx20_mutation.json", function (m) { if (!m) return; var c = el("div", undefined, "card"); c.appendChild(el("div", m.detected + " / " + m.total, "big"));
        c.appendChild(el("div", "Guards caught when deliberately broken (" + m.equivalent_justified.length + " justified equivalent, " + m.undetected_critical.length + " undetected)", "note")); sm.appendChild(c); });
      get("/evidence/clawx20_tests.json", function (t) { if (!t) return; var c = el("div", undefined, "card"); c.appendChild(el("div", String(t.passed), "big")); c.appendChild(el("div", "Tests passing in the CLAWX suite (" + t.failed + " failing)", "note")); sm.appendChild(c); });
    });
  }
})();
