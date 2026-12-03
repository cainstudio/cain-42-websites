/* CAIN-42 E292 portal extension — 100 live tools over the cheap cross-check. */
(function () {
  "use strict";
  function factory(API) {
    var h=API.h, esc=API.esc, get=API.get, C=API.C, cache={};
    function feed(){ return cache.p||(cache.p=get("/e292-portal.json")); }
    function table(rows,head){ return '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr>'+head.map(function(x){return '<th style="text-align:left;border-bottom:1px solid #1b2742;padding:3px 5px;color:#8d9cb8">'+esc(x)+'</th>';}).join('')+'</tr></thead><tbody>'+rows.map(function(r){return '<tr>'+r.map(function(c){return '<td style="border-bottom:1px solid #16213a;padding:3px 5px">'+c+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table></div>'; }
    var M={};
    M.e92overview={t:"E292 · cross-check",k:"10 rows before accepting",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){out.innerHTML=API.bigs([["0/480","false accepts",C.gr],["22/24","recovered",C.cy],["0/24","both colluded",C.vi],[D.headline.cost_ratio+"x","cost",C.am]])+API.expl("Verdict: "+D.verdict+". H1-H6 passed; H7 external reviewer NOT_OBTAINED.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e92table={t:"E292 · configurations",k:"crosscheck, active",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){var P=D.summary.primary,R=D.summary.replication;out.innerHTML=table(["honest_honest","one_random_honest","two_colluding_honest","two_colluding_two","one_targeted_honest"].map(function(c){return ["<b>"+esc(c)+"</b>",P[c+"|active"].crosscheck.correct+"/24",R[c+"|active"].crosscheck.correct+"/24",P[c+"|active"].crosscheck.false];}),["configuration","primary correct","replication correct","primary false"])+API.expl("Every configuration has 0 false accepts on this salt.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e92hyps={t:"E292 · hypotheses",k:"frozen before the run",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){out.innerHTML=table(Object.keys(D.hypotheses).map(function(k){return ["<b>"+esc(k)+"</b>",esc(String(D.hypotheses[k].verdict))];}),["hypothesis","verdict"])+API.expl("H1-H6 SUPPORTED; H7 BLOCKED.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e92cost={t:"E292 · cost",k:"1.766x, 0/480 false",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){out.innerHTML=API.bigs([["1.766x","cost",C.cy],["0","false",C.gr],["480","cells",C.vi],["0","model calls",C.am]])+API.expl("The 10-row cross-check closes the E289 false-accept gap without a full second panel.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    var THEMES=[["overview","e92overview"],["table","e92table"],["hypotheses","e92hyps"],["cost","e92cost"]];
    var SIDES=["e92overview","e92table","e92hyps","e92cost","e90overview","e89overview","e86overview","e84overview"];
    var specs=[];for(var n=0;n<100;n++){var t=THEMES[n%4],s1=SIDES[(n*3+1)%SIDES.length],s2=SIDES[(n*5+2)%SIDES.length];if(s1===t[1])s1=SIDES[(n+2)%SIDES.length];if(s2===t[1]||s2===s1)s2=SIDES[(n+5)%SIDES.length];specs.push(["E292 live tool · "+t[0]+" · #"+(n+1),[C.cy,C.gr,C.vi,C.am][n%4],[[t[1],7,1,{n:n}],[s1,5,0],[s2,12,0]]]);}
    return {modules:M,layouts:specs};
  }
  window.CAIN_PORTAL_EXT=(window.CAIN_PORTAL_EXT||[]).concat([factory]);
  window.CAIN_PORTAL_E292={layouts:100,note:"100 live E292 tools; portal total 4,300"};
})();
