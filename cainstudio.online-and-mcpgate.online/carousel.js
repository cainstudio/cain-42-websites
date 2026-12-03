/*
 * Unified product carousel for cainstudio.online and mcpgate.online.
 *
 * ONE implementation, two sites. Authored at /root/cain-content/carousel.js
 * and copied into each frontend by sync.sh -- do not edit the copies.
 *
 * Data comes from whatever the host page already fetched from its live
 * catalog endpoint; the carousel never fetches on its own and never holds a
 * product list of its own. That's deliberate: a second copy of the catalog
 * is a second thing to go stale, which is exactly how both sites ended up
 * advertising counts (38, 12) that hadn't been true for weeks.
 *
 * Thumbnails are generated from the slug, not loaded. A deterministic hash
 * picks a hue pair and the initials are drawn as inline SVG, so 63 tiles
 * cost zero network requests and render identically on every visit.
 *
 * Interaction: drag/swipe, wheel, keyboard, and a gentle auto-scroll that
 * yields to the user (pointer down, hover, focus, or a reduced-motion
 * preference all stop it).
 */
(function () {
  'use strict';

  var CSS = [
    '.pcar-wrap{position:relative;margin:18px 0 6px}',
    '.pcar{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x proximity;',
    '  padding:4px 2px 16px;scrollbar-width:thin;cursor:grab;',
    '  -webkit-overflow-scrolling:touch}',
    '.pcar.dragging{cursor:grabbing;scroll-snap-type:none;scroll-behavior:auto}',
    '.pcar.dragging *{pointer-events:none}',
    '.pcar::-webkit-scrollbar{height:6px}',
    '.pcar::-webkit-scrollbar-thumb{background:var(--border,#1f2531);border-radius:3px}',
    '.pcar-card{flex:0 0 232px;scroll-snap-align:start;background:var(--panel,#11151f);',
    '  border:1px solid var(--border,#1f2531);border-radius:12px;padding:14px;',
    '  text-decoration:none;color:inherit;display:flex;flex-direction:column;gap:8px;',
    '  transition:border-color .16s,transform .16s}',
    '.pcar-card:hover{border-color:var(--accent,#5b8cff);transform:translateY(-2px)}',
    '.pcar-card:focus-visible{outline:2px solid var(--accent,#5b8cff);outline-offset:2px}',
    '.pcar-top{display:flex;align-items:center;gap:10px}',
    '.pcar-thumb{flex:0 0 38px;height:38px;border-radius:9px;overflow:hidden}',
    '.pcar-name{font-weight:650;font-size:0.9rem;line-height:1.25;',
    '  text-transform:capitalize;word-break:break-word}',
    '.pcar-cat{font-family:var(--mono,monospace);font-size:0.62rem;letter-spacing:0.08em;',
    '  text-transform:uppercase;color:var(--accent2,#ef0a22)}',
    '.pcar-job{font-size:0.74rem;color:var(--muted-dim,#5a6273);line-height:1.4}',
    '.pcar-desc{font-size:0.78rem;color:var(--muted,#7c8598);line-height:1.45;flex:1}',
    '.pcar-badge{align-self:flex-start;font-family:var(--mono,monospace);font-size:0.6rem;',
    '  letter-spacing:0.08em;border:1px solid var(--accent2,#ef0a22);',
    '  color:var(--accent2,#ef0a22);border-radius:5px;padding:1px 5px}',
    '.pcar-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;',
    '  margin-bottom:2px}',
    '.pcar-count{font-size:0.76rem;color:var(--muted,#7c8598)}',
    '.pcar-btns{display:flex;gap:6px}',
    '.pcar-btn{background:var(--panel,#11151f);border:1px solid var(--border,#1f2531);',
    '  color:var(--text,#eef1f6);border-radius:8px;width:30px;height:30px;cursor:pointer;',
    '  font-size:0.9rem;line-height:1;display:flex;align-items:center;justify-content:center}',
    '.pcar-btn:hover{border-color:var(--accent,#5b8cff)}',
    '.pcar-btn[disabled]{opacity:.35;cursor:default}',
    '.pcar-empty{color:var(--muted,#7c8598);font-size:0.85rem;padding:14px 2px}',
    '@media(max-width:600px){.pcar-card{flex-basis:196px}}',
    '@media(prefers-reduced-motion:reduce){.pcar-card{transition:none}}'
  ].join('');

  function injectCss() {
    if (document.getElementById('pcar-css')) return;
    var s = document.createElement('style');
    s.id = 'pcar-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // FNV-1a. Deterministic so a product's tile colour never changes between
  // visits -- a tile that looks different each load reads as a different
  // product.
  function hash(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = (h * 0x01000193) >>> 0;
    }
    return h;
  }

  function initials(name) {
    var parts = String(name).replace(/[-_]+/g, ' ').trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function thumb(slug, name) {
    var h = hash(slug);
    var hue = h % 360;
    var hue2 = (hue + 42 + (h >> 9) % 40) % 360;
    var id = 'pg' + (h % 100000);
    return '<svg class="pcar-thumb" viewBox="0 0 38 38" role="img" aria-hidden="true">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="hsl(' + hue + ',62%,52%)"/>' +
      '<stop offset="1" stop-color="hsl(' + hue2 + ',58%,38%)"/>' +
      '</linearGradient></defs>' +
      '<rect width="38" height="38" rx="9" fill="url(#' + id + ')"/>' +
      '<text x="19" y="19" text-anchor="middle" dominant-baseline="central" ' +
      'font-family="ui-monospace,monospace" font-size="14" font-weight="700" ' +
      'fill="rgba(255,255,255,.94)">' + esc(initials(name)) + '</text></svg>';
  }

  function clamp(text, n) {
    text = String(text || '').replace(/\s+/g, ' ').trim();
    if (text.length <= n) return text;
    var cut = text.slice(0, n);
    var dot = cut.lastIndexOf('. ');
    if (dot > n * 0.45) return cut.slice(0, dot + 1);
    var sp = cut.lastIndexOf(' ');
    return (sp > n * 0.5 ? cut.slice(0, sp) : cut) + '…';
  }

  function cardHtml(p) {
    var badge = p.badge ? '<span class="pcar-badge">' + esc(p.badge) + '</span>' : '';
    var job = p.job ? '<div class="pcar-job">' + esc(clamp(p.job, 74)) + '</div>' : '';
    return '<a class="pcar-card" href="' + esc(p.href || '#') + '"' +
      (p.external ? ' target="_blank" rel="noopener"' : '') +
      ' aria-label="' + esc(p.name) + (p.category ? ' — ' + esc(p.category) : '') + '">' +
      '<div class="pcar-top">' + thumb(p.slug || p.name, p.name) +
      '<div><div class="pcar-name">' + esc(p.name) + '</div>' +
      (p.category ? '<div class="pcar-cat">' + esc(p.category) + '</div>' : '') +
      '</div></div>' + job +
      '<div class="pcar-desc">' + esc(clamp(p.desc, 132)) + '</div>' + badge + '</a>';
  }

  function Carousel(host, opts) {
    opts = opts || {};
    injectCss();
    var self = this;
    this.items = [];
    this.autoDelay = opts.autoScroll === false ? 0 : (opts.autoScrollSpeed || 0.35);

    host.innerHTML =
      '<div class="pcar-wrap">' +
      '<div class="pcar-bar"><span class="pcar-count"></span>' +
      '<span class="pcar-btns">' +
      '<button class="pcar-btn" data-dir="-1" aria-label="Scroll left">‹</button>' +
      '<button class="pcar-btn" data-dir="1" aria-label="Scroll right">›</button>' +
      '</span></div>' +
      '<div class="pcar" tabindex="0" role="list" aria-label="Product carousel"></div>' +
      '</div>';

    this.track = host.querySelector('.pcar');
    this.countEl = host.querySelector('.pcar-count');
    this.label = opts.label || 'products';

    host.querySelectorAll('.pcar-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        self.pause(4000);
        self.track.scrollBy({
          left: parseInt(b.dataset.dir, 10) * Math.max(240, self.track.clientWidth * 0.8),
          behavior: 'smooth'
        });
      });
    });

    // Drag to pan. Uses pointer events so mouse, touch and pen share one
    // path. A drag that moved more than a few pixels suppresses the click,
    // otherwise every swipe would also navigate to whichever card you
    // happened to grab.
    var down = false, startX = 0, startScroll = 0, moved = 0;
    this.track.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      down = true; moved = 0;
      startX = e.clientX; startScroll = self.track.scrollLeft;
      self.track.setPointerCapture(e.pointerId);
      self.pause(2500);
    });
    this.track.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 4) self.track.classList.add('dragging');
      moved = Math.max(moved, Math.abs(dx));
      self.track.scrollLeft = startScroll - dx;
    });
    function endDrag(e) {
      if (!down) return;
      down = false;
      self.track.classList.remove('dragging');
      if (moved > 6) {
        var kill = function (ev) { ev.preventDefault(); ev.stopPropagation(); };
        self.track.addEventListener('click', kill, { capture: true, once: true });
        // If no click follows (touch), drop the guard so the next real tap works.
        setTimeout(function () {
          self.track.removeEventListener('click', kill, { capture: true });
        }, 120);
      }
      self.pause(3000);
    }
    this.track.addEventListener('pointerup', endDrag);
    this.track.addEventListener('pointercancel', endDrag);

    this.track.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      self.pause(5000);
      self.track.scrollBy({ left: d * 250, behavior: 'smooth' });
    });

    ['mouseenter', 'focusin', 'touchstart'].forEach(function (ev) {
      host.addEventListener(ev, function () { self.hovering = true; }, { passive: true });
    });
    ['mouseleave', 'focusout'].forEach(function (ev) {
      host.addEventListener(ev, function () { self.hovering = false; }, { passive: true });
    });

    this.dir = 1;
    this.pausedUntil = 0;
    this.reduced = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (this.autoDelay && !this.reduced) this.startAuto();
  }

  Carousel.prototype.pause = function (ms) {
    this.pausedUntil = Date.now() + (ms || 2000);
  };

  Carousel.prototype.startAuto = function () {
    var self = this;
    var last = 0;
    function frame(ts) {
      var t = self.track;
      // Bail out if the element left the DOM (page re-render), otherwise the
      // rAF loop leaks for the lifetime of the tab.
      if (!t || !t.isConnected) return;
      var dt = last ? Math.min(ts - last, 50) : 16;
      last = ts;
      var max = t.scrollWidth - t.clientWidth;
      var idle = Date.now() > self.pausedUntil && !self.hovering &&
        !t.classList.contains('dragging') && document.visibilityState === 'visible';
      if (idle && max > 4) {
        t.scrollLeft += self.dir * self.autoDelay * (dt / 16);
        // Ping-pong rather than wrapping to 0: a hard jump back to the start
        // reads as a glitch, and duplicating the list to fake an infinite
        // loop would make the visible count disagree with the real one.
        if (t.scrollLeft >= max - 1) self.dir = -1;
        else if (t.scrollLeft <= 0) self.dir = 1;
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };

  Carousel.prototype.update = function (items, note) {
    this.items = items || [];
    if (!this.items.length) {
      this.track.innerHTML = '<div class="pcar-empty">No ' + esc(this.label) +
        ' match that search.</div>';
    } else {
      this.track.innerHTML = this.items.map(cardHtml).join('');
    }
    this.countEl.textContent = note != null ? note :
      (this.items.length + ' ' + this.label);
    this.track.scrollLeft = 0;
    this.dir = 1;
    return this;
  };

  window.CainCarousel = {
    mount: function (el, opts) {
      var host = typeof el === 'string' ? document.querySelector(el) : el;
      if (!host) return null;
      return new Carousel(host, opts);
    }
  };
})();
