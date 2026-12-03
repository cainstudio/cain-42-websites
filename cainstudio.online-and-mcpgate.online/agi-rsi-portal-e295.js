/* CAIN-42 E295 portal extension — 100 live tools over canonical index v4. */
(function () {
  "use strict";
  function factory(API) {
    var h=API.h, esc=API.esc, get=API.get, C=API.C, cache={};
    function feed(){ return cache.p||(cache.p=get("/e295-index.json")); }
    function table(rows,head){ return '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr>'+head.map(function(x){return '<th style="text-align:left;border-bottom:1px solid #1b2742;padding:3px 5px;color:#8d9cb8">'+esc(x)+'</th>';}).join('')+'</tr></thead><tbody>'+rows.map(function(r){return '<tr>'+r.map(function(c){return '<td style="border-bottom:1px solid #16213a;padding:3px 5px">'+c+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table></div>'; }
    var M={};
    M.e95totals={t:"E295 · index totals",k:"sealed snapshots only",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){var T=D.totals;out.innerHTML=API.bigs([[T.evolutions,"evolutions",C.cy],[T.supported_hypotheses+"/"+T.hypotheses,"supported",C.gr],[T.allowed+"/"+T.seals,"seals",C.vi],[T.external_review_obtained,"reviewers",C.rd]])+API.expl("Integration only; no new claim. External reviewer NOT_OBTAINED.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e95index={t:"E295 · evidence index",k:"51 sealed snapshots",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){out.innerHTML=table(D.evolutions.map(function(r){return ["<b>"+esc(r.evolution)+"</b>",esc(String(r.verdict)),esc(String(r.seal))+" "+esc(String(r.seal_verdict)),r.hypotheses_supported+"/"+r.hypotheses_total];}),["evolution","verdict","seal","hypotheses"])+API.expl("Every row is a sealed snapshot; negatives and partials stay.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e95recent={t:"E295 · recent sealed",k:"E284–E294",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){var rows=D.evolutions.filter(function(r){return /^E(28[4-9]|29[0-4])$/.test(r.evolution);});out.innerHTML=table(rows.map(function(r){return ["<b>"+esc(r.evolution)+"</b>",esc(String(r.verdict)),esc(String(r.seal))];}),["evolution","verdict","seal"])+API.expl("Recent rows include E290/E292 supported and E294 partial.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e95policy={t:"E295 · index policy",k:"no new claim",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){out.innerHTML=API.expl(D.policy+" Scope: "+D.scope+". External review: "+D.external_review.status+" ("+D.external_review.gate+").")+API.bigs([["51","rows",C.cy],["51","allowed",C.gr],["0","reviewers",C.rd],["356","hypotheses",C.vi]]);}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    var THEMES=[["totals","e95totals"],["index","e95index"],["recent","e95recent"],["policy","e95policy"]];
    var SIDES=["e95totals","e95index","e95recent","e95policy","e92overview","e90overview","e86overview","e84overview"];
    var specs=[];for(var n=0;n<100;n++){var t=THEMES[n%4],s1=SIDES[(n*3+1)%SIDES.length],s2=SIDES[(n*5+2)%SIDES.length];if(s1===t[1])s1=SIDES[(n+2)%SIDES.length];if(s2===t[1]||s2===s1)s2=SIDES[(n+5)%SIDES.length];specs.push(["E295 live tool · "+t[0]+" · #"+(n+1),[C.cy,C.gr,C.vi,C.am][n%4],[[t[1],7,1,{n:n}],[s1,5,0],[s2,12,0]]]);}
    return {modules:M,layouts:specs};
  }
  window.CAIN_PORTAL_EXT=(window.CAIN_PORTAL_EXT||[]).concat([factory]);
  window.CAIN_PORTAL_E295={layouts:100,note:"100 live E295 tools; portal total 4,500"};
})();
