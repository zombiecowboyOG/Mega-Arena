// Exact mechanics from Master Megas - Standardized Abilities, pages 439–660.
// Original approved custom abilities are left intact.
const live=p=>!!p&&p.hp>0&&!p.fainted;
const foe=(a,b)=>a&&b&&a!==b&&!a.isAlly(b);
const contact=(b,move,source,target)=>b.checkMoveMakesContact(move,source,target,true);
const activate=(b,p,name)=>b.add('-activate',p,'ability: '+name);
const spread=m=>['allAdjacent','allAdjacentFoes','all'].includes(m?.target);
const isMega=p=>!!p?.species?.isMega||/mega$/.test(p?.species?.id||'');
const megaName=(p,base)=>isMega(p)?base+'-Mega':base;
const guards=['protect','detect','kingsshield','spikyshield','banefulbunker','obstruct','silktrap','burningbulwark'];
const kickMoves=new Set(['axekick','blazekick','doublekick','highjumpkick','jumpkick','lowkick','lowsweep','megakick','pyroball','rollingkick','thunderouskick','tripleaxel','triplekick','tropkick']);
const entry=(name,num,desc,hooks)=>({name,num,gen:9,desc,shortDesc:desc,flags:{},...hooks});
function oncePerTarget(b,state,move,target){
 if(state.arenaMove!==move||state.arenaTurn!==b.turn){state.arenaMove=move;state.arenaTurn=b.turn;state.arenaTargets=new Set();}
 if(state.arenaTargets.has(target))return false;state.arenaTargets.add(target);return true;
}
function schooling(p,b){
 if(!isMega(p)||p.species.num!==746)return false;
 if(live(p)&&!p.transformed){const target=p.level>=20&&p.hp>p.maxhp/4?'Wishiwashi-School-Mega':'Wishiwashi-Mega';if(p.species.name!==target)p.formeChange(target,b.effect,false);}
 return true;
}
function shields(p,b){
 if(!isMega(p)||p.species.num!==774)return false;
 if(live(p)&&!p.transformed){const target=p.hp>p.maxhp/2?'Minior-Meteor-Mega':'Minior-Mega';if(p.species.name!==target)p.formeChange(target,b.effect,false);}
 return true;
}
export const arenaSilvallyTypes=['Normal','Fire','Water','Electric','Grass','Ice','Fighting','Poison','Ground','Flying','Psychic','Bug','Rock','Ghost','Dragon','Dark','Steel','Fairy'];
export const silvallyStoneFor=t=>t==='Normal'?'Silvallyite':'Silvallyite '+t;
export const silvallyMemory=item=>arenaSilvallyTypes.find(t=>silvallyStoneFor(t).toLowerCase().replace(/[^a-z0-9]/g,'')===String(item?.id||item||'').toLowerCase().replace(/[^a-z0-9]/g,''))||'Normal';
export function makeLateAbilities(Dex){
 const school=Dex.data.Abilities.schooling,shield=Dex.data.Abilities.shieldsdown,disguise=Dex.data.Abilities.disguise,ice=Dex.data.Abilities.iceface,hero=Dex.data.Abilities.zerotohero,tera=Dex.data.Abilities.terashift,unseen=Dex.data.Abilities.unseenfist;
 const icy=p=>p?.species?.id==='eiscuemega',noice=p=>p?.species?.id==='eiscuenoicemega';
 const mim=p=>p?.species?.id==='mimikyumega',busted=p=>p?.species?.id==='mimikyubustedmega';
 return {
 sporelight:entry('Sporelight',-5100,'Heals 1/8 maximum HP at the end of a turn if at least one active opponent is asleep.',{onResidualOrder:28,onResidual(p){if(live(p)&&p.hp<p.maxhp&&p.foes().some(q=>live(q)&&q.status==='slp'))this.heal(p.baseMaxhp/8,p,p);}}),
 cripplingstrike:entry('Crippling Strike',-5101,'Damaging contact moves lower the target’s Speed by one stage once per move.',{onSourceDamagingHit(damage,target,source,move){if(damage>0&&live(target)&&foe(source,target)&&contact(this,move,source,target)&&oncePerTarget(this,this.effectState,move,target))this.boost({spe:-1},target,source);}}),
 undertow:entry('Undertow',-5102,'Immune to Water moves; raises Defense by one stage when hit by one.',{flags:{breakable:1},onTryHit(target,source,move){if(target!==source&&move.type==='Water'){activate(this,target,'Undertow');this.boost({def:1},target,target);return null;}}}),
 backdraft:entry('Backdraft',-5103,'A damaging physical hit raises Special Attack by one stage, once per move.',{onDamagingHit(damage,target,source,move){if(damage>0&&live(target)&&move.category==='Physical'&&oncePerTarget(this,this.effectState,move,target))this.boost({spa:1},target,target);}}),
 staticspines:entry('Static Spines',-5104,'Contact attackers lose 1/8 maximum HP and have a 30% chance of paralysis.',{onDamagingHit(damage,target,source,move){if(contact(this,move,source,target)){this.damage(source.baseMaxhp/8,source,target);if(live(source)&&this.randomChance(3,10))source.trySetStatus('par',target);}}}),
 wardrums:entry('War Drums',-5105,'Sound-based damaging moves have 1.3x power. Drum Beating is sound-based and remains single-target.',{onBasePower(basePower,source,target,move){if(move.flags?.sound)return this.chainModify([5325,4096]);}}),
 striker:entry('Striker',-5106,'Kicking attacks, including Pyro Ball, have 1.3x power.',{onBasePower(bp,source,target,move){if(kickMoves.has(move.id))return this.chainModify([5325,4096]);}}),
 winterstores:entry('Winter Stores',-5107,'Gains one ordinary Stockpile charge on entry, respecting the three-charge cap.',{onStart(p){if((p.volatiles.stockpile?.layers||0)<3)p.addVolatile('stockpile',p,this.effect);}}),
 gravitationalfield:entry('Gravitational Field',-5108,'Summons Gravity for five turns on entry.',{onStart(p){this.field.addPseudoWeather('gravity',p,this.effect);}}),
 cottoncanopy:entry('Cotton Canopy',-5109,'Opposing spread attacks deal half damage to itself and its allies.',{flags:{breakable:1},onAnyModifyDamage(damage,source,target,move){const holder=this.effectState.target;if(foe(holder,source)&&(target===holder||target.isAlly(holder))&&spread(move))return this.chainModify(.5);}}),
 desertprison:entry('Desert Prison',-5110,'Binding moves bypass accuracy checks and deal 1/6 target maximum HP per turn.',{onModifyMove(move){if(move.volatileStatus==='partiallytrapped')move.accuracy=true;}}),
 thermalcoil:entry('Thermal Coil',-5111,'Contact attackers lose one Defense stage.',{onDamagingHit(damage,target,source,move){if(contact(this,move,source,target))this.boost({def:-1},source,target);}}),
 grapplingmaster:entry('Grappling Master',-5112,'Contact attacks have 1.3x power against trapped targets.',{onBasePower(bp,source,target,move){if(contact(this,move,source,target)&&(target.trapped===true||target.volatiles.partiallytrapped||target.volatiles.trapped||target.volatiles.octolock||target.volatiles.meanlook))return this.chainModify([5325,4096]);}}),
 counterstance:entry('Counterstance',-5113,'Blocking an opposing contact move with a protection move raises Attack by one stage.',{}),
 relentless:entry('Relentless',-5114,'Attacks do not require a recharge turn.',{onModifyMove(move){if(move.self?.volatileStatus==='mustrecharge'){move.self={...move.self};delete move.self.volatileStatus;}if(move.flags?.recharge)delete move.flags.recharge;},onAfterMove(p){if(p.volatiles.mustrecharge)p.removeVolatile('mustrecharge');}}),
 sugarrush:entry('Sugar Rush',-5115,'Actually healing itself or an ally with a move raises the recipient’s Speed once per turn.',{onAnyHeal(amount,target,source,effect){const holder=this.effectState.target;if(amount>0&&source===holder&&(target===holder||target.isAlly(holder))&&(effect?.effectType==='Move'||effect?.id==='drain')&&oncePerTarget(this,this.effectState,this.turn,target))this.boost({spe:1},target,holder);}}),
 thermalshock:entry('Thermal Shock',-5116,'Damaging an opponent with Electric boosts the next Ice attack by 30%, and vice versa.',{
  onBasePower(bp,source,target,move){if(this.effectState.nextType===move.type&&move.category!=='Status')return this.chainModify([5325,4096]);},
  onSourceDamagingHit(damage,target,source,move){if(damage>0&&foe(source,target)&&['Electric','Ice'].includes(move.type)){if(this.effectState.nextType===move.type&&!this.effectState.hitType)activate(this,source,'Thermal Shock');this.effectState.hitType=move.type;}},
  onAfterMove(source,target,move){const hit=this.effectState.hitType;delete this.effectState.hitType;if(hit)this.effectState.nextType=hit==='Electric'?'Ice':'Electric';}
 }),
 justicar:entry('Justicar',-5117,'Damaging attacks have 1.3x power against targets with a positive stat stage.',{onBasePower(bp,source,target,move){if(move.category!=='Status'&&Object.values(target.boosts||{}).some(n=>n>0))return this.chainModify([5325,4096]);}}),
 royalguardian:entry('Royal Guardian',-5118,'Super-effective attacks deal 25% less damage to itself and its allies.',{flags:{breakable:1},onAnyModifyDamage(damage,source,target,move){const holder=this.effectState.target;if((target===holder||target.isAlly(holder))&&target.getMoveHitData(move).typeMod>0)return this.chainModify(.75);}}),
 riptide:entry('Riptide',-5119,'Lowers Speed of opposing Pokémon switching in while the holder is active.',{onAnyBeforeSwitchIn(p){const holder=this.effectState.target;if(live(holder)&&holder.isActive&&foe(holder,p)){(this.effectState.riptideIncoming??=new Set()).add(p);}},onAnySwitchIn(){const holder=this.effectState.target,incoming=this.effectState.riptideIncoming;this.effectState.riptideIncoming=new Set();if(!live(holder)||!holder.isActive||!incoming)return;for(const p of incoming)if(live(p)&&p.isActive&&foe(holder,p)){activate(this,holder,'Riptide');this.boost({spe:-1},p,holder);}}}),
 silksnare:entry('Silk Snare',-5120,'Contact attacks scatter Sticky Web on the opposing side.',{onDamagingHit(damage,target,source,move){if(foe(target,source)&&contact(this,move,source,target)&&source.side.addSideCondition('stickyweb',target,this.effect))activate(this,target,'Silk Snare');}}),
 solarsurge:entry('Solar Surge',-5121,'Solar Terrain lasts five turns; all Steel moves gain 30% power and Steel types gain 50% Speed.',{onStart(p){this.field.setTerrain('solarterrain',p,this.effect);}}),
 lunarsurge:entry('Lunar Surge',-5122,'Lunar Terrain lasts five turns; all Ghost moves gain 30% power and Ghost types heal 1/16 each turn.',{onStart(p){this.field.setTerrain('lunarterrain',p,this.effect);}}),
 gulparsenal:entry('Gulp Arsenal',-5123,'Damaging Water moves load a projectile; the projectile is discharged when the holder is hit.',{flags:{cantsuppress:1,notransform:1},onSourceTryPrimaryHit(target,source,move){if(move.type==='Water'&&move.category!=='Status'&&source.species.id==='cramorantmega')source.formeChange(source.hp<=source.maxhp/2?'Cramorant-Gorging-Mega':'Cramorant-Gulping-Mega',this.effect);},onDamagingHit(damage,target,source,move){if(!live(source)||!source.isActive||target.isSemiInvulnerable())return;const s=target.species.id;if(!['cramorantgulpingmega','cramorantgorgingmega'].includes(s))return;this.damage(source.baseMaxhp/4,source,target);if(s==='cramorantgulpingmega')this.boost({def:-1},source,target);else if(live(source))source.trySetStatus('par',target,move);if(live(target))target.formeChange('Cramorant-Mega',this.effect);}}),
 ravenous:entry('Ravenous',-5124,'Alternates Full Belly and Hangry every turn; matching Electric or Dark attacks gain 30% power.',{flags:{failroleplay:1,noreceiver:1,noentrain:1,notrace:1,failskillswap:1,notransform:1},onResidualOrder:29,onResidual(p){if(live(p)&&p.species.num===877&&!p.transformed)p.formeChange(p.species.id==='morpekomega'?'Morpeko-Hangry-Mega':'Morpeko-Mega',this.effect);},onBasePower(bp,source,target,move){if(move.type===(source.species.id==='morpekohangrymega'?'Dark':'Electric'))return this.chainModify([5325,4096]);}}),
 schooling:{inherit:true,onStart(p){if(!schooling(p,this))return school.onStart.call(this,p);},onResidualOrder:29,onResidual(p){if(!schooling(p,this))return school.onResidual.call(this,p);}},
 shieldsdown:{inherit:true,onStart(p){if(!shields(p,this))return shield.onStart.call(this,p);},onResidualOrder:29,onResidual(p){if(!shields(p,this))return shield.onResidual.call(this,p);},onSetStatus(status,target,source,effect){if(target.species.id==='miniormeteormega'&&!target.transformed){if(effect?.status)this.add('-immune',target,'[from] ability: Shields Down');return false;}return shield.onSetStatus.call(this,status,target,source,effect);},onTryAddVolatile(status,target){if(target.species.id==='miniormeteormega'&&!target.transformed&&status.id==='yawn'){this.add('-immune',target,'[from] ability: Shields Down');return null;}return shield.onTryAddVolatile.call(this,status,target);}},
 disguise:{inherit:true,onDamage(damage,target,source,effect){if(!mim(target)&&!busted(target))return disguise.onDamage.call(this,damage,target,source,effect);if(mim(target)&&effect?.effectType==='Move'){activate(this,target,'Disguise');this.effectState.busted=true;return 0;}},onCriticalHit(target,source,move){if(!mim(target)&&!busted(target))return disguise.onCriticalHit.call(this,target,source,move);if(mim(target)&&!(target.volatiles.substitute&&!move.flags?.bypasssub&&!move.infiltrates)&&target.runImmunity(move))return false;},onEffectiveness(typeMod,target,type,move){if(!mim(target)&&!busted(target))return disguise.onEffectiveness.call(this,typeMod,target,type,move);if(mim(target)&&move.category!=='Status'&&!(target.volatiles.substitute&&!move.flags?.bypasssub&&!move.infiltrates)&&target.runImmunity(move))return 0;},onUpdate(p){if(!mim(p)&&!busted(p))return disguise.onUpdate.call(this,p);if(mim(p)&&this.effectState.busted){p.formeChange('Mimikyu-Busted-Mega',this.effect,true);this.damage(p.baseMaxhp/8,p,p,this.dex.species.get('Mimikyu-Busted-Mega'));}}},
 iceface:{inherit:true,onStart(p){if(!icy(p)&&!noice(p))return ice.onStart.call(this,p);if(noice(p)&&this.field.isWeather(['hail','snowscape'])){this.effectState.busted=false;p.formeChange('Eiscue-Mega',this.effect,true);}},onDamage(damage,target,source,effect){if(!icy(target)&&!noice(target))return ice.onDamage.call(this,damage,target,source,effect);if(icy(target)&&effect?.effectType==='Move'&&effect.category==='Physical'){activate(this,target,'Ice Face');this.effectState.busted=true;return 0;}},onCriticalHit(target,source,move){if(!icy(target)&&!noice(target))return ice.onCriticalHit.call(this,target,source,move);if(icy(target)&&move.category==='Physical'&&!(target.volatiles.substitute&&!move.flags?.bypasssub&&!move.infiltrates)&&target.runImmunity(move))return false;},onEffectiveness(typeMod,target,type,move){if(!icy(target)&&!noice(target))return ice.onEffectiveness.call(this,typeMod,target,type,move);if(icy(target)&&move.category==='Physical'&&!(target.volatiles.substitute&&!move.flags?.bypasssub&&!move.infiltrates)&&target.runImmunity(move))return 0;},onUpdate(p){if(!icy(p)&&!noice(p))return ice.onUpdate.call(this,p);if(icy(p)&&this.effectState.busted)p.formeChange('Eiscue-Noice-Mega',this.effect,true);},onWeatherChange(p,source,effect){if(!icy(p)&&!noice(p))return ice.onWeatherChange.call(this,p,source,effect);if(live(p)&&noice(p)&&!effect?.suppressWeather&&this.field.isWeather(['hail','snowscape'])){this.effectState.busted=false;p.formeChange('Eiscue-Mega',this.effect,true);}}},
 zerotohero:{inherit:true,onSwitchOut(p){if(!isMega(p)||p.species.num!==964)return hero.onSwitchOut.call(this,p);if(p.species.id==='palafinmega'){p.formeChange('Palafin-Hero-Mega',this.effect,true);p.heroMessageDisplayed=false;}},onSwitchIn(p){if(!isMega(p)||p.species.num!==964)return hero.onSwitchIn.call(this,p);if(p.species.id==='palafinheromega'&&!p.heroMessageDisplayed){activate(this,p,'Zero to Hero');p.heroMessageDisplayed=true;}}},
 terashift:{inherit:true,onSwitchIn(p){if(p.species.id==='terapagosmega'){p.formeChange('Terapagos-Terastal-Mega',this.effect,true);return;}if(p.species.id!=='terapagosterastalmega')return tera.onSwitchIn.call(this,p);},onStart(p){if(p.species.id==='terapagosmega')p.formeChange('Terapagos-Terastal-Mega',this.effect,true);}},
 poisonpuppeteer:{inherit:true,onAnyAfterSetStatus(status,target,source,effect){if(source&&source===this.effectState.target&&target!==source&&effect?.effectType==='Move'&&['psn','tox'].includes(status.id))target.addVolatile('confusion',source,this.effect);}},
 unseenfist:{inherit:true,onModifyMove(move,p){if(!['marshadowmega','greattuskmega'].includes(p?.species?.id))return unseen.onModifyMove.call(this,move,p);if(move.flags?.contact){move.arenaUnseenFist=true;delete move.flags.protect;}},onModifyDamage(damage,source,target,move){if(move.arenaUnseenFist&&guards.some(k=>target.volatiles?.[k]))return this.chainModify(.25);}}
 };
}
export function makeLateMoves(Dex){
 const wheel=Dex.data.Moves.aurawheel,multi=Dex.data.Moves.multiattack,out={
 drumbeating:{inherit:true,flags:{...Dex.data.Moves.drumbeating.flags,sound:1}},
 aurawheel:{inherit:true,onTry(source){if(['morpekomega','morpekohangrymega'].includes(source.species.id))return;return wheel.onTry.call(this,source);},onModifyType(move,p){if(p.species.id==='morpekohangrymega')move.type='Dark';else if(p.species.id==='morpekomega')move.type='Electric';else return wheel.onModifyType.call(this,move,p);}},
 multiattack:{inherit:true,onModifyType(move,p){if(p.species.id==='silvallymega'){move.type=silvallyMemory(p.getItem());return;}return multi.onModifyType.call(this,move,p);}}
 };
 for(const key of guards){
  const original=Dex.data.Moves[key]?.condition;if(!original?.onTryHit)continue;
  out[key]={inherit:true,condition:{...original,onTryHit(target,source,move){const result=original.onTryHit.call(this,target,source,move);if((result===null||result===false||(this.NOT_FAIL!==undefined&&result===this.NOT_FAIL))&&move.flags?.protect&&target.hasAbility('counterstance')&&live(target)&&foe(target,source)&&contact(this,move,source,target)&&target.boosts.atk<6&&oncePerTarget(this,target.abilityState,move,source)){activate(this,target,'Counterstance');this.boost({atk:1},target,target);}return result;}}};
 }
 return out;
}
export function makeLateConditions(Dex){
 const binding=Dex.data.Conditions.partiallytrapped;
 return {partiallytrapped:{inherit:true,onStart(target,source){binding.onStart.call(this,target,source);if(source?.hasAbility('desertprison'))this.effectState.boundDivisor=6;}},
 solarterrain:{name:'Solar Terrain',effectType:'Terrain',duration:5,onFieldStart(field,source){this.add('-fieldstart','move: Solar Terrain','[of] '+source);},onFieldEnd(){this.add('-fieldend','move: Solar Terrain');},onFieldResidualOrder:27,onBasePowerPriority:6,onBasePower(bp,source,target,move){if(move.type==='Steel')return this.chainModify([5325,4096]);},onModifySpe(spe,p){if(p.hasType('Steel'))return this.chainModify(1.5);}},
 lunarterrain:{name:'Lunar Terrain',effectType:'Terrain',duration:5,onFieldStart(field,source){this.add('-fieldstart','move: Lunar Terrain','[of] '+source);},onFieldEnd(){this.add('-fieldend','move: Lunar Terrain');},onFieldResidualOrder:27,onBasePowerPriority:6,onBasePower(bp,source,target,move){if(move.type==='Ghost')return this.chainModify([5325,4096]);},onResidualOrder:5,onResidual(p){if(live(p)&&p.hasType('Ghost'))this.heal(p.baseMaxhp/16,p,p);}}};
}
// Battle-only form variants retain their family identity and never receive a separate unlock or trainer.
export const lateBattleStates=new Set(['Wishiwashi-School','Minior-Meteor','Eiscue-Noice','Palafin-Hero','Terapagos-Terastal']);
const groups=[
 ['Wishiwashi','Wishiwashi-School'],['Minior','Minior-Meteor'],['Eiscue','Eiscue-Noice'],['Palafin','Palafin-Hero'],['Terapagos','Terapagos-Terastal'],
 ['Mimikyu','Mimikyu-Busted'],['Cramorant','Cramorant-Gulping','Cramorant-Gorging'],['Morpeko','Morpeko-Hangry']
];
export function finishLateForms(Dex,Pokedex,Items,customMegas,id,newEntries=[]){
 const installed=new Map(customMegas.map(m=>[m.base,m]));
 for(const forms of groups){
  const root=forms[0],entry=installed.get(root);if(!entry)continue;
  const primary=Pokedex[id(entry.name)],stone=Items[id(entry.stone)];if(!primary||!stone)continue;
  const map={};
  for(const form of forms){
   const name=form+'-Mega',key=id(name),base=Dex.species.get(form);if(!base.exists)continue;
   if(!Pokedex[key]){Pokedex[key]={...primary,name,baseSpecies:root,forme:form===root?'Mega':form.slice(root.length+1)+'-Mega',battleOnly:root,changesFrom:entry.name,otherFormes:undefined,formeOrder:undefined};}
   if(form!==root){Pokedex[key].baseSpecies=root;Pokedex[key].forme=form.slice(root.length+1)+'-Mega';Pokedex[key].battleOnly=root;Pokedex[key].changesFrom=entry.name;delete Pokedex[id(form)];}
   map[form]=name;
  }
  stone.megaStone=map;stone.megaEvolves=root;
  stone.onTakeItem=function(item,pokemon,source){return ![pokemon,source].some(p=>p&&p.species?.num===primary.num);};
 }
 const silvally=installed.get('Silvally');
 if(silvally){
  const stone=Items[id(silvally.stone)];
  for(const [i,t] of arenaSilvallyTypes.entries()){const name=silvallyStoneFor(t);Items[id(name)]={...stone,name,num:-5200-i,desc:'Mega Evolves Silvally with '+t+' Memory typing. Memory applies only after Mega Evolution.',megaStone:stone.megaStone,megaEvolves:'Silvally',onTakeItem(item,pokemon,source){return ![pokemon,source].some(p=>p&&p.species?.num===773);}};}
 }
 // Every newly shared stone must preserve the distinct regular starting forms.
 const newlyAdded=new Set(newEntries.map(row=>row[0]));
 for(const [stone,rows] of Object.entries(Object.groupBy(customMegas,m=>m.stone))){
  if(rows.length<2||!rows.some(m=>newlyAdded.has(m.base))||groups.some(g=>g.includes(rows[0].base)))continue;
  const item=Items[id(stone)];if(!item)continue;
  // The simulator only honors the exact starting-form Mega Stone key for
  // Gen 9+ Mega targets; otherwise it falls back to the species family.
  // These are new Arena Megas, not Gen 6/7 historical forms.
  for(const m of rows){const mega=Pokedex[id(m.name)];if(mega)mega.gen=9;}
  item.megaStone=Object.fromEntries(rows.map(m=>[m.base,m.name]));
  item.megaEvolves=Dex.species.get(rows[0].base).baseSpecies;
  item.onTakeItem=function(item,pokemon,source){return ![pokemon,source].some(p=>p&&p.species?.num===Dex.species.get(rows[0].base).num);};
 }
}
