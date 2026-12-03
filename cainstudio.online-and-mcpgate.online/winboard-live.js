/* CAIN-42 live win board: polls /winboard.json every 2.5 s and updates the page.
   No frameworks, no inline eval. Honest states: PASS (green neon pulse), RUNNING (yellow pulse), FAIL (red).
   Each live update spins the top-left red 5-arm CAIN icon clockwise 3 full rotations (1080 deg). */
(function () {
  "use strict";
  var prev = {};
  var lastStamp = null;

  // Inject spin-3x keyframes once so every homepage gets the clockwise 3-turn spin even without winboard-live.css
  if (!document.getElementById("wb-cain-spin3-style")) {
    var st = document.createElement("style");
    st.id = "wb-cain-spin3-style";
    st.textContent =
      "@keyframes wbCainSpin3x{0%{transform:rotate(0deg)}100%{transform:rotate(1080deg)}}" +
      ".wb-cain-spin3{animation:wbCainSpin3x 1.35s cubic-bezier(.22,1,.36,1) 1 !important;transform-origin:center center !important;will-change:transform;}";
    (document.head || document.documentElement).appendChild(st);
  }

  function spinBrandIcon3x() {
    var icons = document.querySelectorAll(
      '.wb-center-spin-icon, .c42-brand img[src*="cain-v5"], .mg-brand img[src*="cain-v5"], .cxr-brand img[src*="cain-v5"], header a[href="/"] img[src*="cain-v5"]'
    );
    icons.forEach(function (img) {
      img.classList.remove("wb-cain-spin3");
      void img.offsetWidth;
      img.classList.add("wb-cain-spin3");
      clearTimeout(img._wbSpinTimer);
      img._wbSpinTimer = setTimeout(function () {
        img.classList.remove("wb-cain-spin3");
      }, 1450);
    });
  }

  function all(sel) { return document.querySelectorAll(sel); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c];
    });
  }
  function set(key, value) {
    var changed = false;
    all('[data-wb="' + key + '"]').forEach(function (el) {
      var t = String(value == null ? "—" : value);
      if (el.textContent !== t) {
        el.textContent = t;
        el.classList.remove("wb-upd");
        void el.offsetWidth;
        el.classList.add("wb-upd");
        setTimeout(function () { el.classList.remove("wb-upd"); }, 900);
        changed = true;
      }
    });
    return changed;
  }
  function num(v) { return typeof v === "number" ? v.toLocaleString() : v; }
  function pillClass(st) {
    if (st === "PASS") return "wb-pass";
    if (st === "FAIL" || st === "BLOCKED") return "wb-fail";
    if (st === "SKIP") return "wb-skip";
    return "wb-run";
  }
  function tick() {
    fetch("/winboard.json?ts=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d) return;
        var s = d.summary || {}, w = d.wins || {};
        var stamp = String(s.runs_total || "") + "|" + String(s.last_win ? s.last_win.at : "") + "|" + String(d.updated_at || "");
        var updated = false;
        if (set("pass", num(s.pass))) updated = true;
        if (set("fail", num(s.fail))) updated = true;
        if (set("running", num(s.running))) updated = true;
        if (set("runs", num(s.runs_total))) updated = true;
        if (set("tests", num(s.tests))) updated = true;
        if (set("updated", d.updated_at || "—")) updated = true;
        if (set("last_win", s.last_win ? s.last_win.name + " · " + s.last_win.at : "—")) updated = true;
        if (set("next", s.next ? s.next.name + " · " + s.next.at : "—")) updated = true;
        set("six_hour", num(w.six_hour_elapsed_s) + " s");
        set("six_hour_tasks", num(w.six_hour_tasks));
        set("soak24", w.soak_24h_hours ? w.soak_24h_hours + " h" : "—");
        set("soak24_faults", num(w.soak_24h_faults));
        set("verifier_checks", num(w.verifier_checks_passed) + "/" + num(w.verifier_checks));
        set("e118", w.e118 || "—");
        set("e119", w.e119 || "—");
        set("e122", w.e122 || "—");

        if (lastStamp === null || stamp !== lastStamp || updated) {
          lastStamp = stamp;
          spinBrandIcon3x();
        }

        var feed = document.getElementById("wb-feed");
        if (feed && Array.isArray(d.feed)) {
          feed.innerHTML = d.feed.slice(0, 14).map(function (x) {
            var cls = pillClass(x.status);
            var flipped = prev[x.test_id] && prev[x.test_id] !== x.status && x.status === "PASS";
            prev[x.test_id] = x.status;
            var evLink = x.evidence ? ' · <a href="' + esc(x.evidence) + '" style="color:#93c5fd">evidence &rarr;</a>' : "";
            var dur = (typeof x.duration_s === "number" && x.duration_s > 0) ? " (" + x.duration_s + "s)" : "";
            return '<div class="wb-row' + (flipped ? " wb-flash" : "") + '">' +
              '<span class="wb-pill ' + cls + '">' + esc(x.status) + '</span> ' +
              '<b>' + esc(x.name) + '</b> ' +
              '<span class="wb-muted">' + esc(x.finished_at || "running now…") + dur + evLink + '</span>' +
              '<div class="wb-muted" style="width:100%">' + esc(x.detail || "") + '</div></div>';
          }).join("");
        }

        var live = document.getElementById("wb-live-rows");
        if (live && Array.isArray(d.live)) {
          live.innerHTML = d.live.map(function (x) {
            var cls = pillClass(x.status);
            return '<div class="wb-row"><span class="wb-pill ' + cls + '">' + esc(x.status) +
              '</span> <b>' + esc(x.name) + '</b> <span class="wb-muted">' +
              esc(x.category) + (!x.next_run_at ? "" : " · next " + esc(x.next_run_at)) +
              '</span></div>';
          }).join("");
        }
      })
      .catch(function () {});
  }
  tick();
  setInterval(tick, 2500);
})();
