import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {createStakeoutMetrics} from './stakeout-metrics.js';
const mod=makeMod(Dex);mod.Pokedex.dugtriomega.abilities={0:'Stakeout'};
const dex=Dex.mod('megaarena',mod);
test('Stakeout telemetry distinguishes incoming opponents from opening leads and established opponents',()=>{
 const m=createStakeoutMetrics(dex);
 for(const line of ['|switch|p1a: Dugtrio|Dugtrio|100/100','|switch|p2a: Snorlax|Snorlax|100/100','|detailschange|p1a: Dugtrio|Dugtrio-Mega','|turn|1','|move|p1a: Dugtrio|Earthquake|p2a: Snorlax','|-damage|p2a: Snorlax|80/100','|turn|2','|switch|p2a: Blissey|Blissey|100/100','|move|p1a: Dugtrio|Earthquake|p2a: Blissey','|-damage|p2a: Blissey|0 fnt'])m.event(line);
 assert.equal(m.totals.otherHits,1);assert.equal(m.totals.switchInHits,1);assert.equal(m.totals.switchInKOs,1);assert.equal(m.totals.switchInDamage,100);
});
test('Mega Dugtrio Stakeout boosts damage against a voluntary switch-in',{timeout:20000},async()=>{
 const mon=(species,item,ability,moves,name=species)=>({species,name,item,ability,moves,level:100,nature:'Serious'});
 async function damage(switchIn){
  const stream=new BattleStreams.BattleStream({},dex),s=BattleStreams.getPlayerStreams(stream);
  const request=async player=>{for await(const chunk of player)for(const l of chunk.split('\n')){if(l.startsWith('|error|'))throw Error(l);if(l.startsWith('|request|')&&l.length>9){const r=JSON.parse(l.slice(9));if(r&&!r.wait)return r;}}throw Error('No request');};
  const choose=async(a,b)=>{await Promise.all([s.p1.write(a),s.p2.write(b)]);return Promise.all([request(s.p1),request(s.p2)]);};
  try{
   await s.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena',seed:[1,2,3,4]})+'\n>player p1 '+JSON.stringify({name:'Player',team:Teams.pack([mon('Dugtrio','Dugtrionite','Arena Trap',['Protect','Scratch'])])})+'\n>player p2 '+JSON.stringify({name:'Computer',team:Teams.pack([mon('Snorlax','','Thick Fat',['Splash'],'First'),mon('Snorlax','','Thick Fat',['Splash'],'Second')])}));
   const [a,b]=await Promise.all([request(s.p1),request(s.p2)]);if(a.teamPreview&&b.teamPreview)await choose('team 1','team 12');
   await choose('move 1 mega','move 1');
   assert.equal(stream.battle.p1.active[0].ability,'stakeout');
   await choose('move 2',switchIn?'switch 2':'move 1');
   const target=stream.battle.p2.active[0];return target.maxhp-target.hp;
  }finally{await s.omniscient.writeEnd();}
 }
 const ordinary=await damage(false),incoming=await damage(true);
 console.log('STAKEOUT_DAMAGE '+JSON.stringify({ordinary,incoming}));
 assert.ok(ordinary>0&&incoming/ordinary>=1.7&&incoming/ordinary<=2.3);
});
