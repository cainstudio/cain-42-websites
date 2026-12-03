(async function(){
 const data=await (await fetch('/investors-claims42.json',{cache:'no-store'})).json();
 const g=document.getElementById('grid'),q=document.getElementById('q'),cat=document.getElementById('cat'),st=document.getElementById('st');
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 [...new Set(data.claims.map(c=>c.category))].sort().forEach(v=>cat.add(new Option(v,v)));
 [...new Set(data.claims.map(c=>c.status))].sort().forEach(v=>st.add(new Option(v,v)));
 const pick=urls=>{const h=location.host;return urls.find(u=>u.includes('//'+h+'/'))||urls[0];};
 function draw(){const t=q.value.toLowerCase();g.innerHTML='';
  data.claims.forEach((c,i)=>{if(cat.value&&c.category!==cat.value)return;if(st.value&&c.status!==st.value)return;
   if(t&&!(c.title+' '+c.statement+' '+c.category).toLowerCase().includes(t))return;
   const n=String(i+1).padStart(2,'0');const d=document.createElement('article');d.className='card';d.id='c'+n;
   d.innerHTML=`<div class="top"><span class="n">${n}</span><span class="t">${esc(c.title)}</span><span class="tag">${esc(c.category)}</span><span class="tag st-${esc(c.status)}">${esc(c.status)}</span></div>
   <p>${esc(c.statement)}</p><details><summary>Evidence (${c.artifacts.length}) · limits · how to verify</summary>
   <ul class="arts">${c.artifacts.map((a,k)=>`<li><a href="${esc(pick(a.urls))}" target="_blank" rel="noopener">${esc(a.file)}</a> ${a.sha256?`<button data-i="${i}" data-k="${k}">Check</button><span class="res"></span>`:''}</li>`).join('')}</ul>
   <p class="lim"><b>Limits:</b> ${esc(c.limits)}</p><p class="lim"><b>Verify:</b> ${esc(c.verify)}</p></details>`;
   g.appendChild(d);});}
 g.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const a=data.claims[+b.dataset.i].artifacts[+b.dataset.k];
  const out=b.nextElementSibling;out.textContent=' checking…';
  try{const u=new URL(pick(a.urls));const r=await fetch(u.host===location.host?u.pathname:u.href,{cache:'no-store'});
   const buf=await r.arrayBuffer();const hx=[...new Uint8Array(await crypto.subtle.digest('SHA-256',buf))].map(x=>x.toString(16).padStart(2,'0')).join('');
   if(hx===a.sha256){out.className='res okk';out.textContent=' ✓ SHA-256 matches the signed digest';}
   else{out.className='res bad';out.textContent=' ✗ digest differs (file may have been updated since signing): '+hx.slice(0,16)+'…';}}
  catch(err){out.className='res bad';out.textContent=' could not fetch from this page ('+err.name+'); open the link instead';}});
 [q,cat,st].forEach(x=>x.addEventListener('input',draw));draw();
 if(location.hash){const el=document.querySelector(location.hash);if(el){el.querySelector('details').open=true;el.scrollIntoView();}}
})();
