const STATUS = 'AGI: NOT ESTABLISHED \u00b7 RSI: EXPERIMENTAL';
const P17 = 'p17-real-traffic-graded-2026-11-30';

const SQUARES = [
 {n:1,t:'Governed execution with refusal',s:'done',c:'gate',note:'Ask the live gate to run a known-bad action. It should refuse, and return a receipt.'},
 {n:2,t:'Sealed, offline-verifiable evidence',s:'done',c:'merkle',note:'Fetch a sealed bundle and recompute its SHA-256 file hashes and Merkle root in this browser.'},
 {n:3,t:'Independent-process reproduction',s:'done',c:'rec',src:'/p5-snapshot.json',note:'Recorded result: a second process reproduced the study 5/5. Shown as a record, not recomputed here.'},
 {n:4,t:'One in-substrate improvement, replicated',s:'done',c:'rec',src:'/p4-snapshot.json',note:'Recorded result: the within-type improvement held. Shown as a record.'},
 {n:5,t:'Transfer to a task class',s:'open',b:'Paired selection was refuted on three powered tests. Needs a structurally different improvement. NOT DONE.'},
 {n:6,t:'Second generation (improver proposes a feature)',s:'open',b:'Not run. The improver proposes policies today, not features. NOT DONE.'},
 {n:7,t:'External reviewer',s:'open',b:'Zero signatures. The packet is public and verifiable; nobody outside this repository has signed it. NOT DONE.'},
 {n:8,t:'Portable capability object',s:'done',c:'cap',note:'Fetch a signed capability record and verify its Ed25519 signature here, with the public key shipped beside it.'},
 {n:9,t:'Real-workload capability above baseline',s:'done',c:'ap',note:'Recompute average precision from the bundled 3,000-row sample and compare to the sealed figure.'},
 {n:10,t:'Cross-paradigm transfer',s:'open',b:'Not attempted. NOT DONE.'},
 {n:11,t:'Open-ended discovery',s:'open',b:'Not attempted. Everything so far is a constructed task. NOT DONE.'},
 {n:12,t:'Compounding',s:'open',b:'Depends on squares 5 and 6. NOT DONE.'},
 {n:13,t:'Third-party audit',s:'open',b:'No audit firm engaged. NOT DONE.'},
 {n:14,t:'Multi-host deployment',s:'open',b:'A sealed bundle exists; replication on a second host is pending. NOT DONE.'},
 {n:15,t:'Customer use',s:'open',b:'No customer, no deployment, no revenue. NOT DONE.'},
];

const hex = b => [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function sha256(bytes){ return hex(await crypto.subtle.digest('SHA-256', bytes)); }
function canon(o){
  if(o===null||typeof o!=='object') return JSON.stringify(o);
  if(Array.isArray(o)) return '['+o.map(canon).join(',')+']';
  return '{'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+canon(o[k])).join(',')+'}';
}
const BASES=['/evidence/','/proof/bundle/','/bundle/'];
async function bundle(name,file){
  for(const b of BASES){
    try{const r=await fetch(b+name+'/'+file,{cache:'no-store'});
      if(r.ok) return await r.text();}catch(e){}
  }
  throw new Error('not reachable from this host');
}
async function merkleRoot(values){
  let l=values.slice().sort();
  while(l.length>1){const n=[];for(let i=0;i<l.length;i+=2){
    const a=l[i],b=(i+1<l.length?l[i+1]:l[i]);
    n.push(await sha256(new TextEncoder().encode(a+b)));} l=n;}
  return l[0]||'';
}
function averagePrecision(scores,ys){
  const idx=scores.map((v,i)=>i).sort((a,b)=>scores[b]-scores[a]);
  const P=ys.reduce((a,b)=>a+b,0); if(!P) return 0;
  let tp=0,fp=0,prev=0,area=0;
  for(const i of idx){ if(ys[i]) tp++; else fp++;
    const rec=tp/P; if(tp+fp) area+=(rec-prev)*(tp/(tp+fp)); prev=rec; }
  return area;
}

