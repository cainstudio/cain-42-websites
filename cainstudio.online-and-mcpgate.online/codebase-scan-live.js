/* Live strip for #codebase-scan: reads the 42-second FALSEWORK self-check status.
   Reads only /evidence/keystone-codebase-scan-live.json on this site; values inserted with textContent.
   The "N s ago" and "next check in N s" counters tick every second from the real last_checked_at; the file is
   re-read just after each check is due (and every 5 s while one is late), so a new check shows within seconds. */
(function () {
  "use strict";
  var root = document.getElementById("codebase-scan");
  if (!root) return;
  var box = root.querySelector(".cs-live");
  if (!box) return;
  var cur = null, lastTick = null, timer = null;
  function secs(iso) { return Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000)); }
  function ago(iso) {
    var s = secs(iso);
    return s < 90 ? s + " s ago" : Math.round(s / 60) + " min ago";
  }
  function span(cls, text) { var e = document.createElement("span"); if (cls) e.className = cls; e.textContent = text; return e; }
  var dot = span("cs-dot", ""), lead = span(null, ""), tick = span("cs-tick", ""), when = span(null, ""),
      next = span(null, ""), rest = span(null, ""), change = span(null, "");
  function render(d) {
    var isNew = lastTick !== null && d.tick_n && d.tick_n !== lastTick;
    lastTick = d.tick_n || null;
    cur = d;
    rest.textContent = " · " + d.files_tracked.toLocaleString() + " files · REAL " + d.grades.REAL.toLocaleString() +
      " · PARTIAL " + d.grades.PARTIAL + " · STUB " + d.grades.STUB + " · " + d.findings + " findings";
    tick.textContent = d.tick_n ? "check #" + d.tick_n.toLocaleString() : "";
    if (isNew && tick.animate) {   // Web Animations API: no inline <style>, so it also runs under clawx.click's CSP
      tick.animate([{ background: "#3fb68b", color: "#06110c" }, { background: "transparent" }], { duration: 1600, easing: "ease-out" });
    }
    if (!box.contains(dot)) {
      box.textContent = "";
      [dot, lead, tick, when, next, rest, change].forEach(function (e) { box.appendChild(e); });
    }
    clock();
  }
  function clock() {
    if (!cur) return;
    var age = secs(cur.last_checked_at), fresh = age < 3 * cur.interval_s;
    dot.className = "cs-dot " + (fresh ? "cs-on" : "cs-off");
    lead.textContent = fresh ? "Live: " : "Self-check paused: ";
    when.textContent = (cur.tick_n ? ", " : "") + "last checked " + ago(cur.last_checked_at);
    var due = cur.interval_s - age;
    next.textContent = !fresh ? "" : due > 0 ? " · next check in " + due + " s" : " · next check due now";
    change.textContent = cur.last_change_at ? " · last code change re-scanned " + ago(cur.last_change_at) : "";
  }
  function schedule() {
    clearTimeout(timer);
    var wait = 42000;
    if (cur) wait = Date.parse(cur.last_checked_at) + (cur.interval_s + 3) * 1000 - Date.now();
    timer = setTimeout(load, Math.min(60000, Math.max(5000, wait)));
  }
  function load() {
    if (document.hidden) { schedule(); return; }
    fetch("/evidence/keystone-codebase-scan-live.json", { cache: "no-store", credentials: "omit" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d) render(d); })
      .catch(function () {})
      .then(schedule);
  }
  setInterval(clock, 1000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) load(); });
  load();
})();
