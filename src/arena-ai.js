import {RandomPlayerAI} from '@pkmn/sim';
import {collectiveMindType,rollingForceMoves} from './abilities.js';
import {id,occupiesMegaSlot,primalTarget} from './roster.js';
import {movesFirst,tacticalScore,estimatedFraction,choosePair,guardMove,spreadMove,allySpread,setupMove,redirectMove,instructableAttack} from './tactics.js';
import {strategicMoveScore,hazardCost,trickRoomEdge} from './strategy.js';
import {alivePokemon,availableSwitches,canAISwitch,megaSuffix,requestedTargets,moveChoice,switchChoices,leadChoice} from './doubles.js';
import {palaceTurnChoice} from './palace.js';
import {publicBattleView} from './ai-public-state.js';
import {hitChance,conditionalPower,attackBlocked,finishValue,usefulSwitch} from './ai-combat.js';
const recovery=new Set(['recover','roost','softboiled','slackoff','shoreup','synthesis','moonlight','morningsun','healorder','milkdrink','strengthsap','rest']);
const setup=new Set(['filletaway','bellydrum','dragondance','swordsdance','nastyplot','quiverdance','calmmind','cosmicpower','bulkup','coil','shellsmash','agility','rockpolish','irondefense','amnesia','curse','growth','tailglow','workup']);
const hazards=new Set(['stealthrock','spikes','toxicspikes','stickyweb']);
const statusMoves=new Set(['lovelykiss','sing','darkvoid','toxic','willowisp','thunderwave','spore','sleeppowder','hypnosis','stunspore','glare','yawn']);
const hpFraction=p=>{const [a,b]=String(p?.condition||'100/100').split(' ')[0].split('/').map(Number);return b>0?a/b:0;};
const fainted=p=>!p||String(p.condition).includes('fnt')||hpFraction(p)<=0;
const damageCategory=m=>m.category==='Physical'||m.category==='Special';
const randomPick=(arr,rng)=>arr[Math.min(arr.length-1,Math.floor(rng()*arr.length))];
function effectiveness(dex,move,types){
 if(!types?.length||!move?.type)return 1;
 try{if(!dex.getImmunity(move.type,types))return 0;return Math.pow(2,dex.getEffectiveness(move.type,types));}catch{return 1;}
}
function movePower(m){
 if(m.basePower)return m.basePower;
 if(['grassknot','lowkick','gyroball','electroball','heavyslam','heatcrash','eruption','waterspout','foulplay','bodypress','storedpower','powertrip','seismictoss','nightshade','superfang','naturesmadness','ruination'].includes(m.id))return 75;
 return 0;
}
const immunities={levitate:['Ground'],eartheater:['Ground'],voltabsorb:['Electric'],lightningrod:['Electric'],motordrive:['Electric'],waterabsorb:['Water'],stormdrain:['Water'],dryskin:['Water'],flashfire:['Fire'],wellbakedbody:['Fire'],sapsipper:['Grass']};
const stage=n=>n>=0?(2+n)/2:2/(2-n);
export function abilityFactor(move,form,foe,context={}){
 const attack=id(context.ability||''),defense=id(foe.ability||''),type=move.type;
 let f=1;
 if(!['moldbreaker','teravolt','turboblaze'].includes(attack)&&!move.ignoreAbility){
  if(immunities[defense]?.includes(type)||defense==='soundproof'&&move.flags?.sound||defense==='bulletproof'&&move.flags?.bullet||defense==='wonderguard'&&context.typeFactor<=1)return 0;
  if(defense==='thickfat'&&['Fire','Ice'].includes(type)||defense==='purifyingsalt'&&type==='Ghost'||defense==='waterbubble'&&type==='Fire')f*=.5;
 }
 if(attack==='adaptability'&&form.types.includes(type))f*=4/3;
 if(attack==='rollingforce'&&rollingForceMoves.has(move.id))f*=1.3;
 if(attack==='megalauncher'&&move.flags?.pulse)f*=1.5;
 if(attack==='sniper'&&context.focusEnergy)f*=1.625;
 if(context.dynamicAware&&attack==='solarpower'&&move.category==='Special'&&['sunnyday','desolateland'].includes(context.weather))f*=1.5;
 if(['hugepower','purepower'].includes(attack)&&move.category==='Physical')f*=2;
 if(attack==='strongjaw'&&move.flags?.bite)f*=1.5;
 if(attack==='grapplingmaster'&&move.flags?.contact&&(foe.bound||foe.octolocked||foe.visiblyTrapped))f*=1.3;
 if(attack==='ironfist'&&move.flags?.punch)f*=1.2;
 if(attack==='toughclaws'&&move.flags?.contact)f*=1.3;
 if(attack==='technician'&&(context.effectivePower??move.basePower)>0&&(context.effectivePower??move.basePower)<=60)f*=1.5;
 if(attack==='hustle'&&move.category==='Physical')f*=1.5;
 if(attack==='waterbubble'&&type==='Water')f*=2;
 if(attack==='steelworker'&&type==='Steel')f*=1.5;
 if(attack==='tintedlens'&&context.typeFactor<1)f*=2;
 if(attack==='ambush'&&foe.hp>=.999)f*=1.5;
 if(attack==='triplethreat'&&['Physical','Special'].includes(move.category)&&['normal','adjacentFoe','any','randomNormal'].includes(move.target)&&!move.multihit&&!move.ohko)f*=1.2;
 if(attack==='fourarmed'&&!move.multihit&&!move.flags?.charge&&!move.flags?.noparentalbond)f*=1.25;
 if(attack==='electromorphosis'&&context.charged&&type==='Electric')f*=2;
 if(attack==='thermalshock'&&context.thermalNextType===type&&['Electric','Ice'].includes(type))f*=1.3;
 if(attack==='rockhead'&&move.recoil)f*=1/.88;
 if(attack==='guts'&&context.status&&move.category==='Physical')f*=1.5;
 if(context.status==='brn'&&move.category==='Physical'&&attack!=='guts'&&move.id!=='facade')f*=.5;
 if(['raindance','primordialsea'].includes(context.weather)){if(type==='Water')f*=1.5;if(type==='Fire')f*=context.weather==='primordialsea'?0:.5;}
 if(['sunnyday','desolateland'].includes(context.weather)){if(type==='Fire')f*=1.5;if(type==='Water')f*=context.weather==='desolateland'?0:.5;}
 if(context.terrain==='solarterrain'&&type==='Steel')f*=1.3;
 if(context.terrain==='electricterrain'&&type==='Electric'&&context.grounded)f*=1.3;
 if(context.terrain==='grassyterrain'&&type==='Grass'&&context.grounded)f*=1.3;
 if(context.terrain==='psychicterrain'&&type==='Psychic'&&context.grounded)f*=1.3;
 if(context.terrain==='psychicterrain'&&move.priority>0&&foe.grounded)return 0;
 if(context.terrain==='mistyterrain'&&type==='Dragon'&&foe.grounded)f*=.5;
 const physical=move.category==='Physical';
 const atkStage=move.id==='bodypress'?context.boosts?.def:move.id==='foulplay'?foe.boosts?.atk:context.boosts?.[physical?'atk':'spa'];
 const defenseStat=physical||['psyshock','psystrike','secretsword'].includes(move.id)?'def':'spd';
 f*=stage(defense==='unaware'?0:atkStage||0)/stage(attack==='unaware'?0:foe.boosts?.[defenseStat]||0);
 const item=id(context.item||'');
 if(item==='lifeorb')f*=1.3;
 if(item==='choiceband'&&physical&&move.id!=='bodypress'||item==='choicespecs'&&!physical)f*=1.5;
 if(id(foe.item||'')==='assaultvest'&&defenseStat==='spd')f/=1.5;
 if(defenseStat==='def'&&(foe.conditions?.reflect||foe.conditions?.auroraveil)||defenseStat==='spd'&&(foe.conditions?.lightscreen||foe.conditions?.auroraveil))f*=context.doubles?2/3:.5;
 if(defense==='fluffy'&&move.flags?.contact)f*=.5;
 if(defense==='fluffy'&&type==='Fire')f*=2;
 if(['multiscale','shadowshield'].includes(defense)&&foe.hp>=.999)f*=.5;
 if(defense==='filter'||defense==='solidrock'||defense==='prismarmor')if(context.typeFactor>1)f*=.75;
 return f;
}
// Predict only the same type and power that the battle engine actually uses.
export function dynamicAttack(dex,move,foe,ctx={}){
 if(!ctx.dynamicAware)return move;
 const ability=id(ctx.ability||'');
 if(ability==='specialdelivery'&&move.id==='present')return {...move,type:'Ice',basePower:150,accuracy:100};
 if(ability==='collectivemind'&&move.id.startsWith('hiddenpower')&&foe.types?.length)return {...move,type:collectiveMindType(dex,foe.types),basePower:100};
 if(ability==='solarpower'&&move.id==='weatherball'){
  const type={sunnyday:'Fire',desolateland:'Fire',raindance:'Water',primordialsea:'Water',sandstorm:'Rock',hail:'Ice',snow:'Ice',snowscape:'Ice'}[ctx.weather];
  if(type)return {...move,type,basePower:100};
 }
 return move;
}
function offense(dex,original,form,foe,context={}){
 let m=dynamicAttack(dex,original,foe,context);const ability=id(context.ability||''),item=dex.items.get(context.item||'');
 if(m.id==='photongeyser'){const a=(context.stats?.atk??(form.baseStats.atk*2+68))*stage(context.boosts?.atk||0),s=(context.stats?.spa??(form.baseStats.spa*2+68))*stage(context.boosts?.spa||0);m={...m,category:a>s?'Physical':'Special'};}
 const convert={aerilate:'Flying',pixilate:'Fairy',refrigerate:'Ice',galvanize:'Electric'};
 const converted=m.type==='Normal'&&convert[ability]&&!['weatherball','terrainpulse'].includes(m.id);
 if(converted)m={...m,type:convert[ability]};
 if(m.id==='judgment'&&item.onPlate)m={...m,type:item.onPlate};
 if(m.id==='multiattack'&&item.onMemory)m={...m,type:item.onMemory};
 if(attackBlocked(m,foe,context))return 0;
 if(m.id==='weatherball'&&context.weather){const type={sunnyday:'Fire',desolateland:'Fire',raindance:'Water',primordialsea:'Water',sandstorm:'Rock',hail:'Ice',snow:'Ice',snowscape:'Ice'}[context.weather];if(type)m={...m,type,basePower:100};}
 if(m.id==='terrainpulse'&&context.grounded&&context.terrain){const type={electricterrain:'Electric',grassyterrain:'Grass',psychicterrain:'Psychic',mistyterrain:'Fairy'}[context.terrain];if(type)m={...m,type};}
 let factor=effectiveness(dex,m,foe.types);
 if(!factor&&['scrappy','mindseye'].includes(ability)&&['Normal','Fighting'].includes(m.type)&&foe.types?.includes('Ghost'))factor=effectiveness(dex,m,foe.types.filter(t=>t!=='Ghost'));
 if(!factor)return 0;
 const physical=m.category==='Physical',atkKey=m.id==='bodypress'?'def':physical?'atk':'spa',defKey=physical||['psyshock','psystrike','secretsword'].includes(m.id)?'def':'spd';
 const maxHP=Math.max(1,(foe.baseStats?.hp||85)*2+204);
 if(['seismictoss','nightshade'].includes(m.id))return 100/maxHP/.0035*hitChance(m,form,foe,context)*Number(abilityFactor(m,form,foe,{...context,typeFactor:factor})>0);
 if(['superfang','naturesmadness','ruination'].includes(m.id))return (foe.hp??1)*.5/.0035*hitChance(m,form,foe,context)*Number(abilityFactor(m,form,foe,{...context,typeFactor:factor})>0);
 let power=conditionalPower(m,form,foe,context)||movePower(m);
 if(!power)return 0;
 if(converted)power*=1.2;
 if(m.multihit)power*=Array.isArray(m.multihit)?ability==='skilllink'?m.multihit[1]:3:Number(m.multihit);
 if(m.id==='populationbomb')power=20*(ability==='skilllink'?10:Math.min(10,Array.from({length:10},(_,i)=>hitChance(m,form,foe,context)**i).reduce((a,b)=>a+b,0)));
 if((context.lunarField||context.terrain==='lunarterrain')&&m.type==='Ghost')power*=1.3;
 const attack=m.id==='foulplay'?(foe.baseStats?.atk||85)*2+68:context.stats?.[atkKey]||((form.baseStats[atkKey]||80)*2+68);
 const defense=((foe.baseStats?.[defKey]||85)*2+68)*(defKey==='def'&&['snow','snowscape'].includes(context.weather)&&foe.types?.includes('Ice')?1.5:1);
 let value=(42*power*attack/Math.max(40,defense)/50+2)*.925/maxHP/.0035*hitChance(m,form,foe,context)*(form.types.includes(m.type)?1.5:1)*factor;
 if(m.flags?.charge&&id(context.item||'')!=='powerherb'&&!(['solarbeam','solarblade'].includes(m.id)&&['sunnyday','desolateland'].includes(context.weather))&&!(m.id==='electroshot'&&['raindance','primordialsea'].includes(context.weather))||m.flags?.recharge)value*=.55;
 return value*abilityFactor(m,form,foe,{...context,typeFactor:factor,effectivePower:conditionalPower(m,form,foe,context)||m.basePower});
}
// Counterattacks depend on expected incoming damage, not listed base power.
export function counterattackScore(dex,move,form,foe,ctx={}){
 const m=move.id,cat=m==='counter'?'Physical':'Special';
 if(m==='destinybond')return ctx.hp<=.35&&ctx.incoming>=ctx.hp*.8&&!ctx.destinyBondLast?155:-80;
 if(!['counter','mirrorcoat'].includes(m))return null;
 if(!effectiveness(dex,move,foe.types)||foe.status==='slp'||foe.status==='frz'||foe.substitute)return -180;
 const known=(foe.moves||[]).filter(damageCategory),last=foe.lastMoveCategory;
 const inferred=(foe.baseStats?.atk||85)>=(foe.baseStats?.spa||85)?'Physical':'Special';
 const likelihood=last===cat?.88:last==='Physical'||last==='Special'?.24:known.length?(.25+.55*known.filter(x=>x.category===cat).length/known.length):cat===inferred?.68:.32;
 const incoming=Math.min(ctx.hp||1,ctx.incoming||.15);
 if((ctx.incoming||0)>=(ctx.hp||1)*1.12)return 12*likelihood;
 const hpRatio=((form.baseStats.hp||85)*2+204)/((foe.baseStats?.hp||85)*2+204);
 const payoff=Math.min(foe.hp||1,incoming*hpRatio*2);
 return 22+likelihood*(65+payoff*240)*(last==='Status'?.45:1)*(ctx.doubles?.85:1);
}
// Trial support scoring. Uses public typing, species, status and visible volatiles.
export function supportTrialScore(move,form,foe,ctx={}){
 if(move.id==='powersplit'&&['shuckle','shucklemega'].includes(form.id)){
  if(foe.powerSplit||foe.substitute||['goodasgold','magicbounce'].includes(id(foe.ability||''))||foe.status==='slp'||foe.status==='frz')return -130;
  const threat=Math.max(foe.baseStats?.atk||0,foe.baseStats?.spa||0);
  return threat>=100?115+Math.min(45,(threat-100)*.7):threat>=75?80:25;
 }
 if(move.id==='protect'&&id(ctx.ability)==='reefgrowth'){
  if(ctx.protectLast)return -130;
  if(ctx.hp>.93)return -30;
  return 55+Math.min(55,(1-ctx.hp)*85)+(ctx.residualBenefit?35:0);
 }
 return null;
}
// Estimate the expected payoff of a successful contact block using revealed attacks only,
// or a discounted physical-attacker inference when the opponent has not revealed a damaging move.
export function counterstanceGuardScore(dex,move,form,foe,ctx={}){
 if(id(ctx.ability)!=='counterstance'||!guardMove(move)||ctx.difficulty==='easy')return null;
 const hp=ctx.hp??1,inc=ctx.incoming??.25,boost=ctx.boosts?.atk||0;
 if(ctx.protectLast||hp<.22||boost>=4||foe.status==='slp'||foe.status==='frz'||id(foe.ability||'')==='unseenfist')return -120;
 if(!ctx.doubles&&(ctx.bestDamage||0)>=(foe.hp??1)*.95)return -85;
 const known=(foe.moves||[]).filter(damageCategory),last=known.find(m=>id(m.id||m.name)===id(foe.lastMove||''));
 const locked=foe.itemKnown&&['choiceband','choicespecs','choicescarf'].includes(id(foe.item||''))&&last;
 const self={types:form.types,baseStats:form.baseStats,hp,ability:ctx.ability,boosts:ctx.boosts,item:ctx.item,grounded:ctx.grounded};
 const blockable=m=>m.flags?.contact&&m.flags?.protect&&!['feint','hyperspacefury','hyperspacehole'].includes(m.id)&&id(foe.item||'')!=='protectivepads'&&id(foe.ability||'')!=='longreach';
 const possible=locked?[last]:known;
 const values=possible.map(m=>({m,v:Math.max(0,offense(dex,m,foe,self,{ability:foe.ability,item:foe.item,hp:foe.hp,status:foe.status,boosts:foe.boosts,weather:ctx.weather,terrain:ctx.terrain}))}));
 const strongest=Math.max(0,...values.map(x=>x.v)),contactThreat=Math.max(0,...values.filter(x=>blockable(x.m)).map(x=>x.v));
 const likelihood=possible.length?(strongest>0?contactThreat/strongest*(last&&blockable(last)?1:.75):0):((foe.baseStats?.atk||0)>(foe.baseStats?.spa||0)+15?.60:.15);
 if(likelihood<.20)return -75;
 const payoff=move.id==='obstruct'?165:120;
 return 25+likelihood*(payoff-boost*24)+Math.min(45,inc*55)-(ctx.doubles?15:0)-(hp<.45?35:0);
}
export function scoreMove(dex,move,form,foe,context={}){
 // Fake Out and First Impression work only on the user's first active turn.
 if(['fakeout','firstimpression'].includes(move.id)&&context.activeTurns>1)return -1000;
 const hp=context.hp??1,foeHP=foe.hp??1,hard=context.difficulty==='hard';
 const guard=counterstanceGuardScore(dex,move,form,foe,context);if(guard!==null)return guard;
 if(move.id.startsWith('dnashift')){
  const target=({dnashiftnormal:'Deoxys-Mega',dnashiftattack:'Deoxys-Attack-Mega',dnashiftdefense:'Deoxys-Defense-Mega',dnashiftspeed:'Deoxys-Speed-Mega'})[move.id];
  if(!target||target===form.name)return -1000;
  const next=dex.species.get(target).baseStats,now=form.baseStats,incoming=context.incoming||0,damage=context.bestDamage||0;
  const futureIncoming=incoming*(now.def+now.spd)/(next.def+next.spd);
  if(context.dnaTrial&&context.dnaTrial!=='control'&&context.dnaOptions?.[move.id]){
   const x=context.dnaOptions[move.id],cur=context.dnaCurrent,aggressive=context.dnaTrial==='active';
   // A shift uses the current Forme's action speed and consumes the turn.
   // Value the next action only after surviving the transition; avoid immediate KOs and needless cycling.
   if(cur&&context.lastDNAChange!==undefined&&context.activeTurns-context.lastDNAChange<2)return -180;
   if(cur&&cur.bestKO&&cur.first&&incoming<hp*.80)return -180;
   const survived=hp-(cur?.first?x.incoming:incoming);
   const dangerPenalty=survived<=0?170:survived<hp*.20?55:0;
   const defensiveGain=Math.max(0,incoming-x.incoming),offensiveGain=x.damage-(cur?.damage||0),speedGain=x.first&&!cur?.first;
   if(move.id==='dnashiftdefense'&&defensiveGain>.16&&x.incoming<hp*.75&&(cur?.first||incoming<hp*.85))return 85+Math.min(100,defensiveGain*125)-dangerPenalty;
   if(survived<=0)return -180;
   const futureGain=offensiveGain*155+(speedGain?44:0)+(x.bestKO&&!cur?.bestKO?30:0)-Math.max(0,x.incoming-incoming)*100;
   if(futureGain>(aggressive?22:42)&&hp>(aggressive?.30:.45)&&x.incoming<survived*(aggressive?.95:.72))return (aggressive?88:72)+futureGain*.65-dangerPenalty;
   return -100;
  }
  if(move.id==='dnashiftdefense'&&incoming>hp*.40&&futureIncoming<hp*.60&&incoming<hp*.95&&damage<foeHP*.85)return 105+Math.min(55,100*(incoming-futureIncoming));
  if(move.id==='dnashiftattack'&&incoming<hp*.18&&hp>.60&&Math.max(next.atk,next.spa)>Math.max(now.atk,now.spa)*1.15&&damage<foeHP*.75)return 95;
  if(move.id==='dnashiftspeed'&&context.speedDisadvantage&&incoming<hp*.25&&next.spe>now.spe*1.4&&damage<foeHP)return 85;
  if(move.id==='dnashiftnormal'&&incoming<hp*.28&&hp>.55&&Math.max(next.atk,next.spa)>Math.max(now.atk,now.spa)*1.25)return 90;
  return -60;
 }
 // Octolock exchanges a turn for trapping and end-of-turn defensive drops.
 // Value only visible effects and discounted future attacks; avoid repeat,
 // reflection, immunity to status and likely immediate knockout.
 if(move.id==='octolock'&&id(context.ability)==='grapplingmaster'&&context.difficulty!=='easy'){
  const fa=id(foe.ability||''),inc=context.incoming??.25;
  if(foe.octolocked||foe.substitute||foe.types?.includes('Ghost')||['goodasgold','magicbounce','contrary'].includes(fa)||hp<.30||inc>=hp*.85)return -130;
  if((context.bestDamage||0)>=foeHP*.95||foeHP<.30)return -85;
  const dropsBlocked=['clearbody','whitesmoke','fullmetalbody','mirrorarmor'].includes(fa)||id(foe.item||'')==='clearamulet'||(foe.boosts?.def??0)<=-6&&(foe.boosts?.spd??0)<=-6;
  const safe=inc<hp*.25?1:inc<hp*.5?.7:.35;
  const gain=(dropsBlocked?55:145)*safe;
  return Math.max(10,gain*(context.doubles?.85:1)+(foe.visiblyTrapped||foe.bound?0:18));
 }
 if(context.supportAware){const score=supportTrialScore(move,form,foe,context);if(score!==null)return score;}
 if(context.counterAware&&['wobbuffet','wobbuffetmega'].includes(form.id)){const score=counterattackScore(dex,move,form,foe,context);if(score!==null)return score;}
 if(damageCategory(move)){
  const score=offense(dex,move,form,foe,context);
  if(!score)return -1000;
  let total=score;
  if(hard&&foeHP<.28&&move.priority>0)total+=45;
  if(hard&&['uturn','voltswitch','flipturn'].includes(move.id)&&context.hasBench)total+=12;
  // Unlock Zero to Hero before spending turns attacking in the weaker form.
  if(hard&&move.id==='flipturn'&&context.hasBench&&['palafin','palafinmega'].includes(form.id)&&id(context.ability||form.abilities?.[0])==='zerotohero')total+=165;
  if(hard&&move.id==='knockoff')total+=10;

  if(['explosion','selfdestruct','mistyexplosion','finalgambit'].includes(move.id)&&hp>.3)total*=.22;
  if(['suckerpunch','thunderclap'].includes(move.id))total*=.82;
  if(move.id==='lastresort'&&!context.lastResortReady)return -1000;
  return total;
 }
 if(move.id==='focusenergy'&&id(context.ability)==='sniper')return context.focusEnergy?-150:hp>.55&&(context.incoming||0)<.4?110:10;
 if(recovery.has(move.id))return hp<.34?230:hp<.60?hard?130:95:hp<.8?35:-60;
 // Fillet Away costs half of maximum HP, so evaluate the remaining HP, not the starting HP.
 if(move.id==='filletaway'){const inc=context.incoming??.25,b=context.boosts||{};if(hp<=.5||hp-.5-inc<.15||Math.max(b.atk||0,b.spa||0,b.spe||0)>=2)return -1000;return hard?125:70;}
 if(setup.has(move.id)){const stages=Math.max(context.boosts?.atk||0,context.boosts?.spa||0,context.boosts?.spe||0,context.boosts?.def||0,context.boosts?.spd||0);return hard&&hp>.62&&foeHP>.45&&stages<2&&context.danger<2?95:18;}
 if(hazards.has(move.id)){const current=context.foeConditions?.[move.id];return !current&&context.foeRemaining>2?hard?105:56:-45;}
 if(statusMoves.has(move.id)){
  if(foe.status||['deadhost','goodasgold','magicbounce'].includes(id(foe.ability||''))||context.terrain==='mistyterrain'&&foe.grounded)return -100;
  if(['spore','sleeppowder','hypnosis','yawn'].includes(move.id)&&context.terrain==='electricterrain'&&foe.grounded)return -100;
  if(move.id==='willowisp'&&foe.types.includes('Fire')||move.id==='thunderwave'&&(foe.types.includes('Electric')||foe.types.includes('Ground'))||move.id==='toxic'&&(foe.types.includes('Steel')||foe.types.includes('Poison'))||['spore','sleeppowder','stunspore'].includes(move.id)&&foe.types.includes('Grass'))return -100;
  return (hard?82:55)*(move.accuracy===true?1:(move.accuracy||100)/100);
 }
 if(['protect','detect','endure'].includes(move.id))return hp<.25&&context.protectLast===false?20:-25;
 if(['haze','clearsmog'].includes(move.id)&&Math.max(0,...Object.values(foe.boosts||{}))>=2)return 170;
 if(['rapidspin','defog','tidyup','mortalspin'].includes(move.id)&&Object.keys(context.ownConditions||{}).some(x=>hazards.has(x)))return 100;
 return 12;
}
// Shared action evaluator used by two-side and four-side Arena formats.
export const estimateAttack=(dex,move,form,foe,ctx={})=>offense(dex,move,form,foe,ctx)*.0035;
export function scoreAction(dex,move,form,foe,ctx={}){
 const base=scoreMove(dex,move,form,foe,ctx);
 if(ctx.difficulty==='easy')return base;
 if(counterstanceGuardScore(dex,move,form,foe,ctx)!==null)return base;
 if(ctx.supportAware&&supportTrialScore(move,form,foe,ctx)!==null)return base;
 if(ctx.counterAware&&['wobbuffet','wobbuffetmega'].includes(form.id)&&['counter','mirrorcoat','destinybond'].includes(move.id))return base;
 const self=ctx.self||{...form,hp:ctx.hp??1,boosts:ctx.boosts,ability:ctx.ability,item:ctx.item};
 let score=tacticalScore(move,base,self,foe,ctx);
 if(damageCategory(move)&&base>-500&&ctx.difficulty==='hard'){
  const raw=offense(dex,move,form,foe,ctx);
  if(raw>0){
   // Keep tactical utility (flinch, speed control, pivots); correct the
   // KO component using expected hit chance and survival mechanics.
   const accurate=finishValue(move,raw*.0035,self,foe,ctx);
   const previous=tacticalScore(move,raw,self,foe,ctx);
   score+=Math.max(-150,Math.min(120,accurate-previous));
  }
 }
 let strategic=strategicMoveScore(move,score,self,foe,ctx);
 // A binding hit has ordinary direct damage plus later residual damage. Keep
 // immediate KO estimates separate and discount the chance of remaining active.
 if(id(ctx.ability)==='desertprison'&&move.volatileStatus==='partiallytrapped'&&base>0&&!foe.bound&&!foe.substitute&&!['magicguard','shielddust'].includes(id(foe.ability||''))){
  const direct=offense(dex,move,form,foe,ctx)*.0035,remaining=Math.max(0,(foe.hp??1)-direct);
  const incoming=ctx.incoming??.25,survival=incoming>=(ctx.hp??1)*.88?.15:incoming>=(ctx.hp??1)*.45?.65:1;
  const ticks=ctx.doubles?1.6:2;
  strategic+=Math.min(remaining,ticks/6)*survival/.0035;
 }
 if(!ctx.poisonTrial)return strategic;
 const poisoned=['psn','tox'].includes(foe.status),eligible=!foe.status&&!foe.substitute&&!foe.types.includes('Steel')&&!foe.types.includes('Poison')&&!['immunity','purifyingsalt','pastelveil','goodasgold','magicbounce'].includes(id(foe.ability||''))&&!(ctx.terrain==='mistyterrain'&&foe.grounded);
 if(move.id==='toxic'&&eligible&&base>0&&ctx.hp>.20)return strategic+95;
 if(move.id==='toxicspikes'&&base>0&&!ctx.foeConditions?.toxicspikes&&ctx.foeRemaining>2&&ctx.hp>.25)return strategic+100;
 if(damageCategory(move)&&base>0&&id(ctx.ability)==='merciless'&&poisoned)return strategic+Math.max(25,base*.40);
 return strategic;
}
export function predictedForm(dex,p,request){return formFor(dex,p,request&&(request.canMegaEvo||request.canMegaEvoX||request.canMegaEvoY));}
function danger(dex,form,foe){
 return Math.max(1,...foe.types.map(type=>effectiveness(dex,{type},form.types)));
}
function formFor(dex,p,megaName){
 const base=dex.species.get(String(p.details||p.ident?.split(': ')[1]||'').split(',')[0]);
 if(megaName){
  const item=dex.items.get(p.item||''),stone=item.megaStone;
  const target=typeof megaName==='string'?megaName:typeof stone==='string'?stone:stone?.[base.name]||stone?.[base.baseSpecies]||(base.id==='rayquaza'?'Rayquaza-Mega':null);
  if(target){const mega=dex.species.get(target);if(mega.exists)return mega;}
 }
 return base;
}
// Arena uses closed team preview: the AI chooses leads from its own party only.
const leadWeather={drought:'sunnyday',drizzle:'raindance',sandstream:'sandstorm',snowwarning:'snowscape',desolateland:'desolateland',primordialsea:'primordialsea'};
function previewForm(dex,p){
 const base=formFor(dex,p),item=dex.items.get(p.item||'');
 const primal=primalTarget(item);
 if(primal)return dex.species.get(primal);
 return occupiesMegaSlot(dex,{species:base.name,item:p.item,moves:p.moves})?formFor(dex,p,true):base;
}
export function chooseLeads(dex,party,_ignoredOpponentPreview=[],{doubles=false,difficulty='normal',rng=Math.random}={}){
 const count=Math.min(doubles?2:1,party.length);
 if(!count)return [];
 const available=party.map((p,i)=>({p,index:i+1,form:previewForm(dex,p)})).filter(x=>alivePokemon(x.p)&&x.form.exists);
 if(available.length<=count)return available.map(x=>x.index);
 if(difficulty==='easy'){
  const pool=[...available],picks=[];
  while(picks.length<count)picks.push(pool.splice(Math.min(pool.length-1,Math.floor(rng()*pool.length)),1)[0].index);
  return picks;
 }
 const info=available.map(x=>{
  const {p,form}=x,ability=id(form.id!==formFor(dex,p).id?form.abilities[0]:p.ability),weather=leadWeather[ability],ms=(p.moves||[]).map(n=>dex.moves.get(n)),has=m=>ms.some(x=>x.id===m),bs=form.baseStats;
  const ctx={ability,item:p.item,hp:1,weather,grounded:!form.types.includes('Flying')&&ability!=='levitate',doubles};
  const attacks=ms.filter(damageCategory);
  // Blind lead selection: own speed, bulk, role and synergy only.
  let score=Math.min(20,bs.spe/7)+Math.min(18,(bs.hp+bs.def+bs.spd)/22);
  if(!doubles&&ms.some(m=>hazards.has(m.id)))score+=24;
  if(!doubles&&has('taunt'))score+=10;
  if(ms.some(m=>['uturn','voltswitch','flipturn','partingshot'].includes(m.id)))score+=12;
  if(['intimidate','disguise','multiscale','regenerator'].includes(ability))score+=9;
  if(weather)score+=8;
  if(id(p.item)==='focussash')score+=8;
  if(doubles){
   if(has('fakeout'))score+=16;
   if(has('tailwind')||has('trickroom'))score+=12;
   if(has('protect')||has('detect'))score+=4;
   if(ms.some(redirectMove))score+=5;
   if(attacks.some(spreadMove))score+=7;
  }
  return {...x,ability,weather,ms,attacks,has,ctx,score};
 });
 const stoutland=info.find(x=>x.form.id==='stoutlandmega'&&x.ability==='slushrush');
 const snowPartner=info.find(x=>x.form.id==='ninetalesalola'&&x.ability==='snowwarning'&&x.has('auroraveil')&&x.has('blizzard')&&x.has('moonblast')&&x.has(doubles?'protect':'encore'));
 if(stoutland&&snowPartner)return doubles?[stoutland.index,snowPartner.index]:[snowPartner.index];
 // Approved Butterfree setup partnership: reserve both lead slots when the
 // AI owns Mega Butterfree and its tested Amoonguss redirection partner.
 if(!doubles){const delibird=info.find(x=>x.form.id==='delibirdmega');if(delibird)return [delibird.index];}
 if(doubles){
  const support=info.find(x=>['pluslemega','minunmega','volbeatmega'].includes(x.form.id)&&x.has('helpinghand'));
  const garchomp=info.find(x=>x.form.id==='garchomp'&&x.has('dragonclaw')&&x.has('stompingtantrum')&&x.has('rockslide')&&x.has('protect'));
  if(support&&garchomp)return [support.index,garchomp.index];
  const linoone=info.find(x=>x.form.id==='linoonemega'&&x.has('extremespeed')&&x.has('return')&&x.has('protect'));
  if(linoone){const partner=info.find(x=>x.index!==linoone.index);if(partner)return [linoone.index,partner.index];}
  const unown=info.find(x=>x.form.id==='unownmega');
  if(unown){const partner=info.find(x=>x.index!==unown.index);if(partner)return [unown.index,partner.index];}
  const steelix=info.find(x=>x.form.id==='steelixmega'&&x.has('heavyslam')&&x.has('highhorsepower')&&x.has('wideguard')&&x.has('protect'));
  const tyranitar=info.find(x=>x.form.id==='tyranitar'&&x.ability==='sandstream'&&x.has('rockslide')&&x.has('crunch')&&x.has('icepunch')&&x.has('protect'));
  if(steelix&&tyranitar)return [steelix.index,tyranitar.index];
  const camerupt=info.find(x=>x.form.id==='cameruptmega'&&x.has('earthpower')&&x.has('heatwave')&&x.has('protect')&&x.has('willowisp'));
  const gastrodon=info.find(x=>id(x.form.baseSpecies||x.form.name)==='gastrodon'&&x.ability==='stormdrain'&&x.has('earthpower')&&x.has('icebeam')&&x.has('recover')&&x.has('protect'));
  if(camerupt&&gastrodon)return [camerupt.index,gastrodon.index];
  const dragalge=info.find(x=>x.form.id==='dragalgemega'&&x.has('dragonpulse')&&x.has('sludgebomb')&&x.has('flipturn')&&x.has('protect'));
  const cresselia=info.find(x=>x.form.id==='cresselia'&&x.has('trickroom')&&x.has('psychic')&&x.has('helpinghand')&&x.has('lunarblessing'));
  if(dragalge&&cresselia)return [dragalge.index,cresselia.index];
  const butterfly=info.find(x=>x.form.id==='butterfreemega'&&x.has('quiverdance'));
  const mushroom=info.find(x=>x.form.id==='amoonguss'&&x.has('ragepowder'));
  if(butterfly&&mushroom)return [butterfly.index,mushroom.index];
  const masquerain=info.find(x=>x.form.id==='masquerainmega'&&x.has('quiverdance'));
  if(masquerain&&mushroom)return [masquerain.index,mushroom.index];
  const swoobat=info.find(x=>x.form.id==='swoobatmega'&&x.has('calmmind')&&x.has('storedpower'));
  if(swoobat&&mushroom)return [swoobat.index,mushroom.index];
  // The paired Venomoth retest favored leading with its first teammate
  // over requiring a dedicated redirection or Fake Out partner.
  const moth=info.find(x=>x.form.id==='venomothmega'&&x.has('quiverdance')&&x.has('sleeppowder')&&x.has('bugbuzz')&&x.has('protect'));
  if(moth){
   const partner=info.find(x=>x.index!==moth.index);
   if(partner)return [moth.index,partner.index];
  }
 }
 if(!doubles)return [info.sort((a,b)=>b.score-a.score||a.index-b.index)[0].index];
 const pairScore=(a,b)=>{
  let score=a.score+b.score;
  for(const [x,y] of [[a,b],[b,a]]){
   if(x.ms.some(redirectMove)&&y.ms.some(setupMove))score+=34;
   if(x.has('fakeout')&&y.ms.some(setupMove))score+=15;
   if(x.has('helpinghand')&&y.attacks.length)score+=8;
   if(['friendguard','hospitality'].includes(x.ability)&&y.attacks.length)score+=12;
   if(x.ability==='intimidate'&&y.ms.some(setupMove))score+=10;
   if(x.attacks.some(allySpread)&&y.ability==='telepathy')score+=10;
   if(x.has('wideguard')&&y.form.baseStats.def+y.form.baseStats.spd<170)score+=8;
   if(x.has('tailwind')&&y.form.baseStats.spe>=65)score+=9;
   if(x.has('trickroom'))score+=y.form.baseStats.spe<=60?15:-12;
   if(x.weather==='sunnyday'&&['chlorophyll','solarpower'].includes(y.ability)||x.weather==='raindance'&&['swiftswim','dryskin','raindish'].includes(y.ability)||x.weather==='sandstorm'&&['sandrush','sandforce','sandveil'].includes(y.ability)||['snow','snowscape'].includes(x.weather)&&y.ability==='slushrush')score+=20;
   if(x.attacks.length&&x.attacks.every(allySpread))score-=Math.max(0,...x.attacks.map(m=>offense(dex,m,x.form,{...y.form,hp:1,ability:y.ability},x.ctx)))*.22;
  }
  if(a.weather&&b.weather&&a.weather!==b.weather)score-=24;
  if(a.ms.some(redirectMove)&&b.ms.some(redirectMove))score-=12;
  if(a.has('tailwind')&&b.has('trickroom')||b.has('tailwind')&&a.has('trickroom'))score-=20;
  return score;
 };
 let best=null;
 for(let i=0;i<info.length;i++)for(let j=i+1;j<info.length;j++){
  const score=pairScore(info[i],info[j]);
  if(!best||score>best.score)best={score,picks:[info[i].index,info[j].index]};
 }
 return best.picks;
}
// Uses only the AI's own request and the publicly observable opposing active species,
// HP percentage, status, typing, stat stages, and field conditions. No opponent movesets.
export class ArenaAI extends RandomPlayerAI {
 #readView;
 #ownSide;
 constructor(stream,dex,battleStream,{difficulty='normal',rng=Math.random,previewLeads=null,palace=false,counterAware=true,dynamicAware=true,supportAware=true,dnaTrial='active',poisonTrial=false,danceTrial=false,ownSide=null}={}){
  super(stream,{mega:1});this.arenaDex=dex;this.#ownSide=ownSide;this.#readView=(side,previewOnly=false)=>publicBattleView(battleStream.battle,side,{previewOnly,identities:this.visibleIdentities});this.difficulty=difficulty;this.rng=rng;this.lastSwitchTurn=-100;this.observedAbilities=new Map();this.observedMoves=new Map();this.observedItems=new Map();this.observedTypes=new Map();this.switchTurns=new Map();this.visibleIdentities=new Map();this.previewLeads=previewLeads;this.palace=palace;this.counterAware=counterAware;this.dynamicAware=dynamicAware;this.supportAware=supportAware;this.dnaTrial=dnaTrial;this.poisonTrial=poisonTrial;this.danceTrial=danceTrial;
 }
 viewFor(side,previewOnly=false){if(!/^p[1-4]$/.test(side))throw Error('Invalid AI side');if(this.#ownSide===null)this.#ownSide=side;if(this.#ownSide!==side)throw Error('AI cannot request another trainer’s private view');return this.#readView(side,previewOnly);}
 observe(line){
  const [,kind,ident,value]=String(line).split('|');
  // Ignore team preview entirely, including all other trainers' species.
  if(kind==='clearpoke'||kind==='poke')return;
  if(!ident||!/^p[1-4][a-z]?: /.test(ident))return;
  const key=ident.replace(/^(p[1-4])[a-z]?: /,'$1: ');
  if(['switch','drag','replace'].includes(kind)&&/^p[1-4][a-z]: /.test(ident))this.visibleIdentities?.set(ident.slice(0,3),ident);
  if(kind==='swap'&&/^p[1-4][a-z]: /.test(ident)&&/^[01]$/.test(value)){
   const from=ident.slice(0,3),to=ident.slice(0,2)+String.fromCharCode(97+Number(value)),old=this.visibleIdentities?.get(to);
   this.visibleIdentities?.set(to,to+ident.slice(3));if(old)this.visibleIdentities?.set(from,from+old.slice(3));else this.visibleIdentities?.delete(from);
  }
  if(kind==='move'){const record=this.observedMoves.get(key)||{moves:new Set(),last:''};record.moves.add(value);record.last=value;this.observedMoves.set(key,record);}
  if(kind==='-item')this.observedItems.set(key,value);if(kind==='-enditem')this.observedItems.set(key,'');
  if(kind==='-ability'||kind==='-activate'&&String(value).startsWith('ability: '))this.observedAbilities.set(key,id(String(value).replace(/^ability: /,'')));
  if(['detailschange','-formechange','replace'].includes(kind)){this.observedAbilities.delete(key);this.observedTypes?.delete(key);}
  if(kind==='-start'&&value==='typechange'){const types=String(line).split('|')[4];if(types)this.observedTypes?.set(key,types.split('/'));}
  if(['switch','drag'].includes(kind)){this.observedTypes?.delete(key);const record=this.observedMoves.get(key);if(record)record.last='';}
 }
 receiveLine(line){this.observe(line);return super.receiveLine(line);}
 publicFoe(p,side){
  if(!p)return {types:[],baseStats:{hp:85,atk:85,def:85,spa:85,spd:85,spe:85},hp:1,boosts:{},moves:[]};
  const s=p.species,abilities=Object.values(s?.abilities||{}),ident=p.ident||'',key=ident.replace(/^(p[1-4])[a-z]?: /,'$1: ');
  const known=this.observedAbilities.get(key)||(new Set(abilities).size===1?abilities[0]:'');
  const record=this.observedMoves.get(key),item=this.observedItems.get(key);
  // Public health is a percentage, not the opposing exact HP or EV spread.
  return {types:this.observedTypes?.get(key)||s?.types||[],weightkg:s?.weightkg,mega:!!s?.isMega,baseStats:s?.baseStats||{hp:85,atk:85,def:85,spa:85,spd:85,spe:85},hp:p.maxhp?Math.ceil(100*p.hp/p.maxhp)/100:1,status:p.status||'',boosts:p.boosts||{},ability:known,grounded:!(this.observedTypes?.get(key)||s?.types||[]).includes('Flying')&&id(known)!=='levitate'&&id(item||'')!=='airballoon',item,itemKnown:this.observedItems.has(key),moves:[...(record?.moves||[])].map(n=>this.arenaDex.moves.get(n)),lastMove:record?.last||'',lastMoveCategory:record?.last?this.arenaDex.moves.get(record.last).category:'',powerSplit:!!p.volatiles?.powersplit,substitute:!!p.volatiles?.substitute,taunt:!!p.volatiles?.taunt,encore:!!p.volatiles?.encore,seeded:!!p.volatiles?.leechseed,bound:!!p.volatiles?.partiallytrapped,octolocked:!!p.volatiles?.octolock,visiblyTrapped:!!(p.volatiles?.trapped||p.volatiles?.meanlook),yawn:!!p.volatiles?.yawn,protectLast:!!p.volatiles?.stall,conditions:side?.sideConditions||{},tailwind:!!side?.sideConditions?.tailwind};
 }
 incoming(form,own,foe,ctx){
  if(!foe.types.length)return 0;
  const last=foe.moves.find(m=>id(m.name)===id(foe.lastMove||'')||m.id===id(foe.lastMove||''));
  const choiceLocked=foe.itemKnown&&['choiceband','choicespecs','choicescarf'].includes(id(foe.item||''))&&last&&damageCategory(last)&&!['uturn','voltswitch','flipturn','struggle'].includes(last.id);
  const possible=choiceLocked?[last]:[...foe.moves.filter(damageCategory),...foe.types.flatMap(type=>['Physical','Special'].map(category=>({id:'inferredstab',type,category,basePower:80,accuracy:100,flags:{}})))];
  const scores=possible.map(m=>offense(this.arenaDex,m,foe,{types:form.types,baseStats:form.baseStats,hp:hpFraction(own),ability:ctx.ability,grounded:ctx.grounded,boosts:ctx.boosts,item:ctx.item,conditions:ctx.ownConditions},{weather:ctx.weather,terrain:ctx.terrain,ability:foe.ability,item:foe.item,hp:foe.hp,status:foe.status,boosts:foe.boosts,grounded:foe.grounded,doubles:ctx.doubles}));
  return estimatedFraction(Math.max(0,...scores))*(foe.status==='slp' ? .25 : foe.status==='frz' ? .2 : 1);
 }
 contextFor(form,p,self,foes,battle,ownSide,foeSide,mega,party,doubles=false){
  const ctx={difficulty:this.difficulty,item:p.item,stats:mega?undefined:p.stats,substitute:!!self?.volatiles?.substitute,wish:!!battle?.[ownSide]?.sideConditions?.wish,canRest:(p.moves||[]).some(n=>['sleeptalk','snore'].includes(id(n)))||['chestoberry','lumberry'].includes(id(p.item||''))||['naturalcure','hydration','shedskin','earlybird'].includes(id(p.ability||'')),teamAbilities:party.filter(alivePokemon).map(x=>x.ability),ability:mega?form.abilities?.[0]:p.ability,status:self?.status||String(p.condition||'').split(' ')[1],charged:!!self?.volatiles?.charge,weather:mega&&leadWeather[id(form.abilities?.[0])]?leadWeather[id(form.abilities?.[0])]:battle?.field?.weather,terrain:mega&&({electricsurge:'electricterrain',grassysurge:'grassyterrain',psychicsurge:'psychicterrain',mistysurge:'mistyterrain',solarsurge:'solarterrain',lunarsurge:'lunarterrain'})[id(form.abilities?.[0])]?({electricsurge:'electricterrain',grassysurge:'grassyterrain',psychicsurge:'psychicterrain',mistysurge:'mistyterrain',solarsurge:'solarterrain',lunarsurge:'lunarterrain'})[id(form.abilities?.[0])]:battle?.field?.terrain,lunarField:!!battle?.megaArenaLunarField,trickRoom:!!battle?.field?.pseudoWeather?.trickroom,grounded:!form.types.includes('Flying')&&id(mega?form.abilities?.[0]:p.ability)!=='levitate',hp:hpFraction(p),boosts:self?.boosts||{},activeTurns:self?.activeTurns||0,protectLast:!!self?.volatiles?.stall,hasBench:availableSwitches(party).length>0,foeRemaining:battle?.[foeSide]?.pokemonLeft||1,foeConditions:battle?.[foeSide]?.sideConditions||{},ownConditions:battle?.[ownSide]?.sideConditions||{},doubles};
  const me={types:form.types,baseStats:form.baseStats,speed:mega?undefined:p.stats?.spe,boosts:ctx.boosts,ability:ctx.ability,status:ctx.status,item:p.item,hp:ctx.hp,tailwind:!!ctx.ownConditions.tailwind};
  ctx.lastResortReady=!!self?.moveSlots?.filter(x=>x.id!=='lastresort').length&&self.moveSlots.filter(x=>x.id!=='lastresort').every(x=>x.used);ctx.supportAware=this.supportAware;ctx.poisonTrial=this.poisonTrial;ctx.dnaTrial=this.dnaTrial;ctx.focusEnergy=!!self?.volatiles?.focusenergy;ctx.counterAware=this.counterAware;ctx.dynamicAware=this.dynamicAware;ctx.destinyBondLast=!!self?.volatiles?.destinybond;ctx.self=me;ctx.speedDisadvantage=foes.some(f=>!movesFirst(me,f,ctx));ctx.revealedSpread=foes.some(f=>f.moves.some(spreadMove));ctx.incoming=foes.reduce((sum,f)=>sum+this.incoming(form,p,f,ctx),0)*(doubles ? .65 : 1);
  ctx.thermalNextType=id(ctx.ability)==='thermalshock'&&!mega?self?.thermalNextType:undefined;
  ctx.residualBenefit=foes.some(f=>['tox','brn','psn'].includes(f.status)||f.seeded)&&!['tox','brn','psn'].includes(ctx.status)&&ctx.incoming>.15;
  return ctx;
 }
 dnaContext(ctx,form,p,self,foes,slots){
  if(this.dnaTrial==='control'||!form.id.startsWith('deoxys')||!form.id.endsWith('mega')||!slots.some(s=>s.id?.startsWith('dnashift')))return;
  const moves=slots.filter(s=>!s.disabled&&!s.id?.startsWith('dnashift')).map(s=>this.arenaDex.moves.get(s.id||s.move)).filter(damageCategory);
  const dex=this.arenaDex,targets={dnashiftnormal:'Deoxys-Mega',dnashiftattack:'Deoxys-Attack-Mega',dnashiftdefense:'Deoxys-Defense-Mega',dnashiftspeed:'Deoxys-Speed-Mega'};
  const assess=(f,changed)=>{
   const stats=changed&&ctx.stats?Object.fromEntries(Object.entries(ctx.stats).map(([k,v])=>[k,Math.max(1,v+2*((f.baseStats[k]||0)-(form.baseStats[k]||0)))])):ctx.stats;
   const c={...ctx,stats},me={...ctx.self,baseStats:f.baseStats,speed:stats?.spe};
   const damage=Math.max(0,...moves.flatMap(m=>foes.map(v=>estimatedFraction(offense(dex,m,f,v,c)))));
   const bestKO=moves.some(m=>foes.some(v=>estimatedFraction(offense(dex,m,f,v,c))>=v.hp));
   const first=foes.every(v=>movesFirst(me,v,c));
   return {damage,bestKO,first,incoming:foes.reduce((sum,v)=>sum+this.incoming(f,p,v,c),0)*(ctx.doubles?.65:1)};
  };
  ctx.dnaCurrent=assess(form,false);ctx.dnaOptions=Object.fromEntries(Object.entries(targets).map(([k,n])=>[k,assess(dex.species.get(n),true)]));
  const last=self?.lastMove?.id;if(last?.startsWith('dnashift'))ctx.lastDNAChange=ctx.activeTurns-1;
 }
 // Delay Mega Evolution for a single active turn only when its change
 // would turn a safe position into a probable KO, or sacrifice a reliable
 // first-action finish. This compares own known forms, never opponent sets.
 megaTiming(p,request,self,foes,battle,ownSide,foeSide,party,doubles=false){
  if(!megaSuffix(request))return false;
  if(this.difficulty!=='hard'||(self?.activeTurns||0)>1||!foes.some(f=>f.types?.length))return true;
  const dex=this.arenaDex,base=formFor(dex,p),mega=predictedForm(dex,p,request);
  if(!mega.exists||mega.id===base.id)return true;
  const before=this.contextFor(base,p,self,foes,battle,ownSide,foeSide,false,party,doubles);
  const after=this.contextFor(mega,p,self,foes,battle,ownSide,foeSide,true,party,doubles);
  const attacks=(request.moves||[]).filter(m=>!m.disabled&&m.pp!==0).map(m=>dex.moves.get(m.id||m.move)).filter(damageCategory);
  const canFinish=(form,ctx)=>attacks.some(m=>foes.some(f=>movesFirst(ctx.self,f,ctx,m.priority||0)&&estimateAttack(dex,m,form,f,ctx)>=f.hp&&hitChance(m,form,f,ctx)>=.9&&!f.substitute));
  const baseSafe=before.incoming<before.hp*.65,megaDanger=after.incoming>=after.hp*.95;
  if(baseSafe&&megaDanger&&!canFinish(mega,after))return false;
  if(canFinish(base,before)&&!canFinish(mega,after)&&after.incoming>=after.hp*.8)return false;
  return true;
 }
 rateSwitch(p,foes,battle,ownSide,foeSide,party){
  const form=formFor(this.arenaDex,p);if(!form.exists)return -1e6;
  const ctx=this.contextFor(form,p,null,foes,battle,ownSide,foeSide,false,party,foes.length>1);
  const best=Math.max(0,...(p.moves||[]).map(n=>this.arenaDex.moves.get(n)).filter(damageCategory).flatMap(m=>foes.map(f=>offense(this.arenaDex,m,form,f,ctx))));
  const entry=hazardCost(this.arenaDex,{types:form.types,ability:p.ability,item:p.item,grounded:ctx.grounded},ctx.ownConditions);
  if(ctx.hp<=entry)return -900;
  const entryDanger=ctx.incoming>=ctx.hp-entry?85:0;
  return Math.min(240,best)*.55+ctx.hp*65-ctx.incoming*155-entry*180-entryDanger+(ctx.speedDisadvantage?-18:18)+(id(p.ability)==='intimidate'&&foes.some(f=>f.baseStats?.atk>f.baseStats?.spa)?22:0);
 }
 choosePreview(r,doubles=false){
  const party=r.side?.pokemon||[];
  if(this.previewLeads){this.choose(leadChoice(this.previewLeads,party.length));return;}
  const picks=chooseLeads(this.arenaDex,party,[],{doubles,difficulty:this.difficulty,rng:this.rng});
  this.choose(picks.length?leadChoice(picks,party.length):'default');
 }
 receiveDoubles(r,battle=this.viewFor(r?.side?.id||'p2',!!r?.teamPreview)){
  if(!r||r.wait)return;
  if(r.teamPreview){this.choosePreview(r,true);return;}
  const party=r.side?.pokemon||[],dex=this.arenaDex,ownSide=r.side.id,foeSide=ownSide==='p1'?'p2':'p1',level=this.difficulty,turn=battle?.turn||0;
  const own=party.slice(0,2),foes=battle?.[foeSide]?.active||[],publicFoes=foes.map(p=>alivePokemon(p)?this.publicFoe(p,battle?.[foeSide]):null),visible=publicFoes.filter(Boolean);
  const ratings=new Map(),rate=p=>{if(!ratings.has(p))ratings.set(p,this.rateSwitch(p,visible,battle,ownSide,foeSide,party));return ratings.get(p);};
  if(r.forceSwitch){this.choose(switchChoices(r.forceSwitch,party,xs=>level==='easy'?randomPick(xs,this.rng):[...xs].sort((a,b)=>rate(b.p)-rate(a.p))[0]));return;}
  const options=r.active.map((a,i)=>{
   const p=own[i];if(!a||!alivePokemon(p)||p.commanding)return [{choice:'pass',score:0}];
   const self=battle?.[ownSide]?.active?.[i],suffix=this.megaTiming(p,a,self,visible,battle,ownSide,foeSide,party,true)?megaSuffix(a):'',form=predictedForm(dex,p,suffix?a:null);
   const ctx=this.contextFor(form,p,self,visible,battle,ownSide,foeSide,!!suffix,party,true);
   const allyP=own[i^1],ally=alivePokemon(allyP)?formFor(dex,allyP):null;
   ctx.allyThreatened=ally&&visible.some(v=>danger(dex,ally,v)>=2);
   ctx.bestDamage=Math.max(0,...(a.moves||[]).filter(m=>!m.disabled&&damageCategory(dex.moves.get(m.id||m.move))).flatMap(m=>visible.map(v=>estimatedFraction(offense(dex,dex.moves.get(m.id||m.move),form,v,ctx)))));
   const allySelf=battle?.[ownSide]?.active?.[i^1],allyReq=r.active[i^1],allyMega=ally&&allyReq&&this.megaTiming(allyP,allyReq,allySelf,visible,battle,ownSide,foeSide,party,true)?(allyReq.canMegaEvo||allyReq.canMegaEvoX||allyReq.canMegaEvoY):null;
   const allyForm=ally&&formFor(dex,allyP,allyMega);
   const allyCtx=allyForm&&this.contextFor(allyForm,allyP,allySelf,visible,battle,ownSide,foeSide,!!allyMega,party,true);
   ctx.allyCanAttack=!!allyReq?.moves?.some(m=>!m.disabled&&damageCategory(dex.moves.get(m.id||m.move)));ctx.allySpeedDisadvantage=!!allyCtx?.speedDisadvantage;ctx.trickRoomAdvantage=trickRoomEdge([ctx.self,allyCtx?.self],visible,ctx);ctx.switchGain=Math.max(0,...availableSwitches(party).map(sw=>rate(sw.p)-rate(p)));
   const redirection=m=>{
    if(!allyCtx||ctx.hp<.18||!redirectMove(m))return null;
    let redirectable=0,residual=0,partnerDamage=0;const redirected=[];
    for(const f of visible){
     if(f.status==='slp'||f.status==='frz')continue;
     const threat=this.incoming(allyForm,allyP,f,allyCtx)*.65;
     const bypass=['stalwart','propellertail'].includes(id(f.ability))||(m.id==='ragepowder'&&(f.types.includes('Grass')||id(f.ability)==='overcoat'||id(f.item)==='safetygoggles'));
     const revealedSpread=f.moves.some(x=>damageCategory(x)&&spreadMove(x));
     // Publicly revealed spread attacks are not redirectable. Unknown moves
     // retain a conservative residual risk rather than assuming a safe turn.
     const fraction=bypass?0:revealedSpread ? .25 : .85;
     residual+=threat*(1-fraction);redirectable+=threat*fraction;
     if(fraction>0){partnerDamage+=this.incoming(form,p,f,ctx)*.65;redirected.push(threat*fraction);}
    }
    // If the redirector may faint to the first hit, a second hit may get through.
    if(redirected.length>1&&partnerDamage>ctx.hp)residual+=Math.min(...redirected)*Math.min(1,(partnerDamage-ctx.hp)/Math.max(.1,ctx.hp));
    return {eligible:redirectable>.12,residual,redirectable};
   };
   const threatTarget=publicFoes.reduce((best,f,index)=>f&&this.incoming(form,p,f,ctx)>best.value?{index:index+1,value:this.incoming(form,p,f,ctx)}:best,{index:0,value:0}).index;
   this.dnaContext(ctx,form,p,self,visible,a.moves||[]);
   const candidates=[];
   for(const [j,slot] of (a.moves||[]).entries()){
    if(slot.disabled)continue;
    const m=dex.moves.get(slot.id||slot.move),targets=requestedTargets(slot,i,own,foes);
    const score=v=>{const base=scoreAction(dex,m,form,v,{...ctx,danger:danger(dex,form,v)});
     if(!this.danceTrial||id(allyCtx?.ability)!=='dancer'||!m.flags?.dance||ctx.hp<.25||base<0)return base;
     if(m.id==='quiverdance'&&Math.max(ctx.boosts.spa||0,ctx.boosts.spe||0)<2&&ctx.incoming<ctx.hp*.85&&allyCtx.hp>.25)return base+75;
     return damageCategory(m)?base+45:base;
    };
    const add=(loc,value,damage=0,friendlyFire=0,damageByTarget=undefined)=>candidates.push({damageByTarget,choice:moveChoice(j+1,loc,suffix),score:value,instruct:m.id==='instruct'&&loc<0&&!!allyCtx?{self:ctx.self,partner:allyCtx.self,context:{trickRoom:ctx.trickRoom,weather:ctx.weather,terrain:ctx.terrain},hp:ctx.hp,incoming:ctx.incoming}:null,repeatAttack:instructableAttack(m)&&slot.pp>1&&loc>=0?{priority:m.priority||0,spread:spreadMove(m)}:null,mega:!!suffix,target:loc,damage,friendlyFire,protect:guardMove(m),threatTarget,helping:m.id==='helpinghand',flinch:m.id==='fakeout'&&loc>0&&value>0?{target:loc,threat:publicFoes[loc-1]?this.incoming(allyForm||form,allyP||p,publicFoes[loc-1],allyCtx||ctx)*.65:0}:null,setup:setupMove(m)?{move:m.id,hp:ctx.hp,incoming:ctx.incoming,boost:Math.max(0,ctx.boosts.atk||0,ctx.boosts.spa||0,ctx.boosts.def||0,ctx.boosts.spd||0),speedBoost:ctx.boosts.spe||0,bestDamage:ctx.bestDamage,immediateKO:visible.some(v=>v.hp<.35&&ctx.bestDamage>=v.hp),speedGain:ctx.speedDisadvantage&&['quiverdance','dragondance','agility','rockpolish','shellsmash'].includes(m.id)}:null,redirection:redirectMove(m)?redirection(m):null,status:m.category==='Status'&&loc>0,supportKey:['tailwind','trickroom','reflect','lightscreen','auroraveil','wideguard','quickguard'].includes(m.id)?m.id:''});
    if(targets!==null){
     for(const t of targets){
      if(t.empty){add(t.loc,-950);continue;}
      if(t.side==='ally'){
       const af=formFor(dex,t.p),aid=id(t.p.ability),factor=effectiveness(dex,m,af.types);
       let value=m.id==='instruct'? -40:m.id==='pollenpuff'?180*(1-hpFraction(t.p))-(hpFraction(t.p)>.85?90:0):damageCategory(m)?-900:['healpulse','floralhealing'].includes(m.id)?180*(1-hpFraction(t.p)):['helpinghand','decorate','coaching'].includes(m.id)?65:-55;
       if(damageCategory(m)&&immunities[aid]?.includes(m.type)&&!['moldbreaker','teravolt','turboblaze'].includes(id(ctx.ability)))value=35;
       if(damageCategory(m)&&m.id!=='pollenpuff'&&value<0)continue;
       add(t.loc,value);
      }else{const v=publicFoes[t.position];if(v)add(t.loc,score(v),damageCategory(m)?estimatedFraction(offense(dex,m,form,v,ctx)):0);}
     }
     if(!targets.length)add(0,-1000);
    }else{
     let value=visible.length?Math.max(...visible.map(score)):0,damage=0,harm=0,damageByTarget;
     if(damageCategory(m)&&spreadMove(m)){
      const factor=visible.length+(ally&&allySpread(m)?1:0)>1 ? .75 : 1;
      damageByTarget=publicFoes.map(v=>v?estimatedFraction(offense(dex,m,form,v,ctx))*factor:0);
      damage=damageByTarget.reduce((sum,v)=>sum+v,0);
      value=visible.reduce((sum,v)=>sum+Math.max(0,score(v)),0)*factor;
      if(ally&&allySpread(m)){harm=offense(dex,m,form,{types:ally.types,baseStats:ally.baseStats,ability:allyP.ability,hp:hpFraction(allyP)},ctx)*1.35;value-=harm;}
     }
     add(0,value,damage,harm,damageByTarget);
    }
   }
   if(level!=='easy'&&!suffix&&canAISwitch(a)&&turn-(this.switchTurns.get(i)??-100)>(level==='hard'?1:2)){
    const current=rate(p),bestMove=Math.max(-1000,...candidates.map(c=>c.score));
    for(const sw of availableSwitches(party)){const gain=rate(sw.p)-current;if(level==='hard'&&['palafin','palafinmega'].includes(form.id)&&id(ctx.ability)==='zerotohero'&&!(a.moves||[]).some(m=>!m.disabled&&m.id==='flipturn'&&visible.some(v=>offense(dex,dex.moves.get('flipturn'),form,v,ctx)>0)))candidates.push({choice:'switch '+sw.index,switchIndex:sw.index,score:Math.max(55,170+Math.min(40,gain))});else if(gain>(level==='hard'?40:70)&&(ctx.incoming>=ctx.hp*(level==='hard' ? .7 : .95)||bestMove<15)&&Math.max(0,...Object.values(ctx.boosts))<2)candidates.push({choice:'switch '+sw.index,switchIndex:sw.index,score:Math.min(190,45+gain)});}
   }
   if(!candidates.length){const slot=(a.moves||[]).findIndex(m=>!m.disabled),index=Math.max(0,slot),targets=requestedTargets(a.moves?.[index],i,own,foes);return [{choice:moveChoice(index+1,targets?.[0]?.loc||0,suffix),score:-1000,mega:!!suffix}];}
   if(level==='easy')return candidates.map(c=>({...c,score:this.rng()*100}));
   const sorted=candidates.sort((a,b)=>b.score-a.score),top=sorted.slice(0,14);for(const c of sorted)if((c.setup||c.redirection||c.instruct)&&!top.includes(c))top.push(c);return top;
  });
  const pair=choosePair(options[0]||[{choice:'pass',score:0}],options[1]||[{choice:'pass',score:0}],{rng:this.rng,level,foes:publicFoes,own});
  if(!pair){this.choose('default');return;}
  for(const [i,p] of pair.entries())if(p.switchIndex)this.switchTurns.set(i,turn);
  this.choose(pair.map(p=>p.choice).join(', '));
 }
 receiveRequest(r){
  if(!r||r.wait)return;
  const ownSide=r.side?.id||'p2',battle=this.viewFor(ownSide,!!r.teamPreview);
  if(r.teamPreview){this.choosePreview(r,battle.gameType==='doubles');return;}
  if(this.palace&&!r.forceSwitch&&r.active){this.choose(palaceTurnChoice(this.arenaDex,r,battle,this.rng));return;}
  if(r.active?.length>1||r.forceSwitch?.length>1||battle.gameType==='doubles'){this.receiveDoubles(r,battle);return;}
  const party=r.side?.pokemon||[],dex=this.arenaDex,level=this.difficulty;
  const foeSide=ownSide==='p1'?'p2':'p1',opponent=battle?.[foeSide]?.active?.[0];
  const foe=this.publicFoe(opponent,battle?.[foeSide]);
  const candidates=party.map((p,i)=>({p,i})).filter(({p})=>!p.active&&!fainted(p));
  const ratings=new Map(),switchRating=({p})=>{if(!ratings.has(p))ratings.set(p,this.rateSwitch(p,[foe],battle,ownSide,foeSide,party));return ratings.get(p);};
  const chooseSwitch=()=>level==='easy'||!foe.types.length?randomPick(candidates,this.rng):[...candidates].sort((a,b)=>switchRating(b)-switchRating(a))[0];
  if(r.forceSwitch){const pick=chooseSwitch();this.choose(pick?'switch '+(pick.i+1):'pass');return;}
  const a=r.active?.[0],own=party.find(p=>p.active)||party[0];
  if(!a||!own)return;
  const self=battle?.[ownSide]?.active?.[0],turn=battle?.turn||0;
  const mega=this.megaTiming(own,a,self,[foe],battle,ownSide,foeSide,party)?megaSuffix(a):'';
  const form=predictedForm(dex,own,mega?a:null);
  const moves=(a.moves||[]).map((slot,i)=>({slot,i,move:dex.moves.get(slot.id||slot.move)})).filter(x=>!x.slot.disabled);
  if(!moves.length){const pick=canAISwitch(a)?chooseSwitch():null;this.choose(pick?'switch '+(pick.i+1):'default');return;}
  if(level==='easy'){this.choose('move '+(randomPick(moves,this.rng).i+1)+mega);return;}
  const context=this.contextFor(form,own,self,[foe],battle,ownSide,foeSide,!!mega,party);
  context.danger=danger(dex,form,foe);context.bestDamage=Math.max(0,...moves.filter(x=>damageCategory(x.move)).map(x=>estimatedFraction(offense(dex,x.move,form,foe,context))));
  this.dnaContext(context,form,own,self,[foe],a.moves||[]);
  context.trickRoomAdvantage=trickRoomEdge([context.self],[foe],context);context.switchGain=Math.max(0,...candidates.map(sw=>switchRating(sw)-switchRating({p:own})));const ranked=moves.map(x=>({...x,score:scoreAction(dex,x.move,form,foe,context)+(level==='normal'?this.rng()*18:this.rng()*4)})).sort((a,b)=>b.score-a.score);
  if(level!=='easy'&&!mega&&canAISwitch(a)&&candidates.length&&turn-this.lastSwitchTurn>(level==='hard'?1:2)&&foe.types.length){
   const next=chooseSwitch(),currentRating=switchRating({p:own});
   const canFinishFirst=moves.some(x=>damageCategory(x.move)&&estimateAttack(dex,x.move,form,foe,context)>=foe.hp&&movesFirst(context.self,foe,context,x.move.priority||0)&&hitChance(x.move,form,foe,context)>=.9);
   if(next&&level==='hard'&&['palafin','palafinmega'].includes(form.id)&&id(context.ability)==='zerotohero'&&!canFinishFirst&&!moves.some(x=>x.move.id==='flipturn'&&offense(dex,x.move,form,foe,context)>0)){this.lastSwitchTurn=turn;this.choose('switch '+(next.i+1));return;}
    if(next&&usefulSwitch({gain:switchRating(next)-currentRating,currentHP:context.hp,incoming:context.incoming,bestScore:ranked[0].score,canFinishFirst,boosts:context.boosts,difficulty:level})){
    this.lastSwitchTurn=turn;this.choose('switch '+(next.i+1));return;
   }
  }
  this.choose('move '+(ranked[0].i+1)+mega);
 }
}
