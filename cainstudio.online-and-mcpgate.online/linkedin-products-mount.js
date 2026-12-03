/* Mount the shared LinkedIn products hub on mcpgate.online.
   The hub script is same-origin (served from the gateway's frontend dir); its data calls go to
   cainstudio.online, which the mcpgate CSP already allows in connect-src. */
(function () {
  "use strict";
  function mount() {
    var el = document.getElementById("linkedin-products-root-mcpgate");
    if (el && window.CAIN_LP_MOUNT) window.CAIN_LP_MOUNT(el, "https://cainstudio.online");
    else if (el) el.innerHTML = '<p class="c42-note">The demo script did not load. Open <a href="https://cainstudio.online/#linkedin-products">the hub on cainstudio.online</a>.</p>';
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
