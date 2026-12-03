/* AETHER-33 live demo. Calls the real gateway routes; there is no mock path.
   Used by /aether33 and by the homepage section #aether33. */
(function () {
  "use strict";

  function visitor() {
    var input = document.querySelector("[data-a33-vis]");
    var v = input && input.value ? input.value.trim().toLowerCase() : "";
    if (/^[a-f0-9]{16,64}$/.test(v)) {
      try { localStorage.setItem("a33.visitor", v); } catch (e) {}
      return v;
    }
    try {
      v = localStorage.getItem("a33.visitor") || "";
      if (/^[a-f0-9]{16,64}$/.test(v)) return v;
      var bytes = new Uint8Array(16);
      (window.crypto || window.msCrypto).getRandomValues(bytes);
      v = Array.prototype.map.call(bytes, function (b) {
        return ("0" + b.toString(16)).slice(-2);
      }).join("");
      localStorage.setItem("a33.visitor", v);
      return v;
    } catch (e) {
      return "";
    }
  }

  function say(node, text) {
    if (!node) return;
    node.textContent = text;
    node.style.display = "block";
  }

  function post(url, body, headers) {
    return fetch(url, {
      method: "POST",
      headers: Object.assign({ "Content-Type": "application/json" }, headers || {}),
      body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().then(function (data) {
        if (!r.ok) throw new Error((data && data.detail) || ("HTTP " + r.status));
        return data;
      });
    });
  }

  function fmtDemo(data) {
    var lines = [];
    lines.push("AETHER-33 scripted demo — real engine, throwaway database");
    lines.push("product: " + data.product + "    tenant: " + data.tenant);
    lines.push("");
    (data.steps || []).forEach(function (s, i) {
      lines.push((i + 1) + ". " + s.step + "  [" + s.ms + " ms]");
      lines.push(JSON.stringify(s.result, null, 1).split("\n").map(function (l) {
        return "     " + l;
      }).join("\n"));
      lines.push("");
    });
    var m = data.summary || {};
    lines.push("SUMMARY");
    lines.push("  hostile memory stored as: " + m.hostile_status);
    lines.push("  withheld from default recall: " + (m.hostile_hidden_by_default ? "yes" : "NO"));
    if ("hostile_text_withheld" in m) {
      lines.push("  listed when explicitly asked: " + (m.hostile_listed_when_asked ? "yes" : "NO"));
      lines.push("  its text withheld from the agent: " + (m.hostile_text_withheld ? "yes" : "NO"));
    } else {
      lines.push("  visible when explicitly asked: " + (m.hostile_visible_when_asked ? "yes" : "NO"));
    }
    lines.push("  hash chain verified: " + (m.chain_ok ? "yes (" + m.chain_entries + " entries)" : "NO"));
    lines.push("  invariants: " + m.invariants_passed + "/" + m.invariants_total);
    if (data.entitlement) {
      lines.push("  free until: " + data.entitlement.until + " (charge made: " + data.entitlement.charge_made + ")");
    }
    return lines.join("\n");
  }

  function wireDemo(root) {
    var btn = root.querySelector("[data-a33-run]");
    var out = root.querySelector("[data-a33-out]");
    if (!btn) return;
    btn.addEventListener("click", function () {
      btn.disabled = true;
      say(out, "running the real engine…");
      post("/aether33/api/demo", {}, { "X-CAIN-Visitor": visitor() })
        .then(function (data) { say(out, fmtDemo(data)); })
        .catch(function (e) { say(out, "error: " + e.message); })
        .then(function () { btn.disabled = false; });
    });
  }

  function wireMine(root) {
    var writeBtn = root.querySelector("[data-a33-write]");
    var searchBtn = root.querySelector("[data-a33-search]");
    var out = root.querySelector("[data-a33-out2]");
    if (!writeBtn || !searchBtn) return;

    writeBtn.addEventListener("click", function () {
      var text = (root.querySelector("[data-a33-text]") || {}).value || "";
      var source = (root.querySelector("[data-a33-source]") || {}).value || "";
      if (!text.trim()) { say(out, "write some text first."); return; }
      writeBtn.disabled = true;
      post("/aether33/api/memories", { text: text, source: source || undefined, space: "preview" },
           { "X-CAIN-Visitor": visitor() })
        .then(function (m) {
          say(out,
            "stored " + m.memory_id + "\n" +
            "status: " + m.status + (m.quarantine_reason ? "\nquarantine reason: " + m.quarantine_reason : "") + "\n" +
            "provenance: " + m.provenance + " / " + m.integrity + "\n" +
            "grants_authority: " + m.grants_authority + "\n" +
            "text_sha256: " + m.text_sha256);
        })
        .catch(function (e) { say(out, "error: " + e.message); })
        .then(function () { writeBtn.disabled = false; });
    });

    searchBtn.addEventListener("click", function () {
      var q = (root.querySelector("[data-a33-query]") || {}).value || "";
      if (!q.trim()) { say(out, "type a query first."); return; }
      searchBtn.disabled = true;
      post("/aether33/api/search", { query: q, space: "preview", k: 5 },
           { "X-CAIN-Visitor": visitor() })
        .then(function (data) {
          if (!data.hits || !data.hits.length) {
            say(out, "no hits. searched " + data.searched + " active memories in space 'preview'.");
            return;
          }
          say(out, data.hits.map(function (h) {
            return "[" + h.score + "] " + h.memory_id + "  (" + h.status + ")\n  " + h.text +
                   "\n  matched: " + (h.matched_terms || []).join(", ") +
                   "\n  source: " + (h.source || "none — " + h.integrity) +
                   "   grants_authority: " + h.grants_authority;
          }).join("\n\n") + "\n\nranking: " + data.ranking + " · searched " + data.searched);
        })
        .catch(function (e) { say(out, "error: " + e.message); })
        .then(function () { searchBtn.disabled = false; });
    });

    var vis = root.querySelector("[data-a33-vis]");
    if (vis) {
      try { vis.value = localStorage.getItem("a33.visitor") || ""; } catch (e) {}
    }
  }

  function wireMeasured() {
    var cards = document.querySelectorAll("[data-a33-measured]");
    var notes = document.querySelectorAll("[data-a33-measured-note]");
    if (!cards.length && !notes.length) return;
    fetch("/aether33/stress.json", { headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (rep) {
        if (!rep) return;
        var w = rep.write_latency_ms || {}, q = rep.recall_latency_ms || {}, inv = rep.invariants || {};
        var i;
        for (i = 0; i < cards.length; i++) cards[i].textContent = w.p50 + " ms";
        for (i = 0; i < notes.length; i++) {
          notes[i].textContent =
            "write p50 " + w.p50 + " ms · recall p50 " + q.p50 + " ms · " +
            inv.passed + "/" + inv.total + " invariants · measured " + rep.measured_at +
            " on this host (not a production benchmark)";
        }
      })
      .catch(function () { /* the page already links to the report */ });
  }

  function boot() {
    var demos = document.querySelectorAll("[data-aether33-demo]");
    for (var i = 0; i < demos.length; i++) wireDemo(demos[i]);
    var mine = document.querySelectorAll("[data-aether33-mine]");
    for (var j = 0; j < mine.length; j++) wireMine(mine[j]);
    wireMeasured();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
