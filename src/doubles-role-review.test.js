import {test} from 'node:test';
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {validateTeam} from './validation.js';
import {coherentMoves} from './randbats.js';
import {protectedDoubles} from './doubles-role-score.js';
test('every available Doubles preset is reviewed, legal, and preserves established Mega sets',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),snapshot=JSON.stringify(singles);
 const before=doublesCatalog(Dex,dex,singles,{roleAware:false}),after=doublesCatalog(Dex,dex,singles);
 assert.equal(JSON.stringify(singles),snapshot);
 assert.equal(before.length,after.length);
 const rows=after.map((p,i)=>{
  const old=before[i];assert.equal(old.id,p.id);
  const errors=validateTeam(Dex,dex,[p.set]);
  const changed=JSON.stringify(old.set)!==JSON.stringify(p.set);
  const coherent=coherentMoves(dex,p.set.moves,p.megaAbility||p.set.ability,p.set.item,p.types);
  const oldCoherent=coherentMoves(dex,old.set.moves,old.megaAbility||old.set.ability,old.set.item,old.types);
  if(protectedDoubles.has(p.id)||p.source==='Arena item-dependent competitive exception')assert.deepEqual(p.set,old.set,p.id);
  if(changed&&oldCoherent)assert.ok(coherent,p.id+' introduced a dependency conflict');
  if(errors.length)console.log('DOUBLES_INVALID '+JSON.stringify({id:p.id,errors}));
  return {id:p.id,label:p.label,mega:p.mega,role:p.sourceRole||p.role,source:p.source,changed,coherent,errors,before:old.set,after:p.set};
 });
 const summary={total:rows.length,changed:rows.filter(r=>r.changed).length,regularChanged:rows.filter(r=>r.changed&&!r.mega).length,megaChanged:rows.filter(r=>r.changed&&r.mega).length,invalid:rows.filter(r=>r.errors.length).length,dependencyReview:rows.filter(r=>!r.coherent).map(r=>r.id),protected:rows.filter(r=>protectedDoubles.has(r.id)||r.source==='Arena item-dependent competitive exception').length};
 console.log('DOUBLES_AUDIT '+JSON.stringify(summary));
 for(const r of rows.filter(r=>r.changed))console.log('DOUBLES_CHANGE '+JSON.stringify({id:r.id,role:r.role,before:r.before,after:r.after}));
 assert.equal(summary.invalid,0);
 if(process.env.DOUBLES_AUDIT_OUTPUT){mkdirSync('reports',{recursive:true});writeFileSync('reports/doubles-role-review.json',JSON.stringify({method:'Pinned Doubles roles and legal role-sensitive fallback; not per-species battle optimization',summary,rows},null,2)+'\n');}
});

test('resolve the eight actionable Doubles audit findings without altering intentional support builds',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),s=buildCatalog(Dex,dex),d=new Map(doublesCatalog(Dex,dex,s).map(p=>[p.id,p]));
 for(const key of ['arceusfairy','arceusgrass','arceuspsychic','arceussteel','arceuswater']){
  const p=d.get(key);assert.ok(p.set.moves.includes('Judgment'));assert.ok(p.set.moves.includes('Recover'));assert.ok(p.set.moves.includes('Tailwind'));
  assert.equal(p.set.evs.hp,252);assert.equal(dex.items.get(p.set.item).onPlate,p.types[0]);assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);
 }
 const electric=d.get('silvallyelectric'),ghost=d.get('silvallyghost');
 assert.deepEqual(electric.set.moves,['Multi-Attack','U-turn','Tailwind','Protect']);
 assert.ok(ghost.set.moves.includes('Multi-Attack')&&ghost.set.moves.includes('Swords Dance'));
 assert.ok(ghost.set.moves.filter(n=>dex.moves.get(n).category==='Physical').length>=2);
 assert.equal(ghost.set.ivs.atk,31);assert.equal(ghost.set.evs.atk,252);
 const deoxys=d.get('deoxysdefense');
 assert.deepEqual(deoxys.set.moves,['Icy Wind','Night Shade','Recover','Taunt']);assert.deepEqual(deoxys.set.evs,{hp:252,spe:252,def:4});assert.equal(deoxys.role,'fastSupport');
 for(const p of [electric,ghost,deoxys])assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);
 const buzz=d.get('electabuzz'),bast=d.get('bastiodon');
 assert.ok(buzz.set.moves.includes('Follow Me')&&buzz.set.item==='Eviolite'&&buzz.set.evs.hp===252);
 assert.ok(bast.set.moves.includes('Body Press')&&bast.set.moves.includes('Iron Defense')&&bast.set.evs.def===252);
});
