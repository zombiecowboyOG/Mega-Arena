import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {validateTeam} from './validation.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('Approved Alakazam and Machamp presets remain legal and format specific',()=>{
 const s=buildCatalog(Dex,dex),d=doublesCatalog(Dex,dex,s);
 for(const [catalog,key,moves] of [[s,'alakazammega',['Psychic','Shadow Ball','Focus Blast','Recover']],[d,'alakazammega',['Psychic','Shadow Ball','Focus Blast','Protect']],[s,'machampmega',['Close Combat','Knock Off','Ice Punch','Bullet Punch']],[d,'machampmega',['Close Combat','Knock Off','Bullet Punch','Protect']]]){
  const p=catalog.find(x=>x.id===key);assert.deepEqual(p.set.moves,moves);assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);
  assert.deepEqual(p.set.evs,key==='alakazammega'?{spa:252,spe:252,spd:4}:{hp:252,atk:252,spd:4});
  assert.equal(p.megaAbility,key==='alakazammega'?'Trace':'Four-Armed');
 }
 const g=customMegas.find(x=>x.base==='Golem');assert.ok(!g.addedMoves.includes('Head Smash'));assert.equal(g.ability,'Solid Rock');
 for(const catalog of [s,d]){const p=catalog.find(x=>x.id==='golemmega');assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);assert.equal(p.megaAbility,'Solid Rock');console.log('GOLEM_PRESET '+JSON.stringify(p.set));}
});

test('Golem uses its approved Stone Edge Singles set and uses legal spread protection in Doubles',()=>{
 const s=buildCatalog(Dex,dex),d=doublesCatalog(Dex,dex,s),a=s.find(p=>p.id==='golemmega'),b=d.find(p=>p.id==='golemmega');
 assert.deepEqual(a.set.moves,['Stone Edge','Earthquake','Heavy Slam','Stealth Rock']);
 assert.deepEqual(validateTeam(Dex,dex,[b.set]),[]);
 assert.ok(['Rock Slide|High Horsepower|Wide Guard|Protect','Rock Slide|High Horsepower|Heavy Slam|Protect'].includes(b.set.moves.join('|')));
 console.log('GOLEM_REVISED '+JSON.stringify(b.set));
});
