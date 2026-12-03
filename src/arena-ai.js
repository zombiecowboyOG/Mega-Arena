import {RandomPlayerAI} from '@pkmn/sim';
import {id} from './roster.js';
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
function offense(dex,m,form,foe){
 const factor=effectiveness(dex,m,foe.types);
 if(!factor)return 0;
 let power=movePower(m);if(m.multihit)power*=Array.isArray(m.multihit)?3:Number(m.multihit);
 const stat=m.category==='Physical'?form.baseStats.atk:form.baseStats.spa;
 const bulk=m.category==='Physical'?foe.baseStats?.def:foe.baseStats?.spd;
 let score=power*(m.accuracy===true?1:(m.accuracy||100)/100)*(form.types.includes(m.type)?1.5:1)*factor*(Math.max(35,stat)/Math.max(55,bulk||85));
 if(m.priority>0)score*=1.15;
 if(m.recoil)score*=.88;
 if(m.flags?.charge||m.flags?.recharge)score*=.55;
 return score;
}
export function scoreMove(dex,move,form,foe,context={}){
 const hp=context.hp??1,foeHP=foe.hp??1,hard=context.difficulty==='hard';
 if(damageCategory(move)){
  const score=offense(dex,move,form,foe);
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
  if(foe.status)return -80;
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
 if(megaName&&typeof megaName==='string'){const mega=dex.species.get(megaName);if(mega.exists)return mega;}
 return base;
}
// Uses only the AI's own request and the publicly observable opposing active species,
// HP percentage, status, typing, stat stages, and field conditions. No opponent movesets.
export class ArenaAI extends RandomPlayerAI {
 constructor(stream,dex,battleStream,{difficulty='normal',rng=Math.random}={}){
  super(stream,{mega:1});this.arenaDex=dex;this.arenaBattle=battleStream;this.difficulty=difficulty;this.rng=rng;this.lastSwitchTurn=-100;
 }
 receiveRequest(r){
  if(!r||r.wait)return;
  const party=r.side?.pokemon||[],dex=this.arenaDex,level=this.difficulty;
  const battle=this.arenaBattle.battle,ownSide=r.side?.id||'p2',foeSide=ownSide==='p1'?'p2':'p1',opponent=battle?.[foeSide]?.active?.[0];
  const visible=opponent?.illusion||opponent;
  const visibleSpecies=visible?.species;
  const foe=visibleSpecies?{types:visibleSpecies.types,baseStats:visibleSpecies.baseStats,hp:opponent.hp/opponent.maxhp,status:opponent.status,boosts:opponent.boosts}:{types:[],baseStats:{def:85,spd:85},hp:1,status:'',boosts:{}};
  const candidates=party.map((p,i)=>({p,i})).filter(({p})=>!p.active&&!fainted(p));
  const switchRating=({p})=>{const form=formFor(dex,p);if(!form.exists)return -1e6;const max=Math.max(0,...(p.moves||[]).map(n=>dex.moves.get(n)).filter(damageCategory).map(m=>offense(dex,m,form,foe)));return max*.45+hpFraction(p)*65-danger(dex,form,foe)*43;};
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
  const context={difficulty:level,hp:hpFraction(own),hasBench:candidates.length>0,boosts:self?.boosts||{},danger:danger(dex,form,foe),activeTurns:self?.activeTurns||0,protectLast:!!self?.volatiles?.stall,foeConditions:battle?.[foeSide]?.sideConditions||{},ownConditions:battle?.[ownSide]?.sideConditions||{},foeRemaining:battle?.[foeSide]?.pokemonLeft||1};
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
