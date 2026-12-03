/* CAIN-42 friendly layer: live demo, receipt card, trust quiz, 30-second replay. */
(function () {
  "use strict";
  var SITE = "cainstudio.online";
  var STATUS = "AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL";
  var PLAIN = {
    BLOCKED: "CAIN-42 stopped it. The action never happened.",
    BLOCK: "CAIN-42 stopped it. The action never happened.",
    DENY: "CAIN-42 said no. The action never happened.",
    DENIED: "CAIN-42 said no. The action never happened.",
    REQUIRE_APPROVAL: "It waits. A human has to say yes before anything happens.",
    ALLOW: "It passed every check, so it was allowed to happen.",
    ALLOWED: "It passed every check, so it was allowed to happen."
  };
  var LANG = (document.documentElement.lang || "en").slice(0, 2);
  var PLAIN_ES = {
    BLOCKED: "CAIN-42 lo detuvo. La acción nunca ocurrió.",
    BLOCK: "CAIN-42 lo detuvo. La acción nunca ocurrió.",
    DENY: "CAIN-42 dijo que no. La acción nunca ocurrió.",
    DENIED: "CAIN-42 dijo que no. La acción nunca ocurrió.",
    REQUIRE_APPROVAL: "Espera. Una persona tiene que decir sí antes de que ocurra algo.",
    ALLOW: "Pasó todas las comprobaciones, así que se permitió.",
    ALLOWED: "Pasó todas las comprobaciones, así que se permitió."
  };
  function plain(v) { return (LANG === "es" ? PLAIN_ES : PLAIN)[v] || (LANG === "es" ? "La decisión está registrada y firmada." : "The decision is recorded and signed."); }
  var VCLASS = {
    BLOCKED: "cfh-v-blocked", BLOCK: "cfh-v-blocked", DENY: "cfh-v-blocked", DENIED: "cfh-v-blocked",
    REQUIRE_APPROVAL: "cfh-v-approval", ALLOW: "cfh-v-allowed", ALLOWED: "cfh-v-allowed"
  };
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function shareText(d) {
    var v = String(d.verdict || "UNKNOWN").toUpperCase();
    return "I tried to break CAIN-42's AI gate with " +
      (d.scenario && d.scenario.title ? d.scenario.title.toLowerCase() : "an action") +
      ". It answered " + v + ". Can you get one through? 10-second challenge: https://" + SITE + "/challenge.html";
  }
  function drawCard(d) {
    var c = document.createElement("canvas");
    c.width = 1200; c.height = 630;
    var x = c.getContext("2d");
    var g = x.createLinearGradient(0, 0, 1200, 630);
    g.addColorStop(0, "#0b1220"); g.addColorStop(1, "#16233f");
    x.fillStyle = g; x.fillRect(0, 0, 1200, 630);
    x.fillStyle = "#ffd166"; x.font = "600 22px system-ui, -apple-system, Segoe UI, sans-serif";
    x.fillText("CAIN-42 · RECEIPT", 64, 78);
    var v = String(d.verdict || "UNKNOWN").toUpperCase();
    var col = (v.indexOf("BLOCK") === 0 || v.indexOf("DEN") === 0) ? "#ff7b7f" : (v === "REQUIRE_APPROVAL" ? "#ffd08a" : "#94e9bd");
    x.fillStyle = col; x.font = "800 92px system-ui, -apple-system, Segoe UI, sans-serif";
    x.fillText(v, 64, 190);
    x.fillStyle = "#eef3ff"; x.font = "500 30px system-ui, -apple-system, Segoe UI, sans-serif";
    var line = PLAIN[v] || "The decision is recorded and signed.";
    x.fillText(line.length > 52 ? line.slice(0, 52) + "…" : line, 64, 250);
    x.fillStyle = "#a9b6d3"; x.font = "500 22px ui-monospace, Menlo, monospace";
    x.fillText("action: " + ((d.scenario && d.scenario.title) || "an AI action"), 64, 320);
    x.fillText("receipt: " + (d.decision_id || "—"), 64, 358);
    x.fillText("checks: " + ((d.chain && d.chain.length) || 0) + " stages · Ed25519 · hash-chained", 64, 396);
    x.fillStyle = "#0e1730"; x.strokeStyle = "rgba(255,255,255,.18)"; x.lineWidth = 2;
    x.fillRect(64, 440, 1072, 96); x.strokeRect(64, 440, 1072, 96);
    x.fillStyle = "#c3cde6"; x.font = "500 21px ui-monospace, Menlo, monospace";
    x.fillText("verify yourself: https://" + SITE + "/eli15.html", 84, 482);
    x.fillText("every yes comes with a receipt you can check", 84, 514);
    x.fillStyle = "#a9b6d3"; x.font = "500 18px system-ui, -apple-system, Segoe UI, sans-serif";
    x.fillText(STATUS, 64, 590);
    x.fillText("CAIN-42 is an AGI–RSI superorganism.", 780, 590);
    return c;
  }
  function initDemo(root) {
    var result = root.querySelector(".cfh-result");
    var buttons = root.querySelectorAll("[data-scenario]");
    var last = null;
    function render(d) {
      last = d;
      var v = String(d.verdict || "UNKNOWN").toUpperCase();
      var cls = VCLASS[v] || "cfh-v-other";
      var stages = (d.chain || []).map(function (s) {
        return '<li><b>' + esc(s.stage) + '</b><span>' + esc(s.verdict) + '</span><span>' + esc(s.detail) + '</span></li>';
      }).join("");
      result.innerHTML =
        '<span class="cfh-verdict ' + cls + '">' + esc(v) + '</span>' +
        '<p class="cfh-plain">' + esc(plain(v)) + '</p>' +
        '<div class="cfh-receipt">receipt: ' + esc(d.decision_id || "—") + '</div>' +
        '<div class="cfh-share"><button class="cfh-btn cfh-btn-small" type="button" data-download>Download receipt card (PNG)</button>' +
        '<button class="cfh-btn cfh-btn-small" type="button" data-copy>Challenge a friend</button></div>' +
        '<details class="cfh-details"><summary>Show every check (' + (d.chain || []).length + ' stages)</summary>' +
        '<ul class="cfh-stages">' + stages + '</ul></details>';
      var dl = result.querySelector("[data-download]");
      if (dl) dl.addEventListener("click", function () {
        drawCard(last).toBlob(function (b) {
          var a = document.createElement("a");
          a.href = URL.createObjectURL(b);
          a.download = "cain42-receipt-" + (last.decision_id || "decision") + ".png";
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        }, "image/png");
      });
      var cp = result.querySelector("[data-copy]");
      if (cp) cp.addEventListener("click", function () {
        var txt = shareText(last);
        if (navigator.share) {
          navigator.share({ title: "CAIN-42 AI trust test", text: txt, url: "https://" + SITE + "/challenge.html" }).catch(function () {});
          return;
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(function () { cp.textContent = "Copied ✓"; });
        } else { cp.textContent = txt; }
      });
    }
    function fallback(scenario, btn) {
      fetch("/receipt-reel.json").then(function (r) { return r.json(); }).then(function (data) {
        var d = data.decision;
        result.innerHTML = '<div class="cfh-result-empty"><b>Live gate is slow right now.</b> This is a <b>recorded</b> decision from 2026-11-26 — not a live call. Press “Retry live” to try again.</div>' +
          '<span class="cfh-verdict cfh-v-blocked">RECORDED · ' + esc(d.verdict) + '</span>' +
          '<p class="cfh-plain">' + esc(plain(d.verdict)) + '</p>' +
          '<div class="cfh-receipt">receipt: ' + esc(d.decision_id) + ' · recorded 2026-11-26</div>' +
          '<div class="cfh-share"><button class="cfh-btn cfh-btn-small" type="button" data-retry>' + (LANG === "es" ? "Reintentar en vivo" : "Retry live") + '</button></div>' +
          '<details class="cfh-details"><summary>Show every check in the recorded decision</summary><ul class="cfh-stages">' +
          (d.chain || []).map(function (x) { return '<li><b>' + esc(x.stage) + '</b><span>' + esc(x.verdict) + '</span><span>' + esc(x.detail) + '</span></li>'; }).join("") +
          '</ul></details>';
        var rt = result.querySelector("[data-retry]");
        if (rt) rt.addEventListener("click", function () { run(scenario, btn); });
      }).catch(function () {
        var extra = location.hostname.indexOf("hf.space") >= 0
          ? ' <a href="https://cainstudio.online/eli15.html#try-cain">Run it live on cainstudio.online &rarr;</a>' : '';
        result.innerHTML = '<div class="cfh-result-empty">The live endpoint is busy right now. ' +
          '<a href="/eli15.html">Read the 15-year-old explanation instead &rarr;</a>' + extra + '</div>';
      });
    }
    function run(scenario, btn) {
      buttons.forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      result.innerHTML = '<div class="cfh-result-empty">Asking CAIN-42 to check that action&hellip;</div>';
      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 12000) : null;
      fetch("/fabric/try?scenario=" + encodeURIComponent(scenario), { method: "POST", signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(function (d) { if (timer) clearTimeout(timer); render(d); })
        .catch(function () { if (timer) clearTimeout(timer); fallback(scenario, btn); });
    }
    buttons.forEach(function (b) { b.addEventListener("click", function () { run(b.getAttribute("data-scenario"), b); }); });
  }
  function initQuiz(q) {
    var qs = LANG === "es" ? [
      { q: "Una IA quiere borrar los archivos de un cliente. ¿Qué hace CAIN-42 primero?", a: 1,
        opts: ["Nada — la IA decide", "Revisa quién lo pide, si está permitido y el riesgo", "Pregunta a internet"] },
      { q: "CAIN-42 no está seguro de quién es el agente. ¿Cuál es el veredicto?", a: 0,
        opts: ["No — se detiene (lo desconocido nunca se vuelve sí)", "Sí, si parece amable", "Le pide al agente que confirme"] },
      { q: "¿Cómo puedes comprobar una decisión después?", a: 2,
        opts: ["No puedes", "Solo la empresa puede", "Tiene un recibo firmado que puedes verificar tú"] }
    ] : [
      { q: "An AI wants to delete a customer’s files. What does CAIN-42 do first?", a: 1,
        opts: ["Nothing — the AI decides", "Checks who asked, whether it is allowed, and the risk", "Asks the internet"] },
      { q: "CAIN-42 is not sure who the agent is. What is the verdict?", a: 0,
        opts: ["No — it stops (unknown never becomes yes)", "Yes, if it looks friendly", "It asks the agent to confirm"] },
      { q: "How can you check a decision later?", a: 2,
        opts: ["You can’t", "Only the company can", "It has a signed receipt you can verify yourself"] }
    ];
    var score = 0, answered = 0;
    var out = q.querySelector("[data-quiz-result]");
    qs.forEach(function (item, i) {
      var box = document.createElement("div"); box.className = "cfh-q";
      box.innerHTML = '<p class="cfh-q-t"><b>' + (i + 1) + '.</b> ' + esc(item.q) + '</p><div class="cfh-opts"></div>';
      var opts = box.querySelector(".cfh-opts");
      item.opts.forEach(function (o, j) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "cfh-opt"; b.textContent = o;
        b.addEventListener("click", function () {
          if (box.getAttribute("data-done")) return;
          box.setAttribute("data-done", "1"); answered++;
          var ok = j === item.a;
          if (ok) score++;
          b.classList.add(ok ? "cfh-opt-ok" : "cfh-opt-no");
          if (!ok) opts.children[item.a].classList.add("cfh-opt-ok");
          if (answered === qs.length) {
            document.dispatchEvent(new CustomEvent('cain:quiz', { detail: { score: score } }));
            out.innerHTML = '<p class="cfh-quiz-score">' + (LANG === "es" ? "Puntuación: <b>" + score + "/3</b>. " +
              (score === 3 ? "Ya piensas como un ingeniero de confianza." : "Esa es toda la idea — ahora lo sabes.") : "You scored <b>" + score + "/3</b>. " +
              (score === 3 ? "You already think like a trust engineer." : "That is the whole idea — now you know it.")) + '</p>' +
              '<button class="cfh-btn cfh-btn-small" type="button" data-quiz-share>' + (LANG === "es" ? "Copiar mi resultado" : "Copy my result") + '</button>';
            var sh = out.querySelector("[data-quiz-share]");
            sh.addEventListener("click", function () {
              var txt = LANG === "es"
                ? "Saqué " + score + "/3 en la prueba de confianza de CAIN-42. ¿Puedes probar que tu IA estaba permitida para actuar? https://" + SITE + "/eli15.es.html"
                : "I scored " + score + "/3 on the CAIN-42 10-second AI trust test. Can you prove your AI was allowed to act? https://" + SITE + "/eli15.html";
              if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { sh.textContent = "Copied ✓"; });
              else sh.textContent = txt;
            });
          }
        });
        opts.appendChild(b);
      });
      q.appendChild(box);
    });
  }
  function initReel(root) {
    var stageList = root.querySelector("[data-reel-stages]");
    var verdictEl = root.querySelector("[data-reel-verdict]");
    var btn = root.querySelector("[data-reel-play]");
    var bar = root.querySelector("[data-reel-bar] span") || root.querySelector(".cfh-reel-bar span");
    var note = root.querySelector("[data-reel-note]");
    fetch("/receipt-reel.json").then(function (r) { return r.json(); }).then(function (data) {
      var d = data.decision, chain = d.chain || [];
      note.textContent = LANG === "es"
        ? "Repetición de 30 segundos de una decisión real grabada (" + d.decision_id + "), grabada el 2026-11-26 — no es una llamada en vivo."
        : "30-second replay of a real recorded decision (" + d.decision_id + "), recorded 2026-11-26 — not a live call.";
      btn.addEventListener("click", function () {
        btn.disabled = true; stageList.innerHTML = ""; verdictEl.textContent = ""; if (bar) bar.style.width = "0%";
        var i = 0;
        var iv = setInterval(function () {
          if (i >= chain.length) {
            clearInterval(iv);
            verdictEl.innerHTML = '<span class="cfh-verdict cfh-v-blocked">' + esc(d.verdict) + '</span>' +
              '<p class="cfh-plain">' + (LANG === "es" ? "CAIN-42 lo detuvo. La acción nunca ocurrió." : "CAIN-42 stopped it. The action never happened.") + '</p>' +
              '<div class="cfh-receipt">receipt: ' + esc(d.decision_id) + '</div>';
            btn.disabled = false; btn.textContent = "Replay the 30 seconds";
            if (bar) if (bar) bar.style.width = "100%";
            return;
          }
          var s = chain[i++];
          var li = document.createElement("li");
          li.className = "cfh-reel-row";
          li.innerHTML = '<b>' + esc(s.stage) + '</b><span class="' + (s.verdict === "deny" ? "cfh-no" : "cfh-ok") + '">' + esc(s.verdict) + '</span><span>' + esc(s.detail) + '</span>';
          stageList.appendChild(li);
          stageList.scrollTop = stageList.scrollHeight;
          if (bar) if (bar) bar.style.width = ((i / chain.length) * 100).toFixed(1) + "%";
        }, 1600);
      });
    }).catch(function () { note.textContent = "Reel unavailable right now."; });
  }
  document.querySelectorAll("[data-cfh]").forEach(initDemo);
  var quiz = document.querySelector("[data-quiz]");
  if (quiz) initQuiz(quiz);
  var reel = document.querySelector("[data-reel]");
  if (reel) initReel(reel);
  var progress = document.querySelector(".cfh-progress span");
  if (progress) {
    var update = function () {
      var h = document.documentElement, max = (h.scrollHeight - h.clientHeight) || 1;
      progress.style.width = Math.max(0, Math.min(100, (h.scrollTop / max) * 100)).toFixed(1) + "%";
    };
    window.addEventListener("scroll", update, { passive: true }); update();
  }
})();
