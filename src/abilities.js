function resolveMitosis(battle,holder,source,move){
 const pending=holder?.mitosisPending;
 if(!pending||pending.source!==source||pending.move.id!==move?.id)return;
 delete holder.mitosisPending;
 if(holder.mitosisUsed||!holder.hp||!holder.isActive||holder.hp*2>holder.maxhp||holder.volatiles.substitute||!holder.hasAbility('mitosis'))return;
 if(holder.addVolatile('substitute',holder,battle.dex.abilities.get('mitosis'))){holder.mitosisUsed=true;battle.add('-activate',holder,'ability: Mitosis');}
}
function revealLookout(battle,holder,foe){
 if(battle.effectState.revealed.some(r=>r.foe===foe))return;
 const moves=foe.moveSlots.map(slot=>battle.dex.moves.get(slot.id)).filter(m=>m.category!=='Status'&&m.exists);
 const power=m=>m.ohko?150:m.basePower||80;
 moves.sort((a,b)=>power(b)-power(a));
 if(moves.length){battle.effectState.revealed.push({foe,move:moves[0].id});battle.add('-activate',holder,'ability: Lookout',moves[0].name,'[of] '+foe);}
}
// Source: Kanto Layout 09 and approved ability clarifications.
// Spearhead's exact move list is provisional pending playtest approval.
export const spearheadMoves=new Set(['peck','drillpeck','pluck','beakblast','drillrun','horndrill','furyattack','furycutter','aerialace','powertrip','smartstrike'].filter(m=>!['furycutter','aerialace','powertrip','smartstrike'].includes(m)));
const boneMoves=new Set(['boneclub','bonemerang','bonerush','shadowbone','gravebone']);
const disruption=new Set(['flinch','confusion','attract','taunt','encore','torment','disable','healblock','throatchop','yawn']);
// Single-target moves only, independent of the number of occupied opposing slots.
const tripleTargets=new Set(['normal','adjacentFoe','any','randomNormal']);
export const tripleThreatEligible=move=>!!move&&move.category!=='Status'&&tripleTargets.has(move.target)&&!move.multihit&&!move.ohko;
const descriptions={
 triplethreat:'Single-target damaging moves strike three times, each hit dealing 40% of normal damage. Existing multihit moves are unaffected.',
 spearhead:'Beak- and drill-based moves always land critical hits.',
 dreadpattern:'Lowers opposing Attack on entry; opposing Attack cannot be raised above neutral.',
 ironcurl:'Using a contact move raises Defense by one stage after the attack, once per turn.',
 deadhost:'Immune to major status and specified move disruption.',
 ambush:'Attacks deal 50% more damage to targets at full HP.',
 fourarmed:'Eligible single-target damaging moves strike twice; the second hit deals 25% damage.',
 neurotoxin:'Poisoning an opponent lowers its Speed by two stages.'
};
// Psychic first resolves equal type-effectiveness scores in favor of STAB.
export const collectiveMindTypes=['Psychic','Normal','Fire','Water','Electric','Grass','Ice','Fighting','Poison','Ground','Flying','Bug','Rock','Ghost','Dragon','Dark','Steel','Fairy'];
export function collectiveMindType(dex,target){
 let best='Psychic',score=-Infinity;
 for(const type of collectiveMindTypes){
  if(!dex.getImmunity(type,target))continue;
  const effectiveness=dex.getEffectiveness(type,target);
  if(effectiveness>score){best=type;score=effectiveness;}
 }
 return best;
}
export const rollingForceMoves=new Set(['rollout','iceball','rapidspin','icespinner','gyroball','steelroller','steamroller','flamewheel','spinout','mortalspin']);
function shareHealersBond(battle,holder,amount){
 if(!holder?.hp||!holder.isActive||!holder.hasAbility('healersbond'))return;
 const heal=Math.floor(amount/2);if(heal<=0)return;
 for(const ally of holder.adjacentAllies())if(ally.hp&&ally.hp<ally.maxhp)battle.heal(heal,ally,holder,battle.dex.abilities.get('healersbond'));
}
export function makeCustomAbilities(Dex){
 const parental=Dex.data.Abilities.parentalbond;
 const ordinaryZen=Dex.data.Abilities.zenmode;
 const ordinaryStance=Dex.data.Abilities.stancechange;
 const megaZen=p=>['darmanitanmega','darmanitanzenmega','darmanitangalarmega','darmanitangalarzenmega'].includes(p.species.id);
 return {
 scavenger:{name:'Scavenger',num:-1027,gen:9,desc:'Restores 25% maximum HP whenever another Pokemon faints while active.',shortDesc:'Heals 25% HP when another Pokemon faints.',flags:{},onAnyFaint(target){const holder=this.effectState.target;if(holder&&holder!==target&&holder.hp&&holder.isActive&&holder.hp<holder.maxhp){this.add('-activate',holder,'ability: Scavenger');this.heal(holder.baseMaxhp/4,holder,holder,this.effect);}}},
 shardscatter:{name:'Shard Scatter',num:-1028,gen:9,desc:'Physical attacks that strike this Pokemon scatter one layer of Spikes on the opposing side.',shortDesc:'Physical hits scatter Spikes on the opposing side.',flags:{},onDamagingHit(damage,target,source,move){if(damage>0&&source&&source!==target&&!source.isAlly(target)&&move.category==='Physical'){if(source.side.addSideCondition('spikes',target,this.effect))this.add('-activate',target,'ability: Shard Scatter');}}},
 patronage:{name:'Patronage',num:-1029,gen:9,desc:'When voluntarily switching out, the replacement heals 25% maximum HP after entry hazards.',shortDesc:'Voluntary switch heals replacement by 25% after hazards.',flags:{},onBeforeSwitchOut(pokemon){pokemon.patronageVoluntary=true;},onSwitchOut(pokemon){if(pokemon.hp&&pokemon.patronageVoluntary)pokemon.side.addSlotCondition(pokemon.position,'patronageheal',pokemon,this.effect);delete pokemon.patronageVoluntary;},onStart(pokemon){delete pokemon.patronageVoluntary;}},
 toxicrunoff:{name:'Toxic Runoff',num:-1030,gen:9,desc:'Opposing poisoned Pokemon lose an additional 1/16 maximum HP each turn.',shortDesc:'Poisoned foes lose 1/16 additional HP each turn.',flags:{},onResidualOrder:28,onResidual(holder){if(!holder.hp)return;for(const foe of this.getAllActive())if(foe.hp&&!foe.isAlly(holder)&&['psn','tox'].includes(foe.status)){if(this.damage(foe.baseMaxhp/16,foe,holder,this.effect))this.add('-activate',holder,'ability: Toxic Runoff');}}},
 healersbond:{name:"Healer's Bond",num:-1026,gen:9,desc:'When this Pokemon restores its own HP through a move it used, its active ally heals for half the actual HP restored. Includes its own Wish and draining attacks; excludes passive, item and other-Pokemon healing.',shortDesc:'Self-healing moves heal the active ally for half the HP restored.',flags:{},onHeal(amount,target,source,effect){
  if(effect?.id==='drain'||(effect?.effectType==='Move'&&source===target&&effect.id!=='wish'&&effect.id!=='leechseed'))shareHealersBond(this,target,amount);
 }},
 whiplash:{name:'Whiplash',num:-1025,gen:9,desc:'Boosts damaging moves originally flagged as contact by 20% and removes their contact flag.',shortDesc:'Contact attacks gain 20% power and do not make contact.',flags:{},onModifyMovePriority:1,onModifyMove(move){if(move.category!=='Status'&&move.flags?.contact){move.whiplashContact=true;move.flags={...move.flags};delete move.flags.contact;}},onBasePowerPriority:23,onBasePower(bp,pokemon,target,move){if(move.whiplashContact)return this.chainModify([4915,4096]);}},
 stancechange:{inherit:true,onModifyMovePriority:1,onModifyMove(move,attacker,defender){
  if(!attacker.transformed&&['aegislashmega','aegislashblademega'].includes(attacker.species.id)){
   if(move.category==='Status'&&move.id!=='kingsshield')return;
   const next=move.id==='kingsshield'?'Aegislash-Mega':'Aegislash-Blade-Mega';
   if(attacker.species.name!==next)attacker.formeChange(next);
   return;
  }
  return ordinaryStance.onModifyMove.call(this,move,attacker,defender);
 }},
 zenmode:{inherit:true,onResidualOrder:29,onResidual(pokemon){
  if(megaZen(pokemon)&&!pokemon.transformed){
   const standard=pokemon.species.id.includes('galar')?'Darmanitan-Galar':'Darmanitan';
   const target=standard+(pokemon.hp*2<=pokemon.maxhp?'-Zen-Mega':'-Mega');
   if(pokemon.hp>0&&pokemon.species.name!==target)pokemon.formeChange(target,this.effect,false);
   return;
  }
  return ordinaryZen.onResidual.call(this,pokemon);
 },onEnd(pokemon){
  // Mega Evolving out of ordinary Zen Mode must not revert the newly evolved species.
  if(megaZen(pokemon)){delete pokemon.volatiles.zenmode;return;}
  return ordinaryZen.onEnd.call(this,pokemon);
 }},
 lookout:{name:'Lookout',num:-1008,gen:9,desc:'Reveals each active foe’s highest-power damaging move on entry and each new foe’s strongest damaging move as it enters. Damage from those moves is reduced by 50% until Watchog switches out. Watchog also deals 30% more damage with ordinary damaging attacks against revealed opponents.',shortDesc:'Reveals foes’ strongest moves, halves their damage, and boosts attacks against revealed foes by 30%.',flags:{breakable:1},
 onStart(pokemon){this.effectState.revealed=[];for(const foe of pokemon.adjacentFoes())revealLookout(this,pokemon,foe);},
 onAnySwitchIn(){const holder=this.effectState.target;if(holder?.isActive&&this.effectState.revealed)for(const foe of holder.adjacentFoes())revealLookout(this,holder,foe);},
 onUpdate(){const holder=this.effectState.target;if(holder?.isActive&&this.effectState.revealed)for(const foe of holder.adjacentFoes())revealLookout(this,holder,foe);},
 onSourceModifyDamage(damage,source,target,move){if(move.category!=='Status'&&this.effectState.revealed?.some(r=>r.foe===source&&r.move===move.id))return this.chainModify(.5);},
 onModifyDamage(damage,source,target,move){if(move.category!=='Status'&&this.effectState.revealed?.some(r=>r.foe===target))return this.chainModify(1.3);}},

 overexertion:{name:'Overexertion',num:-1009,gen:9,desc:'Increases Attack by 50% while below half maximum HP.',shortDesc:'1.5x Attack below half HP.',flags:{},onModifyAtk(atk,pokemon){if(pokemon.hp*2<pokemon.maxhp)return this.chainModify(1.5);}},
 stargaze:{name:'Stargaze',num:-1011,gen:9,desc:'All delayed damaging moves resolve one turn earlier.',shortDesc:'Delayed damaging moves resolve one turn earlier.',flags:{}},
 mitosis:{name:'Mitosis',num:-1012,gen:9,desc:'Once per battle, after surviving a damaging move at or below half HP, creates a free Substitute if none exists.',shortDesc:'Once per battle, creates a free Substitute after surviving a damaging move at half HP or less.',flags:{},
  onDamagingHit(damage,target,source,move){if(damage>0&&source!==target&&move?.category!=='Status'&&!target.mitosisUsed)target.mitosisPending={source,move};},
  onAfterMoveSecondary(target,source,move){resolveMitosis(this,target,source,move);},
  onAnyAfterMove(source,target,move){const holder=this.effectState.target;resolveMitosis(this,holder,source,move);}
 },
 falter:{name:'Falter',num:-1010,gen:9,desc:'Reduces Attack and Special Attack by 25% while at or below half maximum HP.',shortDesc:'0.75x Attack and Special Attack at or below half HP.',flags:{},onModifyAtk(atk,pokemon){if(pokemon.hp*2<=pokemon.maxhp)return this.chainModify(.75);},onModifySpA(spa,pokemon){if(pokemon.hp*2<=pokemon.maxhp)return this.chainModify(.75);}},
 temporalbastion:{name:'Temporal Bastion',num:-1003,gen:9,desc:'Takes 25% less damage from attacks that hit before it acts that turn.',shortDesc:'Reduces damage before acting by 25%.',flags:{breakable:1},onSourceModifyDamage(damage,source,target,move){if(move.category!=='Status'&&!source.isAlly(target)&&this.queue.willMove(target))return this.chainModify(.75);}},
 timefracture:{name:'Time Fracture',num:-1004,gen:9,desc:'Damaging Dragon-type moves lower the target’s Speed by one stage.',shortDesc:'Dragon attacks lower target Speed.',flags:{},onModifyMove(move){if(move.type==='Dragon'&&move.category!=='Status'){const secondaries=move.secondaries?[...move.secondaries]:move.secondary?[move.secondary]:[];secondaries.push({chance:100,boosts:{spe:-1}});move.secondaries=secondaries;delete move.secondary;}}},
 unboundreach:{name:'Unbound Reach',num:-1005,gen:9,desc:'Single-target moves bypass redirection and Substitute, but not protection moves.',shortDesc:'Single-target moves ignore redirection and Substitute.',flags:{},onModifyMovePriority:1,onModifyMove(move){if(['normal','adjacentFoe','any','randomNormal','adjacentAlly','adjacentAllyOrSelf'].includes(move.target)){move.tracksTarget=move.target!=='randomNormal';move.flags={...move.flags,bypasssub:1};}}},
 entropy:{name:'Entropy',num:-1006,gen:9,desc:'Opponents that damage this Pokémon with attacks lose 1/16 of their maximum HP, even without contact.',shortDesc:'Damaging attacks against it cost the foe 1/16 HP.',flags:{},onDamagingHitOrder:1,onDamagingHit(damage,target,source,move){if(damage>0&&source!==target&&!source.isAlly(target)&&move.category!=='Status')this.damage(Math.max(1,Math.floor(source.baseMaxhp/16)),source,target,this.effect);}},
 riftbreak:{name:'Rift Break',num:-1007,gen:9,desc:'Damaging Ghost-type moves remove opposing Reflect, Light Screen and Aurora Veil after damage.',shortDesc:'Ghost attacks break opposing screens after damage.',flags:{},onModifyMove(move){if(move.type!=='Ghost'||move.category==='Status')return;const secondaries=move.secondaries?[...move.secondaries]:move.secondary?[move.secondary]:[];secondaries.push({chance:100,onHit(target,source){if(!target.isAlly(source))for(const screen of ['reflect','lightscreen','auroraveil'])target.side.removeSideCondition(screen);}});move.secondaries=secondaries;delete move.secondary;}},

 lunarveil:{name:'Lunar Veil',num:-1001,gen:9,desc:'Establishes Safeguard on its side for three turns upon entering battle or Mega Evolution.',shortDesc:'Sets Safeguard for three turns.',flags:{},onStart(pokemon){if(!pokemon.side.getSideCondition('safeguard'))pokemon.side.addSideCondition('safeguard',pokemon);if(pokemon.side.sideConditions.safeguard)pokemon.side.sideConditions.safeguard.duration=3;}},
 heartwater:{name:'Heartwater',num:-1002,gen:9,desc:'Successfully using a Water-type move heals active allies by 1/8 of their maximum HP; does not heal the user.',shortDesc:'Successful Water moves restore 1/8 of active allies’ HP.',flags:{},onAfterMove(pokemon,target,move){if(move?.type!=='Water'||pokemon.moveThisTurnResult===false||pokemon.moveThisTurnResult===null||pokemon.moveThisTurnResult===undefined)return;for(const ally of pokemon.adjacentAllies())if(!ally.fainted&&ally.hp<ally.maxhp){this.heal(Math.max(1,Math.floor(ally.maxhp/8)),ally,pokemon,this.effect);}}},

 verdantmantle:{name:'Verdant Mantle',num:-160,gen:9,desc:'Sets Grassy Terrain upon entry or Mega Evolution and increases Defense by 50% during Grassy Terrain.',shortDesc:'Grassy Surge plus Grassy Pelt.',flags:{breakable:1},onStart(pokemon){this.field.setTerrain('grassyterrain');},onModifyDef(def,pokemon){if(this.field.isTerrain('grassyterrain'))return this.chainModify(1.5);}},
 overclock:{name:'Overclock',num:-161,gen:9,desc:'The first damaging move used after entering battle gains +1 priority. Activates once per entry.',shortDesc:'First damaging move each entry gains +1 priority.',flags:{},onStart(){this.effectState.used=false;},onModifyPriority(priority,pokemon,target,move){if(!this.effectState.used&&move?.category!=='Status')return priority+1;},onAfterMove(pokemon,target,move){if(move?.category!=='Status'&&!this.effectState.used){this.effectState.used=true;this.add('-activate',pokemon,'ability: Overclock');}}},
 grassypelt:{name:'Grassy Pelt',num:179,gen:6,desc:'In Grassy Terrain, this Pokemon’s Defense is multiplied by 1.5.',shortDesc:'Defense is multiplied by 1.5 in Grassy Terrain.',flags:{breakable:1},onModifyDef(def,pokemon){if(this.field.isTerrain('grassyterrain'))return this.chainModify(1.5);}},
 precisionstrike:{...Dex.data.Abilities.sniper,name:'Precision Strike',num:-159,gen:9,desc:'Raises critical-hit ratio by one stage and increases critical-hit damage to 2.25x.',shortDesc:'Sniper plus one critical-hit stage.',onModifyCritRatio(ratio){return ratio+1;}},
 solarbloom:{...Dex.data.Abilities.flowergift,name:'Solar Bloom',num:-157,gen:9,desc:'Sets sunlight upon entry or Mega Evolution; in sunlight, boosts its and its allies’ Attack and Special Defense by 50%.',shortDesc:'Drought plus Flower Gift.',onStart(pokemon){this.field.setWeather('sunnyday');},onWeatherChange(){}},
 echo:{...parental,name:'Echo',num:-158,gen:9,desc:'Damaging sound moves strike twice; the second hit deals 25% damage. Secondary effects are checked independently.',shortDesc:'Sound attacks hit twice, second hit 25% damage.',onPrepareHit(source,target,move){if(move.category==='Status'||!move.flags?.sound||move.multihit||move.flags.noparentalbond||move.flags.charge||move.flags.futuremove||move.ohko||move.isZ||move.isMax)return;move.multihit=2;move.multihitType='parentalbond';}},
 royalorders:{name:'Royal Orders',num:-154,gen:9,desc:'Attack Order, Defend Order and Heal Order gain +1 priority.',shortDesc:'Order moves gain +1 priority.',flags:{},onModifyPriority(priority,pokemon,target,move){if(['attackorder','defendorder','healorder'].includes(move?.id))return priority+1;}},
 lastbreath:{name:'Last Breath',num:-155,gen:9,desc:'Establishes Tailwind for four turns when the user faints.',shortDesc:'Sets Tailwind on fainting.',flags:{},onFaint(pokemon){if(pokemon.side.addSideCondition('tailwind',pokemon)){this.add('-activate',pokemon,'ability: Last Breath');}}},
 perfectluck:{name:'Perfect Luck',num:-156,gen:9,desc:'Increases critical-hit ratio by two stages.',shortDesc:'Critical-hit ratio is raised two stages.',flags:{},onModifyCritRatio(critRatio){return critRatio+2;}},
 flowergift:{...Dex.data.Abilities.flowergift,onWeatherChange(pokemon){if(pokemon.species.id==='cherrimmega'||pokemon.baseSpecies.id==='cherrimmega')return;return Dex.data.Abilities.flowergift.onWeatherChange.call(this,pokemon);}},
 livingcontinent:{name:'Living Continent',num:-149,gen:9,desc:'Restores 1/16 maximum HP to itself and grounded allies at the end of each turn.',shortDesc:'Heals itself and grounded allies by 1/16 HP each turn.',flags:{},onResidualOrder:28,onResidual(pokemon){if(!pokemon.hp)return;for(const p of pokemon.side.active)if(p?.hp&&(p===pokemon||p.isGrounded())&&p.hp<p.maxhp)this.heal(p.baseMaxhp/16,p,pokemon);}},
 fightingspirit:{name:'Fighting Spirit',num:-150,gen:9,desc:'When an opponent lowers a stat, raises the higher offensive stat by one stage; if tied, raises both.',shortDesc:'Opposing stat drops raise the higher offensive stat; ties raise both.',flags:{},onAfterEachBoost(boost,target,source){if(!source||target.isAlly(source)||!Object.values(boost).some(v=>v<0))return;const atk=target.getStat('atk'),spa=target.getStat('spa');this.boost(atk===spa?{atk:1,spa:1}:atk>spa?{atk:1}:{spa:1},target,target,null,false,true);}},
 xrayvision:{name:'X-Ray Vision',num:-151,gen:9,desc:'Ignores opposing positive Defense, Special Defense and evasion stages when attacking. Does not bypass protection.',shortDesc:'Ignores positive defensive and evasion stages of attack targets.',flags:{},onAnyModifyBoost(boosts,pokemon){const user=this.effectState.target;if(user===this.activePokemon&&pokemon===this.activeTarget&&pokemon.side!==user.side)for(const k of ['def','spd','evasion'])if(boosts[k]>0)boosts[k]=0;}},
 headlong:{name:'Headlong',num:-152,gen:9,desc:'Damaging recoil moves gain +1 priority. Recoil still applies.',shortDesc:'Damaging recoil moves have +1 priority.',flags:{},onModifyPriority(priority,pokemon,target,move){if(move?.category!=='Status'&&move?.recoil)return priority+1;}},
 bulwark:{name:'Bulwark',num:-153,gen:9,desc:'At full HP, incoming super-effective attacks deal neutral damage.',shortDesc:'At full HP, super-effective attacks become neutral.',flags:{breakable:1},onEffectiveness(typeMod,target,type,move){if(target?.hp===target?.maxhp&&move.category!=='Status'&&typeMod>0&&this.dex.getEffectiveness(move.type,target)>0)return 0;}},
 bottomlessstomach:{
  name:'Bottomless Stomach',num:-133,gen:9,desc:'Restores 25% maximum HP after successfully damaging an opponent with a biting or draining move, in addition to normal recovery.',shortDesc:'Biting or draining attacks that damage a foe heal 25% max HP.',flags:{},
  onSourceDamagingHit(damage,target,source,move){if(damage>0&&target.side!==source.side&&(move.flags?.bite||move.drain)&&move.category!=='Status')this.effectState.fed=true;},
  onAfterMove(source){if(this.effectState.fed&&source.hp){this.add('-activate',source,'ability: Bottomless Stomach');this.heal(source.baseMaxhp/4,source,source);}this.effectState.fed=false;}
 },
 sandsong:{
  name:'Sand Song',num:-134,gen:9,desc:'Sound-based moves become Ground-type without changing their base power.',shortDesc:'Sound moves become Ground-type.',flags:{},
  onModifyType(move){if(move.flags?.sound)move.type='Ground';}
 },
 solarcycle:{
  name:'Solar Cycle',num:-136,gen:9,desc:'Starts in Blazing Sun; swaps Attack and Defense at the end of each turn. Resets on switch-in.',shortDesc:'Alternates 155/105 and 105/155 Attack/Defense each turn.',flags:{failroleplay:1,noreceiver:1,noentrain:1,notrace:1,failskillswap:1},
  onStart(pokemon){this.effectState.setting=false;for(const stat of ['atk','def'])pokemon.storedStats[stat]=this.statModify(pokemon.species.baseStats,pokemon.set,stat);this.add('-activate',pokemon,'ability: Solar Cycle','Blazing Sun');},
  onResidualOrder:29,onResidual(pokemon){if(!pokemon.hp)return;this.effectState.setting=!this.effectState.setting;const base=pokemon.species.baseStats,stats={...base,atk:this.effectState.setting?base.def:base.atk,def:this.effectState.setting?base.atk:base.def};for(const stat of ['atk','def'])pokemon.storedStats[stat]=this.statModify(stats,pokemon.set,stat);this.add('-activate',pokemon,'ability: Solar Cycle',this.effectState.setting?'Setting Sun':'Blazing Sun');}
 },
 tremorsense:{
  name:'Tremor Sense',num:-137,gen:9,desc:'Moves used against grounded targets never miss, even during Dig.',shortDesc:'Attacks on grounded targets never miss, including Dig.',flags:{},
  onAnyAccuracy(accuracy,target,source,move){if(move&&source===this.effectState.target&&target.isGrounded())return true;return accuracy;},
  onAnyInvulnerabilityPriority:1,onAnyInvulnerability(target,source,move){if(move&&source===this.effectState.target&&target.volatiles?.dig&&target.isGrounded())return 0;}
 },
 holdfast:{
  name:'Holdfast',num:-138,gen:9,desc:'Cannot be forcibly switched out. At full HP, takes 25% less attack damage.',shortDesc:'Cannot be phazed; 0.75x damage at full HP.',flags:{breakable:1},
  onDragOutPriority:1,onDragOut(pokemon){this.add('-activate',pokemon,'ability: Holdfast');return null;},
  onSourceModifyDamage(damage,source,target,move){if(move.category!=='Status'&&target.hp>=target.maxhp)return this.chainModify(.75);}
 },
 ancienthunter:{
  name:'Ancient Hunter',num:-139,gen:9,desc:'Damaging an opponent that has not yet moved this turn lowers its Speed by one stage.',shortDesc:'Damaging foes before their move lowers Speed.',flags:{},
  onSourceDamagingHit(damage,target,source,move){if(damage>0&&target.hp&&target.side!==source.side&&this.queue.willMove(target))this.boost({spe:-1},target,source);}
 },
 weatherlock:{
  name:'Weatherlock',num:-140,gen:9,desc:'On entry, if no weather is active, sets weather by the original sixth team member’s first eligible type: Fire/Grass sun, Water/Electric rain, Ice snow, Rock/Ground/Steel sand, otherwise rain. Changes type with weather and blocks opposing ability weather changes.',shortDesc:'Sets weather from sixth team slot; changes type; blocks opposing weather abilities.',flags:{failroleplay:1,noreceiver:1,noentrain:1,notrace:1,failskillswap:1},
  onStart(pokemon){if(!this.field.weather){const slot=pokemon.side.team?.[5],types=slot?this.dex.species.get(slot.species||slot.name).types||[]:[],map={Fire:'sunnyday',Grass:'sunnyday',Water:'raindance',Electric:'raindance',Ice:'snowscape',Rock:'sandstorm',Ground:'sandstorm',Steel:'sandstorm'};this.field.setWeather(types.map(t=>map[t]).find(Boolean)||'raindance',pokemon);}this.singleEvent('WeatherChange',this.effect,this.effectState,pokemon);},
  onWeatherChange(pokemon){if(!pokemon.isActive||pokemon.transformed)return;const type=({sunnyday:'Fire',desolateland:'Fire',raindance:'Water',primordialsea:'Water',hail:'Ice',snowscape:'Ice',sandstorm:'Rock'})[pokemon.effectiveWeather()]||'Normal';if(!pokemon.hasType(type)&&pokemon.setType(type))this.add('-start',pokemon,'typechange',type,'[from] ability: Weatherlock');},
  onAnySetWeather(target,source,weather){const holder=this.effectState.target;if(!source||source.side===holder.side||!this.field.weather||this.field.weather===weather.id)return;const weatherAbilities={drought:'sunnyday',orichalcumpulse:'sunnyday',drizzle:'raindance',sandstream:'sandstorm',sandspit:'sandstorm',snowwarning:'snowscape',desolateland:'desolateland',primordialsea:'primordialsea',deltastream:'deltastream',stormfront:'raindance'};if(this.activePokemon===source&&this.activeMove?.weather===weather.id)return;if(weatherAbilities[source.getAbility().id]===weather.id||source.getAbility().id==='snowwarning'&&weather.id==='hail'){this.add('-activate',holder,'ability: Weatherlock');return false;}}
 },
 dnashift:{name:'DNA Shift',num:-147,gen:9,desc:'May change Forme instead of using a move. The new Forme retains HP, status and stat stages.',shortDesc:'Change Mega Forme instead of using a move.',flags:{failroleplay:1,noreceiver:1,noentrain:1,notrace:1,failskillswap:1,cantsuppress:1},
  onStart(pokemon){if(!Object.values(dnaForms).includes(pokemon.species.name)||pokemon.transformed)return;for(const key of Object.keys(dnaForms)){if(!pokemon.moveSlots.some(s=>s.id===key)){const move=this.dex.moves.get(key);pokemon.moveSlots.push({move:move.name,id:key,pp:1,maxpp:1,target:'self',disabled:false,used:false});}}},
  onDisableMove(pokemon){if(!Object.values(dnaForms).includes(pokemon.species.name)||pokemon.transformed)return;for(const s of pokemon.moveSlots){if(!dnaForms[s.id])continue;s.pp=1;if(dnaForms[s.id]===pokemon.species.name)pokemon.disableMove(s.id);}}
 },
 mesmerize:{name:'Mesmerize',num:-143,gen:9,desc:'Damaging Psychic-type moves lower the target’s Special Defense by one stage.',shortDesc:'Psychic attacks lower target Sp. Def.',flags:{},onSourceDamagingHit(damage,target,source,move){if(damage>0&&target.hp&&target.side!==source.side&&move.type==='Psychic')this.boost({spd:-1},target,source);}},
 soulmate:{name:'Soulmate',num:-144,gen:9,desc:'Continuously redirects opposing single-target moves aimed at an active ally to the user, including powder moves. Spread moves and effects that ignore redirection are unaffected.',shortDesc:'Redirects opposing single-target moves aimed at allies, including powder moves.',flags:{},onFoeRedirectTargetPriority:1,onFoeRedirectTarget(target,source,source2,move){const holder=this.effectState.target;if(!holder.hp||!holder.isActive||holder.isSkyDropped()||target===holder||target.side!==holder.side||source.side===holder.side||move.tracksTarget||move.smartTarget||source.hasAbility?.('stalwart')||source.hasAbility?.('propellertail')||!['normal','adjacentFoe','any','randomNormal'].includes(move.target)||!this.validTarget(holder,source,move.target))return;this.add('-activate',holder,'ability: Soulmate');return holder;}},
 permafrost:{name:'Permafrost',num:-145,gen:9,desc:'Immune to burns; Fire-type attacks deal neutral damage instead of super-effective damage.',shortDesc:'Burn immunity; Fire attacks are neutral.',flags:{breakable:1},onSetStatus(status,target){if(status.id==='brn'){this.add('-immune',target,'[from] ability: Permafrost');return false;}},onUpdate(pokemon){if(pokemon.status==='brn')pokemon.cureStatus();},onEffectiveness(typeMod,target,type,move){if(move.type==='Fire'&&typeMod>0)return 0;}},
 perfectalloy:{name:'Perfect Alloy',num:-146,gen:9,desc:'Takes 25% less damage from attacks while all stat stages are neutral.',shortDesc:'25% damage reduction while all stat stages are neutral.',flags:{breakable:1},onSourceModifyDamage(damage,source,target,move){if(move.category!=='Status'&&Object.values(target.boosts).every(n=>n===0))return this.chainModify(.75);}},
 chromatophore:{
  name:'Chromatophore',num:-141,gen:9,desc:'Once per turn, changes to a type that resists the first incoming damaging move before damage is dealt. Fixed type order, never chooses immunity.',shortDesc:'Once per turn, changes type to resist an incoming attack.',flags:{breakable:1},
  onTryHitPriority:-1,onTryHit(target,source,move){if(!source||source===target||move.category==='Status'||this.effectState.usedTurn===this.turn)return;this.effectState.usedTurn=this.turn;const types=['Normal','Fire','Water','Electric','Grass','Ice','Fighting','Poison','Ground','Flying','Psychic','Bug','Rock','Ghost','Dragon','Dark','Steel','Fairy'];const type=types.find(t=>this.dex.getImmunity(move.type,[t])&&this.dex.getEffectiveness(move.type,[t])<0);if(type&&!target.hasType(type)&&target.setType(type))this.add('-start',target,'typechange',type,'[from] ability: Chromatophore');}
 },
 verdantbounty:{
  name:'Verdant Bounty',num:-142,gen:9,desc:'Restores 12.5% of maximum HP at the end of each turn.',shortDesc:'Heals 1/8 maximum HP each turn.',flags:{},
  onResidualOrder:28,onResidual(pokemon){if(pokemon.hp<pokemon.maxhp)this.heal(pokemon.baseMaxhp/8,pokemon,pokemon);}
 },
 lunarphase:{
  name:'Lunar Phase',num:-135,gen:9,desc:'Starts in Full Moon (145 Sp. Atk, 105 Sp. Def); alternates with New Moon (105 Sp. Atk, 145 Sp. Def) at the end of each turn. Resets upon switching in.',shortDesc:'Alternates Full Moon and New Moon each turn.',flags:{failroleplay:1,noreceiver:1,noentrain:1,notrace:1,failskillswap:1},
  onStart(pokemon){this.effectState.newMoon=false;for(const stat of ['spa','spd'])pokemon.storedStats[stat]=this.statModify(pokemon.species.baseStats,pokemon.set,stat);this.add('-activate',pokemon,'ability: Lunar Phase','Full Moon');},
  onResidualOrder:29,onResidual(pokemon){if(!pokemon.hp)return;this.effectState.newMoon=!this.effectState.newMoon;const stats={...pokemon.species.baseStats,spa:this.effectState.newMoon?pokemon.species.baseStats.spd:pokemon.species.baseStats.spa,spd:this.effectState.newMoon?pokemon.species.baseStats.spa:pokemon.species.baseStats.spd};for(const stat of ['spa','spd'])pokemon.storedStats[stat]=this.statModify(stats,pokemon.set,stat);this.add('-activate',pokemon,'ability: Lunar Phase',this.effectState.newMoon?'New Moon':'Full Moon');}
 },
 positivecharge:{
  name:'Positive Charge',num:-130,gen:9,desc:'Increases the power of damaging moves used by itself and allies by 30%.',shortDesc:'Own and allies’ damaging moves have 1.3x power.',flags:{},
  onBasePowerPriority:22,onBasePower(bp,attacker,defender,move){if(move.category!=='Status')return this.chainModify([5325,4096]);},
  onAllyBasePowerPriority:22,onAllyBasePower(bp,attacker,defender,move){if(attacker!==this.effectState.target&&move.category!=='Status')return this.chainModify([5325,4096]);}
 },
 negativecharge:{
  name:'Negative Charge',num:-131,gen:9,desc:'Reduces damage received from damaging moves by itself and its allies by 25%.',shortDesc:'Own and allies’ incoming attack damage is reduced by 25%.',flags:{breakable:1},
  onAnyModifyDamage(damage,source,target,move){if(move.category!=='Status'&&(target===this.effectState.target||target.isAlly(this.effectState.target)))return this.chainModify(0.75);}
 },
 dancemaster:{
  name:'Dance Master',num:-132,gen:9,desc:'Increases the priority of dance moves by one stage.',shortDesc:'Dance moves gain +1 priority.',flags:{},
  onModifyPriority(priority,pokemon,target,move){if(move?.flags?.dance)return priority+1;}
 },
 straightaway:{
  name:'Straightaway',num:-123,gen:9,desc:'Repeating a damaging move on the next turn grants +1 priority. Cannot activate on consecutive turns.',shortDesc:'Repeated damaging moves gain +1 priority every other turn.',flags:{},
  onStart(){this.effectState.lastMove='';this.effectState.lastTurn=-100;this.effectState.boostTurn=-100;},
  onModifyPriority(priority,pokemon,target,move){if(move?.category!=='Status'&&move?.id===this.effectState.lastMove&&this.effectState.lastTurn===this.turn-1&&this.effectState.boostTurn!==this.turn-1)return priority+1;},
  onAfterMove(pokemon,target,move){if(move.category!=='Status'&&move.id===this.effectState.lastMove&&this.effectState.lastTurn===this.turn-1&&this.effectState.boostTurn!==this.turn-1){this.effectState.boostTurn=this.turn;this.add('-activate',pokemon,'ability: Straightaway');}this.effectState.lastMove=move.category==='Status'?'':move.id;this.effectState.lastTurn=this.turn;}
 },
 bloodsucker:{
  name:'Bloodsucker',num:-124,gen:9,desc:'HP-draining attacks gain +1 priority, deal 50% more damage and restore 100% of damage dealt.',shortDesc:'Draining attacks: +1 priority, 1.5x power, 100% drain.',flags:{},
  onModifyMove(move){if(move.drain&&move.category!=='Status')move.drain=[1,1];},
  onModifyPriority(priority,pokemon,target,move){if(move?.drain&&move.category!=='Status')return priority+1;},
  onBasePowerPriority:23,onBasePower(bp,pokemon,target,move){if(move.drain&&move.category!=='Status')return this.chainModify(1.5);}
 },
 toxicdust:{
  name:'Toxic Dust',num:-125,gen:9,desc:'Powder moves that successfully affect foes lower their Special Attack by one stage. Rage Powder applies once per redirected foe per turn.',shortDesc:'Successful powder moves lower foe Sp. Atk by 1.',flags:{},
  onAfterMove(pokemon,target,move){if(!move.flags?.powder||move.id==='ragepowder'||pokemon.moveThisTurnResult!==true)return;for(const foe of move.hitTargets||[target])if(foe?.hp&&foe.side!==pokemon.side){this.add('-activate',pokemon,'ability: Toxic Dust');this.boost({spa:-1},foe,pokemon);}}
 },
 rainrhythm:{
  name:'Rain Rhythm',num:-126,gen:9,desc:'In rain, heals 1/8 maximum HP each turn and increases Speed by 50%.',shortDesc:'Rain heals 1/8 HP each turn and grants 1.5x Speed.',flags:{},
  onModifySpe(spe,pokemon){if(['raindance','primordialsea'].includes(pokemon.effectiveWeather()))return this.chainModify(1.5);},
  onResidualOrder:28,onResidual(pokemon){if(['raindance','primordialsea'].includes(pokemon.effectiveWeather()))this.heal(pokemon.baseMaxhp/8,pokemon,pokemon);}
 },
 galefan:{
  name:'Gale Fan',num:-127,gen:9,desc:'Increases the priority of wind moves by one stage.',shortDesc:'Wind moves gain +1 priority.',flags:{},
  onModifyPriority(priority,pokemon,target,move){if(move?.flags?.wind)return priority+1;}
 },
 stormfront:{
  name:'Storm Front',num:-128,gen:9,desc:'Summons rain for five turns on entry and the first time HP falls below half per switch-in.',shortDesc:'Sets rain on entry and once when HP falls below half.',flags:{},
  onStart(pokemon){this.effectState.used=false;this.effectState.wasAbove=pokemon.hp>=pokemon.maxhp/2;if(this.field.weather==='raindance'){this.field.weatherState.duration=5;this.add('-weather','RainDance','[from] ability: Storm Front','[of] '+pokemon);}else this.field.setWeather('raindance');},
  onUpdate(pokemon){const above=pokemon.hp>=pokemon.maxhp/2;if(!this.effectState.used&&this.effectState.wasAbove&&!above&&pokemon.hp){this.effectState.used=true;this.add('-activate',pokemon,'ability: Storm Front');if(this.field.weather==='raindance'){this.field.weatherState.duration=5;this.add('-weather','RainDance','[from] ability: Storm Front','[of] '+pokemon);}else this.field.setWeather('raindance');}this.effectState.wasAbove=above;}
 },
 startle:{
  name:'Startle',num:-129,gen:9,desc:'Lowers the Special Attack of opposing Pokémon by one stage upon entering battle.',shortDesc:'Lowers adjacent foes’ Sp. Atk by 1 on entry.',flags:{},
  onStart(pokemon){const foes=pokemon.adjacentFoes();if(foes.length)this.add('-ability',pokemon,'Startle','boost');for(const foe of foes){if(foe.volatiles.substitute)this.add('-immune',foe);else this.boost({spa:-1},foe,pokemon);}}
 },
 volcanic:{
  name:'Volcanic',num:-121,gen:9,desc:'After successfully using a damaging Fire-type move, removes all entry hazards from both sides.',shortDesc:'Successful damaging Fire moves clear all entry hazards.',flags:{},
  onAfterMove(pokemon,target,move){
   if(move.type!=='Fire'||move.category==='Status'||pokemon.moveThisTurnResult!==true)return;
   let activated=false;
   for(const side of this.sides)for(const hazard of ['stealthrock','spikes','toxicspikes','stickyweb','steelsurge'])if(side.removeSideCondition(hazard)){if(!activated){this.add('-activate',pokemon,'ability: Volcanic');activated=true;}this.add('-sideend',side,this.dex.conditions.get(hazard).name,'[from] ability: Volcanic','[of] '+pokemon);}
  }
 },
 purifyingwater:{
  name:'Purifying Water',num:-122,gen:9,desc:'After successfully using a Water-type move, cures its own major status conditions.',shortDesc:'Successful Water moves cure its own status.',flags:{},
  onAfterMove(pokemon,target,move){if(move.type==='Water'&&pokemon.moveThisTurnResult===true&&pokemon.status){this.add('-activate',pokemon,'ability: Purifying Water');pokemon.cureStatus();}}
 },
 fermentation:{
  name:'Fermentation',num:-117,gen:9,desc:'Restores 1/8 of maximum HP at the end of each turn.',shortDesc:'Heals 1/8 maximum HP each turn.',flags:{},
  onResidualOrder:28,onResidual(pokemon){if(pokemon.hp<pokemon.maxhp){this.heal(pokemon.baseMaxhp/8,pokemon,pokemon);}}
 },
 reefgrowth:{
  name:'Reef Growth',num:-118,gen:9,desc:'Restores 20% of maximum HP at the end of each turn in which its HP did not decrease.',shortDesc:'Heals 20% if no HP was lost this turn.',flags:{},
  onStart(){this.effectState.lostHP=false;},
  onDamagePriority:-100,onDamage(damage){if(damage>0)this.effectState.lostHP=true;},
  onResidualOrder:28,onResidual(pokemon){if(!this.effectState.lostHP&&pokemon.hp<pokemon.maxhp)this.heal(pokemon.baseMaxhp/5,pokemon,pokemon);this.effectState.lostHP=false;}
 },
 specialdelivery:{
  name:'Special Delivery',num:-119,gen:9,desc:'Present becomes an Ice-type move with 150 base power and 100% accuracy that never heals its target.',shortDesc:'Present: Ice, 150 BP, 100% accuracy; never heals.',flags:{},
  onModifyType(move){if(move.id==='present')move.type='Ice';},
  onModifyMovePriority:-10,onModifyMove(move,pokemon){if(move.id!=='present')return;move.type='Ice';move.basePower=150;move.accuracy=100;delete move.heal;delete move.infiltrates;this.add('-activate',pokemon,'ability: Special Delivery');}
 },
 rollingforce:{
  name:'Rolling Force',num:-120,gen:9,desc:'Boosts the power of rolling and spinning moves by 30%.',shortDesc:'Rolling and spinning moves have 1.3x power.',flags:{},
  onBasePower(basePower,pokemon,target,move){if(rollingForceMoves.has(move.id))return this.chainModify(1.3);}
 },
 collectivemind:{
  name:'Collective Mind',num:-115,gen:9,
  desc:'Hidden Power has 100 base power and adopts the type most effective against its actual target, preferring Psychic on ties.',
  shortDesc:'Hidden Power: 100 BP, best type against the target.',flags:{},
  onModifyTypePriority:-2,
  onModifyType(move,pokemon,target){
   if(!move.id.startsWith('hiddenpower')||!target)return;
   move.type=collectiveMindType(this.dex,target);
   this.add('-activate',pokemon,'ability: Collective Mind');
  },
  onBasePowerPriority:23,
  onBasePower(basePower,pokemon,target,move){
   if(move.id.startsWith('hiddenpower')&&basePower>0)return this.chainModify(100/basePower);
  },
 },
 inflatable:{
  name:'Inflatable',num:-116,gen:9,
  desc:'The first time this Pokémon is hit by a damaging attack after entry, its Defense rises by two stages.',
  shortDesc:'First damaging hit after entry raises Defense by 2.',flags:{breakable:1},
  onStart(){this.effectState.used=false;},
  onDamagingHit(damage,target,source,move){
   if(this.effectState.used||damage<=0||!target.hp||!source||source===target||move.category==='Status')return;
   this.effectState.used=true;
   this.add('-activate',target,'ability: Inflatable');
   this.boost({def:2},target,target);
  },
 },
 petrifiedwood:{
  name:'Petrified Wood',num:-114,gen:9,
  desc:'Halves damage received from Fire- and Water-type moves. Reduces damage received from super-effective moves by 25%.',
  shortDesc:'Halves Fire and Water damage; takes 25% less super-effective damage.',
  flags:{breakable:1},
  onSourceModifyDamage(damage,source,target,move){
   if(move.category==='Status')return;
   const elemental=['Fire','Water'].includes(move.type),superEffective=target.getMoveHitData(move).typeMod>0;
   if(elemental||superEffective){
    this.add('-activate',target,'ability: Petrified Wood');
    return this.chainModify((elemental?0.5:1)*(superEffective?0.75:1));
   }
  },
 },
 premonition:{
  name:'Premonition',num:-113,gen:9,
  desc:'Halves damage from the first damaging hit after entering battle or Mega Evolving, regardless of HP.',
  shortDesc:'Halves the first damaging hit each time it enters battle.',
  flags:{breakable:1},
  onDamage(damage,target,source,effect){
   if(this.effectState.used||damage<=0||!source||source===target||effect.effectType!=='Move'||effect.category==='Status')return;
   this.effectState.used=true;
   this.add('-activate',target,'ability: Premonition');
   return this.modify(damage,0.5);
  },
 },
 facsimile:{
  name:'Facsimile',num:-112,gen:9,
  desc:'On entry or Mega Evolution, transforms into an opposing Pokémon with 20 extra base points in each non-HP stat.',
  shortDesc:'Transforms into a foe with +20 to each non-HP base stat.',
  flags:{failroleplay:1,noreceiver:1,noentrain:1,notrace:1,failskillswap:1},
  onStart(pokemon){
   // Mega Evolution has already restored Ditto's species. Drop the stale
   // Transform state if it entered with Imposter before Mega Evolving.
   if(pokemon.transformed&&pokemon.species.id==='dittomega'){
    pokemon.transformed=false;
    pokemon.moveSlots=pokemon.baseMoveSlots.slice();
   }
   const foes=pokemon.side.foe.active;
   const opposite=foes[foes.length-1-pokemon.position];
   const target=opposite?.hp?opposite:foes.find(foe=>foe?.hp);
   if(!target||!pokemon.transformInto(target,this.dex.abilities.get('Facsimile')))return;
   const baseStats=target.species.baseStats;
   for(const stat of Object.keys(pokemon.storedStats)){
    const raised={...baseStats,[stat]:baseStats[stat]+20};
    pokemon.storedStats[stat]+=this.statModify(raised,target.set,stat)-this.statModify(baseStats,target.set,stat);
   }
   pokemon.updateSpeed();
  },
 },
 heavyweight:{name:'Heavyweight',num:-111,gen:9,desc:'Increases the power of punching moves by 50%.',shortDesc:'Punching moves have 1.5× power.',flags:{},onBasePowerPriority:23,onBasePower(basePower,pokemon,target,move){if(move.flags?.punch)return this.chainModify(1.5);}},
 bonemastery:{name:'Bone Mastery',num:-110,gen:9,desc:'Doubles the power of bone-based moves.',shortDesc:'Doubles the power of bone-based moves.',flags:{},onBasePower(basePower,pokemon,target,move){if(boneMoves.has(move.id))return this.chainModify(2);}},
 // Official Champions ability, added locally until the pinned Dex includes it.
 ...(Dex.abilities.get('Special Order').exists?{}:{specialorder:{name:'Special Order',num:-108,gen:9,desc:'Raises Special Attack by 1 stage when this Pokémon enters battle.',shortDesc:'Raises Special Attack by 1 stage on entry.',flags:{},onStart(pokemon){this.boost({spa:1},pokemon,pokemon);}}}),
 spearhead:{name:'Spearhead',num:-101,desc:descriptions.spearhead,shortDesc:descriptions.spearhead,flags:{},onModifyMove(move){if(spearheadMoves.has(move.id))move.willCrit=true;}},
 dreadpattern:{name:'Dread Pattern',num:-102,desc:descriptions.dreadpattern,shortDesc:descriptions.dreadpattern,flags:{},onStart(pokemon){this.add('-ability',pokemon,'Dread Pattern');for(const foe of pokemon.adjacentFoes())if(!foe.volatiles.substitute)this.boost({atk:-1},foe,pokemon);},onFoeTryBoost(boost,target){if(boost.atk>0){const cap=Math.max(0,-target.boosts.atk);if(boost.atk>cap){boost.atk=cap;this.add('-activate',this.effectState.target,'ability: Dread Pattern');}}}},
 ironcurl:{name:'Iron Curl',num:-103,desc:descriptions.ironcurl,shortDesc:descriptions.ironcurl,flags:{},onAfterMoveSecondarySelf(pokemon,target,move){if(!move.flags?.contact||move.category==='Status'||this.effectState.lastTurn===this.turn)return;this.effectState.lastTurn=this.turn;this.add('-activate',pokemon,'ability: Iron Curl');this.boost({def:1},pokemon,pokemon);}},
 deadhost:{name:'Dead Host',num:-104,desc:descriptions.deadhost,shortDesc:descriptions.deadhost,flags:{breakable:1},onSetStatus(status,target){if(status.id){this.add('-immune',target,'[from] ability: Dead Host');return false;}},onTryAddVolatile(status,target){if(disruption.has(status.id)){this.add('-block',target,'ability: Dead Host');return null;}},onUpdate(pokemon){if(pokemon.status){this.add('-activate',pokemon,'ability: Dead Host');pokemon.cureStatus();}for(const v of disruption)if(pokemon.volatiles[v])pokemon.removeVolatile(v);}},
 ambush:{name:'Ambush',num:-105,desc:descriptions.ambush,shortDesc:descriptions.ambush,flags:{},onModifyDamage(damage,source,target,move){if(target.hp===target.maxhp){this.add('-activate',source,'ability: Ambush');return this.chainModify(1.5);}}},
 triplethreat:{name:'Triple Threat',num:-109,desc:descriptions.triplethreat,shortDesc:descriptions.triplethreat,flags:{},
  onModifyMovePriority:-1,
  onModifyMove(move,pokemon){
   if(!tripleThreatEligible(move))return;
   move.multihit=3;
   move.tripleThreat=true;
   // Fixed-damage attacks bypass the ordinary final damage modifier.
   if(move.damageCallback){
    const original=move.damageCallback;
    move.damageCallback=function(...args){const value=original.apply(this,args);return typeof value==='number'&&value>0?Math.max(1,Math.floor(value*.4)):value;};
   }else if(typeof move.damage==='number')move.damage=Math.max(1,Math.floor(move.damage*.4));
   else if(move.damage==='level'){delete move.damage;move.damageCallback=p=>Math.max(1,Math.floor(p.level*.4));}
   this.add('-activate',pokemon,'ability: Triple Threat');
  },
  onModifyDamage(damage,source,target,move){if(move.tripleThreat)return this.chainModify([1638,4096]);}
 },
 fourarmed:{...parental,name:'Four-Armed',num:-106,desc:descriptions.fourarmed,shortDesc:descriptions.fourarmed},
 neurotoxin:{name:'Neurotoxin',num:-107,desc:descriptions.neurotoxin,shortDesc:descriptions.neurotoxin,flags:{},onSourceAfterSetStatus(status,target,source){if(source&&target!==source&&!target.isAlly(source)&&['psn','tox'].includes(status.id)){this.add('-activate',source,'ability: Neurotoxin');this.boost({spe:-2},target,source);}}}
 };
}
export const dnaForms=Object.freeze({dnashiftnormal:'Deoxys-Mega',dnashiftattack:'Deoxys-Attack-Mega',dnashiftdefense:'Deoxys-Defense-Mega',dnashiftspeed:'Deoxys-Speed-Mega'});
export function makeCustomMoves(Dex){
 const delayedDamageMoves=Object.entries(Dex.data.Moves).filter(([key,move])=>move.category!=='Status'&&typeof move.onTry==='function'&&(move.flags?.futuremove||['futuresight','doomdesire'].includes(key)));
 const present=Dex.data.Moves.present;
 const relicSong=Dex.data.Moves.relicsong;
 const wish=Dex.data.Moves.wish;
 const rage=Dex.data.Moves.ragepowder.condition;
 const raw=Dex.data.Moves.imprison;
 const original=raw.condition;
 return {
 ...Object.fromEntries(Object.entries(dnaForms).map(([key,target],i)=>[key,{name:'DNA Shift: '+['Normal','Attack','Defense','Speed'][i],num:-210-i,gen:9,type:'Psychic',category:'Status',basePower:0,accuracy:true,pp:1,noPPBoosts:true,priority:0,flags:{nosketch:1,failcopycat:1,failmimic:1,failinstruct:1,failencore:1},target:'self',desc:'Change to '+target+' instead of attacking. Does not consume a learned move slot.',shortDesc:'Change Mega Deoxys Forme.',onTry(source){if(!source.hasAbility('dnashift')||source.transformed||!Object.values(dnaForms).includes(source.species.name)||source.species.name===target)return false;},onHit(pokemon){if(pokemon.formeChange(target,this.dex.abilities.get('dnashift'),true)){this.add('-activate',pokemon,'ability: DNA Shift',target);return true;}return false;}}])),
 wish:{inherit:true,condition:{...wish.condition,onEnd(target){
  const own=target&&this.effectState.source===target,previous=target?.hp||0;
  wish.condition.onEnd.call(this,target);
  if(own&&target.hp>previous)shareHealersBond(this,target,target.hp-previous);
 }}},
 relicsong:{inherit:true,onAfterMoveSecondarySelf(pokemon,target,move){
  if(!pokemon.transformed&&['meloettamega','meloettapirouettemega'].includes(pokemon.species.id)){
   const next=pokemon.species.id==='meloettamega'?'Meloetta-Pirouette-Mega':'Meloetta-Mega';
   if(pokemon.formeChange(next,this.effect,false,'0','[msg]'))pokemon.setAbility(this.dex.species.get(next).abilities[0],pokemon,this.effect);
   return;
  }
  return relicSong.onAfterMoveSecondarySelf.call(this,pokemon,target,move);
 }},
 ...Object.fromEntries(delayedDamageMoves.map(([key,move])=>[key,{inherit:true,onTry(source,target){
  const before=target?.side.slotConditions[target.position]?.futuremove;
  const result=move.onTry.call(this,source,target);
  const after=target?.side.slotConditions[target.position]?.futuremove;
  if(!before&&after&&source.hasAbility('stargaze')&&typeof after.endingTurn==='number'){after.endingTurn--;this.add('-activate',source,'ability: Stargaze');}
  return result;
 }}])),
 ragepowder:{inherit:true,condition:{...rage,onFoeRedirectTarget(target,source,source2,move){
  const user=this.effectState.target,result=rage.onFoeRedirectTarget.call(this,target,source,source2,move);
  if(result===user&&target!==user&&source.side!==user.side&&user.hasAbility('toxicdust')){
   if(this.effectState.toxicTurn!==this.turn){this.effectState.toxicTurn=this.turn;this.effectState.toxicFoes=[];}
   if(!this.effectState.toxicFoes.includes(source)){this.effectState.toxicFoes.push(source);this.add('-activate',user,'ability: Toxic Dust');this.boost({spa:-1},source,user);}
  }
  return result;
 }}},
 present:{inherit:true,onModifyMove(move,pokemon,target){if(pokemon.hasAbility('specialdelivery')){move.type='Ice';move.basePower=150;move.accuracy=100;delete move.heal;delete move.infiltrates;return;}return present.onModifyMove.call(this,move,pokemon,target);}},
 gravebone:{name:'Gravebone',num:-201,gen:9,type:'Ghost',category:'Physical',basePower:80,accuracy:100,pp:10,priority:0,flags:{protect:1,mirror:1,metronome:1},target:'normal',desc:'Deals damage with no secondary effect.',shortDesc:'No additional effect.'},
 imprison:{inherit:true,condition:{...original,onFoeDisableMove(pokemon){if(pokemon.hasAbility('deadhost'))return;return original.onFoeDisableMove.call(this,pokemon);},onFoeBeforeMove(attacker,defender,move){if(attacker.hasAbility('deadhost'))return;return original.onFoeBeforeMove.call(this,attacker,defender,move);}}}};
}
