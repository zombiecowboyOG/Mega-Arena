import {id} from './roster.js';
import {coherentMoves} from './randbats.js';
import {doublesRoleBonus,protectedDoubles} from './doubles-role-score.js';
const guard=new Set(['protect','detect','spikyshield','kingsshield','banefulbunker','obstruct','silktrap','burningbulwark']);
const setup=new Set(['quiverdance','dragondance','swordsdance','nastyplot','calmmind','bulkup','coil','shellsmash','bellydrum','growth','shiftgear','victorydance','takeheart','irondefense','clangoroussoul']);
const recovery=new Set(['recover','roost','softboiled','slackoff','shoreup','strengthsap','synthesis','moonlight','morningsun','milkdrink','healorder','wish']);
const disruption=new Set(['spore','sleeppowder','willowisp','thunderwave','glare','taunt','encore','haze','clearsmog','yawn','disable','imprison']);
const speedControl=new Set(['tailwind','trickroom','icywind','electroweb','thunderwave','glare','bulldoze','stringshot']);
const allySupport=new Set(['followme','ragepowder','helpinghand','wideguard','quickguard','pollenpuff','healpulse','floralhealing','lifedew','decorate','coaching','lunarblessing','afteryou']);
const pivot=new Set(['uturn','voltswitch','flipturn','partingshot']);
const lowValue=new Set(['stealthrock','spikes','toxicspikes','stickyweb','defog','rapidspin','toxic','substitute','rest','sleeptalk','memento','dragon tail'.replace(' ',''),'roar','whirlwind']);
const damage=m=>m.category==='Physical'||m.category==='Special';
const slowNature=new Set(['Brave','Quiet','Relaxed','Sassy']);
const lockedItem=s=>['choiceband','choicespecs','choicescarf','assaultvest'].includes(id(s));
const safeAlternatives={earthquake:['High Horsepower','Stomping Tantrum','Earth Power'],surf:['Muddy Water','Hydro Pump','Scald'],sludgewave:['Sludge Bomb'],discharge:['Thunderbolt','Electroweb'],bulldoze:['Icy Wind','Electroweb','High Horsepower']};
function fallbackRole(p,original){
 const status=original.moves;
 return p.sourceRole||((p.role==='fastSupport'||p.role.endsWith('wall'))?'Doubles Support':status.some(n=>setup.has(id(n)))?'Doubles Setup Sweeper':p.role.startsWith('bulky')?'Doubles Bulky Attacker':'Doubles Fast Attacker');
}
export function reviewDoublesFallback(dex,p,singles,form,pool){
 if(protectedDoubles.has(p.id)||p.set.moves.length<4||p.source==='Arena item-dependent competitive exception')return p;
 const s=p.set,ability=p.megaAbility||s.ability,role=fallbackRole(p,singles.set);
 const candidates=new Set([...s.moves,...singles.set.moves]);
 const legal=n=>{const m=dex.moves.get(n);return m.exists&&pool.has(m.id)&&(!m.isNonstandard||['Past','Unobtainable'].includes(m.isNonstandard));};
 for(const n of [...s.moves,...singles.set.moves])for(const alt of safeAlternatives[id(n)]||[])if(legal(alt))candidates.add(alt);
 for(const n of ['Protect','Fake Out','Tailwind','Trick Room','Helping Hand','Wide Guard','Follow Me','Rage Powder','Icy Wind','Electroweb','Snarl','Encore','Taunt','Expanding Force','Pollen Puff'])if(legal(n))candidates.add(n);
 const ms=[...candidates].filter(legal).map(n=>dex.moves.get(n));
 const fixed=id(form.requiredMove||''),originalIds=new Set(singles.set.moves.map(id));
 const cat=form.baseStats.atk>form.baseStats.spa||['hugepower','purepower'].includes(id(ability))?'Physical':'Special';
 const independent=new Set(['fakeout','knockoff','uturn','voltswitch','flipturn','icywind','electroweb','snarl','bodypress','foulplay','nightshade','seismictoss','superfang','pollenpuff']);
 function score(moves){
  const ids=new Set(moves.map(m=>m.id)),attacks=moves.filter(damage),types=new Set(attacks.map(m=>m.type));
  if(fixed&&!ids.has(fixed)||!attacks.length||!coherentMoves(dex,moves.map(m=>m.name),ability,s.item,form.types))return -Infinity;
  if(!attacks.some(m=>form.types.includes(m.type))&&s.moves.some(n=>form.types.includes(dex.moves.get(n).type)))return -Infinity;
  let value=doublesRoleBonus(moves,form,role,ability,s.item);
  for(const m of moves){
   if(originalIds.has(m.id))value+=8;
   if(damage(m)){
    value+=(m.basePower||65)/10*(m.accuracy===true?1:(m.accuracy||100)/100)+(form.types.includes(m.type)?10:0);
    if(m.category!==cat&&!independent.has(m.id))value-=10;
    if(m.flags?.charge&&!['solarbeam','solarblade'].includes(m.id)&&id(s.item)!=='powerherb')value-=16;
   }else if(setup.has(m.id)||recovery.has(m.id)||disruption.has(m.id))value+=10;
   else if(guard.has(m.id))value+=10;
  }
  value+=types.size*4;
  if(attacks.length<2&&!/support|setup/i.test(role))value-=20;
  if(!lockedItem(s.item)&&!moves.some(m=>guard.has(m.id))&&pool.has('protect'))value-=9;
  // Avoid introducing dependencies absent from a self-contained set.
  if(ids.has('trickroom')&&ids.has('tailwind'))value-=30;
  if(ids.has('trickroom')&&form.baseStats.spe>80&&!originalIds.has('trickroom'))value-=30;
  if(ids.has('expandingforce')&&id(ability)!=='psychicsurge'&&!originalIds.has('expandingforce'))value-=12;
  if(moves.filter(m=>setup.has(m.id)).length>1)value-=25;
  return value;
 }
 let best=s.moves.map(n=>dex.moves.get(n)),bestScore=score(best);
 for(let i=0;i<ms.length;i++)for(let j=i+1;j<ms.length;j++)for(let k=j+1;k<ms.length;k++)for(let l=k+1;l<ms.length;l++){
  const chosen=[ms[i],ms[j],ms[k],ms[l]],v=score(chosen);
  if(v>bestScore){best=chosen;bestScore=v;}
 }
 const moves=best.map(m=>m.name);
 if(moves.join('|')===s.moves.join('|'))return p;
 const set={...s,moves};
 if(set.ivs){set.ivs={...set.ivs,atk:best.some(m=>m.category==='Physical'&&!['bodypress','foulplay'].includes(m.id))?31:0};
  if(slowNature.has(set.nature)||best.some(m=>m.id==='gyroball'||m.id==='trickroom'&&form.baseStats.spe<=65))set.ivs.spe=0;
 }
 return {...p,set,sourceRole:role,review:[...(p.review||[]),'Role-aware doubles fallback']};
}

