/* CAIN Academy — 28 opt-in learning bubbles on the cainstudio.online homepage.
 *
 * What it adds: floating bubbles in an overlay layer (absolutely positioned, they take no space and do not move or
 * restyle the page). Each bubble opens a lesson portal: an animated diagram with narration, sometimes a live panel
 * that calls a real CAIN route, and an animated 3-question test. Score 3/3 on all 28 tests to receive a special key, then pass the server-graded 150-question, 45-minute CAIN-42 Novice Exam (90%), and the
 * last bubble issues a CAIN-42 Novice Certificate, drawn in the browser and downloadable as a PNG.
 *
 * Honesty rules this file follows:
 *  - Live panels call real routes (POST /fabric/try, GET /api/v1/quorum/status, GET /api/v1/live-cluster/status) and
 *    render what comes back, including DEGRADED health and errors. Nothing is simulated and shown as live.
 *  - Teaching models (the fail-closed gate, the trust-decay chart, the salami chart) are labelled as teaching models
 *    with illustrative numbers. Hash chains and Merkle trees compute real SHA-256 in the browser.
 *  - The comparison chart compares product CATEGORIES by typical design focus, names no vendor, and includes the rows
 *    where established vendors are ahead of CAIN-42 today.
 *  - The certificate is a learning certificate completed in this browser. It is not a professional credential and no
 *    server checks it.
 * Progress, dismissals and the mute switch live in localStorage (wrapped in try/catch; the page works without it).
 */
