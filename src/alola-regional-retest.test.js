import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {requireValidTeam} from './validation.js';
import {simulateBattle,summarize} from './playtest.js';
import {cresseliaSet,createRoomMetrics,summarizeRoom} from './poliwrath-room.js';
const focus=process.env.REGIONAL_RETEST_FOCUS,variant=process.env.REGIONAL_RETEST_VARIANT,format=process.env.REGIONAL_RETEST_FORMAT,offset=format==='doubles'?100000:0;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Alolan regional matched retest '+variant,{timeout:300000,skip:!variant},async()=>{
 const ref=JSON.parse(readFileSync('reports/alola-regional/'+focus+'-'+format+'-control.json','utf8'));
 const m=customMegas.find(x=>id(x.name)===focus);assert.ok(m,focus);
 const expected={"raichualolamega":{"ability":"Surge Surfer","stats":[60,95,75,135,105,115]},"sandslashalolamega":{"ability":"Shard Scatter","stats":[75,130,145,35,85,80]},"dugtrioalolamega":{"ability":"Steelworker","stats":[35,140,85,60,85,120]},"persianalolamega":{"ability":"Patronage","stats":[65,85,80,105,90,115]},"golemalolamega":{"ability":"Galvanize","stats":[80,150,150,65,95,55]},"mukalolamega":{"ability":"Toxic Runoff","stats":[105,135,100,80,120,60]},"exeggutoralolamega":{"ability":"Drought","stats":[95,125,105,155,95,55]}}[focus];
 assert.ok(expected);assert.equal(m.ability,expected.ability);assert.deepEqual(Object.values(m.stats),expected.stats);
 assert.ok(['control','terrain','terrain-offense','room','room-offense','offense','tailwind','pivot','bulky','sun-offense'].includes(variant));
 const ability=m.ability,dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),catalog=format==='doubles'?doublesCatalog(Dex,dex,singles):singles,p=catalog.find(p=>p.id===focus);
 assert.equal(p.megaAbility,ability);assert.equal(dex.species.get(p.label).abilities[0],ability);
 const set=structuredClone(ref.set),pool=poolFor(Dex,dex.species.get(set.species));
 const room=variant.startsWith('room')||variant==='sun-offense',tailwind=variant==='tailwind',terrain=variant.startsWith('terrain');
 const choose=options=>{const move=options.find(m=>pool.has(id(m))&&dex.moves.get(m).exists);assert.ok(move,options.join('/'));return move;};
 if(variant!=='control'){
  if(focus==='raichualolamega'&&terrain){if(variant==='terrain-offense'){set.nature='Modest';set.evs={hp:252,spa:252,spd:4};set.moves=[choose(['Thunderbolt','Discharge']),'Psychic',choose(['Focus Blast','Surf','Grass Knot']),'Protect'];}}
  if(focus==='sandslashalolamega'&&room){set.nature='Brave';set.ivs={...set.ivs,spe:0};if(variant==='room-offense')set.moves=['Icicle Crash','Iron Head',choose(['Earthquake','Rock Slide']),'Protect'];}
  if(focus==='dugtrioalolamega'){set.nature=variant==='tailwind'?'Adamant':'Jolly';set.moves=format==='singles'?['Earthquake','Iron Head','Sucker Punch',choose(['Swords Dance','Stone Edge'])]:['High Horsepower','Iron Head','Sucker Punch','Protect'];}
  if(focus==='persianalolamega'){set.moves=format==='singles'?['Dark Pulse','Psychic','Parting Shot',choose(['Thunder Wave','Taunt'])]:['Fake Out','Parting Shot',choose(['Snarl','Dark Pulse']),'Protect'];}
  if(focus==='golemalolamega'){if(variant==='offense')set.moves=[choose(['Double-Edge','Return','Body Slam']),'Heavy Slam','Earthquake',choose(['Fire Punch','Rock Blast','Stone Edge'])];else{set.nature='Careful';set.evs={hp:252,spd:252,atk:4};set.moves=[choose(['Double-Edge','Body Slam','Return']),'Heavy Slam','Earthquake','Stealth Rock'];}}
  if(focus==='mukalolamega'&&room){set.nature='Brave';set.ivs={...set.ivs,spe:0};if(variant==='room-offense')set.moves=['Poison Jab','Knock Off',choose(['Drain Punch','Shadow Sneak']),'Protect'];}
  if(focus==='exeggutoralolamega'&&room){set.nature='Quiet';set.ivs={...set.ivs,spe:0};if(variant==='sun-offense')set.moves=['Solar Beam','Dragon Pulse',choose(['Flamethrower','Heat Wave']),'Protect'];}
 }
    for(const m of set.moves)assert.ok(pool.has(id(m)),'Natural move unavailable: '+m);
 requireValidTeam(Dex,dex,[set]);
 const slow=(species,item,ability,nature,evs,moves,atk=31)=>({species,item,ability,nature,evs,moves,level:100,ivs:{hp:31,atk,def:31,spa:31,spd:31,spe:0}});
 const partners=()=>[cresseliaSet(),
 slow('Hariyama','Flame Orb','Guts','Brave',{hp:252,atk:252,spd:4},['Fake Out','Close Combat','Facade','Wide Guard']),
 slow('Torkoal','Charcoal','Drought','Quiet',{hp:252,spa:252,spd:4},['Eruption','Heat Wave','Earth Power','Protect'],0),
 slow('Rhyperior','Weakness Policy','Solid Rock','Brave',{hp:252,atk:252,spd:4},['Rock Slide','High Horsepower','Ice Punch','Protect']),
 slow('Amoonguss','Rocky Helmet','Regenerator','Sassy',{hp:252,spd:252,def:4},['Rage Powder','Spore','Pollen Puff','Protect'],0)];
 const windPartner={species:'Whimsicott',item:'Focus Sash',ability:'Prankster',nature:'Timid',evs:{hp:252,spe:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Tailwind','Moonblast','Encore','Protect'],level:100};
 const withWind=t=>{const rest=t.slice(1);const i=rest.findIndex(s=>id(dex.species.get(s.species).baseSpecies)==='whimsicott');rest.splice(i<0?0:i,1);return [windPartner,...rest];};
 const terrainPartner={species:'Pincurchin',item:'Terrain Extender',ability:'Electric Surge',nature:'Quiet',evs:{hp:252,spa:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:0},moves:['Thunderbolt','Hydro Pump','Recover','Protect'],level:100};
 const withTerrain=t=>{const rest=t.slice(1);const i=rest.findIndex(s=>id(dex.species.get(s.species).baseSpecies)==='pincurchin');rest.splice(i<0?0:i,1);return [terrainPartner,...rest];};
 const roomTeam=()=>{const p=partners();if(focus==='exeggutoralolamega'&&variant==='sun-offense')p[2]=slow('Venusaur','Life Orb','Chlorophyll','Quiet',{hp:252,spa:252,spd:4},['Solar Beam','Sludge Bomb','Earth Power','Protect'],0);return p;};
 const focusTeams=ref.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[set,...(room?roomTeam():tailwind?withWind(t):terrain?withTerrain(t):t.slice(1))])),opponents=ref.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 if(!room&&!tailwind&&!terrain)assert.deepEqual(focusTeams.map(t=>t.slice(1)),ref.focusTeamSets.map(t=>t.slice(1)));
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
 const result={focus,format,variant,set,stats:m.stats,megaTypes:m.types,megaAbility:p.megaAbility,...summarize(rows),roomMetrics:summarizeRoom(rows),movesUsed,errors,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 mkdirSync('out',{recursive:true});writeFileSync('out/'+focus+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 const {rows:_,...summary}=result;console.log('EXPERIMENT_RESULT '+JSON.stringify(summary));
});
