import {RandomPlayerAI} from '@pkmn/sim';
import {id} from './roster.js';
import {movesFirst,tacticalScore,estimatedFraction,choosePair,guardMove,spreadMove,allySpread,setupMove,redirectMove} from './tactics.js';
import {alivePokemon,availableSwitches,megaSuffix,requestedTargets,moveChoice,switchChoices} from './doubles.js';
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
  super(stream,{mega:1});this.arenaDex=dex;this.arenaBattle=battleStream;this.difficulty=difficulty;this.rng=rng;this.lastSwitchTurn=-100;this.observedAbilities=new Map();this.observedMoves=new Map();this.observedItems=new Map();this.switchTurns=new Map();
 }
 observe(line){
  const [,kind,ident,value]=String(line).split('|');
  if(!ident||!/^p[12][a-z]?: /.test(ident))return;
  const key=ident.slice(0,2)+ident.slice(3);
  if(kind==='move'){const record=this.observedMoves.get(key)||{moves:new Set(),last:''};record.moves.add(value);record.last=value;this.observedMoves.set(key,record);}
  if(kind==='-item')this.observedItems.set(key,value);if(kind==='-enditem')this.observedItems.set(key,'');
  if(kind==='-ability'||kind==='-activate'&&String(value).startsWith('ability: '))this.observedAbilities.set(ident,id(String(value).replace(/^ability: /,'')));
  if(['detailschange','-formechange','replace'].includes(kind))this.observedAbilities.delete(ident);
 }
 receiveLine(line){this.observe(line);return super.receiveLine(line);}
 publicFoe(p,side){
  if(!p)return {types:[],baseStats:{hp:85,atk:85,def:85,spa:85,spd:85,spe:85},hp:1,boosts:{},moves:[]};
  const s=(p.illusion||p).species,abilities=Object.values(s?.abilities||{}),ident=p.toString?.()||'',key=ident.slice(0,2)+ident.slice(3);
  const known=this.observedAbilities.get(ident)||(new Set(abilities).size===1?abilities[0]:'');
  const record=this.observedMoves.get(key),item=this.observedItems.get(key);
  // Public health is a percentage, not the opposing exact HP or EV spread.
  return {types:s?.types||[],baseStats:s?.baseStats||{hp:85,atk:85,def:85,spa:85,spd:85,spe:85},hp:p.maxhp?Math.ceil(100*p.hp/p.maxhp)/100:1,status:p.status||'',boosts:p.boosts||{},ability:known,grounded:!s?.types?.includes('Flying')&&id(known)!=='levitate',item,itemKnown:this.observedItems.has(key),moves:[...(record?.moves||[])].map(n=>this.arenaDex.moves.get(n)),lastMoveCategory:record?.last?this.arenaDex.moves.get(record.last).category:'',tailwind:!!side?.sideConditions?.tailwind};
 }
 incoming(form,own,foe,ctx){
  if(!foe.types.length)return 0;
  const possible=[...foe.moves.filter(damageCategory),...foe.types.flatMap(type=>['Physical','Special'].map(category=>({id:'inferredstab',type,category,basePower:80,accuracy:100,flags:{}})))];
  const scores=possible.map(m=>offense(this.arenaDex,m,foe,{types:form.types,baseStats:form.baseStats,hp:hpFraction(own),ability:ctx.ability,grounded:ctx.grounded,boosts:ctx.boosts},{weather:ctx.weather,terrain:ctx.terrain,ability:foe.ability,status:foe.status,boosts:foe.boosts,grounded:foe.grounded}));
  return estimatedFraction(Math.max(0,...scores));
 }
 contextFor(form,p,self,foes,battle,ownSide,foeSide,mega,party,doubles=false){
  const ctx={difficulty:this.difficulty,ability:mega?form.abilities?.[0]:p.ability,status:self?.status||String(p.condition||'').split(' ')[1],charged:!!self?.volatiles?.charge,weather:battle?.field?.weather,terrain:battle?.field?.terrain,trickRoom:!!battle?.field?.pseudoWeather?.trickroom,grounded:!form.types.includes('Flying')&&id(mega?form.abilities?.[0]:p.ability)!=='levitate',hp:hpFraction(p),boosts:self?.boosts||{},activeTurns:self?.activeTurns||0,protectLast:!!self?.volatiles?.stall,hasBench:availableSwitches(party).length>0,foeRemaining:battle?.[foeSide]?.pokemonLeft||1,foeConditions:battle?.[foeSide]?.sideConditions||{},ownConditions:battle?.[ownSide]?.sideConditions||{},doubles};
  const me={baseStats:form.baseStats,speed:mega?undefined:p.stats?.spe,boosts:ctx.boosts,ability:ctx.ability,status:ctx.status,item:p.item,hp:ctx.hp,tailwind:!!ctx.ownConditions.tailwind};
  ctx.self=me;ctx.speedDisadvantage=foes.some(f=>!movesFirst(me,f,ctx));ctx.revealedSpread=foes.some(f=>f.moves.some(spreadMove));ctx.incoming=foes.reduce((sum,f)=>sum+this.incoming(form,p,f,ctx),0)*(doubles ? .65 : 1);
  ctx.residualBenefit=foes.some(f=>['tox','brn','psn'].includes(f.status))&&ctx.incoming>.15;
  return ctx;
 }
 rateSwitch(p,foes,battle,ownSide,foeSide,party){
  const form=formFor(this.arenaDex,p);if(!form.exists)return -1e6;
  const ctx=this.contextFor(form,p,null,foes,battle,ownSide,foeSide,false,party,foes.length>1);
  const best=Math.max(0,...(p.moves||[]).map(n=>this.arenaDex.moves.get(n)).filter(damageCategory).flatMap(m=>foes.map(f=>offense(this.arenaDex,m,form,f,ctx))));
  const rocks=ctx.ownConditions.stealthrock?effectiveness(this.arenaDex,{type:'Rock'},form.types)*.125:0;
  const spikes=ctx.ownConditions.spikes&&ctx.grounded ? .125 : 0;
  const entry=id(p.item)==='heavydutyboots'||id(p.ability)==='magicguard'?0:rocks+spikes;
  if(ctx.hp<=entry)return -900;
  return Math.min(240,best)*.45+ctx.hp*65-ctx.incoming*125-entry*150+(ctx.speedDisadvantage?-18:18);
 }
 receiveDoubles(r){
  if(!r||r.wait)return;
  if(r.teamPreview){this.choose('default');return;}
  const party=r.side?.pokemon||[],dex=this.arenaDex,battle=this.arenaBattle.battle,ownSide=r.side.id,foeSide=ownSide==='p1'?'p2':'p1',level=this.difficulty,turn=battle?.turn||0;
  const own=party.slice(0,2),foes=battle?.[foeSide]?.active||[],publicFoes=foes.map(p=>alivePokemon(p)?this.publicFoe(p,battle?.[foeSide]):null),visible=publicFoes.filter(Boolean);
  const rate=p=>this.rateSwitch(p,visible,battle,ownSide,foeSide,party);
  if(r.forceSwitch){this.choose(switchChoices(r.forceSwitch,party,xs=>level==='easy'?randomPick(xs,this.rng):[...xs].sort((a,b)=>rate(b.p)-rate(a.p))[0]));return;}
  const options=r.active.map((a,i)=>{
   const p=own[i];if(!a||!alivePokemon(p)||p.commanding)return [{choice:'pass',score:0}];
   const suffix=megaSuffix(a),form=formFor(dex,p,suffix?(a.canMegaEvo||a.canMegaEvoX||a.canMegaEvoY):null),self=battle?.[ownSide]?.active?.[i];
   const ctx=this.contextFor(form,p,self,visible,battle,ownSide,foeSide,!!suffix,party,true);
   const allyP=own[i^1],ally=alivePokemon(allyP)?formFor(dex,allyP):null;
   ctx.allyThreatened=ally&&visible.some(v=>danger(dex,ally,v)>=2);
   ctx.bestDamage=Math.max(0,...(a.moves||[]).filter(m=>!m.disabled).flatMap(m=>visible.map(v=>estimatedFraction(offense(dex,dex.moves.get(m.id||m.move),form,v,ctx)))));
   const allySelf=battle?.[ownSide]?.active?.[i^1],allyReq=r.active[i^1],allyMega=allyReq&&(allyReq.canMegaEvo||allyReq.canMegaEvoX||allyReq.canMegaEvoY);
   const allyForm=ally&&formFor(dex,allyP,allyMega);
   const allyCtx=allyForm&&this.contextFor(allyForm,allyP,allySelf,visible,battle,ownSide,foeSide,!!allyMega,party,true);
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
   const candidates=[];
   for(const [j,slot] of (a.moves||[]).entries()){
    if(slot.disabled)continue;
    const m=dex.moves.get(slot.id||slot.move),targets=requestedTargets(slot,i,own,foes);
    const score=v=>{const context={...ctx,danger:danger(dex,form,v)},base=scoreMove(dex,m,form,v,context);return level==='easy'?base:tacticalScore(m,base,ctx.self,v,context);};
    const add=(loc,value,damage=0,friendlyFire=0)=>candidates.push({choice:moveChoice(j+1,loc,suffix),score:value,mega:!!suffix,target:loc,damage,friendlyFire,protect:guardMove(m),helping:m.id==='helpinghand',setup:setupMove(m)?{move:m.id,hp:ctx.hp,boost:Math.max(0,ctx.boosts.atk||0,ctx.boosts.spa||0,ctx.boosts.def||0,ctx.boosts.spd||0),speedBoost:ctx.boosts.spe||0,bestDamage:ctx.bestDamage,immediateKO:visible.some(v=>v.hp<.35&&ctx.bestDamage>=v.hp),speedGain:ctx.speedDisadvantage&&['quiverdance','dragondance','agility','rockpolish','shellsmash'].includes(m.id)}:null,redirection:redirectMove(m)?redirection(m):null,status:m.category==='Status'&&loc>0,supportKey:['tailwind','trickroom','reflect','lightscreen','auroraveil','wideguard','quickguard'].includes(m.id)?m.id:''});
    if(targets!==null){
     for(const t of targets){
      if(t.empty){add(t.loc,-950);continue;}
      if(t.side==='ally'){
       const af=formFor(dex,t.p),aid=id(t.p.ability),factor=effectiveness(dex,m,af.types);
       let value=m.id==='pollenpuff'?180*(1-hpFraction(t.p))-(hpFraction(t.p)>.85?90:0):damageCategory(m)?-900:['healpulse','floralhealing'].includes(m.id)?180*(1-hpFraction(t.p)):['helpinghand','decorate','coaching'].includes(m.id)?65:-55;
       if(damageCategory(m)&&immunities[aid]?.includes(m.type)&&!['moldbreaker','teravolt','turboblaze'].includes(id(ctx.ability)))value=35;
       if(damageCategory(m)&&m.id!=='pollenpuff'&&value<0)continue;
       add(t.loc,value);
      }else{const v=publicFoes[t.position];if(v)add(t.loc,score(v),damageCategory(m)?estimatedFraction(offense(dex,m,form,v,ctx)):0);}
     }
     if(!targets.length)add(0,-1000);
    }else{
     let value=visible.length?Math.max(...visible.map(score)):0,damage=0,harm=0;
     if(damageCategory(m)&&spreadMove(m)){
      const factor=visible.length+(ally&&allySpread(m)?1:0)>1 ? .75 : 1;
      damage=visible.reduce((sum,v)=>sum+estimatedFraction(offense(dex,m,form,v,ctx))*factor,0);
      value=visible.reduce((sum,v)=>sum+Math.max(0,score(v)),0)*factor;
      if(ally&&allySpread(m)){harm=offense(dex,m,form,{types:ally.types,baseStats:ally.baseStats,ability:allyP.ability,hp:hpFraction(allyP)},ctx)*1.35;value-=harm;}
     }
     add(0,value,damage,harm);
    }
   }
   if(level==='hard'&&!suffix&&!a.trapped&&turn-(this.switchTurns.get(i)??-100)>1){
    const current=rate(p),bestMove=Math.max(-1000,...candidates.map(c=>c.score));
    for(const sw of availableSwitches(party)){const gain=rate(sw.p)-current;if(gain>35&&(ctx.incoming>=ctx.hp*.7||bestMove<25))candidates.push({choice:'switch '+sw.index,switchIndex:sw.index,score:Math.min(190,45+gain)});}
   }
   if(!candidates.length){const slot=(a.moves||[]).findIndex(m=>!m.disabled),index=Math.max(0,slot),targets=requestedTargets(a.moves?.[index],i,own,foes);return [{choice:moveChoice(index+1,targets?.[0]?.loc||0,suffix),score:-1000,mega:!!suffix}];}
   if(level==='easy')return candidates.map(c=>({...c,score:this.rng()*100}));
   const sorted=candidates.sort((a,b)=>b.score-a.score),top=sorted.slice(0,14);for(const c of sorted)if((c.setup||c.redirection)&&!top.includes(c))top.push(c);return top;
  });
  const pair=choosePair(options[0]||[{choice:'pass',score:0}],options[1]||[{choice:'pass',score:0}],{rng:this.rng,level,foes:publicFoes,own});
  if(!pair){this.choose('default');return;}
  for(const [i,p] of pair.entries())if(p.switchIndex)this.switchTurns.set(i,turn);
  this.choose(pair.map(p=>p.choice).join(', '));
 }
 receiveRequest(r){
  if(r?.active?.length>1||r?.forceSwitch?.length>1||this.arenaBattle.battle?.gameType==='doubles'){this.receiveDoubles(r);return;}
  if(!r||r.wait)return;
  const party=r.side?.pokemon||[],dex=this.arenaDex,level=this.difficulty;
  const battle=this.arenaBattle.battle,ownSide=r.side?.id||'p2',foeSide=ownSide==='p1'?'p2':'p1',opponent=battle?.[foeSide]?.active?.[0];
  const foe=this.publicFoe(opponent,battle?.[foeSide]);
  const candidates=party.map((p,i)=>({p,i})).filter(({p})=>!p.active&&!fainted(p));
  const switchRating=({p})=>this.rateSwitch(p,[foe],battle,ownSide,foeSide,party);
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
  const context=this.contextFor(form,own,self,[foe],battle,ownSide,foeSide,!!mega,party);
  context.danger=danger(dex,form,foe);context.bestDamage=Math.max(0,...moves.filter(x=>damageCategory(x.move)).map(x=>estimatedFraction(offense(dex,x.move,form,foe,context))));
  const ranked=moves.map(x=>{const base=scoreMove(dex,x.move,form,foe,context);return {...x,score:tacticalScore(x.move,base,context.self,foe,context)+(level==='normal'?this.rng()*28:this.rng()*5)}}).sort((a,b)=>b.score-a.score);
  if(level==='hard'&&!mega&&!a.trapped&&candidates.length&&turn-this.lastSwitchTurn>1&&foe.types.length){
   const next=chooseSwitch(),currentRating=switchRating({p:own});
   if(next&&switchRating(next)>currentRating+35&&(context.incoming>=context.hp*.7||ranked[0].score<25)){
    this.lastSwitchTurn=turn;this.choose('switch '+(next.i+1));return;
   }
  }
  this.choose('move '+(ranked[0].i+1)+mega);
 }
}
