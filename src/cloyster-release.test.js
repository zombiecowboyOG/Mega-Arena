import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {customMegas,makeMod,releasedMegas,checkReleaseSet,id} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {validateTeam} from './validation.js';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
import {complementaryTeam} from './team-modes.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('Mega Cloyster release preserves the approved Ice/Steel design',()=>{
 const m=customMegas.find(x=>x.base==='Cloyster');assert.ok(m);
 assert.deepEqual(m.types,['Ice','Steel']);assert.equal(m.ability,'Skill Link');assert.equal(m.stone,'Cloysterite');
 assert.deepEqual(m.stats,{hp:50,atk:130,def:215,spa:105,spd:70,spe:55});
 assert.deepEqual(m.addedMoves,[]);assert.deepEqual(m.removedMoves,[]);
 const form=dex.species.get('cloystermega');assert.equal(form.battleOnly,'Cloyster');assert.deepEqual(form.baseStats,m.stats);assert.deepEqual(form.types,['Ice','Steel']);
 assert.equal(form.requiredItem,m.stone);assert.equal(form.abilities[0],'Skill Link');
 assert.ok(releasedMegas(Dex,dex).some(x=>x.name===m.name));
 const singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);
 const pool=poolFor(Dex,Dex.species.get('cloyster'));
 for(const [format,catalog] of [['singles',singles],['doubles',doubles]]){
  const p=catalog.find(x=>x.id==='cloystermega');assert.ok(p?.curated);assert.equal(p.set.species,'Cloyster');assert.equal(p.megaAbility,'Skill Link');
  assert.equal(p.set.item,m.stone);assert.equal(p.set.ability,'Skill Link');assert.equal(p.set.nature,'Jolly');
  assert.deepEqual(p.set.evs,{atk:252,spe:252,spd:4});assert.equal(p.set.moves.length,4);
  assert.ok(p.set.moves.includes('Shell Smash'));assert.ok(p.set.moves.includes('Icicle Spear'));assert.equal(p.set.moves.includes('Protect'),format==='doubles');
  assert.ok(p.set.moves.every(move=>pool.has(id(move))),'Every move must be naturally legal');
  if(['shellsmash','iciclespear','rockblast',format==='doubles'?'protect':'liquidation'].every(k=>pool.has(k)))assert.deepEqual(p.set.moves,format==='doubles'?['Shell Smash','Icicle Spear','Rock Blast','Protect']:['Shell Smash','Icicle Spear','Rock Blast','Liquidation']);
  checkReleaseSet(Dex,dex,p.set);assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);
  assert.deepEqual(validateTeam(Dex,dex,complementaryTeam(dex,catalog,p.id,6,()=>.3,format)),[]);
  console.log('CLOYSTER_PRESET '+JSON.stringify({format,set:p.set}));
 }
 for(const back of [false,true])for(const shiny of [false,true]){
  assert.equal(spriteURL(m.name,back,{shiny}),spriteURL(m.base,back,{shiny}));assert.ok(spriteNeedsMegaMark(m.name,back,{shiny}));
 }
});
test('Mega Cloyster retains Skill Link and hits five times with Icicle Spear',{timeout:15000},async()=>{
 const stream=new BattleStreams.BattleStream({},dex),streams=BattleStreams.getPlayerStreams(stream);
 const pack=(species,item,ability,moves)=>Teams.pack([{species,item,ability,moves,level:100,nature:'Serious',evs:{hp:252,def:252},ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:31}}]);
 const logs=[];
 const request=async s=>{for await(const chunk of s){for(const line of chunk.split('\n')){if(line.startsWith('|error|'))throw Error(line);if(line.startsWith('|-hitcount|'))logs.push(line);if(line.startsWith('|request|')&&line.length>9){const r=JSON.parse(line.slice(9));if(r&&!r.wait)return r;}}}throw Error('No request');};
 const choose=async(a,b)=>{await Promise.all([streams.p1.write(a),streams.p2.write(b)]);return Promise.all([request(streams.p1),request(streams.p2)]);};
 try{
  await streams.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena',seed:[1,2,3,4]})+'\n>player p1 '+JSON.stringify({name:'Player',team:pack('Cloyster','Cloysterite','Skill Link',['Icicle Spear'])})+'\n>player p2 '+JSON.stringify({name:'Computer',team:pack('Registeel','','Clear Body',['Iron Defense'])}));
  let [a,b]=await Promise.all([request(streams.p1),request(streams.p2)]);
  if(a.teamPreview&&b.teamPreview)[a,b]=await choose('team 1','team 1');
  const p=a.active[0];assert.ok(p.canMegaEvo||p.canMegaEvoX||p.canMegaEvoY);
  await choose('move 1 '+(p.canMegaEvo?'mega':p.canMegaEvoX?'megax':'megay'),'move 1');
  assert.equal(stream.battle.p1.active[0].ability,'skilllink');
  assert.equal(stream.battle.p1.active[0].species.id,'cloystermega');
  assert.ok(logs.some(line=>line.endsWith('|5')),'Icicle Spear should strike five times: '+logs.join(';'));
 }finally{await streams.omniscient.writeEnd();}
});
