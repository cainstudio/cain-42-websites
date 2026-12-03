// Generated from scripts/cain42_bft/pbft_qc_proof_page/pbft-proof.js (verification functions only).
"use strict";
// ---- JSON parser that keeps number lexemes, so re-serialisation is byte-exact with Python's json.dumps.
class Num{constructor(s){this.s=s;this.v=Number(s)}}
function parse(t){let i=0;const ws=()=>{while(/\s/.test(t[i]))i++};
 function val(){ws();const c=t[i];
  if(c==="{"){i++;const o={};ws();if(t[i]==="}"){i++;return o}for(;;){ws();const k=str();ws();i++;o[k]=val();ws();if(t[i]===","){i++;continue}i++;return o}}
  if(c==="["){i++;const a=[];ws();if(t[i]==="]"){i++;return a}for(;;){a.push(val());ws();if(t[i]===","){i++;continue}i++;return a}}
  if(c==='"')return str();
  if(t.startsWith("true",i)){i+=4;return true}if(t.startsWith("false",i)){i+=5;return false}if(t.startsWith("null",i)){i+=4;return null}
  const m=/^-?\d+(\.\d+)?([eE][+-]?\d+)?/.exec(t.slice(i,i+40));if(!m)throw new Error("bad JSON at "+i);i+=m[0].length;return new Num(m[0])}
 function str(){const s=i;i++;while(t[i]!=='"'){if(t[i]==="\\")i++;i++}i++;return JSON.parse(t.slice(s,i))}
 return val()}
const jstr=s=>JSON.stringify(s).replace(/[\u0080-￿]/g,c=>"\\u"+c.charCodeAt(0).toString(16).padStart(4,"0"));
function canon(o){if(o===null)return"null";if(o instanceof Num)return o.s;if(typeof o==="boolean")return String(o);
 if(Array.isArray(o))return"["+o.map(canon).join(",")+"]";
 if(typeof o==="object")return"{"+Object.keys(o).sort().map(k=>jstr(k)+":"+canon(o[k])).join(",")+"}";
 if(typeof o==="string")return jstr(o);if(typeof o==="number")return pyNum(o);throw new Error("cannot canonicalise")}
function pyNum(x){if(Number.isInteger(x))return String(x);return String(x)}
const enc=new TextEncoder(),hex=u=>[...u].map(x=>x.toString(16).padStart(2,"0")).join("");
async function H(o){return hex(new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(canon(o)))))}
const N=x=>x instanceof Num?x.v:x;
// Python round(x, 4) then repr(float): exact decimal expansion, round half to even, shortest repr.
function pyRound4(x){let s=x.toFixed(30);const neg=s[0]==="-";if(neg)s=s.slice(1);let[ip,fp]=s.split(".");
 const keep=fp.slice(0,4),rest=fp.slice(4);let up=false;
 if(rest[0]>"5")up=true;else if(rest[0]==="5"){up=/[1-9]/.test(rest.slice(1))||(Number(keep[3])%2===1)}
 let n=BigInt(ip+keep);if(up)n+=1n;let d=n.toString().padStart(5,"0");const r=Number((neg?"-":"")+d.slice(0,-4)+"."+d.slice(-4));
 const t=String(r);return new Num(Number.isInteger(r)?t+".0":t)}
async function msgDigest(m){return H({msg_type:m.msg_type,sender_id:m.sender_id,cluster_id:m.cluster_id,view:m.view,sequence:m.sequence,
 request_digest:m.request_digest,payload:m.payload,epoch:m.epoch,nonce:m.nonce,timestamp:pyRound4(N(m.timestamp)),engine_version:m.engine_version})}
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
// Ed25519 via WebCrypto; browsers without it fall back to the audited @noble/ed25519 library.
let webcryptoEd=null,noble=null;
async function edOk(pub,sig,msg){
 if(webcryptoEd===null){try{await crypto.subtle.importKey("raw",new Uint8Array(32).fill(1),{name:"Ed25519"},false,["verify"]);webcryptoEd=true}catch(e){webcryptoEd=false}}
 try{if(webcryptoEd){const k=await crypto.subtle.importKey("raw",b64(pub),{name:"Ed25519"},false,["verify"]);
   return await crypto.subtle.verify({name:"Ed25519"},k,b64(sig),enc.encode(msg))}
  noble=noble||await import("https://cdn.jsdelivr.net/npm/@noble/ed25519@2.1.0/+esm");
  return await noble.verifyAsync(b64(sig),enc.encode(msg),b64(pub))}catch(e){return false}}
