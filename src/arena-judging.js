// Arena-specific judging uses real simulator events, never estimates from the
// UI. Three complete turns with the same living matchup trigger a verdict.
const active=b=>b.sides.map(s=>s.active.filter(p=>p&&p.hp>0&&!p.fainted));
const same=(a,b)=>a&&a.length===b.length&&a.every((side,i)=>side.length===b[i].length&&side.every(p=>b[i].includes(p)));
const average=xs=>xs.length?xs.reduce((n,p)=>n+p.hp/p.maxhp,0)/xs.length:0;
const pair=(a,b)=>a>b?[2,0]:a<b?[0,2]:[1,1];
const label=(x)=>x===0?'Player':'Opponent';
export function judgeArenaScores(mind,skill,body){
 const categories={mind:pair(...mind),skill:pair(...skill),body:pair(...body)};
 const total=[0,0];for(const points of Object.values(categories))for(let i=0;i<2;i++)total[i]+=points[i];
 return {categories,total,losers:total[0]===total[1]?[0,1]:total[0]>total[1]?[1]:[0]};
}
export function createArenaJudge(battle){
 let lineup=null,rounds=0,turn=-1,resolved=-1,mind=[0,0],skill=[0,0],attempts=new Set(),hits=new Set();
 const tell=text=>battle.add('message','Arena judging: '+text);
 function reset(next){lineup=next;rounds=0;mind=[0,0];skill=[0,0];}
 function beforeTurn(){
  if(turn===battle.turn)return;
  turn=battle.turn;attempts=new Set();hits=new Set();
  const next=active(battle);if(!same(lineup,next))reset(next);
  tell('Round '+(rounds+1)+'/3 · Mind '+mind.join('–')+' · Skill '+skill.join('–'));
 }
 function attack(pokemon,move){
  if(!pokemon||move?.category==='Status'||attempts.has(pokemon))return;
  attempts.add(pokemon);mind[pokemon.side.n]++;
 }
 function hit(damage,target,source,move){
  if(!damage||!source||target.side===source.side||move?.effectType!=='Move'||move.category==='Status'||hits.has(source))return;
  hits.add(source);skill[source.side.n]++;
 }
 function residual(){
  if(resolved===battle.turn||battle.ended)return;resolved=battle.turn;
  const now=active(battle);
  if(!same(lineup,now)||now.some(x=>!x.length)){reset(now);return;}
  if(++rounds<3)return;
  const body=now.map(xs=>Math.round(100000*average(xs)));
  const result=judgeArenaScores(mind,skill,body),c=result.categories;
  tell('Verdict — Mind '+c.mind.join('–')+', Skill '+c.skill.join('–')+', Body '+c.body.join('–')+'; total '+result.total.join('–')+'. '+(result.losers.length===2?'Both sides lose their active Pokémon.':label(result.losers[0])+' loses the active matchup.'));
  // Faint through the normal queue so replacements, battle results and
  // protocol are handled by the standard engine.
  for(const side of result.losers)for(const mon of now[side])mon.faint();
  reset(null);
 }
 return {beforeTurn,attack,hit,residual};
}
// Voluntary switching and explicit switch-inducing moves are disabled.
// Forced switches from items/abilities are still legal and reset judging.
export const arenaRestrictedMove=m=>!!(m?.selfSwitch||m?.forceSwitch||m?.id==='revivalblessing');
