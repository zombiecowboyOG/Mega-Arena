import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,Battle} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {installLookoutTrial} from './watchog-lookout-trial.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {complementaryTeam} from './team-modes.js';
import {requireValidTeam} from './validation.js';
test('Approved Stoutland complementary teams preserve the exact tested snow partner',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const format of ['singles','doubles']){
  const catalog=format==='singles'?singles:doublesCatalog(Dex,dex,singles);
  for(const size of [2,6]){
   const team=complementaryTeam(dex,catalog,'stoutlandmega',size,()=>.5,format);requireValidTeam(Dex,dex,team);
   assert.equal(team[0].species,'Stoutland');assert.equal(team[1].species,'Ninetales-Alola');assert.equal(team[1].ability,'Snow Warning');assert.equal(team[1].item,'Light Clay');
   assert.deepEqual(team[1].moves,['Blizzard','Moonblast','Aurora Veil',format==='doubles'?'Protect':'Encore']);
  }
 }
});
test('Experimental Lookout reveals newly switched opponents in a real battle',()=>{
 const dex=Dex.mod('megaarena',installLookoutTrial(makeMod(Dex),'expanded'));
 const b=new Battle({formatid:'gen9megaarena',send:()=>{}},dex);
 b.setPlayer('p1',{name:'Focus',team:[{species:'Watchog',ability:'Analytic',item:'Watchogite',moves:['Protect','Super Fang'],level:100}]});
 b.setPlayer('p2',{name:'Opponent',team:[{species:'Snorlax',ability:'Thick Fat',moves:['Protect','Body Slam'],level:100},{species:'Blissey',ability:'Natural Cure',moves:['Protect','Hyper Voice'],level:100}]});
 b.choose('p1','team 1');b.choose('p2','team 12');
 b.choose('p1','move 1 mega');b.choose('p2','move 1');
 const mon=b.p1.active[0];assert.equal(mon.species.id,'watchogmega');assert.deepEqual(mon.abilityState.revealed.map(r=>r.move),['bodyslam']);
 b.choose('p1','move 2');b.choose('p2','switch 2');
 assert.deepEqual(mon.abilityState.revealed.map(r=>r.move),['bodyslam','hypervoice']);
 b.destroy();
});
