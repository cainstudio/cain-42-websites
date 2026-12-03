"use strict";
// VERIFY CAIN-42 -- everything on this page is recomputed in YOUR browser from the published files.
// Canonical JSON / SHA-256 / Ed25519 / registry check: the same functions as the Verification Center
// (proof/bundle/claims/verification-center.js), so the two pages cannot disagree.
const jstr=s=>JSON.stringify(s).replace(/[\u007f-￿]/g,c=>"\\u"+c.charCodeAt(0).toString(16).padStart(4,"0"));
function canon(o){if(o===null)return"null";if(Array.isArray(o))return"["+o.map(canon).join(",")+"]";
 if(typeof o==="object")return"{"+Object.keys(o).sort().map(k=>jstr(k)+":"+canon(o[k])).join(",")+"}";
 if(typeof o==="string")return jstr(o);return JSON.stringify(o)}
const enc=new TextEncoder(),hex=u=>[...new Uint8Array(u)].map(x=>x.toString(16).padStart(2,"0")).join("");
const sha=async b=>hex(await crypto.subtle.digest("SHA-256",b));
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function edOk(pub,sig,msg){try{const k=await crypto.subtle.importKey("raw",b64(pub),{name:"Ed25519"},false,["verify"]);return await crypto.subtle.verify({name:"Ed25519"},k,b64(sig),enc.encode(msg))}catch(e){return false}}
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
async function getJSON(u){const r=await fetch(u,{cache:"no-store"});if(!r.ok)throw new Error(u+" "+r.status);return r.json()}
async function getBytes(u){const r=await fetch(u,{cache:"no-store"});if(!r.ok)throw new Error(u+" "+r.status);return r.arrayBuffer()}
async function verifyRegistry(reg,key){const why=[];const body={};for(const k of Object.keys(reg))if(k!=="registry_digest"&&k!=="signature_b64")body[k]=reg[k];
 const d=await sha(enc.encode(canon(body)));
 if(d!==reg.registry_digest)why.push("edited after signing");
 if(reg.evidence_root_public_key_b64!==key)why.push("names a different key than the key it is checked against");
 if(!await edOk(key,reg.signature_b64,reg.registry_digest))why.push("Ed25519 signature does not verify");
 return{ok:!why.length,why,digest:d}}
// proof-fabric documents are signed as sha256(canon({domain,...body})) -- floats appear there, so for them we
// verify the signature over the PUBLISHED digest and check every file hash; the offline verifier recomputes the rest.
async function verifyManifest(man,key){const s=man.signature||{};return{sig:await edOk(s.public_key_b64,s.signature_b64,s.digest_sha256),samekey:s.public_key_b64===key}}

