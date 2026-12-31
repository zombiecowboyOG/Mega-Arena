import {recordBalance} from './balance-core.js';
// Compact per-mode and per-form aggregates, kept separate from legacy Nuzlocke stats.
const id=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
export const modes=['challenge','practice','frontier','royale','pwt','multi','battleroyal','legendary'];
export const modeLabel=m=>({challenge:'Nuzlocke',practice:'Practice',frontier:'Battle Frontier',royale:'Z-A Royale',pwt:'Pokémon World Tournament',multi:'Multi Battle',battleroyal:'Battle Royal',legendary:'Legendary Battles'}[m]||m);
const blank=()=>({battles:0,wins:0,losses:0,draws:0,forfeits:0});
const outcomeKey={win:'wins',loss:'losses',draw:'draws',forfeit:'forfeits'};
const add=(a,b)=>{for(const k of Object.keys(blank()))a[k]+=(Number(b[k])||0);return a;};
const bucket=m=>JSON.stringify([m.mode,m.format,m.difficulty,m.facility]);
export function expandedRecords(stats){
 if(stats.expanded?.version===1&&stats.expanded.battles&&stats.expanded.pokemon&&stats.expanded.streaks)return stats.expanded;
 const data={version:1,battles:{},pokemon:{},streaks:{}};
 for(const r of Object.values(stats.rows||{})){
  if(r.mode!=='challenge'||!['singles','doubles'].includes(r.format))continue;
  const m={mode:'challenge',format:r.format,difficulty:r.difficulty||'normal',facility:''},k=bucket(m);
  data.battles[k]=add(data.battles[k]||{...m,...blank()},r);
 }return data;
}
export function recordExpanded(stats,meta,outcome,t){
 if(!Object.hasOwn(outcomeKey,outcome)||!modes.includes(meta.mode)||!t||t.recorded)return stats;
 t.recorded=true;
 const m={mode:meta.mode,format:meta.format,difficulty:meta.difficulty||'normal',facility:meta.facility||''},k=bucket(m),old=expandedRecords(stats),data={...old,battles:{...old.battles},pokemon:{...old.pokemon},streaks:{...old.streaks}},delta={...blank(),battles:1,[outcomeKey[outcome]]:1};
 data.battles[k]=add({...m,...blank(),...data.battles[k]},delta);
 for(const [species,p] of Object.entries(t.forms)){
  const pk=JSON.stringify([k,species]),row=add({...m,species,...blank(),kos:0,fainted:0,dealt:0,received:0,megaUses:0,...data.pokemon[pk]},delta);
  for(const f of ['kos','fainted','dealt','received','megaUses'])row[f]+=p[f]||0;
  data.pokemon[pk]=row;
 }
 for(const scope of ['all',...(m.mode==='practice'?[]:['competitive']),m.mode,m.mode+':'+m.format,...(m.facility?[m.mode+':'+m.format+':'+m.facility]:[])]){
  const s=data.streaks[scope]||{current:0,best:0},current=outcome==='win'?s.current+1:0;
  data.streaks[scope]={current,best:Math.max(current,s.best)};
 }
 const balance=recordBalance(stats,m,outcome,t);
 return {...stats,expanded:data,...(balance?{balance}:{})};
}
export const matchesRecord=(r,f)=>Object.entries(f).every(([k,v])=>!v||v==='all'||(k==='mode'&&v==='competitive'?r.mode!=='practice':r[k]===v));
export function summarizeRecords(rows){const r=blank();for(const row of rows)add(r,row);return {...r,winRate:r.wins+r.losses+r.forfeits?100*r.wins/(r.wins+r.losses+r.forfeits):null};}
const side=s=>/^p[1-4]/.exec(s||'')?.[0],pos=s=>/^p[1-4][a-d]?/.exec(s||'')?.[0];
const hp=s=>{const [a,b]=String(s||'').split(' ')[0].split('/').map(Number);return Number.isFinite(a)&&b>0?Math.max(0,Math.min(1,a/b)):a===0?0:null;};
export function createRecordTelemetry({multi=false,freeforall=false}={}){
 const data={forms:Object.create(null),recorded:false},active=new Map(),lastHit=new Map();let attacker=null;
 const own=p=>side(p)==='p1',opposing=(a,b)=>freeforall?side(a)!==side(b):multi?(['p1','p3'].includes(side(a))!==['p1','p3'].includes(side(b))):side(a)!==side(b);
 const ensure=s=>data.forms[s]||(data.forms[s]={kos:0,fainted:0,dealt:0,received:0,megaUses:0});
 function event(line){
  const [,kind,a='',b='',c='',...rest]=String(line).split('|'),p=pos(a);
  if(kind==='turn'){attacker=null;lastHit.clear();return;}
  if(kind==='move'){attacker=p;lastHit.clear();return;}
  if(!p)return;
  if(['switch','drag','replace'].includes(kind)){
   const species=id(b.split(',')[0]);if(!species)return;
   active.set(p,{species,hp:hp(c)});lastHit.delete(p);if(own(p))ensure(species);return;
  }
  const mon=active.get(p);if(!mon)return;
  if(['detailschange','-formechange'].includes(kind)){
   const species=id(b.split(',')[0]);if(species!==mon.species&&/(mega[xyz]?|primal)$/.test(species)){mon.species=species;if(own(p))ensure(species).megaUses=1;}return;
  }
  if(kind==='-heal'||kind==='-sethp'){const v=hp(b);if(v!==null)mon.hp=v;lastHit.delete(p);return;}
  if(kind==='-damage'){
   const v=hp(b),damage=v!==null&&mon.hp!==null?Math.max(0,100*(mon.hp-v)):0;
   if(v!==null)mon.hp=v;if(own(p))ensure(mon.species).received+=damage;
   if(damage>0&&![c,...rest].some(x=>x.startsWith('[from]'))&&attacker&&own(attacker)&&opposing(attacker,p)&&active.has(attacker)){
    const s=active.get(attacker).species;ensure(s).dealt+=damage;if(v===0)lastHit.set(p,s);
   }else lastHit.delete(p);return;
  }
  if(kind==='faint'){if(own(p))ensure(mon.species).fainted++;const s=lastHit.get(p);if(s)ensure(s).kos++;lastHit.delete(p);active.delete(p);}
 }return {data,event};
}

