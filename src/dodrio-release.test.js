import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {customMegas,makeMod,releasedMegas,checkReleaseSet} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {validateTeam} from './validation.js';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
import {complementaryTeam} from './team-modes.js';
import {tripleThreatEligible} from './abilities.js';
const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);
test('Mega Dodrio release preserves canonical stats, ability and original move access',()=>{
 const m=customMegas.find(x=>x.base==='Dodrio');assert.ok(m);
 assert.deepEqual(m.types,['Normal','Flying']);assert.equal(m.ability,'Triple Threat');
 assert.deepEqual(m.stats,{hp:60,atk:140,def:85,spa:70,spd:75,spe:140});
 assert.deepEqual(m.addedMoves,[]);assert.deepEqual(m.removedMoves,[]);
 const form=dex.species.get('dodriomega');assert.equal(form.battleOnly,Dex.species.get('dodrio').name);assert.deepEqual(form.baseStats,m.stats);assert.equal(form.requiredItem,m.stone);
 assert.ok(releasedMegas(Dex,dex).some(x=>x.name===m.name));
 for(const [format,catalog] of [['singles',singles],['doubles',doubles]]){
  const p=catalog.find(x=>x.id==='dodriomega');assert.ok(p?.curated);assert.equal(p.set.species,form.battleOnly);assert.equal(p.megaAbility,'Triple Threat');
  assert.equal(p.set.item,m.stone);assert.equal(p.set.ability,'Early Bird');assert.equal(p.set.nature,'Jolly');
  assert.deepEqual(p.set.evs,{atk:252,spe:252,spd:4});
  assert.deepEqual(p.set.moves,format==='doubles'?['Double-Edge','Drill Peck','Knock Off','Protect']:['Double-Edge','Drill Peck','Knock Off','Jump Kick']);
  for(const name of p.set.moves.filter(n=>n!=='Protect'))assert.ok(tripleThreatEligible(dex.moves.get(name)),name);
  checkReleaseSet(Dex,dex,p.set);assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);
  assert.deepEqual(validateTeam(Dex,dex,complementaryTeam(dex,catalog,p.id,6,()=>.3,format)),[]);
 }
 for(const back of [false,true])for(const shiny of [false,true]){
  assert.equal(spriteURL(m.name,back,{shiny,fallback:true}),spriteURL(m.base,back,{shiny}));assert.ok(spriteNeedsMegaMark(m.name,back,{shiny,fallback:true}));
 }
});
test('Triple Threat targets only eligible damaging moves',()=>{
 for(const name of ['Double-Edge','Drill Peck','Knock Off','Jump Kick'])assert.ok(tripleThreatEligible(dex.moves.get(name)),name);
 for(const name of ['Protect','Double Hit','Fury Attack','Hyper Voice','Earthquake'])assert.equal(tripleThreatEligible(dex.moves.get(name)),false,name);
});
