"use strict";
const $=id=>document.getElementById(id), enc=new TextEncoder();
const okb=t=>'<span class="ok">'+t+'</span>', bad=t=>'<span class="bad">'+t+'</span>';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function jstr(s){return JSON.stringify(s).replace(/[\u007f-￿]/g,c=>"\\u"+c.charCodeAt(0).toString(16).padStart(4,"0"))}
function canon(o){if(o===null)return"null";if(Array.isArray(o))return"["+o.map(canon).join(",")+"]";
 if(typeof o==="object")return"{"+Object.keys(o).sort().map(k=>jstr(k)+":"+canon(o[k])).join(",")+"}";
 if(typeof o==="string")return jstr(o);return JSON.stringify(o)}
async function sha(bytes){return new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))}
const hex=u=>[...u].map(x=>x.toString(16).padStart(2,"0")).join("");
async function verifySig(pubB64,sigB64,msg){try{const k=await crypto.subtle.importKey("raw",b64(pubB64),{name:"Ed25519"},false,["verify"]);return await crypto.subtle.verify({name:"Ed25519"},k,b64(sigB64),msg)}catch(e){return false}}
async function verifyProof(p){const body={};for(const k of Object.keys(p))if(k!=="signature_b64"&&k!=="public_key_b64")body[k]=p[k];
 return verifySig(p.public_key_b64,p.signature_b64,await sha(enc.encode(canon(body))))}
async function qcDigest(qc){const st={cluster_id:qc.cluster_id,authority_epoch:qc.authority_epoch,view:qc.view,sequence:qc.sequence,request_id:qc.request_id,request_digest:qc.request_digest,state_root:qc.state_root,
 membership_hash:hex(await sha(enc.encode(canon(qc.membership_config)))),created_at:qc.created_at,expires_at:qc.expires_at};return sha(enc.encode(canon(st)))}
async function verifyQC(qc,quorum,pinned){const d=await qcDigest(qc),valid=[],invalid=[],unknown=[];
 for(const [n,s] of Object.entries(qc.votes||{})){if(!(n in qc.membership_config)){unknown.push(n);continue}
  (await verifySig(qc.membership_config[n],s,d)?valid:invalid).push(n)}
 let pin=null;if(pinned&&Object.keys(pinned).length){pin=Object.keys(qc.membership_config).every(n=>pinned[n]===qc.membership_config[n])&&Object.keys(pinned).length===Object.keys(qc.membership_config).length}
 return{valid,invalid,unknown,pinned:pin,ok:new Set(valid).size>=quorum&&(pin===null||pin===true)}}
function agreement(proofs){const m={};for(const p of proofs)(m[p.sequence]=m[p.sequence]||new Set()).add(p.state_root);return Object.values(m).every(s=>s.size===1)}
const row=(ok,t,d)=>'<tr><td>'+(ok?okb("PASS"):bad("FAIL"))+'</td><td>'+esc(t)+'</td><td class="mut">'+esc(d||"")+'</td></tr>';
async function get(u,o){const r=await fetch(u,o);if(!r.ok)throw new Error(u+" "+r.status);return r.json()}
if(!crypto||!crypto.subtle){$("webcrypto").innerHTML=bad("This browser has no WebCrypto.")}else{crypto.subtle.generateKey({name:"Ed25519"},false,["sign"]).catch(()=>{$("webcrypto").innerHTML=bad("This browser lacks WebCrypto Ed25519 (use a current Chrome, Safari 17+ or Firefox 130+).")})}
// paths differ per site: the two gateway-served sites use /proof/bundle/, clawx.click uses /evidence/
const RUN="cluster-fault-test-2026-09-21-run2";const PATHS=["/proof/bundle/"+RUN+"/bundle.json","/evidence/"+RUN+"/bundle.json"];
let REC=null;
async function loadRec(){for(const p of PATHS){try{return await get(p,{cache:"no-store"})}catch(e){}}throw new Error("recording not found on this site")}
async function verifyRec(b){let h="<table>";let allok=true;
 for(const s of b.steps){const ps=s.state_proofs||[];for(const p of ps){const ok=await verifyProof(p);allok=allok&&ok;h+=row(ok,"["+s.name.split(" ")[0]+"] state proof "+p.node_id,"seq "+p.sequence+" root "+p.state_root.slice(0,10))}
  if(ps.length){const a=agreement(ps);allok=allok&&a;h+=row(a,"["+s.name.split(" ")[0]+"] replicas at one sequence share one state root")}
  for(const q of s.quorum_certificates||[]){const r=await verifyQC(q.qc,q.required_quorum,q.pinned_keys);allok=allok&&r.ok;
   h+=row(r.ok,"["+s.name.split(" ")[0]+"] quorum certificate "+q.qc.request_id+": "+new Set(r.valid).size+" valid signers (need "+q.required_quorum+")","invalid:"+r.invalid.length+" pinned-keys-match:"+r.pinned)}}
 return h+"</table><p>"+(allok?okb("All checks passed"):bad("Verification FAILED"))+" <span class='mut'>(signatures and recorded agreement only; not independence, not fault tolerance)</span></p>"}
