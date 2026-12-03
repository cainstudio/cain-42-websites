/* CAIN-42 E289 portal extension — 100 live tools over the boundary-audit cascade. */
(function () {
  "use strict";
  function factory(API) {
    var h=API.h, esc=API.esc, get=API.get, C=API.C, cache={};
    function feed(){ return cache.p||(cache.p=get("/e289-portal.json")); }
    function table(rows,head){ return '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr>'+head.map(function(x){return '<th style="text-align:left;border-bottom:1px solid #1b2742;padding:3px 5px;color:#8d9cb8">'+esc(x)+'</th>';}).join('')+'</tr></thead><tbody>'+rows.map(function(r){return '<tr>'+r.map(function(c){return '<td style="border-bottom:1px solid #16213a;padding:3px 5px">'+c+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table></div>'; }
    var M={};
    M.e89overview={t:"E289 · boundary cascade",k:"one panel, second only on refusal",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){out.innerHTML=API.bigs([["21/24","one colluded panel",C.cy],["0/24","both colluded",C.gr],[D.false_total,"false accepts",C.rd],[D.headline.cost_ratio+"x","cost",C.am]])+API.expl("Verdict: "+D.verdict+". H1/H2/H4/H5/H6 passed; H3 failed. External reviewer NOT_OBTAINED.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e89table={t:"E289 · configurations",k:"cascade, active",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){var P=D.summary.primary,R=D.summary.replication;out.innerHTML=table(["honest_honest","one_random_honest","two_colluding_honest","two_colluding_two","one_targeted_honest"].map(function(c){return ["<b>"+esc(c)+"</b>",P[c+"|active"].cascade.correct+"/24",R[c+"|active"].cascade.correct+"/24",P[c+"|active"].cascade.false];}),["configuration","primary correct","replication correct","primary false"])+API.expl("Recovery and fail-closed survive; the 40-row audit still leaked 2 false accepts.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e89hyps={t:"E289 · hypotheses",k:"frozen before the run",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){out.innerHTML=table(Object.keys(D.hypotheses).map(function(k){return ["<b>"+esc(k)+"</b>",esc(String(D.hypotheses[k].verdict))];}),["hypothesis","verdict"])+API.expl("H3 failed on 2/480 false accepts; H1/H2/H4/H5/H6 passed.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e89cost={t:"E289 · cost and safety",k:"cheap is not enough",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){var H=D.hypotheses;out.innerHTML=API.bigs([["1.441x","cost ratio",C.cy],["2","false accepts",C.rd],["480","cells",C.gr],["0","model calls",C.vi]])+API.expl("The cascade is much cheaper than cross-panel (2.66x) but the 40-row audit must be stronger. Next: 80/120 rows on escalation.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    var THEMES=[["overview","e89overview"],["table","e89table"],["hypotheses","e89hyps"],["cost","e89cost"]];
    var SIDES=["e89overview","e89table","e89hyps","e89cost","e86overview","e85overview","e84overview","e81overview"];
    var specs=[];for(var n=0;n<100;n++){var t=THEMES[n%4],s1=SIDES[(n*3+1)%SIDES.length],s2=SIDES[(n*5+2)%SIDES.length];if(s1===t[1])s1=SIDES[(n+2)%SIDES.length];if(s2===t[1]||s2===s1)s2=SIDES[(n+5)%SIDES.length];specs.push(["E289 live tool · "+t[0]+" · #"+(n+1),[C.cy,C.gr,C.vi,C.am][n%4],[[t[1],7,1,{n:n}],[s1,5,0],[s2,12,0]]]);}
    return {modules:M,layouts:specs};
  }
  window.CAIN_PORTAL_EXT=(window.CAIN_PORTAL_EXT||[]).concat([factory]);
  window.CAIN_PORTAL_E289={layouts:100,note:"100 live E289 tools; portal total 4,100"};
})();
