// Battle Royal is distinct from the Z-A Royale ladder. It ends after a
// trainer loses their last Pokémon, once the current simulator update resolves.
import {id} from './roster.js';
import {multiPartners} from './multi-battle.js';
export const royalDifficulties=['normal','hard'];
export const royalSides=['p1','p2','p3','p4'];
export function royalOpponents(pool,rng=Math.random){
 const options=multiPartners(pool),out=[];
 while(options.length&&out.length<3)out.push(options.splice(Math.min(options.length-1,Math.floor(rng()*options.length)),1)[0]);
 if(out.length!==3)throw Error('Three distinct eligible trainers are required.');
 return out;
}
export function createRoyalScoring(){
 const kos=Object.fromEntries(royalSides.map(k=>[k,0])),seen=new Set();
 return {faint(target,source){
  if(!target||seen.has(target))return;
  seen.add(target);
  const victim=target.side?.id,attacker=source?.side?.id;
  if(royalSides.includes(attacker)&&royalSides.includes(victim)&&attacker!==victim)kos[attacker]++;
 },standings(battle){
  return royalSides.map(side=>{
   const team=battle.sides.find(s=>s.id===side)?.pokemon||[];
   const remaining=team.filter(p=>!p.fainted&&p.hp>0);
   const hp=remaining.reduce((sum,p)=>sum+p.hp/p.maxhp,0);
   return {side,kos:kos[side],remaining:remaining.length,hp,score:kos[side]+remaining.length};
  }).sort((a,b)=>b.score-a.score||b.remaining-a.remaining||b.hp-a.hp);
 },get kos(){return {...kos};}};
}
export function royalResult(rows){
 if(rows.length!==4||!rows.some(r=>r.remaining===0))return null;
 const [a,b]=rows;const tied=a.score===b.score&&a.remaining===b.remaining&&Math.abs(a.hp-b.hp)<1e-9;
 const winners=rows.filter(x=>x.score===a.score&&x.remaining===a.remaining&&Math.abs(x.hp-a.hp)<1e-9).map(x=>x.side);
 return {rows,winners,outcome:winners.includes('p1')?(tied?'draw':'win'):'loss'};
}
const outcomes=['win','loss','draw','forfeit'],count=n=>Number.isSafeInteger(n)&&n>=0;
export const freshRoyal=()=>({version:1,records:{}});
export function validRoyal(p){
 return !!p&&p.version===1&&p.records&&!Array.isArray(p.records)&&typeof p.records==='object'&&Object.entries(p.records).every(([k,r])=>royalDifficulties.includes(k)&&r&&outcomes.every(x=>count(r[x]))&&(r.win===0?r.first===undefined:r.first&&Array.isArray(r.first.team)&&r.first.team.length===3&&r.first.team.every(x=>/^[a-z0-9]+$/.test(x))&&/^[a-z0-9]+$/.test(r.first.mega)));
}
export function finishRoyal(p,difficulty,outcome,team,mega){
 if(!royalDifficulties.includes(difficulty)||!outcomes.includes(outcome))return p;
 const old=p.records[difficulty]||{win:0,loss:0,draw:0,forfeit:0},next={...old,[outcome]:old[outcome]+1};
 if(outcome==='win'&&!old.win)next.first={team:team.map(s=>id(s.species)),mega};
 return {...p,records:{...p.records,[difficulty]:next}};
}
export function royalRewards(p){
 return validRoyal(p)?Object.entries(p.records).filter(([,r])=>r.win>0).map(([k,r])=>({key:'pwt:battleroyal:'+k,label:'Battle Royal · '+(k==='hard'?'Hard':'Normal'),team:r.first.team,mega:r.first.mega,pokemon:k==='hard'?2:1,megas:1})):[];
}
