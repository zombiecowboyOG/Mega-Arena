import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,Battle} from '@pkmn/sim';
import {makeMod,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {requireValidTeam} from './validation.js';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
test('Darmanitan uses a single collectible Mega build and both canonical stat spreads',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);
 assert.deepEqual(catalog.filter(p=>p.mega&&p.family==='darmanitan').map(p=>p.id).sort(),['darmanitangalarmega','darmanitanmega']);
 for(const [form,base,stats] of [['Darmanitan-Mega','Darmanitan',[105,170,85,40,75,105]],['Darmanitan-Zen-Mega','Darmanitan-Zen',[105,70,125,170,130,40]]]){
  const s=dex.species.get(form);assert.deepEqual(Object.values(s.baseStats),stats);assert.equal(s.bst,Dex.species.get(base).bst+100);assert.equal(s.abilities[0],'Zen Mode');
  for(const back of [false,true])for(const shiny of [false,true]){assert.equal(spriteURL(form,back,{shiny}),spriteURL(base,back,{shiny}));assert.ok(spriteNeedsMegaMark(form,back,{shiny}));}
 }
 for(const builds of [catalog,doublesCatalog(Dex,dex,catalog)]){const p=builds.find(p=>p.id==='darmanitanmega');assert.ok(p?.curated);requireValidTeam(Dex,dex,[p.set]);}
});
test('Mega Zen Mode changes only at residual, keeps Mega Evolution, HP, status, boosts and move PP, then reverses',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex));
 const b=new Battle({formatid:'gen9megaarena',seed:[11,22,33,44],send:()=>{}},dex);
 b.setPlayer('p1',{name:'Focus',team:[{species:'Darmanitan',ability:'Sheer Force',item:'Darmanitanite',moves:['Protect','Flamethrower'],level:100},{species:'Blissey',ability:'Natural Cure',moves:['Protect'],level:100}]});
 b.setPlayer('p2',{name:'Opponent',team:[{species:'Snorlax',ability:'Thick Fat',moves:['Protect','Amnesia'],level:100}]});
 b.choose('p1','team 12');b.choose('p2','team 1');
 b.choose('p1','move 1 mega');b.choose('p2','move 2');
 const mon=b.p1.active[0];assert.equal(mon.species.id,'darmanitanmega');const max=mon.maxhp;
 mon.hp=Math.floor(max/2);mon.boosts.spa=2;mon.setStatus('par');
 b.choose('p1','move 1');b.choose('p2','move 2');
 assert.equal(mon.species.id,'darmanitanzenmega');assert.equal(mon.baseSpecies.id,'darmanitanmega');assert.equal(mon.hp,Math.floor(max/2));assert.equal(mon.maxhp,max);assert.equal(mon.status,'par');assert.equal(mon.boosts.spa,2);assert.equal(mon.ability,'zenmode');assert.ok(!mon.canMegaEvo);assert.deepEqual(mon.getTypes(),['Fire','Psychic']);
 const pp=mon.moveSlots[0].pp;
 mon.hp=Math.floor(max/2)+1;
 b.choose('p1','move 1');b.choose('p2','move 2');
 assert.equal(mon.species.id,'darmanitanmega');assert.equal(mon.hp,Math.floor(max/2)+1);assert.equal(mon.boosts.spa,2);assert.equal(mon.status,'par');assert.ok(mon.moveSlots[0].pp<=pp);assert.deepEqual(mon.getTypes(),['Fire']);
 mon.hp=Math.floor(max/2);b.choose('p1','move 1');b.choose('p2','move 2');assert.equal(mon.species.id,'darmanitanzenmega');
 b.choose('p1','switch 2');b.choose('p2','move 2');assert.equal(mon.species.id,'darmanitanmega');assert.equal(mon.status,'par');
 b.choose('p1','switch 2');b.choose('p2','move 2');assert.equal(b.p1.active[0],mon);assert.equal(mon.species.id,'darmanitanzenmega');assert.ok(!mon.canMegaEvo);
 b.destroy();
});
test('Ordinary Darmanitan can Mega Evolve even after entering its original Zen form',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),b=new Battle({formatid:'gen9megaarena',seed:[1,2,3,4],send:()=>{}},dex);
 b.setPlayer('p1',{name:'Focus',team:[{species:'Darmanitan',ability:'Zen Mode',item:'Darmanitanite',moves:['Protect'],level:100}]});
 b.setPlayer('p2',{name:'Opponent',team:[{species:'Snorlax',ability:'Thick Fat',moves:['Amnesia'],level:100}]});
 b.choose('p1','team 1');b.choose('p2','team 1');const mon=b.p1.active[0];mon.hp=Math.floor(mon.maxhp/2);
 b.choose('p1','move 1');b.choose('p2','move 1');assert.equal(mon.species.id,'darmanitanzen');
 b.choose('p1','move 1 mega');b.choose('p2','move 1');assert.equal(mon.species.id,'darmanitanzenmega');assert.equal(mon.baseSpecies.id,'darmanitanmega');assert.ok(!mon.canMegaEvo);b.destroy();
});
