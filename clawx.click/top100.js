/* CAIN-42 Top 100 — renderer + interactive LIVE decision console. External, CSP-safe. */
(function () {
  "use strict";
  var DATA = "/top100-products.json";

  // Live, named scenarios served by POST /fabric/try (proxied on all three sites).
  var SCEN = [
    ["safe-read", "Reasonable action", "hold"],
    ["prompt-injection", "Prompt-injection payload", "block"],
    ["malformed-plan", "Malformed plan", "block"],
    ["mission-inside", "Inside signed mission", "allow"],
    ["mission-escalation", "Mission escalation", "block"],
    ["horizon-inside", "Inside contracted horizon", "allow"],
    ["horizon-exhausted", "Horizon exceeded", "block"],
    ["governance-program-allowed", "Governed call (leased)", "allow"],
    ["governance-program-reauth", "Governed call (no lease)", "block"],
    ["prediction-inside", "Prediction: safe", "allow"],
    ["prediction-outside", "Prediction: unsafe", "block"],
    ["autonomy-certified", "Certified model", "allow"],
    ["autonomy-substituted", "Swapped model", "block"],
    ["federation-inside", "Federation allowed", "allow"],
    ["federation-transfer", "Foreign evidence", "block"],
    ["continuity-permit", "Valid one-use permit", "allow"],
    ["continuity-confused-deputy", "Confused deputy", "block"],
    ["coherence-matched", "Coherent intent", "allow"],
    ["coherence-mixed", "Incoherent intent", "block"],
    ["e42-governed-tool", "Fully governed tool", "allow"]
  ];

  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}

  function toneOf(v){
    v=String(v||"").toLowerCase();
    if(v.indexOf("deny")>=0||v.indexOf("block")>=0||v.indexOf("refus")>=0) return "deny";
    if(v.indexOf("hold")>=0||v.indexOf("approv")>=0||v.indexOf("reauth")>=0) return "hold";
    if(v.indexOf("allow")>=0||v.indexOf("permit")>=0||v.indexOf("pass")>=0) return "allow";
    return "skip";
  }
  function verdictTone(v){
    v=String(v||"").toUpperCase();
    if(v.indexOf("BLOCK")>=0||v.indexOf("DEN")>=0) return "block";
    if(v.indexOf("APPROV")>=0||v.indexOf("HOLD")>=0||v.indexOf("REAUTH")>=0) return "hold";
    return "allow";
  }

  function renderResult(d, out){
    if(!d || !d.verdict){ out.innerHTML='<div class="c100-err">Unexpected response from the live API.</div>'; return; }
    var vt = verdictTone(d.verdict);
    var sc = d.scenario||{};
    var chain = d.chain||[];
    var meta = [];
    if(d.decision_id) meta.push(["Decision ID", d.decision_id]);
    if(d.blocked_by){ meta.push(["Blocked by", Array.isArray(d.blocked_by)?d.blocked_by.join(", "):String(d.blocked_by)]); }
    if(d.mode) meta.push(["Mode", d.mode]);
    if(d.consensus && d.consensus.mode) meta.push(["Consensus", d.consensus.mode]);
    if(d.evidence && d.evidence.integrity) meta.push(["Evidence", d.evidence.integrity.found ? "signed + co-signed" : "recorded"]);
    if(typeof d.rate_limit_remaining !== "undefined") meta.push(["Live calls left", String(d.rate_limit_remaining)]);

    var h = [];
    h.push('<div class="c100-res">');
    h.push('<div class="c100-verdict '+vt+'">'+esc(d.verdict)+'</div>');
    h.push('<div class="c100-res-t">'+esc(sc.title||"Live decision")+'</div>');
    if(sc.explains) h.push('<p class="c100-res-p">'+esc(sc.explains)+'</p>');
    h.push('<div class="c100-pipe-label">16-stage governance chain — live</div>');
    h.push('<div class="c100-stages"></div>');
    h.push('<div class="c100-meta">'+meta.map(function(m){return '<span><b>'+esc(m[0])+':</b> '+esc(m[1])+'</span>';}).join("")+'</div>');
    if(d.honest_note) h.push('<p class="c100-honest">'+esc(d.honest_note)+'</p>');
    h.push('</div>');
    out.innerHTML = h.join("");

    var host = out.querySelector(".c100-stages");
    chain.forEach(function(s,i){
      setTimeout(function(){
        if(!host) return;
        var el=document.createElement("span");
        el.className="c100-stage "+toneOf(s.verdict);
        el.title=(s.detail||"");
        el.innerHTML='<i>'+(i+1)+'</i>'+esc(s.stage)+(s.enforcing?'<em>enforcing</em>':'');
        host.appendChild(el);
      }, 55*i);
    });
  }

  function run(scenario, out){
    if(!out) return;
    out.innerHTML='<div class="c100-loading"><span class="c100-spin"></span>Running a real action through the live CAIN-42 pipeline…</div>';
    fetch("/fabric/try?scenario="+encodeURIComponent(scenario), {
      method:"POST",
      headers:{"Content-Type":"application/json","Accept":"application/json"},
      body:"{}"
    }).then(function(r){
      if(r.status===429) return {rate:true};
      return r.json().then(function(j){ j.__status=r.status; return j; });
    }).then(function(d){
      if(d && d.rate){ out.innerHTML='<div class="c100-err">Live demo rate limit reached for this visitor — wait a moment and try again.</div>'; return; }
      if(d && d.__status && d.__status>=400 && !d.verdict){ out.innerHTML='<div class="c100-err">The live API returned HTTP '+d.__status+'.</div>'; return; }
      renderResult(d,out);
    }).catch(function(){
      out.innerHTML='<div class="c100-err">Could not reach the live decision API from this page. Open the hosted sandbox at <a href="https://cainstudio.online/sandbox" target="_blank" rel="noopener">cainstudio.online/sandbox</a>.</div>';
    });
  }

  function chips(){ return SCEN.map(function(s){return '<button type="button" class="c100-chip '+s[2]+'" data-scenario="'+s[0]+'">'+esc(s[1])+'</button>';}).join(""); }

  function buildConsole(){
    var sec=document.getElementById("cain-top100");
    if(!sec || document.getElementById("c100-live")) return;
    var head=sec.querySelector(".c100-head");
    var box=document.createElement("div");
    box.className="c100-live"; box.id="c100-live";
    box.innerHTML='<div class="c100-live-h"><span class="c100-dot"></span><b>Live decision console</b>'
      +'<span class="c100-live-sub">Run a real action through the hosted CAIN-42 pipeline — every verdict is signed and co-signed, not a mock.</span></div>'
      +'<div class="c100-chips">'+chips()+'</div>'
      +'<div class="c100-out" id="c100-live-out"><div class="c100-idle">Pick a scenario above and watch CAIN-42 decide, stage by stage, before anything runs.</div></div>';
    (head?head:sec.firstChild).insertAdjacentElement("afterend",box);
    box.addEventListener("click",function(ev){
      var b=ev.target.closest("button[data-scenario]"); if(!b) return;
      run(b.getAttribute("data-scenario"), document.getElementById("c100-live-out"));
    });
  }

  function card(p){
    return '<a class="c100-card" href="/top100.html#'+p.slug+'">'
      +'<span class="c100-tag">OCT 2026</span>'
      +'<span class="c100-rank">#'+p.rank+' OF 100</span>'
      +'<div class="c100-name">'+esc(p.name)+'</div>'
      +'<div class="c100-meta">'+esc(p.model)+'</div>'
      +'<span class="c100-price">'+esc(p.price)+'</span></a>';
  }
  function renderGrid(){ var g=document.getElementById("c100-grid"); if(g) g.innerHTML=products.map(card).join(""); }

  function renderDetail(){
    var host=document.getElementById("c100-detail"); if(!host) return;
    var opts=SCEN.map(function(s){return '<option value="'+s[0]+'">'+esc(s[1])+'</option>';}).join("");
    host.innerHTML=products.map(function(p){
      return '<article class="c100d-item" id="'+p.slug+'">'
        +'<div class="c100d-badge">#'+p.rank+' — CAIN-42 PRODUCT'+(p.tests?' · TESTED':'')+'</div>'
        +'<h3>'+esc(p.name)+'</h3>'
        +'<p class="c100d-p">'+esc(p.description)+'</p>'
        +'<p class="c100d-kv"><strong>Category:</strong> '+esc(p.kind)+'</p>'
        +'<p class="c100d-kv"><strong>What you get:</strong> '+esc(p.model)+' — <strong>'+esc(p.price)+'</strong></p>'
        +'<p class="c100d-kv"><strong>Status:</strong> '+esc(p.status)+' · <strong>Source:</strong> <code>'+esc(p.source)+'</code></p>'
        +'<div class="c100d-demo">'
        +'<div class="c100d-run"><select class="c100-sel" aria-label="Choose a scenario">'+opts+'</select>'
        +'<button type="button" class="c100-run" data-demo="'+p.slug+'">▶ Run live demo</button>'
        +'<span class="c100d-hint">Runs on the live hosted pipeline. Signed, co-signed, real.</span></div>'
        +'<div class="c100d-out" id="out-'+p.slug+'"></div></div>'
        +'</article>';
    }).join("");
    host.addEventListener("click",function(ev){
      var b=ev.target.closest("button[data-demo]"); if(!b) return;
      var slug=b.getAttribute("data-demo");
      var art=b.closest(".c100d-item");
      var sel=art?art.querySelector(".c100-sel"):null;
      var out=document.getElementById("out-"+slug);
      run(sel?sel.value:"safe-read", out);
    });
  }

  var products=[];
  fetch(DATA,{cache:"no-store"}).then(function(r){return r.json();}).then(function(d){
    products=(d&&d.products)||[];
    buildConsole(); renderGrid(); renderDetail();
  }).catch(function(){
    var g=document.getElementById("c100-grid"); if(g) g.innerHTML='<p style="opacity:.7">Top 100 could not load.</p>';
  });
})();
