(function () {
  'use strict';
  var track = document.querySelector('#acx-ticker .acx-ticker-track');
  if (!track) return;
  // If the server-rendered track is shorter than the window, duplicate it until it twice fills.
  var guard = 0;
  while (track.scrollWidth < window.innerWidth * 2 && guard < 6) {
    track.innerHTML += track.innerHTML;
    guard += 1;
  }
  // Pause on keyboard focus inside the ticker.
  var ticker = document.getElementById('acx-ticker');
  if (ticker) {
    ticker.addEventListener('focusin', function () { var t = ticker.querySelector('.acx-ticker-track'); if (t) t.style.animationPlayState = 'paused'; });
    ticker.addEventListener('focusout', function () { var t = ticker.querySelector('.acx-ticker-track'); if (t) t.style.animationPlayState = ''; });
  }
})();
