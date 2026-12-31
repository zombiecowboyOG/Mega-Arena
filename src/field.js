import {genderFromDetails} from './gender.js';
import {parseCondition,speciesOf} from './protocol.js';
export const battleIdentity=ident=>{
 const m=/^(p[12])([ab])?: (.+)$/.exec(String(ident||''));
 return m?{side:m[1],position:m[2]||null,name:m[3]}:null;
};
const same=(a,b)=>a?.side===b?.side&&a?.name===b?.name;
const keyFor=(side,pos)=>side+(pos==='b'?'b':'');
export function findFieldSlot(state,ident){
 const ref=battleIdentity(ident);
 if(!ref)return null;
 if(ref.position){const key=keyFor(ref.side,ref.position);return same(battleIdentity(state[key]?.ident),ref)?key:null;}
 // Unpositioned messages belong to a known identity, never default to slot A.
 const matches=Object.keys(state).filter(k=>state[k]&&same(battleIdentity(state[k].ident),ref));
 return matches.length===1?matches[0]:null;
}
export function createFieldTracker(dex){
 const state={p1:null,p1b:null,p2:null,p2b:null};
 const reset=()=>{for(const key of Object.keys(state))state[key]=null;};
 function event(line){
  const [,kind,a,b,c,d]=String(line).split('|'),ref=battleIdentity(a),changed=new Set();
  if(!ref)return [];
  if(['switch','drag','replace'].includes(kind)){
   if(!ref.position)return [];
   const key=keyFor(ref.side,ref.position);
   state[key]={ident:a,species:speciesOf(b),gender:genderFromDetails(b,dex.species?.get(speciesOf(b))),...parseCondition(c)};
   changed.add(key);return [...changed];
  }
  if(kind==='swap'&&ref.position&&/^[01]$/.test(b)){
   const from=findFieldSlot(state,a),to=keyFor(ref.side,b==='1'?'b':'a');
   if(!from||from===to)return [];
   [state[from],state[to]]=[state[to],state[from]];
   for(const key of [from,to]){
    const x=state[key];if(x){const identity=battleIdentity(x.ident);x.ident=ref.side+(key.endsWith('b')?'b':'a')+': '+identity.name;}
    changed.add(key);
   }
   return [...changed];
  }
  const key=findFieldSlot(state,a),x=key&&state[key];
  if(!x)return [];
  // Post-faint regression or other silent off-field updates cannot change a
  // surviving ally. Preserve the fainted field slot until it is replaced.
  if(x.status==='fnt'||(!ref.position&&x.hp===0))return [];
  if(['-damage','-heal','-sethp'].includes(kind)){
   Object.assign(x,parseCondition(b));changed.add(key);
   if(kind==='-sethp'){const other=findFieldSlot(state,c);if(other){Object.assign(state[other],parseCondition(d));changed.add(other);}}
  }else if(['detailschange','-formechange'].includes(kind)){x.species=speciesOf(b);x.gender=genderFromDetails(b)||x.gender;changed.add(key);}
  else if(kind==='-transform'){
   const target=findFieldSlot(state,b);
   if(target){x.species=state[target].species;changed.add(key);}
  }else if(kind==='-mega'){
   const item=dex.items.get(c),map=item.megaStone;
   const target=typeof map==='string'?map:Object.values(map||{}).includes(x.species)?x.species:map?.[x.species]||map?.[b]||(Object.keys(map||{}).length===1?Object.values(map)[0]:null);
   if(target){x.species=target;changed.add(key);}
  }else if(kind==='faint'){x.hp=0;x.status='fnt';changed.add(key);}
  else if(kind==='-status'||kind==='-curestatus'){x.status=kind==='-status'?b:'';changed.add(key);}
  return [...changed];
 }
 return {state,reset,event};
}
