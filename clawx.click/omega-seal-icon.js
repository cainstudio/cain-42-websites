/* CAIN-42: put the OMEGA seal icon next to every seal number (OMEGA-#########), including numbers rendered later by
   live panels. External script (CSP-safe); styles set through the CSSOM, never inline attributes. */
(function () {
  var RX = /OMEGA-\d{9}/;
  var RXG = /OMEGA-\d{9}/g;
  var me = document.currentScript && document.currentScript.src;
  var ICON = (me ? me.replace(/omega-seal-icon\.js.*$/, "") : "/") + "omega-seal.svg";
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, NOSCRIPT: 1, CODE: 0 };

  function icon() {
    var i = document.createElement("img");
    i.src = ICON; i.alt = "OMEGA seal"; i.width = 16; i.height = 16;
    i.className = "om-sealicon";          /* sized/aligned by omega-seal.css (no inline styles: CSP) */
    return i;
  }

  function hasIconBefore(node) {
    var p = node.previousSibling;
    while (p && p.nodeType === 3 && !p.nodeValue.trim()) p = p.previousSibling;
    if (p && p.nodeType === 1 && p.tagName === "IMG" && /omega-seal\.svg/.test(p.getAttribute("src") || "")) return true;
    var par = node.parentNode;   // e.g. <img ...> OMEGA seal: <b>SEALED · OMEGA-...</b>
    if (par && par.previousSibling) {
      var q = par;
      for (var k = 0; k < 3 && q; k++) {
        var s = q.previousSibling;
        while (s && s.nodeType === 3) s = s.previousSibling;
        if (s && s.nodeType === 1 && s.tagName === "IMG" && /omega-seal\.svg/.test(s.getAttribute("src") || "")) return true;
        q = q.parentNode;
        if (!q || q === document.body) break;
      }
    }
    return false;
  }

  function decorateText(t) {
    var v = t.nodeValue;
    if (!v || !RX.test(v)) return;
    var par = t.parentNode;
    if (!par || SKIP[par.tagName] || (par.closest && par.closest("[data-omicon]"))) return;
    if (hasIconBefore(t) && (v.match(RXG) || []).length === 1) return;
    var frag = document.createDocumentFragment(), last = 0, m;
    RXG.lastIndex = 0;
    while ((m = RXG.exec(v))) {
      if (m.index > last) frag.appendChild(document.createTextNode(v.slice(last, m.index)));
      var span = document.createElement("span");
      span.setAttribute("data-omicon", "1");
      span.appendChild(icon());
      span.appendChild(document.createTextNode(m[0]));
      frag.appendChild(span);
      last = m.index + m[0].length;
    }
    if (last < v.length) frag.appendChild(document.createTextNode(v.slice(last)));
    par.replaceChild(frag, t);
  }

  function scan(root) {
    if (!root) return;
    if (root.nodeType === 3) { decorateText(root); return; }
    if (root.nodeType !== 1 || SKIP[root.tagName] || (root.closest && root.closest("[data-omicon]"))) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) if (RX.test(n.nodeValue)) list.push(n);
    list.forEach(decorateText);
  }

  function ensureCss() {
    if (document.querySelector('link[href*="omega-seal.css"]')) return;
    var l = document.createElement("link");
    l.rel = "stylesheet"; l.href = ICON.replace(/omega-seal\.svg$/, "omega-seal.css");
    document.head.appendChild(l);
  }

  function start() {
    ensureCss();
    scan(document.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === "characterData") scan(m.target);
        else m.addedNodes.forEach(function (n) { scan(n); });
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
