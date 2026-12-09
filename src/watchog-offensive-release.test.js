import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,Battle} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {installLookoutTrial} from './watchog-lookout-trial.js';
test('Offensive Lookout boosts damage only against revealed opponents, and retains the expanded defensive effect',()=>{
 const a=installLookoutTrial(makeMod(Dex),'offensive').Abilities.lookout;
 const holder={},foe={moveSlots:[{id:'thunderbolt'},{id:'thunder'}]},other={};
 const ctx={dex:Dex,effectState:{revealed:[{foe,move:'thunder'}]},chainModify:x=>x};
 assert.equal(a.onModifyDamage.call(ctx,100,holder,foe,Dex.moves.get('Knock Off')),1.3);
 assert.equal(a.onModifyDamage.call(ctx,100,holder,other,Dex.moves.get('Knock Off')),undefined);
 assert.equal(a.onModifyDamage.call(ctx,100,holder,foe,Dex.moves.get('Thunder Wave')),undefined);
 assert.equal(a.onSourceModifyDamage.call(ctx,100,foe,holder,Dex.moves.get('Thunder')),.5);
 assert.equal(a.onSourceModifyDamage.call(ctx,100,foe,holder,Dex.moves.get('Thunderbolt')),undefined);
});
test('Offensive Lookout increases actual damage in the simulator',()=>{
 const run=variant=>{
  const dex=Dex.mod('megaarena',installLookoutTrial(makeMod(Dex),variant));
  const b=new Battle({formatid:'gen9megaarena',seed:[11,22,33,44],send:()=>{}},dex);
  b.setPlayer('p1',{name:'Focus',team:[{species:'Watchog',ability:'Analytic',item:'Watchogite',moves:['Knock Off'],level:100}]});
  b.setPlayer('p2',{name:'Opponent',team:[{species:'Snorlax',ability:'Thick Fat',moves:['Amnesia','Body Slam'],level:100}]});
  b.choose('p1','team 1');b.choose('p2','team 1');
  const target=b.p2.active[0],hp=target.hp;
  b.choose('p1','move 1 mega');b.choose('p2','move 1');
  const holder=b.p1.active[0];assert.equal(holder.species.id,'watchogmega');assert.ok(holder.abilityState.revealed.some(r=>r.foe===target));
  const result=hp-target.hp;b.destroy();return result;
 };
 const base=run('expanded'),boosted=run('offensive');
 assert.ok(base>0);assert.ok(boosted/base>1.27&&boosted/base<1.33,JSON.stringify({base,boosted}));
});
