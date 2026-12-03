/* "Why execution-layer governance": category filters and click-to-load video players.
   Nothing is requested from a third party until a visitor presses Play. No autoplay on page load, no tracking. */
(function () {
  "use strict";
  var root = document.getElementById("why-execution-layer");
  if (!root) return;
  var cards = Array.prototype.slice.call(root.querySelectorAll(".gvc-card"));
  var filters = Array.prototype.slice.call(root.querySelectorAll(".gvc-filter"));
  var count = root.querySelector(".gvc-count");
  var total = cards.length;

  filters.forEach(function (b) {
    b.addEventListener("click", function () {
      var cat = b.getAttribute("data-cat");
      var shown = 0;
      filters.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      cards.forEach(function (c) {
        var on = cat === "all" || (" " + c.getAttribute("data-cats") + " ").indexOf(" " + cat + " ") >= 0;
        c.hidden = !on;
        if (on) shown++;
      });
      if (count) {
        count.textContent = cat === "all"
          ? total + " relevant talks and demonstrations."
          : "Showing " + shown + " of " + total + " relevant talks and demonstrations.";
      }
    });
  });

  var active = null; // {stage, facade}
  function restore() {
    if (!active) return;
    active.stage.textContent = "";
    active.stage.appendChild(active.facade);
    active = null;
  }
  function blocked(stage, id) {
    stage.textContent = "";
    var p = document.createElement("p");
    p.className = "gvc-blocked";
    p.appendChild(document.createTextNode("The on-page player could not load here. "));
    var a = document.createElement("a");
    a.href = "https://www.youtube.com/watch?v=" + id;
    a.rel = "noopener noreferrer";
    a.target = "_blank";
    a.textContent = "Watch this video on YouTube";
    p.appendChild(a);
    p.appendChild(document.createTextNode("."));
    stage.appendChild(p);
  }
  root.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest(".gvc-play") : null;
    if (!btn || !root.contains(btn)) return;
    var id = btn.getAttribute("data-yt");
    if (!/^[A-Za-z0-9_-]{11}$/.test(id || "")) return;
    restore(); // one player at a time
    var stage = btn.parentNode;
    var f = document.createElement("iframe");
    f.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";
    f.title = btn.getAttribute("data-title") || "Video player";
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    f.referrerPolicy = "strict-origin-when-cross-origin";
    f.loading = "lazy";
    active = { stage: stage, facade: btn, id: id };
    stage.textContent = "";
    stage.appendChild(f);
    f.focus();
  });
  // If the site's content-security policy refuses the frame, say so and keep the direct link usable.
  document.addEventListener("securitypolicyviolation", function (ev) {
    if (!active) return;
    var d = ev.effectiveDirective || ev.violatedDirective || "";
    if (d.indexOf("frame-src") === 0 || d.indexOf("child-src") === 0 || d.indexOf("default-src") === 0) {
      if ((ev.blockedURI || "").indexOf("youtube") >= 0) { var a = active; active = null; blocked(a.stage, a.id); }
    }
  });
})();
