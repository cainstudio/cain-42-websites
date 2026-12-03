/* CAIN-42 visitor layer — progress, chapter rail, tabs, quiz. No dependencies. */
(function () {
  "use strict";
  var doc = document;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }

  /* ---------- progress bar ---------- */
  var bar = doc.getElementById("vl-progress");
  if (!bar) { bar = doc.createElement("div"); bar.id = "vl-progress"; doc.body.appendChild(bar); }
  function onScroll() {
    var h = doc.documentElement;
    var max = (h.scrollHeight - h.clientHeight) || 1;
    var pct = Math.max(0, Math.min(100, (h.scrollTop || doc.body.scrollTop) / max * 100));
    bar.style.width = pct.toFixed(2) + "%";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  /* ---------- chapter rail ---------- */
  var sections = ["start", "eli15", "three-ways", "spot-the-fake", "plain-evidence", "plain-faq", "what-cain-does", "keystone", "omega-auditor", "organism-history"];
  var labels = {
    "start": "Start here", "eli15": "Explain like I'm 15", "three-ways": "3 ways to read",
    "spot-the-fake": "Spot the fake", "plain-evidence": "What the evidence shows", "plain-faq": "Questions", "what-cain-does": "Watch it decide",
    "keystone": "Find fake, prove fix", "omega-auditor": "Verify a receipt", "organism-history": "The story"
  };
  var rail = doc.getElementById("vl-rail");
  if (!rail) {
    rail = doc.createElement("nav");
    rail.id = "vl-rail";
    rail.setAttribute("aria-label", "Page chapters");
    sections.forEach(function (id) {
      if (!doc.getElementById(id)) return;
      var a = doc.createElement("a");
      a.href = "#" + id;
      a.setAttribute("aria-label", labels[id] || id);
      var sp = doc.createElement("span");
      sp.textContent = labels[id] || id;
      a.appendChild(sp);
      rail.appendChild(a);
    });
    doc.body.appendChild(rail);
  }
  var dots = $$("a", rail);
  function active() {
    var y = (window.scrollY || window.pageYOffset) + (parseInt(getComputedStyle(doc.documentElement).getPropertyValue("--vl-top")) || 90) + 80;
    var best = null, bestTop = -Infinity;
    sections.forEach(function (id) {
      var el = doc.getElementById(id);
      if (!el) return;
      var top = el.getBoundingClientRect().top + (window.scrollY || window.pageYOffset);
      if (top <= y && top > bestTop) { bestTop = top; best = id; }
    });
    dots.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + best); });
  }
  window.addEventListener("scroll", active, { passive: true });
  active();

  /* ---------- "3 ways" tabs ---------- */
  $$("[data-vl-tabs]").forEach(function (wrap) {
    var btns = $$("[data-vl-tab]", wrap);
    var panels = $$("[data-vl-panel]", wrap);
    btns.forEach(function (b, i) {
      b.addEventListener("click", function () {
        btns.forEach(function (x, j) {
          x.setAttribute("aria-selected", i === j ? "true" : "false");
          x.tabIndex = i === j ? 0 : -1;
        });
        panels.forEach(function (p, j) { p.setAttribute("data-active", i === j ? "1" : "0"); });
      });
    });
  });

  /* ---------- share helper ---------- */
  function sharePayload(payload, btn, doneLabel, url) {
    if (navigator.share) {
      navigator.share({ title: "Can you prove your AI was allowed to act?", text: payload.split(" https://")[0], url: url || "https://cainstudio.online/challenge.html" }).catch(function () {});
      return;
    }
    var done = function () {
      if (!btn) return;
      var o = btn.textContent; btn.textContent = doneLabel || "Copied ✓";
      setTimeout(function () { btn.textContent = o; }, 2000);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(payload).then(done, done);
    else {
      var ta = doc.createElement("textarea"); ta.value = payload; doc.body.appendChild(ta); ta.select();
      try { doc.execCommand("copy"); } catch (e) {} doc.body.removeChild(ta); done();
    }
  }

  function isSpanish() {
    return (doc.documentElement.lang || "").toLowerCase().indexOf("es") === 0 ||
      location.pathname.indexOf(".es.") >= 0;
  }

  /* ---------- shareable score card ---------- */
  function makeScoreCard(score, total) {
    var c = document.createElement("canvas");
    c.width = 1200; c.height = 630;
    var x = c.getContext("2d");
    var es = isSpanish();
    var g = x.createLinearGradient(0, 0, 1200, 630);
    g.addColorStop(0, "#0b1020"); g.addColorStop(1, "#1a0a12");
    x.fillStyle = g; x.fillRect(0, 0, 1200, 630);
    x.fillStyle = "#d81f2e"; x.fillRect(0, 0, 1200, 10);
    x.fillStyle = "#ffffff"; x.font = "900 44px system-ui, Arial"; x.fillText("CAIN-42", 72, 100);
    x.fillStyle = "#fde68a"; x.font = "700 20px ui-monospace, monospace"; x.fillText("THE 10-SECOND AI TRUST TEST", 72, 140);
    x.fillStyle = "#b9c3d8"; x.font = "700 30px system-ui, Arial"; x.fillText(es ? "PUNTUACIÓN" : "I scored", 72, 235);
    x.fillStyle = "#86efac"; x.font = "900 150px system-ui, Arial"; x.fillText(score + "/" + total, 72, 370);
    x.fillStyle = "#ffffff"; x.font = "800 44px system-ui, Arial"; x.fillText(es ? "¿Puedes probar que tu IA" : "Can you prove your AI", 72, 440);
    x.fillText(es ? "tenía permiso?" : "was allowed to act?", 72, 495);
    x.fillStyle = "#86efac"; x.font = "700 26px ui-monospace, monospace"; x.fillText(es ? "cainstudio.online/challenge.es.html" : "cainstudio.online/challenge", 72, 560);
    x.fillStyle = "#fca5a5"; x.font = "700 18px ui-monospace, monospace"; x.fillText("AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL", 72, 600);
    x.strokeStyle = "#2b3760"; x.lineWidth = 2; x.strokeRect(800, 200, 320, 270);
    x.fillStyle = "#fde68a"; x.font = "700 18px ui-monospace, monospace"; x.fillText(es ? "RECIBO" : "RECEIPT", 824, 238);
    x.fillStyle = "#b9c3d8"; x.font = "600 16px ui-monospace, monospace"; x.fillText(es ? "prueba de 10 s" : "10-second test", 824, 280);
    x.fillText(es ? "decisión real" : "real decision", 824, 308);
    x.fillText(es ? "puntuación" : "shareable score", 824, 336);
    x.fillStyle = "#86efac"; x.fillText("challenge.html", 824, 390);
    x.fillStyle = "#8f9bb5"; x.fillText("no signup", 824, 425);
    c.toBlob(function (blob) {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = es ? "cain42-trust-score-es.png" : "cain42-trust-score.png";
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    }, "image/png");
  }

  /* ---------- quiz + shareable score ---------- */
  $$("[data-vl-quiz]").forEach(function (quiz) {
    var questions = $$(".vl-q", quiz);
    var isES = (doc.documentElement.lang || "").toLowerCase().indexOf("es") === 0;
    var answered = 0, correct = 0;
    questions.forEach(function (q) {
      var answer = q.getAttribute("data-answer");
      $$("button", q).forEach(function (b) {
        b.addEventListener("click", function () {
          if (q.classList.contains("answered")) return;
          q.classList.add("answered");
          answered += 1;
          if (b.getAttribute("data-k") === answer) correct += 1;
          $$("button", q).forEach(function (x) {
            if (x.getAttribute("data-k") === answer) x.classList.add("ok");
            else if (x === b) x.classList.add("no");
            x.disabled = true;
          });
          if (answered === questions.length && !$(".vl-quiz-share", quiz)) {
            var d = doc.createElement("div");
            d.className = "vl-quiz-share";
            d.innerHTML = isES
              ? "<b>Has acertado " + correct + " de " + questions.length + ".</b> <span>¿Puede un amigo hacerlo mejor?</span> <button type='button' class='vl-btn primary' data-score-share>Reta a un amigo →</button> <button type='button' class='vl-btn' data-score-card>Descargar mi tarjeta (PNG)</button>"
              : "<b>You got " + correct + " of " + questions.length + ".</b> <span>Can a friend do better?</span> <button type='button' class='vl-btn primary' data-score-share>Challenge a friend →</button> <button type='button' class='vl-btn' data-score-card>Download my score card (PNG)</button>";
            quiz.appendChild(d);
            var scoreText = isES
              ? ("Obtuve " + correct + "/" + questions.length + " en la prueba de confianza de 10 segundos de CAIN-42. ¿Puedes probar que tu IA tenía permiso?")
              : ("I got " + correct + "/" + questions.length + " on the CAIN-42 10-second AI trust test. Can you prove your AI was allowed?");
            var shareUrl = isES ? "https://cainstudio.online/challenge.es.html" : "https://cainstudio.online/challenge.html";
            var enc = encodeURIComponent(scoreText), eu = encodeURIComponent(shareUrl);
            var social = '<div class="vl-score-share">' +
              '<a href="https://twitter.com/intent/tweet?text=' + enc + '&amp;url=' + eu + '" target="_blank" rel="noopener">X</a>' +
              '<a href="https://www.linkedin.com/sharing/share-offsite/?url=' + eu + '" target="_blank" rel="noopener">LinkedIn</a>' +
              '<a href="https://wa.me/?text=' + enc + '%20' + eu + '" target="_blank" rel="noopener">WhatsApp</a>' +
              '<a href="https://www.reddit.com/submit?url=' + eu + '&amp;title=' + enc + '" target="_blank" rel="noopener">Reddit</a>' +
              '<a href="https://t.me/share/url?url=' + eu + '&amp;text=' + enc + '" target="_blank" rel="noopener">Telegram</a>' +
              '</div>';
            d.insertAdjacentHTML("beforeend", social);
            try { document.dispatchEvent(new CustomEvent("cain:quiz", { detail: { score: correct, total: questions.length } })); } catch (e) {}
            var sb = $("[data-score-share]", d);
            if (sb) sb.addEventListener("click", function () {
              sharePayload(isES
                ? ("He acertado " + correct + "/" + questions.length + " en el test de confianza en IA de CAIN-42. ¿Puedes probar que tu IA estaba permitida? https://cainstudio.online/challenge.es.html")
                : ("I got " + correct + "/" + questions.length + " on the CAIN-42 10-second AI trust test. Can you prove your AI was allowed? https://cainstudio.online/challenge.html"),
                sb, isES ? "Copiado — envíalo →" : "Copied — send it →");
            });
            var cb = $("[data-score-card]", d);
            if (cb) cb.addEventListener("click", function () { makeScoreCard(correct, questions.length); });
          }
        });
      });
    });
  });


  /* ---------- permission slip + share ---------- */
  var perms = $$("[data-vl-perm]");
  if (perms.length) {
    var allowedEl = $("[data-vl-allowed]"), deniedEl = $("[data-vl-denied]");
    function refreshSlip() {
      var yes = [], no = [];
      perms.forEach(function (i) { (i.checked ? yes : no).push(i.getAttribute("data-label")); });
      var es = (doc.documentElement.lang || "").toLowerCase().indexOf("es") === 0;
      if (allowedEl) allowedEl.textContent = yes.length ? yes.join(", ") : (es ? "nada" : "nothing");
      if (deniedEl) deniedEl.textContent = no.length ? no.join(", ") : (es ? "nada (falla cerrado)" : "nothing (fail closed)");
    }
    perms.forEach(function (i) { i.addEventListener("change", refreshSlip); });
    refreshSlip();
  }
  $$("[data-vl-share]").forEach(function (b) {
    b.addEventListener("click", function () {
      var u = b.getAttribute("data-vl-share-url") || "https://cainstudio.online/challenge.html";
      var txt = b.getAttribute("data-vl-share-text") || ("Your AI just did something. Can you prove it was allowed? Take the 10-second test: " + u);
      sharePayload(txt, b, "Copied ✓", u);
    });
  });


  /* ---------- receipt of the day (real seal) ---------- */
  $$("[data-vl-rotd]").forEach(function (box) {
    fetch("/omega-auditor.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
      var s = d && d.seals && d.seals[0]; if (!s) return;
      var l = box.querySelector("[data-vl-rotd-label]"); if (l) l.textContent = s.label;
      var b = box.querySelector("[data-vl-rotd-bundle]"); if (b) b.textContent = "publication seal · " + s.bundle;
      box.hidden = false;
    }).catch(function () {});
  });

  /* ---------- downloadable permission-slip card ---------- */
  $$("[data-vl-card]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var yes = [], no = [];
      $$("[data-vl-perm]").forEach(function (i) { (i.checked ? yes : no).push(i.getAttribute("data-label")); });
      var c = doc.createElement("canvas"); c.width = 1080; c.height = 1080;
      var g = c.getContext("2d");
      g.fillStyle = "#080d1c"; g.fillRect(0, 0, 1080, 1080);
      g.fillStyle = "#e11d48"; g.fillRect(0, 0, 1080, 14);
      g.fillStyle = "#fb7185"; g.font = "bold 30px system-ui,Segoe UI,Roboto,sans-serif";
      g.fillText("THE 10-SECOND AI TRUST TEST", 70, 96);
      g.fillStyle = "#eef2ff"; g.font = "bold 56px system-ui,Segoe UI,Roboto,sans-serif";
      g.fillText("My AI permission slip", 70, 186);
      g.font = "bold 36px system-ui,Segoe UI,Roboto,sans-serif";
      g.fillText("Allowed: " + (yes.length ? yes.join(", ") : "nothing"), 70, 280);
      g.fillText("Denied: " + (no.length ? no.join(", ") : "nothing"), 70, 336);
      g.fillStyle = "#a8b3ce"; g.font = "26px system-ui,Segoe UI,Roboto,sans-serif";
      g.fillText("Every action needs a check and a signed receipt.", 70, 410);
      g.fillStyle = "#0f1830"; g.fillRect(70, 470, 940, 360);
      g.strokeStyle = "#23304f"; g.lineWidth = 2; g.strokeRect(70, 470, 940, 360);
      g.fillStyle = "#fb7185"; g.font = "bold 28px system-ui,Segoe UI,Roboto,sans-serif";
      g.fillText("CAIN-42 · ACTION RECEIPT", 100, 522);
      g.fillStyle = "#eef2ff"; g.font = "26px system-ui,Segoe UI,Roboto,sans-serif";
      g.fillText("Agent: agent-7", 100, 584);
      g.fillText("Proof: signed · hash-chained", 100, 634);
      g.fillText("Verify: cainstudio.online/challenge", 100, 684);
      g.fillStyle = "#22c55e"; g.font = "bold 28px system-ui,Segoe UI,Roboto,sans-serif";
      g.fillText("PREVIEW · AGI NOT ESTABLISHED · RSI EXPERIMENTAL", 100, 770);
      c.toBlob(function (blob) {
        var a = doc.createElement("a"); a.href = URL.createObjectURL(blob);
        a.download = "cain42-permission-slip.png"; a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      });
    });
  });

  /* ---------- spot the fake ---------- */
  $$("[data-vl-fake]").forEach(function (wrap) {
    var sec = wrap.closest ? wrap.closest("section") : wrap.parentNode;
    var cards = $$(".vl-fake-card", wrap);
    var verdict = sec ? $("[data-vl-fake-verdict]", sec) : null;
    var reveal = sec ? $("[data-vl-fake-reveal]", sec) : null;
    var picked = null;
    cards.forEach(function (c) {
      c.addEventListener("click", function () {
        picked = c.getAttribute("data-fake");
        cards.forEach(function (x) { x.classList.toggle("picked", x === c); });
      });
    });
    if (reveal) reveal.addEventListener("click", function () {
      cards.forEach(function (x) {
        var k = x.getAttribute("data-fake");
        x.classList.toggle("ok", k === "c");
        if (picked && k === picked && k !== "c") x.classList.add("no");
      });
      if (verdict) {
        verdict.hidden = false;
        try { verdict.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" }); } catch (e) {}
      }
      reveal.disabled = true;
    });
  });

  /* ---------- mobile next bar (60-second tour) ---------- */
  var tour = [["start","The 10-second test"],["eli15","Explain like I'm 15"],["spot-the-fake","Spot the fake"],["learn","For students & teachers"],["three-ways","Same idea, 3 depths"],["plain-evidence","What the evidence shows"],["plain-faq","Straight answers"],["what-cain-does","Watch it decide"],["keystone","Find fake, prove fix"],["omega-auditor","Verify a receipt"],["organism-history","The story"]];
  var bar = doc.getElementById("vl-nextbar");
  if (!bar) {
    bar = doc.createElement("div"); bar.id = "vl-nextbar";
    var tt = doc.createElement("div"); tt.className = "t"; tt.innerHTML = "<span>Next</span><b></b>";
    var nb = doc.createElement("button"); nb.type = "button"; nb.textContent = "Next →";
    var xb = doc.createElement("button"); xb.type = "button"; xb.className = "x"; xb.setAttribute("aria-label","Dismiss"); xb.textContent = "✕";
    bar.appendChild(tt); bar.appendChild(nb); bar.appendChild(xb); doc.body.appendChild(bar);
    xb.addEventListener("click", function(){ bar.classList.remove("on"); try{ sessionStorage.setItem("vl-nextbar","off"); }catch(e){} });
  }
  function tourIndex() {
    var y = (window.scrollY || window.pageYOffset) + (parseInt(getComputedStyle(doc.documentElement).getPropertyValue("--vl-top")) || 90) + 100;
    var idx = -1;
    tour.forEach(function (s, i) { var el = doc.getElementById(s[0]); if (!el) return; var top = el.getBoundingClientRect().top + (window.scrollY || window.pageYOffset); if (top <= y) idx = i; });
    return idx;
  }
  function syncBar() {
    var off = false; try { off = sessionStorage.getItem("vl-nextbar") === "off"; } catch(e) {}
    var i = tourIndex();
    if (off || i < 0 || i >= tour.length - 1) { bar.classList.remove("on"); return; }
    var nxt = tour[i + 1];
    if (!doc.getElementById(nxt[0])) { bar.classList.remove("on"); return; }
    var b = bar.querySelector("b"); if (b) b.textContent = nxt[1];
    bar.classList.add("on");
    var nb = bar.querySelector("button:not(.x)");
    if (nb) { nb.onclick = function () { location.hash = "#" + nxt[0]; }; }
  }
  window.addEventListener("scroll", syncBar, { passive: true });
  window.addEventListener("resize", syncBar);
  syncBar();
  /* ---------- copy the "verify" hint / count seals ---------- */
  var stat = doc.querySelector("[data-vl-count]");
  if (stat) {
    fetch("/rsi-claims.json", { cache: "no-store" }).then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.claims) stat.textContent = d.claims.length; })
      .catch(function () {});
  }
})();
