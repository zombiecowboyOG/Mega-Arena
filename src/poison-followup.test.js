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
 [s,'victreebelmega',['Power Whip','Sludge Bomb','Knock Off','Sleep Powder']],
 [d,'victreebelmega',['Power Whip','Sludge Bomb','Sleep Powder','Protect']],
 [s,'tentacruelmega',['Surf','Sludge Bomb','Rapid Spin','Toxic']],
 [d,'tentacruelmega',['Hydro Pump','Sludge Bomb','Protect','Icy Wind']]
 ];
 for(const [catalog,id,moves] of expected){const p=catalog.find(x=>x.id===id);assert.deepEqual(p.set.moves,moves);assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);}
});
