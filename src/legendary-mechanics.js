// Boss-local mechanics for the approved Revision 30. Never mutate shared Dex moves,
// species, abilities or ordinary player sets. All transient state is on a Battle.
const hazards=['stealthrock','spikes','toxicspikes','stickyweb','gmaxsteelsurge'];
const sun=['sunnyday','desolateland'],rain=['raindance','primordialsea'];
const secondary=(move,entry)=>{const all=move.secondaries?[...move.secondaries]:move.secondary?[move.secondary]:[];const old=all.findIndex(x=>x.status&&x.status===entry.status||x.boosts&&entry.boosts&&Object.keys(entry.boosts).every(k=>k in x.boosts));if(old<0)all.push(entry);else all[old]={...all[old],...entry,chance:Math.max(all[old].chance||0,entry.chance||0)};move.secondaries=all;move.secondary=undefined;};
const clearNegative=(battle,p)=>{let changed=false;for(const k of Object.keys(p.boosts))if(p.boosts[k]<0){p.boosts[k]=0;changed=true;}if(changed)battle.add('-clearnegativeboost',p);};
const clearPositive=(battle,p)=>{let changed=false;for(const k of Object.keys(p.boosts))if(p.boosts[k]>0){p.boosts[k]=0;changed=true;}if(changed)battle.add('-clearpositiveboost',p,p,'move: Spectral Thief');};
const mega=p=>!!(p?.species?.isMega||/mega(?:x|y|z)?$/i.test(p?.species?.id||''));
const live=p=>!!p&&p.hp>0&&!p.fainted;
export function summonLunarField(battle,source,permanent=false){
 const state=battle.megaArenaLunarField;
 if(state?.permanent)return false;
 battle.megaArenaLunarField={remaining:5,permanent};
 battle.add('-fieldstart','Lunar Field',source?'[of] '+source:'');
 return true;
}
export function removeLunarField(battle){
 if(!battle.megaArenaLunarField||battle.megaArenaLunarField.permanent)return false;
 delete battle.megaArenaLunarField;battle.add('-fieldend','Lunar Field');return true;
}
export function lunarResidual(battle){
 const state=battle.megaArenaLunarField;if(!state)return;
 for(const side of battle.sides)for(const p of side.active)if(live(p)&&p.hasType('Ghost'))battle.heal(Math.max(1,Math.floor(p.maxhp/16)),p,p,{id:'lunarfield',name:'Lunar Field',effectType:'Condition'});
 if(!state.permanent&&--state.remaining<=0)removeLunarField(battle);
}
export function installLegendaryMechanics(battle,key,multiplier,name,encounter){
 let mon=null,half=false,quarter=false,reborn=false,stage10=false,adaptTurn=-1,geomancyUsed=false,internalField=false,lastMove=new Map(),charged=new Set(),blueFlame=new Set(),lockedWeather='',lockedTerrain='',invertedAnnounced=0;
 const effect={id:'megaarenaboss',name:'Boss mechanic',effectType:'Condition'};
 const opposing=p=>p&&p.side.id==='p1',isBoss=p=>p===mon&&live(mon);
 const foes=()=>battle.p1?.active?.filter(live)||[];
 const message=t=>battle.add('message',name+': '+t);
 const boost=(changes,p=mon)=>{if(live(p))battle.boost(changes,p,mon,effect);};
 const heal=(fraction,p=mon)=>{if(live(p))battle.heal(Math.max(1,Math.floor(p.maxhp*fraction)),p,mon,effect);};
 const residualDamage=(p,denom)=>{if(live(p))battle.damage(Math.max(1,Math.floor(p.maxhp/denom)),p,mon,effect);};
 const weather=()=>battle.field.weather,terrain=()=>battle.field.terrain;
 const setWeather=(w,lock=false)=>{internalField=true;try{battle.field.setWeather(w,mon,effect);if(lock&&weather()===w){lockedWeather=w;battle.field.weatherState.duration=0;}}finally{internalField=false;}};
 const setTerrain=(t,lock=false)=>{internalField=true;try{battle.field.setTerrain(t,mon,effect);if(lock&&terrain()===t){lockedTerrain=t;battle.field.terrainState.duration=0;}}finally{internalField=false;}};
 const clearFields=(lunar=false)=>{const w=weather(),t=terrain();if(w)battle.field.clearWeather();if(t)battle.field.clearTerrain();const removed=!!(w&&!weather()||t&&!terrain());return (lunar&&removeLunarField(battle))||removed;};
 const room=on=>{internalField=true;try{const exists=!!battle.field.getPseudoWeather('trickroom');if(on&&!exists)battle.field.addPseudoWeather('trickroom',mon,effect);else if(!on&&exists)battle.field.removePseudoWeather('trickroom');if(on&&key==='dialga'&&battle.field.pseudoWeather.trickroom)battle.field.pseudoWeather.trickroom.duration=0;}finally{internalField=false;}};
 // Locks block weather/terrain setters including native abilities, without modifying
 // global field conditions. Distortion World prevents weather, terrain and hazards.
 const field=battle.field;
 for(const method of ['setWeather','clearWeather','setTerrain','clearTerrain','addPseudoWeather','removePseudoWeather']){
  const original=field[method];if(typeof original!=='function')continue;
  field[method]=function(...args){
   if(!internalField&&live(mon)){
    if((method==='setWeather'||method==='clearWeather')&&(lockedWeather||key==='giratina'))return false;
    if((method==='setTerrain'||method==='clearTerrain')&&(lockedTerrain||key==='giratina'))return false;
    if(key==='dialga'&&['addPseudoWeather','removePseudoWeather'].includes(method)&&String(args[0]?.id||args[0]).toLowerCase()==='trickroom')return false;
   }
   return original.apply(this,args);
  };
 }
 // Rayquaza's own Air Lock cannot suppress the approved permanent strong winds.
 if(key==='rayquaza'&&typeof field.suppressingWeather==='function'){
  const original=field.suppressingWeather;
  field.suppressingWeather=function(){if(!live(mon)||mon.ability!=='airlock')return original.call(this);return battle.sides.some(s=>s.active.some(p=>live(p)&&p!==mon&&!p.ignoringAbility()&&p.getAbility().suppressWeather));};
 }
 const lockHazards=()=>{if(key==='giratina')for(const side of battle.sides.filter(Boolean)){
  const add=side.addSideCondition;
  if(typeof add==='function')side.addSideCondition=function(status,...args){if(live(mon)&&hazards.includes(String(status?.id||status).toLowerCase()))return false;return add.call(this,status,...args);};
 }};
 const rawHP=p=>p.species.maxHP||Math.floor((2*p.species.baseStats.hp+(p.set.ivs?.hp??31)+Math.floor((p.set.evs?.hp||0)/4))*p.level/100)+p.level+10;
 const factor=p=>key==='zygarde'&&p.species.id==='zygarde10'?1:multiplier;
 const scale=(p,fraction=null,absoluteMissing=null)=>{const max=Math.max(1,Math.floor(rawHP(p)*factor(p)));p.baseMaxhp=max;p.maxhp=max;p.hp=fraction===null?Math.max(1,max-(absoluteMissing||0)):Math.max(1,Math.min(max,Math.floor(max*fraction)));battle.add('-heal',p,p.getHealth,'[silent]');};
 const transform=(species,mode='fraction')=>{
  if(!mon||!battle.dex.species.get(species).exists)throw Error('Missing boss form '+species);
  const pct=mon.hp/mon.maxhp,missing=mon.maxhp-mon.hp;
  if(!mon.formeChange(species,effect,true))throw Error('Boss form change failed: '+species);
  scale(mon,mode==='full'?1:mode==='missing'?null:pct,missing);
 };
 const phases=()=>{
  if(!live(mon)||stage10)return;
  if(!half&&(mon.hp*2<=mon.maxhp||key==='zygarde'&&mon.species.id==='zygardecomplete')){
   half=true;
   switch(key){
    case 'lugia':message('Storm Unleashed!');break;
    case 'arceus':if(mon.setType('Ghost',true))battle.add('-start',mon,'typechange','Ghost');boost({spe:1});break;
    case 'giratina':transform(mon.species.id==='giratinaorigin'?'Giratina':'Giratina-Origin');message('Dimensional Shift!');break;
    case 'xerneas':mon.cureStatus();clearNegative(battle,mon);message("Life's Renewal!");break;
    case 'zygarde':if(mon.species.id!=='zygardecomplete')transform('Zygarde-Complete','missing');for(const p of foes())clearPositive(battle,p);message('Order Restored!');break;
    case 'kyuremblack':boost({atk:1,spe:1});message('Fusion Overdrive!');break;
    case 'kyuremwhite':boost({spa:1,spe:1});message('Fusion Overdrive!');break;
    case 'necrozmaduskmane':case 'necrozmadawnwings':message('Prismatic Awakening!');break;
    case 'zacian':message('Final Stand!');break;
    case 'zamazenta':boost({def:1,spd:1});mon.cureStatus();message('Last Bastion!');break;
    case 'eternatus':boost({def:-1,spd:-1,spa:2});message('Unstable Core!');break;
    case 'calyrex':heal(.25);mon.cureStatus();message("King's Blessing!");break;
    case 'calyrexice':room(true);if(field.pseudoWeather.trickroom)field.pseudoWeather.trickroom.duration=5;message('Royal Dominion!');break;
    case 'calyrexshadow':setTerrain('psychicterrain');message('Royal Dominion!');break;
    case 'koraidon':setWeather('sunnyday');boost({spe:1});message('Survival Instinct!');break;
    case 'miraidon':setTerrain('electricterrain');clearNegative(battle,mon);message('Emergency Reboot!');break;
    case 'terapagos':transform('Terapagos-Stellar');clearFields();battle.add('-ability',mon,'Teraform Zero');message('Stellar Ascension!');break;
    case 'necrozma':message('Photon Overload!');break;
   }
  }
  if(!quarter&&mon.hp*4<=mon.maxhp){
   quarter=true;
   if(key==='arceus'){if(mon.setType('Fairy',true))battle.add('-start',mon,'typechange','Fairy');boost({spe:1});}
   if(key==='yveltal')message('Final Destruction!');
  }
 };
 const protectPoison=p=>{
  if(!opposing(p)||key!=='eternatus'||p.megaArenaPoisonLock)return;
  p.megaArenaPoisonLock=true;
  for(const method of ['cureStatus','clearStatus','setStatus']){
   const original=p[method];if(typeof original!=='function')continue;
   p[method]=function(...args){if(live(mon)&&['psn','tox'].includes(this.status)&&(method!=='setStatus'||!['psn','tox'].includes(args[0]?.id||args[0])))return false;return original.apply(this,args);};
  }
 };
 const switchIn=p=>{
  if(opposing(p)){blueFlame.delete(p);charged.delete(p);protectPoison(p);return;}
  if(p.side.id!=='p2'||mon)return;
  mon=p;stage10=key==='zygarde'&&p.species.id==='zygarde10';
  // Multitype's native Type event reads the held Plate and otherwise returns
  // Normal even after a forced setType. The boss's scripted phase takes
  // precedence over that event; normal Arceus instances retain native typing.
  if(key==='arceus'){
   const nativeTypes=p.getTypes;
   p.getTypes=function(excludeAdded,preterastallized){
    if(!half)return nativeTypes.call(this,excludeAdded,preterastallized);
    const types=[quarter?'Fairy':'Ghost'];
    if(!excludeAdded&&this.addedType)types.push(this.addedType);
    return types;
   };
  }
  if(stage10&&p.ability==='powerconstruct'){p.setAbility('Aura Break',p,effect);p.baseAbility='aurabreak';}
  if(key==='rayquaza'&&encounter?.bossPreset==='rayquaza'){p.canMegaEvo=null;p.canMegaEvoX=null;p.canMegaEvoY=null;}
  // Wrap actual HP recomputation: the native Tera Shift and Mega/Primal
  // paths call updateMaxHp on formeChange. Scale from natural stats, not
  // the already-multiplied HP, and preserve missing HP by default.
  if(typeof p.updateMaxHp==='function'){
   const original=p.updateMaxHp;
   p.updateMaxHp=function(...args){const missing=this.maxhp-this.hp,alive=this.hp>0;const result=original.apply(this,args);if(alive)scale(this,null,missing);return result;};
  }else{
   const original=p.formeChange;
   p.formeChange=function(...args){const missing=this.maxhp-this.hp,alive=this.hp>0;const result=original.apply(this,args);if(result&&alive)scale(this,null,missing);return result;};
  }
  scale(p,1);
  // Transform prohibited starting forms only inside this boss instance.
  if(key==='necrozma'){transform('Necrozma-Ultra','full');boost({atk:1,def:1,spa:1,spd:1,spe:1});message('Blinding Aura!');}
  if(key==='eternatus')transform('Eternatus-Eternamax','full');
  if(key==='zacian'&&p.species.id!=='zaciancrowned')transform('Zacian-Crowned','full');
  if(key==='zamazenta'&&p.species.id!=='zamazentacrowned')transform('Zamazenta-Crowned','full');
  if(key==='terapagos'&&p.species.id!=='terapagosterastal'){battle.add('-activate',p,'ability: Tera Shift');transform('Terapagos-Terastal','full');}
  if(key==='rayquaza')setWeather('deltastream',true);
  if(key==='kyurem'||key==='calyrexice')setWeather('snowscape',true);
  if(key==='calyrex')setTerrain('grassyterrain',true);
  if(key==='calyrexshadow')summonLunarField(battle,p,true);
  if(key==='dialga')room(true);
  if(key==='giratina'){lockHazards();internalField=true;try{clearFields();}finally{internalField=false;}for(const side of battle.sides)for(const h of hazards)side.removeSideCondition(h);}
  // Rebirth must occur BEFORE faint is queued. The original method is
  // retained for the final defeat; no player Pokémon is modified.
  if(key==='hooh'||key==='zygarde'){
   const faint=p.faint;
   p.faint=function(...args){
    if(this.fainted||this.faintQueued)return faint.apply(this,args);
    if(key==='hooh'&&!reborn){
     reborn=true;this.hp=Math.max(1,Math.floor(this.maxhp/4));this.cureStatus();this.clearBoosts();battle.add('-clearboost',this);battle.add('-heal',this,this.getHealth);message('Phoenix Rebirth! Sacred Flames awakened.');return 0;
    }
    if(key==='zygarde'&&stage10){
     stage10=false;this.hp=1;transform('Zygarde','full');this.cureStatus();this.clearBoosts();battle.add('-clearboost',this);message('The cells have reassembled into 50% Forme!');return 0;
    }
    return faint.apply(this,args);
   };
  }
  for(const q of foes())protectPoison(q);
  message('Boss encounter HP applied.');
 };
 const modifyMove=(move,source,target)=>{
  if(!move)return;
  if(opposing(source)&&target===mon&&key==='palkia'&&battle.turn%3===0&&battle.turn>0)move.ignoreImmunity=true;
  if(!isBoss(source))return;
  const m=move.id;
  const noMiss={lugia:half?'aeroblast':'',hooh:reborn?'sacredfire':'',groudon:'precipiceblades',kyogre:'originpulse',reshiram:'blueflare',zekrom:'boltstrike',necrozma:'photongeyser',koraidon:'collisioncourse',miraidon:'electrodrift'};
  if(noMiss[key]===m)move.accuracy=true;
  if(key==='lugia'&&half&&m==='aeroblast')secondary(move,{chance:30,boosts:{spd:-1}});
  if(key==='hooh'&&reborn&&m==='sacredfire')secondary(move,{chance:100,status:'brn'});
  if(key==='kyogre'&&m==='waterspout')move.basePowerCallback=p=>Math.max(100,150*p.hp/p.maxhp);
  if(key==='dialga'&&m==='roaroftime'){move.self=undefined;move.flags={...move.flags};delete move.flags.recharge;}
  if((key==='giratina'&&m==='shadowforce')||(key==='kyuremblack'&&m==='freezeshock')||(key==='kyuremwhite'&&m==='iceburn')||(key==='xerneas'&&m==='geomancy')){move.onTryMove=undefined;move.flags={...move.flags};delete move.flags.charge;}
  if(key==='palkia'&&m==='spacialrend')move.infiltrates=true;
  if(key==='calyrexshadow'&&m==='astralbarrage')move.flags={...move.flags,bypasssub:1};
  const ignore=(key==='reshiram')||(key==='zacian'&&m==='behemothblade')||(key==='koraidon'&&m==='collisioncourse')||(key==='miraidon'&&m==='electrodrift')||(key==='calyrexshadow'&&m==='astralbarrage');
  const stat=move.overrideDefensiveStat||(move.category==='Physical'?'def':'spd');
  if(ignore&&target?.boosts?.[stat]>0)move.ignoreDefensive=true;
  if(key==='zamazenta'&&m==='behemothbash'){move.overrideOffensiveStat='def';}
  if(key==='kyurem'&&m==='glaciate')secondary(move,{chance:100,boosts:{spe:-2}});
  if(key==='necrozma'&&half&&m==='photongeyser')move.basePower=150;
  if(key==='yveltal'&&m==='oblivionwing')move.drain=[1,1];
  if(key==='kyuremblack'&&half&&move.type==='Ice'&&move.category==='Physical')secondary(move,{chance:20,status:'par'});
  if(key==='kyuremwhite'&&half&&move.type==='Ice'&&move.category==='Special')secondary(move,{chance:20,status:'brn'});
  if(key==='zygarde'&&source.species.id==='zygardecomplete'&&m==='coreenforcer'){const suppress=t=>{if(!t.getAbility().flags?.cantsuppress)t.addVolatile('gastroacid');};move.onHit=suppress;move.onAfterSubDamage=(damage,t)=>suppress(t);}
 };
 const basePower=(power,source,target,move)=>{
  let ratio=1;
  if(battle.megaArenaLunarField&&move.type==='Ghost')ratio*=1.3;
  if(isBoss(source)){
   if(key==='mewtwo'&&mon.hp*2<mon.maxhp&&move.type==='Psychic')ratio*=1.3;
   if(key==='zekrom'&&move.type==='Electric'&&charged.has(target))ratio*=1.5;
   if(key==='kyuremblack'&&move.type==='Electric'&&target?.boosts?.spe<0)ratio*=1.3;
   if(key==='kyuremwhite'&&move.type==='Fire'&&target?.boosts?.spe<0)ratio*=1.3;
   if(key==='yveltal'&&quarter)ratio*=1.3;
   if(key==='solgaleo'&&sun.includes(weather())&&move.type==='Steel')ratio*=1.3;
   if(key==='necrozmaduskmane'&&half&&move.type==='Steel')ratio*=1.3;
   if(key==='necrozmadawnwings'&&half&&move.type==='Ghost')ratio*=1.3;
   if(key==='zacian'&&half)ratio*=1.2;
   if(key==='eternatus'&&move.id==='dynamaxcannon'&&mega(target))ratio*=1.3;
   if(key==='koraidon'&&sun.includes(weather())&&move.type==='Fighting')ratio*=1.3;
   if(key==='miraidon'&&terrain()==='electricterrain'&&move.type==='Dragon')ratio*=1.3;
  }
  if(ratio!==1)return battle.chainModify(ratio);
 };
 const modifyDamage=(damage,source,target,move)=>{
  if(!isBoss(source))return;
  if(key==='terapagos'&&mon.species.id==='terapagosstellar'&&move.id==='terastarstorm'&&mega(target)&&!target.terastallized)return battle.chainModify(2);
  if(key==='zacian'&&move.id==='behemothblade'&&!target.getMoveHitData(move).crit&&!move.infiltrates&&(target.side.getSideCondition('reflect')||target.side.getSideCondition('auroraveil')))return battle.chainModify(2);
 };
 const hit=(damage,target,source,move)=>{
  if(!damage||!move)return;
  if(target===mon&&live(mon)){
   if(key==='mewtwo'&&adaptTurn!==battle.turn&&target.getMoveHitData(move).typeMod>0){adaptTurn=battle.turn;boost(move.category==='Physical'?{def:1}:{spd:1});}
   if(key==='necrozmaduskmane'&&move.type==='Fire')boost({atk:1});
   if(key==='necrozmadawnwings'&&move.type==='Dark')boost({spa:1});
   phases();
  }
  if(!isBoss(source)||!opposing(target))return;
  const m=move.id;
  if(key==='groudon'&&m==='precipiceblades')for(const h of hazards)source.side.removeSideCondition(h);
  if(key==='rayquaza'&&m==='dragonascent'&&live(target)&&target.side.pokemon.some(p=>p!==target&&live(p)))target.forceSwitchFlag=true;
  if(key==='reshiram'&&m==='blueflare'&&!target.hasType('Fire'))blueFlame.add(target);
  if(key==='zekrom'&&move.type==='Electric'){charged.delete(target);if(m==='boltstrike')charged.add(target);}
  if(key==='solgaleo'&&m==='sunsteelstrike')setWeather('sunnyday');
  if(key==='lunala'&&m==='moongeistbeam')summonLunarField(battle,source);
  if(key==='necrozmaduskmane'&&m==='sunsteelstrike'&&clearFields())heal(.1);
  if(key==='necrozmadawnwings'&&m==='moongeistbeam'&&clearFields(true))heal(.1);
  if(key==='calyrexice'&&m==='glaciallance'&&live(target))boost({spe:-1},target);
 };
 const beforeTurn=()=>{phases();};
 const beforeMove=(p,target,move)=>{if(opposing(p))lastMove.set(p,move.id);};
 const afterMove=(p,target,move)=>{if(isBoss(p)&&key==='calyrex'&&move.category==='Status'&&p.moveThisTurnResult!==false&&p.moveThisTurnResult!==null)boost({spa:1});};
 const tryMove=(p,target,move)=>{
  if(isBoss(p)&&key==='xerneas'&&move.id==='geomancy'){if(geomancyUsed){battle.add('-fail',p);return false;}geomancyUsed=true;}
 };
 const disable=p=>{if(isBoss(p)&&key==='xerneas'&&geomancyUsed)p.disableMove('geomancy');};
 const onBoost=(changes,target)=>{if(target!==mon)return;for(const k of Object.keys(changes))if(changes[k]<0&&(key==='zekrom'||key==='zamazenta'&&['def','spd'].includes(k)))delete changes[k];};
 const onTryHeal=(damage,target)=>{if(key==='yveltal'&&live(mon)&&opposing(target))return Math.floor(damage/2);};
 const onSetStatus=(status,target)=>{if(key==='solgaleo'&&isBoss(target)&&status.id==='brn'&&sun.includes(weather()))return false;};
 const critical=target=>{if(key==='zamazenta'&&isBoss(target))return false;};
 const effectiveness=(mod,target,type,move)=>{if(key==='palkia'&&target===mon&&battle.turn>0&&battle.turn%3===0)return battle.dex.getImmunity(move.type,type)?-mod:1;};
 const faint=(p,source)=>{if(source===mon&&opposing(p)&&live(mon)){if(key==='necrozma')heal(.1);if(key==='zacian')boost({atk:1});}};
 const residual=()=>{
  if(!live(mon))return;phases();
  if(key==='xerneas')heal(1/16);
  for(const p of foes()){
   if(key==='lugia'&&half)residualDamage(p,16);
   if(key==='groudon'&&sun.includes(weather())&&!p.hasType('Fire'))residualDamage(p,16);
   if(key==='kyogre'&&rain.includes(weather())&&battle.turn%2===0&&!p.hasType('Water'))boost({spe:-1},p);
   if(key==='reshiram'&&blueFlame.has(p)&&!p.hasType('Fire'))residualDamage(p,16);
   if(key==='kyurem'&&lastMove.has(p)){const slot=p.moveSlots.find(s=>s.id===lastMove.get(p));if(slot&&slot.pp>0)slot.pp--;}
  }
  lastMove.clear();
  if(key==='dialga'&&battle.turn%5===0)room(Math.floor(battle.turn/5)%2===0);
  if(key==='palkia'&&(battle.turn+1)%3===0&&invertedAnnounced!==battle.turn+1){invertedAnnounced=battle.turn+1;message('Spatial Distortion will invert incoming type matchups next turn.');}
 };
 return {switchIn,beforeTurn,beforeMove,afterMove,tryMove,disable,hit,residual,modifyMove,basePower,modifyDamage,onBoost,onTryHeal,onSetStatus,critical,effectiveness,faint,phases};
}
