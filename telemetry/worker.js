import {dashboard, dashboardScript} from './dashboard.js';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const REV=/^[a-f0-9]{40}$/;
const modes=['practice','challenge','frontier','royale','pwt','multi','battleroyal','legendary'];
const formats=['singles','doubles','multi','battleroyal'];
const difficulties=['easy','normal','hard'];
const facilities=['tower','factory','dome','pike','pyramid','arena','palace','arcade','castle','hall'];
const outcomes=['win','loss','draw','forfeit'];
const fields=['version','event','installation','revision','mega','category','mode','format','difficulty','facility','outcome','turns','activated','survived','kos','dealt','received'];
const int=(x,max)=>Number.isSafeInteger(x)&&x>=0&&x<=max;
const amount=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=100000;
const day=d=>d.toISOString().slice(0,10);
const before=(d,n)=>day(new Date(d.getTime()-n*86400000));
const configured=env=>typeof env.ADMIN_TOKEN==='string'&&env.ADMIN_TOKEN.length>=32&&typeof env.ALLOWED_ORIGIN==='string'&&!!env.DB;
const json=(body,status=200,headers={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
export function validBattle(x){
 if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).length!==fields.length||!fields.every(k=>Object.hasOwn(x,k)))return false;
 if(x.version!==1||!UUID.test(x.event||'')||!UUID.test(x.installation||'')||!REV.test(x.revision||'')||typeof x.mega!=='string'||!/^[a-z0-9]{1,100}$/.test(x.mega)||!['custom','official','none'].includes(x.category)||(x.mega==='none')!==(x.category==='none'))return false;
 if(!modes.includes(x.mode)||!formats.includes(x.format)||!difficulties.includes(x.difficulty)||!outcomes.includes(x.outcome))return false;
 if(x.mode==='frontier'?!facilities.includes(x.facility):x.facility!=='')return false;
 if(x.mode==='multi'?x.format!=='multi':x.mode==='battleroyal'?x.format!=='battleroyal':!['singles','doubles'].includes(x.format))return false;
 if(x.mode==='legendary'&&x.format!=='singles')return false;
 if(!int(x.turns,1000)||!int(x.kos,1000)||!amount(x.dealt)||!amount(x.received)||typeof x.activated!=='boolean'||typeof x.survived!=='boolean')return false;
 return x.activated?x.mega!=='none':!x.survived&&x.kos===0&&x.dealt===0&&x.received===0;
}
async function hash(s){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(v=>v.toString(16).padStart(2,'0')).join('');}
async function authorized(req,env){
 const auth=req.headers.get('Authorization')||'';
 if(!configured(env)||!auth.startsWith('Bearer ')||auth.length>300)return false;
 const [a,b]=await Promise.all([hash(auth.slice(7)),hash(env.ADMIN_TOKEN)]);let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0;
}
async function smallJSON(req){
 if(Number(req.headers.get('Content-Length'))>4096||!req.body)throw Error('Invalid body');
 const reader=req.body.getReader(),bytes=new Uint8Array(4096);let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;if(size+value.length>bytes.length){await reader.cancel();throw Error('Too large');}bytes.set(value,size);size+=value.length;}}finally{reader.releaseLock();}
 return JSON.parse(new TextDecoder().decode(bytes.subarray(0,size)));
}
export async function handle(req,env,now=new Date()){
 const url=new URL(req.url),path=url.pathname,origin=req.headers.get('Origin');
 if(path==='/api/battles'){
  if(!configured(env))return json({error:'Service not configured'},503);
  if(origin!==env.ALLOWED_ORIGIN)return json({error:'Origin not permitted'},403);
  const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Vary':'Origin'};
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST')return json({error:'Method not allowed'},405,headers);
  if(!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||''))return json({error:'Expected JSON'},415,headers);
  let x;try{x=await smallJSON(req);}catch{return json({error:'Invalid or oversized body'},400,headers);}
  if(!validBattle(x))return json({error:'Invalid battle record'},400,headers);
  try{
   const player=await hash(x.installation),date=day(now);
   const result=await env.DB.prepare('INSERT OR IGNORE INTO battles(event,player,day,revision,mega,category,mode,format,difficulty,facility,outcome,turns,activated,survived,kos,dealt,received) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM battles WHERE player=? AND day=?) < 120').bind(x.event,player,date,x.revision,x.mega,x.category,x.mode,x.format,x.difficulty,x.facility,x.outcome,x.turns,+x.activated,+x.survived,x.kos,x.dealt,x.received,player,date).run();
   if(result.meta?.changes===1)return json({accepted:true},201,headers);
   const existing=await env.DB.prepare('SELECT 1 AS present FROM battles WHERE event=? AND player=?').bind(x.event,player).first();
   return existing?json({accepted:true,duplicate:true},200,headers):json({error:'Daily installation limit'},429,headers);
  }catch{return json({error:'Statistics temporarily unavailable'},503,headers);}
 }
 if(path==='/api/stats'){
  if(req.method!=='GET')return json({error:'Method not allowed'},405);
  if(!await authorized(req,env))return json({error:'Unauthorized'},401);
  try{
   const days=Number(url.searchParams.get('days')||30);
   if(!Number.isInteger(days)||days<1||days>90)return json({error:'Days must be 1–90'},400);
   const start=before(now,days-1),end=day(now);
   const revisions=(await env.DB.prepare('SELECT revision,MAX(day) AS last_day FROM battles WHERE day BETWEEN ? AND ? GROUP BY revision ORDER BY last_day DESC,MAX(rowid) DESC LIMIT 100').bind(start,end).all()).results||[];
   const revision=url.searchParams.get('revision')||revisions[0]?.revision||'';
   if(!revision)return json({revision:null,revisions,rows:[],days});
   if(!REV.test(revision))return json({error:'Invalid revision'},400);
   const conditions=['revision=?','day BETWEEN ? AND ?'],args=[revision,start,end];
   for(const [key,allowed] of [['mode',modes],['format',formats],['difficulty',difficulties],['facility',facilities]]){
    const v=url.searchParams.get(key);if(!v||v==='all')continue;if(!allowed.includes(v))return json({error:'Invalid '+key},400);conditions.push(key+'=?');args.push(v);
   }
   const sql="SELECT mega,category,COUNT(*) AS battles,COUNT(DISTINCT player) AS installations,SUM(outcome='win') AS wins,SUM(outcome='loss') AS losses,SUM(outcome='draw') AS draws,SUM(outcome='forfeit') AS forfeits,SUM(activated) AS activations,SUM(survived) AS survived,SUM(kos) AS kos,SUM(dealt) AS dealt,SUM(received) AS received,SUM(turns) AS turns FROM battles WHERE "+conditions.join(' AND ')+' GROUP BY mega,category ORDER BY battles DESC,mega LIMIT 4001';
   const rows=(await env.DB.prepare(sql).bind(...args).all()).results||[];
   if(rows.length>4000)return json({error:'Too many groups; narrow filters'},422);
   return json({revision,revisions,rows,days});
  }catch{return json({error:'Statistics unavailable or daily read limit reached'},503);}
 }
 if(req.method==='GET'&&(path==='/'||path==='/dashboard'))return new Response(dashboard,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
 if(req.method==='GET'&&path==='/dashboard.js')return new Response(dashboardScript,{headers:{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 return json({error:'Not found'},404);
}
export default {fetch(req,env){return handle(req,env);},async scheduled(_controller,env){
 if(!configured(env))return;
 await env.DB.prepare('DELETE FROM battles WHERE event IN (SELECT event FROM battles WHERE day < ? ORDER BY day LIMIT 5000)').bind(before(new Date(),180)).run();
}};
