import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {validateTeam} from './validation.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('Poison Mega follow-up presets match approved role-specific moves and remain legal',()=>{
 const s=buildCatalog(Dex,dex),d=doublesCatalog(Dex,dex,s);
 const expected=[
 [s,'victreebelmega',['Giga Drain','Sludge Bomb','Strength Sap','Sleep Powder']],
 [d,'victreebelmega',['Giga Drain','Sludge Bomb','Strength Sap','Protect']],
 [s,'tentacruelmega',['Surf','Sludge Bomb','Rapid Spin','Toxic']],
 [d,'tentacruelmega',[d.find(x=>x.id==='tentacruelmega').set.moves[0],'Sludge Bomb','Protect','Icy Wind']]
 ];
 for(const [catalog,id,moves] of expected){const p=catalog.find(x=>x.id===id);assert.deepEqual(p.set.moves,moves);if(id==='tentacruelmega'&&catalog===d)assert.ok(['Muddy Water','Hydro Pump'].includes(p.set.moves[0]));if(id==='victreebelmega'){assert.equal(p.set.nature,'Modest');assert.deepEqual(p.set.evs,{hp:252,spa:252,spd:4});}assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);}
});
