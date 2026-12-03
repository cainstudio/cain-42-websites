/* The 10-second AI trust test — pure self-assessment + share helpers. No engine, no tracking. */
(function () {
  "use strict";
  var URL = "https://cainstudio.online/challenge.html";
  var state = { who: null, scope: null, blast: null, receipt: null };
  var keys = ["who", "scope", "blast", "receipt"];
  var out = document.getElementById("ch-out");

  function score() {
    return keys.filter(function (k) { return state[k] === "yes"; }).length;
  }
  function answered() {
    return keys.every(function (k) { return state[k]; });
  }

  document.querySelectorAll(".ch-yn button").forEach(function (b) {
    b.addEventListener("click", function () {
      var q = b.closest(".ch-q").getAttribute("data-q");
      var v = b.getAttribute("data-v");
      state[q] = v;
      b.closest(".ch-yn").querySelectorAll("button").forEach(function (o) {
        o.setAttribute("aria-pressed", String(o === b));
      });
    });
  });

  function render() {
    var n = score(), total = keys.length;
    var title, body, tone;
    if (n === 4) {
      title = "4 / 4 — you'd pass the paper test.";
      body = "Now the real test: check a receipt that was signed by a system you don't have to trust. It runs the math in your browser.";
      tone = "ok";
    } else if (n >= 2) {
      title = n + " / 4 — you'd stop some actions.";
      body = "The gap is almost always the receipt: without one, you can only ask the AI what it did. CAIN-42 makes the receipt checkable offline.";
      tone = "mid";
    } else {
      title = n + " / 4 — right now you'd have to trust the AI.";
      body = "That is the normal state of AI today. CAIN-42 exists so a clear yes is required before the effect, and the record is signed after it.";
      tone = "no";
    }
    out.innerHTML =
      '<h2 class="' + (tone === "ok" ? "ch-ok" : tone === "no" ? "ch-no" : "") + '">' + title + "</h2>" +
      "<p>" + body + "</p>" +
      '<div class="ch-receipt" aria-label="Example receipt (concept preview)">' +
      "<b>receipt</b> · decision=<b>" + (n === 4 ? "ALLOW" : n >= 2 ? "REVIEW" : "DENY") + "</b> · action=transfer($5,000) " +
      "· checks=" + n + "/4 · signature=<b>Ed25519 (example)</b><br>" +
      "concept preview — a real receipt is verifiable in your browser at " +
      '<a href="https://cainstudio.online/omega-auditor.html">omega-auditor.html</a></div>' +
      '<div class="ch-actions">' +
      '<a class="ch-btn primary" href="/omega-auditor.html">Verify a real receipt in 10 seconds →</a>' +
      '<a class="ch-btn" href="/eli15.html">Explain it like I’m 15</a>' +
      "</div>";
    out.classList.add("on");
    out.scrollIntoView({ behavior: "smooth", block: "nearest" });
    document.querySelectorAll("[data-share-text]").forEach(function (el) {
      el.setAttribute("data-share-text", shareText());
    });
    var msg = document.getElementById("ch-msg");
    if (msg) msg.textContent = "Scored " + n + "/4.";
  }

  function shareText() {
    var n = answered() ? score() : null;
    return "Your AI can move $5,000 in 3 seconds. Can it prove it was allowed? " +
      (n === null ? "" : "I scored " + n + "/4 on the 10-second AI trust test. ") +
      "Take it → " + URL + " · every decision leaves a signed receipt you can verify yourself. " +
      "AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL";
  }

  var go = document.getElementById("ch-score");
  if (go) go.addEventListener("click", function () {
    if (!answered()) {
      out.innerHTML = '<h2>Answer all four first.</h2><p>Four questions, ten seconds — that is the whole test.</p>';
      out.classList.add("on");
      return;
    }
    render();
  });

  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    var t = document.createElement("textarea");
    t.value = text; document.body.appendChild(t); t.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(t);
    return Promise.resolve();
  }

  var native = document.getElementById("ch-native");
  if (native) native.addEventListener("click", function () {
    var data = { title: "The 10-second AI trust test", text: shareText(), url: URL };
    if (navigator.share) {
      navigator.share(data).catch(function () {});
    } else {
      copy(shareText()).then(function () {
        var msg = document.getElementById("ch-msg");
        if (msg) msg.textContent = "Copied. Send it to one person who thinks AI safety is abstract.";
      });
    }
  });

  var copyBtn = document.getElementById("ch-copy");
  if (copyBtn) copyBtn.addEventListener("click", function () {
    copy(shareText()).then(function () {
      document.getElementById("ch-msg").textContent = "Copied the test + link.";
    });
  });

  var x = document.getElementById("ch-x");
  if (x) x.addEventListener("click", function (e) {
    e.preventDefault();
    window.open("https://twitter.com/intent/tweet?text=" + encodeURIComponent(shareText()), "_blank", "noopener");
  });
  var li = document.getElementById("ch-li");
  if (li) li.addEventListener("click", function (e) {
    e.preventDefault();
    window.open("https://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent(URL), "_blank", "noopener");
  });
  var em = document.getElementById("ch-mail");
  if (em) em.addEventListener("click", function (e) {
    e.preventDefault();
    location.href = "mailto:?subject=" + encodeURIComponent("The 10-second AI trust test") +
      "&body=" + encodeURIComponent(shareText());
  });
})();
