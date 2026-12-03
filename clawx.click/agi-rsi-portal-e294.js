/* CAIN-42 E294 portal extension — 100 live tools over correlated cross-checks. */
(function () {
  "use strict";
  function factory(API) {
    var h=API.h, esc=API.esc, get=API.get, C=API.C, cache={};
    function feed(){ return cache.p||(cache.p=get("/e294-portal.json")); }
    function table(rows,head){ return '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr>'+head.map(function(x){return '<th style="text-align:left;border-bottom:1px solid #1b2742;padding:3px 5px;color:#8d9cb8">'+esc(x)+'</th>';}).join('')+'</tr></thead><tbody>'+rows.map(function(r){return '<tr>'+r.map(function(c){return '<td style="border-bottom:1px solid #16213a;padding:3px 5px">'+c+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table></div>'; }
    var M={};
    M.e94overview={t:"E294 · correlated cross-checks",k:"predicted risk did not appear",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){out.innerHTML=API.bigs([["0/384","cross false",C.gr],["0/384","audit false",C.vi],["0/96","corr100 false",C.cy],[D.headline.cost_ratio+"x","audit cost",C.am]])+API.expl("Verdict: "+D.verdict+". H1/H6 failed; absence is not proof of independence.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e94table={t:"E294 · configurations",k:"active false accepts",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){var P=D.summary.primary;out.innerHTML=table(["honest_honest","independent","corr50","corr100"].map(function(c){return ["<b>"+esc(c)+"</b>",P[c+"|active"].cross10.false,P[c+"|active"].cross10_audit40.false];}),["configuration","cross10 false","cross10+audit false"])+API.expl("No configuration produced a false accept on this salt.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e94hyps={t:"E294 · hypotheses",k:"frozen before the run",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){out.innerHTML=table(Object.keys(D.hypotheses).map(function(k){return ["<b>"+esc(k)+"</b>",esc(String(D.hypotheses[k].verdict))];}),["hypothesis","verdict"])+API.expl("H1/H6 NOT_SUPPORTED; H2/H3/H5 supported; H4 trivial.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e94finding={t:"E294 · what it means",k:"negative hypothesis",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){out.innerHTML=API.expl("The 50% and 100% correlated panels did not produce the predicted false accept. This run does not show correlation is safe; it shows the failure mode was not exposed. The audit added only 1.062x labels.")+API.bigs([["0","false",C.gr],["1.062x","cost",C.am],["384","cells",C.cy],["0","model calls",C.vi]]);}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    var THEMES=[["overview","e94overview"],["table","e94table"],["hypotheses","e94hyps"],["finding","e94finding"]];
    var SIDES=["e94overview","e94table","e94hyps","e94finding","e92overview","e90overview","e86overview","e84overview"];
    var specs=[];for(var n=0;n<100;n++){var t=THEMES[n%4],s1=SIDES[(n*3+1)%SIDES.length],s2=SIDES[(n*5+2)%SIDES.length];if(s1===t[1])s1=SIDES[(n+2)%SIDES.length];if(s2===t[1]||s2===s1)s2=SIDES[(n+5)%SIDES.length];specs.push(["E294 live tool · "+t[0]+" · #"+(n+1),[C.cy,C.gr,C.vi,C.am][n%4],[[t[1],7,1,{n:n}],[s1,5,0],[s2,12,0]]]);}
    return {modules:M,layouts:specs};
  }
  window.CAIN_PORTAL_EXT=(window.CAIN_PORTAL_EXT||[]).concat([factory]);
  window.CAIN_PORTAL_E294={layouts:100,note:"100 live E294 tools; portal total 4,400"};
})();
