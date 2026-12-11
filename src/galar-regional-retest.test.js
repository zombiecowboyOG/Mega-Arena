import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {requireValidTeam} from './validation.js';
import {simulateBattle,summarize} from './playtest.js';
import {cresseliaSet,createRoomMetrics,summarizeRoom} from './poliwrath-room.js';
const focus=process.env.GALAR_RETEST_FOCUS,variant=process.env.GALAR_RETEST_VARIANT,format=process.env.GALAR_RETEST_FORMAT,offset=format==='doubles'?100000:0;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Galarian regional matched retest '+variant,{timeout:300000,skip:!variant},async()=>{
 const ref=JSON.parse(readFileSync('reports/galar-regional/'+focus+'-'+format+'-control.json','utf8'));
 const m=customMegas.find(x=>id(x.name)===focus);assert.ok(m,focus);
 const expected={"slowbrogalarmega":{"ability":"Merciless","stats":[95,130,120,125,90,30]},"moltresgalarmega":{"ability":"Soul-Heart","stats":[90,85,105,140,150,110]},"stunfiskgalarmega":{"ability":"Stakeout","stats":[109,121,135,66,105,35]}}[focus];
 assert.ok(expected);assert.equal(m.ability,expected.ability);assert.deepEqual(Object.values(m.stats),expected.stats);
 assert.ok(['control','mixed','poison','poison-mixed','room','room-poison','room-poison-mixed','berserk','room-steel'].includes(variant));
 if(variant==='berserk')m.ability='Berserk';
 const ability=m.ability,dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),catalog=format==='doubles'?doublesCatalog(Dex,dex,singles):singles,p=catalog.find(p=>p.id===focus);
 assert.equal(p.megaAbility,ability);assert.equal(dex.species.get(p.label).abilities[0],ability);
 const set=structuredClone(ref.set),pool=poolFor(Dex,dex.species.get(set.species));
 const room=variant.startsWith('room'),poison=variant.includes('poison'),mixed=variant.includes('mixed');
 const choose=options=>{const move=options.find(m=>pool.has(id(m))&&dex.moves.get(m).exists);assert.ok(move,options.join('/'));return move;};
 if(focus==='slowbrogalarmega'&&mixed){
  set.nature='Quiet';set.evs={hp:252,atk:124,spa:132};set.ivs={...set.ivs,atk:31,spe:0};
  set.moves=format==='singles'?['Shell Side Arm',choose(['Zen Headbutt','Psychic']),'Slack Off',choose(['Toxic','Flamethrower'])]:['Shell Side Arm',choose(['Zen Headbutt','Psychic']),choose(['Earthquake','Drain Punch','Flamethrower']),'Protect'];
 }
 if(focus==='stunfiskgalarmega'&&variant==='room-steel'){
  const options=['Heavy Slam','Gyro Ball','Iron Head','Metal Claw'].filter(n=>pool.has(id(n))&&dex.moves.get(n).exists);
  assert.ok(options.length);set.moves[1]=options[0];
 }
 for(const m of set.moves)assert.ok(pool.has(id(m)),'Natural move unavailable: '+m);
 requireValidTeam(Dex,dex,[set]);
 const slow=(species,item,ability,nature,evs,moves,atk=31)=>({species,item,ability,nature,evs,moves,level:100,ivs:{hp:31,atk,def:31,spa:31,spd:31,spe:0}});
 const partners=()=>[cresseliaSet(),
 slow('Hariyama','Flame Orb','Guts','Brave',{hp:252,atk:252,spd:4},['Fake Out','Close Combat','Facade','Wide Guard']),
 slow('Torkoal','Charcoal','Drought','Quiet',{hp:252,spa:252,spd:4},['Eruption','Heat Wave','Earth Power','Protect'],0),
 slow('Rhyperior','Weakness Policy','Solid Rock','Brave',{hp:252,atk:252,spd:4},['Rock Slide','High Horsepower','Ice Punch','Protect']),
 slow('Amoonguss','Rocky Helmet','Regenerator','Sassy',{hp:252,spd:252,def:4},['Rage Powder','Spore','Pollen Puff','Protect'],0)];
 const toxicSpikes={species:'Toxapex',item:'Black Sludge',ability:'Regenerator',nature:'Bold',evs:{hp:252,def:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Toxic Spikes','Toxic','Recover','Scald'],level:100};
 const poisonPartner=slow('Amoonguss','Rocky Helmet','Regenerator','Sassy',{hp:252,spd:252,def:4},['Rage Powder','Pollen Puff','Sludge Bomb','Toxic'],0);
 const withPoison=t=>{const rest=t.slice(1);const i=rest.findIndex(s=>id(dex.species.get(s.species).baseSpecies)==='toxapex');rest.splice(i<0?0:i,1);return [toxicSpikes,...rest];};
 const roomTeam=()=>{const p=partners();if(poison){p[4]=poisonPartner;p[2]=slow('Toxapex','Black Sludge','Regenerator','Sassy',{hp:252,def:252,spd:4},['Toxic Spikes','Toxic','Recover','Scald'],0);}return p;};
 const focusTeams=ref.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[set,...(room?roomTeam():poison?withPoison(t):t.slice(1))])),opponents=ref.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 if(!room&&!poison)assert.deepEqual(focusTeams.map(t=>t.slice(1)),ref.focusTeamSets.map(t=>t.slice(1)));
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
