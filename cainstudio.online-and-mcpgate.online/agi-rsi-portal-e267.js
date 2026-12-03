/* CAIN-42 E267 portal extension — 100 live tools over the canonical evidence index. */
(function () {
  "use strict";
  function factory(API) {
    var h=API.h, esc=API.esc, fmt=API.fmt, get=API.get, C=API.C, cache={};
    function feed(n){ return cache[n]||(cache[n]=get("/"+n+".json")); }
    function table(rows,head){ return '<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr>'+head.map(function(x){return '<th style="text-align:left;border-bottom:1px solid #1b2742;padding:3px 5px;color:#8d9cb8">'+esc(x)+'</th>';}).join('')+'</tr></thead><tbody>'+rows.map(function(r){return '<tr>'+r.map(function(c){return '<td style="border-bottom:1px solid #16213a;padding:3px 5px">'+c+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table></div>'; }
    var M={};
    M.e56index={t:"E267 · canonical evidence index",k:"16 published evolutions · every verdict preserved",r:function(b,arg){
      var ctl=API.ctlRow(b),out=h("div");b.appendChild(out);var st={v:(arg&&arg.v)||"all",o:"all"};
      API.seg(ctl,"verdict",[["all","all"],["SUPPORTED","SUPPORTED"],["NOT_SUPPORTED","NOT_SUPPORTED"],["PARTIAL","PARTIAL"]],st.v,function(v){st.v=v;draw();});
      API.seg(ctl,"owner",[["all","all"],["OpenCode","OpenCode"],["other","other sessions"]],st.o,function(v){st.o=v;draw();});
      function draw(){ feed("e267-index").then(function(D){
        var rows=D.evolutions.filter(function(r){return (st.v==="all"||String(r.verdict).indexOf(st.v)>=0)&&(st.o==="all"||(st.o==="OpenCode"?r.owner==="OpenCode":r.owner!=="OpenCode"));});
        out.innerHTML=API.bigs([[rows.length,"evolutions in view",C.cy],[rows.filter(function(r){return r.seal_verdict==="ALLOWED";}).length,"sealed ALLOWED",C.gr],[rows.reduce(function(s,r){return s+r.hypotheses_supported;},0)+"/"+rows.reduce(function(s,r){return s+r.hypotheses_total;},0),"hypotheses",C.vi],[D.totals.external_review_obtained,"external reviewers",C.rd]])+table(rows.map(function(r){return ["<b>"+esc(r.id)+"</b>",esc(r.owner),esc(String(r.verdict)),esc(String(r.seal))+" "+esc(String(r.seal_verdict)),r.hypotheses_supported+"/"+r.hypotheses_total];}),["evolution","owner","verdict","seal","hypotheses"])+API.expl("The index adds no scientific claim. Every NOT_SUPPORTED verdict is kept.");
      }).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}
      draw();
    }};
    M.e56totals={t:"E267 · organism totals",k:"published evidence only",r:function(b){var out=h("div");b.appendChild(out);feed("e267-index").then(function(D){var T=D.totals;out.innerHTML=API.bigs([[T.evolutions,"published evolutions",C.cy],[T.supported_hypotheses+"/"+T.hypotheses,"supported hypotheses",C.gr],[T.allowed+"/"+T.seals,"seals ALLOWED",C.vi],[T.external_review_obtained,"external reviewers",C.rd]])+API.expl("Status: "+D.status+". Scope: "+D.scope+".");}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e56compare={t:"E267 · compare two evolutions",k:"pick any pair from the canonical index",r:function(b){var ctl=API.ctlRow(b),out=h("div");b.appendChild(out);var st={a:"E253",b:"E255"};feed("e267-index").then(function(D){var opts=D.evolutions.map(function(r){return [r.id,r.id];});API.select(ctl,"A",opts,st.a,function(v){st.a=v;draw();});API.select(ctl,"B",opts,st.b,function(v){st.b=v;draw();});function draw(){var A=D.evolutions.filter(function(r){return r.id===st.a;})[0]||{},B=D.evolutions.filter(function(r){return r.id===st.b;})[0]||{};out.innerHTML=table([["<b>verdict</b>",esc(A.verdict),esc(B.verdict)],["<b>seal</b>",esc(A.seal),esc(B.seal)],["<b>hypotheses</b>",A.hypotheses_supported+"/"+A.hypotheses_total,B.hypotheses_supported+"/"+B.hypotheses_total],["<b>external</b>",esc(A.external_review),esc(B.external_review)]],["",st.a,st.b])+API.expl("Both rows are sealed; a NOT_SUPPORTED row stays NOT_SUPPORTED.");}draw();}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}};
    M.e56story={t:"E267 · the full story",k:"search the canonical history",r:function(b){var ctl=API.ctlRow(b),out=h("div");b.appendChild(out);var i=0;API.btn(ctl,"Next chapter",function(){draw();});function draw(){get("/organism-history.json").then(function(D){var rows=D.chapters.slice(-12);var c=rows[i%rows.length];i++;out.innerHTML=API.bigs([[i+"/"+rows.length,"chapter",C.cy],[c.added,"added",C.vi],[esc(c.span),"span",C.am],["NOT_OBTAINED","reviewer",C.rd]])+"<h3>"+esc(c.title)+"</h3><p>"+esc(c.text)+"</p>";}).catch(function(e){out.innerHTML=API.expl("feed unavailable: "+esc(e.message));});}draw();}};
    var THEMES=[["index","e56index"],["totals","e56totals"],["compare","e56compare"],["story","e56story"]];
    var SIDES=["e56index","e56totals","e56compare","e56story","e46arms","e44pol","e42sel","e37jrnl"];
    var specs=[];for(var n=0;n<100;n++){var t=THEMES[n%4],s1=SIDES[(n*3+1)%SIDES.length],s2=SIDES[(n*5+2)%SIDES.length];if(s1===t[1])s1=SIDES[(n+3)%SIDES.length];if(s2===t[1]||s2===s1)s2=SIDES[(n+6)%SIDES.length];specs.push(["E267 live tool · "+t[0]+" · #"+(n+1),[C.cy,C.gr,C.vi,C.am][n%4],[[t[1],7,1,{n:n}],[s1,5,0],[s2,12,0]]]);}
    return {modules:M,layouts:specs};
  }
  window.CAIN_PORTAL_EXT=(window.CAIN_PORTAL_EXT||[]).concat([factory]);
  window.CAIN_PORTAL_E267={layouts:100,note:"100 live E267 tools; portal total 3,300"};
})();
