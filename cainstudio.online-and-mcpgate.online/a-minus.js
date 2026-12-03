/* a-minus.js — the "start here" front door for cainstudio.online.
 *
 * Adds, using the site's own c42-* classes and palette (no theme/layout/colour changes):
 *   1. "Start here — the 10 things that matter" (signal-to-noise for first-time visitors)
 *   2. Enterprise readiness & security documentation (honest status + a real next step)
 *   3. Claims discipline note (superlatives are not evidence)
 */
(function () {
  'use strict';
  function q(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var CSS = [
    '.am-sec{padding:34px 0 30px;border-bottom:1px solid rgba(255,255,255,.06)}',
    '.am-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:12px;margin-top:14px}',
    '.am-card{display:block;border:1px solid #1a2342;border-radius:12px;background:#0b1020;padding:13px 14px;text-decoration:none;transition:.15s}',
    '.am-card:hover{border-color:#2b3a63;background:#0d1428}',
    '.am-n{font:800 11px/1 ui-monospace,Menlo,monospace;letter-spacing:.14em;color:#22d3ee}',
    '.am-card b{display:block;color:#eef1f8;font-size:14.5px;margin:6px 0 3px;font-weight:750}',
    '.am-card span{color:#a3adc8;font-size:12.5px;line-height:1.5}',
    '.am-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:14px;margin-top:14px}',
    '.am-panel{border:1px solid #1a2342;border-radius:12px;background:#0b1020;padding:16px 17px}',
    '.am-panel h3{margin:0 0 8px;font-size:1.05rem;color:#eef1f8}',
    '.am-panel p{margin:0 0 8px;color:#cbd5e1;font-size:13.5px;line-height:1.55}',
    '.am-ok{display:inline-block;font:700 10.5px/1 ui-monospace,Menlo,monospace;letter-spacing:.08em;text-transform:uppercase;padding:4px 8px;border-radius:5px;border:1px solid;margin:0 6px 6px 0}',
    '.am-ok.yes{color:#3fb68b;border-color:rgba(63,182,139,.5);background:#0f2a20}',
    '.am-ok.warn{color:#d9a441;border-color:rgba(217,164,65,.5);background:#2d2412}',
    '.am-ok.no{color:#ff7b8a;border-color:rgba(255,123,138,.5);background:#2a1013}',
    '@supports (content-visibility:auto){.c42-sec{content-visibility:auto;contain-intrinsic-size:auto 1200px}}'
  ].join('\n');
  function css() { if (q('#am-style')) return; var s = document.createElement('style'); s.id = 'am-style'; s.textContent = CSS; document.head.appendChild(s); }

  var TEN = [
    ['See it work (no account)', 'Fifteen live tools call the real engine and block the attacks you send.', '/#home-live-tools'],
    ['Start free in 60 seconds', 'A free key mints in your browser; the whole decision path, no card.', '/signup'],
    ['Quickstart &amp; SDK', 'One-line guard, Python and TypeScript SDKs, copy-paste requests.', '/quickstart'],
    ['How we compare', 'Honest side-by-side vs Lakera, HiddenLayer, Credo AI, LangSmith/Galileo, MCP gateways.', '/compare/'],
    ['Trust Center', 'Security and compliance posture, with the things we do not have yet.', '/trust-center/'],
    ['Verify a decision yourself', 'Check a signed receipt and a Merkle proof in your browser.', '/#home-live-tools'],
    ['Pricing', 'Self-serve from $19.75/mo; the free tier is the whole path.', '/pricing'],
    ['What is live right now', 'Every component, probed live, with its honest status.', '/now.html'],
    ['What we do not do yet', 'The explicit gap list, kept current.', '/not-yet'],
    ['Book a 20-min demo', 'Talk to us about your agents, deployment and compliance needs.', '/book-demo.html']
  ];
  function startHere() {
    var sec = document.createElement('section');
    sec.className = 'am-sec'; sec.id = 'start-here';
    sec.innerHTML = '<div class="c42-wrap"><p class="c42-eyebrow">Start here</p>' +
      '<h2 class="c42-h2">The 10 things that matter (ignore the other 1,000 links for now)</h2>' +
      '<p class="c42-sub">CAIN-42 is a deep surface. These ten take you from "what is this" to "I ran it and verified a decision" in about fifteen minutes.</p>' +
      '<div class="am-grid">' + TEN.map(function (t, i) {
        return '<a class="am-card" href="' + t[2] + '"><span class="am-n">' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span><b>' + t[0] + '</b><span>' + t[1] + '</span></a>';
      }).join('') + '</div>' +
      '<div class="am-two"><div class="am-panel"><h3>Enterprise readiness &amp; security documentation</h3>' +
      '<p>Self-serve today; the enterprise building blocks are in place. We are <b>not yet SOC 2 certified and have not had a third-party audit or penetration test</b> &mdash; the Trust Center states exactly what is and is not held.</p>' +
      '<p><span class="am-ok yes">Available now</span><span class="am-ok yes">WORM evidence export</span><span class="am-ok yes">EU AI Act / ISO 42001 mapping</span><span class="am-ok yes">Self-hosted gate</span><span class="am-ok warn">SOC 2: not certified</span><span class="am-ok no">Third-party audit: none yet</span><span class="am-ok no">Pentest: none yet</span></p>' +
      '<p><a class="c42-btn primary" href="/book-demo.html">Request security documentation</a> <a class="c42-btn" href="/trust-center/">Open the Trust Center</a></p></div>' +
      '<div class="am-panel"><h3>How we talk about ourselves</h3>' +
      '<p>Every public claim carries its evidence and its limits, and results produced on our own machines are labelled as such. <b>Superlatives are not evidence</b>, so we avoid them; the numbers here are read from a probe, a signed registry or a test run, never typed in by hand.</p>' +
      '<p><a class="c42-btn" href="/proof">Proof Center</a> <a class="c42-btn" href="/verification-center/">Verification Center</a> <a class="c42-btn" href="/now.html">Live status</a></p></div></div></div>';
    return sec;
  }

  function mount() {
    css();
    var anchor = q('#he-telemetry') || q('#what-cain-does');
    if (!anchor || !anchor.parentNode) return;
    var sec = startHere();
    anchor.parentNode.insertBefore(sec, anchor.nextSibling);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