const BASE=document.getElementById("c42-verify").dataset.base;   // "/proof/bundle/" or "/evidence/"
let REG=null,KEY=null;
// Trust anchor. A key fetched from this server proves only that the files were not changed after signing
// (integrity), not who signed them: whoever controls the server controls both. The caller pins a key obtained
// elsewhere, as #pin=<base64> in the URL or in the box below; without one, every result says "unpinned. integrity only."
function pinnedKey(){const m=/(?:^|[#&])pin=([A-Za-z0-9+\/=]{43,44})/.exec(decodeURIComponent(location.hash||""));return m?m[1]:null}
const fp=async k=>sha(b64(k));
function pinBox(){if($("vf-pin"))return;const f=document.createElement("form");f.id="vf-pin";f.style.margin="0 0 12px";
 f.innerHTML='<label>Pin the evidence-root key (base64 Ed25519 public key you obtained from a channel this server does not control): '+
  '<input name="k" size="48" spellcheck="false" autocomplete="off" value="'+esc(pinnedKey()||"")+'"></label> <button>Verify against this key</button>';
 f.onsubmit=e=>{e.preventDefault();const k=f.k.value.trim();location.hash=k?"pin="+encodeURIComponent(k):"";summary()};
 $("vf-summary").before(f)}
const STATE_TXT={REPRODUCIBLE:"verified, and anyone can re-run the check",VERIFIED:"verified",TESTED:"tested (automated tests), not independently verified",
 CLAIMED:"claimed only: no evidence yet",SUPERSEDED:"replaced by a newer claim, kept for history",INDEPENDENTLY_VERIFIED:"verified by a third party"};
function pill(state){const cls=state==="REPRODUCIBLE"||state==="VERIFIED"?"st-live":state==="TESTED"?"st-partial":"st-none";return `<span class="st ${cls}">${esc(state)}</span>`}

async function summary(){
 const box=$("vf-summary");
 try{
  const [man,bm,att,tm,mon,keyDoc]=await Promise.all([getJSON(BASE+"proof-fabric/MANIFEST.json"),getJSON(BASE+"proof-fabric/BUILD_MANIFEST.json"),
   getJSON(BASE+"proof-fabric/DEPLOYMENT_ATTESTATION.json"),getJSON(BASE+"proof-fabric/TEST_MANIFEST.json"),
   getJSON(BASE+"integrity-monitor/latest.json").catch(()=>null),getJSON(BASE+"claims/evidence-root.pub.json")]);
  pinBox();
  const published=keyDoc.public_key_b64||keyDoc.evidence_root_public_key_b64||keyDoc.key, PIN=pinnedKey();
  KEY=PIN||published;
  const anchor=PIN?(PIN===published?"PINNED by you; this server publishes the same key":"PINNED by you; this server publishes a DIFFERENT key, so its signatures do not verify against your pin")
   :"unpinned. integrity only. (the key came from this same server; pin one from elsewhere to check who signed)";
  REG=await getJSON(BASE+"claims/CAIN42_FINAL_PUBLIC_CLAIMS.json");
  const rv=await verifyRegistry(REG,KEY), mv=await verifyManifest(man,KEY);
  const counts={};for(const c of REG.claims){const s=(c.status_model||{}).state||c.status;counts[s]=(counts[s]||0)+1}
  const t=tm.totals, d=bm.artifact_vs_commit;
  const verifierHash=(man.files||{})["verify_proof_fabric.py.txt"]||"";
  box.innerHTML=`<table class="c42-table"><tbody>
<tr><th>Current release</th><td>git <code>${esc(bm.git_commit.slice(0,12))}</code> · ${esc(bm.release)}</td></tr>
<tr><th>Build</th><td>${esc(bm.build.type)}. Artifact (the running files): <code>${esc(bm.artifact.tree_sha256.slice(0,16))}…</code>, ${d.identical_to_commit} of ${d.files} files byte-identical to the commit, ${d.modified_vs_commit.length+d.untracked.length} not (listed in the build manifest)</td></tr>
<tr><th>Deployment</th><td>id <code>${esc(att.deployment_id)}</code>, started ${esc(att.deployment_timestamp)}; running code matches the artifact: <b>${att.running_code_matches_artifact?"yes":"NO"}</b>. Hardware attestation: <b>not available</b></td></tr>
<tr><th>Trust anchor</th><td><b>${esc(anchor)}</b> · key SHA-256 fingerprint <code>${esc(await fp(KEY))}</code></td></tr>
<tr><th>Evidence root</th><td>Ed25519 <code>${esc(KEY.slice(0,20))}…</code> · claims registry signature: <b>${rv.ok?"VALID (checked in your browser"+(PIN?", pinned key)":"; unpinned. integrity only.)"):"INVALID: "+esc(rv.why.join("; "))}</b> · proof-fabric manifest signature: <b>${mv.sig&&mv.samekey?(PIN?"VALID":"VALID (unpinned. integrity only.)"):"INVALID"}</b></td></tr>
<tr><th>Claims</th><td>${REG.claims.length} signed claims: ${Object.entries(counts).map(([k,v])=>`${v} ${esc(k)}`).join(" · ")}. Independently verified by a third party: <b>0</b></td></tr>
<tr><th>Tests</th><td>${t.tests} tests in the run of ${esc(tm.generated||"UNKNOWN")}: ${t.passed} passed, ${t.failed} failed, ${t.xfailed} known gaps (expected failures), ${t.skipped} skipped · <a href="${BASE}proof-fabric/TEST_MANIFEST.json">test manifest</a></td></tr>
<tr><th>Last verification</th><td>${mon?`${esc(mon.run_at)}: <b>${esc(mon.result)}</b> (integrity monitor, every 6 h, run from outside against all 3 sites)`:"not yet run"} · <a href="${BASE}integrity-monitor/history.jsonl">history</a></td></tr>
<tr><th>Verifier version</th><td><code>verify_proof_fabric.py</code> sha256 <code>${esc(verifierHash.slice(0,16))}…</code> · <a href="${BASE}proof-fabric/verify_proof_fabric.py.txt">download</a> (imports nothing from CAIN-42)</td></tr>
<tr><th>Limitations</th><td><a href="${BASE}proof-fabric/NEGATIVE_EVIDENCE.json">published failures and fixes</a> · <a href="${BASE}proof-fabric/PERFORMANCE_INDEX.json">benchmarks that lack required conditions</a> · each claim's own limits below</td></tr>
</tbody></table>`;
  const cats=[...new Set(REG.claims.map(c=>c.category))].sort(), states=[...new Set(REG.claims.map(c=>(c.status_model||{}).state))].sort();
  $("vf-cat").innerHTML='<option value="">all categories</option>'+cats.map(c=>`<option>${esc(c)}</option>`).join("");
  $("vf-state").innerHTML='<option value="">all states</option>'+states.map(c=>`<option>${esc(c)}</option>`).join("");
  table();
 }catch(e){box.textContent="Could not load the published evidence: "+e.message+". The offline verifier below does not need this page."}
}
function table(){
 const cat=$("vf-cat").value, st=$("vf-state").value, rows=REG.claims.filter(c=>(!cat||c.category===cat)&&(!st||(c.status_model||{}).state===st));
 $("vf-claims").innerHTML=`<div class="c42-table-wrap"><table class="c42-table stack"><thead><tr><th>Claim</th><th>Category</th><th>State</th><th>Label</th><th></th></tr></thead><tbody>`+
  rows.map(c=>`<tr><td><code>${esc(c.claim_id)}</code></td><td>${esc(c.category)}</td><td>${pill((c.status_model||{}).state)}</td><td>${esc(c.public_label)}</td><td><button class="c42-btn" type="button" data-claim="${esc(c.claim_id)}">Follow the evidence</button></td></tr>`).join("")+`</tbody></table></div>`;
 for(const b of document.querySelectorAll("[data-claim]"))b.onclick=()=>chain(b.dataset.claim);
}
async function chain(id){
 const c=REG.claims.find(x=>x.claim_id===id), box=$("vf-chain"), sm=c.status_model||{};
 box.innerHTML=`<h3>${esc(id)}</h3><p>${esc(c.statement)}</p><p class="c42-note">Checking every artifact in your browser…</p>`;
 box.scrollIntoView({behavior:"smooth",block:"start"});
 const arts=[];for(const a of c.artifacts){const url=BASE+a.bundle+"/"+a.file;let got="",ok=false;
  try{got=await sha(await getBytes(url));ok=got===a.sha256}catch(e){got="unreachable"}
  arts.push(`<li><a href="${esc(url)}">${esc(a.bundle+"/"+a.file)}</a><br>signed SHA-256 <code>${esc(a.sha256.slice(0,24))}…</code><br>your browser computed <code>${esc(got.slice(0,24))}…</code> <b>${ok?"MATCH":"MISMATCH"}</b></li>`)}
 const verifiers=c.artifacts.filter(a=>a.file.startsWith("verify")).map(a=>`<a href="${esc(BASE+a.bundle+"/"+a.file)}">${esc(a.file)}</a>`);
 const bundles=[...new Set(c.artifacts.map(a=>a.bundle))];
 box.innerHTML=`<h3>${esc(id)} ${pill(sm.state)}</h3>
<ol class="c42-chain">
<li><b>Claim</b> (version ${esc(c.claim_version)}, ${esc(c.category)}): ${esc(c.statement)}<br><span class="c42-note">What that state means: ${esc(STATE_TXT[sm.state]||sm.state)}. ${sm.superseded_by?"Superseded by "+esc(sm.superseded_by.join(", "))+".":""}</span></li>
<li><b>Evidence</b>: ${c.artifacts.length?`${c.artifacts.length} pinned file(s) in ${bundles.map(b=>`<a href="${esc(BASE+b+"/REPRODUCE.txt")}">${esc(b)}</a>`).join(", ")}; environment ${esc((c.evidence_environment||[]).join(" + "))}`:"none: a statement with no artifact (see its limits)"}</li>
<li><b>Hash</b>: <ul>${arts.join("")||"<li>no artifact</li>"}</ul></li>
<li><b>Signature</b>: the claim is inside the Ed25519-signed claims registry (digest <code>${esc(REG.registry_digest.slice(0,16))}…</code>), whose signature your browser checked above</li>
<li><b>Test</b>: ${esc(c.verification_method)}</li>
<li><b>Source</b>: registry issued from git <code>${esc((REG.git_commit||"").slice(0,12))}</code>. The implementation source is not published; its files are hashed in the <a href="${BASE}proof-fabric/ARTIFACT_FILES.json">artifact list</a></li>
<li><b>Verifier</b>: ${verifiers.length?verifiers.join(", ")+" (imports nothing from CAIN-42)":"see the bundle's REPRODUCE.txt"}; or check everything at once: <code>python3 verify_proof_fabric.py ${location.origin}${BASE}proof-fabric/ --claims --text</code></li>
<li><b>Limits</b>: ${esc(c.limits)}</li></ol>`;
}
document.addEventListener("DOMContentLoaded",async()=>{await summary();$("vf-cat").onchange=table;$("vf-state").onchange=table;
 // Deep link from the ticker: /verify.html#<claim_id> opens that claim's evidence chain.
 const id=decodeURIComponent((location.hash||"").slice(1));
 if(id&&REG&&REG.claims.some(c=>c.claim_id===id))chain(id);});
