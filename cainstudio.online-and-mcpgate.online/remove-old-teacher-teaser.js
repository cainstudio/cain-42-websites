/* Temporary cache bridge (2026-11-02).
 *
 * The old CAIN-42 Teacher teaser ("Become a CAIN-42 developer in a few hours")
 * has been removed from cain-teacher.js. Browsers that cached the previous
 * script under its immutable ?v=<hash> URL can keep injecting that teaser until
 * the URL changes, so this small, dependency-free guard removes it if it
 * appears. It does not touch the Teacher launcher or any other widget.
 *
 * This file can be deleted once the teacher asset URL has been refreshed for
 * returning visitors. It is served with a normal cache policy, not immutable.
 */
(function () {
  "use strict";
  function removeOldTeaser() {
    var nodes = document.querySelectorAll(".ctw-teaser");
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].parentNode) nodes[i].parentNode.removeChild(nodes[i]);
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", removeOldTeaser);
  } else {
    removeOldTeaser();
  }
  if (window.MutationObserver) {
    var observer = new MutationObserver(removeOldTeaser);
    observer.observe(document.documentElement, { childList: true, subtree: true });
    // The teaser is injected 2.5 s after load; 30 s is ample. Stop observing
    // afterwards so this guard has no permanent cost.
    setTimeout(function () { observer.disconnect(); }, 30000);
  }
})();