const VOTE={PREPARE_QC:"PREPARE",COMMIT_QC:"COMMIT",VIEW_CHANGE_QC:"VIEW_CHANGE",CHECKPOINT_QC:"CHECKPOINT",FAST_COMMIT_QC:"PREPARE"};
const LEADER=["PREPARE_QC","FAST_COMMIT_QC"],DECIDING=["COMMIT_QC","FAST_COMMIT_QC"],CHAINED=["PREPARE_QC","COMMIT_QC","FAST_COMMIT_QC"];
function membership(cfg){const members=cfg.members.map(m=>m.node_id).sort(),keys={};for(const m of cfg.members)keys[m.node_id]=m.public_key_b64;
 const n=Math.max(members.length,4),f=Math.floor((n-1)/3);return{cfg,members,keys,n,f,quorum:Math.ceil((n+f+1)/2),cluster:cfg.cluster_id,epoch:N(cfg.epoch),primary:v=>members[v%members.length],fast:cfg.fast_path==="vote_history/v1"}}
const genesis=(c,e)=>H({domain:"CAIN42/PBFT/DECISION/v1",genesis:true,cluster_id:c,epoch:new Num(String(e))});
const decHash=(c,e,s,d,p)=>H({domain:"CAIN42/PBFT/DECISION/v1",cluster_id:c,epoch:e,sequence:s,proposal_digest:d,parent:p});
async function reqDigest(p){if(!p||typeof p!=="object"||!p.operation||typeof p.operation!=="object")return null;
 return H({op:p.operation,req_id:p.request_id===undefined?null:p.request_id,client:p.client_id===undefined?null:p.client_id})}
async function bundleHash(b){const s=b.individual_signatures,rows=[];for(const k of Object.keys(s).sort())rows.push([k,await msgDigest(s[k]),s[k].signature_b64]);
 return H({domain:"CAIN42/PBFT/SIGBUNDLE/v1",algorithm:b.aggregation_algorithm,version:b.algorithm_version,aggregate_signature:b.aggregate_signature,signatures:rows})}
async function qcDec(q){if(!CHAINED.includes(q.certificate_type)||!q.parent_decision_hash)return"";return decHash(q.cluster_id,q.epoch,q.sequence,q.proposal_digest,q.parent_decision_hash)}
async function qcHash(q){return H({domain:"CAIN42/PBFT/QC/v1",certificate_type:q.certificate_type,cluster_id:q.cluster_id,epoch:q.epoch,view:q.view,sequence:q.sequence,
 proposal_digest:q.proposal_digest,parent_decision_hash:q.parent_decision_hash,decision_hash:await qcDec(q),configuration_hash:q.configuration_hash,quorum:q.quorum,
 quorum_policy_hash:await H({domain:"CAIN42/PBFT/QUORUM-POLICY/v1",...q.quorum_policy}),signer_set:Object.keys(q.bundle.individual_signatures).sort(),
 bundle_hash:await bundleHash(q.bundle),leader_proposal_digest:q.leader_proposal?await msgDigest(q.leader_proposal):null})}
async function verifyQC(q,mb,cfgHash,parent){try{const t=q.certificate_type,want=VOTE[t];if(!want)return[false,"unknown certificate type"];
 if(q.cluster_id!==mb.cluster||N(q.epoch)!==mb.epoch)return[false,"wrong cluster or epoch"];
 if(q.configuration_hash!==cfgHash)return[false,"configuration_hash is not the membership's"];
 if(parent!==undefined&&q.parent_decision_hash!==parent)return[false,"parent does not continue the chain"];
 const b=q.bundle;if(b.aggregation_algorithm!=="ed25519-individual"||N(b.algorithm_version)!==1||b.aggregate_signature!==null)return[false,"unsupported signature bundle"];
 const signers=new Set();for(const[s,m]of Object.entries(b.individual_signatures)){
  if(!(s in mb.keys))return[false,"signer "+s+" is not a member"];
  if(m.msg_type!==want||m.sender_id!==s)return[false,"vote from "+s+" is a "+m.msg_type+", need "+want];
  if(m.cluster_id!==q.cluster_id||N(m.epoch)!==N(q.epoch))return[false,"vote for another cluster/epoch"];
  if(t!=="VIEW_CHANGE_QC"&&(N(m.sequence)!==N(q.sequence)||m.request_digest!==q.proposal_digest))return[false,"vote for another (sequence, digest)"];
  if(t!=="CHECKPOINT_QC"&&N(m.view)!==N(q.view))return[false,"vote for another view"];
  if(!await edOk(mb.keys[s],m.signature_b64,await msgDigest(m)))return[false,"signature of "+s+" does not verify"];signers.add(s)}
 if(LEADER.includes(t)){const lp=q.leader_proposal;if(!lp)return[false,"no leader proposal"];
  if(lp.msg_type!=="PRE_PREPARE"||N(lp.view)!==N(q.view)||N(lp.sequence)!==N(q.sequence)||lp.request_digest!==q.proposal_digest||lp.cluster_id!==q.cluster_id)return[false,"leader proposal does not match"];
  if(lp.sender_id!==mb.primary(N(q.view)))return[false,"leader proposal not from the primary of the view"];
  if(await reqDigest(lp.payload)!==q.proposal_digest)return[false,"digest does not bind the proposed operation"];
  if(!await edOk(mb.keys[lp.sender_id],lp.signature_b64,await msgDigest(lp)))return[false,"leader signature does not verify"];signers.add(lp.sender_id)}
 let need=mb.quorum;if(t==="FAST_COMMIT_QC"){if(!mb.fast)return[false,"FAST_COMMIT_QC but the membership has no fast path"];need=mb.n}
 if(N(q.quorum)!==need)return[false,"claims quorum "+N(q.quorum)];if(signers.size<need)return[false,signers.size+" distinct signers, need "+need];
 if(q.certificate_hash!==await qcHash(q))return[false,"certificate_hash does not match content"];
 if(CHAINED.includes(t)&&q.decision_hash!==await qcDec(q))return[false,"decision_hash does not match content"];
 return[true,""]}catch(e){return[false,"malformed: "+e.message]}}
