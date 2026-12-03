(function(){fetch('/soak72-status.json?t='+Date.now()).then(r=>r.json()).then(s=>{
const id=x=>document.getElementById(x); if(!id('verdict'))return;
id('verdict').textContent=s.verdict; id('elapsed').textContent=s.elapsed_h; id('cps').textContent=s.checkpoints;
id('writes').textContent=s.writes; id('wok').textContent=s.write_ok; id('fails').textContent=s.failures;
const lc=s.last_checkpoint||{}; let rows='';
for(const c of ['cain-mr-01','cain-mr-03']){const h=lc[c]||{}; rows+=`<tr><td>${c}</td><td>${h.verdict||'-'}</td><td>${h.replicas_reachable??'-'}</td><td>${h.quorum??'-'}</td><td>${h.height??'-'}</td></tr>`}
if(id('clusters'))id('clusters').innerHTML=rows;}).catch(()=>{});})();