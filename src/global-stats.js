// Optional pseudonymous telemetry: no uploads until explicit consent.
export const CONSENT_KEY='mega.globalStats.consent.v1';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const REV=/^[a-f0-9]{40}$/;
const cap=(x,max)=>Math.min(max,Math.max(0,Number.isFinite(x)?x:0));
const int=(x,max)=>Math.floor(cap(x,max));
const points=x=>Math.round(100*cap(x,100000))/100;
function endpointURL(value){
 try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password&&url.hostname.endsWith('.workers.dev')&&url.pathname==='/'&&!url.search&&!url.hash?url.origin:null;}catch{return null;}
}
export function createStatsReporter({endpoint='',revision='',storage,fetcher=(...args)=>fetch(...args),uuid=()=>globalThis.crypto.randomUUID()}={}){
 const origin=endpointURL(endpoint),configured=!!origin&&REV.test(revision),sent=new WeakSet();
 let lastStatus='';
 function installation(){try{const t=storage.getItem(CONSENT_KEY);return UUID.test(t||'')?t:null;}catch{return null;}}
 function setConsent(enabled){
  try{
   if(!enabled){storage.removeItem(CONSENT_KEY);lastStatus='Sharing off.';return !installation();}
   if(!configured)return false;
   if(!installation()){const t=uuid();if(!UUID.test(t))return false;storage.setItem(CONSENT_KEY,t);}
   lastStatus='Sharing on. Only future player battles are submitted.';return !!installation();
  }catch{return false;}
 }
 function begin(){const token=installation();if(!configured||!token)return null;try{return {token,event:uuid()};}catch{return null;}}
 async function report(ticket,{mega='none',category='none',meta,forms={},outcome,turns=0}={}){
  if(!configured||!ticket||sent.has(ticket)||installation()!==ticket.token||!['win','loss','draw','forfeit'].includes(outcome)||!meta)return false;
  if(!['practice','challenge','frontier','royale','pwt','multi','battleroyal','legendary'].includes(meta.mode)||!['singles','doubles','multi','battleroyal'].includes(meta.format)||!['easy','normal','hard'].includes(meta.difficulty))return false;
  if(!/^[a-z0-9]{1,100}$/.test(mega)||!['custom','official','none'].includes(category)||(mega==='none')!==(category==='none'))return false;
  const activated=mega!=='none'&&Object.hasOwn(forms,mega),metrics=activated?forms[mega]:{};
  const payload={version:1,event:ticket.event,installation:ticket.token,revision,mega,category,mode:meta.mode,format:meta.format,difficulty:meta.difficulty,facility:meta.facility||'',outcome,turns:int(turns,1000),activated,survived:activated&&!(metrics.fainted>0),kos:int(metrics.kos,1000),dealt:points(metrics.dealt),received:points(metrics.received)};
  sent.add(ticket);
  try{
   const result=await fetcher(origin+'/api/battles',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,signal:AbortSignal.timeout(8000)});
   lastStatus=result.ok?'Latest eligible battle submitted.':'Statistics service unavailable or at its limit; battle saved locally.';return result.ok;
  }catch{lastStatus='Statistics service unavailable; battle saved locally.';return false;}
 }
 return {configured,enabled:()=>configured&&!!installation(),setConsent,begin,report,status:()=>lastStatus};
}
