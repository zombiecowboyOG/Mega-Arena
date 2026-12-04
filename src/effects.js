// Only public battle protocol events drive this display. It never reads the
// engine's hidden moves, abilities, items, or true opposing HP.
import {battleIdentity,findFieldSlot} from './field.js';
import {speciesOf} from './protocol.js';
const keyOf=s=>String(s||'').replace(/^(move|ability|item):\s*/i,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const clean=s=>String(s||'').replace(/^(move|ability|item):\s*/i,'');
const slots=['p1','p1b','p2','p2b'];
export const statNames={atk:'Atk',def:'Def',spa:'SpA',spd:'SpD',spe:'Spe',accuracy:'Acc',evasion:'Eva'};
const statKeys=Object.keys(statNames);
const bounded=n=>Math.max(-6,Math.min(6,Number(n)||0));
export const effectLabels={
 raindance:'Rain',sunnyday:'Sun',sandstorm:'Sandstorm',hail:'Hail',snow:'Snow',deltastream:'Strong winds',desolateland:'Harsh sun',primordialsea:'Heavy rain',
 electricterrain:'Electric Terrain',grassyterrain:'Grassy Terrain',mistyterrain:'Misty Terrain',psychicterrain:'Psychic Terrain',
 trickroom:'Trick Room',magicroom:'Magic Room',wonderroom:'Wonder Room',gravity:'Gravity',watersport:'Water Sport',mudsport:'Mud Sport',fairylock:'Fairy Lock',
 stealthrock:'Stealth Rock',spikes:'Spikes',toxicspikes:'Toxic Spikes',stickyweb:'Sticky Web',reflect:'Reflect',lightscreen:'Light Screen',auroraveil:'Aurora Veil',tailwind:'Tailwind',safeguard:'Safeguard',mist:'Mist',luckychant:'Lucky Chant',
 substitute:'Substitute',confusion:'Confused',leechseed:'Leech Seed',taunt:'Taunt',encore:'Encore',disable:'Disable',torment:'Torment',attract:'Infatuated',yawn:'Drowsy',healblock:'Heal Block',charge:'Charged',focusenergy:'Focus Energy',aquaring:'Aqua Ring',ingrain:'Ingrain',magnetrise:'Magnet Rise',telekinesis:'Telekinesis',curse:'Cursed',nightmare:'Nightmare',smackdown:'Grounded',gastroacid:'Ability suppressed',embargo:'Embargo',stockpile:'Stockpile',protect:'Protect',detect:'Detect',wideguard:'Wide Guard',quickguard:'Quick Guard',helpinghand:'Helping Hand',followme:'Follow Me',ragepowder:'Rage Powder',kingsshield:"King's Shield",spikyshield:'Spiky Shield',banefulbunker:'Baneful Bunker',endure:'Endure',recharge:'Recharge',mustrecharge:'Recharge',twoturnmove:'Charging',perishsong:'Perish Song',imprison:'Imprison',trapped:'Trapped',partiallytrapped:'Bound',destinybond:'Destiny Bond',drowsy:'Drowsy',saltcure:'Salt Cure',octolock:'Octolock',throatchop:'Throat Chop',laserfocus:'Laser Focus',flinch:'Flinch',roost:'Roost',burningbulwark:'Burning Bulwark',silktrap:'Silk Trap',obstruct:'Obstruct',craftyshield:'Crafty Shield',matblock:'Mat Block',
 futuremove:'Future attack',futuresight:'Future Sight',doomdesire:'Doom Desire',wish:'Wish',healingwish:'Healing Wish',lunardance:'Lunar Dance'
};
export const effectLabel=(key,raw)=>effectLabels[key]||clean(raw)||key;
const hazardCaps={spikes:3,toxicspikes:2,stealthrock:1,stickyweb:1};
const hazards=new Set(Object.keys(hazardCaps));
const transientSide=new Set(['wideguard','quickguard','craftyshield','matblock']);
const personal=()=>({boosts:{},effects:{},turnEffects:{},moveEffects:{}});
export function createEffectTracker(){
 const state={turn:0,weather:null,fields:{},sides:{p1:{},p2:{}},positions:Object.fromEntries(slots.map(k=>[k,null])),slotEffects:Object.fromEntries(slots.map(k=>[k,{}]))};
 const reset=()=>{state.turn=0;state.weather=null;state.fields={};state.sides={p1:{},p2:{}};for(const k of slots){state.positions[k]=null;state.slotEffects[k]={};}};
 const resolve=actor=>findFieldSlot(state.positions,actor);
 const add=(store,raw,extra={})=>{const key=keyOf(raw);if(!key)return;store[key]={key,label:effectLabel(key,raw),...extra};};
 const clearStages=(p,filter)=>{for(const k of statKeys)if(filter(p.boosts[k]||0))delete p.boosts[k];};
 const updateStage=(p,stat,n)=>{if(!statKeys.includes(stat))return;const value=bounded(n);if(value)p.boosts[stat]=value;else delete p.boosts[stat];};
 const listStats=s=>s?s.split(',').map(x=>x.trim()).filter(k=>statKeys.includes(k)):statKeys;
 function event(line){
  const [,kind,a='',b='',c='',d='',...rest]=String(line).split('|');
  const ref=battleIdentity(a),side=a.slice(0,2),key=resolve(a),p=key?state.positions[key]:null;
  if(kind==='turn'){
   state.turn=Number(a)||state.turn;
   for(const x of Object.values(state.positions))if(x)x.turnEffects={};
   for(const effects of Object.values(state.sides))for(const k of transientSide)delete effects[k];
   return true;
  }
  if(kind==='-weather'){
   const k=keyOf(a);if(k==='none')state.weather=null;
   else if(state.weather?.key!==k)state.weather={key:k,label:effectLabel(k,a)};
   return true;
  }
  if(kind==='-fieldstart'||kind==='-fieldend'){
   if(kind==='-fieldstart'){
    const k=keyOf(a);if(k.endsWith('terrain'))for(const old of Object.keys(state.fields))if(old.endsWith('terrain'))delete state.fields[old];
    add(state.fields,a);
   }else delete state.fields[keyOf(a)];
   return true;
  }
  if((kind==='-sidestart'||kind==='-sideend')&&state.sides[side]){
   const store=state.sides[side],k=keyOf(b);
   if(kind==='-sideend')delete store[k];
   else add(store,b,hazards.has(k)?{layers:Math.min(hazardCaps[k],(store[k]?.layers||0)+1),cap:hazardCaps[k],hazard:true}:{});
   return true;
  }
  if(kind==='-swapsideconditions'){[state.sides.p1,state.sides.p2]=[state.sides.p2,state.sides.p1];return true;}
  if(['-start','-end'].includes(kind)&&p&&['futuresight','doomdesire','wish','healingwish','lunardance'].includes(keyOf(b))){
   if(kind==='-start')add(state.slotEffects[key],b);else delete state.slotEffects[key][keyOf(b)];return true;
  }
  if(['switch','drag','replace'].includes(kind)&&ref?.position){
   const position=ref.side+(ref.position==='b'?'b':'');
   // Illusion's replacement reveals identity without an actual switch.
   const old=state.positions[position];
   const baton=line.includes('[from] move: Baton Pass');
   state.positions[position]={...(kind==='replace'&&old?old:personal()),ident:a,species:speciesOf(b),fainted:false};
   if(baton&&old){state.positions[position].boosts={...old.boosts};for(const k of ['substitute','focusenergy','aquaring','ingrain','magnetrise','curse','leechseed','confusion','perishsong'])if(old.effects[k])state.positions[position].effects[k]={...old.effects[k]};}
   return true;
  }
  if(kind==='swap'&&p&&/^[01]$/.test(b)){
   const target=ref.side+(b==='1'?'b':'a');if(target!==key){
    [state.positions[key],state.positions[target]]=[state.positions[target],state.positions[key]];
    for(const k of [key,target])if(state.positions[k])state.positions[k].ident=ref.side+(k.endsWith('b')?'b':'a')+': '+battleIdentity(state.positions[k].ident).name;
   }return true;
  }
  if(kind==='-clearallboost'){for(const x of Object.values(state.positions))if(x)x.boosts={};return true;}
  if(!p||p.fainted)return false;
  if(kind==='faint'){p.boosts={};p.effects={};p.turnEffects={};p.moveEffects={};p.fainted=true;return true;}
  if(kind==='-boost'||kind==='-unboost'||kind==='-setboost'){
   updateStage(p,b,kind==='-setboost'?Number(c):(p.boosts[b]||0)+(kind==='-boost'?1:-1)*Number(c));return true;
  }
  if(kind==='-clearboost'||kind==='-clearpositiveboost'||kind==='-clearnegativeboost'){
   clearStages(p,n=>kind==='-clearboost'||(kind==='-clearpositiveboost'?n>0:n<0));return true;
  }
  if(kind==='-invertboost'){for(const k of statKeys)updateStage(p,k,-(p.boosts[k]||0));return true;}
  if(kind==='-copyboost'||kind==='-swapboost'){
   const other=state.positions[resolve(b)];if(!other)return false;
   const stats=listStats(c.startsWith('[')?'':c);
   for(const stat of stats){const prev=p.boosts[stat]||0;updateStage(p,stat,other.boosts[stat]||0);if(kind==='-swapboost')updateStage(other,stat,prev);}
   return true;
  }
  if(kind==='detailschange'||kind==='-formechange'){p.species=speciesOf(b);return true;}
  if(kind==='-start'){
   const k=keyOf(b);
   if(/^perish[0-3]$/.test(k)){add(p.effects,'Perish Song',{label:'Perish '+k.slice(-1)});return true;}
   if(/^stockpile[1-3]$/.test(k)){add(p.effects,'Stockpile',{label:'Stockpile ×'+k.slice(-1)});return true;}
   if(['typechange','typeadd','dynamax','terastallize'].includes(k))return false;
   add(p.effects,b,k==='disable'&&c?{label:'Disabled: '+clean(c)}:{});
   return true;
  }
  if(kind==='-end'){
   const k=keyOf(b);
   delete p.effects[k];delete p.turnEffects[k];delete p.moveEffects[k];
   if(k==='perishsong'||/^perish[0-3]$/.test(k))delete p.effects.perishsong;
   if(k==='stockpile'||/^stockpile[1-3]$/.test(k))delete p.effects.stockpile;
   return true;
  }
  if(kind==='-singleturn'){add(p.turnEffects,b);return true;}
  if(kind==='-singlemove'){add(p.moveEffects,b);return true;}
  if(kind==='-prepare'){add(p.effects,'twoturnmove',{label:'Charging: '+clean(b),move:keyOf(b)});return true;}
  if(kind==='-mustrecharge'){add(p.effects,'mustrecharge');return true;}
  if(kind==='move'||kind==='cant'){
   const charging=p.effects.twoturnmove;
   if(charging&&keyOf(b)===charging.move&&!line.includes('[still]'))delete p.effects.twoturnmove;
   delete p.effects.mustrecharge;
   p.moveEffects={};
   return true;
  }
  return false;
 }
 return {state,reset,event};
}
export function activeEffects(state,key){
 const p=state.positions[key];if(!p||p.fainted)return [];
 const boosts=Object.entries(p.boosts).filter(([,n])=>n).map(([k,n])=>({key:k,label:statNames[k]+' '+(n>0?'+':'')+n,kind:n>0?'up':'down',title:statNames[k]+' stage '+n}));
 return [...boosts,...Object.values({...p.effects,...p.turnEffects,...p.moveEffects,...state.slotEffects[key]}).map(e=>({...e,kind:'volatile'}))];
}
