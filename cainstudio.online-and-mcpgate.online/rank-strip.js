/* E124 live strip: keeps the top-of-page rank strip current from /rank-live.json.
   Adds no claim of its own — it only re-renders the measured feed. */
(function () {
  var POLL = 60000, el = null;
  function findStrip() {
    return document.getElementById('cain-rank-live') ||
      document.querySelector('[data-e124-live-strip]') ||
      (document.querySelector('a[href="/cain-swebench-rank.html"]') || {}).parentElement;
  }
  function render(d) {
    var host = findStrip(); if (!host) return;
    var r = d && d.run, k = d && d.rank; if (!r || !k) return;
    var box = document.getElementById('cain-rank-live');
    if (!box) {
      box = document.createElement('span');
      box.id = 'cain-rank-live';
      box.style.cssText = 'display:inline-flex;align-items:center;gap:7px;margin-left:10px;font-size:11px;letter-spacing:.04em;font-weight:800;color:#86efac';
      var dot = document.createElement('i');
      dot.style.cssText = 'width:7px;height:7px;border-radius:50%;background:#86efac;display:inline-block;box-shadow:0 0 8px #86efac';
      box.appendChild(dot);
      var txt = document.createElement('span'); txt.id = 'cain-rank-live-txt'; box.appendChild(txt);
      host.appendChild(box);
    }
    var pct = (r.rate * 100).toFixed(1);
    document.getElementById('cain-rank-live-txt').textContent =
      'LIVE #' + k.rank + '/' + k.of + ' · ' + pct + '% (' + r.resolved + '/500) · to next +' +
      (k.next_above ? k.next_above.tasks_to_overtake : '—') + ' · to #1 +' + k.tasks_to_leader;
    var links = document.querySelectorAll('a[href="/cain-swebench-rank.html"]');
    for (var i = 0; i < links.length; i++) {
      if (/rank table/i.test(links[i].textContent)) links[i].textContent = 'All ' + k.of + ' ranked →';
    }
    if (!document.getElementById('cain-live-board-link')) {
      var a = document.createElement('a');
      a.id = 'cain-live-board-link'; a.href = '/rank'; a.textContent = 'Live board →';
      a.style.cssText = 'color:#93c5fd;margin-left:8px;font-weight:800';
      if (host && host.appendChild) host.appendChild(a);
    }
  }
  function tick() {
    fetch('/rank-live.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); }).then(render).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick); else tick();
  setInterval(tick, POLL);
})();
