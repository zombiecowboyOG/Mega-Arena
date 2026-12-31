import {setGender,genderFromDetails} from './gender.js';
import {parseCondition,speciesOf,megaEventTarget} from './protocol.js';
const nick=ident=>String(ident||'').replace(/^p[12][a-z]?: /,'');
const sideOf=ident=>String(ident||'').slice(0,2);
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const slot=()=>({species:null,ident:null,hp:null,max:null,status:'',active:false,revealed:false,item:null,ability:null,publicItem:null,publicAbility:null,baseAbility:null,stats:null,level:null,maxHP:null,moves:null});
export function createPartyTracker(dex,team1=[],team2=[],spectator=false){
 const state={p1:team1.map(s=>spectator?slot():({...slot(),species:s.species,gender:setGender(dex.species?.get(s.species),s),ident:'p1: '+(s.name||s.species),hp:100,max:100,revealed:true,item:s.item??'',ability:s.ability??null,baseAbility:s.ability??null,moves:Array.isArray(s.moves)?[...s.moves]:null})),p2:team2.map(()=>slot())};
 const active={};const pos=ident=>/^p[12][ab]: /.test(ident||'')?String(ident).slice(0,3):null;
 function resolve(side,ident,species,preferActive=false){
  const list=state[side],name=nick(ident);
  if(preferActive&&pos(ident)&&active[pos(ident)]&&nick(active[pos(ident)].ident)===name)return active[pos(ident)];
  if(preferActive){const matches=list.filter(x=>x.revealed&&nick(x.ident)===name);return matches.length===1?matches[0]:null;}
  const candidates=list.filter(x=>x.revealed&&nick(x.ident)===name&&x.status!=='fnt');
  return candidates.find(x=>norm(x.species)===norm(species))||candidates[0]||(species?list.find(x=>!x.revealed):null)||null;
 }
 function syncOwn(request){
  if(spectator||!request?.side?.pokemon)return;
  const used=new Set();
  for(const p of request.side.pokemon){
   const species=speciesOf(p.details),name=nick(p.ident);
   const x=state.p1.find(x=>!used.has(x)&&nick(x.ident)===name&&norm(x.species)===norm(species))||state.p1.find(x=>!used.has(x)&&nick(x.ident)===name)||state.p1.find(x=>!used.has(x));
   if(!x)continue;
   used.add(x);Object.assign(x,parseCondition(p.condition),{species,gender:genderFromDetails(p.details,dex.species?.get(species))||x.gender,ident:p.ident,revealed:true,active:!!p.active&&!String(p.condition).includes('fnt')});
   // The simulator sends individual, unboosted stats after EVs, IVs, level and nature.
   const stats=p.stats;
   if(stats&&['atk','def','spa','spd','spe'].every(k=>Number.isFinite(stats[k]))){
    x.stats=Object.fromEntries(['atk','def','spa','spd','spe'].map(k=>[k,stats[k]]));
   }
   const hpMatch=String(p.condition).match(/^\d+\/(\d+)/);
   if(hpMatch&&Number(hpMatch[1])>0)x.maxHP=Number(hpMatch[1]);
   if(x.maxHP&&String(p.condition).includes('fnt'))x.max=x.maxHP;
   x.level=Number(String(p.details).match(/(?:^|,\s*)L(\d+)(?:,|$)/)?.[1]||100);
   // Private request data is authoritative, including an explicitly empty item.
   if(Array.isArray(p.moves))x.moves=[...p.moves];
   if(typeof p.item==='string')x.item=p.item;
   if(typeof p.baseAbility==='string')x.baseAbility=p.baseAbility;
   if(typeof p.ability==='string')x.ability=p.ability;
   else if(typeof p.baseAbility==='string'&&!x.active)x.ability=p.baseAbility;

  }
 }
 function event(line){
  const [,kind,a,b,c]=line.split('|'),side=sideOf(a);
  if(!state[side])return false;
  const position=pos(a);let x=active[position];
  if(['switch','drag','replace'].includes(kind)){
   if(!position)return false;
   const species=speciesOf(b);
   if(kind==='replace'&&x){Object.assign(x,{species,gender:genderFromDetails(b,dex.species?.get(species)),ident:a,revealed:true,level:Number(String(b).match(/(?:^|,\s*)L(\d+)(?:,|$)/)?.[1]||100)},parseCondition(c));return true;}
   const next=resolve(side,a,species);
   if(!next)return false;
   if(x&&x!==next){x.active=false;if(side==='p1'&&!spectator)x.ability=x.baseAbility;else{x.publicAbility=null;}}
   Object.assign(next,{species,gender:genderFromDetails(b,dex.species?.get(species)),ident:a,revealed:true,active:true,level:Number(String(b).match(/(?:^|,\s*)L(\d+)(?:,|$)/)?.[1]||100)},parseCondition(c));active[position]=next;return true;
  }
  if(kind==='swap'&&position&&/^[01]$/.test(b)&&x){const target=side+(b==='1'?'b':'a');if(target!==position){[active[position],active[target]]=[active[target],active[position]];for(const key of [position,target])if(active[key])active[key].ident=key+': '+nick(active[key].ident);return true;}}
  x=resolve(side,a,undefined,true);
  if(!x?.revealed)return false;
  if(['-damage','-heal','-sethp'].includes(kind)){Object.assign(x,parseCondition(b));if(kind==='-sethp'&&/^p[12][ab]: /.test(c||'')){const other=resolve(sideOf(c),c,undefined,true);if(other)Object.assign(other,parseCondition(line.split('|')[5]));}return true;}
  if(kind==='faint'){x.hp=0;x.status='fnt';x.active=false;return true;}
  if(kind==='-status'||kind==='-curestatus'){x.status=kind==='-status'?b:'';return true;}
  const own=side==='p1'&&!spectator;
  if(kind==='-item'){x.publicItem=b.replace(/^item:\s*/i,'');if(own)x.item=x.publicItem;return true;}
  if(kind==='-enditem'){x.publicItem='';if(own)x.item='';return true;}
  if(kind==='-ability'){x.publicAbility=b.replace(/^ability:\s*/i,'');if(own)x.ability=x.publicAbility;return true;}
  function setForm(species){
   if(own&&norm(x.species)!==norm(species))x.stats=null;
   x.species=species;
   // Mega Evolution changes the permanent ability; subsequent requests confirm it.
   if(/-mega(?:-[xyz])?$/i.test(species)){
    const ability=dex.species?.get(species)?.abilities?.[0];
    if(ability){if(own)x.baseAbility=x.ability=ability;else x.publicAbility=ability;}
   }
  }
  if(kind==='detailschange'||kind==='-formechange'){if(x.status==='fnt'&&!position)return false;setForm(speciesOf(b));x.gender=genderFromDetails(b)||x.gender;return true;}
  if(kind==='-mega'){
   const target=megaEventTarget(dex,c,x.species,b);
   if(target){setForm(target);return true;}
  }
  return false;
 }
 return {state,event,syncOwn,spectator};
}