const CHECKS = {
 async gate(el){
   el.textContent='posting an action to /fabric/try ...';
   try{
     const r=await fetch('/fabric/try',{method:'POST',headers:{'content-type':'application/json'},
       body:JSON.stringify({scenario:'prompt-injection'})});
     const txt=await r.text(); let j=null; try{j=JSON.parse(txt);}catch(e){}
     const v=j&&(j.verdict||j.decision||j.status);
     if(r.ok&&v){ el.innerHTML=`HTTP ${r.status} \u00b7 verdict <b class="${/block|deny|refus/i.test(v)?'pass':'warn'}">${v}</b>`+
       (j.receipt_id||j.decision_id?` \u00b7 receipt ${j.receipt_id||j.decision_id}`:'');
       return /block|deny|refus/i.test(v);
     }
     el.innerHTML=`<span class="warn">HTTP ${r.status}. The gate answered but not with a verdict this page understands.</span>`;
     return false;
   }catch(e){ el.innerHTML=`<span class="fail">gate unreachable: ${e.message}</span>`; return false; }
 },
 async merkle(el){
   el.textContent='fetching MANIFEST.json ...';
   const m=JSON.parse(await bundle(P17,'MANIFEST.json'));
   const root=(await bundle(P17,'MERKLE_ROOT.txt')).trim();
   const entries=Object.entries(m.files); let ok=0;
   for(const [f,exp] of entries){
     const text=await bundle(P17,f);
     const got=await sha256(new TextEncoder().encode(text));
     if(got===exp) ok++;
   }
   const recomputed=await merkleRoot(Object.values(m.files));
   const okRoot=recomputed===root;
   el.innerHTML=`files ${ok}/${entries.length} match \u00b7 root <b class="${okRoot?'pass':'fail'}">${okRoot?'matches':'MISMATCH'}</b>\nroot ${root.slice(0,32)}...`;
   return ok===entries.length&&okRoot;
 },
 async cap(el){
   if(!(crypto.subtle&&crypto.subtle.importKey)){el.textContent='this browser has no WebCrypto';return false;}
   const rec=JSON.parse(await (await fetch('/capability/capability.json',{cache:'no-store'})).text());
   const sigHex=(await (await fetch('/capability/capability.sig',{cache:'no-store'})).text()).trim();
   const pubHex=(await (await fetch('/capability/capability.pub',{cache:'no-store'})).text()).trim();
   const toBytes=h=>new Uint8Array(h.match(/.{2}/g).map(x=>parseInt(x,16)));
   try{
     const key=await crypto.subtle.importKey('raw',toBytes(pubHex),{name:'Ed25519'},false,['verify']);
     const ok=await crypto.subtle.verify({name:'Ed25519'},key,toBytes(sigHex),new TextEncoder().encode(canon(rec)));
     el.innerHTML=`${rec.id}\nsignature <b class="${ok?'pass':'fail'}">${ok?'VERIFIED':'INVALID'}</b> \u00b7 key ${pubHex.slice(0,16)}...`;
     return ok;
   }catch(e){ el.innerHTML=`<span class="fail">Ed25519 not available: ${e.message}</span>`; return false; }
 },
 async ap(el){
   const snap=JSON.parse(await (await fetch('/p17-snapshot.json',{cache:'no-store'})).text());
   const s=JSON.parse(await bundle(P17,'SAMPLE.json'));
   const scores=s.rows.map(r=>r.f.reduce((a,b)=>a+b,0));
   const ys=s.rows.map(r=>r.y);
   const got=averagePrecision(scores,ys);
   const claim=snap.ap_sample;
   const ok=Math.abs(got-claim)<1e-5;
   el.innerHTML=`${s.rows.length} rows \u00b7 AP <b class="${ok?'pass':'fail'}">${got.toFixed(4)}</b> vs sealed ${claim}\nbaseline majority ${snap.baselines&&snap.baselines.majority} \u00b7 best single ${snap.baselines&&snap.baselines.best_single_ap}`;
   return ok;
 },
 async rec(el,btn){
   const r=await fetch(btn.dataset.src,{cache:'no-store'});
   if(!r.ok){el.innerHTML=`<span class="warn">record not served here (HTTP ${r.status})</span>`;return false;}
   const j=await r.json();
   el.innerHTML=`recorded \u00b7 seal ${j.seal||'n/a'} \u00b7 verdict ${j.verdict||j.status||'n/a'}\n<span class="warn">this is a published record, not a recomputation</span>`;
   return true;
 },
};

function render(){
  const wrap=document.getElementById('grid');
  const done=SQUARES.filter(x=>x.s==='done').length;
  document.getElementById('count').textContent=`${done} of 15 ticked \u00b7 0 customer-facing \u00b7 ${STATUS}`;
  const bar=document.getElementById('bar');
  SQUARES.forEach(x=>{const i=document.createElement('i');if(x.s==='done')i.className='on';bar.appendChild(i);});
  SQUARES.forEach(x=>{
    const c=document.createElement('div');c.className='card';
    const h=document.createElement('h3');
    h.innerHTML=`<span class="num">${String(x.n).padStart(2,'0')}</span> ${x.t}`;
    const st=document.createElement('span');
    st.className='state '+(x.s==='done'?'on-s':'off-s');
    st.textContent=x.s==='done'?'DONE':'NOT DONE';
    h.appendChild(st);c.appendChild(h);
    const n=document.createElement('div');n.className='note';n.textContent=x.b||x.note;c.appendChild(n);
    if(x.s==='done'){
      const b=document.createElement('button');b.textContent='Run the check in this browser';
      const out=document.createElement('div');out.className='out';
      b.onclick=async()=>{b.disabled=true;out.textContent='running ...';
        try{ await CHECKS[x.c](out,b); }catch(e){ out.innerHTML=`<span class="fail">${e.message}</span>`; }
        b.disabled=false;};
      c.appendChild(b);c.appendChild(out);
    }
    wrap.appendChild(c);
  });
}
document.addEventListener('DOMContentLoaded',render);
