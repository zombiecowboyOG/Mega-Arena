import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {customMegas,makeMod,id} from './roster.js';
test('Eeveelutions retain their original monotypes',()=>{const names=['Vaporeon','Jolteon','Flareon','Espeon','Umbreon','Leafeon','Glaceon','Sylveon'];for(const m of customMegas.filter(m=>names.includes(m.base))){assert.deepEqual(m.types,Dex.species.get(m.base).types,m.name);}});
