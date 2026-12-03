/* First-party, cookie-free counting (2026-11-11): one page view and each link click, sent to this site only.
   No cookies, no identifiers stored in the browser. Skipped when the browser asks not to be tracked. */
(function () {
  "use strict";
  if (navigator.doNotTrack === "1" || window.doNotTrack === "1" || navigator.globalPrivacyControl) return;
  var page = location.host.replace(/^www\./, "") + location.pathname;
  function send(o) {
    try {
      var b = new Blob([JSON.stringify(o)], { type: "text/plain" });
      if (!(navigator.sendBeacon && navigator.sendBeacon("/api/metrics/event", b)))
        fetch("/api/metrics/event", { method: "POST", body: JSON.stringify(o), keepalive: true });
    } catch (e) {}
  }
  var ref = ""; try { ref = document.referrer ? new URL(document.referrer).host.replace(/^www\./, "") : ""; } catch (e) {}
  if (ref === location.host.replace(/^www\./, "")) ref = "";
  send({ kind: "view", page: page, ref: ref });
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest("a[href]"); if (!a) return;
    var u; try { u = new URL(a.getAttribute("href"), location.href); } catch (x) { return; }
    if (!/^https?:$/.test(u.protocol)) return;
    send({ kind: "click", page: page, target: (u.host === location.host ? "" : u.host) + u.pathname + (u.hash || "") });
  }, true);
})();
