/* Fills the downloads section from the signed daily status (latest.json): verified date and status. If the status
   cannot be read or a file does not match, the section shows no green "verified" mark. Copy buttons for pip. */
(function () {
  "use strict";
  var sec = document.querySelector(".c42-dl"); if (!sec) return;
  var src = sec.getAttribute("data-latest");
  fetch(src, { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
    var pill = sec.querySelector("[data-dl-verified]");
    if (pill && j.all_match && j.verified_at) {
      var d = new Date(j.verified_at);
      pill.textContent = "✓ Verified " + d.toISOString().slice(0, 10) + " (checked daily)";
      pill.className = "dl-pill ok";
    }
  }).catch(function () {});
  sec.querySelectorAll("[data-dl-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var t = b.getAttribute("data-dl-copy"), o = b.textContent;
      var ok = function () { b.textContent = "Copied ✓"; b.classList.add("done"); setTimeout(function () { b.textContent = o; b.classList.remove("done"); }, 1800); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(ok, ok); else ok();
    });
  });
})();
