import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,Teams} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {cloneSet,sampleForSet,megaFormForSet,legalItems,legalMoves,calculatedStats,parseTeamText,replaceTeamSlot} from './team-builder.js';
const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,catalog);
const sample=(key,builds=catalog)=>builds.find(p=>p.id===key).set;
test('sample copies are independent and exact Showdown export/import retains edited sets',()=>{
 const a=sample('dewgongmega'),b=cloneSet(a);b.name='Glacier';b.nature='Modest';b.evs={hp:252,spa:252,spd:4};b.ivs.atk=0;b.moves=['Blizzard','Surf','Aurora Veil','Protect'];b.level=90;
 const [read]=parseTeamText(Dex,dex,Teams.export([b]));
 assert.equal(read.name,'Glacier');assert.equal(read.species,'Dewgong');assert.equal(read.item,'Dewgongite');assert.equal(read.nature,'Modest');assert.equal(read.level,90);assert.equal(read.ivs.atk,0);assert.equal(read.evs.spa,252);assert.deepEqual(read.moves,b.moves);assert.notDeepEqual(a.moves,b.moves);assert.equal(a.nature,'Calm');
 assert.equal(sampleForSet(catalog,read).id,'dewgongmega');assert.equal(megaFormForSet(dex,catalog,read).id,'dewgongmega');
 assert.equal(megaFormForSet(dex,catalog,{...read,item:'Leftovers'}),null);
});
test('legal item and move choices include custom stones and learnset additions, and exclude incompatible stones',()=>{
 const s=sample('dewgongmega'),items=legalItems(Dex,dex,catalog,s).map(x=>x.name),moves=legalMoves(Dex,dex,s.species).map(x=>x.name);
 assert.ok(items.includes('Dewgongite'));assert.ok(items.includes('Leftovers'));assert.ok(!items.includes('Charizardite X'));assert.ok(moves.includes('Aurora Veil'));assert.ok(!moves.includes('Freeze-Dry'));
 assert.ok(!legalMoves(Dex,dex,'Machamp').some(m=>m.id==='poweruppunch'));
 const f=sample('farfetchdmega');assert.ok(legalItems(Dex,dex,catalog,f).some(i=>i.name===f.item));
 assert.ok(legalMoves(Dex,dex,f.species).some(m=>m.id==='bitterblade'));
});
test('actual stats use level, nature, EVs, IVs, Mega base stats, and Shedinja HP',()=>{
 const s={species:'Jolteon',nature:'Timid',level:100,evs:{spe:252},ivs:{atk:0}};
 const result=calculatedStats(dex,'Jolteon',s);assert.equal(result.hp,271);assert.equal(result.spe,394);assert.equal(result.atk,121);
 assert.equal(calculatedStats(dex,'Jolteon-Mega',s).spe,449);assert.equal(calculatedStats(dex,'Shedinja',s).hp,1);
});
test('slot replacement and import enforce current Arena rules without mutating the old team',()=>{
 const team=[cloneSet(sample('dewgongmega')),cloneSet(sample('jolteon'))];
 const edit=cloneSet(team[0]);edit.evs={hp:252,spa:252,spe:252};assert.throws(()=>replaceTeamSlot(Dex,dex,team,0,edit),/510/);
 assert.throws(()=>replaceTeamSlot(Dex,dex,team,1,sample('dodriomega')),/Only one Mega/);
 assert.throws(()=>replaceTeamSlot(Dex,dex,team,1,sample('dewgong')),/Duplicate/);
 assert.throws(()=>parseTeamText(Dex,dex,'not a Pokemon'),/Unknown|needs/);
 assert.throws(()=>parseTeamText(Dex,dex,Teams.export([team[0]]),'doubles'),/at least two/);
 assert.equal(team[0].nature,'Calm');assert.equal(team[1].species,'Jolteon');
 const revised=replaceTeamSlot(Dex,dex,team,0,{...team[0],nature:'Modest'});assert.equal(revised[0].nature,'Modest');assert.equal(team[0].nature,'Calm');
 const d=sample('dewgongmega',doubles);assert.deepEqual(parseTeamText(Dex,dex,Teams.export([d,team[1]]),'doubles')[0].moves,d.moves);
});
