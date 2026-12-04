import {RandomPlayerAI} from '@pkmn/sim';
import {id} from './roster.js';
import {alivePokemon,availableSwitches,megaSuffix,moveTargets,moveChoice,switchChoices} from './doubles.js';
const recovery=new Set(['recover','roost','softboiled','slackoff','shoreup','synthesis','moonlight','morningsun','healorder','milkdrink','strengthsap','rest']);
const setup=new Set(['dragondance','swordsdance','nastyplot','quiverdance','calmmind','bulkup','coil','shellsmash','agility','rockpolish','irondefense','amnesia','curse','growth','tailglow','workup']);
const hazards=new Set(['stealthrock','spikes','toxicspikes','stickyweb']);
const statusMoves=new Set(['toxic','willowisp','thunderwave','spore','sleeppowder','hypnosis','stunspore','glare','yawn']);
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
 if(!['moldbreaker','teravolt','turboblaze'].includes(attack)){
  if(immunities[defense]?.includes(type)||defense==='soundproof'&&move.flags?.sound||defense==='bulletproof'&&move.flags?.bullet||defense==='wonderguard'&&context.typeFactor<=1)return 0;
  if(defense==='thickfat'&&['Fire','Ice'].includes(type)||defense==='purifyingsalt'&&type==='Ghost'||defense==='waterbubble'&&type==='Fire')f*=.5;
 }
 if(attack==='adaptability'&&form.types.includes(type))f*=4/3;
 if(['hugepower','purepower'].includes(attack)&&move.category==='Physical')f*=2;
 if(attack==='strongjaw'&&move.flags?.bite)f*=1.5;
 if(attack==='ironfist'&&move.flags?.punch)f*=1.2;
 if(attack==='toughclaws'&&move.flags?.contact)f*=1.3;
 if(attack==='technician'&&move.basePower>0&&move.basePower<=60)f*=1.5;
 if(attack==='tintedlens'&&context.typeFactor<1)f*=2;
 if(attack==='pounce'&&foe.hp>=.999)f*=1.5;
 if(attack==='fourarmed'&&!move.multihit&&!move.flags?.charge&&!move.flags?.noparentalbond)f*=1.25;
 if(attack==='electromorphosis'&&context.charged&&type==='Electric')f*=2;
 if(attack==='rockhead'&&move.recoil)f*=1/.88;
 if(attack==='guts'&&context.status&&move.category==='Physical')f*=1.5;
 if(context.status==='brn'&&move.category==='Physical'&&attack!=='guts'&&move.id!=='facade')f*=.5;
 if(['raindance','primordialsea'].includes(context.weather)){if(type==='Water')f*=1.5;if(type==='Fire')f*=context.weather==='primordialsea'?0:.5;}
 if(['sunnyday','desolateland'].includes(context.weather)){if(type==='Fire')f*=1.5;if(type==='Water')f*=context.weather==='desolateland'?0:.5;}
 if(context.terrain==='electricterrain'&&type==='Electric'&&context.grounded)f*=1.3;
 if(context.terrain==='grassyterrain'&&type==='Grass'&&context.grounded)f*=1.3;
 if(context.terrain==='psychicterrain'&&type==='Psychic'&&context.grounded)f*=1.3;
 if(context.terrain==='psychicterrain'&&move.priority>0&&foe.grounded)return 0;
 if(context.terrain==='mistyterrain'&&type==='Dragon'&&foe.grounded)f*=.5;
 const physical=move.category==='Physical';
 f*=stage(context.boosts?.[physical?'atk':'spa']||0)/stage(foe.boosts?.[physical?'def':'spd']||0);
 return f;
}
function offense(dex,m,form,foe,context={}){
 const factor=effectiveness(dex,m,foe.types);
 if(!factor)return 0;
 let power=movePower(m);if(m.multihit)power*=Array.isArray(m.multihit)?3:Number(m.multihit);
 const stat=m.category==='Physical'?form.baseStats.atk:form.baseStats.spa;
 const bulk=m.category==='Physical'?foe.baseStats?.def:foe.baseStats?.spd;
 let score=power*(m.accuracy===true?1:(m.accuracy||100)/100)*(form.types.includes(m.type)?1.5:1)*factor*(Math.max(35,stat)/Math.max(55,bulk||85));
 if(m.priority>0)score*=1.15;
 if(m.recoil)score*=.88;
 if(m.flags?.charge||m.flags?.recharge)score*=.55;
 return score*abilityFactor(m,form,foe,{...context,typeFactor:factor});
}
export function scoreMove(dex,move,form,foe,context={}){
 const hp=context.hp??1,foeHP=foe.hp??1,hard=context.difficulty==='hard';
 if(damageCategory(move)){
  const score=offense(dex,move,form,foe,context);
  if(!score)return -1000;
  let total=score;
  if(hard&&foeHP<.28&&move.priority>0)total+=45;
  if(hard&&['uturn','voltswitch','flipturn'].includes(move.id)&&context.hasBench)total+=12;
  if(hard&&move.id==='knockoff')total+=10;
  if(move.id==='fakeout'&&context.activeTurns>1)return -1000;
  if(['explosion','selfdestruct','mistyexplosion','finalgambit'].includes(move.id)&&hp>.3)total*=.22;
  if(['suckerpunch','thunderclap'].includes(move.id))total*=.82;
  if(move.id==='lastresort')return -1000;
  return total;
 }
 if(recovery.has(move.id))return hp<.34?230:hp<.60?hard?130:95:hp<.8?35:-60;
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
// Uses only the AI's own request and the publicly observable opposing active species,
// HP percentage, status, typing, stat stages, and field conditions. No opponent movesets.
export class ArenaAI extends RandomPlayerAI {
 constructor(stream,dex,battleStream,{difficulty='normal',rng=Math.random}={}){
  super(stream,{mega:1});this.arenaDex=dex;this.arenaBattle=battleStream;this.difficulty=difficulty;this.rng=rng;this.lastSwitchTurn=-100;this.observedAbilities=new Map();
 }
 observe(line){
  const [,kind,ident,value]=String(line).split('|');
  if(!ident||!/^p[12][a-z]?: /.test(ident))return;
  if(kind==='-ability'||kind==='-activate'&&String(value).startsWith('ability: '))this.observedAbilities.set(ident,id(String(value).replace(/^ability: /,'')));
  if(['detailschange','-formechange','replace'].includes(kind))this.observedAbilities.delete(ident);
 }
 receiveLine(line){this.observe(line);return super.receiveLine(line);}
 receiveDoubles(r){
  if(!r||r.wait)return;
  if(r.teamPreview){this.choose('default');return;}
  const party=r.side?.pokemon||[],dex=this.arenaDex,battle=this.arenaBattle.battle,ownSide=r.side.id,foeSide=ownSide==='p1'?'p2':'p1',level=this.difficulty;
  const own=party.slice(0,2),foes=battle?.[foeSide]?.active||[];
  const publicFoe=p=>{
   const s=(p?.illusion||p)?.species,abilities=Object.values(s?.abilities||{}),observed=this.observedAbilities.get(p?.toString?.()),known=observed||(new Set(abilities).size===1?abilities[0]:'');
   return {types:s?.types||[],baseStats:s?.baseStats||{def:85,spd:85},hp:p?.maxhp?p.hp/p.maxhp:1,status:p?.status||'',boosts:p?.boosts||{},ability:known,grounded:!s?.types?.includes('Flying')&&id(known)!=='levitate'};
  };
  const visible=foes.filter(alivePokemon).map(publicFoe);
  const rate=p=>{const f=formFor(dex,p);return hpFraction(p)*60+Math.max(0,...(p.moves||[]).flatMap(n=>visible.map(v=>offense(dex,dex.moves.get(n),f,v,{ability:p.ability}))))*.35-Math.max(1,...visible.map(v=>danger(dex,f,v)))*30;};
  if(r.forceSwitch){this.choose(switchChoices(r.forceSwitch,party,xs=>level==='easy'?randomPick(xs,this.rng):[...xs].sort((a,b)=>rate(b.p)-rate(a.p))[0]));return;}
  let usedMega=false;const usedSwitches=[];
  const choices=r.active.map((a,i)=>{
   const p=own[i];if(!a||!alivePokemon(p)||p.commanding)return 'pass';
   const suffix=usedMega?'':megaSuffix(a),form=formFor(dex,p,suffix?(a.canMegaEvo||a.canMegaEvoX||a.canMegaEvoY):null);
   const self=battle?.[ownSide]?.active?.[i];
   const ctx={difficulty:level,ability:suffix?form.abilities?.[0]:p.ability,status:self?.status,charged:!!self?.volatiles?.charge,weather:battle?.field?.weather,terrain:battle?.field?.terrain,grounded:!form.types.includes('Flying')&&id(p.ability||'')!=='levitate',hp:hpFraction(p),boosts:self?.boosts||{},activeTurns:self?.activeTurns||0,protectLast:!!self?.volatiles?.stall,hasBench:availableSwitches(party).length>0,foeRemaining:battle?.[foeSide]?.pokemonLeft||1};
   const candidates=[];
   for(const [j,slot] of (a.moves||[]).entries()){
    if(slot.disabled)continue;
    const m=dex.moves.get(slot.id||slot.move),targets=moveTargets(slot.target||m.target,i,own,foes);
    const score=v=>scoreMove(dex,m,form,v,{...ctx,danger:danger(dex,form,v)});
    if(targets!==null){
     for(const t of targets){
      if(t.side==='ally'){
       const ally=dex.species.get(String(t.p.details||'').split(',')[0]);
       let value=damageCategory(m)?-900:['heal pulse','floral healing'].includes(m.name.toLowerCase())?120*(1-hpFraction(t.p)):['helpinghand','decorate','coaching','howl'].includes(m.id)?85:-25;
       if(damageCategory(m)&&['Water Absorb','Volt Absorb','Flash Fire','Storm Drain','Lightning Rod','Sap Sipper','Motor Drive'].includes(t.p.ability)&&abilityFactor(m,form,{types:ally.types,ability:t.p.ability},{...ctx,typeFactor:effectiveness(dex,m,ally.types)})===0)value=15;
       if(damageCategory(m)&&value<0)continue;
       candidates.push({choice:moveChoice(j+1,t.loc,suffix),score:value});
      }else candidates.push({choice:moveChoice(j+1,t.loc,suffix),score:score(publicFoe(t.p))});
     }
     if(!targets.length)candidates.push({choice:moveChoice(j+1,0,suffix),score:-1000});
    }else{
     let value=visible.length?Math.max(...visible.map(score)):0;
     if(damageCategory(m)&&['allAdjacent','allAdjacentFoes','all'].includes(m.target)){
      value=visible.reduce((sum,v)=>sum+Math.max(0,score(v)),0)*(visible.length>1?.75:1);
      if(['allAdjacent','all'].includes(m.target)&&alivePokemon(own[i^1])){
       const ally=formFor(dex,own[i^1]);
       const harm=offense(dex,m,form,{types:ally.types,baseStats:ally.baseStats,ability:own[i^1].ability},ctx);
       value-=harm*1.15;
      }
     }
     if(['protect','detect'].includes(m.id))value=ctx.protectLast?-90:ctx.hp<.3?95:20;
     candidates.push({choice:moveChoice(j+1,0,suffix),score:value});
    }
   }
   const switches=availableSwitches(party,usedSwitches);
   if(!a.trapped&&switches.length&&(!candidates.length||level==='hard'&&Math.max(...candidates.map(c=>c.score))<0)){
    const pick=[...switches].sort((a,b)=>rate(b.p)-rate(a.p))[0];usedSwitches.push(pick.index);return 'switch '+pick.index;
   }
   const pick=level==='easy'?randomPick(candidates,this.rng):candidates.map(c=>({...c,score:c.score+this.rng()*(level==='normal'?22:5)})).sort((a,b)=>b.score-a.score)[0];
   if(suffix)usedMega=true;
   return pick?.choice||'move 1'+suffix;
  });
  this.choose(choices.join(', '));
 }
 receiveRequest(r){
  if(r?.active?.length>1||r?.forceSwitch?.length>1||this.arenaBattle.battle?.gameType==='doubles'){this.receiveDoubles(r);return;}
  if(!r||r.wait)return;
  const party=r.side?.pokemon||[],dex=this.arenaDex,level=this.difficulty;
  const battle=this.arenaBattle.battle,ownSide=r.side?.id||'p2',foeSide=ownSide==='p1'?'p2':'p1',opponent=battle?.[foeSide]?.active?.[0];
  const visible=opponent?.illusion||opponent;
  const visibleSpecies=visible?.species;
  const abilities=visibleSpecies?Object.values(visibleSpecies.abilities||{}):[];const observed=this.observedAbilities.get(opponent?.toString?.());const knownAbility=observed||(new Set(abilities).size===1?abilities[0]:'');
  const foe=visibleSpecies?{types:visibleSpecies.types,baseStats:visibleSpecies.baseStats,hp:opponent.hp/opponent.maxhp,status:opponent.status,boosts:opponent.boosts,ability:knownAbility,grounded:!visibleSpecies.types.includes('Flying')&&id(knownAbility)!=='levitate'}:{types:[],baseStats:{def:85,spd:85},hp:1,status:'',boosts:{}};
  const candidates=party.map((p,i)=>({p,i})).filter(({p})=>!p.active&&!fainted(p));
  const switchRating=({p})=>{const form=formFor(dex,p);if(!form.exists)return -1e6;const max=Math.max(0,...(p.moves||[]).map(n=>dex.moves.get(n)).filter(damageCategory).map(m=>offense(dex,m,form,foe,{ability:p.ability,weather:battle?.field?.weather,terrain:battle?.field?.terrain})));return max*.45+hpFraction(p)*65-danger(dex,form,foe)*43;};
  const chooseSwitch=()=>level==='easy'||!foe.types.length?randomPick(candidates,this.rng):[...candidates].sort((a,b)=>switchRating(b)-switchRating(a))[0];
  if(r.teamPreview){this.choose('default');return;}
  if(r.forceSwitch){const pick=chooseSwitch();this.choose(pick?'switch '+(pick.i+1):'pass');return;}
  const a=r.active?.[0],own=party.find(p=>p.active)||party[0];
  if(!a||!own)return;
  const mega=a.canMegaEvo?' mega':a.canMegaEvoX?' megax':a.canMegaEvoY?' megay':'';
  const form=formFor(dex,own,a.canMegaEvo||a.canMegaEvoX||a.canMegaEvoY);
  const moves=(a.moves||[]).map((slot,i)=>({slot,i,move:dex.moves.get(slot.id||slot.move)})).filter(x=>!x.slot.disabled);
  if(!moves.length){const pick=chooseSwitch();this.choose(pick?'switch '+(pick.i+1):'move 1'+mega);return;}
  if(level==='easy'){this.choose('move '+(randomPick(moves,this.rng).i+1)+mega);return;}
  const self=battle?.[ownSide]?.active?.[0],turn=battle?.turn||0;
  const context={difficulty:level,ability:mega?form.abilities?.[0]:own.ability,status:self?.status,charged:!!self?.volatiles?.charge,weather:battle?.field?.weather,terrain:battle?.field?.terrain,grounded:!form.types.includes('Flying')&&id(mega?form.abilities?.[0]:own.ability)!=='levitate',hp:hpFraction(own),hasBench:candidates.length>0,boosts:self?.boosts||{},danger:danger(dex,form,foe),activeTurns:self?.activeTurns||0,protectLast:!!self?.volatiles?.stall,foeConditions:battle?.[foeSide]?.sideConditions||{},ownConditions:battle?.[ownSide]?.sideConditions||{},foeRemaining:battle?.[foeSide]?.pokemonLeft||1};
  const ranked=moves.map(x=>({...x,score:scoreMove(dex,x.move,form,foe,context)+(level==='normal'?this.rng()*22:this.rng()*5)})).sort((a,b)=>b.score-a.score);
  if(level==='hard'&&!mega&&!a.trapped&&candidates.length&&turn-this.lastSwitchTurn>1&&foe.types.length){
   const next=chooseSwitch(),currentRating=switchRating({p:own});
   if(next&&switchRating(next)>currentRating+45&&(context.danger>=2||ranked[0].score<30)){
    this.lastSwitchTurn=turn;this.choose('switch '+(next.i+1));return;
   }
  }
  this.choose('move '+(ranked[0].i+1)+mega);
 }
}