$("rec-load").onclick=async()=>{$("rec-out").textContent="verifying…";try{REC=await loadRec();$("rec-out").innerHTML=await verifyRec(REC);$("rec-tamper").disabled=false}catch(e){$("rec-out").innerHTML=bad(esc(e.message))}};
$("rec-tamper").onclick=async()=>{const t=JSON.parse(JSON.stringify(REC));const p=t.steps.find(s=>(s.state_proofs||[]).length).state_proofs[0];p.state_root=p.state_root.replace(/^./,c=>c==="a"?"b":"a");
 $("rec-out").innerHTML="<p class='warn'>Changed one hex character of one state root. Verifying the altered copy:</p>"+await verifyRec(t)};
$("live-go").onclick=async()=>{$("live-out").textContent="fetching…";try{const j=await get("/api/v1/lab/live-proofs");let h="<table>";let all=j.proofs.length>0;
 const pins=j.pinned_keys||{};for(const p of j.proofs){const sig=await verifyProof(p),pin=pins[p.node_id]===p.public_key_b64,ok=sig&&pin;all=all&&ok;h+=row(ok,"state proof "+p.node_id+(j.placement&&j.placement[p.node_id]?" ("+j.placement[p.node_id]+")":""),"seq "+p.sequence+" root "+p.state_root.slice(0,10)+" signature "+(sig?"valid":"INVALID")+", key "+(pin?"matches published membership":"NOT in published membership"))}
 h+=row(j.proofs.length>=3,"replicas answering",j.proofs.length+"/"+Object.keys(pins).length+" (a quorum is 3)");
 const keys=new Set(j.proofs.map(p=>p.public_key_b64)).size,a=agreement(j.proofs);h+=row(keys===j.proofs.length,"distinct signing keys",keys+"/"+j.proofs.length)+row(a,"replicas at one sequence share one state root");
 $("live-out").innerHTML=h+"</table><p>"+(all&&a&&j.proofs.length>=3?okb("Verified in your browser"):bad("Not verified"))+"</p>"}catch(e){$("live-out").innerHTML=bad(esc(e.message))}};
function log(t){const l=$("sbx-log");l.textContent=new Date().toISOString().slice(11,19)+" "+t+"\n"+l.textContent}
async function refresh(){try{const s=await get("/api/v1/lab/status");$("sbx-nodes").innerHTML=s.nodes.map(n=>'<div class="node"><b>node '+n.index+'</b> '+(n.reachable?okb("up"):bad("down"))+(n.is_primary?" (primary)":"")+'<br><span class="mut">seq '+(n.sequence??"–")+" root "+(n.state_root?n.state_root.slice(0,8):"–")+"</span></div>").join("");return s}catch(e){$("sbx-nodes").innerHTML=bad(esc(e.message))}}
$("sbx-refresh").onclick=refresh;
$("sbx-send").onclick=async()=>{log("submitting…");try{const j=await get("/api/v1/lab/authorize",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:$("f-action").value,resource:$("f-resource").value,requested_authority:$("f-auth").value})});
 const r=j.result;let h="<p><b>"+esc(r.status)+"</b> decision "+esc(r.decision)+" · signers reported by node: "+esc(r.quorum_certificate_accepted_signers)+" · sequence "+esc(r.sequence)+"</p>";
 if(j.quorum_certificate){const v=await verifyQC(j.quorum_certificate,3,j.pinned_keys);h+="<p>Your browser verified "+new Set(v.valid).size+" valid vote signature(s) on the quorum certificate: "+(v.ok?okb("quorum met (>=3), membership keys match the nodes' own"):bad("quorum NOT met or keys mismatch"))+"</p>"}
 else h+="<p class='warn'>No quorum certificate was issued: the request did not commit.</p>";
 const proofs=j.nodes.filter(n=>n.state_proof).map(n=>n.state_proof);let okc=0;for(const p of proofs)if(await verifyProof(p))okc++;
 h+="<p>"+okc+"/"+proofs.length+" reachable nodes' state-proof signatures verified; agreement (same sequence ⇒ same root): "+(agreement(proofs)?okb("yes"):bad("no"))+"</p>";
 $("sbx-out").innerHTML=h;log(r.status+" seq "+r.sequence);refresh()}catch(e){$("sbx-out").innerHTML=bad(esc(e.message));log(e.message)}};
async function fault(b){try{const j=await get("/api/v1/lab/fault",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(b)});log(JSON.stringify(j));refresh()}catch(e){log(e.message)}}
$("sbx-crash").onclick=()=>fault({action:"crash",node:+$("f-node").value});$("sbx-restore").onclick=()=>fault({action:"restore"});
(async()=>{const x=await fetch("/proof/bundle/AI_VERIFY.json",{method:"HEAD"}).then(r=>r.ok).catch(()=>false);if(!x){$("aiv").href=$("aiv2").href="/evidence/AI_VERIFY.json"}else{$("aiv").href=$("aiv2").href="/proof/bundle/AI_VERIFY.json"}refresh()})();
