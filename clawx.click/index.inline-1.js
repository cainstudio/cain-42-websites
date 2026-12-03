async function plEvidenceVerify(){
 var el=document.getElementById('ple-result'); el.textContent='checking...';
 try{
  var KEY="b6hfA2rpAdV29FOdhNXGkk4t91mCV0AnfFYwq0HO0R8=";
  var rec=await (await fetch('/evidence/proofloop-fresh-eval/record.json',{cache:'no-store'})).json();
  var b2a=function(b){return Uint8Array.from(atob(b),function(c){return c.charCodeAt(0);});};
  var payload=b2a(rec.signed_payload_b64), sig=b2a(rec.signature.sig_b64), raw=b2a(KEY);
  var key=await crypto.subtle.importKey('raw',raw,{name:'Ed25519'},false,['verify']);
  var ok=await crypto.subtle.verify({name:'Ed25519'},key,sig,payload);
  var dig=await crypto.subtle.digest('SHA-256',payload);
  var hex=Array.from(new Uint8Array(dig)).map(function(x){return x.toString(16).padStart(2,'0');}).join('');
  var hashOk=(hex===rec.record_sha256);
  var fp="SHA256:"+Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw))).map(function(x){return x.toString(16).padStart(2,'0');}).join('');
  var keyOk=(fp==="SHA256:2232b4add9b35d4016e5be270df4ed56e0dc9b39a0530ac69891073253aae90d");
  el.style.color=(ok&&hashOk&&keyOk)?'#0a7':'#c22';
  el.textContent=(ok&&hashOk&&keyOk)?('VERIFIED — Ed25519 signature valid, hash matches, key '+fp.slice(0,22)+'…'):('NOT VERIFIED (sig '+ok+', hash '+hashOk+', key '+keyOk+')');
 }catch(e){el.style.color='#c22'; el.textContent='Your browser lacks Ed25519 WebCrypto — use the command below instead ('+e+')';}
}
