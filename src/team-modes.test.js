import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,occupiesMegaSlot,officialMegas,pickSpeciesFirst} from './roster.js';
import {buildCatalog} from './builds.js';
import {validateTeam} from './validation.js';
import {complementaryTeam,draftOptions,draftMegas,finishDraft,synergyScore} from './team-modes.js';
const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);
test('complementary generator retains chosen Mega and supplies five distinct valid teammates',()=>{
 for(const id of ['jolteonmega','charizardmegax','gengarmega','rayquazamega','groudonprimal','kyogreprimal']){
  const p=catalog.find(p=>p.id===id);assert.ok(p,id);
  const team=complementaryTeam(dex,catalog,id,6,()=>.3);
  assert.equal(team.length,6);assert.deepEqual(team[0],p.set);assert.equal(team.filter(s=>occupiesMegaSlot(dex,s)).length,1);
  assert.equal(new Set(team.map(s=>dex.species.get(s.species).baseSpecies)).size,6);
  assert.deepEqual(validateTeam(Dex,dex,team),[]);
 }
});
test('complement score favors a Ground-resistant teammate for Jolteon over another Ground weakness',()=>{
 const find=id=>catalog.find(p=>p.id===id);
 assert.ok(synergyScore(dex,[find('jolteonmega')],find('landorustherian'))>synergyScore(dex,[find('jolteonmega')],find('electrode')));
});
test('six rounds offer three distinct choices, guarantee a Mega and equip just that member',()=>{
 let picks=[];
 for(let i=0;i<6;i++){
  const choices=draftOptions(dex,catalog,picks,()=>.4);
  assert.equal(choices.length,3);assert.equal(new Set(choices.map(p=>p.family)).size,3);
  assert.ok(choices.every(p=>!picks.some(x=>x.family===p.family)));
  picks.push(choices[0]);
 }
 const options=draftMegas(catalog,picks);assert.ok(options.length);
 const team=finishDraft(catalog,picks,options[0].key);
 assert.equal(team.length,6);assert.equal(team.filter(s=>occupiesMegaSlot(dex,s)).length,1);
 assert.deepEqual(validateTeam(Dex,dex,team),[]);
});
test('official roster includes classic, new and primal forms without CAP species',()=>{
 const forms=new Set(officialMegas(Dex).map(s=>s.id));
 for(const id of ['gengarmega','rayquazamega','kyogreprimal','groudonprimal','lucariomegaz','baxcaliburmega'])assert.ok(forms.has(id),id);
 assert.ok(!forms.has('crucibellemega'));
});

test('species-first sampling gives equal family odds despite unequal form counts',()=>{
 const form=(family,id)=>({family,id});
 const pool=[form('a','a1'),form('a','a2'),form('a','a3'),form('b','b1'),form('c','c1')];
 const counts={a:0,b:0,c:0};
 for(let i=0;i<300;i++){const values=[(i+.5)/300,.99];const x=pickSpeciesFirst(pool,()=>values.shift());counts[x.family]++;}
 assert.deepEqual(counts,{a:100,b:100,c:100});
});
