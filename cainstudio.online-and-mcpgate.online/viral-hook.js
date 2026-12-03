/* Tiny, honest viral hook: a two-button poll, a share link and a copy button. No backend. */
(function () {
  "use strict";
  var root = document.querySelector("[data-csh-poll]");
  if (!root) return;
  var res = root.querySelector("[data-csh-res]");
  var url = "https://cainstudio.online/challenge.html";
  var challenge = "Your AI just moved $5,000. Can you prove it was allowed? Take the 10-second challenge: " + url;

  function answer(kind) {
    if (!res) return;
    res.textContent = kind === "yes"
      ? "Then show the receipt — a real one is signed, chained and checkable. Take the challenge ↓"
      : "If you can’t show it, that is the gap CAIN-42 closes. Take the challenge ↓";
    var s = document.getElementById("start");
    if (s) setTimeout(function () { s.scrollIntoView({ behavior: "auto", block: "start" }); }, 120);
  }
  root.querySelectorAll("[data-csh-answer]").forEach(function (b) {
    b.addEventListener("click", function () { answer(b.getAttribute("data-csh-answer")); });
  });

  var copy = document.querySelector("[data-csh-copy]");
  var copied = document.querySelector("[data-csh-copied]");
  if (copy) {
    copy.addEventListener("click", function () {
      var done = function () {
        if (copied) { copied.textContent = "Copied ✓"; setTimeout(function () { copied.textContent = ""; }, 1800); }
        else { var o = copy.textContent; copy.textContent = "Copied ✓"; setTimeout(function () { copy.textContent = o; }, 1800); }
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(challenge).then(done, done);
      else {
        var ta = document.createElement("textarea"); ta.value = challenge; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); } catch (e) {} document.body.removeChild(ta); done();
      }
    });
  }
})();
