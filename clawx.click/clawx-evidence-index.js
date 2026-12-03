/* /evidence/ index: filter bundles and files by name or SHA-256 (the page works without this script). */
(function () {
  "use strict";
  var q = document.getElementById("cxr-ev-q"), count = document.getElementById("cxr-ev-count"), boxes = Array.prototype.slice.call(document.querySelectorAll("details.cxr-ev"));
  var heads = boxes.map(function (d) { return d.querySelector("summary").textContent.toLowerCase(); });
  function run() {
    var t = q.value.trim().toLowerCase(), nb = 0, nf = 0;
    boxes.forEach(function (d, i) {
      var lis = d.querySelectorAll("li"), hit = 0, self = !t || heads[i].indexOf(t) >= 0;
      for (var j = 0; j < lis.length; j++) { var m = !t || self || lis[j].textContent.toLowerCase().indexOf(t) >= 0; lis[j].hidden = !m; if (m) hit++; }
      var show = self || hit > 0; d.hidden = !show; if (show) { nb++; nf += hit; }
      if (t && hit && !self) d.open = true;
    });
    count.textContent = nb.toLocaleString() + " bundles · " + nf.toLocaleString() + " files" + (t ? " match" : "");
  }
  var timer; q.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(run, 200); });
  if (location.hash.indexOf("#b-") === 0) { var d = document.getElementById(location.hash.slice(1)); if (d) d.open = true; }
  run();
})();
