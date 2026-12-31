// Only explicit competitive modes; practice, spectator and unknown modes never leave the device.
export const BALANCE_VERSION='balance-v1';
export const BALANCE_MODES=['challenge','frontier','royale','pwt','multi','battleroyal','legendary'];
const formats=['singles','doubles','multi','battleroyal'];
const outcomes=['wins','losses','draws','forfeits'];
const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e9?n:0;
const clean=s=>typeof s==='string'&&/^[a-z0-9-]{1,60}$/.test(s);
const mega=s=>clean(s)&&/(mega[xyz]?|primal)$/.test(s);
const valid=r=>BALANCE_MODES.includes(r?.mode)&&formats.includes(r.format)&&clean(r.difficulty);
const key=r=>[r.mode,r.format,r.difficulty];
function totals(r){return outcomes.map(k=>count(r[k]));}
function sum(a,b){b.forEach((n,i)=>a[i]=(a[i]||0)+n);return a;}
function pack(data){
 const battles=new Map(),forms=new Map();
 for(const r of Object.values(data?.battles||{})){
  if(!valid(r))continue;
  const k=key(r).join('|');battles.set(k,sum(battles.get(k)||[],totals(r)));
 }
 for(const r of Object.values(data?.pokemon||{})){
  if(!valid(r)||!mega(r.species))continue;
  const k=[...key(r),r.species].join('|'),t=totals(r),n=t.reduce((a,b)=>a+b,0);
  if(!n)continue;
  forms.set(k,sum(forms.get(k)||[],[...t,count(r.kos),Math.min(n,count(r.fainted)),Math.min(n,count(r.megaUses))]));
 }
 const rows=m=>[...m].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[...k.split('|'),...v]);
 return {b:rows(battles),m:rows(forms)};
}
// Called only after recordExpanded has accepted and deduplicated the outcome.
export function recordBalance(stats,meta,outcome,telemetry){
 if(!valid(meta))return stats.balance;
 const prev=stats.balance?.version===1&&stats.balance.versions&&typeof stats.balance.versions==='object'?stats.balance:{version:1,versions:{}};
 const old=prev.versions[BALANCE_VERSION]||{battles:{},pokemon:{}};
 const battles={...old.battles},pokemon={...old.pokemon},m={mode:meta.mode,format:meta.format,difficulty:meta.difficulty},k=key(m).join('|');
 const field={win:'wins',loss:'losses',draw:'draws',forfeit:'forfeits'}[outcome];
 if(!field)return stats.balance;
 const row={...m,...battles[k]};row[field]=count(row[field])+1;battles[k]=row;
 for(const [species,p] of Object.entries(telemetry.forms||{})){
  if(!mega(species))continue;
  const pk=k+'|'+species,r={...m,species,...pokemon[pk]};
  r[field]=count(r[field])+1;
  for(const metric of ['kos','fainted','megaUses'])r[metric]=count(r[metric])+count(p[metric]);
  pokemon[pk]=r;
 }
 return {version:1,versions:{...prev.versions,[BALANCE_VERSION]:{battles,pokemon}}};
}
export const MAX_PAYLOAD=200000;
export function contribution(data){
 const stats=data?.stats||{},v={};
 for(const [name,rows] of Object.entries(stats.balance?.versions||{}))if(clean(name)&&name!=='lifetime')v[name]=pack(rows);
 const clears=[];
 for(const [species,records] of Object.entries(data?.nuzlocke?.badges||{})){
  if(!mega(species))continue;
  for(const [region,r] of Object.entries(records||{})){
   if(!/^[a-z0-9]+(?::doubles)?$/.test(region))continue;
   const n=count(r?.clears);if(n)clears.push([species,region.endsWith(':doubles')?'doubles':'singles',n]);
  }
 }
 const payload=JSON.stringify({schema:1,lifetime:pack(stats.expanded),versions:v,clears:clears.sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))});
 if(payload.length>MAX_PAYLOAD)throw Error('Balance summary exceeds the current safe size limit. No partial data uploaded.');
 return payload;
}
export function readContribution(payload){
 if(typeof payload!=='string'||!payload.length||payload.length>MAX_PAYLOAD)return null;
 try{
  const p=JSON.parse(payload);
  if(p.schema!==1||!p.versions||typeof p.versions!=='object'||!Array.isArray(p.clears))return null;
  const validPack=o=>o&&Array.isArray(o.b)&&Array.isArray(o.m)&&[...o.b,...o.m].length<=15000
   &&o.b.every(r=>Array.isArray(r)&&r.length===7&&valid({mode:r[0],format:r[1],difficulty:r[2]})&&r.slice(3).every(n=>count(n)===n))
   &&o.m.every(r=>Array.isArray(r)&&r.length===11&&valid({mode:r[0],format:r[1],difficulty:r[2]})&&mega(r[3])&&r.slice(4).every(n=>count(n)===n)&&r[9]<=r.slice(4,8).reduce((a,b)=>a+b,0)&&r[10]<=r.slice(4,8).reduce((a,b)=>a+b,0));
  if(!validPack(p.lifetime)||!Object.entries(p.versions).every(([k,o])=>clean(k)&&k!=='lifetime'&&validPack(o)))return null;
  if(!p.clears.every(r=>Array.isArray(r)&&r.length===3&&mega(r[0])&&['singles','doubles'].includes(r[1])&&count(r[2])===r[2]))return null;
  return p;
 }catch{return null;}
}
export function aggregateBalance(payloads,{version='lifetime',mode='all',format='all',difficulty='all'}={}){
 const groups=new Map();let battles=0,accounts=0;
 const match=r=>(mode==='all'||r[0]===mode)&&(format==='all'||r[1]===format)&&(difficulty==='all'||r[2]===difficulty);
 for(const p of payloads){
  const d=version==='lifetime'?p.lifetime:p.versions[version];
  if(!d)continue;
  const n=d.b.filter(match).reduce((s,r)=>s+r.slice(3).reduce((a,b)=>a+b,0),0);
  if(n)accounts++;battles+=n;
  for(const r of d.m.filter(match)){
   const g=groups.get(r[3])||{species:r[3],counts:[],accounts:0,clears:0};
   sum(g.counts,r.slice(4));groups.set(r[3],g);
  }
  for(const species of new Set(d.m.filter(match).map(r=>r[3])))groups.get(species).accounts++;
  if(version==='lifetime'&&['all','challenge'].includes(mode)&&difficulty==='all')for(const [species,f,n] of p.clears){
   if(format!=='all'&&format!==f)continue;
   const g=groups.get(species)||{species,counts:[],accounts:0,clears:0};g.clears+=n;groups.set(species,g);
  }
 }
 const rate=(a,b)=>b?100*a/b:null;
 return {battles,accounts,rows:[...groups.values()].map(g=>{
  const [wins=0,losses=0,draws=0,forfeits=0,kos=0,fainted=0,activations=0]=g.counts,n=wins+losses+draws+forfeits;
  return {species:g.species,accounts:g.accounts,clears:g.clears,battles:n,wins,losses,draws,forfeits,kos,activations,usage:rate(n,battles),winRate:rate(wins,wins+losses+forfeits),notFainted:rate(n-fainted,n),koAverage:n?kos/n:null};
 }).sort((a,b)=>b.battles-a.battles||a.species.localeCompare(b.species))};
}
