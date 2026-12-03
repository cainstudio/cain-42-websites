(async function(){
  const host=document.getElementById('rsi-living'); if(!host) return;
  let d; try{ d=await (await fetch('/rsi-living.json',{cache:'no-store'})).json(); }catch(e){ return; }
  const fmt=v=>typeof v!=='number'?'—':(Math.abs(v)>=100?Math.round(v):v.toFixed(v<1?3:2));
  function spark(h){ if(!h||h.length<2) return ''; const xs=h.map((p,i)=>i/(h.length-1)*100), vs=h.map(p=>p.value); const mn=Math.min(...vs), mx=Math.max(...vs), sp=(mx-mn)||1;
    return `<svg viewBox="0 0 100 28" width="100%" height="28" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="#f7c948" stroke-width="2" points="${xs.map((x,i)=>`${x},${26-((vs[i]-mn)/sp)*22}`).join(' ')}"/></svg>`; }
  let curve=null; try{ curve=await (await fetch('/rsi-depth-curve.json',{cache:'no-store'})).json(); }catch(e){}
  const ct=curve?('<details class="rl-curve"><summary><b>Recursion depth curve — measured ceiling k=2</b></summary><table><thead><tr><th>level</th><th>class</th><th>value</th><th>evidence</th></tr></thead><tbody>'+curve.levels.map(l=>`<tr><td>${l.level}</td><td>${l.class}</td><td>${l.value}</td><td>${l.evidence}</td></tr>`).join('')+'</tbody></table><p>k=3 NOT ESTABLISHED: '+curve.ceiling.k3+' ('+curve.ceiling.k3_evidence+'). Levels 13–100: NOT ATTEMPTED / NOT ESTABLISHED. '+curve.not_established.statement+'</p></details>'):''; 
  const le=d.level_e?('<details class="rl-curve"><summary><b>Level E — recursive improvement of the discovery process</b></summary><table><thead><tr><th>record</th><th>status</th><th>seal</th><th>result</th></tr></thead><tbody>'+d.level_e.records.map(x=>`<tr><td>${x.id}</td><td>${x.status}</td><td>${x.seal||'unsealed'}</td><td>${x.result}</td></tr>`).join('')+'</tbody></table><p>'+d.level_e.summary+'</p></details>'):''; 
  host.innerHTML=le+ct+'<p class="rl-k">RSI living evidence · sealed records only · '+(d.status||'')+'</p>'+
    '<div class="rl-grid">'+d.squares.map(s=>`<a class="rl-card" href="${s.evidence||'#'}">
      <div class="rl-h"><b>${s.id}</b><span class="rl-cls ${s.improvement_class.toLowerCase()}">${s.improvement_class}</span></div>
      <div class="rl-t">${s.capability}</div>
      <div class="rl-v">${fmt(s.baseline)} → <b>${fmt(s.latest)}</b> ${s.delta!=null?`<em>(${s.delta>=0?'+':''}${fmt(s.delta)})</em>`:''}</div>
      ${spark(s.history)}
      <div class="rl-m">${s.plateau?'<span class="rl-p">plateau</span>':'<span class="rl-ok">progress</span>'} · ${s.lineages} · ${s.verification||''}</div>
      <div class="rl-n">${s.note||''}</div>
      <div class="rl-e">${s.seal||''} · last verified ${s.last_verified||'—'}</div></a>`).join('')+'</div>';
})();
