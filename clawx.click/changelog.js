(function () {
  var el = document.getElementById("live");
  function card(k, v) { var d = document.createElement("div"); d.className = "card"; var b = document.createElement("b"); b.textContent = k; var s = document.createElement("span"); s.textContent = " " + v; d.appendChild(b); d.appendChild(s); return d; }
  fetch("/api/v1/epoch10/selftest/run", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
    el.textContent = "";
    el.appendChild(card("overall", String(j.overall)));
    if (j.verdicts) Object.keys(j.verdicts).forEach(function (k) { el.appendChild(card(k, j.verdicts[k])); });
    if (j.decisions !== undefined) el.appendChild(card("decisions", j.decisions + " (" + j.allowed + " allowed, " + j.denied + " denied)"));
    if (j.timing_ms) el.appendChild(card("timing", "build " + j.timing_ms.build_scenario + " ms, verifier B " + j.timing_ms.verifier_b + " ms"));
  }).catch(function () { el.textContent = "live self-test unreachable; nothing is being claimed"; });
})();
