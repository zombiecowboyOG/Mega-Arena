import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {customMegas,makeMod,releasedMegas,checkReleaseSet} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {validateTeam} from './validation.js';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
import {complementaryTeam} from './team-modes.js';
const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);
test('Mega Farfetch’d canonical release and legal Sharpness presets',()=>{
 const m=customMegas.find(x=>x.base==="Farfetch’d");assert.ok(m);
 assert.deepEqual(m.types,['Normal','Flying']);assert.equal(m.ability,'Sharpness');
 assert.deepEqual(m.stats,{hp:52,atk:135,def:65,spa:58,spd:67,spe:100});
 assert.deepEqual(m.addedMoves,['Sacred Sword','Mighty Cleave','Bitter Blade']);
 assert.deepEqual(m.removedMoves,[]);
 const form=dex.species.get('farfetchdmega');assert.equal(form.battleOnly,Dex.species.get('farfetchd').name);assert.equal(form.baseSpecies,Dex.species.get('farfetchd').name);assert.deepEqual(form.baseStats,m.stats);assert.equal(form.requiredItem,m.stone);assert.equal(form.abilities[0],'Sharpness');
 assert.ok(releasedMegas(Dex,dex).some(x=>x.name===m.name));
 const pool=poolFor(Dex,Dex.species.get('farfetchd'));for(const move of m.addedMoves)assert.ok(pool.has(move.toLowerCase().replace(/ /g,'')));
 for(const [format,catalog] of [['singles',singles],['doubles',doubles]]){
  const p=catalog.find(x=>x.id==='farfetchdmega');assert.ok(p);assert.equal(p.set.species,form.battleOnly);assert.equal(p.megaAbility,'Sharpness');assert.equal(p.set.item,m.stone);assert.equal(p.set.ability,'Defiant');assert.equal(p.set.nature,'Jolly');
  assert.deepEqual(p.set.evs,{atk:252,spe:252,spd:4});
  assert.deepEqual(p.set.moves,format==='doubles'?['Aerial Ace','Sacred Sword','Bitter Blade','Protect']:['Slash','Aerial Ace','Sacred Sword','Bitter Blade']);
  for(const name of p.set.moves.filter(n=>n!=='Protect'))assert.ok(dex.moves.get(name).flags.slicing,name);
  checkReleaseSet(Dex,dex,p.set);assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);
  assert.deepEqual(validateTeam(Dex,dex,complementaryTeam(dex,catalog,p.id,6,()=>.3,format)),[]);
 }
 assert.ok(validateTeam(Dex,dex,[{...singles.find(p=>p.id==='farfetchdmega').set,species:"Farfetch'd-Galar"}]).length>0);
 for(const back of [false,true])for(const shiny of [false,true]){
  assert.equal(spriteURL(m.name,back,{shiny}),spriteURL(m.base,back,{shiny}));assert.ok(spriteNeedsMegaMark(m.name,back,{shiny}));
 }
});
test('Slowbro keeps tested singles and approved revised doubles',()=>{
 const a=singles.find(p=>p.id==='slowbromega').set,b=doubles.find(p=>p.id==='slowbromega').set;
 assert.deepEqual(a.moves,['Calm Mind','Psyshock','Scald','Slack Off']);assert.equal(a.nature,'Modest');
 assert.deepEqual(b.moves,['Muddy Water','Psyshock','Trick Room','Protect']);assert.equal(b.nature,'Quiet');assert.deepEqual(b.evs,{hp:252,spa:252,spd:4});assert.equal(b.ivs.spe,0);
 assert.deepEqual(validateTeam(Dex,dex,[b]),[]);
});
