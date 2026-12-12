// Trusted adapter: decision logic receives plain, detached, frozen values only.
 // Never copy opposing sets, moves, EVs/IVs, actual ability/item, exact HP,
 // private requests, queued choices, RNG, or unrevealed party members.
const snapshots=new WeakSet();
const ids=['p1','p2','p3','p4'];
const stats=['hp','atk','def','spa','spd','spe'];
const stages=['atk','def','spa','spd','spe','accuracy','evasion'];
const publicVolatiles=['powersplit','substitute','taunt','encore','leechseed','yawn','stall','partiallytrapped','octolock','trapped','meanlook'];
const ownVolatiles=[...publicVolatiles,'charge','focusenergy','destinybond'];
const sideEffects=['stealthrock','spikes','toxicspikes','stickyweb','reflect','lightscreen','auroraveil','tailwind','safeguard','mist','wish','healingwish','lunardance','luckychant','wideguard','quickguard','matblock','craftyshield'];
const strings=v=>typeof v==='string'?v:'';
const number=(v,fallback=0)=>Number.isFinite(v)?v:fallback;
const scalarMap=(o,keys)=>Object.fromEntries(keys.filter(k=>Number.isFinite(o?.[k])).map(k=>[k,o[k]]));
const flags=(o,keys)=>Object.fromEntries(keys.filter(k=>!!o?.[k]).map(k=>[k,true]));
const publicConditions=o=>Object.fromEntries(sideEffects.filter(k=>!!o?.[k]).map(k=>[k,{layers:number(o[k]?.layers,1)}]));
const publicSpecies=s=>s?{name:strings(s.name),types:[...(s.types||[])].filter(x=>typeof x==='string'),baseStats:scalarMap(s.baseStats,stats),weightkg:number(s.weightkg),isMega:!!s.isMega,abilities:Object.fromEntries(Object.entries(s.abilities||{}).filter(([,v])=>typeof v==='string'))}:null;
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o);}return o;};
function activeSnapshot(p,own,observedIdent){
 if(!p)return null;
 const dead=!!p.fainted||p.hp===0;
 // The opposing health bar exposes rounded percent, never the actual HP total.
 const hp=dead?0:own?number(p.hp,100):p.maxhp?Math.ceil(100*p.hp/p.maxhp):100;
 const result={ident:strings(observedIdent||p.toString?.()),species:publicSpecies((p.illusion||p).species),hp,maxhp:own?number(p.maxhp,100):100,fainted:dead,status:strings(p.status),boosts:scalarMap(p.boosts,stages),volatiles:flags(p.volatiles,own?ownVolatiles:publicVolatiles)};
 if(own){if(p.ability==='thermalshock'&&['Electric','Ice'].includes(p.abilityState?.nextType))result.thermalNextType=p.abilityState.nextType;result.activeTurns=number(p.activeTurns);result.moveSlots=(p.moveSlots||[]).map(s=>({id:strings(s.id),used:!!s.used}));result.lastMove=p.lastMove?{id:strings(p.lastMove.id)}:null;result.set={nature:strings(p.set?.nature)||'Serious'};}
 return result;
}
export function isPublicBattleView(battle){return !!battle&&snapshots.has(battle);}
export function publicBattleView(battle,ownSide,{previewOnly=false,identities=null}={}){
 if(isPublicBattleView(battle)){
  if(battle.ownSide!==ownSide)throw Error('AI view belongs to another side');
  return battle;
 }
 const gameType=strings(battle?.gameType)||'singles';
 const view={ownSide,gameType,turn:number(battle?.turn),sides:[]};
 if(!previewOnly){
  view.field={weather:strings(battle?.field?.weather),terrain:strings(battle?.field?.terrain),pseudoWeather:{trickroom:!!battle?.field?.pseudoWeather?.trickroom}};
  view.megaArenaLunarField=!!battle?.megaArenaLunarField;
  for(const key of ids){
   const side=battle?.[key]||battle?.sides?.find(s=>s?.id===key);if(!side)continue;
   const active=(side.active||[]).map((p,i)=>activeSnapshot(p,key===ownSide,identities?.get(key+String.fromCharCode(97+i))));
   // Party ball counts are public in Arena, but the bench's identities and sets are not.
   const copy={id:key,active,pokemonLeft:number(side.pokemonLeft,active.filter(p=>p&&!p.fainted).length),sideConditions:publicConditions(side.sideConditions)};
   view[key]=copy;view.sides.push(copy);
  }
  // Four-side target legality is a public positional rule. Compute it here;
  // the scorer never gets simulator Pokemon or methods with a hidden-state reference.
  if(gameType==='multi'||gameType==='freeforall'){
   const own=(battle?.[ownSide]||battle?.sides?.find(s=>s?.id===ownSide))?.active?.[0];
   const targetKinds=['normal','any','adjacentFoe','adjacentAlly','adjacentAllyOrSelf'];
   const geometry={selfLoc:own?.getLocOf(own)||-1,targets:{},legal:{}};
   for(const target of targetKinds){
    geometry.legal[target]=own?[1,2,3,-1,-2,-3].filter(n=>!battle.validTargetLoc||battle.validTargetLoc(n,own,target)):[];
    geometry.targets[target]=[];
    if(!own)continue;
    for(const side of battle.sides||[])for(const [i,p] of (side?.active||[]).entries()){
     if(!p||p.fainted||p.hp===0)continue;
     const ally=gameType==='freeforall'?side.id===ownSide:own.isAlly(p),self=p===own,loc=own.getLocOf(p);
     const eligible=target==='adjacentFoe'?!ally:target==='adjacentAlly'?ally&&!self:target==='adjacentAllyOrSelf'?ally:!self;
     if(!eligible||!geometry.legal[target].includes(loc))continue;
     const visible=view[side.id]?.active[i];
     geometry.targets[target].push({loc,ally,self,side:side.id,name:visible?.species?.name||'Pokémon',hp:Math.ceil(100*visible.hp/visible.maxhp)});
    }
   }
   view.targetGeometry=geometry;
  }
 }
 snapshots.add(view);return freeze(view);
}
