import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {requireValidTeam} from './validation.js';
import {simulateBattle,summarize} from './playtest.js';
import {cresseliaSet,createRoomMetrics,summarizeRoom} from './poliwrath-room.js';
const focus=process.env.HISUI_RETEST_FOCUS,variant=process.env.HISUI_RETEST_VARIANT,format=process.env.HISUI_RETEST_FORMAT,offset=format==='doubles'?100000:0;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Hisuian regional matched retest '+variant,{timeout:300000,skip:!variant},async()=>{
 const ref=JSON.parse(readFileSync('reports/hisui-regional/'+focus+'-'+format+'-control.json','utf8'));
 const m=customMegas.find(x=>id(x.name)===focus);assert.ok(m,focus);
 const expected={"typhlosionhisuimega":{"ability":"Serene Grace","stats":[73,84,98,154,110,115]},"lilliganthisuimega":{"ability":"Flower Veil","stats":[70,145,95,50,95,125]},"arcaninehisuimega":{"ability":"Rock Head","stats":[95,150,110,105,100,95]},"avalugghisuimega":{"ability":"Rocky Payload","stats":[95,157,204,34,76,48]}}[focus];
 assert.ok(expected);assert.equal(m.ability,expected.ability);assert.deepEqual(Object.values(m.stats),expected.stats);
 assert.ok(['control','offense','tailwind','balanced','redirect','support','fast','fast-spread','defensive','room','room-defensive'].includes(variant));
 if(focus==='lilliganthisuimega'&&variant==='balanced'){m.stats=Object.fromEntries(['hp','atk','def','spa','spd','spe'].map((k,i)=>[k,[70,135,105,50,100,120][i]]));assert.equal(Object.values(m.stats).reduce((a,b)=>a+b),580);}

 const ability=m.ability,dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),catalog=format==='doubles'?doublesCatalog(Dex,dex,singles):singles,p=catalog.find(p=>p.id===focus);
 assert.equal(p.megaAbility,ability);assert.equal(dex.species.get(p.label).abilities[0],ability);
 const set=structuredClone(ref.set),pool=poolFor(Dex,dex.species.get(set.species));
 const room=variant.startsWith('room'),tailwind=variant==='tailwind',redirect=variant==='redirect'||variant==='support';
 const choose=options=>{const move=options.find(m=>pool.has(id(m))&&dex.moves.get(m).exists);assert.ok(move,options.join('/'));return move;};
 if(focus==='typhlosionhisuimega'&&variant!=='control'){set.moves=['Heat Wave','Infernal Parade',choose(['Focus Blast','Extrasensory','Shadow Ball']),'Protect'];}
 if(focus==='lilliganthisuimega'&&format==='doubles'){
  if(variant==='offense')set.moves=['Leaf Blade','Close Combat',choose(['Ice Spinner','Sleep Powder']),'Protect'];
  if(variant==='support')set.moves=['Leaf Blade','Close Combat',choose(['Sleep Powder','After You','Victory Dance']),'Protect'];
 }
 if(focus==='arcaninehisuimega'&&variant!=='control'){set.nature='Jolly';set.evs={atk:252,spe:252,hp:4};if(variant==='fast-spread'||tailwind)set.moves=['Flare Blitz',choose(['Rock Slide','Head Smash']),'Extreme Speed','Protect'];}
 if(focus==='avalugghisuimega'&&variant.includes('defensive')){set.nature=format==='singles'?'Impish':'Relaxed';set.evs={hp:252,def:252,spd:4};if(format==='doubles')set.ivs={...set.ivs,spe:0};}
 for(const m of set.moves)assert.ok(pool.has(id(m)),'Natural move unavailable: '+m);
 requireValidTeam(Dex,dex,[set]);
 const slow=(species,item,ability,nature,evs,moves,atk=31)=>({species,item,ability,nature,evs,moves,level:100,ivs:{hp:31,atk,def:31,spa:31,spd:31,spe:0}});
 const partners=()=>[cresseliaSet(),
 slow('Hariyama','Flame Orb','Guts','Brave',{hp:252,atk:252,spd:4},['Fake Out','Close Combat','Facade','Wide Guard']),
 slow('Torkoal','Charcoal','Drought','Quiet',{hp:252,spa:252,spd:4},['Eruption','Heat Wave','Earth Power','Protect'],0),
 slow('Rhyperior','Weakness Policy','Solid Rock','Brave',{hp:252,atk:252,spd:4},['Rock Slide','High Horsepower','Ice Punch','Protect']),
 slow('Amoonguss','Rocky Helmet','Regenerator','Sassy',{hp:252,spd:252,def:4},['Rage Powder','Spore','Pollen Puff','Protect'],0)];
 const wind={species:'Whimsicott',item:'Focus Sash',ability:'Prankster',nature:'Timid',evs:{hp:252,spe:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Tailwind','Moonblast','Encore','Protect'],level:100};
 const redirection={species:'Amoonguss',item:'Rocky Helmet',ability:'Regenerator',nature:'Calm',evs:{hp:252,spd:252,def:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Rage Powder','Spore','Pollen Puff','Protect'],level:100};
 const withPartner=(t,partner)=>{const rest=t.slice(1),i=rest.findIndex(s=>id(dex.species.get(s.species).baseSpecies)===id(partner.species));rest.splice(i<0?0:i,1);return [partner,...rest];};
 const focusTeams=ref.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[set,...(room?partners():tailwind?withPartner(t,wind):redirect?withPartner(t,redirection):t.slice(1))])),opponents=ref.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 if(!room&&!tailwind&&!redirect)assert.deepEqual(focusTeams.map(t=>t.slice(1)),ref.focusTeamSets.map(t=>t.slice(1)));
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
 const result={focus,format,variant,set,focusTeamSets:focusTeams,opponentTeamSets:opponents,panel:ref.panel,stats:m.stats,megaTypes:m.types,megaAbility:p.megaAbility,...summarize(rows),roomMetrics:summarizeRoom(rows),movesUsed,errors,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 mkdirSync('out',{recursive:true});writeFileSync('out/'+focus+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 const {rows:_,focusTeamSets:__,opponentTeamSets:___,...summary}=result;console.log('EXPERIMENT_RESULT '+JSON.stringify(summary));
});
