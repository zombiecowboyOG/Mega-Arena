import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
const format=process.env.HOOH_FINAL_FORMAT,variant=process.env.HOOH_FINAL_VARIANT;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Approved Miltank doubles moveset',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),p=doublesCatalog(Dex,dex,singles).find(p=>p.id==='miltankmega');
 assert.deepEqual(p.set.moves,['Body Slam','High Horsepower','Thunder Wave','Protect']);requireValidTeam(Dex,dex,[p.set]);
});
test('Ho-Oh matched ability retest '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const restricted=variant.startsWith('restricted-'),trial=variant.endsWith('magic-guard'),ability=trial?'Magic Guard':'Regenerator',offset=format==='doubles'?100000:0;
 const refFile='../reports/johto-batch-3-review/hooh-'+format+'-'+(restricted?'restricted-mega':'control')+'.json';
 const reference=JSON.parse(readFileSync(new URL(refFile,import.meta.url),'utf8'));
 assert.equal(reference.sourceCommit,'f77d338dbd43c1183a3e7d8fd5be2dd4295822e1');
 const m=customMegas.find(m=>id(m.base)==='hooh');assert.ok(['Regenerator','Magic Guard'].includes(m.ability));m.ability=ability;
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles),original=builds.find(p=>p.id==='hoohmega');
 assert.equal(original.megaAbility,ability);assert.deepEqual(dex.species.get('Ho-Oh-Mega').baseStats,{hp:106,atk:165,def:115,spa:125,spd:169,spe:100});
 const set=structuredClone(reference.set),panel=reference.panel,focusTeams=reference.focusTeamSets.map(t=>requireValidTeam(Dex,dex,t)),opponents=reference.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.deepEqual(focusTeams,reference.focusTeamSets);assert.deepEqual(opponents,reference.opponentTeamSets);
 const p={...original,set},rows=[],errors=[];
 for(let i=0;i<100;i++){
  const index=i%panel.length,round=Math.floor(i/panel.length),lineup=(index+round*3)%focusTeams.length;
  const random=rng(527193+offset+i*1109),seed=Array.from({length:4},()=>Math.floor(random()*65536));
  assert.deepEqual(seed,reference.rows[i].seed);assert.equal(panel[index],reference.rows[i].opponent);assert.equal(lineup,reference.rows[i].lineup);
  const utility={braveBird:0,sacredFire:0,recover:0,tailwind:0,protect:0,megaRecoil:0,megaHazardHits:0,megaResidualHits:0};let evolved=false;
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),onEvent:line=>{
    const [,kind,actor='',details='']=line.split('|');if(!actor.startsWith('p1')||!id(actor.split(': ')[1]||'').startsWith('hooh'))return;
    if(kind==='-mega'||kind==='detailschange'&&id(details).startsWith('hoohmega'))evolved=true;
    if(kind==='move'){const k={'Brave Bird':'braveBird','Sacred Fire':'sacredFire','Recover':'recover','Tailwind':'tailwind','Protect':'protect'}[details];if(k)utility[k]++;}
    if(evolved&&kind==='-damage'){if(/\[from\] recoil/i.test(line))utility.megaRecoil++;if(/\[from\] (Stealth Rock|Spikes)/i.test(line))utility.megaHazardHits++;if(/\[from\] (brn|psn|Sandstorm|Leech Seed)/i.test(line))utility.megaResidualHits++;}
   }});
   rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const result={focus:'hoohmega',format,variant,ability,restricted,set,panel,...summarize(rows),utility:Object.fromEntries(Object.keys(rows[0].utility).map(k=>[k,rows.reduce((s,r)=>s+r.utility[k],0)])),errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 if(!trial){assert.equal(result.wins,reference.wins);assert.equal(result.losses,reference.losses);assert.equal(result.limited,reference.limited);}
 if(trial){assert.equal(result.utility.megaRecoil,0);assert.equal(result.utility.megaHazardHits,0);assert.equal(result.utility.megaResidualHits,0);}
 mkdirSync('out',{recursive:true});writeFileSync('out/hooh-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 console.log('HOOH_FINAL '+JSON.stringify({format,variant,ability,wins:result.wins,losses:result.losses,limited:result.limited,utility:result.utility,rolePerformance:result.rolePerformance}));
});
