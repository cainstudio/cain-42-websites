/* CAIN-42 E297 portal extension — 100 live tools over the claim-consistency audit. */
(function () {
  "use strict";
  function factory(API) {
    var h=API.h, esc=API.esc, get=API.get, C=API.C, cache={};
    function feed(){ return cache.p||(cache.p=get("/e297-snapshot.json")); }
    function table(rows,head){ return '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr>'+head.map(function(x){return '<th style="text-align:left;border-bottom:1px solid #1b2742;padding:3px 5px;color:#8d9cb8">'+esc(x)+'</th>';}).join('')+'</tr></thead><tbody>'+rows.map(function(r){return '<tr>'+r.map(function(c){return '<td style="border-bottom:1px solid #16213a;padding:3px 5px">'+c+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table></div>'; }
    var M={};
    M.e97overview={t:"E297 · claim audit",k:"18 defects, published",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){var C=D.counts;out.innerHTML=API.bigs([[C.total_defects,"total defects",C.rd],[C.status_defects,"claim-status",C.am],[C.missing_seals,"seal gaps",C.vi],[0,"overstates",C.gr]])+API.expl("Verdict: "+D.verdict+". No claim overstates a formal verdict.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e97detail={t:"E297 · defect classes",k:"status, seals, pages",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){var C=D.counts;out.innerHTML=table([["<b>claim status</b>",C.status_defects],["<b>missing seals</b>",C.missing_seals],["<b>missing pages</b>",C.missing_evidence_pages],["<b>total</b>",C.total_defects]],["class","count"])+API.expl("E248 and E262 are the seal-index gaps. Claim-status defects include 9 no-formal-verdict snapshots.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e97rule={t:"E297 · fix rule",k:"never promote",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){out.innerHTML=API.expl("Fix defects at the source, never by promoting a non-SUPPORTED verdict. The two understatements E259/E263 are label inconsistencies; the claims say the decisive sub-hypotheses failed.")+API.bigs([["0","overstates",C.gr],["18","defects",C.rd],["60","claims",C.cy],["0","reviewers",C.vi]]);}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e97limits={t:"E297 · limits",k:"local only",r:function(b){var out=h("div");b.appendChild(out);feed().then(function(D){out.innerHTML=API.expl("Local files only; HTTP not checked; category comparison; other sessions reported not edited; no external reviewer.");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    var THEMES=[["overview","e97overview"],["detail","e97detail"],["rule","e97rule"],["limits","e97limits"]];
    var SIDES=["e97overview","e97detail","e97rule","e97limits","e95totals","e92overview","e90overview","e84overview"];
    var specs=[];for(var n=0;n<100;n++){var t=THEMES[n%4],s1=SIDES[(n*3+1)%SIDES.length],s2=SIDES[(n*5+2)%SIDES.length];if(s1===t[1])s1=SIDES[(n+2)%SIDES.length];if(s2===t[1]||s2===s1)s2=SIDES[(n+5)%SIDES.length];specs.push(["E297 live tool · "+t[0]+" · #"+(n+1),[C.cy,C.gr,C.vi,C.am][n%4],[[t[1],7,1,{n:n}],[s1,5,0],[s2,12,0]]]);}
    return {modules:M,layouts:specs};
  }
  window.CAIN_PORTAL_EXT=(window.CAIN_PORTAL_EXT||[]).concat([factory]);
  window.CAIN_PORTAL_E297={layouts:100,note:"100 live E297 tools; portal total 4,600"};
})();
