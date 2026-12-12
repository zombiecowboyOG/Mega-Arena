import {test} from 'node:test';import assert from 'node:assert/strict';import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';import {buildCatalog,doublesCatalog} from './builds.js';import {complementaryTeam} from './team-modes.js';import {requireValidTeam} from './validation.js';import {readFileSync} from 'node:fs';
test('Approved Alola batch 3 presets retain exact tested sets and dedicated partners',()=>{
 const approved=JSON.parse(readFileSync(new URL('../reports/alola-batch-3/approvals.json',import.meta.url))).approvedSets;
 const dex=Dex.mod('megaarena',makeMod(Dex)),s=buildCatalog(Dex,dex),d=doublesCatalog(Dex,dex,s);
 for(const [key,formats] of Object.entries(approved))for(const [format,set] of Object.entries(formats)){
  const catalog=format==='singles'?s:d,p=catalog.find(x=>x.id===key);assert.ok(p,key);assert.deepEqual(p.set,set,key+' '+format);
  if(format==='doubles'&&['mudsdalemega','lurantismega','emolgamega','toxapexmega'].includes(key)){const team=requireValidTeam(Dex,dex,complementaryTeam(dex,catalog,key,6,()=>0,format));assert.equal(team[1].species,key==='emolgamega'?'Whimsicott':'Cresselia');assert.ok(team[1].moves.includes(key==='emolgamega'?'Tailwind':'Trick Room'));}
 }
});