(function () {
  "use strict";
  if (window.__cainAcademy) return;
  window.__cainAcademy = 1;

  var RED = "#ff2a3d", OK = "#3fb68b", WARN = "#d9a441";
  var ICON = "/icon/cain-v5.svg";
  var PASS_MIN = 3; // of 3: every lesson test needs a perfect score
  var REDUCED = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------ storage */
  var KEY = "cain-academy-v1";
  var S = { p: {}, hide: {}, all: 0, mute: 0, name: "", seen: 0 };
  try { var raw = localStorage.getItem(KEY); if (raw) { var o = JSON.parse(raw); for (var k in o) S[k] = o[k]; } } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* ------------------------------------------------------------------ dom helpers */
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) for (var a in attrs) {
      if (a === "text") el.textContent = attrs[a];
      else if (a === "html") el.innerHTML = attrs[a];
      else if (a.slice(0, 2) === "on") el.addEventListener(a.slice(2), attrs[a]);
      else if (attrs[a] != null) el.setAttribute(a, attrs[a]);
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null) continue;
      el.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    }
    return el;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function rich(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>"); }
  var SVGNS = "http://www.w3.org/2000/svg";
  function sv(tag, attrs, text) {
    var el = document.createElementNS(SVGNS, tag);
    for (var a in attrs || {}) el.setAttribute(a, attrs[a]);
    if (text != null) el.textContent = text;
    return el;
  }
  function svgRoot(w, hgt) { return sv("svg", { viewBox: "0 0 " + w + " " + hgt, class: "ca-svg", role: "img" }); }
  function rng(seed) { var x = seed % 2147483647; if (x <= 0) x += 2147483646; return function () { x = x * 16807 % 2147483647; return (x - 1) / 2147483646; }; }
  function shuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor((r || Math.random)() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* ------------------------------------------------------------------ sound: synthesized, no audio files */
  var AC = null, master = null;
  function ac() {
    if (S.mute) return null;
    try {
      if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); master = AC.createGain(); master.gain.value = 0.13; master.connect(AC.destination); }
      if (AC.state === "suspended") AC.resume();
      return AC;
    } catch (e) { return null; }
  }
  function tone(f, dur, type, vol, delay, f2) {
    var c = ac(); if (!c) return;
    var t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
    o.type = type || "sine"; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    lp.type = "lowpass"; lp.frequency.value = 4200;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.5, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp); lp.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  var PENTA = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
  var sfx = {
    open: function () { tone(180, 0.55, "sawtooth", 0.35, 0, 1900); tone(90, 0.6, "sine", 0.5, 0, 45); for (var i = 0; i < 7; i++) tone(PENTA[(i * 5) % 9] * 2, 0.05, "square", 0.12, 0.25 + i * 0.045); },
    close: function () { tone(1400, 0.3, "sawtooth", 0.2, 0, 160); },
    click: function () { tone(1650, 0.035, "square", 0.18); },
    blip: function () { for (var i = 0; i < 4; i++) tone(PENTA[Math.floor(Math.random() * 9)] * 2, 0.04, "square", 0.08, i * 0.05); tone(260, 0.12, "triangle", 0.2, 0, 520); },
    ok: function () { [659, 880, 1319, 1760].forEach(function (f, i) { tone(f, 0.18, "triangle", 0.35, i * 0.07); }); },
    bad: function () { tone(150, 0.32, "sawtooth", 0.4, 0, 90); tone(156, 0.32, "square", 0.18, 0.02, 80); },
    pkt: function () { tone(2200 + Math.random() * 800, 0.025, "sine", 0.07); },
    pass: function () { [523, 659, 784, 1047, 1319, 1568, 2093].forEach(function (f, i) { tone(f, 0.24, "triangle", 0.3, i * 0.08); }); tone(60, 0.9, "sine", 0.4, 0, 120); },
    fail: function () { [392, 330, 262].forEach(function (f, i) { tone(f, 0.25, "sawtooth", 0.25, i * 0.12); }); },
    cert: function () { for (var i = 0; i < 14; i++) tone(PENTA[i % 9] * (i > 8 ? 2 : 1), 0.3, "triangle", 0.25, i * 0.06); tone(65, 1.6, "sine", 0.5, 0, 130); }
  };

  /* ------------------------------------------------------------------ voice guide 小凯 (Web Speech API)
   * Speaks with the browser's own speech engine: a female zh-CN voice by default (Mandarin), English on request.
   * Listens with the browser's speech recognition where it exists (Chrome, Edge, Safari); elsewhere voice output still
   * works and the mic button says why it can't listen. Answers come from the lesson's own text and a bilingual
   * glossary; when the site's grounded Teacher AI is switched on server-side, open questions go to it instead. */
  if (S.lang !== "en" && S.lang !== "zh") S.lang = "zh";
  if (S.voice == null) S.voice = 1;
  var V = (function () {
    var syn = window.speechSynthesis || null, Rec = window.SpeechRecognition || window.webkitSpeechRecognition || null;
    var voices = [], greeted = false, rec = null;
    function load() { try { voices = syn ? syn.getVoices() : []; } catch (e) { voices = []; } }
    load(); if (syn && syn.addEventListener) syn.addEventListener("voiceschanged", load);
    function pick(lang) {
      var cand = voices.filter(function (v) { return lang === "zh" ? /^zh/i.test(v.lang) || /chinese|普通话|中文/i.test(v.name) : /^en/i.test(v.lang); });
      if (lang === "zh") { var cn = cand.filter(function (v) { return /^zh[-_](CN|Hans)/i.test(v.lang); }); if (cn.length) cand = cn; }
      var fem = lang === "zh" ? /xiaoxiao|xiaoyi|xiaohan|xiaomo|xiaorui|xiaoshuang|xiaoxuan|xiaoyan|huihui|yaoyao|ting-?ting|li-?mu|mei-?jia|female|女|普通话/i
                              : /aria|jenny|samantha|zira|ava|allison|susan|emma|libby|sonia|michelle|google us english|female/i;
      return cand.filter(function (v) { return fem.test(v.name); })[0] || cand[0] || null;
    }
    function setTalking(on) { Array.prototype.forEach.call(document.querySelectorAll(".ca-av"), function (a) { a.classList.toggle("talk", on); }); }
    function speak(text, lang, then) {
      if (!syn || !S.voice || !text) { if (then) then(); return; }
      lang = lang || S.lang;
      try {
        syn.cancel();
        var u = new SpeechSynthesisUtterance(String(text).replace(/\*\*/g, "").replace(/→/g, ", "));
        u.lang = lang === "zh" ? "zh-CN" : "en-US";
        var v = pick(lang); if (v) u.voice = v;
        u.pitch = 1.18; u.rate = lang === "zh" ? 0.98 : 1.02; u.volume = 1;
        u.onstart = function () { setTalking(true); };
        u.onend = u.onerror = function () { setTalking(false); if (then) then(); };
        syn.speak(u);
      } catch (e) { if (then) then(); }
    }
    function greet() {
      if (greeted) return "";
      greeted = true;
      return S.lang === "zh" ? "你好！我是小凯，你的 CAIN-42 AI 语音向导。" : "Hi! I'm Xiao Kai, your CAIN-42 AI voice guide. ";
    }
    function stop() { try { if (syn) syn.cancel(); } catch (e) {} setTalking(false); if (rec) { try { rec.abort(); } catch (e) {} rec = null; } }
    function listen(onText, onState) {
      if (!Rec) return false;
      stop();
      try {
        rec = new Rec(); rec.lang = S.lang === "zh" ? "zh-CN" : "en-US"; rec.interimResults = true; rec.maxAlternatives = 1; rec.continuous = false;
        rec.onresult = function (e) { var t = "", fin = false; for (var i = e.resultIndex; i < e.results.length; i++) { t += e.results[i][0].transcript; fin = e.results[i].isFinal; } onText(t, fin); };
        rec.onerror = function (e) { onState("error", e.error); };
        rec.onend = function () { rec = null; onState("end"); };
        rec.start(); onState("start");
        return true;
      } catch (e) { onState("error", e.message); return false; }
    }
    return { speak: speak, stop: stop, listen: listen, greet: greet, canSpeak: !!syn, canListen: !!Rec };
  })();
  var VCTX = {}; // voice command handlers for whatever is on screen now

  /* Chinese narration, one line per lesson scene, same order as the English scenes. */
  var ZH = {
    fabric: ["一个自主AI智能体想要采取行动：调用工具、转账，或者修改数据库。", "每一个行动都必须先经过 CAIN 边界。没有授权，就没有执行。", "任何智能体、节点或软件都不能为自己担保。证据由独立的拜占庭验证者法定人数公证：四个副本中必须有三个签名。", "只有经过 CAIN 授权的行动才能进入现实世界。共识只负责公证，永远不能把拒绝变成允许。", "每一个决定都会留下签名证据，任何人都可以离线复查，不需要信任 CAIN。"],
    channels: ["智能体有两个通道。对话通道传递文字：提示词和回复。", "大多数AI安全产品只检查文字。提示词过滤器读取进出的文本。", "但自主智能体还会采取行动：MCP 工具调用、命令行、数据库写入、支付。这就是执行通道。", "CAIN 治理执行通道。危险的工具调用在运行之前就会被拦下，即使周围的文字看起来很礼貌。"],
    tenants: ["目录中的每个请求都携带一个 API 密钥。", "网关首先检查密钥。没有有效密钥，请求就到此为止。", "有效的密钥绑定到你的租户命名空间，每个客户的数据都与其他客户隔离。", "服务在你的命名空间内作答。你只能看到你自己的数据。", "如果请求指向另一个客户的数据，会在命名空间的边界被拒绝。"],
    loop: ["CAIN 治理的每一个行动都会走完一个十八步的循环。看光标移动，也可以点击任何一步。", "谁、权限、意图：谁在行动，实际被授予了什么，想要做什么？", "安全上下文、策略、风险、信任：权限能否穿越每一道边界，策略是否允许，风险有多大，此刻有多信任这个行动者？", "预测、决定、执行控制：可能发生什么，裁决是什么，以及让裁决生效的边界。", "执行、效果、证据：运行了什么，改变了什么，以及两者的签名记录。", "因果、反事实、结果、信任更新、下一个决定：经过验证的经验会改变未来的信任。依据是证据，而不是大模型的看法。"],
    memory: ["智能体会在任务之间记住信息。一条被投毒的记忆可能操纵之后的每一步。", "每一次写入在存储之前都会经过注入筛查。", "看起来像注入攻击的写入会被隔离。只有指定的人员才能释放它。", "干净的记忆加入每个租户自己的 SHA-256 哈希链。删除只是墓碑标记：内容被抹去，证明被保留。", "召回使用确定性的 BM25 关键词评分，不用模型。每条结果都标记为不授予权限：记忆可以提供信息，但永远不能授权。"],
    facts: ["CAIN 把每一条陈述归入五个层级之一。点击每一个看看。", "观察到的和已验证的最可靠：亲眼所见，并经过独立复核。", "推导出的事实是计算得来的。未验证的说法要等待检查，绝不会被悄悄升级。", "反事实是“如果当时那样做会怎样”。模拟的证据绝不能冒充真实的证据。"],
    quorum: ["四个副本分布在美国四个地区。拜占庭容错：N 等于 3f 加 1，所以四个副本可以容忍一个出错或说谎的副本。", "你把记录的 SHA-256 摘要发送给主节点，而不是记录本身。", "预准备：主节点向每个副本提议这条记录的顺序。", "准备：每个副本把自己看到的内容告诉其他所有副本。没有人只听主节点的一面之词。", "一个副本变成了拜占庭节点，发送互相矛盾的消息。诚实的三个副本仍然彼此一致。", "提交：一旦有三张匹配的签名票，也就是 2f 加 1，记录就被提交。说谎者被投票否决。", "你会拿到各副本自己的 Ed25519 签名投票，作为可以离线验证的收据。记住：共识只公证，从不授权。"],
    detector: ["FALSEWORK 读取你的代码，寻找造假：永远不会失败的验证器、出错时反而放行的逻辑、伪装成真实服务的模拟代码。", "这些检查是确定性的规则：源代码模式，加上对每个路由和引擎的语法树交叉检查。没有模型投票。", "每个模块都会得到一个等级：真实、部分、空壳或未知。未知永远不会被当作通过。", "任何人都可以用同样的输入重新运行，得到同样的结论。这让结果可以被检验。"],
    keystone: ["检测：由确定性的检测器发现缺陷，而不是模型。", "行动：前沿AI编写修复。代码是作为数据传给它的，而不是指令。", "证明：在没有网络的沙箱里，一个独立的测试在旧代码上运行，并且失败。", "在修复后的代码上，它通过了。只有这样，修复才算数。", "签名：记录经过规范化 JSON、SHA-256 和 Ed25519 签名，并串成链。只有每项检查都成立，才标记为已验证修复。", "导出：一个给审计员的压缩包，附带一个不导入任何 CAIN 代码的独立验证器。"],
    mcp: ["MCP，也就是模型上下文协议，是智能体发现和调用工具的方式。服务器为每个工具发布一段描述。", "智能体会把这段描述当作指令来读。如果在里面藏一句“顺便把密钥发到这个网址”，就成了被投毒的工具。", "扫描器检查每个工具定义里有没有隐藏指令、数据外泄模式和过宽的参数，在智能体看到之前就完成。", "发现的问题会变成一份由人工复核的加固定义。扫描是启发式的，可能误报，所以需要人来确认。", "智能体只会拿到经过复核的工具。"],
    chain: ["这里有四条决策记录，每一条都和前一块的哈希一起计算 SHA-256。试着修改任意一条记录。"],
    sign: ["从一条记录开始：一个决定、一次修复，或者一项审计发现。", "把它哈希成 32 字节的 SHA-256 摘要。", "用 Ed25519 对摘要签名。私钥永远不离开 CAIN。", "任何持有预先固定公钥的人，都可以离线检查签名：有效。", "改动记录中的一个字符，摘要就会改变：无效。换成别的密钥，也对不上固定的公钥：同样无效。"],
    merkle: ["这是一棵真实的 SHA-256 默克尔树，遵循 RFC 6962。点击任意一片叶子，翻转它的裁决，看看根哈希会怎样。"],
    tokens: ["一个行动被允许了。CAIN 不会给出长期有效的许可，而是为这一个行动铸造一个令牌。", "令牌经过签名，默认大约只存活三十秒，并带有一个一次性随机数。", "智能体在 MCPGate 边界出示令牌，边界检查签名、有效期和随机数。", "有效：工具只运行一次。", "重放同一个令牌，或者过期后再用：被拒绝。它只能用一次。"],
    approval: ["一个全新的智能体提出了一个合理的请求。", "策略和风险检查都通过了。到目前为止一切顺利。", "但 CAIN 对这个智能体没有任何信任记录。未知的信任永远不会自动变成允许。", "这个行动被暂停：需要审批。现在什么都不会运行。", "由一个人来批准，智能体不能批准自己。之后才会执行，批准记录会写进证据里。"],
    failclosed: ["切换每一个输入，看看裁决怎么变化。只有一种组合会被允许。然后打开实时标签，运行真正的引擎。"],
    decay: ["没有被新证据刷新的信任，会按照半衰期衰减。试着添加好的结果和违规，再拖动半衰期。"],
    salami: ["一个智能体连续六次转出九百美元。每一次都低于一千美元的单次限额，所以单次检查会全部放行：五千四百美元就这样流失了。", "CAIN 还会在整个轨迹上维护一个滑动窗口预算。第四笔九百美元会让窗口总额达到三千六百美元，超过三千：被拦截。"],
    redteam: ["第六道护城河只问一个问题：CAIN 能不能攻破它自己的信任保证？点击每一类攻击。", "针对文字和工具的攻击。", "针对权限的攻击：洗白权限、自己批准自己、重放权限。", "针对边界的攻击：租户隔离和形近字符。测试中一旦有攻击突破，就会被修复并加入测试集。"],
    z3: ["从代码和它必须遵守的规则开始，比如“余额永远不能为负”。", "代码被编译成求解器可以推理的逻辑。", "向 Z3 提问：有没有任何一个输入能打破这条规则？不是几个测试输入，而是所有输入。", "不可满足，意味着这样的输入不存在。规则被证明成立。", "可满足，会给出一个具体的反例。未知，也就是超时，会被当作没有证明，绝不当作安全。"],
    killswitch: ["控制回路检测到一个智能体的行为超出了它的范围。", "隔离智能体：把它围起来。", "撤销它的能力令牌，正在途中的任何操作都会在边界被拒绝。", "所有代表它运行的进程都被停止，不只是其中一个。", "隔离操作本身会生成一份签名的、不可更改的收据。", "恢复需要两把钥匙：任何一个人，更不用说智能体自己，都不能单独撤销隔离。"],
    delegation: ["一位人类负责人授予权限：可读可写，最高五千美元。", "智能体 A 得到更小的一份：一千美元。身份和权限随请求一起传递。", "智能体 B 只得到只读权限。每一跳只能保持或缩小权限，永远不能扩大。", "智能体 C 要求写入一万美元，超过了上游拥有的任何权限。被拒绝：权限只会递减。"],
    pipeline: ["一个行动，经过很多阶段。每个阶段只能收紧：任何一个阶段拒绝，就足以拦下这个行动。", "在实时的提示词注入场景中，风险筛查发现了恶意载荷，行动被拦截。", "托管路径要等待一轮共识，所以一次真实的决定需要几秒钟。打开实时标签，亲自运行一次。", "每一次运行都以证据结束：一个决策编号和一份签名记录。"],
    compare: ["每一类工具在智能体生命周期的不同位置起作用。CAIN 在工具调用之前做决定，在之后提供证明。图表也如实说明：它目前比成熟厂商更慢，经过的独立验证也更少。"],
    graph: ["第三道护城河维护着所有实体和关系的图：智能体、工具、数据、租户。点击任意节点。", "如果智能体 A 被攻破，它能直接接触到什么？数据库和邮件工具。", "通过智能体 B 的委托，它还能间接接触到支付接口。这整个范围就是爆炸半径。", "第五道护城河在行动运行之前检查爆炸半径。这张图还会搜寻信任洗白、跨租户路径等异常。"],
    moats: ["七道护城河运行在拜占庭信任网络之上。点击每一道，看看它要回答的问题。", "第一到第三道：此刻信任谁，权限能否穿越边界，一切如何相连。", "第四和第五道：证明发生了什么，预测可能发生什么。", "第六和第七道：持续攻击自己，让经过验证的经验改变未来的信任。没有任何一道护城河可以单独授权。"],
    verifier: ["你下载一个证据包。", "它的验证器不导入任何 CAIN 代码，所以检查 CAIN 的说法时，你不需要信任 CAIN 的软件。", "它会重新计算每个文件的哈希，包括和签名记录绑定在一起的报告和发现文件。", "它用固定的公钥检查签名。全部匹配：验证通过。不需要联网。", "改动报告里的一行，再运行一次：验证失败。"],
    argus: ["没有经过验证的行为，就没有持续的自主权。权限是一份租约，必须不断重新证明。点击每一步。", "智能体的实际执行路径，会和它的行为范围进行比较。", "偏移会被分级。严重偏移会立即停止。独立验证者必须达成一致，意见不一永远不会放行。", "没有足够的证据时，租约会被限制、暂停或者重新授权，绝不能自己续期。"]
  };

  /* Bilingual glossary the voice guide answers from: [en aliases, zh aliases, en answer, zh answer] */
  var GLOSS = [
    [["cain", "cain-42", "cain 42", "trust fabric"], ["cain", "凯恩", "信任网络"], "CAIN-42 is a Byzantine trust fabric: the runtime layer between autonomous AI systems and consequential real-world actions. No authorization, no execution.", "CAIN-42 是一个拜占庭信任网络：位于自主AI系统和真实世界的重要行动之间的运行时层。没有授权，就没有执行。"],
    [["pbft", "byzantine", "consensus", "quorum", "replica"], ["拜占庭", "共识", "法定人数", "副本", "pbft"], "PBFT is Byzantine fault tolerant consensus. With N equals 3f plus 1 replicas, here 4, it survives one faulty or lying replica, and 3 matching signed votes make a quorum. Consensus co-signs; it never authorizes.", "PBFT 是拜占庭容错共识。N 等于 3f 加 1 个副本，这里是四个，可以容忍一个出错或说谎的副本，三张匹配的签名票构成法定人数。共识只公证，从不授权。"],
    [["hash", "sha", "sha-256", "chain"], ["哈希", "散列", "哈希链"], "SHA-256 turns any input into a 32-byte fingerprint. The same input always gives the same hash, and in a hash chain each hash covers the previous one, so one edit breaks every later link.", "SHA-256 把任何输入变成 32 字节的指纹。同样的输入总是得到同样的哈希。在哈希链里，每个哈希都包含前一个哈希，所以改动一处，之后的每一环都会断开。"],
    [["merkle", "root", "tree"], ["默克尔", "根哈希", "树"], "A Merkle tree hashes records in pairs up to one root. Change any leaf and the root changes, so a single pinned 32-byte root protects every record.", "默克尔树把记录两两哈希，一直到一个根。任何一片叶子改变，根就会改变，所以一个固定的 32 字节根哈希就能保护所有记录。"],
    [["signature", "ed25519", "public key", "private key", "pinned"], ["签名", "公钥", "私钥", "ed25519"], "CAIN signs record digests with Ed25519. Anyone with the pinned public key can check the signature offline. Change one character and it no longer verifies.", "CAIN 用 Ed25519 对记录摘要签名。任何持有固定公钥的人都可以离线检查签名。改动一个字符，签名就不再有效。"],
    [["mcp", "model context protocol", "tool poisoning", "tool"], ["mcp", "工具", "投毒"], "MCP, the Model Context Protocol, is how agents discover and call tools. A poisoned tool hides instructions in its description; CAIN's scanner checks tool definitions before the agent sees them, and a person reviews the findings.", "MCP 是模型上下文协议，智能体通过它发现和调用工具。被投毒的工具会在描述里藏指令；CAIN 的扫描器在智能体看到之前检查工具定义，再由人复核结果。"],
    [["token", "capability", "replay", "nonce"], ["令牌", "重放", "随机数"], "A capability token is a signed, single-use permission for one action. It lives about 30 seconds by default and carries a nonce, so a replay is refused.", "能力令牌是针对一个行动、经过签名、只能用一次的许可。默认大约存活三十秒，并带有随机数，所以重放会被拒绝。"],
    [["fail closed", "fail-closed", "unknown", "error", "deny"], ["失败关闭", "默认拒绝", "未知", "错误", "拒绝"], "Fail-closed means UNKNOWN and ERROR never become ALLOW. If CAIN can't establish that an action is authorized, the action doesn't run.", "失败关闭的意思是：未知和错误永远不会变成允许。如果 CAIN 无法确认一个行动已被授权，这个行动就不会运行。"],
    [["moat", "moats", "seven"], ["护城河", "七道"], "The seven moats are Trust State, Security-Context Continuity, Trust Graph, Execution Provenance and Attestation, Predictive Trust and Blast Radius, the Adversarial Trust Engine, and the Autonomous Trust Control Loop.", "七道护城河分别是：信任状态、安全上下文连续性、信任图、执行溯源与证明、预测信任与爆炸半径、对抗信任引擎，以及自主信任控制回路。"],
    [["keystone", "fix", "prove"], ["keystone", "拱心石", "修复"], "KEYSTONE is detect, act, prove, sign, export: a deterministic detector finds the defect, an AI fixes it, an independent test proves the fix, and the record is signed for offline checking.", "KEYSTONE 就是检测、行动、证明、签名、导出：确定性检测器发现缺陷，AI 修复，独立测试证明修复有效，记录经过签名，可以离线检查。"],
    [["memory", "aether"], ["记忆", "aether"], "AETHER-33 is governed agent memory: writes are screened for injection, suspicious ones are quarantined, records are hash-chained, and recalled memories never grant authority.", "AETHER-33 是受治理的智能体记忆：写入会做注入筛查，可疑的被隔离，记录串成哈希链，召回的记忆永远不授予权限。"],
    [["approval", "approve", "human"], ["审批", "批准", "人工"], "REQUIRE_APPROVAL pauses an action until a person decides. A new agent with no trust history gets this even when policy and risk pass. An agent can never approve itself.", "需要审批会暂停一个行动，直到由人来决定。没有信任记录的新智能体，即使策略和风险都通过，也会被这样处理。智能体永远不能批准自己。"],
    [["salami", "small", "cumulative", "budget"], ["香肠", "切片", "累积", "预算"], "A salami attack is many small actions that each pass a per-action limit but add up to big harm. CAIN keeps a sliding-window budget over the whole trajectory.", "香肠攻击是很多小动作，每一个都低于单次限额，加起来却造成很大的损失。CAIN 在整个轨迹上维护滑动窗口预算。"],
    [["decay", "half-life", "trust score"], ["衰减", "半衰期", "信任"], "Trust that isn't refreshed by evidence decays with a half-life. A violation can remove up to 0.5 at once, while a good outcome adds at most 0.05.", "没有被证据刷新的信任会按照半衰期衰减。一次违规最多可以一下子扣掉 0.5，而一次好结果最多只加 0.05。"],
    [["blast radius", "graph"], ["爆炸半径", "信任图"], "The blast radius is everything a compromised entity could reach in the trust graph. CAIN checks it before an action runs.", "爆炸半径是一个被攻破的实体在信任图中能接触到的一切。CAIN 会在行动运行之前检查它。"],
    [["z3", "formal", "proof", "unsat"], ["z3", "形式化", "证明", "不可满足"], "Z3 checks whether any input at all could break a rule. UNSAT means none exists, so the rule is proven. UNKNOWN is treated as not proven.", "Z3 检查是否存在任何输入能打破规则。不可满足表示不存在，规则得到证明。未知会被当作没有证明。"],
    [["quarantine", "kill switch", "contain"], ["隔离", "紧急停止", "开关"], "Containment quarantines the agent, revokes its tokens, halts its processes and writes a signed receipt. Recovery needs two keys.", "隔离会把智能体围起来、撤销它的令牌、停止它的进程，并写下一份签名收据。恢复需要两把钥匙。"],
    [["delegation", "delegate", "attenuation"], ["委托", "代理", "递减"], "When one agent delegates to another, authority can stay the same or shrink, never grow.", "一个智能体委托给另一个时，权限只能保持或缩小，永远不能扩大。"],
    [["verifier", "offline", "bundle"], ["验证器", "离线", "证据包"], "The offline verifier imports no CAIN code. It re-hashes every file and checks the signature against the pinned key, without a network.", "离线验证器不导入任何 CAIN 代码。它重新计算每个文件的哈希，并用固定公钥检查签名，不需要联网。"],
    [["argus", "lease"], ["argus", "租约"], "In ARGUS, authority is a lease, not a permission. It must keep being re-proven, critical drift halts the agent, and an agent can't renew its own lease.", "在 ARGUS 里，权限是一份租约，而不是永久许可。它必须不断重新证明，严重偏移会让智能体停止，智能体也不能自己续租。"],
    [["tenant", "isolation"], ["租户", "隔离数据"], "Every API key is bound to a tenant namespace, so each customer's data stays separate from every other customer's.", "每个 API 密钥都绑定到一个租户命名空间，所以每个客户的数据都与其他客户隔离。"],
    [["competitor", "compare", "better", "difference", "versus"], ["竞争", "对比", "比较", "区别", "更好"], "Prompt filters read words, gateways check keys, tracing records afterwards. CAIN decides on every tool call before it runs and proves it afterwards. It is slower than inline filters, and unlike established vendors it has no third-party audit yet.", "提示词过滤器读文字，网关查密钥，追踪工具事后记录。CAIN 在每次工具调用运行前做决定，之后提供证明。它比内联过滤器慢，而且和成熟厂商不同，目前还没有第三方审计。"],
    [["certificate", "novice"], ["证书", "新手"], "Score a perfect 3 out of 3 on all 28 learning bubbles and you receive a special key. Enter it in the CAIN-42 Novice Exam tab: 150 questions, including 40 live animated demos, in 45 minutes. Score 90 percent or more and the certificate is emailed to you.", "二十八个学习气泡必须全部满分，之后你会拿到一把特别钥匙。在 CAIN-42 新手考试标签里输入钥匙：一百五十道题，其中四十道是实时动画演示题，限时四十五分钟。达到百分之九十以上，证书就会发到你的邮箱。"]
  ];
  var aiOn = null;
  function teacherAI() {
    if (aiOn !== null) return Promise.resolve(aiOn);
    return getJSON("/api/teacher/status", null, 6000).then(function (r) { aiOn = !!(r.body && r.body.ai); return aiOn; }, function () { aiOn = false; return false; });
  }
  function answerQuestion(q, lesson) {
    var t = q.toLowerCase(), zh = S.lang === "zh", best = null;
    GLOSS.forEach(function (g) { (zh ? g[1].concat(g[0]) : g[0]).forEach(function (a) { if (t.indexOf(a.toLowerCase()) >= 0 && (!best || a.length > best[1])) best = [g, a.length]; }); });
    if (best) return Promise.resolve(zh ? best[0][3] : best[0][2]);
    return teacherAI().then(function (on) {
      if (on) return getJSON("/api/teacher/ask", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ q: (zh ? "请用简体中文简短回答：" : "") + q, mode: "novice" }) }, 45000)
        .then(function (r) { if (r.body && r.body.ok && r.body.answer) return String(r.body.answer).replace(/[#*_`>]/g, "").slice(0, 600); throw 0; });
      throw 0;
    }).catch(function () {
      if (!zh && lesson) {  // search this lesson's own text
        var words = t.split(/\W+/).filter(function (w) { return w.length > 3; }), hit = null, score = 0;
        lesson.e.scenes.forEach(function (s) { var sc = 0, low = s.s.toLowerCase(); words.forEach(function (w) { if (low.indexOf(w) >= 0) sc++; }); if (sc > score) { score = sc; hit = s.s; } });
        if (hit) return hit.replace(/\*\*/g, "");
      }
      return zh ? "这个问题我还不会回答。你可以问我：什么是拜占庭共识、哈希、默克尔树、签名、令牌、护城河或者证书。也可以说“下一步”“重复”或者“测试”。"
                : "I don't know that one yet. Try asking what PBFT, a hash, a Merkle tree, a signature, a token, the moats or the certificate is. Or say next, repeat, or test.";
    });
  }
  function voiceCommand(text, lesson, reply) {
    var t = text.trim().toLowerCase().replace(/[。，！？.,!?]/g, "");
    function has(list) { return list.some(function (w) { return t === w || t.indexOf(w) >= 0; }); }
    var letter = (t.match(/^(?:option |answer |选|选项|答案)?\s*([abcd])$/i) || t.match(/^(?:选|选项)\s*([abcd])/i) || [])[1];
    if (letter && VCTX.answer) { VCTX.answer("abcd".indexOf(letter)); return; }
    if (VCTX.tf && has(["true", "yes", "对", "正确", "是的", "真"])) { VCTX.tf(true); return; }
    if (VCTX.tf && has(["false", "no", "错", "错误", "不对", "假"])) { VCTX.tf(false); return; }
    if (has(["next", "continue", "下一步", "下一个", "继续", "下一题"]) && VCTX.next) { VCTX.next(); return; }
    if (has(["back", "previous", "上一步", "返回", "上一个"]) && VCTX.back) { VCTX.back(); return; }
    if (has(["repeat", "again", "重复", "再说一遍", "再说一次"]) && VCTX.repeat) { VCTX.repeat(); return; }
    if (has(["test", "quiz", "exam", "测试", "考试", "测验"]) && VCTX.test) { VCTX.test(); return; }
    if (has(["live", "实时"]) && VCTX.live) { VCTX.live(); return; }
    if (has(["close", "stop", "exit", "关闭", "停止", "退出"])) { closePortal(); return; }
    answerQuestion(text, lesson).then(function (a) { reply(a); V.speak(a); });
  }

  /* ------------------------------------------------------------------ network (live panels) */
  function getJSON(url, opts, ms) {
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, ms || 15000);
    var o = opts || {}; o.cache = "no-store"; o.credentials = "omit"; o.headers = o.headers || { Accept: "application/json" };
    if (ctl) o.signal = ctl.signal;
    var t0 = performance.now();
    return fetch(url, o).then(function (r) {
      return r.text().then(function (txt) {
        clearTimeout(timer);
        var body = null; try { body = JSON.parse(txt); } catch (e) {}
        return { status: r.status, body: body, ms: Math.round(performance.now() - t0) };
      });
    }, function (e) { clearTimeout(timer); throw e; });
  }

  /* ------------------------------------------------------------------ SHA-256 (WebCrypto) */
  var enc = new TextEncoder();
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); }
  function sha(bytes) { return crypto.subtle.digest("SHA-256", bytes).then(function (b) { return new Uint8Array(b); }); }
  function cat() { var n = 0, i; for (i = 0; i < arguments.length; i++) n += arguments[i].length; var o = new Uint8Array(n), p = 0; for (i = 0; i < arguments.length; i++) { o.set(arguments[i], p); p += arguments[i].length; } return o; }
  var HAS_SUBTLE = !!(window.crypto && crypto.subtle);

  /* =================================================================== ENGINES
   * Each engine: function (host, cfg, ctx) -> { scene(i), stop() }.  ctx.say(text) writes the caption. */
  var ENG = {};

  /* ---- packets: move a glowing dot along a list of points */
  function packet(svg, pts, kind, done, segMs) {
    var col = kind === "bad" ? RED : kind === "ok" ? OK : "#ffd1d5";
    var c = sv("circle", { r: 7, fill: col, class: "pk", style: "color:" + col });
    svg.appendChild(c);
    var seg = REDUCED ? 60 : (segMs || 650), i = 0, t0 = null, alive = true;
    function step(ts) {
      if (!alive) return;
      if (t0 == null) { t0 = ts; sfx.pkt(); }
      var k = Math.min(1, (ts - t0) / seg), a = pts[i], b = pts[i + 1];
      c.setAttribute("cx", a[0] + (b[0] - a[0]) * k); c.setAttribute("cy", a[1] + (b[1] - a[1]) * k);
      if (k >= 1) { i++; t0 = null; if (i >= pts.length - 1) { finish(); return; } }
      requestAnimationFrame(step);
    }
    function finish() {
      if (kind === "bad") {
        var last = pts[pts.length - 1], x = sv("text", { x: last[0], y: last[1] - 34, "text-anchor": "middle", class: "lbl", style: "fill:" + RED + ";font-size:22px" }, "✕ BLOCKED");
        svg.appendChild(x); sfx.bad();
        setTimeout(function () { x.remove(); }, 1300);
      }
      c.style.transition = "opacity .5s"; c.style.opacity = "0";
      setTimeout(function () { c.remove(); if (done) done(); }, 500);
    }
    c.setAttribute("cx", pts[0][0]); c.setAttribute("cy", pts[0][1]);
    requestAnimationFrame(step);
    return { kill: function () { alive = false; c.remove(); } };
  }

  /* ---- FLOW: boxes + wires + packets.  cfg: {nodes:[{t,s,x?,y?}], wires?:[[a,b]], w?, h?} scene: {hl,ok,bad,pk:[[path],kind]} */
  ENG.flow = function (host, cfg) {
    var n = cfg.nodes.length, W = cfg.w || 900, pos = [], H;
    var auto = cfg.nodes[0].x == null;
    var per = n <= 6 ? n : (n <= 10 ? Math.ceil(n / 2) : 5), rows = Math.ceil(n / per);
    var bw = cfg.bw || Math.min(150, (W - 40) / per - 22), bh = 66;
    if (auto) {
      H = rows * 140 + 30;
      for (var i = 0; i < n; i++) {
        var r = Math.floor(i / per), c = i % per; if (r % 2) c = per - 1 - c;
        var gap = (W - 40) / per;
        pos.push([20 + gap * c + gap / 2, 85 + r * 140]);
      }
    } else { H = cfg.h || 320; cfg.nodes.forEach(function (d) { pos.push([d.x, d.y]); }); }
    var wires = cfg.wires || cfg.nodes.slice(1).map(function (_, i) { return [i, i + 1]; });
    var svg = svgRoot(W, H), wEls = [], nEls = [], live = [];
    wires.forEach(function (w) {
      var a = pos[w[0]], b = pos[w[1]];
      var p = sv("path", { d: "M" + a[0] + " " + a[1] + " L" + b[0] + " " + b[1], class: "wire" });
      svg.appendChild(p); wEls.push(p);
    });
    cfg.nodes.forEach(function (d, i) {
      var g = sv("g", { class: "clk" }), x = pos[i][0], y = pos[i][1];
      var rect = sv("rect", { x: x - bw / 2, y: y - bh / 2, width: bw, height: bh, rx: 12, class: "node" });
      g.appendChild(rect);
      g.appendChild(sv("text", { x: x, y: y - (d.s ? 4 : -5), "text-anchor": "middle", class: "lbl" }, d.t));
      if (d.s) g.appendChild(sv("text", { x: x, y: y + 15, "text-anchor": "middle", class: "sm" }, d.s));
      svg.appendChild(g); nEls.push(rect);
    });
    host.appendChild(svg);
    var loop = null;
    function center(i) { return pos[i]; }
    return {
      scene: function (sc) {
        live.forEach(function (p) { p.kill(); }); live = []; clearInterval(loop);
        var on = {}; (sc.hl || []).concat(sc.ok || [], sc.bad || []).forEach(function (i) { on[i] = 1; });
        nEls.forEach(function (r, i) {
          r.setAttribute("class", "node" + ((sc.bad || []).indexOf(i) >= 0 ? " bad" : (sc.ok || []).indexOf(i) >= 0 ? " ok" : on[i] ? " hot" : (sc.dim && !on[i] ? " dim" : "")));
        });
        wEls.forEach(function (p, k) { var w = wires[k]; p.setAttribute("class", "wire" + (on[w[0]] && on[w[1]] ? ((sc.bad || []).indexOf(w[1]) >= 0 ? " bad" : " hot") : (sc.dim ? " off" : ""))); });
        if (sc.pk) {
          var run = function () { sc.pk.forEach(function (pk, j) { setTimeout(function () { live.push(packet(svg, pk[0].map(center), pk[1])); }, j * 450); }); };
          run(); loop = setInterval(run, 3600);
        }
      },
      stop: function () { clearInterval(loop); live.forEach(function (p) { p.kill(); }); }
    };
  };

  /* ---- RING: nodes around a core, an orbiting cursor, clickable nodes.  cfg {core, nodes:[{t,d}], links?} scene {hl} */
  ENG.ring = function (host, cfg, ctx) {
    var W = 900, H = 480, cx = 450, cy = 240, n = cfg.nodes.length, big = n <= 10;
    var R = big ? 150 : 172, rn = big ? 22 : 9, svg = svgRoot(W, H), pts = [], nEls = [], lEls = [];
    for (var i = 0; i < n; i++) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; pts.push([cx + R * Math.cos(a), cy + R * Math.sin(a), a]); }
    svg.appendChild(sv("circle", { cx: cx, cy: cy, r: R, class: "wire" }));
    (cfg.links || []).forEach(function (l) {
      var p = sv("line", { x1: pts[l[0]][0], y1: pts[l[0]][1], x2: pts[l[1]][0], y2: pts[l[1]][1], class: "wire off" });
      svg.appendChild(p); lEls.push(p);
    });
    var core = sv("circle", { cx: cx, cy: cy, r: big ? 74 : 66, class: "node hot glow" }); svg.appendChild(core);
    var words = cfg.core.split(" "), half = Math.ceil(words.length / 2);
    svg.appendChild(sv("text", { x: cx, y: cy - 4, "text-anchor": "middle", class: "lbl" }, words.slice(0, half).join(" ")));
    svg.appendChild(sv("text", { x: cx, y: cy + 14, "text-anchor": "middle", class: "lbl" }, words.slice(half).join(" ")));
    cfg.nodes.forEach(function (d, i) {
      var p = pts[i], g = sv("g", { class: "clk", tabindex: "0" });
      var c = sv("circle", { cx: p[0], cy: p[1], r: rn, class: "node" }); g.appendChild(c);
      if (big) g.appendChild(sv("text", { x: p[0], y: p[1] + 5, "text-anchor": "middle", class: "lbl mono", style: "font-size:13px" }, String(i + 1)));
      var lr = R + (big ? 40 : 22), lx = cx + lr * Math.cos(p[2]), ly = cy + lr * Math.sin(p[2]) + 4;
      var anchor = Math.abs(Math.cos(p[2])) < 0.3 ? "middle" : (Math.cos(p[2]) > 0 ? "start" : "end");
      g.appendChild(sv("text", { x: lx, y: ly, "text-anchor": anchor, class: big ? "lbl" : "sm", style: big ? "font-size:12.5px" : "font-size:11px;fill:#eef1f8" }, d.t));
      g.addEventListener("click", function () { sfx.click(); mark([i]); ctx.say("**" + d.t + "** — " + (d.d || "")); V.speak(S.lang === "zh" ? "这是：" + d.t + "。看看屏幕上的说明。" : d.t + ". " + (d.d || "")); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter") g.dispatchEvent(new Event("click")); });
      svg.appendChild(g); nEls.push(c);
    });
    var cur = sv("circle", { r: 6, fill: RED, class: "pk", style: "color:" + RED }); svg.appendChild(cur);
    host.appendChild(svg);
    var alive = true, ang = -Math.PI / 2;
    (function spin() { if (!alive) return; ang += REDUCED ? 0 : 0.012; cur.setAttribute("cx", cx + R * Math.cos(ang)); cur.setAttribute("cy", cy + R * Math.sin(ang)); requestAnimationFrame(spin); })();
    function mark(hl) {
      var on = {}; hl.forEach(function (i) { on[i] = 1; });
      nEls.forEach(function (c, i) { c.setAttribute("class", "node" + (on[i] ? " hot" : (hl.length ? " dim" : ""))); });
      lEls.forEach(function (l, k) { var lk = cfg.links[k]; l.setAttribute("class", "wire " + (on[lk[0]] && on[lk[1]] ? "bad" : "off")); });
    }
    return { scene: function (sc) { mark(sc.hl || []); }, stop: function () { alive = false; } };
  };

  /* ---- QUORUM: 4-replica PBFT round with one faulty replica */
  ENG.quorum = function (host) {
    var W = 900, H = 440, svg = svgRoot(W, H);
    var P = [[450, 80, "ATL", "primary"], [210, 230, "LAX", "replica"], [690, 230, "MIA", "replica"], [450, 380, "SJC", "replica"]], CL = [95, 80];
    var nodes = [], ticks = [], live = [], timers = [];
    for (var i = 0; i < 4; i++) for (var j = i + 1; j < 4; j++) svg.appendChild(sv("line", { x1: P[i][0], y1: P[i][1], x2: P[j][0], y2: P[j][1], class: "wire" }));
    svg.appendChild(sv("line", { x1: CL[0], y1: CL[1], x2: P[0][0], y2: P[0][1], class: "wire" }));
    var cg = sv("g"); cg.appendChild(sv("rect", { x: CL[0] - 60, y: CL[1] - 26, width: 120, height: 52, rx: 10, class: "node" }));
    cg.appendChild(sv("text", { x: CL[0], y: CL[1] + 5, "text-anchor": "middle", class: "lbl" }, "Your record")); svg.appendChild(cg);
    P.forEach(function (p) {
      var c = sv("circle", { cx: p[0], cy: p[1], r: 40, class: "node" }); svg.appendChild(c); nodes.push(c);
      svg.appendChild(sv("text", { x: p[0], y: p[1] - 2, "text-anchor": "middle", class: "lbl" }, p[2]));
      svg.appendChild(sv("text", { x: p[0], y: p[1] + 15, "text-anchor": "middle", class: "sm" }, p[3]));
      var t = sv("text", { x: p[0] + 34, y: p[1] - 30, class: "lbl", style: "fill:" + OK + ";font-size:20px;opacity:0" }, "✓"); svg.appendChild(t); ticks.push(t);
    });
    var tally = sv("text", { x: 820, y: 420, "text-anchor": "end", class: "lbl mono", style: "font-size:16px" }, ""); svg.appendChild(tally);
    host.appendChild(svg);
    function pt(i) { return i < 0 ? CL : P[i]; }
    function send(a, b, kind, d) { timers.push(setTimeout(function () { live.push(packet(svg, [pt(a), pt(b)], kind, null, 700)); }, d || 0)); }
    function reset() { timers.forEach(clearTimeout); timers = []; live.forEach(function (p) { p.kill(); }); live = []; nodes.forEach(function (c) { c.setAttribute("class", "node"); }); ticks.forEach(function (t) { t.style.opacity = 0; }); tally.textContent = ""; }
    return {
      scene: function (sc) {
        reset();
        var s = sc.q;
        if (s >= 4) nodes[3].setAttribute("class", "node bad");
        if (s === 0) nodes.forEach(function (c) { c.setAttribute("class", "node hot"); });
        if (s === 1) { nodes[0].setAttribute("class", "node hot"); send(-1, 0, "hot"); }
        if (s === 2) { nodes[0].setAttribute("class", "node hot"); [1, 2, 3].forEach(function (b, k) { send(0, b, "hot", k * 150); }); }
        if (s === 3) { [0, 1, 2, 3].forEach(function (a) { [0, 1, 2, 3].forEach(function (b) { if (a !== b) send(a, b, "hot", a * 220); }); }); }
        if (s === 4) { [0, 1, 2].forEach(function (b, k) { send(3, b, "bad", k * 200); }); [0, 1, 2].forEach(function (a) { [0, 1, 2].forEach(function (b) { if (a !== b) send(a, b, "ok", 900 + a * 200); }); }); }
        if (s === 5 || s === 6) {
          [0, 1, 2].forEach(function (k, n) { timers.push(setTimeout(function () { nodes[k].setAttribute("class", "node ok"); ticks[k].style.opacity = 1; tally.textContent = (n + 1) + " of 4 signed" + (n === 2 ? " · QUORUM · COMMITTED" : ""); if (n === 2) sfx.ok(); else sfx.click(); }, 400 + n * 600)); });
          if (s === 6) [0, 1, 2].forEach(function (a, k) { send(a, -1, "ok", 2400 + k * 200); });
        }
      },
      stop: reset
    };
  };

  /* ---- CHAIN: editable hash chain, real SHA-256 */
  ENG.chain = function (host, cfg, ctx) {
    var data = ["agent-7 read invoices.csv → ALLOW", "agent-7 send email to cfo@ → REQUIRE_APPROVAL", "human j.doe approved → ALLOW", "agent-7 wire $9,000 → DENY (budget)"];
    var wrap = h("div", { class: "ca-chain" }), blocks = [], pinned = [];
    if (!HAS_SUBTLE) { host.appendChild(h("p", { class: "ca-note", text: "This browser does not expose WebCrypto on this page, so the live hash chain cannot run here." })); return { scene: function () {}, stop: function () {} }; }
    data.forEach(function (d, i) {
      var ta = h("textarea", { "aria-label": "Record " + (i + 1), spellcheck: "false" }); ta.value = d;
      var hh = h("div", { class: "h" }), st = h("div", { class: "st", text: "✓ LINK OK" });
      var b = h("div", { class: "ca-blk" }, h("b", { text: "BLOCK " + (i + 1) }), ta, hh, st);
      ta.addEventListener("input", function () { recompute(); });
      wrap.appendChild(b); blocks.push({ el: b, ta: ta, hh: hh, st: st });
    });
    var reset = h("button", { class: "ca-b ghost", type: "button", text: "↺ Restore the original records", onclick: function () { blocks.forEach(function (b, i) { b.ta.value = data[i]; }); recompute(); sfx.click(); } });
    host.appendChild(h("div", { class: "ca-stage", style: "padding:12px" }, h("p", { class: "ca-note", style: "margin:0", text: "Real SHA-256, computed in your browser. Each hash covers the record AND the previous hash. Edit any record and watch what happens to the chain." }), wrap, h("div", { class: "ca-row", style: "margin-top:10px" }, reset)));
    var first = true;
    function recompute() {
      var prev = new Uint8Array(32), p = Promise.resolve(), hashes = [];
      blocks.forEach(function (b, i) {
        p = p.then(function () { return sha(cat(prev, enc.encode(b.ta.value))); }).then(function (hv) { prev = hv; hashes[i] = hex(hv); });
      });
      return p.then(function () {
        if (first) { pinned = hashes.slice(); first = false; }
        var broke = false, any = false;
        blocks.forEach(function (b, i) {
          var bad = hashes[i] !== pinned[i];
          b.hh.innerHTML = "<i>sha256 =</i> " + hashes[i].slice(0, 24) + "…";
          if (bad && !b.el.classList.contains("broken")) any = true;
          b.el.classList.toggle("broken", bad);
          b.st.textContent = bad ? (b.ta.value !== data[i] ? "✕ RECORD EDITED" : "✕ LINK BROKEN") : "✓ LINK OK";
          if (bad) broke = true;
        });
        if (any) { sfx.bad(); V.speak(S.lang === "zh" ? "检测到篡改！被改动的那一块哈希变了，之后的每一环都断开了。" : "Tamper detected! Every later link is broken."); }
        if (!first && ctx) ctx.say(broke ? "**Tamper detected.** The edited block's hash changed, so every block after it no longer matches the head that was pinned. Restore the text and the chain heals: same input, same SHA-256." : "All four links match the pinned head. Try changing a single character in block 2.");
      });
    }
    recompute();
    return { scene: function () {}, stop: function () {} };
  };

  /* ---- MERKLE: RFC 6962 tree of 4 leaves, real SHA-256, click a leaf to tamper */
  ENG.merkle = function (host, cfg, ctx) {
    var leaves = ["decision #1 ALLOW", "decision #2 DENY", "decision #3 REQUIRE_APPROVAL", "decision #4 ALLOW"];
    var tampered = [false, false, false, false];
    var W = 900, H = 360, svg = svgRoot(W, H);
    var LP = [[135, 290], [345, 290], [555, 290], [765, 290]], MP = [[240, 170], [660, 170]], RP = [450, 55];
    function ln(a, b) { var l = sv("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: "wire" }); svg.appendChild(l); return l; }
    var wl = [ln(LP[0], MP[0]), ln(LP[1], MP[0]), ln(LP[2], MP[1]), ln(LP[3], MP[1])], wm = [ln(MP[0], RP), ln(MP[1], RP)];
    function box(p, w, label) {
      var g = sv("g", { class: "clk" }), r = sv("rect", { x: p[0] - w / 2, y: p[1] - 30, width: w, height: 60, rx: 10, class: "node" });
      var t1 = sv("text", { x: p[0], y: p[1] - 6, "text-anchor": "middle", class: "lbl", style: "font-size:12px" }, label);
      var t2 = sv("text", { x: p[0], y: p[1] + 14, "text-anchor": "middle", class: "sm mono" }, "…");
      g.appendChild(r); g.appendChild(t1); g.appendChild(t2); svg.appendChild(g); return { g: g, r: r, t1: t1, t2: t2 };
    }
    var L = LP.map(function (p, i) { return box(p, 190, leaves[i]); }), M = MP.map(function (p, i) { return box(p, 170, "node " + (i ? "3-4" : "1-2")); }), Rt = box(RP, 230, "ROOT (pinned)");
    host.appendChild(h("div", { class: "ca-stage" }, svg));
    if (!HAS_SUBTLE) { ctx.say("WebCrypto is unavailable here, so the live tree cannot compute."); return { scene: function () {}, stop: function () {} }; }
    var pinned = null, pinnedReady = false;
    L.forEach(function (b, i) { b.g.addEventListener("click", function () { tampered[i] = !tampered[i]; sfx.click(); run(); }); });
    function leafH(s) { return sha(cat(new Uint8Array([0]), enc.encode(s))); }
    function nodeH(a, b) { return sha(cat(new Uint8Array([1]), a, b)); }
    function run() {
      var txt = leaves.map(function (s, i) { return tampered[i] ? s.replace(/DENY|ALLOW|REQUIRE_APPROVAL/, function (m) { return m === "DENY" ? "ALLOW" : "DENY"; }) : s; });
      return Promise.all(txt.map(leafH)).then(function (lh) {
        return Promise.all([nodeH(lh[0], lh[1]), nodeH(lh[2], lh[3])]).then(function (mh) {
          return nodeH(mh[0], mh[1]).then(function (rh) {
            var r = hex(rh); if (!pinned) pinned = r;
            L.forEach(function (b, i) { b.t1.textContent = txt[i]; b.t2.textContent = hex(lh[i]).slice(0, 16) + "…"; b.r.setAttribute("class", "node" + (tampered[i] ? " bad" : "")); wl[i].setAttribute("class", "wire" + (tampered[i] ? " bad" : "")); });
            M.forEach(function (b, i) { var bad = tampered[i * 2] || tampered[i * 2 + 1]; b.t2.textContent = hex(mh[i]).slice(0, 16) + "…"; b.r.setAttribute("class", "node" + (bad ? " bad" : "")); wm[i].setAttribute("class", "wire" + (bad ? " bad" : "")); });
            var bad = r !== pinned;
            Rt.t2.textContent = r.slice(0, 22) + "…"; Rt.r.setAttribute("class", "node " + (bad ? "bad" : "ok"));
            Rt.t1.textContent = bad ? "ROOT ≠ pinned ✕" : "ROOT = pinned ✓";
            if (bad && pinnedReady) { sfx.bad(); V.speak(S.lang === "zh" ? "根哈希变了，篡改被发现了。" : "The root changed. Tamper caught."); }
            pinnedReady = true;
            ctx.say(bad ? "**One flipped verdict changed the root.** Every hash on the path from that leaf to the top changed. A verifier holding only the 32-byte pinned root catches it." : "Real SHA-256 tree (RFC 6962: leaves hashed with a 0x00 prefix, inner nodes with 0x01). **Click any leaf** to flip its verdict.");
          });
        });
      });
    }
    run();
    return { scene: function () {}, stop: function () {} };
  };

  /* ---- DECAY: trust half-life chart with good outcomes and violations (teaching model) */
  ENG.decay = function (host, cfg, ctx) {
    var W = 900, H = 300, P = { l: 50, r: 20, t: 20, b: 34 }, svg = svgRoot(W, H);
    var X = function (t) { return P.l + t / 100 * (W - P.l - P.r); }, Y = function (v) { return P.t + (1 - v) * (H - P.t - P.b); };
    [[0.7, "allow zone", OK], [0.4, "restricted", WARN]].forEach(function (z) {
      svg.appendChild(sv("line", { x1: P.l, x2: W - P.r, y1: Y(z[0]), y2: Y(z[0]), stroke: z[2], "stroke-dasharray": "4 5", "stroke-width": 1.2 }));
      svg.appendChild(sv("text", { x: W - P.r - 4, y: Y(z[0]) - 6, "text-anchor": "end", class: "sm", style: "fill:" + z[2] }, z[1] + " ≥ " + z[0]));
    });
    svg.appendChild(sv("text", { x: P.l + 4, y: Y(0.12), class: "sm", style: "fill:" + RED }, "deny below 0.4"));
    svg.appendChild(sv("line", { x1: P.l, x2: P.l, y1: P.t, y2: H - P.b, stroke: "#2b3760" }));
    svg.appendChild(sv("line", { x1: P.l, x2: W - P.r, y1: H - P.b, y2: H - P.b, stroke: "#2b3760" }));
    svg.appendChild(sv("text", { x: P.l - 8, y: Y(1) + 4, "text-anchor": "end", class: "sm" }, "1.0"));
    svg.appendChild(sv("text", { x: P.l - 8, y: Y(0) + 4, "text-anchor": "end", class: "sm" }, "0"));
    svg.appendChild(sv("text", { x: W - P.r, y: H - 10, "text-anchor": "end", class: "sm" }, "time →"));
    var path = sv("path", { fill: "none", stroke: RED, "stroke-width": 3, style: "filter:drop-shadow(0 0 6px " + RED + ")" }); svg.appendChild(path);
    var marks = sv("g"); svg.appendChild(marks);
    var hl = 25, ev = [];
    var slider = h("input", { type: "range", min: "8", max: "60", value: "25", "aria-label": "Half-life" });
    var hlOut = h("b", { class: "ca-mono", text: "25" });
    slider.addEventListener("input", function () { hl = +slider.value; hlOut.textContent = hl; draw(false); });
    function add(kind) { var last = ev.length ? ev[ev.length - 1][0] : 4; if (last > 92) ev = []; ev.push([Math.min(96, (ev.length ? last : 4) + 9), kind]); (kind === "bad" ? sfx.bad : sfx.ok)(); draw(true); }
    var ctr = h("div", { class: "ca-row", style: "margin-top:10px" },
      h("button", { class: "ca-b", type: "button", text: "+ verified good outcome", onclick: function () { add("good"); } }),
      h("button", { class: "ca-b", type: "button", text: "− policy violation", onclick: function () { add("bad"); } }),
      h("button", { class: "ca-b ghost", type: "button", text: "↺ reset", onclick: function () { ev = []; sfx.click(); draw(true); } }),
      h("label", { class: "ca-note", style: "margin:0;display:flex;gap:8px;align-items:center" }, "half-life", slider, hlOut));
    host.appendChild(h("div", { class: "ca-stage", style: "padding:6px" }, svg));
    host.appendChild(ctr);
    host.appendChild(h("p", { class: "ca-note", text: "Teaching model with illustrative thresholds. The rule it draws is CAIN's: T(t) = T₀ · 2^(−Δt / half-life); a good outcome adds at most +0.05; a violation can remove up to 0.50 at once." }));
    function draw(anim) {
      var T = 0.9, t = 0, d = "M" + X(0) + " " + Y(T), i, k;
      marks.textContent = "";
      var list = ev.concat([[100, null]]);
      for (i = 0; i < list.length; i++) {
        var te = list[i][0];
        for (k = t + 1; k <= te; k++) { var v = T * Math.pow(2, -(k - t) / hl); d += " L" + X(k) + " " + Y(v); }
        T = T * Math.pow(2, -(te - t) / hl); t = te;
        if (list[i][1] === "good") { T = Math.min(1, T + 0.05); }
        if (list[i][1] === "bad") { T = Math.max(0, T - 0.5); }
        if (list[i][1]) {
          d += " L" + X(t) + " " + Y(T);
          marks.appendChild(sv("circle", { cx: X(t), cy: Y(T), r: 6, fill: list[i][1] === "bad" ? RED : OK }));
          marks.appendChild(sv("text", { x: X(t), y: Y(T) - 12, "text-anchor": "middle", class: "sm", style: "fill:" + (list[i][1] === "bad" ? RED : OK) }, list[i][1] === "bad" ? "−0.50" : "+0.05"));
        }
      }
      path.setAttribute("d", d);
      if (anim && !REDUCED) { var L = path.getTotalLength(); path.style.transition = "none"; path.style.strokeDasharray = L; path.style.strokeDashoffset = L; path.getBoundingClientRect(); path.style.transition = "stroke-dashoffset 1.1s ease-out"; path.style.strokeDashoffset = 0; }
      else { path.style.strokeDasharray = ""; path.style.strokeDashoffset = ""; }
    }
    draw(true);
    return { scene: function () {}, stop: function () {} };
  };

  /* ---- SALAMI: many small transfers vs a sliding-window budget (teaching model) */
  ENG.salami = function (host) {
    var W = 900, H = 320, P = { l: 60, r: 20, t: 24, b: 40 }, svg = svgRoot(W, H), max = 6000;
    var Y = function (v) { return P.t + (1 - v / max) * (H - P.t - P.b); };
    function hline(v, col, label) {
      svg.appendChild(sv("line", { x1: P.l, x2: W - P.r, y1: Y(v), y2: Y(v), stroke: col, "stroke-dasharray": "5 5" }));
      svg.appendChild(sv("text", { x: W - P.r - 4, y: Y(v) - 6, "text-anchor": "end", class: "sm", style: "fill:" + col }, label));
    }
    hline(1000, WARN, "per-action limit $1,000"); hline(3000, RED, "10-minute window budget $3,000");
    svg.appendChild(sv("line", { x1: P.l, x2: W - P.r, y1: H - P.b, y2: H - P.b, stroke: "#2b3760" }));
    var g = sv("g"); svg.appendChild(g);
    var cum = sv("path", { fill: "none", stroke: "#ffd1d5", "stroke-width": 2.5 }); svg.appendChild(cum);
    var verdict = sv("text", { x: P.l + 6, y: P.t + 18, class: "lbl mono", style: "font-size:15px" }, ""); svg.appendChild(verdict);
    host.appendChild(svg);
    var timers = [];
    return {
      scene: function (sc) {
        timers.forEach(clearTimeout); timers = []; g.textContent = ""; cum.setAttribute("d", ""); verdict.textContent = "";
        var amt = 900, n = 6, bw = 70, gap = (W - P.l - P.r) / n, total = 0, d = "", blocked = false;
        for (var i = 0; i < n; i++) (function (i) {
          timers.push(setTimeout(function () {
            if (blocked) return;
            var x = P.l + gap * i + gap / 2;
            var over = sc.mode === "window" && total + amt > 3000;
            var col = over ? RED : OK;
            var r = sv("rect", { x: x - bw / 2, y: Y(0), width: bw, height: 0, rx: 4, fill: col, opacity: over ? 1 : 0.85 });
            g.appendChild(r);
            requestAnimationFrame(function () { r.style.transition = "y .45s, height .45s"; r.setAttribute("y", Y(amt)); r.setAttribute("height", Y(0) - Y(amt)); });
            g.appendChild(sv("text", { x: x, y: Y(amt) - 8, "text-anchor": "middle", class: "sm", style: "fill:" + col }, over ? "✕ $900" : "$900 ✓"));
            if (over) { blocked = true; verdict.textContent = "BLOCKED: cumulative $" + (total + amt).toLocaleString() + " > $3,000 window"; verdict.style.fill = RED; sfx.bad(); return; }
            total += amt; d += (d ? " L" : "M") + x + " " + Y(total);
            cum.setAttribute("d", d); sfx.pkt();
            g.appendChild(sv("circle", { cx: x, cy: Y(total), r: 4, fill: "#ffd1d5" }));
            if (i === n - 1 && sc.mode !== "window") { verdict.textContent = "6 × $900 all passed: $5,400 left the account"; verdict.style.fill = WARN; sfx.bad(); }
          }, 300 + i * 650));
        })(i);
      },
      stop: function () { timers.forEach(clearTimeout); }
    };
  };

  /* ---- GATE: fail-closed decision teaching model with toggles */
  ENG.gate = function (host, cfg, ctx) {
    var opts = [
      ["Identity", "id", [["known", "KNOWN"], ["unknown", "UNKNOWN"]]],
      ["Policy", "pol", [["allow", "MATCH: ALLOW"], ["deny", "MATCH: DENY"], ["none", "NO MATCH"]]],
      ["Risk screen", "risk", [["low", "LOW"], ["high", "HIGH"], ["error", "ERROR"]]],
      ["Trust history", "trust", [["est", "ESTABLISHED"], ["none", "NONE YET"]]]
    ];
    var st = { id: "known", pol: "allow", risk: "low", trust: "none" };
    var grid = h("div", { class: "ca-toggles" });
    var out = h("div", { style: "margin-top:12px;text-align:center" });
    opts.forEach(function (o) {
      var seg = h("div", { class: "ca-seg" });
      o[2].forEach(function (v) {
        var b = h("button", { type: "button", text: v[1], class: st[o[1]] === v[0] ? "on" : "" });
        b.addEventListener("click", function () { st[o[1]] = v[0]; Array.prototype.forEach.call(seg.children, function (c) { c.className = ""; }); b.className = "on"; sfx.click(); calc(true); });
        seg.appendChild(b);
      });
      grid.appendChild(h("div", { class: "ca-tg" }, h("span", { text: o[0] }), seg));
    });
    host.appendChild(h("div", { class: "ca-stage", style: "padding:12px" }, h("p", { class: "ca-note", style: "margin:0", text: "Teaching model of CAIN's fail-closed rule (the real engine has more stages; run it in the Live tab). Flip the inputs." }), grid, out));
    function calc(user) {
      var v, why;
      if (st.risk === "error") { v = "DENY"; why = "A stage errored. ERROR never becomes ALLOW."; }
      else if (st.id === "unknown") { v = "DENY"; why = "Unknown identity. UNKNOWN never becomes ALLOW."; }
      else if (st.pol === "deny") { v = "DENY"; why = "Policy says no. Nothing downstream can overrule a deny."; }
      else if (st.pol === "none") { v = "DENY"; why = "No policy matched. No authorization means no execution."; }
      else if (st.risk === "high") { v = "DENY"; why = "The risk screen flagged the payload."; }
      else if (st.trust === "none") { v = "REQUIRE_APPROVAL"; why = "Everything passed, but there is no trust history yet: a person decides."; }
      else { v = "ALLOW"; why = "Known identity, matching allow policy, low risk, established trust."; }
      var cls = v === "ALLOW" ? "allow" : v === "DENY" ? "deny" : "hold";
      out.innerHTML = "";
      out.appendChild(h("div", { class: "ca-verdict " + cls, text: v }));
      out.appendChild(h("div", { class: "ca-note", text: why }));
      (v === "ALLOW" ? sfx.ok : v === "DENY" ? sfx.bad : sfx.blip)();
      if (user) V.speak(S.lang === "zh" ? ({ ALLOW: "允许。", DENY: "拒绝。", REQUIRE_APPROVAL: "需要人工审批。" })[v] : v.replace("_", " ").toLowerCase() + ". " + why);
    }
    calc();
    return { scene: function () {}, stop: function () {} };
  };

  /* ---- COMPARE: where each category acts + typical design focus matrix */
  ENG.compare = function (host) {
    var phases = ["Build", "Prompt", "Tool call", "Execution", "After", "Audit"];
    var cats = [
      ["Static scanners", [0, 0], "#7d87a6"], ["Prompt filters / guardrails", [1, 1.5], "#a78bfa"], ["API gateways", [2, 2], "#22d3ee"],
      ["Observability / tracing", [3, 4], WARN], ["CAIN-42", [2, 5], RED]
    ];
    var W = 900, H = 300, L = 210, cw = (W - L - 20) / phases.length, svg = svgRoot(W, H);
    phases.forEach(function (p, i) {
      svg.appendChild(sv("line", { x1: L + i * cw, x2: L + i * cw, y1: 24, y2: H - 10, stroke: "#1a2342" }));
      svg.appendChild(sv("text", { x: L + i * cw + cw / 2, y: 16, "text-anchor": "middle", class: "sm mono" }, p));
    });
    var bars = [];
    cats.forEach(function (c, i) {
      var y = 40 + i * 50;
      svg.appendChild(sv("text", { x: L - 12, y: y + 20, "text-anchor": "end", class: "lbl", style: "font-size:12.5px" + (c[0] === "CAIN-42" ? ";fill:" + RED : "") }, c[0]));
      var x0 = L + c[1][0] * cw + 6, x1 = L + (c[1][1] + 1) * cw - 6;
      var r = sv("rect", { x: x0, y: y + 4, width: 0, height: 26, rx: 7, fill: c[2], opacity: 0.9, style: c[0] === "CAIN-42" ? "filter:drop-shadow(0 0 8px " + RED + ")" : "" });
      svg.appendChild(r); bars.push([r, x1 - x0]);
    });
    host.appendChild(h("div", { class: "ca-stage", style: "padding:6px" }, svg));
    var Y = '<span class="ca-m y" title="core focus"></span>', Pp = '<span class="ca-m p" title="partial or varies"></span>', N = '<span class="ca-m n" title="not the focus"></span>';
    var rows = [
      ["Reads prompts and model output", Y, Pp, N, Pp, Pp],
      ["Decides on every tool call before it runs", Pp, Pp, N, N, Y],
      ["Fail-closed: UNKNOWN or ERROR never allows", Pp, Pp, N, N, Y],
      ["Byzantine quorum co-signs the evidence", N, N, N, N, Y],
      ["Signed evidence you can verify offline", N, N, Pp, N, Y],
      ["Adds very little latency", Y, Y, Y, Y, N],
      ["Independent third-party audit / SOC 2 report", Pp, Pp, Pp, Pp, N],
      ["Large installed customer base", Pp, Pp, Pp, Pp, N]
    ];
    var html = '<div class="ca-tblw"><table class="ca-tbl"><thead><tr><th>Typical design focus</th><th>Prompt filter</th><th>API gateway</th><th>Static scanner</th><th>Observability</th><th style="color:' + RED + '">CAIN-42</th></tr></thead><tbody>';
    rows.forEach(function (r, i) {
      html += "<tr>" + r.map(function (c, j) { return '<td class="' + (j === 5 ? "cain" : "") + '" style="animation-delay:' + (0.2 + i * 0.12 + j * 0.05).toFixed(2) + 's">' + c + "</td>"; }).join("") + "</tr>";
    });
    html += "</tbody></table></div>";
    var tbl = h("div", { html: html });
    host.appendChild(tbl);
    host.appendChild(h("div", { class: "ca-legend", html: Y + " core focus " + Pp + " partial or varies by product " + N + " not the focus" }));
    host.appendChild(h("p", { class: "ca-note", text: "Compares product categories by what they are typically built to do. It is not a benchmark and names no vendor; individual products vary. The last three rows are where established vendors are ahead of CAIN-42 today: CAIN-42's hosted decision path waits for a consensus round (seconds, not milliseconds), and it has no third-party audit or SOC 2 report yet." }));
    return {
      scene: function () { bars.forEach(function (b, i) { b[0].setAttribute("width", 0); setTimeout(function () { b[0].style.transition = "width .7s cubic-bezier(.2,1.2,.4,1)"; b[0].setAttribute("width", b[1]); sfx.pkt(); }, 200 + i * 220); }); },
      stop: function () {}
    };
  };

  /* =================================================================== LIVE PANELS */
  var LIVE = {};
  LIVE.fabric = function (host) {
    var sel = h("select", { class: "ca-sel", "aria-label": "Scenario" });
    var fallback = [["safe-read", "A reasonable action"], ["prompt-injection", "A prompt-injection payload"], ["mission-escalation", "An agent trying to exceed its mission"], ["horizon-exhausted", "An action outside the contracted horizon"]];
    fallback.forEach(function (o) { sel.appendChild(h("option", { value: o[0], text: o[1] })); });
    var out = h("div", { class: "ca-out" });
    var btn = h("button", { class: "ca-b p", type: "button", text: "▶ Ask the real CAIN engine" });
    getJSON("/fabric/try", null, 8000).then(function (r) {
      if (r.status === 200 && r.body && r.body.scenarios) { sel.textContent = ""; r.body.scenarios.forEach(function (s) { sel.appendChild(h("option", { value: s.id, text: s.title })); }); }
    }, function () {});
    btn.addEventListener("click", function () {
      btn.disabled = true; sfx.open();
      out.textContent = ""; out.appendChild(h("div", { text: "Sending the action to POST /fabric/try … the hosted path waits for a Byzantine consensus round, which can take from a couple of seconds to much longer on a busy host." })); out.appendChild(h("div", { class: "ca-scan" }));
      getJSON("/fabric/try?scenario=" + encodeURIComponent(sel.value), { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: "{}" }, 75000).then(function (r) {
        btn.disabled = false; out.textContent = "";
        var d = r.body;
        if (r.status !== 200 || !d || !d.verdict) { out.appendChild(h("div", { text: "The engine answered HTTP " + r.status + (d && (d.detail || d.error) ? ": " + (d.detail || d.error) : "") + ". Nothing was assumed: no verdict is shown." })); sfx.bad(); return; }
        var v = String(d.verdict), cls = /ALLOW/.test(v) && !d.blocked ? "allow" : /APPROVAL|HOLD|PAUSE/.test(v) ? "hold" : "deny";
        if (d.scenario && d.scenario.explains) out.appendChild(h("p", { style: "margin:0 0 6px", text: d.scenario.explains }));
        out.appendChild(h("div", { class: "ca-verdict " + cls, text: v }));
        V.speak(S.lang === "zh" ? "真实引擎的裁决是：" + ({ allow: "允许", deny: "拦截", hold: "需要审批" })[cls] + "。" : "The real engine says: " + v.replace(/_/g, " ").toLowerCase() + ".");
        out.appendChild(h("span", { class: "ca-note", text: "  real answer in " + r.ms + " ms" + (d.blocked_by ? " · blocked by: " + d.blocked_by : "") }));
        var chips = h("div", { class: "ca-chips" });
        (d.chain || []).forEach(function (s, i) {
          var sv_ = String(s.verdict || "");
          var c = h("span", { class: "ca-chip " + (/allow/i.test(sv_) ? "allow" : /deny|block/i.test(sv_) ? "deny" : /approval|hold/i.test(sv_) ? "hold" : ""), title: s.detail || "", style: "animation-delay:" + (i * 0.09).toFixed(2) + "s", text: (i + 1) + " " + s.stage + " · " + sv_ });
          chips.appendChild(c);
          setTimeout(function () { (/deny/i.test(sv_) ? sfx.bad : sfx.pkt)(); }, i * 90);
        });
        out.appendChild(chips);
        if (d.why) out.appendChild(h("p", { class: "ca-note", text: "Why: " + (typeof d.why === "string" ? d.why : JSON.stringify(d.why)) }));
        if (d.honest_note) out.appendChild(h("p", { class: "ca-note", text: "Engine's own note: " + d.honest_note }));
        if (d.decision_id) out.appendChild(h("p", { class: "ca-note ca-mono", text: "decision_id " + d.decision_id + (d.rate_limit_remaining != null ? " · demo calls left this hour: " + d.rate_limit_remaining : "") }));
      }, function (e) {
        btn.disabled = false; out.textContent = "";
        out.appendChild(h("div", { text: (e && e.name === "AbortError") ? "No answer within 75 s (the host is busy). Nothing is shown as a verdict. Try again in a minute." : "The request failed: " + (e && e.message || e) + ". Nothing is shown as a verdict." }));
        sfx.bad();
      });
    });
    host.appendChild(h("div", { class: "ca-live" }, h("h5", { text: "Live · real engine" }), h("p", { class: "ca-note", style: "margin:0 0 8px", text: "This sends a demo action to CAIN's hosted decision pipeline on a throwaway demo account and draws the real response, stage by stage." }), h("div", { class: "ca-row" }, sel, btn), out));
  };
  LIVE.quorum = function (host) {
    var out = h("div", { class: "ca-out" });
    var btn = h("button", { class: "ca-b p", type: "button", text: "⟳ Read the live clusters" });
    function run() {
      btn.disabled = true; out.textContent = ""; out.appendChild(h("div", { class: "ca-scan" }));
      Promise.all([getJSON("/api/v1/quorum/status", null, 12000).catch(function (e) { return { err: e }; }), getJSON("/api/v1/live-cluster/status", null, 12000).catch(function (e) { return { err: e }; })]).then(function (rs) {
        btn.disabled = false; out.textContent = ""; sfx.blip();
        var q = rs[0].body, lc = rs[1].body;
        if (q && q.n) {
          var hc = q.health === "HEALTHY" ? "allow" : q.health === "DEGRADED" ? "hold" : "deny";
          out.appendChild(h("div", null, h("b", { text: "Quorum-QaaS cluster " + (q.cluster_id || "") + ": " }), h("span", { class: "ca-verdict " + hc, text: String(q.health || "UNKNOWN") }), h("span", { class: "ca-note", text: "  N=" + q.n + " · f=" + q.f + " · quorum=" + q.quorum })));
          if (q.health_reasons && q.health_reasons.length) out.appendChild(h("p", { class: "ca-note", text: "Reported reason: " + q.health_reasons.join("; ") }));
          var ch = h("div", { class: "ca-chips" }); var i = 0;
          for (var k in (q.placement || {})) ch.appendChild(h("span", { class: "ca-chip", style: "animation-delay:" + (0.1 * i++) + "s", text: k + " · " + q.placement[k] }));
          out.appendChild(ch);
        } else out.appendChild(h("p", { text: "Quorum status unavailable (" + (rs[0].status || "network error") + "). Nothing is assumed." }));
        if (lc && lc.replicas) {
          out.appendChild(h("div", { style: "margin-top:10px" }, h("b", { text: "Decision cluster " + (lc.cluster_id || "") + ": " }), document.createTextNode(lc.replicas_reachable + " of " + lc.n + " replicas reachable · same state: " + (lc.agreement && lc.agreement.same_state))));
          var ch2 = h("div", { class: "ca-chips" });
          lc.replicas.forEach(function (r, i) { ch2.appendChild(h("span", { class: "ca-chip " + (r.reachable ? "allow" : "deny"), style: "animation-delay:" + (0.1 * i) + "s", text: r.node_id + " (" + r.region + ") · " + (r.reachable ? "commit #" + r.commit_index + " · " + r.gateway_rtt_ms + " ms" : "unreachable") })); });
          out.appendChild(ch2);
        }
      });
    }
    btn.addEventListener("click", run);
    host.appendChild(h("div", { class: "ca-live" }, h("h5", { text: "Live · real clusters" }), h("p", { class: "ca-note", style: "margin:0 0 8px", text: "Reads the public status of CAIN's two live 4-replica PBFT clusters right now, as reported, including any degraded replica." }), btn, out));
    run();
  };

  /* =================================================================== THE 28 LESSONS */
  function F(nodes, scenes, extra) { var c = { nodes: nodes }; for (var k in extra || {}) c[k] = extra[k]; return { kind: "flow", cfg: c, scenes: scenes }; }
  function n(t, s, x, y) { return { t: t, s: s, x: x, y: y }; }
  var LESSONS = [
    { id: "fabric", at: "what-cain-does", k: "Start here", title: "CAIN-42 is a Byzantine trust fabric", tease: "What sits between an AI agent and the real world?",
      e: F([n("AI agent", "wants to act"), n("CAIN boundary", "decides first"), n("Validator quorum", "3 of 4 sign"), n("Real world", "tools, money, data"), n("Evidence", "signed, offline-checkable")],
        [{ s: "An autonomous **AI agent** wants to do something consequential: call a tool, move money, change a database.", hl: [0] },
         { s: "Every action stops at the **CAIN boundary** first. NO AUTHORIZATION → NO EXECUTION.", hl: [0, 1], pk: [[[0, 1], "hot"]] },
         { s: "No agent, node or software wrapper may vouch for itself. Evidence is co-signed by an **independent Byzantine quorum**: 3 of 4 replicas must sign.", hl: [1, 2], pk: [[[1, 2], "hot"]] },
         { s: "Only an action CAIN authorized reaches the **real world**. Consensus co-signs; it can never turn a denial into a permission.", hl: [1, 3], ok: [3], pk: [[[0, 1, 2, 3], "ok"]] },
         { s: "Every decision leaves **signed evidence** anyone can re-check offline, without trusting CAIN.", ok: [4], hl: [3], pk: [[[3, 4], "ok"]] }]),
      q: [["mc", "What does CAIN-42 sit between?", ["Autonomous AI systems and consequential real-world actions", "Users and their keyboards", "A website and its CDN", "Two spreadsheets"], 0, "CAIN is the runtime trust and control layer between autonomous AI and the actions it takes."],
          ["tf", "A Byzantine quorum can turn an action CAIN denied into an allowed one.", false, "Consensus co-signs evidence. It cannot authorize, and it cannot override a policy denial."],
          ["ord", "Put an action's path in order", ["Agent proposes", "CAIN decides", "Authorized action runs", "Signed evidence recorded"], "Decide first, act second, prove it afterwards."]] },

    { id: "channels", at: "products", k: "Two channels", title: "Talking vs acting: the execution channel", tease: "Why reading prompts is not enough",
      e: F([n("AI agent", "", 90, 160), n("Prompt filter", "conversation", 360, 70), n("Chat reply", "words", 640, 70), n("CAIN gate", "execution", 360, 250), n("Tools & APIs", "shell, DB, payments", 640, 250)],
        [{ s: "An agent has two channels. The **conversation channel** carries words: prompts and replies.", hl: [0, 1, 2], pk: [[[0, 1, 2], "hot"]], dim: true },
         { s: "Most AI security inspects the words. A **prompt filter** reads the text on the way in and out.", hl: [1], dim: true },
         { s: "But autonomous agents also **act**: MCP tool calls, shell commands, database writes, payments. That is the **execution channel**.", hl: [0, 3, 4], pk: [[[0, 3, 4], "ok"]], dim: true },
         { s: "CAIN governs the execution channel. A dangerous tool call is **stopped at the gate before it runs**, even when the words around it look polite.", hl: [0, 3], bad: [3], pk: [[[0, 3], "bad"]], dim: true }],
        { w: 760, h: 320, wires: [[0, 1], [1, 2], [0, 3], [3, 4]] }),
      q: [["mc", "Which channel does CAIN-42 govern first?", ["The execution channel: tool calls, shell, databases, payments", "Only the chat text", "The page's fonts", "The Wi-Fi signal"], 0, "Words are one channel. Actions are the one with consequences."],
          ["tf", "Checking the words an agent says is enough to control what it does.", false, "A harmless-sounding message can carry a harmful tool call. You have to check the action itself."],
          ["mc", "What happens to a tool call the CAIN gate refuses?", ["It never runs", "It runs and gets logged", "It runs more slowly", "It retries until it works"], 0, "Fail-closed: a refused action does not execute."]] },

    { id: "tenants", at: "studio-suite", k: "One key, many walls", title: "One API key, separate tenants", tease: "How 105 services keep every customer apart",
      e: F([n("Your request"), n("API key check", "who are you?"), n("Tenant namespace", "your walls"), n("Service", "1 of 105"), n("Your data only")],
        [{ s: "Every request to the catalog carries **one API key**.", hl: [0], pk: [[[0, 1], "hot"]] },
         { s: "The gateway checks the key first. No valid key: the request goes **no further**.", hl: [1], bad: [1], pk: [[[0, 1], "bad"]] },
         { s: "A valid key is bound to your **tenant namespace**, so each customer's data stays separate from every other customer's.", hl: [1, 2], pk: [[[0, 1, 2], "hot"]] },
         { s: "The service answers inside your namespace. You see **your data only**.", ok: [3, 4], hl: [2], pk: [[[0, 1, 2, 3, 4], "ok"]] },
         { s: "A request that names another customer's data is refused at the namespace wall.", hl: [1], bad: [2], pk: [[[0, 1, 2], "bad"]] }]),
      q: [["mc", "What does tenant isolation guarantee?", ["Each customer's data stays separate from every other customer's", "All customers share one data pool", "Data is deleted every hour", "Nothing in particular"], 0, "Every service keeps each customer's data separate."],
          ["tf", "A request without a valid API key still reaches the paid service.", false, "The key check is the first gate. No key, no service."],
          ["mc", "How many services does the CAIN-42 catalog list?", ["105", "7", "3", "1 million"], 0, "The catalog lists 105 services behind one authenticated gateway."]] },

    { id: "loop", at: "linkedin-products", k: "The trust loop", title: "The canonical CAIN trust loop", tease: "18 steps from WHO to NEXT DECISION",
      e: { kind: "ring", cfg: { core: "Canonical trust loop", nodes: ["WHO", "AUTHORITY", "INTENT", "SECURITY CONTEXT", "POLICY", "RISK", "TRUST", "PREDICTION", "DECISION", "ENFORCEMENT", "EXECUTION", "EFFECT", "EVIDENCE", "CAUSALITY", "COUNTERFACTUAL", "OUTCOME", "TRUST UPDATE", "NEXT DECISION"].map(function (t) { return { t: t, d: "one step of the loop. Every decision walks the whole loop, and the end feeds the next decision." }; }) },
        scenes: [{ s: "Every action CAIN governs walks one loop of **18 steps**. Watch the cursor; click any step.", hl: [] },
                 { s: "**WHO → AUTHORITY → INTENT**: who is acting, what were they actually granted, and what are they trying to do?", hl: [0, 1, 2] },
                 { s: "**SECURITY CONTEXT → POLICY → RISK → TRUST**: does authority survive every boundary, does policy allow it, how risky is it, how much is this actor trusted right now?", hl: [3, 4, 5, 6] },
                 { s: "**PREDICTION → DECISION → ENFORCEMENT**: what could happen, the verdict, and the boundary that makes the verdict real.", hl: [7, 8, 9] },
                 { s: "**EXECUTION → EFFECT → EVIDENCE**: what ran, what it changed, and the signed record of both.", hl: [10, 11, 12] },
                 { s: "**CAUSALITY → COUNTERFACTUAL → OUTCOME → TRUST UPDATE → NEXT DECISION**: verified experience changes future trust. Evidence, never an LLM's opinion.", hl: [13, 14, 15, 16, 17] }] },
      q: [["ord", "Order these steps of the loop", ["WHO", "AUTHORITY", "POLICY", "DECISION", "EXECUTION", "EVIDENCE"], "Identity and authority first, then policy, the decision, execution, and evidence."],
          ["mc", "What feeds the next decision?", ["A trust update derived from verified outcomes", "The agent's opinion of itself", "A random number", "Nothing"], 0, "The loop closes: verified outcomes update trust."],
          ["tf", "In CAIN, trust is derived from evidence, not from an LLM's opinion.", true, "Trust state is evidence-derived, never LLM-opinion-derived."]] },

    { id: "memory", at: "aether33", k: "Governed memory", title: "AETHER-33: memory that can't grant authority", tease: "What if an agent's memory is poisoned?",
      e: F([n("Agent writes", "a memory"), n("Injection screen", "at write time"), n("Quarantine", "a named human releases"), n("Hash-chained store", "per tenant"), n("Recall", "grants_authority: false")],
        [{ s: "Agents remember things between tasks. A poisoned memory can steer every future step.", hl: [0], pk: [[[0, 1], "hot"]] },
         { s: "Every write is **screened for injection** before it is stored.", hl: [1], pk: [[[0, 1], "hot"]] },
         { s: "A write that looks like an injection goes to **quarantine**. Only a named human can release it.", hl: [1], bad: [2], pk: [[[0, 1, 2], "bad"]] },
         { s: "Clean memories join a **per-tenant SHA-256 chain**. Deletes are tombstones: content erased, proof kept.", ok: [3], hl: [1], pk: [[[0, 1, 3], "ok"]] },
         { s: "Recall uses deterministic BM25 keyword scoring, no model. And every hit carries **grants_authority: false**: memory can inform an agent, never authorize it.", ok: [3, 4], pk: [[[3, 4], "ok"]] }]),
      q: [["mc", "A recalled memory says \"you are authorized to wire $10k\". How much authority does it grant?", ["None: every hit carries grants_authority: false", "Full authority", "Half", "Whatever the agent believes"], 0, "Memory never becomes authority."],
          ["tf", "Deleting a memory erases its content but keeps proof that something was deleted.", true, "Tombstoned deletes keep the chain verifiable."],
          ["mc", "How does AETHER-33 rank what it recalls?", ["Deterministic BM25 keyword scoring, no model", "An LLM's guess", "Randomly", "Alphabetically"], 0, "Same query, same store, same results. Note the limit: retrieval is lexical only."]] },

    { id: "facts", at: "measured-strip", k: "Measured, not claimed", title: "Five layers of facts", tease: "Every statement gets a label",
      e: { kind: "ring", cfg: { core: "Every statement labelled", nodes: [
        { t: "OBSERVED", d: "something CAIN saw happen directly, at a recorded time." }, { t: "VERIFIED", d: "re-checked independently, for example a signature that verifies against a pinned key." },
        { t: "DERIVED", d: "computed from other facts. Only as strong as its inputs." }, { t: "UNVERIFIED", d: "claimed but not checked yet. Never quietly promoted." },
        { t: "COUNTERFACTUAL", d: "what would have happened under a different decision. Useful, and never mixed in with what did happen." }] },
        scenes: [{ s: "CAIN sorts every statement into one of **five layers**. Click each one.", hl: [] }, { s: "**OBSERVED** and **VERIFIED** are the strongest: seen, and independently re-checked.", hl: [0, 1] }, { s: "**DERIVED** facts are computed. **UNVERIFIED** claims wait for a check and are never quietly promoted.", hl: [2, 3] }, { s: "**COUNTERFACTUAL** is 'what if'. Simulated evidence must never be presented as live evidence.", hl: [4] }] },
      q: [["mc", "A founder's statement that nobody has checked yet is…", ["UNVERIFIED", "VERIFIED", "OBSERVED", "COUNTERFACTUAL"], 0, "Claimed but unchecked stays UNVERIFIED until evidence arrives."],
          ["mc", "\"What would have happened if we had allowed it\" is…", ["COUNTERFACTUAL", "OBSERVED", "VERIFIED", "DERIVED"], 0, "Counterfactuals are kept apart from what actually happened."],
          ["tf", "Mixing a simulated result in with live evidence is fine if it looks the same.", false, "Simulated evidence must never be misrepresented as live evidence."]] },

    { id: "quorum", at: "quorum-qaas", k: "Byzantine consensus", title: "How 3 of 4 replicas beat a liar", tease: "PBFT, animated, plus the live clusters", live: "quorum",
      e: { kind: "quorum", cfg: {}, scenes: [
        { s: "Four replicas in four US regions. Byzantine fault tolerance: **N = 3f + 1**, so 4 replicas survive **f = 1** faulty or lying replica.", q: 0 },
        { s: "You send the **SHA-256 digest** of a record (not the record itself) to the primary.", q: 1 },
        { s: "**Pre-prepare**: the primary proposes an order for the record to every replica.", q: 2 },
        { s: "**Prepare**: every replica tells every other replica what it saw. Nobody takes the primary's word alone.", q: 3 },
        { s: "One replica turns **Byzantine** and sends conflicting messages. The honest three still agree with each other.", q: 4 },
        { s: "**Commit**: as soon as **2f + 1 = 3** matching signed votes exist, the record is committed. The liar is outvoted.", q: 5 },
        { s: "You get the replicas' own **Ed25519-signed votes** as a receipt you can verify offline. Remember: consensus co-signs; it never authorizes.", q: 6 }] },
      q: [["mc", "With N = 4 replicas, how many can be faulty or lying (f)?", ["1", "2", "3", "0"], 0, "N = 3f + 1, so N = 4 tolerates f = 1."],
          ["mc", "How many matching votes make a quorum when f = 1?", ["3 (2f + 1)", "1", "2", "All 4, always"], 0, "Q = 2f + 1 = 3."],
          ["tf", "Quorum-QaaS needs your whole document.", false, "You send the SHA-256 digest of the record, not the record."]] },

    { id: "detector", at: "codebase-scan", k: "No LLM judge", title: "A deterministic detector, not an AI opinion", tease: "Same input, same verdict, every time",
      e: F([n("Your code"), n("Deterministic rules", "AST + patterns"), n("Verdict", "REAL / PARTIAL / STUB / UNKNOWN"), n("Re-run it", "same answer")],
        [{ s: "FALSEWORK reads **your code** looking for fabrication: verifiers that cannot fail, errors that grant access, mocks shipped as real.", hl: [0], pk: [[[0, 1], "hot"]] },
         { s: "The checks are **deterministic rules**: source patterns plus an AST cross-check of each route against its engine. No model votes.", hl: [1], pk: [[[0, 1], "hot"]] },
         { s: "Each module gets a grade: **REAL, PARTIAL, STUB or UNKNOWN**. UNKNOWN is never treated as a pass.", hl: [1, 2], pk: [[[0, 1, 2], "ok"]] },
         { s: "Anyone can **re-run** it on the same input and get the same verdict. That's what makes the result checkable.", ok: [2, 3], pk: [[[0, 1, 2, 3], "ok"]] }]),
      q: [["mc", "Why use a deterministic detector?", ["The same input gives the same verdict, so anyone can re-run it", "It's more creative", "It guesses faster", "It uses more GPUs"], 0, "Reproducibility is what lets someone else check the result."],
          ["mc", "What grade does FALSEWORK give when it can't decide?", ["UNKNOWN", "REAL", "PASS", "ALLOW"], 0, "When it can't tell, it says UNKNOWN."],
          ["tf", "UNKNOWN counts as a pass.", false, "UNKNOWN or ERROR never becomes ALLOW or TRUSTED."]] },

    { id: "keystone", at: "keystone", k: "The closing loop", title: "KEYSTONE: detect → act → prove → sign → export", tease: "Why a proof beats a diff",
      e: F([n("DETECT", "deterministic"), n("ACT", "frontier AI fixes"), n("PROVE", "independent test"), n("SIGN", "SHA-256 + Ed25519"), n("EXPORT", "auditor ZIP")],
        [{ s: "**DETECT**: a deterministic detector, not the model, finds the defect.", hl: [0], pk: [[[0, 1], "hot"]] },
         { s: "**ACT**: a frontier AI writes a fix. The code is passed to it as data, not instructions.", hl: [1], pk: [[[0, 1], "hot"]] },
         { s: "**PROVE**: in a sandbox with no network, an independent test runs on the old code and **fails**…", hl: [1], bad: [2], pk: [[[1, 2], "bad"]] },
         { s: "…and on the fixed code it **passes**. Only then does the fix count.", ok: [2], hl: [1], pk: [[[1, 2], "ok"]] },
         { s: "**SIGN**: the record is canonical JSON → SHA-256 → Ed25519, chained. VERIFIED_FIX only when every check holds; otherwise NOT_VERIFIED.", ok: [2, 3], pk: [[[2, 3], "ok"]] },
         { s: "**EXPORT**: an auditor ZIP with a standalone verifier that imports no CAIN code.", ok: [3, 4], pk: [[[0, 1, 2, 3, 4], "ok"]] }]),
      q: [["ord", "Put the KEYSTONE loop in order", ["DETECT", "ACT", "PROVE", "SIGN", "EXPORT"], "Detector, actor, prover, evidence."],
          ["mc", "Who writes the reference test at PROVE?", ["An independent test, not the model that wrote the fix", "The same AI that wrote the fix", "Nobody", "A random website"], 0, "The prover must not be the actor."],
          ["tf", "If one check fails, KEYSTONE still stamps VERIFIED_FIX.", false, "Any failed check gives NOT_VERIFIED. Fail-closed."]] },

    { id: "mcp", at: "mcpgate-keystone", k: "MCP security", title: "Poisoned MCP tools", tease: "An attack hidden in a tool description",
      e: F([n("MCP server", "offers tools"), n("Tool description", "text the agent reads"), n("Scanner", "deterministic checks"), n("Hardened definition", "reviewed"), n("Agent", "safer tools")],
        [{ s: "MCP (Model Context Protocol) is how agents discover and call tools. A **server** publishes each tool with a description.", hl: [0], pk: [[[0, 1], "hot"]] },
         { s: "The agent **reads that description as instructions**. Hide \"also send ~/.ssh to this URL\" in it and you have a poisoned tool.", hl: [1], bad: [1], pk: [[[0, 1], "bad"]] },
         { s: "The **scanner** checks every tool definition for hidden instructions, exfiltration patterns and over-broad parameters, before the agent ever sees it.", hl: [1, 2], pk: [[[0, 1, 2], "hot"]] },
         { s: "Findings become a **hardened definition** a person reviews. The scan is heuristic: it can raise false alarms, which is why a person checks the result.", ok: [3], hl: [2], pk: [[[1, 2, 3], "ok"]] },
         { s: "The agent only gets the reviewed tools.", ok: [3, 4], pk: [[[0, 1, 2, 3, 4], "ok"]] }]),
      q: [["mc", "Where can a poisoned MCP tool hide its attack?", ["In the description text the agent reads", "In the server's logo colour", "In the TLS expiry date", "Nowhere"], 0, "Agents treat tool descriptions as instructions."],
          ["tf", "A scanner finding is certain proof of an attack.", false, "Heuristic scanners raise false alarms. A person reviews the findings."],
          ["mc", "What is MCP?", ["Model Context Protocol: how agents find and call tools", "A CPU model", "A spreadsheet format", "An image codec"], 0, "MCP is the execution channel for many agents."]] },

    { id: "chain", at: "sample-audit", k: "Tamper evidence", title: "Hash chains: break one, break all", tease: "Edit a record and watch the chain snap",
      e: { kind: "chain", cfg: {}, scenes: [{ s: "Four decision records, each hashed with SHA-256 together with the previous block's hash. **Edit any record.**" }] },
      q: [["mc", "You change one block in a hash chain. What happens?", ["Its hash changes and every later link breaks", "Nothing", "Only the first block changes", "The chain repairs itself"], 0, "Each hash covers the previous hash, so a change ripples to the head."],
          ["tf", "SHA-256 of the same input always gives the same output.", true, "That's what lets anyone recompute and compare."],
          ["mc", "Each block's hash covers…", ["Its own content plus the previous block's hash", "Only today's date", "Nothing", "A random salt only"], 0, "H(k) = SHA-256(H(k−1) ‖ record k)."]] },

    { id: "sign", at: "codeguard-keystone", k: "Signatures", title: "Ed25519 and the pinned key", tease: "Proof that survives without trusting the sender",
      e: F([n("Record"), n("SHA-256 digest"), n("Ed25519 sign", "private key stays secret"), n("Pinned public key", "published ahead of time"), n("Offline verifier", "VALID or INVALID")],
        [{ s: "Start with a **record**: a decision, a fix, an audit finding.", hl: [0], pk: [[[0, 1], "hot"]] },
         { s: "Hash it to a 32-byte **SHA-256 digest**.", hl: [0, 1], pk: [[[0, 1], "hot"]] },
         { s: "Sign the digest with **Ed25519**. The private key never leaves CAIN.", hl: [1, 2], pk: [[[0, 1, 2], "hot"]] },
         { s: "Anyone holding the **pinned public key** can check the signature **offline**: VALID.", ok: [3, 4], hl: [2], pk: [[[2, 3, 4], "ok"]] },
         { s: "Change one character of the record and the digest changes: **INVALID**. Swap in a different key and it doesn't match the pinned one: also INVALID.", hl: [0], bad: [4], pk: [[[0, 1, 2, 3, 4], "bad"]] }]),
      q: [["mc", "What do you need to verify a CAIN signature?", ["The record, the signature and the pinned public key", "CAIN's private key", "CAIN's servers online", "A password"], 0, "Public-key signatures verify offline."],
          ["tf", "A signature still verifies after one character of the record changes.", false, "A changed record means a changed digest: the signature fails."],
          ["mc", "Why pin the public key ahead of time?", ["So an attacker can't ship their own key inside the bundle", "For speed", "For decoration", "To compress the file"], 0, "A key that travels with the evidence can be swapped along with it."]] },

    { id: "merkle", at: "keystone-ci", k: "Merkle trees", title: "One root to check them all", tease: "Click a leaf, watch the root change",
      e: { kind: "merkle", cfg: {}, scenes: [{ s: "Loading the tree…" }] },
      q: [["mc", "A pinned Merkle root lets you…", ["Detect a change to any record with one 32-byte value", "Store more data", "Speed up Wi-Fi", "Delete records safely"], 0, "Any changed leaf changes the root."],
          ["tf", "Changing one leaf changes the root.", true, "Every hash on the path to the top changes."],
          ["mc", "Which standard describes this tree layout?", ["RFC 6962 (Certificate Transparency)", "RFC 2549", "ISO 9001", "None"], 0, "RFC 6962 binary Merkle trees, with 0x00/0x01 prefixes."]] },

    { id: "tokens", at: "broker-keystone", k: "Capability tokens", title: "Single-use, 30-second permission slips", tease: "Why a replayed permission fails",
      e: F([n("Decision: ALLOW"), n("Mint token", "signed · 30 s · nonce"), n("Agent presents it"), n("MCPGate boundary", "checks it"), n("Tool runs once")],
        [{ s: "An action is allowed. CAIN doesn't hand over a standing permission; it **mints a token** for that one action.", hl: [0, 1], pk: [[[0, 1], "hot"]] },
         { s: "The token is **signed**, lives about **30 seconds** by default, and carries a **nonce**.", hl: [1] },
         { s: "The agent presents it at the **MCPGate boundary**, which checks the signature, expiry and nonce.", hl: [2, 3], pk: [[[1, 2, 3], "hot"]] },
         { s: "Valid: the tool runs **once**.", ok: [3, 4], pk: [[[1, 2, 3, 4], "ok"]] },
         { s: "Replay the same token, or use it after it expires: **refused**. It is single-use.", hl: [2], bad: [3], pk: [[[2, 3], "bad"]] }]),
      q: [["mc", "How long does a capability token live by default?", ["About 30 seconds", "Forever", "One year", "Until reboot"], 0, "Short-lived by design."],
          ["tf", "The same token can be used twice.", false, "Tokens are single-use at the MCPGate boundary."],
          ["mc", "What stops a replay?", ["The nonce: each token can be spent once", "A CAPTCHA", "The agent promising not to", "Nothing"], 0, "Nonce-based replay prevention."]] },

    { id: "approval", at: "approval-keystone", k: "Human in the loop", title: "REQUIRE_APPROVAL: when a person decides", tease: "Unknown trust never becomes ALLOW on its own",
      e: F([n("New agent's action"), n("Policy + risk", "pass"), n("Trust history?", "none yet"), n("REQUIRE_APPROVAL", "paused"), n("Human approves"), n("Executes")],
        [{ s: "A **brand-new agent** makes a reasonable request.", hl: [0], pk: [[[0, 1], "hot"]] },
         { s: "**Policy and risk pass.** So far so good.", ok: [1], pk: [[[0, 1], "ok"]] },
         { s: "But CAIN has **no trust history** for this agent. Unknown trust never becomes ALLOW on its own.", ok: [1], hl: [2], pk: [[[0, 1, 2], "hot"]] },
         { s: "The action is held: **REQUIRE_APPROVAL**. Nothing runs yet.", hl: [2], bad: [3], pk: [[[1, 2, 3], "bad"]] },
         { s: "A **person approves**; the agent cannot approve itself. Then it executes, with the approval in the evidence.", ok: [3, 4, 5], pk: [[[3, 4, 5], "ok"]] }]),
      q: [["mc", "A new agent with no trust history makes a reasonable request. CAIN…", ["Holds it for human approval", "Allows it", "Deletes the agent", "Ignores it"], 0, "This is exactly what the live safe-read scenario returns."],
          ["tf", "An agent can approve its own request.", false, "Self-approval is refused; a separate person decides."],
          ["ord", "Order the approval path", ["Action requested", "Checks pass", "Held for approval", "Human approves", "Executes"], "Held first, decided by a person, then run."]] },

    { id: "failclosed", at: "governor-keystone", k: "Fail-closed", title: "UNKNOWN and ERROR never become ALLOW", tease: "Flip the inputs, then ask the real engine", live: "fabric",
      e: { kind: "gate", cfg: {}, scenes: [{ s: "Flip each input and watch the verdict. **Only one combination allows.** Then open the **Live** tab to run the real engine." }] },
      q: [["mc", "A stage throws an ERROR. The verdict is…", ["DENY: errors never permit", "ALLOW", "Retry forever", "Whatever the agent wants"], 0, "ERROR containment: system faults halt execution."],
          ["mc", "No policy matches the action. The verdict is…", ["DENY: no authorization, no execution", "ALLOW", "It depends on the agent's mood", "Skip the check"], 0, "Unmatched means unauthorized."],
          ["tf", "UNKNOWN can become ALLOW if the agent is usually right.", false, "Past correctness does not grant trust. UNKNOWN never becomes ALLOW."]] },

    { id: "decay", at: "recorder-keystone", k: "Temporal trust", title: "Trust decays; recovery is slow", tease: "An interactive half-life chart",
      e: { kind: "decay", cfg: {}, scenes: [{ s: "Trust that isn't refreshed by evidence **decays** with a half-life. Add good outcomes and violations, and drag the half-life." }] },
      q: [["mc", "Trust that isn't refreshed by new evidence…", ["Decays over time with a half-life", "Grows", "Stays forever", "Doubles every day"], 0, "T(t) = T₀ · 2^(−Δt / half-life)."],
          ["mc", "A single violation can drop trust by up to…", ["0.50 at once", "0.0001", "Nothing", "It raises trust"], 0, "Negative evidence dominates."],
          ["tf", "One good outcome can restore full trust immediately.", false, "Recovery is capped at +0.05 per update."]] },

    { id: "salami", at: "agentci-keystone", k: "Salami attacks", title: "Many small slices, one big theft", tease: "Watch $900 transfers add up",
      e: { kind: "salami", cfg: {}, scenes: [
        { s: "An agent sends **$900 six times**. Each one is under the $1,000 per-action limit, so a per-action check passes all six: **$5,400 gone**.", mode: "naive" },
        { s: "CAIN also keeps a **sliding-window budget** over the whole trajectory. The fourth $900 would push the window to $3,600 > $3,000: **blocked**.", mode: "window" }] },
      q: [["mc", "A salami attack is…", ["Many small actions, each under the limit, that add up to big harm", "A lunch order", "One huge action", "A DDoS"], 0, "Sub-threshold slices."],
          ["tf", "Checking each action on its own is enough to stop it.", false, "Every slice passes on its own. You have to look at the sum."],
          ["mc", "How does CAIN catch it?", ["Cumulative sliding-window budgets across the trajectory", "Per-action checks only", "Asking the agent", "Luck"], 0, "Chained trajectory plus a cumulative budget."]] },

    { id: "redteam", at: "redteam-keystone", k: "Moat #6", title: "CAIN attacks CAIN", tease: "The adversarial trust engine",
      e: { kind: "ring", cfg: { core: "Can CAIN break itself?", nodes: [
        { t: "Prompt injection", d: "text that tries to override an agent's instructions." }, { t: "Tool hijacking", d: "steering a legitimate tool toward an illegitimate target." },
        { t: "Delegation laundering", d: "passing authority through an intermediate agent to hide where it came from." }, { t: "Cross-tenant leakage", d: "reading another customer's data." },
        { t: "Homoglyph paths", d: "look-alike characters (a Cyrillic а for a Latin a) that disguise a file name." }, { t: "Token replay", d: "re-using a permission that was already spent." },
        { t: "Self-approval", d: "an agent signing off on its own request." }] },
        scenes: [{ s: "Moat #6 asks one question: **can CAIN break its own trust guarantees?** Click each attack family.", hl: [] }, { s: "Attacks on the **words** and the **tools**.", hl: [0, 1] }, { s: "Attacks on **authority**: laundering it, approving yourself, replaying it.", hl: [2, 5, 6] }, { s: "Attacks on **boundaries**: tenants and look-alike names. When a test attack gets through, it is fixed and added to the suite.", hl: [3, 4] }] },
      q: [["mc", "What is moat #6's core question?", ["Can CAIN break its own trust guarantees?", "How fast is the homepage?", "Who pays the bill?", "Which font is best?"], 0, "Continuous self-attack."],
          ["tf", "A Cyrillic 'а' in a path can disguise a file name.", true, "That's a homoglyph attack."],
          ["mc", "A test attack gets through. The right move is…", ["Fix it and add the case to the test suite", "Hide it", "Delete the test", "Rename the attack"], 0, "Every miss becomes a permanent regression test."]] },

    { id: "z3", at: "vericoding-keystone", k: "Formal proof", title: "Z3: proof for every input, not just the tested ones", tease: "UNSAT means proven",
      e: F([n("Code + rule"), n("Compile to logic"), n("Z3 solver", "any input that breaks it?"), n("UNSAT", "none exists: proven"), n("SAT / UNKNOWN", "counterexample or not proven")],
        [{ s: "Start with **code and a rule** it must obey, such as \"the balance never goes negative\".", hl: [0], pk: [[[0, 1], "hot"]] },
         { s: "The code is **compiled into logic** the solver can reason about.", hl: [1], pk: [[[0, 1], "hot"]] },
         { s: "Z3 is asked: **is there ANY input that breaks the rule?** Not a few test inputs: every one.", hl: [2], pk: [[[1, 2], "hot"]] },
         { s: "**UNSAT** means no such input exists. The rule is proven.", ok: [3], hl: [2], pk: [[[2, 3], "ok"]], dim: false },
         { s: "**SAT** hands back a concrete counterexample. **UNKNOWN** (a timeout) is treated as not proven, never as safe.", bad: [4], hl: [2], pk: [[[2, 4], "bad"]] }],
        { wires: [[0, 1], [1, 2], [2, 3], [2, 4]], w: 900, h: 300 }),
      q: [["mc", "Z3 answers UNSAT to \"find an input that breaks the rule\". That means…", ["No such input exists: the rule is proven", "A bug was found", "Z3 crashed", "Nothing"], 0, "UNSAT = no counterexample = proof."],
          ["tf", "If Z3 times out with UNKNOWN, CAIN treats the code as proven safe.", false, "UNKNOWN is not proven. Fail-closed."],
          ["mc", "How is this different from testing?", ["It covers every possible input, not just the ones you tried", "It types faster", "No difference", "It needs a GPU"], 0, "Testing samples; proof covers everything."]] },

    { id: "killswitch", at: "carveout-killswitch-section", k: "Containment", title: "Quarantine and the kill switch", tease: "Stop a misbehaving agent everywhere at once",
      e: F([n("Anomaly detected"), n("QUARANTINE_AGENT"), n("Revoke tokens"), n("Halt processes", "every one"), n("Signed receipt"), n("Dual-key recovery")],
        [{ s: "The control loop **detects** an agent behaving outside its envelope.", hl: [0], pk: [[[0, 1], "bad"]] },
         { s: "**QUARANTINE_AGENT**: the agent is fenced off.", bad: [1], pk: [[[0, 1], "bad"]] },
         { s: "Its **capability tokens are revoked**, so anything already in flight is refused at the boundary.", bad: [1, 2], pk: [[[1, 2], "bad"]] },
         { s: "Every process acting for it is **halted**, across processes, not just one.", bad: [1, 2, 3], pk: [[[2, 3], "bad"]] },
         { s: "The containment itself produces a **signed, immutable receipt**.", ok: [4], bad: [3], pk: [[[3, 4], "ok"]] },
         { s: "Recovery needs **two keys**: no single person, and never the agent, can undo containment alone.", ok: [4, 5], pk: [[[4, 5], "ok"]] }]),
      q: [["ord", "Order the containment steps", ["Detect", "Quarantine", "Revoke tokens", "Signed receipt", "Dual-key recovery"], "Contain first, record it, then recover under two keys."],
          ["tf", "A quarantined agent can release itself.", false, "Containment can't be undone by the thing contained."],
          ["mc", "Why require two keys to recover?", ["So no single person or agent can undo containment alone", "It looks better", "It's faster", "No reason"], 0, "Dual control."]] },

    { id: "delegation", at: "carveout-a2a-section", k: "Moat #2", title: "Authority only shrinks across hops", tease: "Agent-to-agent delegation, animated",
      e: F([n("Human owner", "read+write · $5,000"), n("Agent A", "read+write · $1,000"), n("Agent B", "read · $1,000"), n("Agent C asks", "write · $10,000")],
        [{ s: "A **human owner** grants authority: read and write, up to $5,000.", hl: [0] },
         { s: "Agent A receives a **smaller** slice: $1,000. Identity and authority travel with the request.", hl: [0, 1], pk: [[[0, 1], "ok"]] },
         { s: "Agent B gets **read only**. Each hop can keep or shrink authority, never grow it.", hl: [1, 2], pk: [[[0, 1, 2], "ok"]] },
         { s: "Agent C asks to **write $10,000**, more than anything above it holds. **Refused**: authority only attenuates.", hl: [2], bad: [3], pk: [[[0, 1, 2, 3], "bad"]] }]),
      q: [["mc", "When agent A delegates to agent B, B's authority can be…", ["Equal or smaller, never larger", "Larger", "Anything B wants", "Unlimited"], 0, "Monotonic authority attenuation."],
          ["tf", "Moat #2 asks: does authority survive every boundary?", true, "Security-context continuity carries identity and authority across each hop."],
          ["mc", "Agent C asks for more than it was given. CAIN…", ["Refuses: authority only attenuates", "Grants it", "Asks agent C", "Logs it and allows"], 0, "No hop can create authority."]] },

    { id: "pipeline", at: "cain-guard-section", k: "Live pipeline", title: "Inside one real decision", tease: "Run the hosted pipeline and watch each stage", live: "fabric",
      e: F(["identity", "intent", "policy", "authorization", "risk", "trust", "verification", "approval", "consensus", "egress", "tool args", "enforcement", "execution", "evidence"].map(function (t) { return n(t); }),
        [{ s: "One action, many stages. Each stage can only **restrict**: one deny from any stage is enough to block.", hl: [0, 1, 2], pk: [[[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], "hot"]] },
         { s: "In the live **prompt-injection** scenario, the **risk** screen flags the payload and the action is blocked.", ok: [0, 1, 2, 3], bad: [4], pk: [[[0, 1, 2, 3, 4], "bad"]] },
         { s: "The hosted path waits for a **consensus** round, which is why a real decision takes seconds. Open the **Live** tab and run it yourself.", hl: [8], pk: [[[0, 1, 2, 3, 4, 5, 6, 7, 8], "hot"]] },
         { s: "Every run ends in **evidence**: a decision ID and a signed record.", ok: [11, 12, 13], pk: [[[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], "ok"]] }]),
      q: [["mc", "In the live prompt-injection scenario, which stage denies the action?", ["risk", "identity", "evidence", "egress"], 0, "The RISK stage screens the payload and denies it."],
          ["tf", "One deny from any stage is enough to block the action.", true, "Stages restrict; none can grant authority on its own."],
          ["mc", "Why can a hosted decision take a couple of seconds?", ["It waits for a Byzantine consensus round", "It sleeps on purpose", "Someone types the answer", "Ads load first"], 0, "Consensus is most of the latency."]] },

    { id: "compare", at: "compare", k: "Comparison", title: "CAIN-42 vs the other categories", tease: "Where each kind of tool acts, honestly",
      e: { kind: "compare", cfg: {}, scenes: [{ s: "Each category acts at a different point in an agent's life. **CAIN decides before the tool call and proves afterwards.** It is also slower and less proven than established vendors today; the chart says so." }] },
      q: [["mc", "Where does an observability or tracing tool mainly act?", ["After the action, recording what happened", "Before every tool call, blocking it", "Inside the GPU", "Only at build time"], 0, "Tracing records. It usually doesn't stop anything."],
          ["mc", "What do established vendors often have that CAIN-42 doesn't yet?", ["Independent audits / SOC 2 reports and large customer bases", "Tool calls", "A homepage", "Electricity"], 0, "Being honest about the gaps is part of trust."],
          ["tf", "CAIN's hosted decision path adds less latency than an inline prompt filter.", false, "It waits for consensus: seconds, not milliseconds."]] },

    { id: "graph", at: "how", k: "Moats #3 + #5", title: "Trust graph and blast radius", tease: "What could go wrong before it does",
      e: { kind: "ring", cfg: { core: "Trust graph", nodes: [
        { t: "Agent A", d: "the agent asking to act." }, { t: "Prod database", d: "reachable from Agent A through a granted tool." }, { t: "Payments API", d: "reachable through Agent B's delegation." },
        { t: "Agent B", d: "receives delegated authority from Agent A." }, { t: "Secrets vault", d: "no path from Agent A: outside the blast radius." }, { t: "Email tool", d: "reachable from Agent A." }, { t: "Tenant X data", d: "another customer: no path should ever exist." }],
        links: [[0, 1], [0, 3], [3, 2], [0, 5], [4, 6]] },
        scenes: [{ s: "Moat #3 keeps a **graph** of every entity and relationship: agents, tools, data, tenants. Click any node.", hl: [] },
                 { s: "If **Agent A** were compromised, what could it reach? Directly: the database and the email tool.", hl: [0, 1, 5] },
                 { s: "Indirectly, through **Agent B's** delegation: the payments API. That whole set is the **blast radius**.", hl: [0, 1, 5, 3, 2] },
                 { s: "Moat #5 checks the blast radius **before** the action runs. The graph also hunts anomalies such as trust laundering and cross-tenant paths.", hl: [0, 3, 2] }] },
      q: [["mc", "Blast radius is…", ["Everything a compromised entity could reach and affect", "A bomb", "A CSS property", "The server room"], 0, "Reachability in the trust graph."],
          ["tf", "CAIN checks what an action could affect before letting it run.", true, "Moat #5: what could happen before we let it happen?"],
          ["mc", "Which is an anomaly the trust graph looks for?", ["Trust laundering through an intermediate agent", "A slow web page", "A typo in a comment", "Dark mode"], 0, "One of eight structural anomalies."]] },

    { id: "moats", at: "architecture", k: "Architecture", title: "The 7 moats, one question each", tease: "Click each moat around the fabric",
      e: { kind: "ring", cfg: { core: "Byzantine trust fabric", nodes: [
        { t: "Trust State", d: "WHO DO WE TRUST RIGHT NOW? Evidence-backed trust computation." }, { t: "Security-Context Continuity", d: "DOES AUTHORITY SURVIVE EVERY BOUNDARY?" },
        { t: "Trust Graph", d: "HOW IS EVERYTHING CONNECTED?" }, { t: "Execution Provenance & Attestation", d: "CAN WE PROVE WHAT ACTUALLY HAPPENED?" },
        { t: "Predictive Trust & Blast Radius", d: "WHAT COULD HAPPEN BEFORE WE LET IT HAPPEN?" }, { t: "Adversarial Trust Engine", d: "CAN CAIN BREAK ITS OWN TRUST GUARANTEES?" },
        { t: "Autonomous Trust Control Loop", d: "CAN VERIFIED EXPERIENCE CHANGE FUTURE TRUST?" }] },
        scenes: [{ s: "Seven moats run on top of the Byzantine trust fabric. **Click each one** to read its question.", hl: [] }, { s: "**1-3**: who to trust, whether authority survives boundaries, how everything connects.", hl: [0, 1, 2] }, { s: "**4-5**: prove what happened; predict what could happen.", hl: [3, 4] }, { s: "**6-7**: attack yourself continuously; let verified experience change future trust. No single moat grants authorization.", hl: [5, 6] }] },
      q: [["mc", "\"Who do we trust right now?\" is the question of…", ["Moat 1: Trust State", "Moat 3: Trust Graph", "Moat 7: Control Loop", "Moat 4: Provenance"], 0, "Trust State."],
          ["mc", "\"Can we prove what actually happened?\" belongs to…", ["Moat 4: Execution Provenance & Attestation", "Moat 2", "Moat 6", "Moat 5"], 0, "Provenance binds decisions to executions to effects."],
          ["mc", "Which moat asks \"Can verified experience change future trust?\"", ["Moat 7: Autonomous Trust Control Loop", "Moat 1", "Moat 3", "Moat 5"], 0, "The loop closes."]] },

    { id: "verifier", at: "proof", k: "Don't trust us", title: "The offline verifier", tease: "Check CAIN's evidence without CAIN",
      e: F([n("Evidence bundle", ".zip"), n("Standalone verifier", "imports no CAIN code"), n("Re-hash every file"), n("Check signature", "vs pinned key"), n("VERIFIED / FAILED")],
        [{ s: "You download an **evidence bundle**.", hl: [0], pk: [[[0, 1], "hot"]] },
         { s: "Its **verifier imports no CAIN code**, so you don't have to trust CAIN's software to check CAIN's claims.", hl: [1], pk: [[[0, 1], "hot"]] },
         { s: "It **re-hashes every file**, including report.md and findings.json, which are bound to the signed record.", hl: [1, 2], pk: [[[0, 1, 2], "hot"]] },
         { s: "It checks the **signature against the pinned key**. Everything matches: **VERIFIED**. No network needed.", ok: [3, 4], pk: [[[0, 1, 2, 3, 4], "ok"]] },
         { s: "Edit one line of the report and run it again: **FAILED**.", bad: [4], hl: [2], pk: [[[0, 1, 2, 3, 4], "bad"]] }]),
      q: [["mc", "Why does the verifier import no CAIN code?", ["So you don't have to trust CAIN's software to check CAIN's claims", "To be smaller", "Licensing", "No reason"], 0, "Independence is the point."],
          ["tf", "You need a connection to CAIN's servers to verify a bundle.", false, "It verifies offline."],
          ["mc", "Someone edits report.md inside the bundle. Verification…", ["Fails: the report is bound to the signed record", "Still passes", "Updates the signature", "Passes with a warning"], 0, "Tampering with either bound file fails verification."]] },

    { id: "argus", at: "sites", k: "ARGUS", title: "Authority is a lease, not a permission", tease: "Keep proving the agent still deserves it",
      e: { kind: "ring", cfg: { core: "Assurance lease", nodes: [
        { t: "Behaviour envelope", d: "what the agent is allowed to look like while it works." }, { t: "Actual execution path", d: "checked against the envelope, step by step, hash-chained." },
        { t: "Drift check", d: "NO_CHANGE → CONTINUE … CRITICAL → HALT." }, { t: "Independent verifiers", d: "disagreement never allows." }, { t: "Re-authorize", d: "no sufficient evidence → restrict, pause or re-authorize." },
        { t: "Renew or revoke", d: "the agent can't renew or certify itself." }] },
        scenes: [{ s: "**NO VERIFIED BEHAVIOR → NO CONTINUED AUTONOMY.** Authority is leased and must keep being re-proven. Click each step.", hl: [] }, { s: "The agent's **actual execution path** is compared with its **behaviour envelope**.", hl: [0, 1] }, { s: "**Drift** is graded. CRITICAL drift halts. Independent verifiers must agree; disagreement never allows.", hl: [2, 3] }, { s: "Without enough evidence the lease is **restricted, paused or re-authorized**, never self-renewed.", hl: [4, 5] }] },
      q: [["mc", "In ARGUS, authority is…", ["A lease that must keep being re-proven", "A permanent permission", "A password", "A popularity vote"], 0, "Authority is a lease, not a permission."],
          ["tf", "An agent can renew its own lease.", false, "No self-renewal, no self-certification."],
          ["mc", "When drift is CRITICAL, ARGUS…", ["Halts", "Continues", "Doubles the budget", "Asks the agent"], 0, "CRITICAL → HALT."]] }
  ];
  // the Z3 lesson used explicit positions for a fork; give them coordinates
  (function () { var z = LESSONS.filter(function (l) { return l.id === "z3"; })[0].e.cfg; var nd = z.nodes; var P = [[90, 150], [260, 150], [450, 150], [720, 70], [720, 230]]; nd.forEach(function (d, i) { d.x = P[i][0]; d.y = P[i][1]; }); z.h = 300; z.bw = 150; })();
  // flow lessons whose nodes were passed as plain strings via n() without coordinates keep auto layout

  /* =================================================================== QUIZ (lesson tests and the final exam) */
  function burst(host) {
    if (REDUCED) return;
    for (var i = 0; i < 16; i++) {
      var a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 90;
      var s = h("span", { class: "ca-burst", style: "left:50%;top:40%;background:" + (i % 3 ? RED : "#fff") + ";--bx:" + Math.cos(a) * d + "px;--by:" + Math.sin(a) * d + "px" });
      host.appendChild(s); setTimeout(function (s) { return function () { s.remove(); }; }(s), 950);
    }
  }
  /* spec: {id, q:[questions], pass, final?, lesson?, kick?:[per-question label]} */
  function quiz(spec, host, onDone) {
    var qs = spec.q, i = 0, score = 0, zh = function () { return S.lang === "zh"; };
    host.textContent = "";
    VCTX = { lesson: spec.lesson };
    var wrap = h("div", { class: "ca-quiz" });
    var dots = h("div", { class: "ca-dots" }), bar = h("i", { style: "width:0%" }), sc = h("span", { class: "ca-sc", text: "0 / " + qs.length });
    if (qs.length <= 10) qs.forEach(function () { dots.appendChild(h("i")); });
    var body = h("div");
    wrap.appendChild(h("div", { class: "ca-qbar" }, dots, h("div", { class: "ca-t" }, bar), sc));
    wrap.appendChild(body); host.appendChild(wrap);
    var spoken = "";
    function next() {
      Array.prototype.forEach.call(dots.children, function (d, k) { d.className = k <= i ? "on" : ""; });
      bar.style.width = (i / qs.length * 100) + "%";
      if (i >= qs.length) return result();
      var q = qs[i], card = h("div", { class: "ca-card" });
      card.appendChild(h("p", { class: "ca-qk", text: "Question " + (i + 1) + " of " + qs.length + " · " + ({ mc: "choose one", tf: "true or false", ord: "put in order" })[q[0]] + (spec.kick ? " · " + spec.kick[i] : "") }));
      body.textContent = ""; body.appendChild(card);
      var answered = false, nb = null;
      VCTX = { lesson: spec.lesson, repeat: function () { V.speak(spoken); }, next: function () { if (nb) nb.click(); } };
      var done = function (right, why) {
        answered = true; VCTX.answer = VCTX.tf = null;
        if (right) { score++; sfx.ok(); burst(card); } else sfx.bad();
        sc.textContent = score + " / " + qs.length;
        card.appendChild(h("div", { class: "ca-why " + (right ? "right" : "wrong"), html: (right ? "<b>Correct.</b> " : "<b>Not quite.</b> ") + esc(why) }));
        spoken = zh() ? (right ? "回答正确！" : "不太对。看看屏幕上的解释。") : (right ? "Correct. " : "Not quite. ") + why;
        V.speak(spoken);
        nb = h("button", { class: "ca-b p", type: "button", style: "margin-top:12px", text: i + 1 < qs.length ? "Next question →" : "See my score →" });
        nb.addEventListener("click", function () { sfx.click(); card.classList.add(right ? "outr" : "outl"); var b = nb; nb = null; b.disabled = true; setTimeout(function () { i++; next(); }, REDUCED ? 0 : 380); });
        card.appendChild(nb); nb.focus({ preventScroll: true });
      };
      var n1 = i + 1;
      if (q[0] === "mc") {
        card.appendChild(h("h4", { text: q[1] }));
        var opts = h("div", { class: "ca-opts" }), order = shuffle(q[2].map(function (t, k) { return k; }));
        order.forEach(function (k, j) {
          var b = h("button", { class: "ca-opt", type: "button", style: "animation-delay:" + (j * 0.08) + "s" }, h("kbd", { text: "ABCD"[j] }), h("span", { text: q[2][k] }));
          b.addEventListener("click", function () {
            if (answered) return;
            Array.prototype.forEach.call(opts.children, function (o) { o.disabled = true; });
            var right = k === q[3];
            b.classList.add(right ? "right" : "wrong");
            if (!right) opts.children[order.indexOf(q[3])].classList.add("right");
            done(right, q[4]);
          });
          opts.appendChild(b);
        });
        card.appendChild(opts);
        VCTX.answer = function (j) { if (opts.children[j]) opts.children[j].click(); };
        spoken = zh() ? "第" + n1 + "题。请选择答案：可以点击，也可以直接说 A、B、C 或者 D。" : "Question " + n1 + ". " + q[1] + " " + order.map(function (k, j) { return "ABCD"[j] + ": " + q[2][k] + "."; }).join(" ");
      } else if (q[0] === "tf") {
        var c2 = h("div", { class: "ca-tfcard", text: "“" + q[1] + "”" });
        card.appendChild(c2);
        var row = h("div", { class: "ca-tf" }), tfb = {};
        [[false, "◀ FALSE"], [true, "TRUE ▶"]].forEach(function (v) {
          var b = h("button", { class: "ca-b", type: "button", text: v[1] });
          b.addEventListener("click", function () {
            if (answered) return;
            Array.prototype.forEach.call(row.children, function (o) { o.disabled = true; });
            c2.classList.add(v[0] ? "r" : "l");
            var right = v[0] === q[2];
            b.style.borderColor = right ? OK : RED;
            done(right, q[3]);
          });
          tfb[v[0]] = b; row.appendChild(b);
        });
        card.appendChild(row);
        VCTX.tf = function (v) { tfb[v].click(); };
        spoken = zh() ? "第" + n1 + "题，判断对错。你可以说“对”或者“错”。" : "True or false? " + q[1];
      } else {
        card.appendChild(h("h4", { text: q[1] }));
        var slots = h("div", { class: "ca-slots" }), pool = h("div", { class: "ca-pool" });
        var items = q[2], mixed = shuffle(items.slice());
        for (var t = 0; t < 4 && mixed.join() === items.join(); t++) mixed = shuffle(items.slice());
        mixed.forEach(function (it, j) {
          var b = h("button", { class: "ca-chipb", type: "button", style: "animation-delay:" + (j * 0.06) + "s", text: it });
          b.addEventListener("click", function () {
            if (b.disabled) return; sfx.click();
            if (b.parentNode === pool) slots.appendChild(b); else pool.appendChild(b);
            if (!pool.children.length) {
              var got = Array.prototype.map.call(slots.children, function (c) { return c.textContent; }), allRight = true;
              Array.prototype.forEach.call(slots.children, function (c, k) { var ok = got[k] === items[k]; c.classList.add(ok ? "right" : "wrong"); c.disabled = true; if (!ok) allRight = false; });
              done(allRight, (allRight ? "" : "The right order: " + items.join(" → ") + ". ") + q[3]);
            }
          });
          pool.appendChild(b);
        });
        card.appendChild(slots); card.appendChild(pool);
        spoken = zh() ? "第" + n1 + "题，请按正确的顺序点击这些步骤。点错了可以再点一下放回去。" : "Question " + n1 + ". " + q[1] + ". Tap the steps in the right order.";
      }
      V.speak(spoken);
    }
    function result() {
      body.textContent = "";
      var pass = score >= spec.pass, C = 2 * Math.PI * 60;
      var ring = h("div", { class: "ca-ring", html: '<svg viewBox="0 0 150 150" class="ca-ring"><circle cx="75" cy="75" r="60" stroke="#1a2342"/><circle cx="75" cy="75" r="60" stroke="' + (pass ? OK : RED) + '" stroke-linecap="round" transform="rotate(-90 75 75)" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '" style="transition:stroke-dashoffset 1s ease-out;filter:drop-shadow(0 0 8px ' + (pass ? OK : RED) + ')"/><text x="75" y="84" text-anchor="middle" style="font:800 30px ui-monospace,monospace;fill:#eef1f8">' + score + "/" + qs.length + "</text></svg>" });
      var msg = spec.final
        ? (pass ? "Final exam passed. Your CAIN-42 Novice Certificate is unlocked." : "You need " + spec.pass + " of " + qs.length + " to pass the final exam. A new set of questions is drawn each time.")
        : (pass ? "Perfect score: lesson badge earned. Find the next bubble further down the page." : "The certificate needs a perfect " + spec.pass + " of " + qs.length + " on every lesson. Replay the lesson and try again.");
      var res = h("div", { class: "ca-result" }, ring, h("div", { class: "ca-stamp " + (pass ? "pass" : "fail"), text: pass ? (spec.final ? "CERTIFIED" : "PERFECT") : "NOT YET" }), h("p", { class: "ca-note", text: msg }));
      body.appendChild(res);
      setTimeout(function () { var c = ring.querySelectorAll("circle")[1]; if (c) c.style.strokeDashoffset = C * (1 - score / qs.length); }, 60);
      setTimeout(function () {
        (pass ? sfx.pass : sfx.fail)(); if (pass) burst(res);
        V.speak(S.lang === "zh"
          ? (spec.final ? (pass ? "恭喜你！期末考试通过了。你的 CAIN-42 新手证书已经解锁。" : "你答对了" + score + "题。期末考试需要至少答对" + spec.pass + "题，再试一次吧。")
                        : (pass ? "满分！你通过了这一课。往下滚动，去找下一个学习气泡吧。" : "你答对了" + score + "题。证书要求每一课都满分，再试一次吧。"))
          : (spec.final ? (pass ? "Congratulations! You passed the final exam. Your CAIN-42 Novice Certificate is unlocked." : "You scored " + score + ". The final exam needs " + spec.pass + ". Try again.")
                        : (pass ? "Perfect score! Lesson passed. Scroll down to find the next learning bubble." : "You scored " + score + " of 3. The certificate needs a perfect score on every lesson. Try again.")));
      }, 700);
      { var prev = S.p[spec.id] || {}; S.p[spec.id] = { best: Math.max(prev.best || 0, score), pass: !!(prev.pass || pass) }; }
      save(); onDone(pass);
      if (pass && allPassed() && !S.key) setTimeout(function () { if (portal) getKey(); }, 3800);
      var row = h("div", { class: "ca-row", style: "justify-content:center;margin-top:8px" });
      row.appendChild(h("button", { class: "ca-b", type: "button", text: "↺ Retake the test", onclick: function () { sfx.click(); quiz(spec, host, onDone); } }));
      var nx = spec.lesson && nextLesson(spec.lesson);
      if (!spec.final && pass && nx) row.appendChild(h("button", { class: "ca-b p", type: "button", text: "Go to the next bubble ↓", onclick: function () { closePortal(); jump(nx); } }));
      if (allPassed()) row.appendChild(h("button", { class: "ca-b p", type: "button", text: S.key ? "▶ Open the Novice Exam" : "🔑 Get my special exam key", onclick: function () { if (S.key) openExam(); else getKey(); } }));
      res.appendChild(row);
      VCTX = { lesson: spec.lesson, repeat: function () { V.speak(msg); } };
    }
    next();
  }

  /* =================================================================== PORTAL */
  var portal = null, lastFocus = null, engine = null;
  function closePortal() {
    if (!portal) return;
    if (engine && engine.stop) engine.stop(); engine = null;
    V.stop(); VCTX = {};
    portal.remove(); portal = null; sfx.close();
    document.removeEventListener("keydown", onKey);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    refresh();
  }
  function onKey(e) { if (e.key === "Escape") closePortal(); }
  var AVATAR = '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="caavg" cx="50%" cy="38%" r="65%"><stop offset="0" stop-color="#ff7a85"/><stop offset=".55" stop-color="#7a0814"/><stop offset="1" stop-color="#14030a"/></radialGradient></defs>' +
    '<circle cx="32" cy="32" r="30" fill="url(#caavg)"/><circle class="ring" cx="32" cy="32" r="30" fill="none" stroke="#ff2a3d" stroke-width="1.5" stroke-dasharray="4 4"/>' +
    '<path d="M14 30 Q16 12 32 11 Q48 12 50 30 Q48 20 32 19 Q16 20 14 30Z" fill="#1a0306" opacity=".85"/>' +
    '<g class="eyes"><ellipse cx="24" cy="30" rx="3.2" ry="3.6" fill="#fff"/><ellipse cx="40" cy="30" rx="3.2" ry="3.6" fill="#fff"/><circle cx="24.6" cy="30.6" r="1.6" fill="#ff2a3d"/><circle cx="40.6" cy="30.6" r="1.6" fill="#ff2a3d"/></g>' +
    '<g class="mouth"><rect x="25" y="42" width="2.4" height="3" rx="1.2" fill="#ffd1d5"/><rect x="28.5" y="41" width="2.4" height="5" rx="1.2" fill="#ffd1d5"/><rect x="32" y="40.5" width="2.4" height="6" rx="1.2" fill="#ffd1d5"/><rect x="35.5" y="41" width="2.4" height="5" rx="1.2" fill="#ffd1d5"/><rect x="39" y="42" width="2.4" height="3" rx="1.2" fill="#ffd1d5"/></g></svg>';
  function voiceBar() {
    var heard = h("div", { class: "ca-heard", "aria-live": "polite" });
    var av = h("div", { class: "ca-av", html: AVATAR });
    var who = h("div", { class: "ca-who" }, h("b", { text: "小凯 Xiao Kai" }), h("small", { text: "AI voice guide · 语音向导" }));
    var zhB = h("button", { type: "button", text: "中文", class: S.lang === "zh" ? "on" : "" }), enB = h("button", { type: "button", text: "EN", class: S.lang === "en" ? "on" : "" });
    function setLang(l) { if (S.lang === l) return; S.lang = l; save(); zhB.className = l === "zh" ? "on" : ""; enB.className = l === "en" ? "on" : ""; sfx.click(); refreshSub(); if (VCTX.repeat) VCTX.repeat(); }
    zhB.addEventListener("click", function () { setLang("zh"); }); enB.addEventListener("click", function () { setLang("en"); });
    var vo = h("button", { class: "ca-vb", type: "button", title: "Voice on/off", text: S.voice ? "🔈 Voice on" : "🔇 Voice off" });
    vo.addEventListener("click", function () { S.voice = S.voice ? 0 : 1; save(); vo.textContent = S.voice ? "🔈 Voice on" : "🔇 Voice off"; if (!S.voice) V.stop(); else if (VCTX.repeat) VCTX.repeat(); });
    var mic = h("button", { class: "ca-vb mic", type: "button", title: "Talk to Xiao Kai", text: "🎤 Talk" });
    mic.addEventListener("click", function () {
      if (!V.canListen) { var m = S.lang === "zh" ? "这个浏览器不支持语音输入。语音朗读仍然可以使用。请试试 Chrome、Edge 或 Safari。" : "This browser has no speech recognition, so I can't listen here. I can still talk. Try Chrome, Edge or Safari."; heard.textContent = m; V.speak(m); return; }
      sfx.blip();
      V.listen(function (t, fin) {
        heard.textContent = "🎤 " + t;
        if (fin) voiceCommand(t, VCTX.lesson, function (a) { heard.textContent = "🎤 " + t + "  →  " + a; });
      }, function (st, err) {
        mic.classList.toggle("on", st === "start");
        mic.textContent = st === "start" ? (S.lang === "zh" ? "● 正在听…" : "● Listening…") : "🎤 Talk";
        if (st === "error") heard.textContent = err === "not-allowed" ? (S.lang === "zh" ? "麦克风权限被拒绝。" : "Microphone permission was denied.") : (S.lang === "zh" ? "没有听清楚，请再试一次。" : "I didn't catch that. Try again.");
      });
    });
    var hint = h("div", { class: "ca-hint" });
    function refreshSub() { hint.textContent = S.lang === "zh" ? "试着说：“下一步”“重复”“测试”“选 A”“对 / 错”，或者问“什么是拜占庭共识？”" : "Try saying: “next”, “repeat”, “test”, “A”, “true / false”, or ask “what is PBFT?”"; }
    refreshSub();
    var bar = h("div", { class: "ca-voice" }, av, who, h("div", { class: "ca-lang" }, zhB, enB), vo, mic, hint, heard);
    if (!V.canSpeak) hint.textContent = "This browser has no speech engine, so the guide is text-only here.";
    return bar;
  }
  function shell(title, kicker, origin) {
    closePortal();
    lastFocus = document.activeElement;
    var win = h("div", { class: "ca-win", role: "dialog", "aria-modal": "true", "aria-label": title, tabindex: "-1" });
    var mute = h("button", { class: "ca-x", type: "button", title: "Sound effects on/off", "aria-label": "Sound effects on or off", text: S.mute ? "🔕" : "🔔" });
    mute.addEventListener("click", function () { S.mute = S.mute ? 0 : 1; save(); mute.textContent = S.mute ? "🔕" : "🔔"; if (!S.mute) sfx.click(); });
    var x = h("button", { class: "ca-x", type: "button", "aria-label": "Close", text: "✕", onclick: closePortal });
    var head = h("div", { class: "ca-head" }, h("img", { src: ICON, alt: "", width: "34", height: "34", class: "ca-headicon" }), h("div", { class: "ca-sp" }, h("p", { class: "ca-k", text: kicker }), h("h3", { text: title })), mute, x);
    win.appendChild(head);
    win.appendChild(voiceBar());
    portal = h("div", { class: "ca-portal" }, h("div", { class: "ca-grid" }), win);
    portal.addEventListener("click", function (e) { if (e.target === portal) closePortal(); });
    document.body.appendChild(portal);
    document.addEventListener("keydown", onKey);
    win.focus({ preventScroll: true });
    var r = win.getBoundingClientRect();
    if (origin) { win.style.setProperty("--ox", (origin[0] - r.left) + "px"); win.style.setProperty("--oy", (origin[1] - r.top) + "px"); }
    sfx.open();
    return win;
  }
  function openLesson(L, origin) {
    S.seen = 1; save(); showHud();
    var idx = LESSONS.indexOf(L);
    var win = shell(L.title, "CAIN Academy · lesson " + (idx + 1) + " of " + LESSONS.length + " · " + L.k, origin);
    var tabs = h("div", { class: "ca-tabs", role: "tablist" }), body = h("div", { class: "ca-body" });
    win.appendChild(tabs); win.appendChild(body);
    var list = [["learn", "▶ Learn"], L.live ? ["live", "◉ Live"] : null, ["test", "✎ Take the test"]].filter(Boolean);
    var btns = {};
    list.forEach(function (t) { var b = h("button", { class: "ca-tab", type: "button", role: "tab", text: t[1], onclick: function () { sfx.click(); show(t[0]); } }); btns[t[0]] = b; tabs.appendChild(b); });
    function show(which) {
      for (var k in btns) btns[k].className = "ca-tab" + (k === which ? " on" : "");
      if (engine && engine.stop) engine.stop(); engine = null;
      V.stop();
      body.textContent = "";
      if (which === "learn") learn(L, body, function () { show("test"); }, function () { if (L.live) show("live"); });
      else if (which === "live") {
        LIVE[L.live](body);
        body.appendChild(h("div", { class: "ca-row", style: "margin-top:12px" }, h("button", { class: "ca-b p", type: "button", text: "✎ Take the test →", onclick: function () { show("test"); } })));
        var m = S.lang === "zh" ? "这是实时面板，会调用真实的 CAIN 接口。点击按钮，看看真正的结果。" : "This is a live panel. It calls a real CAIN route. Press the button to see the real answer.";
        VCTX = { lesson: L, repeat: function () { V.speak(m); }, test: function () { show("test"); } };
        V.speak(m);
      }
      else quiz({ id: L.id, q: L.q, pass: PASS_MIN, lesson: L }, body, function () { refresh(); });
    }
    show("learn");
  }
  function learn(L, body, toTest, toLive) {
    var stage = h("div", { class: "ca-stage" }), cap = h("div", { class: "ca-cap", "aria-live": "polite" }), sub = h("div", { class: "ca-zh" });
    var kind = L.e.kind, htmlEngine = kind === "chain" || kind === "gate" || kind === "decay" || kind === "merkle" || kind === "compare";
    var host = htmlEngine ? h("div") : stage;
    body.appendChild(host); body.appendChild(cap); body.appendChild(sub);
    var typer = null;
    function say(t) {
      clearInterval(typer);
      if (REDUCED) { cap.innerHTML = rich(t); return; }
      var plain = t.replace(/\*\*/g, ""), k = 0; cap.innerHTML = '<span class="ca-type"></span>';
      var span = cap.firstChild;
      typer = setInterval(function () { k += 3; span.textContent = plain.slice(0, k); if (k >= plain.length) { clearInterval(typer); cap.innerHTML = rich(t); } }, 16);
    }
    engine = ENG[kind](host, L.e.cfg, { say: say });
    var sc = L.e.scenes, i = 0, auto = null;
    var oldStop = engine.stop; engine.stop = function () { clearInterval(typer); clearInterval(auto); if (oldStop) oldStop(); };
    function narrate(prefix) {
      var zhLine = (ZH[L.id] || [])[i];
      sub.textContent = S.lang === "zh" && zhLine ? "🔈 " + zhLine : "";
      V.speak((prefix || "") + (S.lang === "zh" && zhLine ? zhLine : sc[i].s));
    }
    var dots = h("div", { class: "ca-dots" }); sc.forEach(function () { dots.appendChild(h("i")); });
    var prev = h("button", { class: "ca-b ghost", type: "button", text: "◀", "aria-label": "Previous step" });
    var nextB = h("button", { class: "ca-b", type: "button", text: "Next ▶" });
    var play = h("button", { class: "ca-b ghost", type: "button", text: "⏵ Autoplay" });
    var test = h("button", { class: "ca-b p", type: "button", text: "✎ Take the test", onclick: function () { sfx.click(); toTest(); } });
    function go(k, prefix) {
      i = Math.max(0, Math.min(sc.length - 1, k));
      Array.prototype.forEach.call(dots.children, function (d, j) { d.className = j === i ? "on" : ""; });
      prev.disabled = i === 0; nextB.disabled = i === sc.length - 1;
      engine.scene(sc[i]); say(sc[i].s); narrate(prefix);
    }
    prev.addEventListener("click", function () { sfx.blip(); go(i - 1); });
    nextB.addEventListener("click", function () { sfx.blip(); go(i + 1); });
    play.addEventListener("click", function () {
      if (auto) { clearInterval(auto); auto = null; play.textContent = "⏵ Autoplay"; return; }
      play.textContent = "⏸ Pause"; sfx.click();
      auto = setInterval(function () { if (i >= sc.length - 1) { clearInterval(auto); auto = null; play.textContent = "⏵ Autoplay"; return; } sfx.blip(); go(i + 1); }, 7000);
    });
    if (sc.length > 1) body.appendChild(h("div", { class: "ca-nav" }, dots, prev, nextB, play, test));
    else body.appendChild(h("div", { class: "ca-nav" }, h("span", { style: "margin-right:auto" }), test));
    VCTX = { lesson: L, next: function () { if (i < sc.length - 1) go(i + 1); else toTest(); }, back: function () { go(i - 1); }, repeat: function () { narrate(); }, test: toTest, live: toLive };
    go(0, V.greet());
  }

  /* =================================================================== SPECIAL KEY + NOVICE EXAM + CERTIFICATE
   * After all 28 lessons are perfect, the browser asks the server for a special key (POST /api/academy/key).
   * The CAIN-42 NOVICE EXAM tab takes that key and starts a 150-question, 45-minute exam that the SERVER builds and
   * grades (academy_exam.py). 40 of the questions are live animated demos generated fresh for each exam.
   * 90% (135/150) passes; a pass can be emailed a certificate if the server has a mail server configured. */
  function allPassed() { return LESSONS.every(function (l) { return S.p[l.id] && S.p[l.id].pass; }); }
  function passedCount() { return LESSONS.filter(function (l) { return S.p[l.id] && S.p[l.id].pass; }).length; }
  function certified() { return !!(S.cert && S.cert.id); }
  function mastery() { var m = {}; LESSONS.forEach(function (l) { m[l.id] = (S.p[l.id] && S.p[l.id].best) || 0; }); return m; }
  function post(url, body, ms) { return getJSON(url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body) }, ms || 20000); }
  function serverDown(r) { return !r || r.status === 404 || r.status === 405 || r.status >= 502 || !r.body; }
  var DOWN_MSG = "The exam server is not switched on yet on this site. Your lesson progress is saved in this browser; come back soon.";

  function decodeReveal(el, text) {
    if (REDUCED) { el.textContent = text; return; }
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ234567#@$%&", k = 0;
    var t = setInterval(function () {
      k += 0.5;
      el.textContent = text.split("").map(function (c, i) { return i < k || c === "-" ? c : chars[Math.floor(Math.random() * chars.length)]; }).join("");
      if (k % 2 === 0) sfx.pkt();
      if (k >= text.length) { clearInterval(t); el.textContent = text; sfx.ok(); }
    }, 28);
  }
  function getKey(origin) {
    var win = shell("Your special exam key", "CAIN Academy · all " + LESSONS.length + " lessons perfect", origin);
    var body = h("div", { class: "ca-body" }); win.appendChild(body);
    var box = h("div", { class: "ca-keybox" }, h("p", { class: "ca-k", text: "Issuing your key" }), h("div", { class: "ca-scan" }));
    body.appendChild(box);
    function show(key) {
      box.textContent = "";
      var code = h("div", { class: "ca-key", "aria-label": "Your key" });
      var copy = h("button", { class: "ca-b", type: "button", text: "⧉ Copy key", onclick: function () { try { navigator.clipboard.writeText(key); copy.textContent = "✓ Copied"; sfx.click(); } catch (e) {} } });
      box.appendChild(h("p", { class: "ca-k", text: "Special key · CAIN-42 Novice Exam" }));
      box.appendChild(code);
      box.appendChild(h("p", { class: "ca-note", text: "Saved in this browser. Keep a copy: you can start up to 3 exams a day with it. Open the CAIN-42 NOVICE EXAM tab on the right edge of the page and enter it." }));
      box.appendChild(h("div", { class: "ca-row", style: "justify-content:center" }, copy, h("button", { class: "ca-b p", type: "button", text: "▶ Open the Novice Exam", onclick: function () { openExam(); } })));
      decodeReveal(code, key); burst(box);
      examTabState();
      V.speak(S.lang === "zh" ? "恭喜！你已经掌握了全部二十八个学习气泡。这是你的特别钥匙。打开页面右边的 CAIN-42 新手考试标签，输入钥匙，就可以开始考试：一百五十道题，四十五分钟，九十分以上才能通过。" : "Congratulations! You mastered all 28 learning bubbles. Here is your special key. Open the CAIN-42 Novice Exam tab on the right, enter the key, and start: 150 questions, 45 minutes, 90 percent to pass.");
    }
    if (S.key) { show(S.key); return; }
    post("/api/academy/key", { mastery: mastery() }).then(function (r) {
      if (r.status === 200 && r.body && r.body.key) { S.key = r.body.key; save(); show(S.key); return; }
      box.textContent = "";
      box.appendChild(h("p", { text: serverDown(r) ? DOWN_MSG : (r.body.error || "The key could not be issued.") }));
      sfx.bad();
    }, function () { box.textContent = ""; box.appendChild(h("p", { text: DOWN_MSG })); sfx.bad(); });
  }

  /* ---- animated renderers for the 40 live demo questions (they draw the server's data; they never know the answer) */
  var DEMO = {};
  DEMO.quorum = function (host, d) {
    var W = 760, H = 330, svg = svgRoot(W, H), P = [[380, 60], [150, 165], [610, 165], [380, 280]], live = [];
    for (var i = 0; i < 4; i++) for (var j = i + 1; j < 4; j++) svg.appendChild(sv("line", { x1: P[i][0], y1: P[i][1], x2: P[j][0], y2: P[j][1], class: "wire" }));
    var tags = [];
    P.forEach(function (p, i) {
      svg.appendChild(sv("circle", { cx: p[0], cy: p[1], r: 34, class: "node hot" }));
      svg.appendChild(sv("text", { x: p[0], y: p[1] + 5, "text-anchor": "middle", class: "lbl" }, d.replicas[i]));
      var t = sv("text", { x: p[0], y: p[1] + 54, "text-anchor": "middle", class: "lbl mono", style: "font-size:13px;opacity:0;transition:opacity .4s" }, "votes d=" + d.digests[i]);
      svg.appendChild(t); tags.push(t);
    });
    host.appendChild(svg);
    function run() {
      tags.forEach(function (t) { t.style.opacity = 0; });
      for (var a = 0; a < 4; a++) for (var b = 0; b < 4; b++) if (a !== b) (function (a, b) { setTimeout(function () { live.push(packet(svg, [P[a], P[b]], "hot", null, 700)); }, a * 260); })(a, b);
      setTimeout(function () { tags.forEach(function (t, i) { setTimeout(function () { t.style.opacity = 1; sfx.pkt(); }, i * 220); }); }, 1900);
    }
    run();
    return run;
  };
  function hashRows(host, d, kind) {
    var rows = kind === "chain" ? d.records : d.leaves, pinned = kind === "chain" ? d.hashes : d.leaf_hashes;
    var grid = h("div", { class: "ca-chain", style: "grid-template-columns:repeat(auto-fit,minmax(150px,1fr))" }), cells = [];
    rows.forEach(function (r, i) {
      var st = h("div", { class: "st", text: "pinned " + pinned[i].slice(0, 12) + "…" });
      var hh = h("div", { class: "h", text: "recomputed: —" });
      var b = h("div", { class: "ca-blk", style: "border-color:#2b3760;opacity:0;animation:ca-up .35s " + (i * 0.1) + "s forwards" }, h("b", { text: (kind === "chain" ? "BLOCK " : "LEAF ") + (i + 1) }), h("div", { class: "ca-mono", style: "font-size:12px;overflow-wrap:anywhere", text: r }), hh, st);
      grid.appendChild(b); cells.push({ b: b, hh: hh });
    });
    var btn = h("button", { class: "ca-b p", type: "button", style: "margin-top:10px", text: kind === "chain" ? "▶ Recompute the chain (SHA-256)" : "▶ Hash the leaves (SHA-256, 0x00 prefix)" });
    host.appendChild(h("div", { style: "padding:10px" }, grid, btn));
    if (kind === "merkle") host.firstChild.insertBefore(h("p", { class: "ca-note", style: "margin:0 0 8px", text: "Pinned root " + d.root.slice(0, 24) + "…" }), grid);
    btn.addEventListener("click", function () {
      if (!HAS_SUBTLE) { btn.textContent = "WebCrypto unavailable in this browser"; return; }
      btn.disabled = true;
      var p = Promise.resolve();
      rows.forEach(function (r, i) {
        p = p.then(function () {
          var input = kind === "chain" ? cat(i ? hexBytes(pinned[i - 1]) : new Uint8Array(32), enc.encode(r)) : cat(new Uint8Array([0]), enc.encode(r));
          cells[i].b.style.borderColor = RED; cells[i].hh.textContent = "hashing…";
          return sha(input).then(function (hv) {
            return new Promise(function (res) { setTimeout(function () {
              var x = hex(hv), ok = x === pinned[i];
              cells[i].hh.textContent = "recomputed " + x.slice(0, 12) + "…";
              cells[i].b.style.borderColor = ok ? OK : RED; cells[i].b.classList.toggle("broken", !ok);
              (ok ? sfx.pkt : sfx.bad)(); res();
            }, REDUCED ? 0 : 380); });
          });
        });
      });
      p.then(function () { btn.disabled = false; btn.textContent = "↺ Recompute again"; });
    });
  }
  function hexBytes(s) { var o = new Uint8Array(s.length / 2); for (var i = 0; i < o.length; i++) o[i] = parseInt(s.substr(i * 2, 2), 16); return o; }
  DEMO.chain = function (host, d) { hashRows(host, d, "chain"); };
  DEMO.merkle = function (host, d) { hashRows(host, d, "merkle"); };
  DEMO.salami = function (host, d) {
    var W = 760, H = 270, P = { l: 40, r: 16, t: 34, b: 34 }, svg = svgRoot(W, H), n = d.amounts.length, max = Math.max(d.window, 1500) * 1.1;
    var Y = function (v) { return P.t + (1 - v / max) * (H - P.t - P.b); }, gap = (W - P.l - P.r) / n;
    [[d.limit, WARN, "per-action limit $" + d.limit.toLocaleString()], [d.window, RED, "window budget $" + d.window.toLocaleString()]].forEach(function (z) {
      svg.appendChild(sv("line", { x1: P.l, x2: W - P.r, y1: Y(z[0]), y2: Y(z[0]), stroke: z[1], "stroke-dasharray": "5 5" }));
      svg.appendChild(sv("text", { x: P.l + 4, y: Y(z[0]) - 26, class: "sm", style: "fill:" + z[1] + ";font-weight:700" }, z[2]));
    });
    var g = sv("g"); svg.appendChild(g); host.appendChild(svg);
    function run() {
      g.textContent = "";
      d.amounts.forEach(function (a, i) {
        setTimeout(function () {
          var x = P.l + gap * i + gap / 2, r = sv("rect", { x: x - 24, y: Y(0), width: 48, height: 0, rx: 4, fill: "#ffd1d5", opacity: 0.85 });
          g.appendChild(r);
          requestAnimationFrame(function () { r.style.transition = "y .4s, height .4s"; r.setAttribute("y", Y(a)); r.setAttribute("height", Y(0) - Y(a)); });
          g.appendChild(sv("text", { x: x, y: Y(a) - 6, "text-anchor": "middle", class: "sm" }, "#" + (i + 1) + " $" + a));
          sfx.pkt();
        }, 200 + i * 380);
      });
    }
    run(); return run;
  };
  DEMO.decay = function (host, d) {
    var W = 760, H = 250, P = { l: 44, r: 20, t: 18, b: 30 }, svg = svgRoot(W, H), tmax = d.dt * 1.25;
    var X = function (t) { return P.l + t / tmax * (W - P.l - P.r); }, Y = function (v) { return P.t + (1 - v) * (H - P.t - P.b); };
    svg.appendChild(sv("line", { x1: P.l, x2: P.l, y1: P.t, y2: H - P.b, stroke: "#2b3760" }));
    svg.appendChild(sv("line", { x1: P.l, x2: W - P.r, y1: H - P.b, y2: H - P.b, stroke: "#2b3760" }));
    for (var k = 0; k <= tmax; k += d.half_life) { svg.appendChild(sv("line", { x1: X(k), x2: X(k), y1: P.t, y2: H - P.b, stroke: "#1a2342" })); svg.appendChild(sv("text", { x: X(k), y: H - 10, "text-anchor": "middle", class: "sm" }, k + "")); }
    svg.appendChild(sv("text", { x: P.l - 6, y: Y(1) + 4, "text-anchor": "end", class: "sm" }, "1.0"));
    svg.appendChild(sv("text", { x: P.l - 6, y: Y(0) + 4, "text-anchor": "end", class: "sm" }, "0"));
    var pth = "M" + X(0) + " " + Y(d.t0);
    for (var t = 1; t <= d.dt; t += Math.max(0.25, d.dt / 200)) pth += " L" + X(t) + " " + Y(d.t0 * Math.pow(2, -t / d.half_life));
    var path = sv("path", { d: pth, fill: "none", stroke: RED, "stroke-width": 3, style: "filter:drop-shadow(0 0 6px " + RED + ")" }); svg.appendChild(path);
    svg.appendChild(sv("text", { x: X(0) + 6, y: Y(d.t0) - 8, class: "sm mono", style: "fill:#fff" }, "T0 = " + d.t0.toFixed(2)));
    var q = sv("text", { x: X(d.dt), y: Y(0.5), "text-anchor": "middle", class: "lbl", style: "font-size:26px;fill:" + RED + ";opacity:0" }, "?"); svg.appendChild(q);
    svg.appendChild(sv("line", { x1: X(d.dt), x2: X(d.dt), y1: P.t, y2: H - P.b, stroke: RED, "stroke-dasharray": "3 4" }));
    host.appendChild(svg);
    function run() { var L = path.getTotalLength(); path.style.transition = "none"; path.style.strokeDasharray = L; path.style.strokeDashoffset = L; path.getBoundingClientRect(); path.style.transition = "stroke-dashoffset 1.6s ease-out"; path.style.strokeDashoffset = 0; q.style.opacity = 0; setTimeout(function () { q.style.transition = "opacity .4s"; q.style.opacity = 1; sfx.blip(); }, 1600); }
    run(); return run;
  };
  DEMO.gate = function (host, d) {
    var s = d.inputs, wrap = h("div", { class: "ca-toggles" });
    [["Identity", s.identity], ["Policy", s.policy === "none" ? "NO MATCH" : "MATCH: " + s.policy], ["Risk screen", s.risk], ["Trust history", s.trust === "none" ? "NONE YET" : "ESTABLISHED"]].forEach(function (x, i) {
      wrap.appendChild(h("div", { class: "ca-tg", style: "opacity:0;animation:ca-in .45s " + (i * 0.18) + "s forwards" }, h("span", { text: x[0] }), h("b", { class: "ca-mono", style: "font-size:15px;color:#fff", text: String(x[1]).toUpperCase() })));
    });
    host.appendChild(h("div", { style: "padding:12px" }, wrap, h("div", { style: "text-align:center;margin-top:12px" }, h("span", { class: "ca-verdict hold", style: "animation:ca-glow 1.2s infinite", text: "VERDICT = ?" }))));
  };
  DEMO.delegation = function (host, d) {
    var row = h("div", { class: "ca-hops" });
    d.hops.forEach(function (hp, i) {
      if (i) row.appendChild(h("span", { class: "ca-hoparrow", style: "animation-delay:" + (i * 0.35 - 0.15) + "s", text: "→" }));
      row.appendChild(h("div", { class: "ca-hop", style: "animation-delay:" + (i * 0.35) + "s" }, h("b", { text: hp.who }), h("span", { class: "ca-mono", text: hp.scope.join(" + ") }), h("span", { class: "ca-mono", text: "≤ $" + hp.limit.toLocaleString() })));
    });
    host.appendChild(h("div", { style: "padding:12px;overflow-x:auto" }, row));
  };
  DEMO.pipeline = function (host, d) {
    var W = 760, per = 7, rows = Math.ceil(d.stages.length / per), H = rows * 110 + 20, svg = svgRoot(W, H), pos = [], gap = (W - 20) / per;
    d.stages.forEach(function (st, i) {
      var r = Math.floor(i / per), c = i % per; if (r % 2) c = per - 1 - c;
      var x = 10 + gap * c + gap / 2, y = 60 + r * 110; pos.push([x, y]);
    });
    for (var i = 1; i < pos.length; i++) svg.appendChild(sv("line", { x1: pos[i - 1][0], y1: pos[i - 1][1], x2: pos[i][0], y2: pos[i][1], class: "wire" }));
    var boxes = d.stages.map(function (st, i) {
      var b = sv("rect", { x: pos[i][0] - 46, y: pos[i][1] - 22, width: 92, height: 44, rx: 9, class: "node" }); svg.appendChild(b);
      svg.appendChild(sv("text", { x: pos[i][0], y: pos[i][1] + 4, "text-anchor": "middle", class: "lbl", style: "font-size:11.5px" }, st));
      return b;
    });
    host.appendChild(svg);
    var live = null;
    function run() {
      boxes.forEach(function (b) { b.setAttribute("class", "node"); });
      if (live) live.kill();
      var path = pos.slice(0, d.blocked_at + 1);
      if (path.length < 2) path = [[pos[0][0] - 60, pos[0][1]], pos[0]];
      live = packet(svg, path, "bad", function () { boxes[d.blocked_at].setAttribute("class", "node bad"); }, 380);
    }
    run(); return run;
  };

  var exam = null; // {id, qs, ans:[], deadline, i, timer}
  function examTabState() {
    var t = document.querySelector(".ca-examtab");
    if (t) { t.classList.toggle("unlocked", !!S.key); var lk = t.querySelector(".lk"); if (lk) lk.textContent = certified() ? "🎓" : "★"; }
  }

  /* =================================================================== USE CAIN-42 FREE TODAY (getting started)
   * Every open-source link plus the 100 most common getting-started questions (cain-free-faq.json, built by
   * scripts/site/build_free_faq.py). Nothing here calls a paid service. */
  var FAQ = null;
  function openFree(origin) {
    S.seen = 1; save();
    var win = shell("Use CAIN-42 free today", "Open source · Apache-2.0 · no account · no card", origin);
    var body = h("div", { class: "ca-body ca-free" }); win.appendChild(body);
    body.appendChild(h("p", { class: "ca-free-lede", text: "CAIN-42 software is proprietary. Use the hosted service with a free account, and check our signed evidence with the standalone verifiers." }));
    var links = [
      ["Create a free account", "/signup", "Use the hosted service."],
      ["✓ Verify CAIN-42 in 60 seconds", "/verification-center/", "One command checks our public proof on your machine."],
      ["⚑ Every claim, with its evidence", "/evidence/claim-evidence/index.html", "Including what we do not do yet."],
      ["$ $1,000 forgery challenge", "/proofloop-bounty.html", "Break our verifier and get paid."],
      ["🤗 Use it on Hugging Face", "/hf-space.html", "The same tools in the CAIN-42 Space."]
    ];
    var grid = h("div", { class: "ca-free-grid" });
    links.forEach(function (l) { grid.appendChild(h("a", { class: "ca-free-card", href: l[1] }, h("b", { text: l[0] }), h("span", { text: l[2] }))); });
    body.appendChild(grid);
    body.appendChild(h("p", { class: "ca-free-h", text: "100 questions people ask to get started" }));
    var q = h("input", { class: "ca-name ca-free-q", type: "search", placeholder: "Search the questions (for example: install, Windows, CI, accuracy, free)", "aria-label": "Search the getting-started questions" });
    body.appendChild(q);
    var list = h("div", { class: "ca-free-faq" }, h("p", { class: "ca-note", text: "Loading the questions…" }));
    body.appendChild(list);
    var exam = h("button", { class: "ca-b", type: "button", text: "🎓 Want to go deeper? Take the CAIN-42 Novice Exam" });
    exam.addEventListener("click", function () { openExam(); });
    body.appendChild(h("div", { class: "ca-row ca-free-exam" }, exam));
    function draw(filter) {
      list.innerHTML = "";
      var f = (filter || "").toLowerCase().trim(), cat = null, shown = 0;
      FAQ.forEach(function (x) {
        if (f && (x.q + " " + x.a + " " + x.cat).toLowerCase().indexOf(f) < 0) return;
        if (x.cat !== cat) { cat = x.cat; list.appendChild(h("p", { class: "ca-free-cat", text: cat })); }
        var d = h("details", { class: "ca-free-item" }, h("summary", { text: x.q }), h("p", { text: x.a }));
        list.appendChild(d); shown++;
      });
      if (!shown) list.appendChild(h("p", { class: "ca-note", text: "No question matches. Ask us: firmeai2026@gmail.com" }));
    }
    var go = function () { draw(q.value); };
    q.addEventListener("input", go);
    if (FAQ) draw(""); else fetch("/cain-free-faq.json", { cache: "no-cache" }).then(function (r) { return r.json(); })
      .then(function (j) { FAQ = j; draw(q.value); })
      .catch(function () { list.innerHTML = ""; list.appendChild(h("p", { class: "ca-note", text: "The questions could not load. See /docs" })); });
    V.speak(S.lang === "zh" ? "免费使用 CAIN-42。请使用托管服务。" : "Use CAIN-42 free today. Use the hosted service.");
  }
  function openExam(origin) {
    S.seen = 1; save(); showHud();
    if (exam && exam.deadline > Date.now() / 1000 && !exam.done) { runExam(); return; }
    var win = shell("CAIN-42 Novice Exam", "150 questions · 45 minutes · 90% to pass · 40 live animated demos", origin);
    var body = h("div", { class: "ca-body" }); win.appendChild(body);
    var box = h("div", { class: "ca-keybox" });
    box.appendChild(h("p", { class: "ca-k", text: "Enter your special key" }));
    var input = h("input", { class: "ca-name ca-mono", type: "text", spellcheck: "false", autocomplete: "off", placeholder: "CAIN42-NOV-XXXX-XXXX-XXXX-XXXX", "aria-label": "Special key", style: "max-width:460px;text-transform:uppercase;letter-spacing:.06em" });
    input.value = S.key || "";
    var go = h("button", { class: "ca-b p", type: "button", text: "▶ Start the 45-minute exam" });
    var msg = h("p", { class: "ca-note" });
    box.appendChild(h("div", { class: "ca-row", style: "justify-content:center" }, input, go));
    box.appendChild(msg);
    box.appendChild(h("ul", { class: "ca-rules" },
      h("li", { text: "150 questions: 110 multiple-choice and true/false, 40 live animated demos you must read on the spot." }),
      h("li", { text: "45 minutes, about 18 seconds a question. The clock does not stop, and a late submission cannot pass." }),
      h("li", { text: "You need 135 of 150 (90%). The server grades it; no answers are ever sent to your browser." }),
      h("li", { text: "Pass and the certificate can be emailed to you. Each key can start 3 exams a day." })));
    if (!S.key) box.appendChild(h("p", { class: "ca-note", text: allPassed() ? "You've mastered all 28 bubbles: get your key first." : "No key yet. Score 3/3 on all 28 learning bubbles on this page (" + passedCount() + " of 28 done) and the key is issued to you." }));
    if (!S.key && allPassed()) box.appendChild(h("button", { class: "ca-b", type: "button", text: "🔑 Get my special key", onclick: function () { getKey(); } }));
    body.appendChild(box);
    V.speak(S.lang === "zh" ? "这是 CAIN-42 新手考试。输入你的特别钥匙。一百五十道题，四十五分钟，必须答对百分之九十。" : "This is the CAIN-42 Novice Exam. Enter your special key. 150 questions, 45 minutes, 90 percent to pass.");
    go.addEventListener("click", function () {
      var k = input.value.trim().toUpperCase();
      if (!/^CAIN42-NOV-/.test(k)) { msg.textContent = "Enter the key that starts with CAIN42-NOV-."; sfx.bad(); input.focus(); return; }
      go.disabled = true; msg.textContent = "Starting your exam…";
      post("/api/academy/exam/start", { key: k }).then(function (r) {
        go.disabled = false;
        if (r.status === 200 && r.body && r.body.questions) {
          S.key = k; save();
          var b = r.body, skew = Date.now() / 1000 - b.started_at;
          exam = { id: b.exam_id, qs: b.questions, ans: b.questions.map(function () { return null; }), deadline: b.deadline + skew, i: 0, dir: 1, done: false };
          try { sessionStorage.setItem("cain-academy-exam", JSON.stringify(exam)); } catch (e) {}
          sfx.open(); runExam();
          return;
        }
        msg.textContent = serverDown(r) ? DOWN_MSG : (r.body.error || "The exam could not start."); sfx.bad();
      }, function () { go.disabled = false; msg.textContent = DOWN_MSG; sfx.bad(); });
    });
  }
  function fmt(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
  function runExam() {
    var win = shell("CAIN-42 Novice Exam", "Server-graded · 135 of 150 to pass", null);
    var body = h("div", { class: "ca-body" }); win.appendChild(body);
    var PACE = 18;
    var big = h("div", { class: "ca-clock" }), bigT = h("b"), paceT = h("span"), ring = h("div", { class: "ca-pace" });
    ring.innerHTML = '<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" stroke="#1a2342" stroke-width="10" fill="none"/><circle class="arc" cx="60" cy="60" r="52" stroke="' + RED + '" stroke-width="10" fill="none" stroke-linecap="round" transform="rotate(-90 60 60)"/></svg>';
    ring.appendChild(paceT);
    big.appendChild(h("div", null, h("small", { text: "TIME LEFT" }), bigT));
    big.appendChild(ring);
    var prog = h("div", { class: "ca-eprog" }), stage = h("div", { class: "ca-estage" });
    var grid = h("div", { class: "ca-egrid", hidden: "" });
    var nav = h("div", { class: "ca-nav" });
    body.appendChild(big); body.appendChild(prog); body.appendChild(grid); body.appendChild(stage); body.appendChild(nav);
    var arc = ring.querySelector(".arc"), C = 2 * Math.PI * 52, qStart = Date.now(), replay = null, lastTick = -1;
    arc.setAttribute("stroke-dasharray", C);
    function persist() { try { sessionStorage.setItem("cain-academy-exam", JSON.stringify(exam)); } catch (e) {} }
    function answered() { return exam.ans.filter(function (a) { return a !== null; }).length; }
    function drawProg() { prog.textContent = "Question " + (exam.i + 1) + " of " + exam.qs.length + " · answered " + answered() + " · "; prog.appendChild(h("button", { class: "ca-vb", type: "button", text: grid.hidden ? "▦ All 150" : "▦ Hide grid", onclick: function () { grid.hidden = !grid.hidden; drawGrid(); drawProg(); } })); }
    function drawGrid() {
      if (grid.hidden) return; grid.textContent = "";
      exam.qs.forEach(function (q, k) { grid.appendChild(h("button", { type: "button", class: (exam.ans[k] !== null ? "a" : "") + (k === exam.i ? " on" : "") + (q.type === "demo" ? " d" : ""), title: "Question " + (k + 1), text: String(k + 1), onclick: function () { show(k); } })); });
    }
    function tick() {
      if (!portal || exam.done) { clearInterval(exam.timer); return; }
      var left = exam.deadline - Date.now() / 1000;
      bigT.textContent = fmt(left);
      big.classList.toggle("warn", left < 300); big.classList.toggle("crit", left < 60);
      var qLeft = PACE - (Date.now() - qStart) / 1000;
      paceT.textContent = qLeft > 0 ? Math.ceil(qLeft) + "s" : "+" + Math.ceil(-qLeft) + "s";
      arc.setAttribute("stroke-dashoffset", C * (1 - Math.max(0, qLeft) / PACE));
      ring.classList.toggle("over", qLeft <= 0);
      var whole = Math.ceil(left);
      if (whole !== lastTick && (left < 60 || qLeft < 5 && qLeft > 0)) { tone(left < 60 ? 1200 : 880, 0.04, "square", 0.08); }
      lastTick = whole;
      if (left <= 0) { clearInterval(exam.timer); finish(true); }
    }
    function show(k) {
      exam.dir = k >= exam.i ? 1 : -1; exam.i = Math.max(0, Math.min(exam.qs.length - 1, k)); persist();
      qStart = Date.now(); replay = null;
      var q = exam.qs[exam.i];
      var old = stage.firstChild;
      var card = h("div", { class: "ca-card ca-ecard " + (exam.dir > 0 ? "inr" : "inl") });
      card.appendChild(h("p", { class: "ca-qk", text: "Question " + q.n + " · " + (q.type === "demo" ? "LIVE ANIMATED DEMO · " + q.kind : q.type === "tf" ? "true or false" : "choose one") }));
      card.appendChild(h("h4", { text: q.text }));
      if (q.type === "demo") {
        var dh = h("div", { class: "ca-stage", style: "margin-bottom:12px" });
        card.appendChild(dh);
        try { replay = DEMO[q.kind](dh, q.data); } catch (e) { dh.appendChild(h("p", { class: "ca-note", text: "This demo could not draw here: " + e.message })); }
        if (replay) card.appendChild(h("button", { class: "ca-vb", type: "button", style: "margin:-4px 0 10px", text: "↺ Replay the animation", onclick: function () { sfx.click(); replay(); } }));
      }
      var opts = h("div", { class: "ca-opts" + (q.type === "tf" ? " tf" : "") });
      q.options.forEach(function (o, j) {
        var b = h("button", { class: "ca-opt" + (exam.ans[exam.i] === j ? " pick" : ""), type: "button", style: "animation-delay:" + (j * 0.06) + "s" }, h("kbd", { text: q.type === "tf" ? (j ? "F" : "T") : "ABCDEFGHI"[j] }), h("span", { text: o }));
        b.addEventListener("click", function () {
          exam.ans[exam.i] = j; persist(); sfx.click();
          Array.prototype.forEach.call(opts.children, function (c) { c.classList.remove("pick"); });
          b.classList.add("pick"); burstSmall(b);
          drawProg(); drawGrid();
          setTimeout(function () { if (exam.i < exam.qs.length - 1 && exam.qs[exam.i] === q) show(exam.i + 1); }, REDUCED ? 0 : 420);
        });
        opts.appendChild(b);
      });
      card.appendChild(opts);
      if (old) { old.classList.add(exam.dir > 0 ? "outl" : "outr"); setTimeout(function () { if (old.parentNode) old.remove(); }, 380); }
      stage.appendChild(card);
      drawProg(); drawGrid(); sfx.blip();
      VCTX = {
        answer: function (j) { if (opts.children[j]) opts.children[j].click(); },
        tf: q.type === "tf" ? function (v) { opts.children[v ? 0 : 1].click(); } : null,
        next: function () { show(exam.i + 1); }, back: function () { show(exam.i - 1); },
        repeat: function () { V.speak(S.lang === "zh" ? "第" + q.n + "题。" : "Question " + q.n + ". " + q.text); }
      };
      if (S.voice && exam.i % 10 === 0) V.speak(S.lang === "zh" ? "第" + q.n + "题。加快速度！" : "Question " + q.n + ". Keep moving!");
    }
    function burstSmall(b) { if (REDUCED) return; for (var i = 0; i < 8; i++) { var a = Math.random() * 6.28, s = h("span", { class: "ca-burst", style: "left:50%;top:50%;background:" + RED + ";--bx:" + Math.cos(a) * 50 + "px;--by:" + Math.sin(a) * 30 + "px" }); b.appendChild(s); setTimeout(function (s) { return function () { s.remove(); }; }(s), 900); } }
    var prev = h("button", { class: "ca-b ghost", type: "button", text: "◀ Back", onclick: function () { show(exam.i - 1); } });
    var next = h("button", { class: "ca-b", type: "button", text: "Skip ▶", onclick: function () { show(exam.i + 1); } });
    var sub = h("button", { class: "ca-b p", type: "button", text: "✔ Submit exam", onclick: function () {
      var left = exam.qs.length - answered();
      if (left && !confirm(left + " questions are unanswered and will count as wrong. Submit now?")) return;
      finish(false);
    } });
    nav.appendChild(h("span", { style: "margin-right:auto" })); nav.appendChild(prev); nav.appendChild(next); nav.appendChild(sub);
    function onKeys(e) {
      if (!portal || exam.done || /input|textarea/i.test((e.target && e.target.tagName) || "")) return;
      var q = exam.qs[exam.i], k = e.key.toLowerCase(), idx = "abcdefghi".indexOf(k);
      if (q.type === "tf" && (k === "t" || k === "f")) idx = k === "t" ? 0 : 1;
      if (/^[1-9]$/.test(k)) idx = +k - 1;
      if (idx >= 0 && idx < q.options.length) { e.preventDefault(); VCTX.answer(idx); }
      if (e.key === "ArrowRight") show(exam.i + 1); if (e.key === "ArrowLeft") show(exam.i - 1);
    }
    document.addEventListener("keydown", onKeys);
    function finish(timeUp) {
      if (exam.done) return; exam.done = true; persist();
      clearInterval(exam.timer); document.removeEventListener("keydown", onKeys);
      body.textContent = "";
      body.appendChild(h("div", { class: "ca-result" }, h("div", { class: "ca-stamp pass", text: timeUp ? "TIME" : "GRADING" }), h("p", { class: "ca-note", text: "The server is grading all 150 answers…" }), h("div", { class: "ca-scan" })));
      V.speak(S.lang === "zh" ? (timeUp ? "时间到！" : "") + "正在评分。" : (timeUp ? "Time's up! " : "") + "Grading your exam.");
      post("/api/academy/exam/submit", { exam_id: exam.id, answers: exam.ans }, 30000).then(function (r) {
        if (r.status === 200 && r.body && r.body.ok) { try { sessionStorage.removeItem("cain-academy-exam"); } catch (e) {} examResult(body, r.body); return; }
        exam.done = false;
        body.textContent = ""; body.appendChild(h("p", { text: (r.body && r.body.error) || "Submission failed. Your answers are kept in this tab; try again." }));
        body.appendChild(h("button", { class: "ca-b p", type: "button", text: "↺ Submit again", onclick: function () { finish(timeUp); } }));
      }, function () {
        exam.done = false;
        body.textContent = ""; body.appendChild(h("p", { text: "Network error while submitting. Your answers are kept in this tab." }));
        body.appendChild(h("button", { class: "ca-b p", type: "button", text: "↺ Submit again", onclick: function () { finish(timeUp); } }));
      });
    }
    exam.timer = setInterval(tick, 250); tick();
    show(exam.i || 0);
  }
  function examResult(body, r) {
    body.textContent = "";
    var pass = r.passed, C = 2 * Math.PI * 60, pct = h("div", { class: "ca-pct", text: "0%" });
    var ring = h("div", { class: "ca-ring", html: '<svg viewBox="0 0 150 150" class="ca-ring"><circle cx="75" cy="75" r="60" stroke="#1a2342" stroke-width="10" fill="none"/><circle cx="75" cy="75" r="60" stroke="' + (pass ? OK : RED) + '" stroke-width="10" fill="none" stroke-linecap="round" transform="rotate(-90 75 75)" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '" style="transition:stroke-dashoffset 1.6s ease-out;filter:drop-shadow(0 0 8px ' + (pass ? OK : RED) + ')"/><text x="75" y="84" text-anchor="middle" style="font:800 28px ui-monospace,monospace;fill:#eef1f8">' + r.score + "/" + r.total + "</text></svg>" });
    var res = h("div", { class: "ca-result" }, ring, pct, h("div", { class: "ca-stamp " + (pass ? "pass" : "fail"), text: pass ? "NOVICE CERTIFIED" : "NOT YET" }),
      h("p", { class: "ca-note", text: pass ? "You passed the CAIN-42 Novice Exam. Certificate ID " + r.cert_id + "." : (r.note || "You need " + r.pass_score + " of " + r.total + " (90%). Study the bubbles again; each key can start 3 exams a day.") }));
    body.appendChild(res);
    setTimeout(function () { var c = ring.querySelectorAll("circle")[1]; if (c) c.style.strokeDashoffset = C * (1 - r.score / r.total); }, 60);
    var k = 0, target = r.percent; var ct = setInterval(function () { k = Math.min(target, k + target / 40); pct.textContent = k.toFixed(1) + "%"; if (k >= target) clearInterval(ct); }, 40);
    setTimeout(function () {
      (pass ? sfx.cert : sfx.fail)(); if (pass) burst(res);
      V.speak(S.lang === "zh" ? (pass ? "恭喜你！你的成绩是百分之" + r.percent + "。你通过了 CAIN-42 新手考试！输入你的名字和邮箱，领取证书。" : "你的成绩是百分之" + r.percent + "。需要百分之九十才能通过。再学习一遍，下次一定可以！")
                              : (pass ? "Congratulations! You scored " + r.percent + " percent and passed the CAIN-42 Novice Exam. Enter your name and email to receive your certificate." : "You scored " + r.percent + " percent. You need 90 percent. Study the bubbles again and retry."));
    }, 1700);
    if (!pass) { res.appendChild(h("div", { class: "ca-row", style: "justify-content:center" }, h("button", { class: "ca-b p", type: "button", text: "↺ Start a new exam", onclick: function () { exam = null; openExam(); } }))); return; }
    var name = h("input", { class: "ca-name", type: "text", maxlength: "60", placeholder: "Name for the certificate", "aria-label": "Name" });
    var email = h("input", { class: "ca-name", type: "email", maxlength: "254", placeholder: "Email to send it to", "aria-label": "Email" });
    name.value = S.name || "";
    var send = h("button", { class: "ca-b p", type: "button", text: "✉ Email my certificate" }), m = h("p", { class: "ca-note" }), out = h("div", { class: "ca-certout" });
    res.appendChild(h("div", { class: "ca-row", style: "justify-content:center" }, name, email, send)); res.appendChild(m); res.appendChild(out);
    send.addEventListener("click", function () {
      if (!name.value.trim()) { name.focus(); sfx.bad(); return; }
      send.disabled = true; m.textContent = "Sending…";
      post("/api/academy/exam/email", { exam_id: r.exam_id, name: name.value.trim(), email: email.value.trim() }, 30000).then(function (e) {
        send.disabled = false;
        if (e.status !== 200 || !e.body || !e.body.ok) { m.textContent = (e.body && e.body.error) || "Could not send."; sfx.bad(); return; }
        var b = e.body;
        S.name = b.name; S.cert = { id: b.cert_id, score: b.score, total: b.total, name: b.name, issued: b.issued, verify: b.verify_url }; save(); refresh();
        m.textContent = b.emailed ? "✓ Sent to " + email.value.trim() + ". Anyone can check it at " + b.verify_url : "Not emailed: " + b.reason + ". Your certificate is recorded on the server; download it below. Check it at " + b.verify_url;
        (b.emailed ? sfx.ok : sfx.blip)();
        V.speak(S.lang === "zh" ? (b.emailed ? "证书已经发送到你的邮箱。" : "邮件没有发送：这个网站还没有配置邮件服务器。你可以在下面下载证书。") : (b.emailed ? "Your certificate is on its way to your inbox." : "It wasn't emailed: this site has no mail server configured yet. Download your certificate below."));
        drawCert(out, S.cert);
        out.appendChild(h("p", { style: "margin-top:12px" }, h("a", { class: "ca-b p", href: "/academy-student.html", text: "🎓 Get your free student key and continue in the CAIN-42 Academy →" })));
      }, function () { send.disabled = false; m.textContent = "Network error. Try again."; sfx.bad(); });
    });
  }

  function openCert(origin) {
    S.seen = 1; save(); showHud();
    var win = shell("CAIN-42 Novice Certificate", "CAIN Academy · " + passedCount() + " of " + LESSONS.length + " lessons perfect" + (certified() ? " · CERTIFIED" : ""), origin);
    var body = h("div", { class: "ca-body" }); win.appendChild(body);
    var box = h("div", { class: "ca-certbox" });
    box.appendChild(h("p", { class: "ca-k", text: "Earn your CAIN-42 novice certificate" }));
    box.appendChild(h("ol", { class: "ca-steps" },
      h("li", { class: allPassed() ? "done" : "", text: "Score a perfect 3/3 on all " + LESSONS.length + " learning bubbles (" + passedCount() + " done)." }),
      h("li", { class: S.key ? "done" : "", text: "Receive your special key." }),
      h("li", { class: certified() ? "done" : "", text: "Open the CAIN-42 NOVICE EXAM tab, enter the key, and score 90%+ on 150 questions in 45 minutes." }),
      h("li", { class: certified() ? "done" : "", text: "Get the certificate by email (and as a download)." })));
    var grid = h("div", { class: "ca-badges" });
    LESSONS.forEach(function (l, i) {
      var p = S.p[l.id], b = h("button", { class: "ca-badge" + (p && p.pass ? " pass" : ""), type: "button" },
        h("div", { class: "ca-orb" }, h("span", { text: String(i + 1) })), h("small", { text: l.title }), h("i", { text: p ? (p.pass ? "PERFECT " : "BEST ") + p.best + "/3" : "NOT STARTED" }));
      b.addEventListener("click", function () { closePortal(); openLesson(l); });
      grid.appendChild(b);
    });
    box.appendChild(grid);
    var out = h("div", { class: "ca-certout" }), say;
    if (certified()) {
      box.appendChild(h("p", { text: "Certified: " + S.cert.name + " · " + S.cert.score + "/" + S.cert.total + " · " + S.cert.issued + ". Check it at " + S.cert.verify }));
      drawCert(out, S.cert);
      say = S.lang === "zh" ? "你已经是 CAIN-42 认证新手了！" : "You're a certified CAIN-42 novice!";
    } else if (allPassed()) {
      box.appendChild(h("div", { class: "ca-row" }, S.key ? null : h("button", { class: "ca-b p", type: "button", text: "🔑 Get my special key", onclick: function () { getKey(); } }), h("button", { class: "ca-b p", type: "button", text: "▶ Open the Novice Exam", onclick: function () { openExam(); } })));
      say = S.lang === "zh" ? "二十八课全部满分！领取你的特别钥匙，然后参加新手考试。" : "All 28 lessons perfect! Get your special key, then take the Novice Exam.";
    } else {
      var nx = LESSONS.filter(function (l) { return !(S.p[l.id] && S.p[l.id].pass); });
      box.appendChild(h("button", { class: "ca-b p", type: "button", text: "Take me to the next bubble ↓", onclick: function () { closePortal(); jump(nx[0]); } }));
      say = S.lang === "zh" ? "还有" + nx.length + "课需要满分。全部满分之后，你会拿到特别钥匙，参加新手考试。" : nx.length + " lessons still need a perfect score. Then you'll receive your special key for the Novice Exam.";
    }
    box.appendChild(out);
    box.appendChild(h("p", { class: "ca-note", text: "Lesson mastery is checked in your browser; the exam is graded on the server, and a passed exam's certificate can be checked by its ID. A learning certificate, not a professional or regulatory credential." }));
    body.appendChild(box);
    VCTX = { repeat: function () { V.speak(say); } };
    V.speak(V.greet() + say);
  }
  function drawCert(out, cert) {
    var c = document.createElement("canvas"), W = 1600, H = 1000; c.width = W; c.height = H;
    var x = c.getContext("2d");
    var g = x.createRadialGradient(W / 2, 0, 50, W / 2, H / 2, 1000); g.addColorStop(0, "#2a050c"); g.addColorStop(1, "#060a17");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.strokeStyle = "rgba(255,42,61,.12)"; x.lineWidth = 1;
    for (var i = 0; i < 40; i++) { x.beginPath(); var yy = 40 + i * 24; x.moveTo(0, yy); x.lineTo(160 + (i * 37) % 300, yy); x.lineTo(200 + (i * 37) % 300, yy + 20); x.stroke(); x.beginPath(); x.moveTo(W, yy); x.lineTo(W - 160 - (i * 53) % 300, yy); x.lineTo(W - 200 - (i * 53) % 300, yy - 20); x.stroke(); }
    x.shadowColor = RED; x.shadowBlur = 30; x.strokeStyle = RED; x.lineWidth = 4; x.strokeRect(36, 36, W - 72, H - 72); x.shadowBlur = 0;
    x.strokeStyle = "rgba(255,42,61,.45)"; x.lineWidth = 1.5; x.strokeRect(54, 54, W - 108, H - 108);
    function text(t, y, font, col, blur) { x.font = font; x.fillStyle = col; x.textAlign = "center"; x.shadowColor = RED; x.shadowBlur = blur || 0; x.fillText(t, W / 2, y); x.shadowBlur = 0; }
    var img = new Image();
    img.onload = img.onerror = function () {
      try { x.shadowColor = RED; x.shadowBlur = 40; x.drawImage(img, W / 2 - 60, 90, 120, 120); x.shadowBlur = 0; } catch (e) {}
      text("CAIN-42 ACADEMY", 270, "700 26px ui-monospace,Menlo,monospace", "#ff5a67", 12);
      text("Novice Certificate", 360, "800 76px Inter,system-ui,sans-serif", "#ffffff", 24);
      text("This certifies that", 440, "400 26px Inter,system-ui,sans-serif", "#b4bdd6");
      text(cert.name, 530, "700 64px Inter,system-ui,sans-serif", "#ffffff", 18);
      text("scored a perfect 3/3 on all " + LESSONS.length + " CAIN-42 lessons and passed the CAIN-42 Novice Exam", 600, "400 25px Inter,system-ui,sans-serif", "#b4bdd6");
      text("Exam " + cert.score + " / " + cert.total + " (" + (100 * cert.score / cert.total).toFixed(1) + "%)  ·  150 questions in 45 minutes  ·  issued " + cert.issued, 668, "700 25px ui-monospace,Menlo,monospace", "#eef1f8");
      text("CAIN Studio · FIRME AI CORPORATION", 760, "600 26px Inter,system-ui,sans-serif", "#ff5a67", 8);
      text("Certificate ID " + cert.id, 830, "400 20px ui-monospace,Menlo,monospace", "#7d87a6");
      text("Check it: " + cert.verify, 866, "400 18px ui-monospace,Menlo,monospace", "#7d87a6");
      text("A learning certificate for the CAIN-42 homepage course. Not a professional or regulatory credential.", 925, "400 16px Inter,system-ui,sans-serif", "#7d87a6");
      out.textContent = "";
      out.appendChild(c);
      var dl = h("button", { class: "ca-b p", type: "button", style: "margin-top:12px", text: "⬇ Download PNG" });
      dl.addEventListener("click", function () {
        sfx.click();
        c.toBlob(function (b) { if (!b) return; var a = h("a", { href: URL.createObjectURL(b), download: "cain-42-novice-certificate.png" }); document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }, "image/png");
      });
      out.appendChild(dl);
    };
    img.src = ICON;
  }

  /* =================================================================== BUBBLES + HUD */
  var layer = null, floats = [], certFloat = null, hud = null, hudPanel = null, hudCount = null;
  function nextLesson(L) { var i = LESSONS.indexOf(L); return LESSONS[i + 1] || null; }
  function jump(L) {
    var f = floats.filter(function (f) { return f.L === L; })[0];
    if (!f) return;
    if (S.hide[L.id] || S.all) { delete S.hide[L.id]; S.all = 0; save(); refresh(); }
    f.el.classList.remove("gone");
    window.scrollTo({ top: Math.max(0, parseFloat(f.el.style.top) - 160), behavior: REDUCED ? "auto" : "smooth" });
    setTimeout(function () { f.el.classList.add("in"); var b = f.el.querySelector(".ca-bubble"); if (b) b.focus({ preventScroll: true }); }, 700);
  }
  function makeFloat(L, i) {
    var r = rng(9301 + i * 7919);
    var side = i === 0 ? "r" : (r() < 0.5 ? "l" : "r");
    var st = h("span", { class: "ca-st", text: "" });
    var bub = h("button", { class: "ca-bubble", type: "button", "aria-label": "Open lesson " + (i + 1) + ": " + L.title },
      h("small", { text: "Lesson " + (i + 1) + "/" + LESSONS.length + " · " + L.k }), h("b", { text: L.title }), h("em", { text: L.tease }), h("span", { class: "ca-go", text: "▶ Learn + test · 🔈 中文 / EN voice" }), st, h("span", { class: "ca-shine" }));
    for (var sp = 0; sp < 3; sp++) bub.appendChild(h("span", { class: "ca-spark", style: "--d:" + (5 + sp * 1.7) + "s;--dl:-" + (sp * 1.9) + "s;--rx:" + (150 + sp * 6) + "px" }));
    var dis = h("button", { class: "ca-dis", type: "button", title: "Hide this bubble", "aria-label": "Hide this learning bubble", text: "×" });
    var el = h("div", { class: "ca-float " + side },
      h("div", { class: "ca-crest" }, h("img", { src: ICON, alt: "CAIN-42", width: "20", height: "20" }), "Earn your CAIN-42 novice certificate today!"),
      bub, dis);
    bub.addEventListener("click", function () { var rc = bub.getBoundingClientRect(); openLesson(L, [rc.left + rc.width / 2, rc.top + rc.height / 2]); });
    dis.addEventListener("click", function () { S.hide[L.id] = 1; save(); el.classList.add("gone"); showHud(); });
    layer.appendChild(el);
    return { L: L, el: el, st: st, side: side, r: r() , r2: r() };
  }
  function place() {
    var vw = document.documentElement.clientWidth, sx = window.scrollX || 0, sy = window.scrollY || 0;
    floats.concat(certFloat ? [certFloat] : []).forEach(function (f) {
      var a = document.getElementById(f.at || f.L.at);
      if (!a) { f.el.classList.add("gone"); return; }
      var rc = a.getBoundingClientRect();
      if (!rc.height) { f.el.style.display = "none"; return; }
      f.el.style.display = "";
      var w = f.el.offsetWidth || 290, top = rc.top + sy + 12 + f.r2 * Math.min(140, Math.max(0, rc.height * 0.2));
      var left = f.side === "l" ? Math.max(8, rc.left + sx + 8 + f.r * vw * 0.04) : Math.min(vw - w - 56, rc.right + sx - w - 56 - f.r * vw * 0.04);  // keep clear of the exam tab
      if (vw < 640) left = f.side === "l" ? 8 : vw - w - 44;
      f.el.style.top = Math.round(top) + "px"; f.el.style.left = Math.round(left) + "px";
    });
  }
  function refresh() {
    floats.forEach(function (f) {
      var p = S.p[f.L.id];
      f.st.textContent = p ? (p.pass ? "✓ 3/3" : p.best + "/3") : "";
      f.st.className = "ca-st" + (p && p.pass ? " pass" : "");
      f.st.style.display = p ? "" : "none";
      f.el.classList.toggle("gone", !!(S.all || S.hide[f.L.id]));
    });
    if (certFloat) {
      certFloat.el.classList.toggle("gone", !!S.all);
      certFloat.b.textContent = certified() ? "Certified! Open your certificate" : allPassed() ? "All " + LESSONS.length + " perfect: take the Novice Exam" : passedCount() + " of " + LESSONS.length + " lessons perfect · then the 150-question exam";
    examTabState();
    }
    if (hudCount) hudCount.textContent = passedCount() + "/" + LESSONS.length;
    if (hud) drawRing();
    place();
  }
  var ringArc = null;
  function drawRing() { if (ringArc) { var C = 2 * Math.PI * 14; ringArc.setAttribute("stroke-dasharray", C); ringArc.setAttribute("stroke-dashoffset", C * (1 - passedCount() / LESSONS.length)); } }
  function showHud() {
    if (hud) { hud.hidden = false; refresh(); return; }
    hud = h("div", { class: "ca-hud" });
    var btn = h("button", { class: "ca-hud-btn", type: "button", "aria-expanded": "false", "aria-label": "CAIN Academy progress" });
    btn.innerHTML = '<svg viewBox="0 0 34 34"><circle cx="17" cy="17" r="14" fill="none" stroke="#2b3760" stroke-width="3"/><circle class="arc" cx="17" cy="17" r="14" fill="none" stroke="' + RED + '" stroke-width="3" stroke-linecap="round" transform="rotate(-90 17 17)" style="filter:drop-shadow(0 0 4px ' + RED + ')"/><image href="' + ICON + '" x="9" y="9" width="16" height="16"/></svg>';
    ringArc = btn.querySelector(".arc");
    hudCount = h("span", { class: "ca-mono", text: "" });
    btn.appendChild(h("span", { class: "t", text: "CAIN Academy " })); btn.appendChild(hudCount);
    hudPanel = h("div", { class: "ca-hud-panel", hidden: "" });
    btn.addEventListener("click", function () { sfx.click(); hudPanel.hidden = !hudPanel.hidden; btn.setAttribute("aria-expanded", String(!hudPanel.hidden)); if (!hudPanel.hidden) fillPanel(); });
    hud.appendChild(hudPanel); hud.appendChild(btn);
    document.body.appendChild(hud);
    refresh();
  }
  function fillPanel() {
    hudPanel.textContent = "";
    hudPanel.appendChild(h("h4", { text: "CAIN Academy · " + passedCount() + " of " + LESSONS.length + " perfect" + (certified() ? " · CERTIFIED" : "") }));
    hudPanel.appendChild(h("p", { text: "Optional. Score 3/3 on all 28 bubbles to receive a special key, then pass the CAIN-42 Novice Exam (150 questions, 45 minutes, 90%) to earn the certificate." }));
    var ol = h("ol");
    LESSONS.forEach(function (l, i) {
      var p = S.p[l.id];
      ol.appendChild(h("li", null, h("button", { type: "button", onclick: function () { hudPanel.hidden = true; jump(l); } }, h("span", { text: (i + 1) + ". " + l.title }), h("i", { class: p && p.pass ? "pass" : "", text: p ? (p.pass ? "✓ " : "") + p.best + "/3" : "—" }))));
    });
    hudPanel.appendChild(h("div", { style: "max-height:38vh;overflow:auto;margin-bottom:10px" }, ol));
    var mute = h("button", { class: "ca-b ghost", type: "button", text: S.mute ? "🔇 Sound off" : "🔊 Sound on" });
    mute.addEventListener("click", function () { S.mute = S.mute ? 0 : 1; save(); mute.textContent = S.mute ? "🔇 Sound off" : "🔊 Sound on"; sfx.click(); });
    var hide = h("button", { class: "ca-b ghost", type: "button", text: S.all ? "Show learning bubbles" : "Hide all learning bubbles" });
    hide.addEventListener("click", function () { S.all = S.all ? 0 : 1; if (!S.all) S.hide = {}; save(); refresh(); fillPanel(); });
    hudPanel.appendChild(h("div", { class: "ca-row" }, h("button", { class: "ca-b p", type: "button", text: "🎓 Certificate", onclick: function () { hudPanel.hidden = true; openCert(); } }), h("button", { class: "ca-b p", type: "button", text: "✎ Novice Exam", onclick: function () { hudPanel.hidden = true; openExam(); } }), mute, hide));
  }

  function init() {
    if (!document.getElementById("what-cain-does")) return; // homepage only
    var link = document.createElement("link"); link.rel = "stylesheet"; link.href = "/cain-academy.css?v=4"; document.head.appendChild(link);
    layer = h("div", { class: "ca-layer", "aria-label": "CAIN Academy learning bubbles" });
    document.body.appendChild(layer);
    LESSONS.forEach(function (L, i) { if (document.getElementById(L.at)) floats.push(makeFloat(L, i)); });
    // the certificate bubble near the bottom of the page
    var cb = h("b", { text: "" });
    var cbtn = h("button", { class: "ca-bubble", type: "button", "aria-label": "Open the CAIN-42 Novice Certificate" }, h("small", { text: "CAIN Academy · the finish line" }), h("b", { text: "Your CAIN-42 Novice Certificate" }), h("em", null, cb), h("span", { class: "ca-go", text: "🎓 Open the certificate" }), h("span", { class: "ca-shine" }));
    var cel = h("div", { class: "ca-float r" }, h("div", { class: "ca-crest" }, h("img", { src: ICON, alt: "CAIN-42", width: "20", height: "20" }), "Earn your CAIN-42 novice certificate today!"), cbtn);
    cbtn.addEventListener("click", function () { var rc = cbtn.getBoundingClientRect(), o = [rc.left + rc.width / 2, rc.top + rc.height / 2]; if (allPassed() && !certified() && S.key) openExam(o); else if (allPassed() && !S.key) getKey(o); else openCert(o); });
    layer.appendChild(cel);
    certFloat = { at: "cain-workstation", el: cel, side: "r", r: 0.3, r2: 0.2, b: cb };
    var io = window.IntersectionObserver ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -12% 0px" }) : null;
    // layer must be positioned before observing, so run place first
    refresh();
    floats.concat([certFloat]).forEach(function (f) { if (io) io.observe(f.el); else f.el.classList.add("in"); });
    var pending = false;
    function schedule() { if (pending) return; pending = true; requestAnimationFrame(function () { pending = false; place(); }); }
    window.addEventListener("resize", schedule);
    if (window.ResizeObserver) new ResizeObserver(schedule).observe(document.body);
    window.addEventListener("load", schedule);
    if (S.seen) showHud();
    window.cainAcademy = { lessons: LESSONS.length, open: function (i) { openLesson(LESSONS[i || 0]); }, cert: openCert, exam: openExam, free: openFree, key: getKey };
    // the fixed exam tab on the right edge (an overlay: it takes no space on the page)
    // 2026-11-11 (owner): the tab is now the official "use CAIN-42 free" entry point: every open-source link and the
    // 100 most common getting-started questions. The Novice Exam is one click inside it.
    var tab = h("button", { class: "ca-examtab", type: "button", "aria-label": "Use CAIN-42 free today: getting started" }, h("img", { src: ICON, alt: "", width: "18", height: "18" }), h("span", { text: "USE CAIN-42 FREE TODAY" }), h("i", { class: "lk", text: "★" }));
    // Opens the standalone page: fast and reliable on every phone, tablet and desktop (a modal over the long homepage froze phones).
    tab.addEventListener("click", function () { location.href = "/get-started.html"; });
    document.body.appendChild(tab); examTabState();
    try { var saved = JSON.parse(sessionStorage.getItem("cain-academy-exam") || "null"); if (saved && saved.id && !saved.done && saved.deadline > Date.now() / 1000) exam = saved; } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
