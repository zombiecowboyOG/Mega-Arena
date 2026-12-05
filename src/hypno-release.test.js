import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {customMegas,makeMod,releasedMegas,checkReleaseSet,id} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {validateTeam} from './validation.js';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
import {complementaryTeam} from './team-modes.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('Mega Hypno matches the approved master and visual entries',()=>{
 const m=customMegas.find(x=>x.base==='Hypno');assert.ok(m);
 assert.deepEqual(m.types,['Psychic','Dark']);assert.equal(m.ability,'Unaware');assert.equal(m.stone,'Hypnoite');
 assert.deepEqual(m.stats,{hp:85,atk:83,def:90,spa:108,spd:135,spe:82});
 assert.deepEqual(m.addedMoves,['Recover']);assert.deepEqual(m.removedMoves,[]);
 const form=dex.species.get('hypnomega');assert.equal(form.battleOnly,'Hypno');assert.deepEqual(form.baseStats,m.stats);
 assert.equal(form.requiredItem,m.stone);assert.equal(form.abilities[0],'Unaware');
 assert.ok(releasedMegas(Dex,dex).some(x=>x.name===m.name));
 const singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);
 const pool=poolFor(Dex,Dex.species.get('hypno'));assert.ok(pool.has('recover'));
 for(const [format,catalog] of [['singles',singles],['doubles',doubles]]){
  const p=catalog.find(x=>x.id==='hypnomega');assert.ok(p?.curated);assert.equal(p.set.species,'Hypno');assert.equal(p.megaAbility,'Unaware');
  assert.equal(p.set.item,m.stone);assert.equal(p.set.ability,'Insomnia');assert.equal(p.set.nature,'Calm');
  assert.deepEqual(p.set.evs,{hp:252,spd:252,spa:4});assert.equal(p.set.ivs.atk,0);assert.equal(p.set.moves.length,4);
  assert.ok(p.set.moves.includes('Recover'));assert.equal(p.set.moves.includes('Protect'),format==='doubles');
  assert.ok(p.set.moves.every(move=>pool.has(id(move))),'Every move must be legal');
  if(['psychic','darkpulse','recover',format==='doubles'?'protect':'thunderwave'].every(k=>pool.has(k)))assert.deepEqual(p.set.moves,['Psychic','Dark Pulse','Recover',format==='doubles'?'Protect':'Thunder Wave']);
  checkReleaseSet(Dex,dex,p.set);assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);
  assert.deepEqual(validateTeam(Dex,dex,complementaryTeam(dex,catalog,p.id,6,()=>.3,format)),[]);
  console.log('HYPNO_PRESET '+JSON.stringify({format,set:p.set}));
 }
 for(const back of [false,true])for(const shiny of [false,true]){
  assert.equal(spriteURL(m.name,back,{shiny}),spriteURL(m.base,back,{shiny}));assert.ok(spriteNeedsMegaMark(m.name,back,{shiny}));
 }
});
test('Hypno Mega Evolves into Unaware and can use approved Recover',{timeout:15000},async()=>{
 const stream=new BattleStreams.BattleStream({},dex),streams=BattleStreams.getPlayerStreams(stream);
 const pack=(species,item,ability,moves)=>Teams.pack([{species,item,ability,moves,level:100,nature:'Serious'}]);
 const request=async s=>{for await(const chunk of s){for(const line of chunk.split('\n')){if(line.startsWith('|error|'))throw Error(line);if(line.startsWith('|request|')&&line.length>9){const r=JSON.parse(line.slice(9));if(r&&!r.wait)return r;}}}throw Error('No request');};
 const choose=async(a,b)=>{await Promise.all([streams.p1.write(a),streams.p2.write(b)]);return Promise.all([request(streams.p1),request(streams.p2)]);};
 try{
  await streams.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena',seed:[1,2,3,4]})+'\n>player p1 '+JSON.stringify({name:'Player',team:pack('Hypno','Hypnoite','Insomnia',['Recover'])})+'\n>player p2 '+JSON.stringify({name:'Computer',team:pack('Magikarp','','Swift Swim',['Splash'])}));
  let [a,b]=await Promise.all([request(streams.p1),request(streams.p2)]);
  if(a.teamPreview&&b.teamPreview)[a,b]=await choose('team 1','team 1');
  const p=a.active[0];assert.ok(p.canMegaEvo||p.canMegaEvoX||p.canMegaEvoY);
  await choose('move 1 '+(p.canMegaEvo?'mega':p.canMegaEvoX?'megax':'megay'),'move 1');
  const mon=stream.battle.p1.active[0];assert.equal(mon.ability,'unaware');assert.equal(mon.species.id,'hypnomega');
  mon.hp=Math.floor(mon.maxhp/2);const before=mon.hp;
  await choose('move 1','move 1');assert.ok(mon.hp>before,'Recover should heal the evolved Hypno');
 }finally{await streams.omniscient.writeEnd();}
});
