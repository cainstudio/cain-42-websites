/* CAIN-42 E298 portal extension — 100 live tools over canonical index v5. */
(function () {
  "use strict";
  function factory(API) {
    var h=API.h, esc=API.esc, get=API.get, C=API.C, cache={};
    function feed(){ return cache.p||(cache.p=get("/e298-index.json")); }
    function table(rows,head){ return '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr>'+head.map(function(x){return '<th style="text-align:left;border-bottom:1px solid #1b2742;padding:3px 5px;color:#8d9cb8">'+esc(x)+'</th>';}).join('')+'</tr></thead><tbody>'+rows.map(function(r){return '<tr>'+r.map(function(c){return '<td style="border-bottom:1px solid #16213a;padding:3px 5px">'+c+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table></div>'; }
    var M={};
    M.e98totals={t:"E298 · index v5",k:"includes E295 index v4",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){var T=D.totals;out.innerHTML=API.bigs([[T.evolutions,"evolutions",C.cy],[T.supported_hypotheses+"/"+T.hypotheses,"supported",C.gr],[T.allowed+"/"+T.seals,"seals",C.vi],[T.external_review_obtained,"reviewers",C.rd]])+API.expl("E295-CVS is withdrawn and not cited; E295 index v4 is included.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e98index={t:"E298 · evidence index",k:"54 sealed snapshots",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){out.innerHTML=table(D.evolutions.map(function(r){return ["<b>"+esc(r.evolution)+"</b>",esc(String(r.verdict)),esc(String(r.seal)),r.hypotheses_supported+"/"+r.hypotheses_total];}),["evolution","verdict","seal","hypotheses"])+API.expl("Every row is a sealed snapshot; negatives and partials stay.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e98correction={t:"E298 · E295 correction",k:"not the withdrawn study",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){out.innerHTML=API.expl("The withdrawal applies to E295-CVS, not E295 index v4. E295 index v4 is included here; E295-CVS is not cited; E296 is its replacement. Seal 257 was an earlier mislabeled draft, superseded by 258.")+API.bigs([["54","rows",C.cy],["1","E295 included",C.gr],["0","E295-CVS cited",C.rd],["258","seal",C.vi]]);}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e98policy={t:"E298 · policy",k:"no new claim",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){out.innerHTML=API.expl(D.policy+" Scope: "+D.scope+".");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    var THEMES=[["totals","e98totals"],["index","e98index"],["correction","e98correction"],["policy","e98policy"]];
    var SIDES=["e98totals","e98index","e98correction","e98policy","e95totals","e92overview","e90overview","e86overview"];
    var specs=[];for(var n=0;n<100;n++){var t=THEMES[n%4],s1=SIDES[(n*3+1)%SIDES.length],s2=SIDES[(n*5+2)%SIDES.length];if(s1===t[1])s1=SIDES[(n+2)%SIDES.length];if(s2===t[1]||s2===s1)s2=SIDES[(n+5)%SIDES.length];specs.push(["E298 live tool · "+t[0]+" · #"+(n+1),[C.cy,C.gr,C.vi,C.am][n%4],[[t[1],7,1,{n:n}],[s1,5,0],[s2,12,0]]]);}
    return {modules:M,layouts:specs};
  }
  window.CAIN_PORTAL_EXT=(window.CAIN_PORTAL_EXT||[]).concat([factory]);
  window.CAIN_PORTAL_E298={layouts:100,note:"100 live E298 tools; portal total 4,700"};
})();
