import {test} from 'node:test';import assert from 'node:assert/strict';import {Dex} from '@pkmn/sim';import {makeMod} from './roster.js';import {buildCatalog,doublesCatalog} from './builds.js';import {complementaryTeam} from './team-modes.js';import {requireValidTeam} from './validation.js';import {readFileSync} from 'node:fs';
test('Approved Alola batch 4 sets remain exactly as tested',()=>{
 const a=JSON.parse(readFileSync(new URL('../reports/alola-batch-4/approvals.json',import.meta.url))).approvedSets;
 const dex=Dex.mod('megaarena',makeMod(Dex)),s=buildCatalog(Dex,dex),d=doublesCatalog(Dex,dex,s);
 for(const [key,formats] of Object.entries(a))for(const [format,set] of Object.entries(formats)){const p=(format==='singles'?s:d).find(x=>x.id===key);assert.ok(p,key);assert.deepEqual(p.set,set,key+' '+format);requireValidTeam(Dex,dex,[p.set]);if(['bewearmega','orangurumega','tsareenamega'].includes(key)&&format==='doubles'){const t=requireValidTeam(Dex,dex,complementaryTeam(dex,d,key,6,()=>0,'doubles'));assert.equal(t[1].species,key==='tsareenamega'?'Garchomp':'Cresselia');}}
});
