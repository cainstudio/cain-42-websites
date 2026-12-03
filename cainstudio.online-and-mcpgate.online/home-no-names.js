/* The homepage shows no team names. Data files such as signed ledgers keep them, because rewriting those would break
   their signatures, so names are removed from what the page displays. */
(function () {
  "use strict";
  var RULES = [
    [/Noriegabbm-acme/g, "bbm-acme"],
    [/this is Vicente Fernando Noriega with/g, "this is [your name] with"],
    [/Hi \{name\}, Vicente Fernando Noriega,/g, "Hi {name}, [your name],"],
    [/operator-vicente-noriega/gi, "operator-founder"],
    [/operator\/vicente-noriega/gi, "operator/founder"],
    [/vicente-noriega/gi, "founder"],
    [/(?:vicente|vincent)\s+noriega|lena\s+noriega|monica\s+diaz/gi, "the founder"],
    [/\bnoriega\b/gi, "the founder"],
    [/vincent@firmeai\.com/gi, "firmeai2026@gmail.com"],
    [/\b(?:vicente|vincent)\b/gi, "the founder"]
  ];
  var ANY = /vicente|vincent|noriega|monica\s+diaz|lena\s+noriega/i;
  function clean(s) { for (var i = 0; i < RULES.length; i++) s = s.replace(RULES[i][0], RULES[i][1]); return s; }
  // The company footer (company.render_footer) may name the founder, Vincent Noriega (owner, 2026-11-22: "its ok
  // to put Vincent Noriega in the footer only"). It never names the other two team members.
  function inFooter(n) {
    var e = n.nodeType === 3 ? n.parentNode : n;
    return !!(e && e.closest && e.closest(".cain-footer"));
  }
  function node(n) {
    if (inFooter(n)) return;
    // Assign only when the text actually changes. Setting nodeValue to the same string still emits a
    // characterData mutation, and this observer watches characterData: an unmatched pattern (e.g. a standalone
    // "Noriega" before this rule existed) therefore looped forever and pinned a CPU core.
    if (n.nodeType === 3) {
      if (ANY.test(n.nodeValue)) {
        var t = clean(n.nodeValue);
        if (t !== n.nodeValue) n.nodeValue = t;
      }
      return;
    }
    if (n.nodeType !== 1 || n.tagName === "SCRIPT" || n.tagName === "STYLE") return;
    ["title", "aria-label", "placeholder", "alt"].forEach(function (a) {
      var v = n.getAttribute(a);
      if (v && ANY.test(v)) { var c2 = clean(v); if (c2 !== v) n.setAttribute(a, c2); }
    });
    if ((n.tagName === "TEXTAREA" || n.tagName === "INPUT") && ANY.test(n.value || "")) {
      var c3 = clean(n.value); if (c3 !== n.value) n.value = c3;
    }
    for (var c = n.firstChild; c; c = c.nextSibling) node(c);
  }
  function start() {
    node(document.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === "characterData") node(m.target);
        else if (m.type === "attributes") node(m.target);
        else m.addedNodes.forEach(node);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true,
                                attributeFilter: ["title", "aria-label", "placeholder", "alt"] });
    setInterval(function () { document.querySelectorAll("textarea,input[type=text]").forEach(function (f) {
      if (document.activeElement !== f && ANY.test(f.value || "")) {
        var v = clean(f.value); if (v !== f.value) f.value = v;
      }
    }); }, 1000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
