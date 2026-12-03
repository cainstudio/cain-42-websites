(function () {
  "use strict";
  var url = "https://cainstudio.online/eli15.html";
  var text = "Your AI just moved $5,000. Can you prove it was allowed? CAIN-42 explained like you're 15:";
  document.querySelectorAll("[data-eli-share]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (navigator.share) {
        navigator.share({ title: "Your AI just moved $5,000. Can you prove it was allowed?", text: text, url: url }).catch(function () {});
        return;
      }
      var payload = text + " " + url;
      var done = function () { var o = b.textContent; b.textContent = "Copied — send it →"; setTimeout(function () { b.textContent = o; }, 2000); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(payload).then(done, done);
      else { window.prompt("Copy this:", payload); }
    });
  });
})();
/* Generic share targets: fills links from data-share-url / data-share-text. */
(function () {
  "use strict";
  document.querySelectorAll("[data-share-targets]").forEach(function (box) {
    var url = box.getAttribute("data-share-url") || location.href.split("#")[0];
    var text = box.getAttribute("data-share-text") || document.title;
    var enc = encodeURIComponent;
    var links = [
      ["X", "https://twitter.com/intent/tweet?text=" + enc(text) + "&url=" + enc(url)],
      ["LinkedIn", "https://www.linkedin.com/sharing/share-offsite/?url=" + enc(url)],
      ["WhatsApp", "https://wa.me/?text=" + enc(text + " " + url)],
      ["Telegram", "https://t.me/share/url?url=" + enc(url) + "&text=" + enc(text)],
      ["Reddit", "https://www.reddit.com/submit?url=" + enc(url) + "&title=" + enc(text)]
    ];
    links.forEach(function (l) {
      var a = document.createElement("a");
      a.className = "share-target"; a.href = l[1]; a.target = "_blank"; a.rel = "noopener noreferrer";
      a.textContent = l[0]; box.appendChild(a);
    });
  });
})();
