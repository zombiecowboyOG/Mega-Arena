import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,Battle,Teams} from '@pkmn/sim';
import {makeMod,id,customMegas,arceusTypes,arceusStoneFor,arceusAttunement} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {requireValidTeam,validateTeam} from './validation.js';
import {legalItems,megaFormForSet,sampleForSet,parseTeamText} from './team-builder.js';
import {requiredBuild,requireOwnedTeam} from './collection.js';
import {personalPresetForSet} from './personal-presets.js';
test('Arceus has one Mega unlock, valid sets and 18 legal attunements',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex),p=catalog.find(p=>p.id==='arceusmega');
 assert.ok(p?.curated);assert.equal(customMegas.filter(m=>m.base==='Arceus').length,1);
 const s=dex.species.get(p.label);assert.equal(s.bst,820);assert.equal(s.baseStats.hp,120);
 for(const c of [catalog,doublesCatalog(Dex,dex,catalog)])requireValidTeam(Dex,dex,[c.find(x=>x.id===p.id).set]);
 const items=legalItems(Dex,dex,catalog,p.set);
 for(const type of arceusTypes){
  const set={...p.set,item:arceusStoneFor(type)};
  requireValidTeam(Dex,dex,[set]);assert.ok(items.some(i=>i.name===set.item),type);
  assert.equal(sampleForSet(catalog,set).id,p.id);assert.equal(personalPresetForSet(dex,catalog,set).id,p.id);
  assert.equal(requiredBuild(dex,catalog,set).id,p.id);assert.deepEqual(megaFormForSet(dex,catalog,set).types,[type]);
  requireOwnedTeam(dex,catalog,{pokemon:['arceus'],megas:['arceusmega']},[set]);
  assert.equal(parseTeamText(Dex,dex,Teams.export([set]))[0].item,set.item);
  assert.equal(dex.items.get(set.item).onPlate,type);
 }
 assert.ok(!legalItems(Dex,dex,catalog.filter(p=>p.id!=='arceusmega'),p.set).some(i=>arceusAttunement(i.name)));
});
test('All Arceus attunements survive Mega Evolution and determine Judgment type',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),p=buildCatalog(Dex,dex).find(p=>p.id==='arceusmega');
 for(const type of arceusTypes){
  const set={...p.set,item:arceusStoneFor(type)},b=new Battle({formatid:'gen9megaarena',send:()=>{}},dex);
  b.setPlayer('p1',{name:'Focus',team:[set]});b.setPlayer('p2',{name:'Opponent',team:[{species:'Snorlax',ability:'Thick Fat',moves:['Protect'],level:100}]});
  b.choose('p1','team 1');b.choose('p2','team 1');
  const mon=b.p1.active[0];assert.deepEqual(mon.getTypes(),[type],type+' before Mega');
  assert.equal(mon.canMegaEvo,'Arceus-Mega',type);
  b.choose('p1','move 1 mega');b.choose('p2','move 1');
  assert.equal(mon.species.id,'arceusmega');assert.deepEqual(mon.getTypes(),[type],type+' after Mega');
  const move=b.dex.getActiveMove('judgment');move.onModifyType.call(b,move,mon);assert.equal(move.type,type,type+' Judgment');
  b.destroy();
 }
});
