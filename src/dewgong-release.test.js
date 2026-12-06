import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {customMegas,makeMod,releasedMegas,checkReleaseSet} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {validateTeam} from './validation.js';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
import {complementaryTeam} from './team-modes.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
const pool=poolFor(Dex,Dex.species.get('dewgong'));
for(const name of ['icebeam','surf','auroraveil','encore','blizzard','hydropump','protect'])assert.ok(pool.has(name),'Dewgong learnset lacks '+name);
const singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);
test('Mega Dewgong release matches the approved design',()=>{
 const m=customMegas.find(x=>x.base==='Dewgong');assert.ok(m);
 assert.deepEqual(m.types,['Water','Ice']);assert.equal(m.ability,'Snow Warning');
 assert.deepEqual(m.stats,{hp:90,atk:90,def:110,spa:100,spd:125,spe:60});
 assert.deepEqual(m.addedMoves,['Aurora Veil']);assert.deepEqual(m.removedMoves,[]);
 const form=dex.species.get('dewgongmega');assert.equal(form.battleOnly,Dex.species.get('dewgong').name);assert.deepEqual(form.baseStats,m.stats);
 assert.equal(form.requiredItem,m.stone);assert.equal(form.abilities[0],'Snow Warning');
 assert.ok(releasedMegas(Dex,dex).some(x=>x.name===m.name));assert.ok(poolFor(Dex,Dex.species.get('dewgong')).has('auroraveil'));
 for(const [format,catalog] of [['singles',singles],['doubles',doubles]]){
  const p=catalog.find(x=>x.id==='dewgongmega');assert.ok(p?.curated);assert.equal(p.set.species,form.battleOnly);assert.equal(p.megaAbility,'Snow Warning');
  assert.equal(p.set.item,m.stone);assert.equal(p.set.ability,'Thick Fat');assert.equal(p.set.nature,'Calm');assert.deepEqual(p.set.evs,{hp:252,spd:252,spa:4});
  assert.deepEqual(p.set.moves,format==='doubles'?['Blizzard','Hydro Pump','Aurora Veil','Protect']:['Ice Beam','Surf','Aurora Veil','Encore']);
  checkReleaseSet(Dex,dex,p.set);assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);
  assert.deepEqual(validateTeam(Dex,dex,complementaryTeam(dex,catalog,p.id,6,()=>.3,format)),[]);
 }
 for(const back of [false,true])for(const shiny of [false,true]){
  assert.equal(spriteURL(m.name,back,{shiny,fallback:true}),spriteURL(m.base,back,{shiny}));assert.ok(spriteNeedsMegaMark(m.name,back,{shiny,fallback:true}));
 }
});
test('Snow Warning on evolution permits Aurora Veil on the same turn',{timeout:15000},async()=>{
 const stream=new BattleStreams.BattleStream({},dex),streams=BattleStreams.getPlayerStreams(stream);
 const pack=(species,item,ability,moves)=>Teams.pack([{species,item,ability,moves,level:100,nature:'Serious'}]);
 const request=async s=>{for await(const chunk of s){for(const line of chunk.split('\n')){if(line.startsWith('|error|'))throw Error(line);if(line.startsWith('|request|')&&line.length>9){const r=JSON.parse(line.slice(9));if(r&&!r.wait)return r;}}}throw Error('No request');};
 const choose=async(a,b)=>{await Promise.all([streams.p1.write(a),streams.p2.write(b)]);return Promise.all([request(streams.p1),request(streams.p2)]);};
 try{
  await streams.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena',seed:[1,2,3,4]})+'\n>player p1 '+JSON.stringify({name:'Player',team:pack('Dewgong','Dewgongite','Thick Fat',['Aurora Veil','Protect'])})+'\n>player p2 '+JSON.stringify({name:'Computer',team:pack('Magikarp','','Swift Swim',['Splash'])}));
  let [a,b]=await Promise.all([request(streams.p1),request(streams.p2)]);
  if(a.teamPreview&&b.teamPreview)[a,b]=await choose('team 1','team 1');
  const p=a.active[0];assert.ok(p.canMegaEvo||p.canMegaEvoX||p.canMegaEvoY);
  await choose('move 1 '+(p.canMegaEvo?'mega':p.canMegaEvoX?'megax':'megay'),'move 1');
  assert.equal(stream.battle.p1.active[0].ability,'snowwarning');
  assert.equal(stream.battle.field.weather,'snowscape');
  assert.ok(stream.battle.p1.sideConditions.auroraveil);
 }finally{await streams.omniscient.writeEnd();}
});
