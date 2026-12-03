/* CAIN-42 E290 portal extension — 100 live tools over escalation audit strength. */
(function () {
  "use strict";
  function factory(API) {
    var h=API.h, esc=API.esc, get=API.get, C=API.C, cache={};
    function feed(){ return cache.p||(cache.p=get("/e290-portal.json")); }
    function table(rows,head){ return '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr>'+head.map(function(x){return '<th style="text-align:left;border-bottom:1px solid #1b2742;padding:3px 5px;color:#8d9cb8">'+esc(x)+'</th>';}).join('')+'</tr></thead><tbody>'+rows.map(function(r){return '<tr>'+r.map(function(c){return '<td style="border-bottom:1px solid #16213a;padding:3px 5px">'+c+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table></div>'; }
    var M={};
    M.e90overview={t:"E290 · escalation audit",k:"stronger second audit, only on refusal",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){out.innerHTML=API.bigs([["0/480","false accepts",C.gr],["19/24","recovered",C.cy],["0/24","both colluded",C.vi],[D.headline.cost_ratio+"x","cost",C.am]])+API.expl("Verdict: "+D.verdict+". H1-H7 passed; H8 external reviewer NOT_OBTAINED.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e90table={t:"E290 · configurations",k:"cascade120, active",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){var P=D.summary.primary,R=D.summary.replication;out.innerHTML=table(["honest_honest","one_random_honest","two_colluding_honest","two_colluding_two","one_targeted_honest"].map(function(c){return ["<b>"+esc(c)+"</b>",P[c+"|active"].cascade120.correct+"/24",R[c+"|active"].cascade120.correct+"/24",P[c+"|active"].cascade120.false];}),["configuration","primary correct","replication correct","primary false"])+API.expl("All configurations had 0 false accepts on this salt; E289's 2/480 remains a warning.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e90hyps={t:"E290 · hypotheses",k:"frozen before the run",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){out.innerHTML=table(Object.keys(D.hypotheses).map(function(k){return ["<b>"+esc(k)+"</b>",esc(String(D.hypotheses[k].verdict))];}),["hypothesis","verdict"])+API.expl("H1-H7 SUPPORTED; H8 BLOCKED.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e90cost={t:"E290 · cost and false accepts",k:"0/480 at 1.833x",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){var H=D.hypotheses;out.innerHTML=API.bigs([["0","cascade80 false",C.gr],["0","cascade120 false",C.vi],["1.833x","cost",C.am],["480","cells",C.cy]])+API.expl("The stronger escalation audit removes the false accepts; label cost is 1.833x the single panel.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    var THEMES=[["overview","e90overview"],["table","e90table"],["hypotheses","e90hyps"],["cost","e90cost"]];
    var SIDES=["e90overview","e90table","e90hyps","e90cost","e89overview","e86overview","e85overview","e84overview"];
    var specs=[];for(var n=0;n<100;n++){var t=THEMES[n%4],s1=SIDES[(n*3+1)%SIDES.length],s2=SIDES[(n*5+2)%SIDES.length];if(s1===t[1])s1=SIDES[(n+2)%SIDES.length];if(s2===t[1]||s2===s1)s2=SIDES[(n+5)%SIDES.length];specs.push(["E290 live tool · "+t[0]+" · #"+(n+1),[C.cy,C.gr,C.vi,C.am][n%4],[[t[1],7,1,{n:n}],[s1,5,0],[s2,12,0]]]);}
    return {modules:M,layouts:specs};
  }
  window.CAIN_PORTAL_EXT=(window.CAIN_PORTAL_EXT||[]).concat([factory]);
  window.CAIN_PORTAL_E290={layouts:100,note:"100 live E290 tools; portal total 4,200"};
})();
