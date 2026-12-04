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
