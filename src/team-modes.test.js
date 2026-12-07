import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,occupiesMegaSlot,officialMegas,pickSpeciesFirst,pickWeighted,bstAppearanceWeight} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {cresseliaSet} from './poliwrath-room.js';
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

test('Mega Raticate Singles guarantees tested Corviknight partner without changing other formats',()=>{
 const mega=catalog.find(p=>p.id==='raticatemega');
 const partner={species:'Corviknight',ability:'Pressure',item:'Leftovers',nature:'Impish',evs:{hp:252,def:252,spd:4},ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:0},moves:['Roost','U-turn','Defog','Body Press'],level:100};
 for(const roll of [0,.3,.6,.99])for(const size of [2,6]){
  const team=complementaryTeam(dex,catalog,'raticatemega',size,()=>roll,'singles');
  assert.deepEqual(team[0],mega.set);assert.deepEqual(team[1],partner);assert.equal(team.filter(p=>p.species==='Corviknight').length,1);assert.deepEqual(validateTeam(Dex,dex,team),[]);
 }
 assert.deepEqual(complementaryTeam(dex,catalog,'raticatemega',1,()=>.3,'singles'),[mega.set]);
 const doubles=complementaryTeam(dex,catalog,'raticatemega',2,()=>.3,'doubles');
 assert.notDeepEqual(doubles[1],partner);assert.deepEqual(validateTeam(Dex,dex,doubles),[]);
 const regular=catalog.find(p=>p.id==='corviknight');assert.notEqual(regular.set.ivs.spe,0);
});

test('Mega Ariados doubles generates its approved Leech Life and Cresselia pairing',()=>{
 const doubles=doublesCatalog(Dex,dex,catalog);
 for(const size of [2,6]){
  const team=complementaryTeam(dex,doubles,'ariadosmega',size,()=>.3,'doubles');
  assert.deepEqual(team[0].moves,['First Impression','Poison Jab','Leech Life','Protect']);
  assert.deepEqual(team.find(set=>set.species==='Cresselia'),cresseliaSet());
  assert.equal(team.filter(set=>set.species==='Cresselia').length,1);
  assert.deepEqual(validateTeam(Dex,dex,team),[]);
 }
 const singles=complementaryTeam(dex,catalog,'ariadosmega',2,()=>.3,'singles');
 assert.deepEqual(singles[0].moves,['First Impression','Leech Life','Poison Jab','Sucker Punch']);
 assert.notDeepEqual(singles[1],cresseliaSet());
});

test('601+ BST rarity is one quarter of ordinary form weight, including the exact 600 boundary',()=>{
 const ordinary={id:'ordinary',family:'ordinary',bst:600},rare={id:'rare',family:'rare',bst:601};
 assert.equal(bstAppearanceWeight(ordinary),4);assert.equal(bstAppearanceWeight(rare),1);
 const counts={ordinary:0,rare:0};
 for(let i=0;i<500;i++){const roll=(i+.5)/500;counts[pickWeighted([ordinary,rare],()=>roll).id]++;}
 assert.deepEqual(counts,{ordinary:400,rare:100});
 assert.equal(pickWeighted([rare],()=>.5),rare);
});
test('weighted species-first sampling does not multiply chances for families with multiple forms',()=>{
 const pool=[{id:'a1',family:'a',bst:600},{id:'a2',family:'a',bst:550},{id:'a3',family:'a',bst:599},{id:'b',family:'b',bst:601}];
 const counts={a:0,b:0};
 for(let i=0;i<500;i++){const values=[(i+.5)/500,.5];counts[pickSpeciesFirst(pool,()=>values.shift(),bstAppearanceWeight).family]++;}
 assert.deepEqual(counts,{a:400,b:100});
});
test('catalogue rarity uses each actual form BST, including Mega forms',()=>{
 for(const k of ['dragonite','groudon','groudonprimal','jolteonmega']){
  const p=catalog.find(p=>p.id===k);assert.ok(p,k);assert.equal(p.bst,Object.values(dex.species.get(p.label).baseStats).reduce((a,b)=>a+b,0));
 }
 assert.equal(bstAppearanceWeight(catalog.find(p=>p.id==='dragonite')),4);
 assert.equal(bstAppearanceWeight(catalog.find(p=>p.id==='groudon')),1);
 assert.equal(bstAppearanceWeight(catalog.find(p=>p.id==='groudonprimal')),1);
});
test('draft choices honor rarity while still filling distinct slots when only rare Pokémon remain',()=>{
 const a={...catalog.find(p=>p.id==='dragonite')},b={...catalog.find(p=>p.id==='groudon')},c={...catalog.find(p=>p.id==='kyogre')};
 assert.equal(draftOptions(dex,[a,b,c],[],()=>.5)[0].id,'dragonite');
 assert.equal(draftOptions(dex,[a,b,c],[],()=>.99).length,3);
});
