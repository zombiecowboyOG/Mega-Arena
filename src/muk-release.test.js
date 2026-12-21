import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {customMegas,makeMod,releasedMegas,checkReleaseSet,id} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {validateTeam} from './validation.js';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
import {complementaryTeam} from './team-modes.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('Mega Muk release matches the approved Kantonian design',()=>{
 const m=customMegas.find(x=>x.base==='Muk');assert.ok(m);
 assert.deepEqual(m.types,['Poison']);assert.equal(m.ability,'Stamina');assert.equal(m.stone,'Mukite');
 assert.deepEqual(m.stats,{hp:105,atk:130,def:100,spa:75,spd:125,spe:65});
 assert.deepEqual(m.addedMoves,[]);assert.deepEqual(m.removedMoves,[]);
 const form=dex.species.get('mukmega');assert.equal(form.battleOnly,'Muk');assert.deepEqual(form.baseStats,m.stats);
 assert.equal(form.requiredItem,m.stone);assert.equal(form.abilities[0],'Stamina');
 assert.ok(releasedMegas(Dex,dex).some(x=>x.name===m.name));const alola=customMegas.find(x=>x.base==='Muk-Alola');assert.ok(alola);assert.equal(alola.ability,'Toxic Runoff');assert.deepEqual(dex.items.get('Mukite').megaStone,{Muk:'Muk-Mega','Muk-Alola':'Muk-Alola-Mega'});
 const singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);
 const pool=poolFor(Dex,Dex.species.get('muk'));
 for(const [format,catalog] of [['singles',singles],['doubles',doubles]]){
  const p=catalog.find(x=>x.id==='mukmega');assert.ok(p?.curated);assert.equal(p.set.species,'Muk');assert.equal(p.megaAbility,'Stamina');
  assert.equal(p.set.item,m.stone);assert.equal(p.set.ability,'Poison Touch');assert.equal(p.set.nature,'Adamant');
  assert.deepEqual(p.set.evs,{hp:252,atk:252,spd:4});assert.equal(p.set.moves.length,4);assert.ok(p.set.moves.includes('Poison Jab'));assert.equal(p.set.moves.includes('Protect'),format==='doubles');
  assert.ok(p.set.moves.every(move=>pool.has(id(move))),'Every move must be naturally legal');
  if(['poisonjab','knockoff','drainpunch',format==='doubles'?'protect':'shadowsneak'].every(k=>pool.has(k)))assert.deepEqual(p.set.moves,format==='doubles'?['Poison Jab','Knock Off','Drain Punch','Protect']:['Poison Jab','Knock Off','Drain Punch','Shadow Sneak']);
  checkReleaseSet(Dex,dex,p.set);assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);
  assert.deepEqual(validateTeam(Dex,dex,complementaryTeam(dex,catalog,p.id,6,()=>.3,format)),[]);
  console.log('MUK_PRESET '+JSON.stringify({format,set:p.set}));
 }
 for(const back of [false,true])for(const shiny of [false,true]){
  const dedicated='./sprites/muk-mega'+(back?'-back':'')+(shiny?'-shiny':'')+'.png';
  assert.equal(spriteURL(m.name,back,{shiny}),dedicated);
  assert.equal(spriteNeedsMegaMark(m.name,back,{shiny}),false);
  assert.equal(spriteURL(m.name,back,{shiny,fallback:true}),spriteURL(m.base,back,{shiny}));
  assert.equal(spriteNeedsMegaMark(m.name,back,{shiny,fallback:true}),true);
  assert.equal(spriteURL('Muk-Alola-Mega',back,{shiny}),spriteURL('Muk-Alola',back,{shiny}));
  assert.equal(spriteNeedsMegaMark('Muk-Alola-Mega',back,{shiny}),true);
 }
});
test('Muk Mega Evolves and gains Defense from an incoming attack',{timeout:15000},async()=>{
 const stream=new BattleStreams.BattleStream({},dex),streams=BattleStreams.getPlayerStreams(stream);
 const pack=(species,item,ability,moves)=>Teams.pack([{species,item,ability,moves,level:100,nature:'Serious'}]);
 const request=async s=>{for await(const chunk of s){for(const line of chunk.split('\n')){if(line.startsWith('|error|'))throw Error(line);if(line.startsWith('|request|')&&line.length>9){const r=JSON.parse(line.slice(9));if(r&&!r.wait)return r;}}}throw Error('No request');};
 const choose=async(a,b)=>{await Promise.all([streams.p1.write(a),streams.p2.write(b)]);return Promise.all([request(streams.p1),request(streams.p2)]);};
 try{
  await streams.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena',seed:[1,2,3,4]})+'\n>player p1 '+JSON.stringify({name:'Player',team:pack('Muk','Mukite','Poison Touch',['Poison Jab'])})+'\n>player p2 '+JSON.stringify({name:'Computer',team:pack('Corviknight','','Pressure',['Body Press'])}));
  let [a,b]=await Promise.all([request(streams.p1),request(streams.p2)]);
  if(a.teamPreview&&b.teamPreview)[a,b]=await choose('team 1','team 1');
  const p=a.active[0];assert.ok(p.canMegaEvo||p.canMegaEvoX||p.canMegaEvoY);
  await choose('move 1 '+(p.canMegaEvo?'mega':p.canMegaEvoX?'megax':'megay'),'move 1');
  assert.equal(stream.battle.p1.active[0].ability,'stamina');
  assert.equal(stream.battle.p1.active[0].boosts.def,1);
 }finally{await streams.omniscient.writeEnd();}
});
