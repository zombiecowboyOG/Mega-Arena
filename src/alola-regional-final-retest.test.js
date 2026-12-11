import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {requireValidTeam} from './validation.js';
import {simulateBattle,summarize} from './playtest.js';
import {cresseliaSet,createRoomMetrics,summarizeRoom} from './poliwrath-room.js';
const focus=process.env.REGIONAL_FINAL_RETEST_FOCUS,variant=process.env.REGIONAL_FINAL_RETEST_VARIANT,format=process.env.REGIONAL_FINAL_RETEST_FORMAT,offset=format==='doubles'?100000:0;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};

import {complementaryTeam} from './team-modes.js';
test('Final approved Alolan regional presets and teams',()=>{const dex=Dex.mod('megaarena',makeMod(Dex)),s=buildCatalog(Dex,dex),d=doublesCatalog(Dex,dex,s);const exact={"sandslashalolamega":{"doubles":["Icicle Crash","Iron Head","Earthquake","Protect"],"doublesNature":"Brave","doublesSpeedIV":0},"persianalolamega":{"singles":["Dark Pulse","Psychic","Parting Shot","Thunder Wave"],"doubles":["Fake Out","Parting Shot","Snarl","Protect"]},"golemalolamega":{"singles":["Double-Edge","Heavy Slam","Earthquake","Fire Punch"]},"mukalolamega":{"doubles":["Poison Jab","Knock Off","Toxic","Protect"],"doublesNature":"Brave","doublesSpeedIV":0},"exeggutoralolamega":{"doubles":["Solar Beam","Dragon Pulse","Flamethrower","Protect"],"doublesNature":"Quiet","doublesSpeedIV":0}};for(const [key,b] of Object.entries(exact)){for(const [format,catalog] of [['singles',s],['doubles',d]]){const p=catalog.find(p=>p.id===key);if(b[format])assert.deepEqual(p.set.moves,b[format]);if(format==='doubles'&&b.doublesNature){assert.equal(p.set.nature,b.doublesNature);assert.equal(p.set.ivs.spe,0);const t=requireValidTeam(Dex,dex,complementaryTeam(dex,d,key,6,()=>0,'doubles'));assert.deepEqual(t.slice(1).map(q=>q.species),['Cresselia','Hariyama','Torkoal','Rhyperior','Amoonguss']);}}}});

test('Alolan regional experimental retest '+variant,{timeout:300000,skip:!variant},async()=>{
 const ref=JSON.parse(readFileSync('reports/alola-regional/'+focus+'-'+format+'-control.json','utf8'));
 const m=customMegas.find(x=>id(x.name)===focus);assert.ok(m,focus);
 const expected={"raichualolamega":{"ability":"Surge Surfer","stats":[60,95,75,135,105,115]},"dugtrioalolamega":{"ability":"Steelworker","stats":[35,140,85,60,85,120]}}[focus];
 assert.ok(expected);assert.equal(m.ability,expected.ability);assert.deepEqual(Object.values(m.stats),expected.stats);
 assert.ok(focus==='raichualolamega'?['control','transistor'].includes(variant):['control','balanced','bulky'].includes(variant));
 if(variant==='transistor')m.ability='Transistor';
 const candidateStats={"balanced":[35,130,100,50,90,120],"bulky":[35,125,100,50,100,115]}[variant];
 if(candidateStats)m.stats=Object.fromEntries(['hp','atk','def','spa','spd','spe'].map((s,i)=>[s,candidateStats[i]]));
 assert.equal(m.stats.hp,expected.stats[0]);assert.equal(Object.values(m.stats).reduce((a,b)=>a+b,0),expected.stats.reduce((a,b)=>a+b,0));
 const ability=m.ability,dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),catalog=format==='doubles'?doublesCatalog(Dex,dex,singles):singles,p=catalog.find(p=>p.id===focus);
 assert.equal(p.megaAbility,ability);assert.equal(dex.species.get(p.label).abilities[0],ability);
 const set=structuredClone(ref.set),pool=poolFor(Dex,dex.species.get(set.species));
 for(const m of set.moves)assert.ok(pool.has(id(m)),'Natural move unavailable: '+m);
 requireValidTeam(Dex,dex,[set]);
 const focusTeams=ref.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[set,...t.slice(1)])),opponents=ref.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.deepEqual(focusTeams,ref.focusTeamSets);
 assert.deepEqual(opponents,ref.opponentTeamSets);
 const rows=[],errors=[];
 for(let i=0;i<ref.rows.length;i++){
  const {opponent,lineup,seed}=ref.rows[i],index=ref.panel.indexOf(opponent),moves={};
  assert.ok(index>=0);const metrics=createRoomMetrics(dex,'p1',focus,'cresselia');
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],{...p,set},{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),onEvent:line=>{metrics.event(line);const [,kind,actor='',detail='']=line.split('|');if(kind==='move'&&actor.startsWith('p1')&&[id(set.species),focus].includes(id(actor.split(': ')[1]||'')))moves[detail]=(moves[detail]||0)+1;}});
   rows.push({...result,scenario:i,opponent,lineup,seed,movesUsed:moves,room:metrics.totals});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const movesUsed={};for(const r of rows)for(const [m,n] of Object.entries(r.movesUsed))movesUsed[m]=(movesUsed[m]||0)+n;
 const result={focus,format,variant,set,stats:m.stats,megaTypes:m.types,megaAbility:p.megaAbility,...summarize(rows),movesUsed,errors,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 mkdirSync('out',{recursive:true});writeFileSync('out/'+focus+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 const {rows:_,...summary}=result;console.log('EXPERIMENT_RESULT '+JSON.stringify(summary));
});
