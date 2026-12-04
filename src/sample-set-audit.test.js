import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,id} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {coherentMoves} from './randbats.js';
import {effectiveMoveType} from './preset-review.js';
import {validateTeam} from './validation.js';

// Review candidates, not blanket bans. Off-category attacks can be intentional,
// especially on mixed attackers; no generated or curated moves are changed here.
const utilityDamage=new Set(['uturn','voltswitch','flipturn','rapidspin','mortalspin','knockoff','fakeout','nuzzle','icywind','electroweb','snarl','chillingwater','foulplay','bodypress','seismictoss','nightshade','superfang','naturesmadness','ruination','counter','mirrorcoat','metalburst','endeavor','finalgambit']);
function audit(dex,p,format){
 const s=p.set,form=dex.species.get(p.label),bs=form.baseStats,ms=s.moves.map(n=>dex.moves.get(n)),a=id(p.megaAbility||s.ability),item=id(s.item),ev=s.evs||{},iv=s.ivs||{},nature=dex.natures.get(s.nature),flags=[];
 const attacks=ms.filter(m=>m.category==='Physical'||m.category==='Special');
 const direct=attacks.filter(m=>!utilityDamage.has(m.id));
 const relevant=direct.length?direct:attacks;
 const has=m=>ms.some(x=>x.id===m),flag=(code,detail)=>flags.push({code,detail});
 const effectiveType=m=>effectiveMoveType(m,form,dex.items.get(s.item),p.megaAbility||s.ability);
 if(!coherentMoves(dex,s.moves,p.megaAbility||s.ability,s.item,form.types))flag('dependency','Review item, ability or move combination');
 for(const m of direct){
  const stat=m.category==='Physical'?'atk':'spa',other=stat==='atk'?'spa':'atk';
  if(nature.minus===stat&&bs[stat]>=90&&bs[other]<bs[stat]*1.35)flag('nature-conflict',m.name+' uses reduced '+stat);
  if((ev[stat]||0)<=4&&(ev[other]||0)>=200&&bs[stat]<bs[other]*.7)flag('weak-off-category',m.name+' uses a substantially weaker, uninvested attack stat');
  if(m.flags?.charge&&!['solarbeam','solarblade'].includes(m.id)&&item!=='powerherb'&&!['electroshot','geomancy'].includes(m.id))flag('charge-without-herb',m.name);
  if(m.id==='electroshot'&&item!=='powerherb'&&!['drizzle','primordialsea'].includes(a)&&!has('raindance'))flag('charge-without-herb',m.name);
 }
 if(bs.spe>=105&&Math.min(bs.def,bs.spd)<=70&&(ev.spe||0)<100&&!has('trickroom')&&!has('gyroball')&&!['unburden','speedboost','swiftswim','chlorophyll','sandrush','slushrush'].includes(a))flag('fast-frail-no-speed','Base '+bs.spe+' Speed, '+(ev.spe||0)+' Speed EVs');
 if(relevant.length>=2&&!attacks.some(m=>form.types.includes(effectiveType(m)))&&!['protean','libero','normalize'].includes(a))flag('no-stab','No direct STAB attack');
 if(format==='singles'&&ms.some(m=>['adjacentAlly','adjacentAllyOrSelf'].includes(m.target)&&['helpinghand','decorate','coaching','healpulse','floralhealing','allyswitch'].includes(m.id)))flag('ally-move-in-singles','Partner-dependent move');
 if(format==='doubles'&&ms.some(m=>['spikes','toxicspikes','stealthrock','stickyweb'].includes(m.id)))flag('doubles-hazards','Review whether a hazard is useful in the doubles role');
 if(ms.some(m=>['swordsdance','dragondance','bulkup','coil','bellydrum','shiftgear','victorydance'].includes(m.id))&&!direct.some(m=>m.category==='Physical'))flag('setup-conflict','Physical setup without a direct physical attack');
 if(ms.some(m=>['calmmind','nastyplot','quiverdance','tailglow','geomancy'].includes(m.id))&&!direct.some(m=>m.category==='Special')&&!has('bodypress')&&!has('storedpower'))flag('setup-conflict','Special setup without a direct special attack');
 if(item==='choiceband'&&direct.some(m=>m.category==='Special'))flag('choice-mixed','Special coverage on Choice Band; verify matchup benefit');
 if(item==='choicespecs'&&direct.some(m=>m.category==='Physical'))flag('choice-mixed','Physical coverage on Choice Specs; verify matchup benefit');
 if(iv.atk===0&&direct.some(m=>m.category==='Physical'))flag('zero-attack-iv','Physical attack with zero Attack IV');
 return flags;
}
test('catalog competitive review: both formats and approved customs',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);
 const charizardY=singles.find(p=>p.id==='charizardmegay'),charizardYDoubles=doubles.find(p=>p.id==='charizardmegay');
 assert.deepEqual(charizardYDoubles.set.moves,['Heat Wave','Air Slash','Protect','Solar Beam'],'Drought doubles preset must avoid Hurricane');
 assert.deepEqual(charizardY.set.moves,['Dragon Pulse','Fire Blast','Roost','Solar Beam'],'Singles preset remains unchanged');
 for(const [format,rows] of [['singles',singles],['doubles',doubles]]){
  const flagged=[],counts={};let invalid=0,changed=0;
  for(const p of rows){
   const errors=validateTeam(Dex,dex,[p.set]);if(errors.length){invalid++;console.log('AUDIT_INVALID '+JSON.stringify({format,id:p.id,errors}));}if(p.review?.length)changed++;
   const flags=audit(dex,p,format);
   for(const {code} of flags)counts[code]=(counts[code]||0)+1;
   if(flags.length)flagged.push({id:p.id,custom:p.source==='Approved custom Mega build',flags});
  }
  const pheromosa=rows.find(p=>p.id==='pheromosa');
  console.log('AUDIT_SUMMARY '+JSON.stringify({format,total:rows.length,flagged:flagged.length,invalid,changed,counts}));
  console.log('AUDIT_PHEROMOSA '+JSON.stringify({format,preset:pheromosa?.set,role:pheromosa?.role,source:pheromosa?.source,flags:pheromosa?audit(dex,pheromosa,format):[]}));
  const codes=[...new Set(flagged.flatMap(r=>r.flags.map(f=>f.code)))];
  for(const code of codes)console.log('AUDIT_CANDIDATES '+JSON.stringify({format,code,ids:flagged.filter(r=>r.flags.some(f=>f.code===code)).map(r=>r.id)}));
  for(const row of flagged){const p=rows.find(p=>p.id===row.id),form=dex.species.get(p.label);console.log('AUDIT_REMAINING '+JSON.stringify({format,id:p.id,stats:form.baseStats,role:p.role,set:p.set,flags:row.flags}));}
  for(const p of rows.filter(p=>p.review?.length))console.log('AUDIT_CHANGED '+JSON.stringify({format,id:p.id,changes:p.review,set:p.set}));
  assert.ok(rows.length>400);assert.ok(pheromosa);assert.equal(pheromosa.set.nature,'Naive');assert.equal(pheromosa.set.evs.spe,252);assert.ok(pheromosa.set.moves.includes('Ice Beam'));assert.ok(format!=='doubles'||pheromosa.set.moves.includes('Protect'));assert.equal(invalid,0,'Existing preset legality regression');
  const poliwrath=rows.find(p=>p.id==='poliwrathmega');assert.ok(coherentMoves(dex,poliwrath.set.moves,poliwrath.megaAbility,poliwrath.set.item,poliwrath.types),'Mega Poliwrath needs a coherent moveset');
 }
});