// Targeted final pass on the eight actionable findings of the 840-set audit.
// Keep explicit sets outside the heuristic scorer so signature STAB cannot be
// displaced by generic support bonuses. Do not alter Singles or custom Megas.
const plateSupport=new Set(['arceusfairy','arceusgrass','arceuspsychic','arceussteel','arceuswater']);
export function finalizeDoublesReview(dex,p,form,pool){
 let moves,nature,evs,role,sourceRole,atk=0;
 if(plateSupport.has(p.id)){
  moves=['Judgment','Tailwind','Recover',p.id==='arceuswater'?'Will-O-Wisp':'Taunt'];
  nature='Bold';evs={hp:252,def:252,spd:4};role='physicalwall';sourceRole='Doubles Support';
 }else if(p.id==='silvallyelectric'){
  moves=['Multi-Attack','U-turn','Tailwind','Protect'];
  nature='Impish';evs={hp:252,def:252,spd:4};role='physicalwall';sourceRole='Doubles Support';atk=31;
 }else if(p.id==='silvallyghost'){
  const coverage=['Rock Slide','Crunch','Flame Charge'].find(n=>pool.has(id(n))&&dex.moves.get(n).exists);
  moves=['Multi-Attack','Swords Dance',coverage,'Protect'];
  nature='Jolly';evs={atk:252,spe:252,spd:4};role='physical';sourceRole='Doubles Setup Sweeper';atk=31;
 }else if(p.id==='deoxysdefense'){
  moves=['Icy Wind','Night Shade','Recover','Taunt'];
  nature='Timid';evs={hp:252,spe:252,def:4};role='fastSupport';sourceRole='Doubles Support';
 }else return p;
 if(!moves.every(n=>n&&pool.has(id(n))&&dex.moves.get(n).exists)||!coherentMoves(dex,moves,p.megaAbility||p.set.ability,p.set.item,form.types))throw Error('Invalid final Doubles review: '+p.id);
 return {...p,role,sourceRole,set:{...p.set,moves,nature,evs,ivs:{hp:31,atk,def:31,spa:31,spd:31,spe:31}},review:[...(p.review||[]),'Resolve individual Doubles audit finding']};
}
