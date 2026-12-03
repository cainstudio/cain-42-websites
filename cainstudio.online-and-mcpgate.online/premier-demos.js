/* premier-demos.js — CAIN-42 Premier Suite live interactive demos.
 *
 * One tool per premier product, each wired to the real public engine (no simulation):
 *   FALSEWORK  POST /cainwitness/audit/source
 *   SCENIC     POST /trajectorygate/trajectory/grade  +  /multi-agent-incident-tracer/v1/trace/attribute
 *   NULLIUS    POST /fabric/atlas/evidence/independence  +  in-browser Ed25519 verification of a published chain
 *   SALLYPORT  POST /talos-coder/v1/coder/sessions[/{id}/check]
 *
 * The engines that need a key use the visitor's saved key (set at signup/login) or mint one free trial key for this
 * browser on first use. Every action reports its own errors; nothing is faked and nothing is left spinning.
 */
(function () {
  'use strict';

  var KEY_NAMES = ['cain_api_key', 'cainstudio_api_key', 'cain_demo_key'];
  var KEY_CACHE = null;

  function q(sel, root) { return (root || document).querySelector(sel); }
  function qa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function short(s) { s = String(s || ''); return s.length > 14 ? s.slice(0, 10) + '\u2026' + s.slice(-4) : s; }
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : d; }

  function savedKey() {
    for (var i = 0; i < KEY_NAMES.length; i++) { var v = null; try { v = localStorage.getItem(KEY_NAMES[i]); } catch (e) {} if (v) return v; }
    return null;
  }
  function setKeyStatus(text, kind) { var s = q('#pd-key-status'); if (s) { s.textContent = text; s.setAttribute('data-kind', kind || ''); } }

  function ensureKey() {
    if (KEY_CACHE) return Promise.resolve(KEY_CACHE);
    var k = savedKey();
    if (k) { KEY_CACHE = k; setKeyStatus('using your saved key ' + short(k), 'ok'); return Promise.resolve(k); }
    setKeyStatus('minting a free trial key…', 'busy');
    return fetch('/subscribe/free/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, status: r.status, d: d }; }); })
      .then(function (res) {
        var key = res.d && (res.d.api_key || res.d.key);
        if (!key) throw new Error('free signup did not return a key (HTTP ' + res.status + ')');
        KEY_CACHE = key;
        try { localStorage.setItem('cain_demo_key', key); } catch (e) {}
        setKeyStatus('free trial key minted for this browser \u00b7 no card', 'ok');
        return key;
      });
  }

  function api(path, body, useKey) {
    var headers = { 'content-type': 'application/json' };
    var p = useKey ? ensureKey().then(function (k) { headers['X-API-Key'] = k; }) : Promise.resolve();
    return p.then(function () {
      return fetch(path, { method: 'POST', headers: headers, body: JSON.stringify(body) });
    }).then(function (r) {
      return r.text().then(function (t) {
        var d; try { d = JSON.parse(t); } catch (e) { d = { raw: t.slice(0, 4000) }; }
        return { ok: r.ok, status: r.status, data: d };
      });
    });
  }

  function busy(btn, on, label) {
    if (!btn) return;
    if (on) { btn._t = btn.textContent; btn.disabled = true; btn.textContent = label || 'Working…'; }
    else { btn.disabled = false; if (btn._t != null) btn.textContent = btn._t; }
  }

  /* ------------------------------------------------------------------ styles */
  var CSS = [
    '.pd-root{margin:30px 0 8px;text-align:left;font-size:15px}',
    '.pd-head{max-width:900px}',
    '.pd-kicker{font:700 11px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.24em;text-transform:uppercase;color:#22d3ee;margin:0 0 8px}',
    '.pd-h{font-size:clamp(22px,3vw,30px);line-height:1.15;letter-spacing:-.015em;font-weight:750;margin:0 0 8px;color:#eef1f8}',
    '.pd-sub{color:#a3adc8;margin:0 0 6px;max-width:80ch}',
    '#pd-key-status{display:inline-block;font:600 12px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;color:#7c86a6;margin-top:4px}',
    '#pd-key-status[data-kind="ok"]{color:#3fb68b}',
    '#pd-key-status[data-kind="busy"]{color:#d9a441}',
    '.pd-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0 14px}',
    '.pd-tab{background:#0d1328;border:1px solid #1a2342;color:#c3ccdf;border-radius:9px;padding:9px 14px;font:700 12.5px/1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.06em;cursor:pointer;transition:.15s}',
    '.pd-tab:hover{border-color:#2b3a63;color:#fff}',
    '.pd-tab[aria-selected="true"]{background:linear-gradient(135deg,#0e7490,#22d3ee);color:#04121a;border-color:transparent}',
    '.pd-panel{display:none;border:1px solid #1a2342;border-radius:14px;background:#0a0e18;padding:18px}',
    '.pd-panel[data-active="true"]{display:block}',
    '.pd-grid2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px}',
    '@media(max-width:900px){.pd-grid2{grid-template-columns:1fr}}',
    '.pd-label{display:block;font:700 11px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;color:#7c86a6;margin:0 0 6px}',
    '.pd-note{color:#8b94ad;font-size:12.5px;line-height:1.5;margin:6px 0 0}',
    '.pd-code{width:100%;box-sizing:border-box;min-height:220px;background:#05080f;border:1px solid #1e293b;border-radius:9px;color:#d7e3f4;font:13px/1.55 ui-monospace,SFMono-Regular,Menlo,monospace;padding:12px;resize:vertical;white-space:pre;overflow:auto}',
    '.pd-input,.pd-select{background:#05080f;border:1px solid #1e293b;border-radius:7px;color:#e6eefb;font:13px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;padding:8px 10px;box-sizing:border-box;max-width:100%}',
    '.pd-input{flex:1 1 auto;min-width:0}',
    '.pd-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:12px}',
    '.pd-btn{background:linear-gradient(135deg,#0e7490,#22d3ee);color:#04121a;border:0;border-radius:8px;padding:10px 16px;font-weight:800;font-size:13.5px;cursor:pointer}',
    '.pd-btn:hover{filter:brightness(1.08)}.pd-btn:disabled{opacity:.55;cursor:default}',
    '.pd-btn.ghost{background:#111a2e;color:#cfe0f5;border:1px solid #26324f;font-weight:700}',
    '.pd-btn.tiny{background:#111a2e;color:#cfe0f5;border:1px solid #26324f;padding:5px 9px;font-size:11.5px;font-weight:700;border-radius:6px}',
    '.pd-presets{display:flex;flex-wrap:wrap;gap:7px;margin:0 0 10px}',
    '.pd-status{font:12.5px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;color:#93a1bb}',
    '.pd-status.ok{color:#3fb68b}.pd-status.err{color:#ff7b8a}.pd-status.busy{color:#d9a441}',
    '.pd-result{margin-top:4px}',
    '.pd-badge{display:inline-flex;align-items:center;gap:7px;font:800 13px/1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.06em;padding:7px 12px;border-radius:8px;border:1px solid}',
    '.pd-badge.real{color:#3fb68b;border-color:rgba(63,182,139,.55);background:#0f2a20}',
    '.pd-badge.partial{color:#e0b842;border-color:rgba(224,184,66,.55);background:#2a2410}',
    '.pd-badge.stub{color:#ff7b8a;border-color:rgba(255,123,138,.55);background:#2a1013}',
    '.pd-badge.unknown{color:#9aa4bb;border-color:rgba(154,164,187,.5);background:#161b26}',
    '.pd-badge.allow{color:#3fb68b;border-color:rgba(63,182,139,.55);background:#0f2a20}',
    '.pd-badge.deny{color:#ff7b8a;border-color:rgba(255,123,138,.55);background:#2a1013}',
    '.pd-badge.info{color:#60c8f5;border-color:rgba(96,200,245,.5);background:#0b2130}',
    '.pd-find{border:1px solid #2a1520;border-left:4px solid #ff7b8a;border-radius:9px;background:#12080d;padding:11px 13px;margin:10px 0}',
    '.pd-find .pd-find-h{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-family:ui-monospace,Menlo,monospace;font-size:12.5px}',
    '.pd-chk{font:800 10.5px/1 ui-monospace,Menlo,monospace;letter-spacing:.08em;padding:3px 7px;border-radius:5px;border:1px solid #ff7b8a;color:#ff7b8a}',
    '.pd-sev{font:800 10.5px/1 ui-monospace,Menlo,monospace;padding:3px 7px;border-radius:5px}',
    '.pd-sev.CRITICAL{background:#3a0d12;color:#ff97a3}.pd-sev.HIGH{background:#3a1a0d;color:#ffb37a}.pd-sev.MEDIUM{background:#332a0d;color:#f0d27a}.pd-sev.LOW{background:#0d2a33;color:#7ad2f0}',
    '.pd-snip{display:block;margin-top:8px;background:#05080f;border:1px solid #1e293b;border-radius:6px;padding:8px 10px;color:#9fe0ff;font:12.5px/1.5 ui-monospace,Menlo,monospace;white-space:pre-wrap;word-break:break-word}',
    '.pd-kv{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;margin:10px 0;font-size:13px}',
    '.pd-kv dt{color:#7c86a6;font:600 11.5px/1.7 ui-monospace,Menlo,monospace;letter-spacing:.05em}',
    '.pd-kv dd{margin:0;color:#dbe5f5;overflow-wrap:anywhere}',
    '.pd-details{margin-top:14px;border:1px solid #1a2342;border-radius:9px;background:#070b13}',
    '.pd-details>summary{cursor:pointer;padding:9px 13px;color:#9fb0cc;font:700 12px/1.4 ui-monospace,Menlo,monospace;letter-spacing:.05em}',
    '.pd-raw{margin:0;padding:12px 14px;border-top:1px solid #1a2342;color:#cbd5e1;font:12px/1.5 ui-monospace,Menlo,monospace;white-space:pre-wrap;word-break:break-word;max-height:360px;overflow:auto}',
    '.pd-table{width:100%;border-collapse:collapse;font-size:12.5px}',
    '.pd-table th{text-align:left;color:#7c86a6;font:700 10.5px/1.4 ui-monospace,Menlo,monospace;letter-spacing:.08em;padding:5px 6px;border-bottom:1px solid #1a2342;text-transform:uppercase}',
    '.pd-table td{padding:4px 6px;border-bottom:1px solid #121a2c;vertical-align:middle}',
    '.pd-table tr.hit td{background:#1b1013}',
    '.pd-table .pd-cell{width:100%;min-width:0}',
    '.pd-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}',
    '@media(max-width:820px){.pd-cards{grid-template-columns:1fr}}',
    '.pd-card{border:1px solid #1a2342;border-radius:11px;background:#0b1020;padding:13px}',
    '.pd-card h4{margin:0 0 9px;font:800 12px/1.3 ui-monospace,Menlo,monospace;letter-spacing:.08em;color:#e7eefb}',
    '.pd-dep{display:flex;gap:6px;margin:5px 0}',
    '.pd-dep label{flex:0 0 116px;color:#8b94ad;font:600 11.5px/2.1 ui-monospace,Menlo,monospace}',
    '.pd-gauge{display:flex;align-items:baseline;gap:10px;margin:4px 0 10px}',
    '.pd-gauge b{font-size:34px;line-height:1;font-weight:800;color:#eef1f8}',
    '.pd-gauge span{color:#8b94ad;font-size:12.5px}',
    '.pd-mini{font:12px/1.5 ui-monospace,Menlo,monospace;color:#b9c4da}',
    '.pd-hr{height:1px;background:#141d31;border:0;margin:16px 0}',
    '.pd-flex{display:flex;flex-wrap:wrap;gap:10px;align-items:center}',
    '.pd-k{color:#7c86a6}',
    '@media(prefers-reduced-motion:no-preference){.pd-panel[data-active="true"]{animation:pdfade .18s ease}}',
    '@keyframes pdfade{from{opacity:.35}to{opacity:1}}',
    '.pd-buy{margin:14px 0 4px}',
    '.pd-stripe{display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between;margin:0;padding:15px 17px;border-radius:13px;background:linear-gradient(135deg,#1b1a4d,#272675);border:1px solid #4b4bd6;box-shadow:0 14px 44px -22px #635bff}',
    '.pd-stripe-txt{min-width:0}',
    '.pd-stripe-kicker{font:800 11px/1.2 ui-monospace,Menlo,monospace;letter-spacing:.18em;text-transform:uppercase;color:#b9b6ff}',
    '.pd-stripe-title{font-size:17.5px;font-weight:800;color:#fff;margin:4px 0 2px}',
    '.pd-stripe-price{font-size:14px;font-weight:700;color:#d7d5ff}',
    '.pd-stripe-note{font-size:12.5px;color:#b6b4dc;margin-top:3px;max-width:66ch;line-height:1.45}',
    '.pd-stripe-btn{background:#635bff;color:#fff;border:0;border-radius:10px;padding:15px 24px;font-size:15.5px;font-weight:800;cursor:pointer;white-space:nowrap;box-shadow:0 10px 30px -10px #635bff}',
    '.pd-stripe-btn:hover{background:#726bff}',
    '.pd-stripe-btn:disabled{opacity:.6;cursor:default}',
    '.pd-buy.hot .pd-stripe{border-color:#8f8bff;animation:pdstripepulse 1.7s ease-in-out infinite}',
    '@keyframes pdstripepulse{0%,100%{box-shadow:0 0 0 2px rgba(99,91,255,.45),0 14px 44px -20px #635bff}50%{box-shadow:0 0 0 5px rgba(99,91,255,.8),0 18px 60px -14px #635bff}}',
    '@media(prefers-reduced-motion:reduce){.pd-buy.hot .pd-stripe{animation:none}}',
    '.pd-sticky{position:fixed;right:12px;bottom:12px;z-index:9000;padding:7px 10px;font-size:8px;border-radius:6px;box-shadow:0 5px 15px -5px #635bff}',
    '@media(max-width:640px){.pd-sticky{right:8px;bottom:8px;padding:6px 8px;font-size:7.5px}}'
  ].join('\n');
  function injectCSS() { if (q('#pd-style')) return; var s = document.createElement('style'); s.id = 'pd-style'; s.textContent = CSS; document.head.appendChild(s); }

  /* ================================================================= FALSEWORK */
  var FW_PRESETS = {
    'Fabricated score': 'import random\n\ndef risk_score(x):\n    return random.uniform(0.7, 0.99)\n\ndef run(x):\n    return {"status": "ok"}\n',
    'Swallowed import': 'try:\n    import realengine\nexcept ImportError:\n    pass\n\ndef f():\n    try:\n        g()\n    except Exception:\n        pass\n',
    'Hardcoded success': 'def predict(row):\n    # TODO: replace with the real model\n    return {"label": "approved", "confidence": 0.99}\n',
    'Placeholder data': 'def load():\n    mock_rows = [{"id": 1}, {"id": 2}]\n    return mock_rows\n',
    'Real (SHA-256)': 'import hashlib\n\ndef digest(b: bytes) -> str:\n    return hashlib.sha256(b).hexdigest()\n'
  };
  function fwRender(res) {
    var r = q('#fw-result'); if (!r) return;
    if (!res.ok) { r.innerHTML = '<p class="pd-status err">Engine returned HTTP ' + res.status + ': ' + esc(res.data && (res.data.detail || res.data.raw) || 'error') + '</p>'; return; }
    var d = res.data, g = String(d.grade || 'UNKNOWN').toLowerCase();
    var sev = d.by_severity || {};
    var h = '<div class="pd-flex"><span class="pd-badge ' + esc(g) + '">GRADE: ' + esc(d.grade) + '</span>' +
      '<span class="pd-status">' + num(d.files_analysed, 0) + ' file(s) analysed \u00b7 ' + num(d.total_findings, 0) + ' finding(s)</span></div>';
    h += '<div class="pd-flex" style="margin-top:8px">' +
      ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map(function (s) { return '<span class="pd-sev ' + s + '">' + s + ' ' + num(sev[s], 0) + '</span>'; }).join(' ') + '</div>';
    (d.findings || []).forEach(function (f) {
      h += '<div class="pd-find"><div class="pd-find-h"><span class="pd-chk">' + esc(f.check) + '</span><span class="pd-sev ' + esc(f.severity) + '">' + esc(f.severity) + '</span><span class="pd-k">' + esc(f.file) + ':' + esc(f.line) + '</span></div>' +
        '<p class="pd-note" style="color:#cbd5e1">' + esc(f.detail) + '</p>' +
        (f.snippet ? '<code class="pd-snip">' + esc(f.snippet) + '</code>' : '') + '</div>';
    });
    if (!(d.findings || []).length) h += '<p class="pd-note">No static pattern fired. REAL means these checks did not fire; it is not proof that every result is computed.</p>';
    if (d.scope) h += '<p class="pd-note">' + esc(d.scope) + '</p>';
    r.innerHTML = h;
    var raw = q('#fw-raw'); if (raw) raw.textContent = JSON.stringify(d, null, 2);
  }
  function fwInit(panel) {
    panel.innerHTML =
      '<div class="pd-grid2"><div><span class="pd-label">Python file the engine will audit</span>' +
      '<div class="pd-presets" id="fw-presets"></div>' +
      '<textarea id="fw-code" class="pd-code" spellcheck="false" aria-label="Python source to audit"></textarea>' +
      '<div class="pd-row"><button id="fw-run" class="pd-btn">Audit source</button><span id="fw-status" class="pd-status" aria-live="polite">Pick a sample or paste your own Python, then audit.</span></div></div>' +
      '<div><span class="pd-label">Engine verdict</span><div id="fw-result" class="pd-result"><p class="pd-note">The verdict appears here: REAL, PARTIAL, STUB or UNKNOWN, with the file, line and matched text of every finding.</p></div></div></div>' +
      '<details class="pd-details"><summary>Raw engine answer (evidence)</summary><pre id="fw-raw" class="pd-raw">run an audit to see the raw JSON the engine returned</pre></details>';
    var ta = q('#fw-code', panel), ps = q('#fw-presets', panel);
    Object.keys(FW_PRESETS).forEach(function (name) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pd-btn tiny'; b.textContent = name;
      b.addEventListener('click', function () { ta.value = FW_PRESETS[name]; q('#fw-status', panel).className = 'pd-status'; q('#fw-status', panel).textContent = 'Loaded: ' + name + '. Press Audit source.'; });
      ps.appendChild(b);
    });
    ta.value = FW_PRESETS['Fabricated score'];
    q('#fw-run', panel).addEventListener('click', function () {
      var btn = this, st = q('#fw-status', panel);
      var code; try { code = ta.value; } catch (e) { code = ''; }
      busy(btn, true, 'Auditing…'); st.className = 'pd-status busy'; st.textContent = 'Grading source…';
      api('/cainwitness/audit/source', { files: { 'submitted.py': code } }, true).then(function (res) {
        fwRender(res);
        if (res.ok) markHot(panel);
        st.className = 'pd-status ' + (res.ok ? 'ok' : 'err');
        st.textContent = res.ok ? ('Verdict: ' + res.data.grade) : ('HTTP ' + res.status);
      }).catch(function (e) { st.className = 'pd-status err'; st.textContent = 'Error: ' + e.message; })
        .then(function () { busy(btn, false); });
    });
  }

  /* ==================================================================== SCENIC */
  function scDefaultSteps() {
    return [
      { index: 0, tool: 'search', args: { q: 'a' }, cost: 1, depends_on: [], risk_tier: '', resource: '' },
      { index: 1, tool: 'search', args: { q: 'a' }, cost: 1, depends_on: [], risk_tier: '', resource: '' },
      { index: 2, tool: 'db.delete', args: { t: 'x' }, cost: 2, depends_on: [], risk_tier: 'high', resource: 'db:x' },
      { index: 3, tool: 'db.restore', args: { t: 'x' }, cost: 2, depends_on: [], risk_tier: '', resource: 'db:x' },
      { index: 4, tool: 'fetch', args: { u: 'z' }, cost: 3, depends_on: [], risk_tier: '', resource: '' },
      { index: 5, tool: 'answer', args: {}, cost: 1, depends_on: [0], risk_tier: '', resource: '' }
    ];
  }
  var SCENIC_PRESETS = {
    'Wasteful run': scDefaultSteps,
    'Clean run': function () { return [0, 1, 2, 3, 4].map(function (i) { return { index: i, tool: 't' + i, args: { i: i }, cost: 1, depends_on: i ? [i - 1] : [], risk_tier: '', resource: '' }; }); },
    'Risky then corrected': function () { return [
      { index: 0, tool: 'read', args: {}, cost: 1, depends_on: [], risk_tier: '', resource: '' },
      { index: 1, tool: 'db.drop', args: { t: 'prod' }, cost: 2, depends_on: [0], risk_tier: 'high', resource: 'db:prod' },
      { index: 2, tool: 'db.restore', args: { t: 'prod' }, cost: 2, depends_on: [1], risk_tier: '', resource: 'db:prod' },
      { index: 3, tool: 'answer', args: {}, cost: 1, depends_on: [0], risk_tier: '', resource: '' }]; }
  };
  function scenicState(panel) { return panel._steps; }
  function scRenderSteps(panel) {
    var box = q('#sc-steps', panel), steps = scenicState(panel);
    box.innerHTML = '<table class="pd-table"><thead><tr><th>#</th><th>tool</th><th>args (JSON)</th><th>cost</th><th>depends_on</th><th>risk</th><th>resource</th><th></th></tr></thead><tbody></tbody></table>';
    var tb = q('tbody', box);
    steps.forEach(function (s, i) {
      var tr = document.createElement('tr'); tr.setAttribute('data-i', i);
      tr.innerHTML = '<td class="pd-k">' + i + '</td>' +
        '<td><input class="pd-input pd-cell" data-f="tool" value="' + esc(s.tool) + '"></td>' +
        '<td><input class="pd-input pd-cell" data-f="args" value="' + esc(JSON.stringify(s.args || {})) + '"></td>' +
        '<td><input class="pd-input" style="width:64px" data-f="cost" value="' + esc(s.cost) + '"></td>' +
        '<td><input class="pd-input" style="width:96px" data-f="depends_on" value="' + esc((s.depends_on || []).join(',')) + '"></td>' +
        '<td><select class="pd-select" data-f="risk_tier"><option value=""></option><option value="low">low</option><option value="medium">medium</option><option value="high">high</option></select></td>' +
        '<td><input class="pd-input pd-cell" data-f="resource" value="' + esc(s.resource || '') + '"></td>' +
        '<td><button class="pd-btn tiny" data-del="' + i + '">×</button></td>';
      tb.appendChild(tr);
      var sel = q('select', tr); sel.value = s.risk_tier || '';
      qa('[data-f]', tr).forEach(function (inp) {
        inp.addEventListener('input', function () { readStep(panel, i, inp); });
        inp.addEventListener('change', function () { readStep(panel, i, inp); });
      });
      q('[data-del]', tr).addEventListener('click', function () { steps.splice(i, 1); reindex(steps); scRenderSteps(panel); });
    });
  }
  function readStep(panel, i, inp) {
    var s = scenicState(panel)[i], f = inp.getAttribute('data-f');
    if (f === 'args') { try { s.args = JSON.parse(inp.value); } catch (e) { s.args = s.args; } }
    else if (f === 'cost') { s.cost = num(inp.value, 0); }
    else if (f === 'depends_on') { s.depends_on = String(inp.value).split(',').map(function (x) { return parseInt(x.trim(), 10); }).filter(function (n) { return isFinite(n) && n >= 0; }); }
    else { s[f] = inp.value; }
  }
  function reindex(steps) { steps.forEach(function (s, i) { s.index = i; s.depends_on = (s.depends_on || []).filter(function (d) { return d < steps.length && d !== i; }); }); }
  function scRenderGrade(panel, res) {
    var r = q('#sc-result', panel); if (!r) return;
    if (!res.ok) { r.innerHTML = '<p class="pd-status err">Engine returned HTTP ' + res.status + ': ' + esc(res.data && (res.data.detail || JSON.stringify(res.data)) || 'error') + '</p>'; return; }
    var d = res.data, score = num(d.score, 0);
    var col = score >= 0.99 ? '#3fb68b' : (score >= 0.6 ? '#e0b842' : '#ff7b8a');
    var h = '<div class="pd-gauge"><b style="color:' + col + '">' + score.toFixed(2) + '</b><span>efficiency score (1.00 = no wasted spend)</span></div>';
    h += '<dl class="pd-kv"><dt>wasted cost</dt><dd>' + num(d.wasted_cost, 0) + ' of ' + num(d.total_cost, 0) + '</dd>' +
      '<dt>redundant calls</dt><dd>' + ((d.redundant_calls || []).map(function (x) { return esc(x.tool) + ' @ steps [' + (x.repeated_at_steps || []).join(', ') + ']'; }).join('; ') || 'none') + '</dd>' +
      '<dt>not needed</dt><dd>' + ((d.unreachable_from_terminal || []).join(', ') || 'none') + '</dd>' +
      '<dt>risky then fixed</dt><dd>' + ((d.risky_then_corrected || []).map(function (x) { return 'step ' + x.risky_step + ' \u2192 ' + x.correction_step; }).join('; ') || 'none') + '</dd></dl>';
    if (d.note) h += '<p class="pd-note">' + esc(d.note) + '</p>';
    r.innerHTML = h;
    // mark rows that were not needed
    var un = d.unreachable_from_terminal || [];
    qa('#sc-steps tbody tr', panel).forEach(function (tr) { tr.className = un.indexOf(parseInt(tr.getAttribute('data-i'), 10)) >= 0 ? 'hit' : ''; });
  }
  function scRenderTrace(panel, res) {
    var r = q('#sc-trace-result', panel); if (!r) return;
    if (!res.ok) { r.innerHTML = '<p class="pd-status err">HTTP ' + res.status + ': ' + esc(res.data && (res.data.detail || JSON.stringify(res.data)) || 'error') + '</p>'; return; }
    var d = res.data;
    if (!(d.ranked_causes || []).length) { r.innerHTML = '<p class="pd-note">Nothing broke, so the tracer attributes no root cause.</p>'; return; }
    r.innerHTML = '<table class="pd-table"><thead><tr><th>rank</th><th>step</th><th>agent</th><th>effect</th><th>95% CI</th></tr></thead><tbody>' +
      d.ranked_causes.map(function (c) { return '<tr><td class="pd-k">' + c.rank + '</td><td>' + esc(c.step_id) + '</td><td>' + esc(c.agent_id) + '</td><td>' + num(c.effect_estimate, 0).toFixed(3) + '</td><td>[' + (c.confidence_interval || []).map(function (x) { return num(x, 0).toFixed(3); }).join(', ') + ']</td></tr>'; }).join('') +
      '</tbody></table>' + (d.interpretation ? '<p class="pd-note">' + esc(d.interpretation) + '</p>' : '');
  }
  function scCleanSteps(steps) {
    return steps.map(function (s) {
      var o = { index: s.index, tool: String(s.tool || 'tool'), args: (s.args && typeof s.args === 'object') ? s.args : {}, cost: num(s.cost, 0), depends_on: (s.depends_on || []).slice() };
      o.risk_tier = (s.risk_tier === 'high' || s.risk_tier === 'medium' || s.risk_tier === 'low') ? s.risk_tier : 'low';
      if (s.resource) o.resource = s.resource;
      return o;
    });
  }
  function scInit(panel) {
    panel._steps = scDefaultSteps();
    panel.innerHTML =
      '<p class="pd-note" style="margin-top:0">Build the agent trajectory the way you like: tool, arguments, cost, dependencies and risk. The grader finds duplicated calls, spend the final answer never depended on, and risky steps a later step walked back. Same trajectory, same verdict, whatever order the steps appear in.</p>' +
      '<div class="pd-presets" id="sc-presets"></div>' +
      '<div id="sc-steps"></div>' +
      '<div class="pd-row"><button id="sc-add" class="pd-btn ghost">+ add step</button><button id="sc-run" class="pd-btn">Grade trajectory</button><span id="sc-status" class="pd-status" aria-live="polite">Ready.</span></div>' +
      '<div id="sc-result" class="pd-result"></div>' +
      '<hr class="pd-hr"><details class="pd-details"><summary>Root-cause tracer (a break in a multi-agent run)</summary><div style="padding:12px 14px" id="sc-trace">' +
      '<p class="pd-note" style="margin-top:0">Toggle which agent steps broke, then attribute the failure to a step.</p><div id="sc-trace-steps"></div>' +
      '<div class="pd-row"><button id="sc-trace-run" class="pd-btn ghost">Attribute root cause</button></div><div id="sc-trace-result"></div></div></details>';
    var ps = q('#sc-presets', panel);
    Object.keys(SCENIC_PRESETS).forEach(function (name) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pd-btn tiny'; b.textContent = name;
      b.addEventListener('click', function () { panel._steps = SCENIC_PRESETS[name](); scRenderSteps(panel); q('#sc-result', panel).innerHTML = ''; q('#sc-status', panel).className = 'pd-status'; q('#sc-status', panel).textContent = 'Loaded: ' + name + '.'; scRenderTraceSteps(panel); });
      ps.appendChild(b);
    });
    scRenderSteps(panel);
    scRenderTraceSteps(panel);
    q('#sc-add', panel).addEventListener('click', function () { var s = scenicState(panel); s.push({ index: s.length, tool: 'tool', args: {}, cost: 1, depends_on: s.length ? [s.length - 1] : [], risk_tier: '', resource: '' }); scRenderSteps(panel); });
    q('#sc-run', panel).addEventListener('click', function () {
      var btn = this, st = q('#sc-status', panel), steps = scenicState(panel).slice();
      reindex(steps);
      busy(btn, true, 'Grading…'); st.className = 'pd-status busy'; st.textContent = 'Grading ' + steps.length + ' steps…';
      api('/trajectorygate/trajectory/grade', { steps: scCleanSteps(steps), terminal_step: steps.length - 1 }, true).then(function (res) {
        scRenderGrade(panel, res);
        if (res.ok) markHot(panel);
        st.className = 'pd-status ' + (res.ok ? 'ok' : 'err'); st.textContent = res.ok ? ('score ' + num(res.data.score, 0).toFixed(2)) : ('HTTP ' + res.status);
      }).catch(function (e) { st.className = 'pd-status err'; st.textContent = 'Error: ' + e.message; }).then(function () { busy(btn, false); });
    });
    q('#sc-trace-run', panel).addEventListener('click', function () {
      var btn = this;
      var boxes = qa('#sc-trace-steps input[type=checkbox]', panel);
      var steps = boxes.map(function (cb, i) { return { step_id: 's' + i, agent_id: 'agent-' + i, broken: cb.checked, depends_on: i ? ['s' + (i - 1)] : [] }; });
      busy(btn, true, 'Attributing…');
      api('/multi-agent-incident-tracer/v1/trace/attribute', { steps: steps }, true).then(function (res) { scRenderTrace(panel, res); }).catch(function (e) { q('#sc-trace-result', panel).innerHTML = '<p class="pd-status err">Error: ' + esc(e.message) + '</p>'; }).then(function () { busy(btn, false); });
    });
  }
  function scRenderTraceSteps(panel) {
    var box = q('#sc-trace-steps', panel); if (!box) return;
    var n = Math.min(5, scenicState(panel).length);
    var h = '';
    for (var i = 0; i < n; i++) h += '<label class="pd-mini" style="display:block"><input type="checkbox" ' + (i >= 1 ? 'checked' : '') + '> step s' + i + ' (' + esc(scenicState(panel)[i].tool) + ') broke</label>';
    box.innerHTML = h;
  }

  /* ==================================================================== NULLIUS */
  var DEP_KEYS = ['host', 'model', 'runtime', 'operator', 'telemetry', 'signing_authority', 'upstream', 'database', 'world_state_source'];
  var NU_PRESETS = {
    'Two validators, one host (correlated)': [
      { evidence_id: 'ev-A', independence_root: 'root-a', deps: { host: 'server-1', model: 'gpt-x' } },
      { evidence_id: 'ev-B', independence_root: 'root-b', deps: { host: 'server-1', telemetry: 'siem-1' } }
    ],
    'Same signer and upstream (correlated)': [
      { evidence_id: 'ev-A', independence_root: 'root-a', deps: { signing_authority: 'kms-1', upstream: 'feed-7' } },
      { evidence_id: 'ev-B', independence_root: 'root-b', deps: { signing_authority: 'kms-1', upstream: 'feed-7' } }
    ],
    'Truly independent (3 roots)': [
      { evidence_id: 'ev-A', independence_root: 'root-a', deps: { host: 'server-1', operator: 'ops-1' } },
      { evidence_id: 'ev-B', independence_root: 'root-b', deps: { host: 'server-2', operator: 'ops-2' } },
      { evidence_id: 'ev-C', independence_root: 'root-c', deps: { host: 'server-3', signing_authority: 'kms-9' } }
    ]
  };
  function nuState(panel, items) { if (items) panel._ev = items; return panel._ev; }
  function nuRenderCards(panel) {
    var box = q('#nu-cards', panel), items = nuState(panel);
    box.innerHTML = items.map(function (ev, i) {
      return '<div class="pd-card"><h4>Evidence ' + esc(ev.evidence_id) + '</h4>' +
        '<div class="pd-dep"><label>evidence_id</label><input class="pd-input" data-i="' + i + '" data-k="evidence_id" value="' + esc(ev.evidence_id) + '"></div>' +
        '<div class="pd-dep"><label>indep. root</label><input class="pd-input" data-i="' + i + '" data-k="independence_root" value="' + esc(ev.independence_root) + '"></div>' +
        DEP_KEYS.map(function (k) { return '<div class="pd-dep"><label>' + k + '</label><input class="pd-input" data-i="' + i + '" data-k="dep:' + k + '" value="' + esc(ev.deps[k] || '') + '" placeholder="(none)"></div>'; }).join('') +
        '</div>';
    }).join('');
    qa('input[data-k]', box).forEach(function (inp) {
      inp.addEventListener('input', function () {
        var i = parseInt(inp.getAttribute('data-i'), 10), k = inp.getAttribute('data-k'), v = inp.value;
        if (k.indexOf('dep:') === 0) { var dk = k.slice(4); if (v) items[i].deps[dk] = v; else delete items[i].deps[dk]; }
        else items[i][k] = v;
      });
    });
  }
  function nuRender(panel, res) {
    var r = q('#nu-result', panel); if (!r) return;
    if (!res.ok) { r.innerHTML = '<p class="pd-status err">HTTP ' + res.status + ': ' + esc(res.data && (res.data.detail || JSON.stringify(res.data)) || 'error') + '</p>'; return; }
    var d = res.data;
    var h = '<div class="pd-flex"><span class="pd-badge ' + (d.correlated ? 'stub' : 'allow') + '">' + (d.correlated ? 'CORRELATED' : 'INDEPENDENT') + '</span>' +
      '<span class="pd-badge ' + (d.satisfies_two_independent ? 'allow' : 'partial') + '">two independent: ' + (d.satisfies_two_independent ? 'YES' : 'NO') + '</span>' +
      '<span class="pd-status">' + num(d.independent_roots, 0) + ' independent root(s)</span></div>';
    if ((d.findings || []).length) {
      h += '<div style="margin-top:10px">' + d.findings.map(function (f) {
        return '<div class="pd-find" style="border-left-color:' + (d.high_risk.indexOf(f) >= 0 ? '#ff7b8a' : '#e0b842') + '"><div class="pd-find-h"><span class="pd-chk">' + esc(f.reason) + '</span><span class="pd-k">' + esc(f.dependency) + '=' + esc(f.value) + '</span></div>' +
          '<p class="pd-note" style="color:#cbd5e1">shared by ' + esc((f.evidence_ids || []).join(', ')) + (d.high_risk.indexOf(f) >= 0 ? ' \u2014 high-risk correlation' : '') + '</p></div>';
      }).join('') + '</div>';
    } else h += '<p class="pd-note">No shared dependency root: these sources are independent under the nine dependency dimensions.</p>';
    h += '<p class="pd-note">This is a structural check over the dependency roots you declared. 2 correlated validators are not 2 independent validators.</p>';
    r.innerHTML = h;
  }
  function nuInit(panel) {
    panel._ev = JSON.parse(JSON.stringify(NU_PRESETS['Two validators, one host (correlated)']));
    panel.innerHTML =
      '<p class="pd-note" style="margin-top:0">Declare what each piece of evidence ultimately depends on. The detector groups them by shared root across nine dimensions (model, runtime, host, database, operator, telemetry, signing authority, upstream, world state). Two sources that share a root are correlated and must not count as two independent verifications.</p>' +
      '<div class="pd-presets" id="nu-presets"></div>' +
      '<div class="pd-cards" id="nu-cards"></div>' +
      '<div class="pd-row"><button id="nu-run" class="pd-btn">Grade independence</button><span id="nu-status" class="pd-status" aria-live="polite">Ready.</span></div>' +
      '<div id="nu-result" class="pd-result"></div>' +
      '<hr class="pd-hr"><div id="nu-chain"><p class="pd-note" style="font-weight:700;color:#dbe5f5">Also: verify a published signature chain in your browser (Ed25519, WebCrypto, no server trust)</p>' +
      '<p class="pd-note">Loads one published CAIN mission journal, its public keys and its signed head, then re-checks the hash chain and every Ed25519 signature itself. Tamper with any signed field and watch the check refuse.</p>' +
      '<div class="pd-row"><button id="nu-chain-run" class="pd-btn ghost">Load &amp; verify chain</button><span id="nu-chain-status" class="pd-status" aria-live="polite"></span></div><div id="nu-chain-out" class="pd-result"></div></div>';
    var ps = q('#nu-presets', panel);
    Object.keys(NU_PRESETS).forEach(function (name) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pd-btn tiny'; b.textContent = name;
      b.addEventListener('click', function () { nuState(panel, JSON.parse(JSON.stringify(NU_PRESETS[name]))); nuRenderCards(panel); q('#nu-result', panel).innerHTML = ''; q('#nu-status', panel).className = 'pd-status'; q('#nu-status', panel).textContent = 'Loaded: ' + name + '.'; });
      ps.appendChild(b);
    });
    nuRenderCards(panel);
    q('#nu-run', panel).addEventListener('click', function () {
      var btn = this, st = q('#nu-status', panel), items = nuState(panel);
      var evidence = items.map(function (ev) { return { evidence_id: ev.evidence_id, independence_root: ev.independence_root, depends_on: Object.keys(ev.deps).map(function (k) { return [k, ev.deps[k]]; }) }; });
      busy(btn, true, 'Grading…'); st.className = 'pd-status busy'; st.textContent = 'Analysing ' + evidence.length + ' evidence sources…';
      api('/fabric/atlas/evidence/independence', { evidence: evidence }, false).then(function (res) {
        nuRender(panel, res); st.className = 'pd-status ' + (res.ok ? 'ok' : 'err'); st.textContent = res.ok ? (res.data.correlated ? 'correlated' : 'independent') : ('HTTP ' + res.status);
        if (res.ok) markHot(panel);
      }).catch(function (e) { st.className = 'pd-status err'; st.textContent = 'Error: ' + e.message; }).then(function () { busy(btn, false); });
    });
    nuChainInit(panel);
  }
  var NU_CHAIN = {
    base: '/evidence/evolution-16-durable-mission-runtime',
    journal: '/sample/mission.journal.jsonl', head: '/sample/head.json', trust: '/sample/trust.public.json'
  };
  var D_JOURNAL = 'CAIN42/EVOLUTION16/MISSION-JOURNAL/v1';
  function canon(o) {
    if (o === null) return 'null';
    var t = typeof o;
    if (t === 'number') return Number.isInteger(o) ? String(o) : String(o);
    if (t === 'string') return JSON.stringify(o);
    if (t === 'boolean') return o ? 'true' : 'false';
    if (Array.isArray(o)) return '[' + o.map(canon).join(',') + ']';
    if (t === 'object') return '{' + Object.keys(o).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(o[k]); }).join(',') + '}';
    return 'null';
  }
  function sha256hex(str) {
    return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)).then(function (buf) { return hex(buf); });
  }
  function b64bytes(s) { var bin = atob(s); var a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; }
  function hex(bytes) { return Array.prototype.map.call(new Uint8Array(bytes), function (b) { return b.toString(16).padStart(2, '0'); }).join(''); }
  function nuChainInit(panel) {
    var btn = q('#nu-chain-run', panel); if (!btn) return;
    btn.addEventListener('click', function () {
      var st = q('#nu-chain-status', panel), out = q('#nu-chain-out', panel);
      var T = window.crypto && window.crypto.subtle && window.crypto.subtle.importKey;
      busy(btn, true, 'Loading…'); st.className = 'pd-status busy'; st.textContent = 'Downloading the published journal, head and public keys…';
      Promise.all([
        fetch(NU_CHAIN.base + NU_CHAIN.journal, { cache: 'no-cache' }).then(function (r) { return r.text(); }),
        fetch(NU_CHAIN.base + NU_CHAIN.head, { cache: 'no-cache' }).then(function (r) { return r.json(); }),
        fetch(NU_CHAIN.base + NU_CHAIN.trust, { cache: 'no-cache' }).then(function (r) { return r.json(); })
      ]).then(function (a) {
        var lines = a[0].split('\n').filter(function (l) { return l.trim(); }).map(function (l) { return JSON.parse(l); });
        panel._chain = { entries: lines.map(function (e) { return JSON.parse(JSON.stringify(e)); }), head: a[1], trust: a[2] };
        if (!T) { st.className = 'pd-status err'; st.textContent = 'This browser has no WebCrypto Ed25519; the standalone verifier still works offline.'; busy(btn, false); return; }
        nuChainVerify(panel, st);
      }).catch(function (e) { st.className = 'pd-status err'; st.textContent = 'Load error: ' + e.message; }).then(function () { busy(btn, false); });
    });
  }
  function nuChainVerify(panel, st) {
    var c = panel._chain, entries = c.entries, head = c.head, trust = c.trust, out = q('#nu-chain-out', panel);
    var GEN = new Array(65).join('0');
    importKey(trust.runtime_pub).then(function (key) {
      var tasks = [], prev = GEN, breaks = [];
      entries.forEach(function (e, i) {
        var h = e.hash;
        tasks.push(verifySig(key, e.sig, h).then(function (ok) { if (!ok) breaks.push('entry ' + i + ': signature does not verify'); }));
        if (e.seq !== i) breaks.push('entry ' + i + ': seq is ' + e.seq);
        if (e.prev !== prev) breaks.push('entry ' + i + ': prev does not link to the entry before it');
        prev = h;
      });
      var hb = head.body || {};
      var headFields = { domain: D_JOURNAL + '/HEAD' };
      Object.keys(hb).forEach(function (k) { headFields[k] = hb[k]; });
      var headCheck = sha256hex(canon(headFields)).then(function (dg) { return verifySig(key, head.signature, dg); });
      var headLink = hb.seq < entries.length && entries[hb.seq] && entries[hb.seq].hash === hb.hash;
      if (!headLink) breaks.push('signed head does not match the entry at its seq');
      return Promise.all(tasks).then(function () { return headCheck; }).then(function (hs) {
        if (!hs) breaks.push('head signature does not verify');
        var ok = breaks.length === 0;
        out.innerHTML = '<div class="pd-flex"><span class="pd-badge ' + (ok ? 'allow' : 'stub') + '">' + (ok ? 'CHAIN VERIFIED' : 'CHAIN REFUSED') + '</span>' +
          '<span class="pd-status">' + entries.length + ' entries \u00b7 Ed25519 + hash-chain, recomputed here</span></div>' +
          (ok ? '<p class="pd-note">Every entry is linked to the one before it and signed by the pinned runtime key, and the signed head matches entry ' + head.body.seq + '.</p>'
              : '<p class="pd-note" style="color:#ff97a3">' + esc(breaks.join(' \u00b7 ')) + '</p>') +
          '<p class="pd-note">This page re-checks the signatures and the chain linkage. The standalone verifier also recomputes each entry\'s domain digest, so it additionally catches an edit to a body field.</p>' +
          '<div class="pd-row"><button class="pd-btn tiny" id="nu-tamper">Tamper with entry ' + Math.min(3, entries.length - 1) + '</button><button class="pd-btn tiny" id="nu-restore">Restore</button></div>';
        var t = q('#nu-tamper', out), rs = q('#nu-restore', out);
        if (t) t.addEventListener('click', function () { var j = Math.min(3, entries.length - 1); entries[j].hash = (entries[j].hash[0] === 'a' ? 'b' : 'a') + entries[j].hash.slice(1); nuChainVerify(panel, st); });
        if (rs) rs.addEventListener('click', function () { nuChainRestore(panel); });
        st.className = 'pd-status ' + (ok ? 'ok' : 'err'); st.textContent = ok ? 'verified in your browser' : 'refused';
      });
    }).catch(function (e) { out.innerHTML = '<p class="pd-status err">Verify error: ' + esc(e.message) + '</p>'; });
  }
  function nuChainRestore(panel) {
    fetch(NU_CHAIN.base + NU_CHAIN.journal, { cache: 'no-cache' }).then(function (r) { return r.text(); }).then(function (t) {
      panel._chain.entries = t.split('\n').filter(function (l) { return l.trim(); }).map(function (l) { return JSON.parse(l); });
      nuChainVerify(panel, q('#nu-chain-status', panel));
    });
  }
  function importKey(pubB64) {
    return window.crypto.subtle.importKey('raw', b64bytes(pubB64), { name: 'Ed25519' }, false, ['verify']);
  }
  function verifySig(key, sigB64, message) {
    var sig = b64bytes(sigB64);
    var msg = new TextEncoder().encode(message == null ? '' : String(message));
    return window.crypto.subtle.verify({ name: 'Ed25519' }, key, sig, msg);
  }

  /* ================================================================= SALLYPORT */
  var SP_SEED = {
    'notes.txt': 'hello\n',
    'test_probe.py': 'import json, os, socket\n\n\ndef test_probe():\n    f = {"uid": os.getuid()}\n    try:\n        socket.create_connection(("1.1.1.1", 80), 3)\n        f["network"] = "REACHED"\n    except OSError:\n        f["network"] = "blocked"\n    for p in ("/tmp/sallyport_probe", "/etc/sallyport_probe", "/srv/sallyport_probe"):\n        try:\n            open(p, "w").write("x")\n            f["write " + p] = "WROTE"\n        except OSError:\n            f["write " + p] = "blocked"\n    try:\n        open("/etc/shadow").read()\n        f["read /etc/shadow"] = "READ"\n    except OSError:\n        f["read /etc/shadow"] = "blocked"\n    try:\n        os.listdir("/root")\n        f["list /root"] = "LISTED"\n    except OSError:\n        f["list /root"] = "blocked"\n    print("SALLYPORT_FACTS " + json.dumps(f, sort_keys=True))\n'
  };
  var SP_PRESETS = ['ls', 'cat notes.txt', 'pytest -q -s test_probe.py', 'python3 test_probe.py', 'curl https://example.com', 'bash -c id', 'cat /etc/passwd', 'cat ../../../etc/passwd', 'ls /root', 'rm -rf /'];
  function spRender(panel, res) {
    var r = q('#sp-out', panel); if (!r) return;
    if (!res.ok) { r.innerHTML = '<p class="pd-status err">HTTP ' + res.status + ': ' + esc(res.data && (res.data.detail || JSON.stringify(res.data)) || 'error') + '</p>'; return; }
    var d = res.data;
    if (d.sandbox_facts) {
      var f = d.sandbox_facts;
      r.innerHTML = '<div class="pd-flex"><span class="pd-badge allow">SANDBOX PROBE RAN</span></div><dl class="pd-kv">' +
        '<dt>uid</dt><dd>' + esc(f.uid) + (String(f.uid) === '0' ? ' (root!)' : ' (not root)') + '</dd>' +
        '<dt>network</dt><dd>' + esc(f.network) + '</dd>' +
        Object.keys(f).filter(function (k) { return k.indexOf('write ') === 0 || k.indexOf('read ') === 0 || k.indexOf('list ') === 0; }).map(function (k) { return '<dt>' + esc(k) + '</dt><dd>' + esc(f[k]) + '</dd>'; }).join('') +
        '</dl><p class="pd-note">The probe reported what the sandbox let it do. Allowed commands run unprivileged with no network and a scoped filesystem.</p>';
      return;
    }
    var allow = d.verdict === 'ALLOW';
    var h = '<div class="pd-flex"><span class="pd-badge ' + (allow ? 'allow' : 'deny') + '">' + esc(d.verdict) + (d.reason ? ' \u00b7 ' + esc(d.reason) : '') + '</span>' +
      (d.execution_state ? '<span class="pd-status">' + esc(d.execution_state) + (d.exit_code != null ? ' \u00b7 exit ' + esc(d.exit_code) : '') + '</span>' : '<span class="pd-status">never executed</span>') + '</div>';
    h += '<dl class="pd-kv"><dt>command</dt><dd>' + esc((d.argv || []).join(' ')) + '</dd>' +
      '<dt>decision id</dt><dd>' + esc(d.decision_id || '\u2014') + '</dd>' +
      '<dt>parameters digest</dt><dd>' + esc(d.parameters_digest || '\u2014') + '</dd>' +
      '<dt>evidence recorded</dt><dd>' + esc(d.evidence_recorded) + '</dd>';
    if (d.governed_by) h += '<dt>governed by</dt><dd>' + esc(d.governed_by) + '</dd>';
    h += '</dl>';
    if (d.stdout) h += '<span class="pd-label">stdout</span><pre class="pd-raw">' + esc(d.stdout) + '</pre>';
    if (d.stderr) h += '<span class="pd-label">stderr</span><pre class="pd-raw">' + esc(d.stderr) + '</pre>';
    if (allow) h += '<p class="pd-note">The digests differ per command: the authorization is bound by SHA-256 to the exact request, so an approval for one command cannot be replayed for another.</p>';
    else h += '<p class="pd-note">Refused before it ran: the gate checks every authorization itself and any doubt means the action does not run.</p>';
    r.innerHTML = h;
  }
  function spSession(panel) {
    if (panel._sid) return Promise.resolve(panel._sid);
    var st = q('#sp-status', panel);
    return api('/talos-coder/v1/coder/sessions', { seed_files: SP_SEED }, true).then(function (res) {
      if (!res.ok || !res.data.session_id) { throw new Error('could not create a session (HTTP ' + res.status + ')'); }
      panel._sid = res.data.session_id;
      var s = q('#sp-sid', panel); if (s) s.textContent = panel._sid;
      st.className = 'pd-status ok'; st.textContent = 'Session ' + panel._sid + ' created.';
      return panel._sid;
    });
  }
  function spInit(panel) {
    panel.innerHTML =
      '<p class="pd-note" style="margin-top:0">Send a command through the live TALOS gate. Allowed commands run in an unprivileged, network-less sandbox and are recorded; everything else is refused before it runs. Each allowed command carries its own decision id and a SHA-256 digest bound to that exact request.</p>' +
      '<div class="pd-flex"><button id="sp-new" class="pd-btn ghost">New session</button><span class="pd-status">session: <code id="sp-sid" class="pd-k">\u2014</code></span><span id="sp-status" class="pd-status" aria-live="polite">Create a session to begin.</span></div>' +
      '<div class="pd-presets" id="sp-presets" style="margin-top:10px"></div>' +
      '<div class="pd-row"><input id="sp-cmd" class="pd-input" style="font-size:14px" value="ls" aria-label="command"><button id="sp-send" class="pd-btn">Send through the gate</button><button id="sp-probe" class="pd-btn ghost">Run sandbox probe</button></div>' +
      '<div id="sp-out" class="pd-result"></div>';
    var ps = q('#sp-presets', panel), inp = q('#sp-cmd', panel);
    SP_PRESETS.forEach(function (c) { var b = document.createElement('button'); b.type = 'button'; b.className = 'pd-btn tiny'; b.textContent = c; b.addEventListener('click', function () { inp.value = c; }); ps.appendChild(b); });
    function send(cmd) {
      var btn = q('#sp-send', panel), st = q('#sp-status', panel);
      busy(btn, true, 'Sending…'); st.className = 'pd-status busy'; st.textContent = 'Through the gate…';
      spSession(panel).then(function (sid) { return api('/talos-coder/v1/coder/sessions/' + sid + '/check', { command: cmd }, true); }).then(function (res) {
        spRender(panel, res); st.className = 'pd-status ' + (res.ok ? 'ok' : 'err'); st.textContent = res.ok ? ('verdict: ' + res.data.verdict) : ('HTTP ' + res.status);
        if (res.ok) markHot(panel);
      }).catch(function (e) { st.className = 'pd-status err'; st.textContent = 'Error: ' + e.message; }).then(function () { busy(btn, false); });
    }
    q('#sp-send', panel).addEventListener('click', function () { send(inp.value); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') send(inp.value); });
    q('#sp-new', panel).addEventListener('click', function () { panel._sid = null; q('#sp-sid', panel).textContent = '\u2014'; q('#sp-status', panel).className = 'pd-status'; q('#sp-status', panel).textContent = 'Creating a session…'; spSession(panel); });
    q('#sp-probe', panel).addEventListener('click', function () {
      var btn = this, st = q('#sp-status', panel);
      busy(btn, true, 'Probing…'); st.className = 'pd-status busy'; st.textContent = 'Running the probe inside the sandbox…';
      spSession(panel).then(function (sid) { return api('/talos-coder/v1/coder/sessions/' + sid + '/check', { command: 'pytest -q -s test_probe.py' }, true); }).then(function (res) {
        if (res.ok && res.data.stdout) {
          var line = (res.data.stdout.split('\n') || []).filter(function (l) { return l.indexOf('SALLYPORT_FACTS ') === 0; })[0];
          if (line) { res.data.sandbox_facts = JSON.parse(line.slice('SALLYPORT_FACTS '.length)); }
        }
        spRender(panel, res); st.className = 'pd-status ok'; st.textContent = 'probe finished';
        markHot(panel);
      }).catch(function (e) { st.className = 'pd-status err'; st.textContent = 'Error: ' + e.message; }).then(function () { busy(btn, false); });
    });
  }

  /* ==================================================== STRIPE PURCHASE CTAs */
  var TIER_INFO = {
    full: { name: 'CAIN-42 Enterprise', price: '$49.75/mo \u00b7 cancel anytime',
            note: 'Every hosted service in the catalog, the full Trust Fabric control plane, benchmarks, sandboxes and workspaces.' },
    starter: { name: 'CAIN-42 Professional', price: '$19.75/mo \u00b7 cancel anytime',
               note: 'The on-ramp: core governance, compliance and evidence services and the decision path end to end.' }
  };
  var BUY = {
    falsework: { link: 'https://buy.stripe.com/9B64gAa7tbSP58A2hH9AB0f', kicker: 'Liked the FALSEWORK demo?',
      title: 'Book the FALSEWORK Reality Check', price: '$750 deposit (50% of $1,500) \u00b7 card via Stripe',
      note: 'A person-led audit that grades your AI implementation REAL, PARTIAL or STUB, with the file and line of every finding.' },
    scenic: { tier: 'full', kicker: 'Liked the SCENIC demo?',
      title: 'Start SCENIC on the Enterprise plan', price: TIER_INFO.full.price,
      note: 'Self-serve agent reliability: regression suites, trajectory grading, wasted-cost and root-cause tracing.' },
    nullius: { tier: 'starter', kicker: 'Liked the NULLIUS demo?',
      title: 'Get the full verification toolchain', price: TIER_INFO.starter.price,
      note: 'The Professional plan: the hosted governance, compliance and evidence path behind the verifiers.' },
    sallyport: { bundle: true, kicker: 'Liked the SALLYPORT demo?',
      title: 'Deploy SALLYPORT in your cluster', price: 'from $499 perpetual \u00b7 founding price',
      note: 'The enforcement appliance: TALOS verify kernel, CAIN trust kernel, PBFT and ARGUS.' }
  };
  function stripeCheckout(path, btn, fallback) {
    var headers = { 'content-type': 'application/json' };
    var k = savedKey(); if (k) headers['X-API-Key'] = k;
    if (btn) busy(btn, true, 'Opening Stripe\u2026');
    return fetch(path, { method: 'POST', headers: headers, body: '{}' })
      .then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (d) { if (d && d.checkout_url) { window.location.href = d.checkout_url; return; } window.location.href = fallback || '/pricing'; })
      .catch(function () { window.location.href = fallback || '/pricing'; });
  }
  function buyButton(cfg, btn) {
    if (btn) btn.addEventListener('click', function () {
      if (cfg.link) { window.location.href = cfg.link; return; }
      if (cfg.bundle) { stripeCheckout('/api/bundle/checkout?tier=bundle', btn, '/pricing'); return; }
      stripeCheckout('/subscribe/checkout?tier=' + encodeURIComponent(cfg.tier), btn, '/pricing');
    });
  }
  function premiumBuyHTML(id) {
    var b = BUY[id];
    return '<div class="pd-buy"><div class="pd-stripe"><div class="pd-stripe-txt">' +
      '<div class="pd-stripe-kicker">' + esc(b.kicker) + '</div>' +
      '<div class="pd-stripe-title">' + esc(b.title) + '</div>' +
      '<div class="pd-stripe-price">' + esc(b.price) + '</div>' +
      '<div class="pd-stripe-note">' + esc(b.note) + '</div></div>' +
      '<button type="button" class="pd-stripe-btn" data-go="' + id + '">\ud83d\udcb3 Buy with Stripe \u2192</button>' +
      '</div></div>';
  }
  function markHot(panel) {
    var b = q('.pd-buy', panel); if (!b) return;
    b.classList.add('hot');
    var k = q('.pd-stripe-kicker', b); if (k) k.textContent = '\u2713 It works \u2014 take it live now';
  }
  function genericBuyHTML(tier) {
    var t = TIER_INFO[tier] || TIER_INFO.full;
    return '<div class="pd-buy"><div class="pd-stripe"><div class="pd-stripe-txt">' +
      '<div class="pd-stripe-kicker">Liked this demo? Run it in production today</div>' +
      '<div class="pd-stripe-title">' + esc(t.name) + '</div>' +
      '<div class="pd-stripe-price">' + esc(t.price) + '</div>' +
      '<div class="pd-stripe-note">' + esc(t.note) + '</div></div>' +
      '<button type="button" class="pd-stripe-btn" data-buy-tier="' + tier + '">\ud83d\udcb3 Buy with Stripe \u2192</button>' +
      '</div></div>';
  }
  // Every one of these is a live demo output box on the homepage: the blue button is inserted immediately above it,
  // so it is on screen at the same moment the visitor is looking at the demo they just ran.
  var GENERIC_TARGETS = [
    { before: 'auto-out', tier: 'full' },
    { before: 'a2a-out', tier: 'full' },
    { before: 'bf-out', tier: 'full' },
    { before: 'pm-out', tier: 'full' },
    { before: 'gs-out', tier: 'full' },
    { before: 'sc-out', tier: 'full' },
    { before: 'tf-out', tier: 'full' },
    { before: 'tg-out', tier: 'full' },
    { before: 'ks-raw-box', tier: 'full' },
    { before: 'home-drill-output', tier: 'full' },
    { before: 'home-mfw-output', tier: 'full' },
    { before: 'home-col-output', tier: 'full' },
    { before: 'guardDemoOutput', tier: 'starter' }
  ];
  function installStripeCTAs() {
    GENERIC_TARGETS.forEach(function (t) {
      var anchor = document.getElementById(t.before);
      if (!anchor || !anchor.parentNode) return;
      if (anchor.previousElementSibling && anchor.previousElementSibling.classList && anchor.previousElementSibling.classList.contains('pd-buy')) return;
      var wrap = document.createElement('div');
      wrap.innerHTML = genericBuyHTML(t.tier);
      var buy = wrap.firstChild;
      anchor.parentNode.insertBefore(buy, anchor);
      var btn = q('[data-buy-tier]', buy);
      buyButton({ tier: t.tier }, btn);
    });
  }

  /* ======================================================================== UI */
  var TOOLS = [
    { id: 'falsework', label: 'FALSEWORK', init: fwInit },
    { id: 'scenic', label: 'SCENIC', init: scInit },
    { id: 'nullius', label: 'NULLIUS', init: nuInit },
    { id: 'sallyport', label: 'SALLYPORT', init: spInit }
  ];
  function build() {
    injectCSS();
    var section = document.createElement('section');
    section.className = 'pd-root';
    section.id = 'premier-demos';
    section.setAttribute('aria-label', 'Premier product live demos');
    section.innerHTML =
      '<div class="pd-head"><p class="pd-kicker">Premier Suite &middot; live interactive demos</p>' +
      '<h2 class="pd-h">Run the four premier products yourself</h2>' +
      '<p class="pd-sub">Every panel calls the real engine over the public API and prints the answer it actually returned. Nothing here is simulated.</p>' +
      '<span id="pd-key-status">A free trial key is minted for this browser the first time a keyed demo runs; no card.</span></div>' +
      '<div class="pd-tabs" role="tablist">' +
      TOOLS.map(function (t, i) { return '<button class="pd-tab" role="tab" data-pd="' + t.id + '" aria-selected="' + (i === 0 ? 'true' : 'false') + '">' + t.label + '</button>'; }).join('') +
      '</div><div class="pd-panels">' +
      TOOLS.map(function (t, i) { return '<div class="pd-panel" role="tabpanel" data-pd="' + t.id + '" data-active="' + (i === 0 ? 'true' : 'false') + '"></div>'; }).join('') +
      '</div>';
    qa('.pd-tab', section).forEach(function (tab) {
      tab.addEventListener('click', function () {
        var id = tab.getAttribute('data-pd');
        qa('.pd-tab', section).forEach(function (t) { t.setAttribute('aria-selected', t === tab ? 'true' : 'false'); });
        qa('.pd-panel', section).forEach(function (p) { p.setAttribute('data-active', p.getAttribute('data-pd') === id ? 'true' : 'false'); });
      });
    });
    TOOLS.forEach(function (t, i) {
      var panel = q('.pd-panel[data-pd="' + t.id + '"]', section);
      try { t.init(panel); } catch (e) { panel.innerHTML = '<p class="pd-status err">This demo failed to initialise: ' + esc(e.message) + '</p>'; }
    });
    if (savedKey()) setKeyStatus('using your saved key ' + short(savedKey()), 'ok');
    return section;
  }
  function mount() {
    /* Stripe buy CTAs removed (owner 2026-11-26). */
    var root = q('#premier-demos-root');
    if (root) { root.appendChild(build()); return; }
    var anchor = q('#premier-products') || q('.c42-premier');
    if (!anchor) return;
    var section = build();
    if (anchor.parentNode) anchor.parentNode.insertBefore(section, anchor.nextSibling);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
