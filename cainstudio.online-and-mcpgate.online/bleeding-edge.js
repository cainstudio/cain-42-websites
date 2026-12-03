/* CAIN-42 — bleeding-edge theme runtime.
   Presentation only: decorative aurora, pointer light, scan line, scroll progress,
   card glints and a scroll reveal. It never changes copy, routes, forms or behaviour. */
(function () {
  "use strict";
  var root = document.documentElement;
  var body = document.body;
  if (!body || body.dataset.beTheme === "bleeding-edge") return;
  body.dataset.beTheme = "bleeding-edge";

  var reduce = false;
  try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  /* ---- aurora backdrop -------------------------------------------------- */
  if (!document.getElementById("be-bg")) {
    var bg = document.createElement("div");
    bg.id = "be-bg";
    bg.className = "be-bg";
    bg.setAttribute("aria-hidden", "true");
    bg.innerHTML =
      '<span class="be-orb be-o1"><i class="be-orb-in"></i></span>' +
      '<span class="be-orb be-o2"><i class="be-orb-in"></i></span>' +
      '<span class="be-orb be-o3"><i class="be-orb-in"></i></span>' +
      '<span class="be-orb be-o4"><i class="be-orb-in"></i></span>' +
      '<span class="be-spot"></span>' +
      '<span class="be-scan"></span>' +
      '<span class="be-grid"></span>';
    body.insertBefore(bg, body.firstChild);
  }
  body.classList.add("be-theme");

  /* ---- browser chrome --------------------------------------------------- */
  var meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = "#05050A";

  /* ---- scroll progress -------------------------------------------------- */
  var progress = document.getElementById("be-progress");
  if (!progress) {
    progress = document.createElement("div");
    progress.id = "be-progress";
    progress.setAttribute("aria-hidden", "true");
    body.appendChild(progress);
  }
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
      progress.style.transform = "scaleX(" + p.toFixed(4) + ")";
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---- pointer light + card glints (desktop / fine pointer only) -------- */
  var fine = true;
  try { fine = window.matchMedia("(pointer: fine)").matches; } catch (e) {}
  var glints = [];
  if (fine && !reduce) {
    var bgEl = document.getElementById("be-bg");
    var pointerX = window.innerWidth * 0.5, pointerY = window.innerHeight * 0.35;
    var pointerRaf = 0;
    window.addEventListener("pointermove", function (ev) {
      pointerX = ev.clientX; pointerY = ev.clientY;
      if (pointerRaf) return;
      pointerRaf = window.requestAnimationFrame(function () {
        if (bgEl) {
          bgEl.style.setProperty("--be-mx", pointerX + "px");
          bgEl.style.setProperty("--be-my", pointerY + "px");
        }
        pointerRaf = 0;
      });
    }, { passive: true });

    var cardSel = ".c42-card,.tp-card,.t25-card,.om-card,.cp-k,.cp-m,.fwf-plan,.fwf-ladder > li,.card,.stat-card,.rsi-card,.cl-q,.ct-card,.gvc-flow li,.t25-hub-list li,.t25-demo,.tp-note,.core > li";
    glints = Array.prototype.slice.call(document.querySelectorAll(cardSel), 0, 320);
    glints.forEach(function (card) {
      if (!card || card.querySelector(":scope > .be-glint")) return;
      if (getComputedStyle(card).position === "static") card.style.position = "relative";
      var g = document.createElement("i");
      g.className = "be-glint";
      g.setAttribute("aria-hidden", "true");
      card.appendChild(g);
      var interactive = !!card.querySelector("input,textarea,select");
      if (!interactive) card.setAttribute("data-be-tilt", "");
      card.addEventListener("pointermove", function (ev) {
        var r = card.getBoundingClientRect();
        card.style.setProperty("--be-cx", (ev.clientX - r.left) + "px");
        card.style.setProperty("--be-cy", (ev.clientY - r.top) + "px");
        if (!interactive && r.width && r.height) {
          var dx = (ev.clientX - r.left) / r.width - 0.5;
          var dy = (ev.clientY - r.top) / r.height - 0.5;
          card.style.setProperty("--be-ry", (dx * 2.4).toFixed(2) + "deg");
          card.style.setProperty("--be-rx", (-dy * 2.4).toFixed(2) + "deg");
        }
      }, { passive: true });
      card.addEventListener("pointerenter", function () {
        g.style.setProperty("opacity", "1", "important");
      }, { passive: true });
      card.addEventListener("pointerleave", function () {
        card.style.setProperty("--be-rx", "0deg");
        card.style.setProperty("--be-ry", "0deg");
        g.style.setProperty("opacity", "0", "important");
      }, { passive: true });
    });
    // A tiny parallax on the orbs (keeps them feeling alive without moving content).
    var px = 0, py = 0, tx = 0, ty = 0, parallaxRaf = 0;
    window.addEventListener("pointermove", function (ev) {
      tx = (ev.clientX / window.innerWidth - 0.5) * 2;
      ty = (ev.clientY / window.innerHeight - 0.5) * 2;
      if (parallaxRaf) return;
      parallaxRaf = window.requestAnimationFrame(function () {
        px += (tx - px) * 0.08; py += (ty - py) * 0.08;
        if (bgEl) bgEl.style.setProperty("--be-shift", px.toFixed(3));
        if (bgEl) bgEl.style.setProperty("--be-shift-y", py.toFixed(3));
        parallaxRaf = 0;
      });
    }, { passive: true });
  }

  /* ---- tactile click ripple --------------------------------------------- */
  var rippleSel = ".c42-btn,.fwf-btn,.cf-btn,.ac-btn,.cs-go,.tp-form button,.t25-demo button,.oa-controls button,.ca-b,.vl-btn,button.btn";
  document.addEventListener("pointerdown", function (ev) {
    var host = ev.target && ev.target.closest ? ev.target.closest(rippleSel) : null;
    if (!host || host.disabled) return;
    var r = host.getBoundingClientRect();
    var dot = document.createElement("span");
    dot.className = "be-ripple";
    dot.setAttribute("aria-hidden", "true");
    dot.style.left = (ev.clientX - r.left) + "px";
    dot.style.top = (ev.clientY - r.top) + "px";
    host.classList.add("be-ripple-host");
    host.appendChild(dot);
    window.setTimeout(function () { if (dot.parentNode) dot.parentNode.removeChild(dot); }, 680);
  }, { passive: true });


  /* ---- scroll reveal ---------------------------------------------------- */
  var selectors = [
    ".c42-card", ".tp-card", ".t25-card", ".ac-rung", ".ac-stats > div",
    ".om-card", ".cp-k", ".cp-m", ".fwf-plan", ".fwf-ladder > li",
    ".fwf-engines > div", ".fwf-live", ".fwf-selfscan", ".fwf-daily",
    ".card", ".stat-card", ".rsi-card", ".cl-q", ".ct-card", ".gvc-flow li",
    ".t25-hub-list li", ".t25-demo", ".t25-note", ".core > li"
  ].join(",");
  if (reduce || !("IntersectionObserver" in window)) {
    root.classList.remove("be-js");
    return;
  }
  root.classList.add("be-js");
  var vh = window.innerHeight || 800;
  var nodes = Array.prototype.slice.call(document.querySelectorAll(selectors), 0, 320);
  var observe = [];
  nodes.forEach(function (el) {
    if (el.closest("#be-bg") || el.classList.contains("be-reveal")) return;
    var r = el.getBoundingClientRect();
    if (r.top < vh * 0.92 && r.bottom > 0) return; // already on screen: no flash
    el.classList.add("be-reveal");
    observe.push(el);
  });
  if (!observe.length) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("be-in");
        io.unobserve(entry.target);
      }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
  observe.forEach(function (el) { io.observe(el); });
  /* safety net: anything still hidden after 6 s is shown (e.g. IO glitch) */
  setTimeout(function () {
    observe.forEach(function (el) {
      if (!el.classList.contains("be-in")) el.classList.add("be-in");
    });
  }, 6000);
})();
