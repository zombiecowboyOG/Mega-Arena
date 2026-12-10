import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {complementaryTeam} from './team-modes.js';
import {requireValidTeam} from './validation.js';
test('Approved Swoobat doubles partnership matches tested Amoonguss set',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=doublesCatalog(Dex,dex,buildCatalog(Dex,dex));
 for(const size of [2,6]){const team=complementaryTeam(dex,catalog,'swoobatmega',size,()=>.5,'doubles');requireValidTeam(Dex,dex,team);
 assert.equal(team[0].species,'Swoobat');assert.equal(team[1].species,'Amoonguss');assert.equal(team[1].ability,'Regenerator');assert.equal(team[1].item,'Rocky Helmet');assert.deepEqual(team[1].moves,['Rage Powder','Spore','Pollen Puff','Protect']);}
});
