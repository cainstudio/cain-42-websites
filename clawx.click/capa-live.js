/* CPA live demo: a real DPLL prover in the browser. Nothing is simulated. */
window.cpaBoot = function(data){
  const root = document.getElementById('cpa-demo'); if(!root) return;
  const el = id => root.querySelector('#'+id);
  function solve(clauses,n,order,polarity,budget){
    const pos=new Int32Array(n+1), neg=new Int32Array(n+1);
    for(const c of clauses) for(const l of c){ if(l>0) pos[l]++; else neg[-l]++; }
    const asg=new Int8Array(n+1); const trail=[]; let work=0;
    const score=v=>{
      switch(order){
        case 'occ': return pos[v]+neg[v];
        case 'positive': return pos[v];
        case 'negative': return neg[v];
        case 'balance': return -Math.abs(pos[v]-neg[v]);
        case 'minocc': return Math.min(pos[v],neg[v]);
        case 'maxocc': return Math.max(pos[v],neg[v]);
        case 'occ_balance': return (pos[v]+neg[v])*4-Math.abs(pos[v]-neg[v]);
        case 'max_pos': return Math.max(pos[v],neg[v])*2+pos[v];
        case 'min_neg': return Math.min(pos[v],neg[v])*2-neg[v];
        case 'occ_last': return (pos[v]+neg[v])*2+v;
        case 'last': return v;
        default: return -v;
      }
    };
    function prop(){
      let changed=true;
      while(changed){
        changed=false;
        for(const c of clauses){
          let un=0,last=0,sat=false;
          for(const l of c){
            work++; if(work>budget) throw 'TIME';
            const a=asg[l>0?l:-l];
            if(a===0){un++;last=l;}
            else if((l>0?a:-a)===1){sat=true;break;}
          }
          if(sat) continue;
          if(un===0) return false;
          if(un===1){
            const v=last>0?1:-1, i=Math.abs(last);
            if(asg[i]!==0 && asg[i]!==v) return false;
            if(asg[i]===0){asg[i]=v;trail.push(i);changed=true;}
          }
        }
      }
      return true;
    }
    const undo=m=>{while(trail.length>m) asg[trail.pop()]=0;};
    function pick(){
      let best=0,bs=null;
      for(let v=1;v<=n;v++){ if(asg[v]!==0) continue; const s=score(v); if(bs===null||s>bs){bs=s;best=v;} }
      return best;
    }
    function rec(){
      if(!prop()) return false;
      const v=pick(); if(v===0) return true;
      const first = polarity==='positive' ? true : polarity==='negative' ? false : (pos[v]>=neg[v]);
      for(const val of (first?[1,-1]:[-1,1])){
        const m=trail.length; asg[v]=val; trail.push(v);
        if(rec()) return true;
        undo(m);
      }
      return false;
    }
    try{ const ok=rec(); return {status: ok?'SAT':'UNSAT', work}; }
    catch(e){ return {status:'TIME', work}; }
  }
  function run(){
    const order = el('rule').value;
    const budget = 150000;
    const out=[]; let solved=0, work=0, baseSolved=0;
    data.instances.forEach(inst=>{
      const r = solve(inst.clauses, inst.n, order, 'positive', budget);
      const ok = r.status===inst.reference;
      if(ok) solved++;
      work += r.work;
      const b = solve(inst.clauses, inst.n, 'first', 'positive', budget);
      if(b.status===inst.reference) baseSolved++;
      out.push({tag:inst.tag, status:r.status, ref:inst.reference, ok, work:r.work});
    });
    el('gap').textContent = (solved-baseSolved>=0?'+':'')+(solved-baseSolved);
    el('solved').textContent = solved+'/'+data.instances.length;
    el('basesolved').textContent = baseSolved+'/'+data.instances.length;
    el('work').textContent = Math.round(work/data.instances.length).toLocaleString();
    el('bars').innerHTML = out.map(o=>`<span class="bar ${o.ok?'ok':'bad'}" title="${o.tag}: ${o.status} (reference ${o.ref})">${o.ok?'✓':'✗'}</span>`).join('');
    el('note').textContent = 'Computed now in your browser from the real clauses. Budget: 150,000 literal visits per instance.';
  }
  if(!root.dataset.bound){
    root.dataset.bound = '1';
    el('run').addEventListener('click', run);
    el('rule').addEventListener('change', run);
  }
  run();
};