async function verifyAuth(c,mb,cfgHash){try{const b=c.body,q=c.commit_qc,r=c.request;if(!DECIDING.includes(q.certificate_type))return[false,"not a COMMIT_QC or FAST_COMMIT_QC"];
 const[ok,why]=await verifyQC(q,mb,cfgHash);if(!ok)return[false,"consensus certificate: "+why];
 if(await reqDigest(r)!==q.proposal_digest)return[false,"request does not hash to the committed digest"];const op=r.operation;
 const exp={domain:"CAIN42/PBFT/AUTHORIZATION-CERTIFICATE/v1",cluster_id:q.cluster_id,request_digest:q.proposal_digest,decision_hash:await qcDec(q),consensus_certificate_hash:await qcHash(q),
  action_hash:await H({action:op.action??null,resource:op.resource??null,data:op.data??null})};
 for(const[k,v]of Object.entries(exp))if(b[k]!==v)return[false,"body field "+k+" does not match"];
 for(const k of["epoch","view","sequence"])if(N(b[k])!==N(q[k]))return[false,"body field "+k+" does not match"];
 if(canon(b.authorized_action)!==canon({action:op.action??null,resource:op.resource??null,data:op.data??null}))return[false,"authorized_action differs from the committed operation"];
 const u={};for(const k of Object.keys(b))if(k!=="certificate_id")u[k]=b[k];if(await H(u)!==b.certificate_id)return[false,"certificate_id does not match the body"];
 if(!(b.issuer in mb.keys)||!await edOk(mb.keys[b.issuer],c.issuer_signature_b64,b.certificate_id))return[false,"issuer signature does not verify"];return[true,""]}catch(e){return[false,"malformed: "+e.message]}}
const clone=o=>parse(canon(o));
async function tampers(q,mb){const s0=Object.keys(q.bundle.individual_signatures).sort()[0],out=[];let t;
 t=clone(q);const sg=b64(t.bundle.individual_signatures[s0].signature_b64);sg[0]^=1;t.bundle.individual_signatures[s0].signature_b64=btoa(String.fromCharCode(...sg));out.push(["forged signature",t]);
 t=clone(q);const ks=Object.keys(t.bundle.individual_signatures).sort();for(const k of ks.slice(0,ks.length-mb.quorum+1))delete t.bundle.individual_signatures[k];t.certificate_hash=await qcHash(t);out.push(["below quorum (hash recomputed)",t]);
 t=clone(q);t.certificate_type="PREPARE_QC";out.push(["COMMIT votes presented as PREPARE (domain separation)",t]);
 t=clone(q);t.proposal_digest="0".repeat(64);t.certificate_hash=await qcHash(t);out.push(["different decision digest (hash recomputed)",t]);
 t=clone(q);t.cluster_id+="-other";out.push(["cross-cluster replay",t]);
 t=clone(q);t.view=new Num(String(N(t.view)+1));t.certificate_hash=await qcHash(t);out.push(["cross-view replay (hash recomputed)",t]);
 t=clone(q);const m=t.bundle.individual_signatures[s0];m.timestamp=new Num(String(N(m.timestamp)+1));out.push(["vote content altered after signing",t]);return out}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
