/* Hugging Face icon next to every CAIN-42 product on the homepages; a click opens that product's own page in the
   CAIN-42 Hugging Face Space (#/find/<name> resolves it to its product, Top 100, service or KEYSTONE page). Styles come from the self-hosted hf-space-icons.css (clawx.click allows only those). */
(function () {
  "use strict";
  var SPACE = "/hf-space.html#/find/";
  var TARGETS = ".c42-card > h3, article.tg-card > h3, .c42-premier h3";
  var LOGO = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#FFD21E"/>' +
    '<circle cx="8.6" cy="10" r="1.5" fill="#3a3b45"/><circle cx="15.4" cy="10" r="1.5" fill="#3a3b45"/>' +
    '<path d="M7.4 13.8c1.2 2.3 2.8 3.4 4.6 3.4s3.4-1.1 4.6-3.4" stroke="#3a3b45" stroke-width="1.7" fill="none" stroke-linecap="round"/></svg>';

  if (!document.getElementById("c42-hf-style")) {
    var me = document.querySelector('script[src*="hf-space-icons.js"]');
    var lk = document.createElement("link");
    lk.id = "c42-hf-style"; lk.rel = "stylesheet";
    lk.href = "/hf-space-icons.css" + (me && me.src.indexOf("?") > 0 ? me.src.slice(me.src.indexOf("?")) : "");
    document.head.appendChild(lk);
  }

  function name(h) {
    var c = h.cloneNode(true);
    Array.prototype.forEach.call(c.querySelectorAll(".c42-lb,.c42-hf,small,sup"), function (x) { x.remove(); });
    return c.textContent.trim().replace(/\s+/g, " ").slice(0, 80);
  }
  // The Space resolves the name to its own page; the card's description and address go along so a product that is
  // only on this homepage still gets a real page there.
  function target(h) {
    var card = h.closest(".c42-card, article, section, .c42-premier, li") || h.parentElement || h, d = "";
    Array.prototype.some.call(card.querySelectorAll("p"), function (p) { var t = p.textContent.trim(); if (t.length > 20) { d = t.replace(/\s+/g, " ").slice(0, 280); return true; } return false; });
    var ln = h.querySelector("a[href]:not(.c42-hf)"), anchor = h.closest("[id]") || card.closest("[id]");
    var u = ln ? ln.href : location.origin + location.pathname + (anchor ? "#" + anchor.id : "");
    return SPACE + encodeURIComponent(name(h)) + "?d=" + encodeURIComponent(d) + "&u=" + encodeURIComponent(u);
  }
  function mark(h) {
    if (!h || h.querySelector(":scope > .c42-hf") || h.closest("nav,header,.c42-ticker,footer,[data-no-hf]")) return;
    var inLink = !!h.closest("a,button,[role=button]");
    var e = document.createElement(inLink ? "span" : "a");
    e.className = "c42-hf";
    e.innerHTML = LOGO;
    var label = "Try " + (name(h) || "CAIN-42") + " live on Hugging Face";
    e.title = label; e.setAttribute("aria-label", label);
    if (inLink) {       // no nested links inside clickable cards
      e.setAttribute("role", "link"); e.tabIndex = 0;
      var go = function (ev) { ev.preventDefault(); ev.stopPropagation(); window.open(target(h), "_blank", "noopener"); };
      e.addEventListener("click", go);
      e.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") go(ev); });
    } else {
      e.href = target(h); e.target = "_blank"; e.rel = "noopener";
      e.addEventListener("click", function (ev) { ev.stopPropagation(); });
    }
    h.appendChild(e);
  }
  function scan(root) {
    Array.prototype.forEach.call((root || document).querySelectorAll(TARGETS), mark);
    // product headings the live-status script badged (not the small menu/list badges)
    Array.prototype.forEach.call((root || document).querySelectorAll(".c42-lb:not(.c42-lb-sm)"), function (b) { mark(b.parentElement); });
  }
  scan();
  var pending = false;
  new MutationObserver(function () {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; scan(); });
  }).observe(document.body, { childList: true, subtree: true });
})();
