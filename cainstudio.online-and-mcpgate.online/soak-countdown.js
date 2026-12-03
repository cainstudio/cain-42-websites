/* CAIN-42 homepage: live countdown to the end of the 72-hour multi-region soak.
 * Data-driven from the run's own published heartbeat; never a hardcoded number and
 * never a claim that the run will pass. The verdict is decided at hour 72 by the
 * published verifier (see /proof/bundle/soak-multiregion-48h-2026-11-26/verify_soak.py.txt).
 * The run can fail before hour 72: the verifier requires divergences == 0 and the counter never
 * decreases, so once the heartbeat records a divergence the run cannot pass and the widget says FAILED
 * (the hourly verifier reports FAIL from then on). Same file on all 3 sites: clawx.click serves the
 * bundle under /evidence/, the gateway sites under /proof/bundle/. */
(function () {
  var host = document.getElementById('soak-countdown');
  if (!host) return;
  var RUN = 'soak-multiregion-48h-2026-11-26';
  var BASE = (/clawx\.click$/.test(location.hostname) ? '/evidence/' : '/proof/bundle/') + RUN + '/';
  var SRC = BASE + 'heartbeat.json';
  var plannedDefault = 72;
  var startedAt = null, planned = plannedDefault, state = 'UNKNOWN', failed = false;

  function q(k) { return host.querySelector('[data-' + k + ']'); }
  var verifier = q('verifier');
  if (verifier) verifier.href = BASE + 'verify_soak.py.txt';
  var heading = host.querySelector('.soc-h');
  function fmt(ms) {
    if (ms == null) return '—';
    if (ms <= 0) return '0h 00m 00s';
    var s = Math.floor(ms / 1000);
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return h + 'h ' + String(m).padStart(2, '0') + 'm ' + String(sec).padStart(2, '0') + 's';
  }
  function paint() {
    var end = startedAt ? startedAt + planned * 3600 * 1000 : null;
    q('remain').textContent = failed ? 'FAILED' : (end ? fmt(end - Date.now()) : '—');
    q('state').textContent = state;
    host.classList.toggle('soc-warn', failed || String(state).toUpperCase() !== 'RUNNING');
  }
  function load() {
    fetch(SRC + '?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        startedAt = Date.parse(d.started_at);
        planned = d.planned_hours || plannedDefault;
        var c = d.counters || {};
        failed = Number(c.divergences) > 0;
        state = failed ? 'FAIL' : (d.state || 'RUNNING');
        if (heading) heading.textContent = failed
          ? 'Run ' + RUN + ' FAILED — ' + c.divergences + ' state divergences recorded; it can no longer pass'
          : 'Countdown to the planned end — result still pending';
        var note = q('failnote');
        if (note) {
          note.hidden = !failed;
          note.textContent = failed ? 'The published verifier marks a checkpoint INVALID when replicas at the same height report '
            + 'different application state, and any divergence fails the run. The load generator keeps running to hour 72 '
            + 'so the record stays complete, but the verdict will be FAIL.' : '';
        }
        q('elapsed').textContent = (d.elapsed_hours != null ? Number(d.elapsed_hours).toFixed(1) : '—') + ' / ' + planned + ' h';
        q('checkpoints').textContent = (c.checkpoints != null ? c.checkpoints : '—');
        q('divergences').textContent = (c.divergences != null ? c.divergences : '—');
        paint();
      })
      .catch(function (e) {
        q('state').textContent = 'evidence unavailable';
        q('remain').textContent = '—';
      });
  }
  setInterval(paint, 1000);
  load();
  setInterval(load, 60000);
})();
