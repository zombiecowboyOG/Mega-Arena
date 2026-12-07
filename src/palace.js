import {alivePokemon,megaSuffix,requestedTargets,moveChoice} from './doubles.js';
// Emerald Battle Palace numerical nature preferences: attack / defense / support.
// First triple is healthy, second triple is below half HP.
// Reference: https://bulbapedia.bulbagarden.net/wiki/Battle_Palace
export const palaceNatures=Object.freeze({
 hardy:[61,7,32,61,7,32],lonely:[20,25,55,84,8,8],brave:[70,15,15,32,60,8],adamant:[38,31,31,70,15,15],naughty:[20,70,10,70,22,8],
 bold:[30,20,50,32,58,10],docile:[56,22,22,56,22,22],relaxed:[25,15,60,75,15,10],impish:[69,6,25,28,55,17],lax:[35,10,55,29,6,65],
 timid:[62,10,28,30,20,50],hasty:[58,37,5,88,6,6],serious:[34,11,55,29,11,60],jolly:[35,5,60,35,60,5],naive:[56,22,22,56,22,22],
 modest:[35,45,20,34,60,6],mild:[44,50,6,34,6,60],quiet:[56,22,22,56,22,22],bashful:[30,58,12,30,58,12],rash:[30,13,57,27,6,67],
 calm:[40,50,10,25,62,13],gentle:[18,70,12,90,5,5],sassy:[88,6,6,22,20,58],careful:[42,50,8,42,5,53],quirky:[56,22,22,56,22,22]
});
const key=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const randomPick=(xs,rng)=>xs[Math.min(xs.length-1,Math.floor(rng()*xs.length))];
const highHP=new Set('hardy lonely adamant relaxed impish lax jolly mild rash calm gentle quirky'.split(' '));
const randomTarget=new Set(['docile','naive']);
export const palaceWeights=(nature,hp=1)=>(palaceNatures[key(nature)]||palaceNatures.serious).slice(hp<.5?3:0,hp<.5?6:3);
// Apply the original three categories to modern moves: counterattacks are
// support, self/ally/side recovery or buffs are defense, other status is support.
export function palaceCategory(move){
 if(['counter','mirrorcoat','metalburst','comeuppance'].includes(move.id))return 2;
 if(move.category!=='Status')return 0;
 if(['self','allySide','adjacentAlly','adjacentAllyOrSelf','allies'].includes(move.target)&&!['sleeptalk','metronome','assist','copycat','naturepower','mirrormove','psychup','snatch','magiccoat','curse'].includes(move.id))return 1;
 return 2;
}
export function palaceSlotChoice(dex,r,battle,index,{rng=Math.random,allowMega=true}={}){
 const party=r.side?.pokemon||[],own=party.slice(0,battle.gameType==='doubles'?2:1),a=r.active?.[index],p=own[index],side=battle[r.side.id],mon=side?.active?.[index];
 if(!a||!alivePokemon(p)||p.commanding)return {choice:'pass',category:null,mega:false};
 const nature=mon?.set?.nature||'Serious',hp=mon?.maxhp?mon.hp/mon.maxhp:1,weights=palaceWeights(nature,hp);
 const slots=(a.moves||[]).flatMap((slot,i)=>slot.disabled||slot.pp===0?[]:[{slot,i,category:palaceCategory(dex.moves.get(slot.id||slot.move))}]);
 if(!slots.length)return {choice:'move 1',category:null,mega:false};
 const roll=rng()*100,category=roll<weights[0]?0:roll<weights[0]+weights[1]?1:2,preferred=slots.filter(x=>x.category===category);
 // Adaptation: fall back to a legal move instead of skipping a turn when a
 // modern moveset lacks the chosen category, avoiding indefinite idle loops.
 const selected=randomPick(preferred.length?preferred:slots,rng),suffix=allowMega?megaSuffix(a):'';
 let loc=0;
 if(battle.gameType==='doubles'){
  const foes=battle[r.side.id==='p1'?'p2':'p1']?.active||[];
  const targets=requestedTargets(selected.slot,index,own,foes);
  if(targets?.length){
   const enemy=targets.filter(t=>t.side==='foe'&&!t.empty),valid=targets.filter(t=>!t.empty);
   if(enemy.length){
    const rank=t=>t.p?.maxhp?Math.ceil(100*t.p.hp/t.p.maxhp):100;
    const direction=highHP.has(key(nature))?-1:1;
    const ranked=[...enemy].sort((a,b)=>direction*(rank(a)-rank(b)));
    loc=(randomTarget.has(key(nature))?randomPick(enemy,rng):randomPick(ranked.filter(t=>rank(t)===rank(ranked[0])),rng)).loc;
   }else loc=randomPick(valid.length?valid:targets,rng).loc;
  }
 }
 return {choice:moveChoice(selected.i+1,loc,suffix),category:selected.category,mega:!!suffix};
}
export function palaceTurnChoice(dex,r,battle,rng=Math.random){
 let mega=false;
 return (r.active||[]).map((_,i)=>{const action=palaceSlotChoice(dex,r,battle,i,{rng,allowMega:!mega});mega ||= action.mega;return action.choice;}).join(', ');
}
