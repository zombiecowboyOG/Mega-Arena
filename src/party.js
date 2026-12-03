import {parseCondition,speciesOf} from './protocol.js';
const nick=ident=>String(ident||'').replace(/^p[12][a-z]?: /,'');
const sideOf=ident=>String(ident||'').slice(0,2);
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const slot=()=>({species:null,ident:null,hp:null,max:null,status:'',active:false,revealed:false});
export function createPartyTracker(dex,team1=[],team2=[],spectator=false){
 const state={p1:team1.map(s=>spectator?slot():({...slot(),species:s.species,ident:'p1: '+(s.name||s.species),hp:100,max:100,revealed:true})),p2:team2.map(()=>slot())};
 const active={p1:null,p2:null};
 function resolve(side,ident,species,preferActive=false){
  const list=state[side],name=nick(ident);
  if(preferActive&&active[side]&&nick(active[side].ident)===name)return active[side];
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
   used.add(x);Object.assign(x,parseCondition(p.condition),{species,ident:p.ident,revealed:true,active:!!p.active});
   if(p.active)active.p1=x;
  }
 }
 function event(line){
  const [,kind,a,b,c]=line.split('|'),side=sideOf(a);
  if(!state[side])return false;
  let x=active[side];
  if(['switch','drag','replace'].includes(kind)){
   const species=speciesOf(b);
   if(kind==='replace'&&x){Object.assign(x,{species,ident:a,revealed:true},parseCondition(c));return true;}
   const next=resolve(side,a,species);
   if(!next)return false;
   for(const p of state[side])p.active=false;
   Object.assign(next,{species,ident:a,revealed:true,active:true},parseCondition(c));active[side]=next;return true;
  }
  x=resolve(side,a,undefined,true);
  if(!x?.revealed)return false;
  if(['-damage','-heal','-sethp'].includes(kind)){Object.assign(x,parseCondition(b));return true;}
  if(kind==='faint'){x.hp=0;x.status='fnt';x.active=false;return true;}
  if(kind==='-status'||kind==='-curestatus'){x.status=kind==='-status'?b:'';return true;}
  if(kind==='detailschange'||kind==='-formechange'){x.species=speciesOf(b);return true;}
  if(kind==='-mega'){
   const item=dex.items.get(c),target=typeof item.megaStone==='string'?item.megaStone:item.megaStone?.[b]||Object.values(item.megaStone||{})[0];
   if(target){x.species=target;return true;}
  }
  return false;
 }
 return {state,event,syncOwn};
}
