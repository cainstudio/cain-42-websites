(function () {
  'use strict';
  var dataEl = document.getElementById('acx-data');
  var D = dataEl ? JSON.parse(dataEl.textContent) : (window.ACX_DATA || null);
  if (!D) return;
  var tabs = document.querySelectorAll('.tabs button');
  tabs.forEach(function (b) {
    b.addEventListener('click', function () {
      tabs.forEach(function (x) { x.classList.remove('on'); });
      document.querySelectorAll('.tab').forEach(function (x) { x.classList.remove('on'); });
      b.classList.add('on');
      var el = document.getElementById(b.getAttribute('data-tab'));
      if (el) el.classList.add('on');
      if (b.getAttribute('data-tab') === 'chart') drawChart(currentFam);
    });
  });
  var swap = document.getElementById('swap');
  if (swap) swap.addEventListener('click', function () {
    var a = document.getElementById('answer'); if (a) a.classList.toggle('hidden');
  });

  var currentFam = 'combo_a';
  var box = document.getElementById('chartBox');
  var note = document.getElementById('chartNote');
  var famBtns = document.getElementById('famBtns');
  var names = {original:'original',order:'order',percent:'percent',synonym_a:'synonym A',combo_a:'combined',unseen_b:'unseen B'};
  function drawChart(fam) {
    currentFam = fam;
    if (!box) return;
    var f = D.fam[fam];
    var max = 1;
    box.innerHTML = '<div class="bar"><span class="b" style="height:' + (f.base / max * 100) + '%"></span><span class="f" style="height:' + (f.full / max * 100) + '%"></span></div>' +
      '<div class="bar"><span class="b" style="height:0"></span><span class="f" style="height:0"></span></div>';
    // show all families as grouped mini bars, with the selected one highlighted
    box.innerHTML = Object.keys(D.fam).map(function (k) {
      var x = D.fam[k];
      return '<div class="bar" title="' + k + '"><span class="b" style="height:' + (x.base * 100) + '%"></span><span class="f" style="height:' + (x.full * 100) + '%"></span></div>';
    }).join('');
    if (note) note.textContent = names[fam] + ': BASE ' + f.base.toFixed(3) + ' → FULL ' + f.full.toFixed(3) + '. Grey = BASE, gold = FULL. All six families are shown; the selected family is named here.';
  }
  if (famBtns) {
    Object.keys(names).forEach(function (k) {
      var b = document.createElement('button'); b.textContent = names[k];
      b.onclick = function () {
        famBtns.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on'); drawChart(k);
      };
      famBtns.appendChild(b);
    });
    var first = famBtns.querySelector('button'); if (first) first.classList.add('on');
  }
  drawChart('combo_a');

  var slider = document.getElementById('slider');
  var dots = document.getElementById('dots');
  function renderReplay(n) {
    var rows = D.replay.slice(0, n);
    var base = rows.filter(function (r) { return r.b; }).length;
    var cap = rows.filter(function (r) { return r.c; }).length;
    var sel = rows.filter(function (r) { return r.s; }).length;
    var set = function (id, v) { var e = document.getElementById(id); if (e) e.textContent = v; };
    set('n', n); set('base', base); set('cap', cap); set('sel', sel);
    if (dots) dots.innerHTML = rows.map(function (r) {
      var cls = r.c && !r.b ? 'up' : (r.c ? 'ok' : 'bad');
      return '<i class="' + cls + '" title="' + (r.c ? 'ACX correct' : 'ACX wrong') + '"></i>';
    }).join('');
  }
  if (slider) { slider.addEventListener('input', function () { renderReplay(+slider.value); }); renderReplay(240); }
})();
