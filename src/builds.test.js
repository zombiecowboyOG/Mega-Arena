import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,Teams} from '@pkmn/sim';
import {makeMod,customMegas,officialMegas,checkReleaseSet} from './roster.js';
import {normalSpecies,buildCatalog,randomTeam} from './builds.js';

const dex=Dex.mod('megaarena',makeMod(Dex));
const catalog=buildCatalog(Dex,dex);
const byId=new Map(catalog.map(p=>[p.id,p]));
test('catalog contains every released Mega and supports separate base and Mega sets',()=>{
 for(const m of [...customMegas,...officialMegas(Dex)]){
  const form=dex.species.get(m.name),p=byId.get(form.id);
  assert.ok(p?.mega,'Missing Mega preset: '+m.name);
  assert.ok(p.curated,'Missing hand-tuned Mega set: '+m.name);
  assert.equal(p.set.species,form.baseSpecies);
  assert.ok(dex.items.get(p.set.item).megaStone);
  assert.equal(p.megaAbility,form.abilities[0]);
  assert.ok(byId.has(Dex.species.get(form.baseSpecies).id),'Missing regular preset: '+form.baseSpecies);
 }
 assert.equal(byId.get('jolteonmega').set.item,'Jolteonite');
 assert.notEqual(byId.get('jolteon').set.item,'Jolteonite');
 assert.equal(byId.get('golemmega').set.moves.includes('Head Smash'),true);
 assert.equal(byId.get('machampmega').set.moves.includes('Power-Up Punch'),false);
 assert.equal(byId.has('gengarmega'),false);
});
test('regular final-stage catalog is broad; every preset is usable and has valid stats and moves',()=>{
 assert.ok(catalog.filter(p=>!p.mega).length>400,'Expected National Dex final-stage catalog');
 for(const p of catalog){
  const s=p.set;
  const base=dex.species.get(s.species);
  assert.ok(base.exists,p.label);
  if(!p.mega)assert.ok(!base.evos?.length,p.label+' is not fully evolved');
  assert.ok(dex.items.get(s.item).exists,p.label+' item');
  assert.ok(dex.abilities.get(s.ability).exists,p.label+' ability');
  assert.ok(Object.values(base.abilities).includes(s.ability),p.label+' pre-Mega ability');
  assert.ok(s.moves.length>=1&&s.moves.length<=4,p.label+' moves');
  assert.ok(s.moves.every(m=>dex.moves.get(m).exists),p.label+' unknown move');
  assert.ok(Object.values(s.evs).reduce((a,b)=>a+b,0)<=510,p.label+' EVs');
  assert.ok(Object.values(s.evs).every(v=>v>=0&&v<=252),p.label+' EV limits');
  checkReleaseSet(Dex,dex,s);
 }
});
test('random computer teams always contain exactly one Mega Stone and unique species',()=>{
 for(let size=1;size<=6;size++)for(let i=0;i<20;i++){
  const team=randomTeam(catalog,size);
  assert.equal(team.length,size);
  assert.equal(team.filter(s=>!!dex.items.get(s.item).megaStone).length,1);
  assert.equal(new Set(team.map(s=>s.species)).size,size);
  for(const s of team)checkReleaseSet(Dex,dex,s);
  assert.ok(Teams.pack(team));
 }
});
test('selected preset team survives text export and import',()=>{
 const team=[byId.get('jolteonmega').set,byId.get('golem').set];
 const roundTrip=Teams.import(Teams.export(team));
 assert.equal(roundTrip.length,2);
 assert.equal(roundTrip[0].item,'Jolteonite');
 assert.equal(roundTrip[0].species,'Jolteon');
 assert.deepEqual(roundTrip[0].moves,team[0].moves);
});
