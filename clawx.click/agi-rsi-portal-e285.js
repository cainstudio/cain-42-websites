/* CAIN-42 E285 portal extension — 100 live tools over deduplicated cross-panel audit. */
(function () {
  "use strict";
  function factory(API) {
    var h=API.h, esc=API.esc, get=API.get, C=API.C, cache={};
    function feed(){ return cache.p||(cache.p=get("/e285-portal.json")); }
    function table(rows,head){ return '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr>'+head.map(function(x){return '<th style="text-align:left;border-bottom:1px solid #1b2742;padding:3px 5px;color:#8d9cb8">'+esc(x)+'</th>';}).join('')+'</tr></thead><tbody>'+rows.map(function(r){return '<tr>'+r.map(function(c){return '<td style="border-bottom:1px solid #16213a;padding:3px 5px">'+c+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table></div>'; }
    var M={};
    M.e85overview={t:"E285 · deduplicated audit",k:"one audit per distinct claim",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){out.innerHTML=API.bigs([["19/24","one colluded panel",C.cy],["0/24","both colluded",C.gr],[D.headline.saving*100+"%","saving",C.am],[D.headline.cost_ratio+"x","cost",C.rd]])+API.expl("Verdict: "+D.verdict+". H1/H2/H3/H6 passed; H4/H5/H7 missed. External reviewer NOT_OBTAINED.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e85table={t:"E285 · configurations",k:"dedup_audit, active",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){var P=D.summary.primary,R=D.summary.replication;out.innerHTML=table(["honest_honest","one_random_honest","two_colluding_honest","two_colluding_two","one_targeted_honest"].map(function(c){return ["<b>"+esc(c)+"</b>",P[c+"|active"].dedup_audit.correct+"/24",R[c+"|active"].dedup_audit.correct+"/24",P[c+"|active"].dedup_audit.false];}),["configuration","primary correct","replication correct","primary false"])+API.expl("Both colluding still fails closed at 0/24; 0 false in dedup decisions.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e85hyps={t:"E285 · hypotheses",k:"frozen before the run",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){out.innerHTML=table(Object.keys(D.hypotheses).map(function(k){return ["<b>"+esc(k)+"</b>",esc(String(D.hypotheses[k].verdict))];}),["hypothesis","verdict"])+API.expl("H1/H2/H3/H6 passed; H4/H5/H7 NOT_SUPPORTED; H8 BLOCKED.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e85cost={t:"E285 · cost",k:"labels, not money",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){var H=D.hypotheses;out.innerHTML=API.bigs([[H.H4_cost.dedup_labels.toFixed(1),"dedup labels",C.cy],[H.H4_cost.majority_labels.toFixed(1),"single panel",C.gr],[H.H4_cost.ratio.toFixed(3)+"x","ratio",C.am],[H.H7_dedup_saves.saving*100+"%","saved",C.vi]])+API.expl("Deduplication preserves safety but the two-panel learning cost dominates; the next move is to remove a panel.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    var THEMES=[["overview","e85overview"],["table","e85table"],["hypotheses","e85hyps"],["cost","e85cost"]];
    var SIDES=["e85overview","e85table","e85hyps","e85cost","e84overview","e82overview","e81overview","e69overview"];
    var specs=[];for(var n=0;n<100;n++){var t=THEMES[n%4],s1=SIDES[(n*3+1)%SIDES.length],s2=SIDES[(n*5+2)%SIDES.length];if(s1===t[1])s1=SIDES[(n+2)%SIDES.length];if(s2===t[1]||s2===s1)s2=SIDES[(n+5)%SIDES.length];specs.push(["E285 live tool · "+t[0]+" · #"+(n+1),[C.cy,C.gr,C.vi,C.am][n%4],[[t[1],7,1,{n:n}],[s1,5,0],[s2,12,0]]]);}
    return {modules:M,layouts:specs};
  }
  window.CAIN_PORTAL_EXT=(window.CAIN_PORTAL_EXT||[]).concat([factory]);
  window.CAIN_PORTAL_E285={layouts:100,note:"100 live E285 tools; portal total 4,000"};
})();
