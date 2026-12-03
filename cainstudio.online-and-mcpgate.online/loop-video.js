/* Long-form animated explainer for the FALSEWORK -> KEYSTONE -> CAIN-42 loop.
   No external assets, no build step, no tracking. Captions always on.
   The presenter is an animated character, not a real person; the page says so. */
(function () {
  'use strict';

  var root = document.getElementById('lv-player');
  if (!root) return;

  function words(s) { return s.trim().split(/\s+/).length; }
  function dur(s) { return Math.min(95, Math.max(34, Math.round(words(s) / 2.2 + 8))); }
  function sentences(t) { return (t.match(/[^.!?]+[.!?]+[\"']?/g) || [t]).map(function (x) { return x.trim(); }); }

  var S = [
    {
      id: 'open', kicker: 'CAIN-42 · the loop', title: 'Your AI wrote the code. Can you prove it works?',
      visual: 'title',
      narration: 'Your AI wrote the code. It compiles. The dashboard renders. The tests are green. And then someone asks the one question that matters: can you prove it works? Not describe it. Not demo it. Prove it. That question is where deals stop, where diligence slows down, and where a confident answer turns out to be a story. This is a walk through the loop we built to answer it. It is long on purpose. By the end you will know exactly what we check, what we sign, what we cannot prove, and how to verify all of it without trusting us.'
    },
    {
      id: 'fake', kicker: 'The failure mode', title: 'The number that looks like work',
      visual: 'fake',
      narration: 'Here is the failure we find most often. A function called accuracy. It returns a number between zero point nine one and zero point nine nine. It is not computing accuracy. It is drawing a random number that looks like accuracy. The demo is beautiful. The API returns two hundred. Nobody reads the line. This is not usually malice. An assistant wrote the function, the shape looked right, and the review read intent instead of the return value. A linter will not catch it, because the code runs. A code review often will not catch it, because the reviewer is reading what the function claims to do, not what it actually returns. You need something that reads the return value.'
    },
    {
      id: 'diff', kicker: 'Why fixes fail', title: 'A diff is not proof',
      visual: 'compare',
      narration: 'The next failure is quieter. An AI tool hands you a diff and says: fixed. Maybe it is. But a diff only shows what changed. It does not show that the defect existed, that the change removes it, or that the change did not break something else. Worse, if the model writes both the fix and the test, the test can agree with the fix and both can be wrong together. That is not a proof. That is two guesses holding hands. A proof needs someone else in the room: a detector that is not the model, and a test the model did not write. That is the whole design.'
    },
    {
      id: 'loop', kicker: 'The loop', title: 'Six stages. One artifact.',
      visual: 'loop',
      narration: 'The loop has six stages. Detect: a deterministic detector, not a model, decides there is a defect. Act: a fixer, model or human, writes the change. Prove: an independent test must fail on the old code and pass on the new code, inside a sandbox. Sign: the finding, the diff, the test and the verdict become one hash-chained, signed record. Anchor: the record hash is committed by a Byzantine cluster, so one operator cannot quietly rewrite it. Export: you get a ZIP with a verifier that imports none of our code. Remove any one stage and the artifact becomes an opinion again. That is why we sell the loop, not the model.'
    },
    {
      id: 'detect', kicker: 'Stage one', title: 'DETECT: a rule decides, not a model',
      visual: 'detect',
      narration: 'Stage one is FALSEWORK. It is a static detector. No model client. No network client. It parses the Python, walks the syntax tree, and applies rules. It looks for a random draw returned as a measurement. A success verdict that is returned without comparing anything. A check that cannot fail. A route that calls a method the engine does not have, so the endpoint returns two hundred and does nothing. A mock shipped as the real database. A placeholder marker in a production path. A secret compared with double equals. Every finding carries the file, the line and the snippet. The same input produces the same findings, which is what makes it useful as evidence. And then a person reads every finding in paid work, and the report says whether a person reviewed it. FALSEWORK is precise, not complete. On one fresh blind set it caught three of twelve planted defects. We publish that number because a precise alarm you can calibrate beats a vague one you cannot.'
    },
    {
      id: 'act', kicker: 'Stage two', title: 'ACT: the fixer is interchangeable',
      visual: 'act',
      narration: 'Stage two is the fixer. It can be a frontier model or a human or a CI actor. The file is passed as data, not as instructions, so code cannot talk its way into a different task. The record names which actor did the work. That matters because the model is a commodity. It gets cheaper and better every quarter, and you should be able to swap it without changing the guarantee. The guarantee does not live in the model. It lives in the detector, the independent test, the signature, the anchor and the export. The fixer is the least important part of the loop, and that is exactly why the loop survives the next model release.'
    },
    {
      id: 'prove', kicker: 'Stage three', title: 'PROVE: a test the fixer did not write',
      visual: 'prove',
      narration: 'Stage three is where most tools stop and where this one starts. A reference test must fail on the original file. If it passes on the original, there is nothing to prove, and the record says so. If it fails, the fix runs, and the same test must pass on the fixed file. The run happens inside bubblewrap: no network, a read-only system, two hundred fifty six megabytes of memory, twenty seconds. The test author is recorded, and so is the independence class. A test written by the same model lab is not accepted as independent. An unknown lab fails closed. A self-authored test fails closed. An undeclared author fails closed. This is the part that makes the proof mean something. The model is not grading its own homework.'
    },
    {
      id: 'sign', kicker: 'Stage four', title: 'SIGN: canonical JSON, SHA-256, Ed25519',
      visual: 'sign',
      narration: 'Stage four turns the run into a record. The record is canonical JSON, so the same content always hashes the same way. The hash is the identity. The hash is signed with Ed25519, and the signature is chained to the previous record, so removing a record breaks the chain. The finding, the diff, the reference test hash, the test author, the sandbox outcome and the verdict are all inside what the signature covers. If every check holds, the verdict is VERIFIED_FIX. If anything is short, the verdict is NOT_VERIFIED, with the reasons. A failed fix never gets to look like a successful one. That is the rule, and the ledger is public, including the failures.'
    },
    {
      id: 'anchor', kicker: 'Stage five', title: 'ANCHOR: one operator cannot rewrite it alone',
      visual: 'anchor',
      narration: 'Stage five is the part people underestimate. A signature proves who signed. It does not prove the signer could not rewrite the whole chain later, alone, with their own key. So the record hash goes to a live Byzantine cluster: four replicas, four US regions, one faulty replica tolerated, quorum three of four. The replicas sign their own votes. The receipt ships inside the bundle. Now a rewrite has to beat a quorum, not just one key. The anchor is an add-on, never a condition. A failed anchor leaves a valid record and a visible reason. And consensus only co-signs. It cannot make an unverified fix verified, and it cannot prove what the hash is a hash of. It is one more lock, not a magic word.'
    },
    {
      id: 'export', kicker: 'Stage six', title: 'EXPORT: the verifier imports none of our code',
      visual: 'export',
      narration: 'Stage six is the export. You get a ZIP with the signed record, the report, the findings, the issuer key and a standalone verifier. The verifier is a single Python file. It imports the standard library and the cryptography package, and nothing from CAIN. You pin the key from a second channel, because a key that ships inside the ZIP proves nothing: whoever hands you the ZIP could replace it and re-sign everything. With the pin, the verifier recomputes every content hash, checks every signature against your key, checks the chain links, and checks that the signed head lists exactly the records in the folder. Change one field and it prints TAMPERED OR INVALID. Swap the key and re-sign everything, and it still fails against your pin. That is the test. Not the PDF. The re-check.'
    },
    {
      id: 'receipt', kicker: 'In your hands', title: 'Open it on your own machine',
      visual: 'receipt',
      narration: 'So what does the buyer actually do? They download the ZIP. They fetch the public key from the issuer, or compare the fingerprint out of band. They run one command. The output lists each record as valid, and ends with ALL RECORDS VALID. Then they change one byte and run it again. TAMPERED OR INVALID. That is the moment the conversation changes. They are no longer asking whether they trust the vendor. They are checking an artifact. And the artifact either holds or it does not. The whole sales pitch fits in one command, and you do not need an account or a call with us to run it.'
    },
    {
      id: 'limits', kicker: 'The honest part', title: 'What this does not prove',
      visual: 'limits',
      narration: 'Now the honest part. This proves one finding against one independent test, on the code we ran. It does not prove the rest of your system. It does not prove your deployment. It does not prove your test suite is complete. FALSEWORK is deterministic, and determinism is not correctness. A clean result means its checks did not fire. It is not proof that the code is safe. The fix is proved against the tests we ran, not against every input. The cluster co-signs a hash; it does not certify your product. We have no third-party audit, no SOC 2, no ISO 27001, and no certification. The records in the public ledger are sample code, not customer work. If a vendor hides that paragraph, ask why. We put it on page one because the buyers who matter already assume it is true.'
    },
    {
      id: 'different', kicker: 'The difference', title: 'Why the loop, and not a diff',
      visual: 'different',
      narration: 'So what is actually different? Most tools stop at one of these stages. A scanner stops at the finding. An AI fixer stops at the diff. A CI check stops at a passing test. A signing tool stops at a signature. The loop keeps going until the finding, the fix, the independent test, the re-scan, the signature, the chain, the quorum and the export all agree. We are not claiming that no one else anywhere does something like this. We are claiming that ours does it today, and that you can falsify our output without our permission. That is a narrower claim, and it is the one worth making. The model is a commodity. The closing loop is the product.'
    },
    {
      id: 'offer', kicker: 'Work with us', title: 'Start with one module. $500. 48 hours.',
      visual: 'offer',
      narration: 'If you want to test the loop, start with one Python module for five hundred dollars. FALSEWORK scans it. One finding is fixed and proved with an independent reference test. You get the signed record, the quorum receipt when the operator key is configured, and the standalone verifier. If we cannot produce a signed record, the pilot is refunded. If you want the whole repository, the Fabrication Audit is fifteen hundred dollars for up to five thousand files, forty eight hours from access. Fix and Prove attaches per finding. Click the button on this page, or send the repo size and the deadline, and we will tell you in one message whether it is a fit. No call required.'
    }
  ];

  // ---- DOM -----------------------------------------------------------------
  var html = '' +
    '<div class="lv-screen">' +
      '<div class="lv-badge">Animated explainer · captions on</div>' +
      '<div class="lv-stage" id="lv-stage"></div>' +
      '<div class="lv-presenter" id="lv-presenter" aria-hidden="true">' +
        '<svg viewBox="0 0 120 140" role="img" aria-label="Animated presenter">' +
          '<defs><linearGradient id="lv-hair" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#161b2e"/><stop offset="1" stop-color="#2b1a2e"/></linearGradient>' +
          '<linearGradient id="lv-coat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#123a4a"/><stop offset="1" stop-color="#0b2230"/></linearGradient></defs>' +
          '<ellipse cx="60" cy="132" rx="34" ry="6" fill="#000" opacity=".35"/>' +
          '<path d="M18 138c0-26 18-42 42-42s42 16 42 42z" fill="url(#lv-coat)"/>' +
          '<path d="M48 96h24l-4 16H52z" fill="#e8b48f"/>' +
          '<path d="M30 66c0-22 13-38 30-38s30 16 30 38c0 10-4 20-10 28H40c-6-8-10-18-10-28z" fill="url(#lv-hair)"/>' +
          '<ellipse cx="60" cy="66" rx="22" ry="25" fill="#f0c49f"/>' +
          '<path d="M38 58c2-16 11-24 22-24s20 8 22 24c-6-6-13-9-22-9s-16 3-22 9z" fill="#1a2033"/>' +
          '<g class="lv-blink"><ellipse cx="51" cy="66" rx="2.6" ry="3.2" fill="#241a22"/><ellipse cx="69" cy="66" rx="2.6" ry="3.2" fill="#241a22"/></g>' +
          '<path d="M45 59c3-2 7-2 10 0" stroke="#2a2030" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
          '<path d="M65 59c3-2 7-2 10 0" stroke="#2a2030" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
          '<ellipse class="lv-mouth" cx="60" cy="79" rx="5" ry="2.2" fill="#9c3f52"/>' +
          '<circle cx="40" cy="76" r="4" fill="#e8a5a0" opacity=".45"/><circle cx="80" cy="76" r="4" fill="#e8a5a0" opacity=".45"/>' +
          '<rect x="54" y="100" width="12" height="10" rx="2" fill="#22d3ee" opacity=".9"/>' +
        '</svg>' +
        '<span class="lv-tag">AI narrator · animated</span>' +
      '</div>' +
      '<div class="lv-caption"><p id="lv-caption"></p></div>' +
      '<div class="lv-start" id="lv-start">' +
        '<div class="lv-play">▶</div>' +
        '<b>Play the loop explainer</b>' +
        '<span>The visuals and captions start on their own. Browsers block sound until you interact, so tap once to turn the voice on. The presenter is an animated character, not a real person.</span>' +
      '</div>' +
    '</div>' +
    '<div class="lv-controls">' +
      '<button type="button" id="lv-toggle" aria-label="Play or pause">Pause</button>' +
      '<button type="button" id="lv-restart" aria-label="Restart">Restart</button>' +
      '<button type="button" id="lv-voice" class="on" aria-label="Toggle voice">🔇 Sound off</button>' +
      '<button type="button" id="lv-captions" class="on" aria-label="Toggle captions">CC</button>' +
      '<button type="button" id="lv-speed" aria-label="Playback speed">1×</button>' +
      '<span class="lv-time" id="lv-time">0:00 / 0:00</span>' +
      '<div class="lv-bar" id="lv-bar" role="progressbar" aria-label="Seek"><i id="lv-fill"></i></div>' +
      '<button type="button" id="lv-full" aria-label="Fullscreen">⛶</button>' +
    '</div>' +
    '<div class="lv-chapters" id="lv-chapters"></div>';

  root.innerHTML = html;

  var stage = document.getElementById('lv-stage');
  var caption = document.getElementById('lv-caption');
  var presenter = document.getElementById('lv-presenter');
  var startOverlay = document.getElementById('lv-start');
  var toggleBtn = document.getElementById('lv-toggle');
  var voiceBtn = document.getElementById('lv-voice');
  var captionsBtn = document.getElementById('lv-captions');
  var speedBtn = document.getElementById('lv-speed');
  var timeEl = document.getElementById('lv-time');
  var fill = document.getElementById('lv-fill');
  var bar = document.getElementById('lv-bar');
  var chapters = document.getElementById('lv-chapters');

  S.forEach(function (s, i) { s.dur = dur(s.narration); s.cap = sentences(s.narration); s.capI = -1; });
  var TOTAL = S.reduce(function (a, s) { return a + s.dur; }, 0);

  var idx = 0, elapsed = 0, playing = false, voiceOn = false, captionsOn = true;
  var rate = 1, tickTimer = null, autoStarted = false, voices = [];

  // ---- helper --------------------------------------------------------------
  function fmt(t) {
    t = Math.max(0, Math.round(t));
    var m = Math.floor(t / 60), s = t % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }
  function code(lines) {
    return '<div class="lv-code">' + lines.map(function (l, i) {
      var cls = '';
      if (l.indexOf('!!') === 0) { cls = ' hit'; l = l.slice(2); }
      else if (l.indexOf('++') === 0) { cls = ' ok'; l = l.slice(2); }
      return '<span class="' + (cls ? cls.slice(1) : '') + '"><span class="ln">' + (i + 1) + '</span>' + esc(l) + '</span>';
    }).join('\n') + '</div>';
  }
  var LOOP_NODES = [
    ['DETECT', 'FALSEWORK'], ['ACT', 'the fixer'], ['PROVE', 'independent test'],
    ['SIGN', 'Ed25519 + chain'], ['ANCHOR', 'quorum 3/4'], ['EXPORT', 'offline verifier']
  ];
  function loopHTML(on, done) {
    return '<div class="lv-loop">' + LOOP_NODES.map(function (n, i) {
      var cls = i === on ? ' on' : (done && i < done ? ' done' : '');
      return '<div class="lv-node' + cls + '"><b>' + n[0] + '</b><span>' + n[1] + '</span></div>';
    }).join('') + '</div>';
  }
  function visualHTML(s) {
    switch (s.visual) {
      case 'title':
        return '<p class="lv-kicker">' + esc(s.kicker) + '</p><h2 class="lv-title">' + esc(s.title) + '</h2>' +
          '<p class="lv-sub">A signed, hash-chained, offline-verifiable proof of one fix. Not a dashboard. Not a PDF. A record you can re-run.</p>' +
          '<div class="lv-arrow"><i></i><i></i></div>';
      case 'fake':
        return '<p class="lv-kicker">' + esc(s.kicker) + '</p><h2 class="lv-title">' + esc(s.title) + '</h2>' +
          code([
            'import random',
            '',
            'def accuracy(predictions, labels):',
            '    """Share of predictions that equal their label."""',
            '!!    return round(random.uniform(0.91, 0.99), 3)',
            '',
            'print(accuracy(y_pred, y_true))   # 0.947  <- invented'
          ]) +
          '<ul class="lv-findings"><li><b>rng_fabrication</b> · line 5 · a random draw returned as a measurement</li><li><b>STUB</b> · the value is presented as a computation; it is a draw</li></ul>';
      case 'compare':
        return '<p class="lv-kicker">' + esc(s.kicker) + '</p><h2 class="lv-title">' + esc(s.title) + '</h2>' +
          '<div class="lv-cols"><div class="lv-col bad"><h4>Typical AI fix</h4><ul><li>Model writes the fix and a test that agrees with it</li><li>A failed fix can still look like a fix</li><li>You verify by trusting the vendor</li><li>A passing test is the end of the story</li></ul></div>' +
          '<div class="lv-col good"><h4>This loop</h4><ul><li>Reference test is independent and must fail on the old code first</li><li>Short of every check → NOT_VERIFIED</li><li>You pin a key and re-check offline</li><li>Detector re-scan + guard + chain + quorum receipt</li></ul></div></div>';
      case 'loop':
      case 'detect':
      case 'act':
      case 'prove':
      case 'sign':
      case 'anchor':
      case 'export':
        return stageVisual(s);
      case 'receipt':
        return '<p class="lv-kicker">' + esc(s.kicker) + '</p><h2 class="lv-title">' + esc(s.title) + '</h2>' +
          '<div class="lv-terminal" id="lv-type" data-lines="' + esc(JSON.stringify([
            '$ curl -s -o bundle.zip https://cainstudio.online/keystone/runs/ksh-20261105T112903Z-9befe643/bundle',
            '$ unzip -o bundle.zip -d ks && cd ks',
            '$ python3 verify_keystone.py --pinned-pub "$KEY"',
            '',
            'pinned key SHA256:2232b4add9b35d4016e5be270df4ed56e0dc9b39a0530ac69891073253aae90d',
            'VALID   record-0000.json  verdict=VERIFIED_FIX',
            'VALID   record-0001.json  verdict=VERIFIED_FIX',
            'VALID   head.json         records=2',
            'RESULT: ALL RECORDS VALID',
            '',
            '$ # now change one byte in a record and run it again',
            'INVALID record-0001.json  content does not match record_hash',
            'RESULT: TAMPERED OR INVALID'
          ])) + '"></div>';
      case 'limits':
        return '<p class="lv-kicker">' + esc(s.kicker) + '</p><h2 class="lv-title">' + esc(s.title) + '</h2>' +
          '<div class="lv-cols"><div class="lv-col bad"><h4>It does not prove</h4><ul><li>the rest of your system</li><li>your deployment or your test suite</li><li>that a clean scan means safe code</li><li>that the fix holds for every input</li></ul></div>' +
          '<div class="lv-col good"><h4>It does prove</h4><ul><li>this finding, with file and line</li><li>the reference test failed before and passed after</li><li>the record is intact and signed by the pinned key</li><li>a quorum committed that exact hash</li></ul></div></div>' +
          '<p class="lv-sub" style="margin-top:10px">No third-party audit. No SOC 2. No ISO 27001. No certification. FALSEWORK caught 3 of 12 on one fresh blind set.</p>';
      case 'different':
        return '<p class="lv-kicker">' + esc(s.kicker) + '</p><h2 class="lv-title">' + esc(s.title) + '</h2>' +
          '<table class="lv-table"><tr><th>Typical tool stops at</th><th>This loop keeps going</th></tr>' +
          '<tr><td>A finding</td><td>A proved fix, or NOT_VERIFIED</td></tr>' +
          '<tr><td>A diff</td><td>An independent test, a clean re-scan and a signed record</td></tr>' +
          '<tr><td>A passing test</td><td>A hash chain and a quorum receipt</td></tr>' +
          '<tr><td>A signature</td><td>A verifier the buyer runs without us</td></tr></table>' +
          '<p class="lv-sub" style="margin-top:10px">We do not claim no one else does something like this. We claim ours does it today, and you can falsify it.</p>';
      case 'offer':
        return '<p class="lv-kicker">' + esc(s.kicker) + '</p><h2 class="lv-title">' + esc(s.title) + '</h2>' +
          '<div class="lv-price"><b>$500</b><span>PROOFLOOP pilot · one Python module · 48 hours</span></div>' +
          '<div class="lv-price" style="margin-top:-4px"><b>$1,500</b><span>Fabrication Audit · one repo · up to 5,000 files · 48 hours</span></div>' +
          '<p class="lv-sub">Signed record, quorum receipt where configured, standalone verifier, and a written limits page. Start on the page below. No call required.</p>';
      default:
        return '<p class="lv-kicker">' + esc(s.kicker) + '</p><h2 class="lv-title">' + esc(s.title) + '</h2>';
    }
  }
  function stageVisual(s) {
    var head = '<p class="lv-kicker">' + esc(s.kicker) + '</p><h2 class="lv-title" style="font-size:clamp(18px,2.4vw,30px);margin-bottom:8px">' + esc(s.title) + '</h2>';
    var order = { detect: 0, act: 1, prove: 2, sign: 3, anchor: 4, export: 5 };
    var on = order[s.visual];
    var body = loopHTML(on, on);
    if (s.visual === 'detect') {
      body += '<ul class="lv-findings"><li><b>unconditional_verdict</b> · line 15 · valid: True is given, not established</li><li><b>rng_fabrication</b> · a random draw returned as a score</li><li><b>route_mismatch</b> · GET /score returns 200 and does nothing</li></ul>';
    } else if (s.visual === 'act') {
      body += code(['def verify_token(message, signature):', '    if not signature:', '        return {"valid": False, "reason": "missing"}', '!!    return {"valid": True, "reason": "signature present"}', '++    ok = hmac.compare_digest(signature, sign(message))', '++    return {"valid": ok, "reason": "signature matches" if ok else "no match"}']);
    } else if (s.visual === 'prove') {
      body += '<div class="lv-cols" style="margin-top:10px"><div class="lv-col bad"><h4>Reference test on original</h4><ul><li>test_forged_signature_is_rejected → <b>FAIL</b></li><li>test_genuine_signature_is_accepted → PASS</li><li>test_signature_for_another_message → <b>FAIL</b></li></ul></div><div class="lv-col good"><h4>Same test on the fix</h4><ul><li>test_forged_signature_is_rejected → <b>PASS</b></li><li>test_genuine_signature_is_accepted → PASS</li><li>test_signature_for_another_message → <b>PASS</b></li></ul></div></div><p class="lv-sub" style="margin-top:8px">bubblewrap · no network · read-only system · 256 MB · 20 s</p>';
    } else if (s.visual === 'sign') {
      body += '<div class="lv-chain"><div class="lv-block on"><b>RECORD 8</b>finding + diff + test<br>+ hashes + verdict</div><span class="lv-link on">→</span><div class="lv-block on"><b>SHA-256</b>content hash<br>fd10cbbf…a198</div><span class="lv-link on">→</span><div class="lv-block on"><b>Ed25519</b>signature<br>a8GSIFxm…</div><span class="lv-link on">→</span><div class="lv-block on"><b>CHAIN</b>prev hash<br>b0366701…</div></div><p class="lv-sub" style="margin-top:10px">Canonical JSON. Change one field and the content hash no longer matches.</p>';
    } else if (s.visual === 'anchor') {
      body += '<div class="lv-anchor"><div class="lv-rep signed"><b>cain-mr2-node-1 · atl</b><span>COMMIT</span></div><div class="lv-rep signed"><b>node-2 · lax</b><span>COMMIT</span></div><div class="lv-rep signed"><b>node-3 · mia</b><span>COMMIT</span></div><div class="lv-rep"><b>node-4 · sjc</b><span>—</span></div></div><p class="lv-quorum">QUORUM 3 / 4 · cluster cain-mr-02 · sequence 1493452</p>';
    } else if (s.visual === 'export') {
      body += '<div class="lv-terminal" id="lv-type" data-lines="' + esc(JSON.stringify(['$ unzip -l bundle.zip', '  record-0000.json', '  record-0001.json', '  head.json', '  public_key.json', '  quorum-receipt.json', '  verify_keystone.py', '', '$ grep -n "^import\\|^from" verify_keystone.py', '  import hashlib, json, sys, base64', '  from cryptography... import Ed25519PublicKey', '  # no cain. no keystone. no vendor code.'])) + '"></div>';
    }
    return head + body;
  }

  // ---- typing --------------------------------------------------------------
  var typeTimer = null;
  function typeTerminal() {
    var el = document.getElementById('lv-type');
    if (!el) return;
    var lines;
    try { lines = JSON.parse(el.getAttribute('data-lines')); } catch (e) { lines = []; }
    el.textContent = '';
    var i = 0;
    clearInterval(typeTimer);
    typeTimer = setInterval(function () {
      if (i >= lines.length) { clearInterval(typeTimer); return; }
      var line = lines[i++];
      var span = document.createElement('span');
      span.className = /INVALID|TAMPERED|FAIL/.test(line) ? 'bad' : (/VALID|PASS|ok/.test(line) ? 'good' : '');
      span.textContent = line + '\n';
      el.appendChild(span);
      el.scrollTop = el.scrollHeight;
    }, 380);
  }

  // ---- voice ---------------------------------------------------------------
  var FEMALE = /female|woman|aria|jenny|samantha|zira|heera|kalpana|veena|lia|hiugaai|sinji|yuna|xiaoxiao|xiaoyi|salli|kendra|joanna|matilda|tessa|olivia|ava|allison|susan|kathy|sara|nora|paulina|amelie|google uk english female|google us english/i;
  var ASIAN_EN = /en-(in|sg|hk|my|ph)|hiugaai|sinji|heera|kalpana|veena|xiaoxiao|xiaoyi|yuna/i;
  function loadVoices() {
    if (!('speechSynthesis' in window)) return;
    voices = window.speechSynthesis.getVoices() || [];
  }
  function pickVoice() {
    if (!voices.length) loadVoices();
    var en = voices.filter(function (v) { return /^en(-|_|$)/i.test(v.lang || ''); });
    var pool = en.length ? en : voices;
    var best = pool[0], bestScore = -1;
    pool.forEach(function (v) {
      var n = (v.name || '') + ' ' + (v.voiceURI || '');
      var sc = 0;
      if (ASIAN_EN.test(n)) sc += 6;
      if (FEMALE.test(n)) sc += 4;
      if (v.localService) sc += 1;
      if (sc > bestScore) { bestScore = sc; best = v; }
    });
    return best || null;
  }
  function speak(text) {
    if (!voiceOn || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.rate = rate; u.pitch = 1.04; u.volume = 1;
      var v = pickVoice(); if (v) u.voice = v;
      u.onstart = function () { presenter.classList.add('speaking'); };
      u.onend = function () { presenter.classList.remove('speaking'); };
      u.onerror = function () { presenter.classList.remove('speaking'); };
      window.speechSynthesis.speak(u);
    } catch (e) { /* voice is optional; captions carry the content */ }
  }
  function stopSpeech() {
    presenter.classList.remove('speaking');
    if ('speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch (e) {} }
  }
  if ('speechSynthesis' in window) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }

  // ---- render / timeline ---------------------------------------------------
  function renderScene(i, resume) {
    clearInterval(typeTimer);
    idx = Math.max(0, Math.min(S.length - 1, i));
    var s = S[idx];
    stage.innerHTML = visualHTML(s);
    s.capI = 0;
    caption.textContent = s.cap[0] || s.narration;
    stage.style.animation = 'none';
    void stage.offsetWidth;
    stage.style.animation = 'lvIn .5s ease both';
    if (s.visual === 'receipt' || s.visual === 'export') typeTerminal();
    Array.prototype.forEach.call(chapters.children, function (b, j) {
      b.classList.toggle('on', j === idx);
    });
    if (resume !== false && playing) speak(s.narration);
  }
  function start() {
    if (autoStarted) { play(); return; }
    if (!autoStarted) {
      autoStarted = true;
      startOverlay.classList.add('hide');
      buildChapters();
      playing = true;
      elapsed = 0;
      idx = 0;
      renderScene(0, true);
      tick();
    }
  }
  function tick() {
    clearInterval(tickTimer);
    tickTimer = setInterval(function () {
      if (!playing) return;
      elapsed += 0.2 * rate;
      var s = S[idx];
      var ci = Math.min(s.cap.length - 1, Math.floor((elapsed / s.dur) * s.cap.length));
      if (ci !== s.capI) { s.capI = ci; caption.textContent = s.cap[ci]; }
      if (elapsed >= s.dur) {
        elapsed = 0;
        if (idx >= S.length - 1) { pause(); renderScene(idx, false); return; }
        renderScene(idx + 1, true);
      }
      updateProgress();
    }, 200);
  }
  function globalElapsed() {
    var t = 0;
    for (var i = 0; i < idx; i++) t += S[i].dur;
    return t + Math.min(elapsed, S[idx].dur);
  }
  function updateProgress() {
    var t = globalElapsed();
    timeEl.textContent = fmt(t) + ' / ' + fmt(TOTAL);
    fill.style.width = Math.min(100, (t / TOTAL) * 100) + '%';
  }
  function pause() {
    playing = false;
    toggleBtn.textContent = 'Play';
    stopSpeech();
  }
  function play() {
    if (!autoStarted) { start(); return; }
    playing = true;
    toggleBtn.textContent = 'Pause';
    renderScene(idx, true);
  }
  function buildChapters() {
    chapters.innerHTML = '';
    S.forEach(function (s, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = (i + 1) + '. ' + s.title;
      b.addEventListener('click', function () {
        elapsed = 0; renderScene(i, true); playing = true; toggleBtn.textContent = 'Pause';
      });
      chapters.appendChild(b);
    });
  }

  // ---- controls ------------------------------------------------------------
  startOverlay.addEventListener('click', start);
  toggleBtn.addEventListener('click', function () { playing ? pause() : play(); });
  document.getElementById('lv-restart').addEventListener('click', function () {
    elapsed = 0; renderScene(0, true); playing = true; toggleBtn.textContent = 'Pause';
  });
  voiceBtn.addEventListener('click', function () {
    voiceOn = !voiceOn;
    voiceBtn.classList.toggle('on', voiceOn);
    voiceBtn.textContent = voiceOn ? '🔊 Voice' : '🔇 Voice';
    if (!voiceOn) stopSpeech();
    else if (playing) speak(S[idx].narration);
  });
  captionsBtn.addEventListener('click', function () {
    captionsOn = !captionsOn;
    captionsBtn.classList.toggle('on', captionsOn);
    caption.style.visibility = captionsOn ? 'visible' : 'hidden';
  });
  speedBtn.addEventListener('click', function () {
    rate = rate === 1 ? 1.25 : (rate === 1.25 ? 0.85 : 1);
    speedBtn.textContent = rate + '×';
    if (playing) { stopSpeech(); speak(S[idx].narration); }
  });
  bar.addEventListener('click', function (e) {
    var r = bar.getBoundingClientRect();
    var p = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    var target = p * TOTAL;
    var acc = 0, i = 0;
    for (; i < S.length; i++) { if (target < acc + S[i].dur) break; acc += S[i].dur; }
    i = Math.min(S.length - 1, i);
    idx = i; elapsed = Math.max(0, target - acc);
    renderScene(idx, true); playing = true; toggleBtn.textContent = 'Pause';
  });
  document.getElementById('lv-full').addEventListener('click', function () {
    if (!document.fullscreenElement) { if (root.requestFullscreen) root.requestFullscreen(); }
    else if (document.exitFullscreen) { document.exitFullscreen(); }
  });
  document.addEventListener('keydown', function (e) {
    if (!autoStarted) return;
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.code === 'Space') { e.preventDefault(); playing ? pause() : play(); }
    if (e.code === 'ArrowRight') { elapsed = 0; renderScene(Math.min(S.length - 1, idx + 1), true); }
    if (e.code === 'ArrowLeft') { elapsed = 0; renderScene(Math.max(0, idx - 1), true); }
  });

  // ---- promote the real call to action at the end --------------------------
  var cta = document.getElementById('lv-end-cta');
  if (cta) cta.addEventListener('click', function () { /* anchor handles it */ });

  // ---- autoplay: visuals + captions start; voice attempts once -------------
  updateProgress();
  function auto() {
    start();
    // If the browser blocked speech, the visuals continue and the caption carries
    // the narration. A single tap on the player turns the voice on.
    setTimeout(function () {
      if (voiceOn && 'speechSynthesis' in window && !window.speechSynthesis.speaking && playing) {
        voiceBtn.title = 'Your browser blocked autoplay audio. Tap to start the voice.';
        voiceBtn.textContent = '🔊 Start voice';
      }
    }, 1800);
  }
  function schedule() {
    // On a landing page the player is above the fold and starts at once. On a long
    // homepage it starts when it scrolls into view, so a visitor does not arrive
    // mid-scene. No IntersectionObserver, no problem: fall back to autoplay.
    if (root.getBoundingClientRect().top < window.innerHeight * 1.1) { setTimeout(auto, 400); return; }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); setTimeout(auto, 200); } });
      }, { threshold: 0.2 });
      io.observe(root);
    } else { setTimeout(auto, 400); }
  }
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule);
})();
