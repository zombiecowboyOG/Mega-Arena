import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
import {cresseliaSet,createRoomMetrics,summarizeRoom} from './poliwrath-room.js';
const variant=process.env.SUDOWOODO_RETEST;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Sudowoodo matched retest '+variant,{timeout:300000,skip:!variant},async()=>{
 const variants=['singles-control','rock-blast','sucker-punch','special-bulk','combined','doubles-control','lead-control','cresselia'];
 assert.ok(variants.includes(variant));
 const format=['doubles-control','lead-control','cresselia'].includes(variant)?'doubles':'singles',offset=format==='doubles'?100000:0;
 const base=JSON.parse(readFileSync(new URL('../reports/league-v2-sudowoodomega-role-v1.json',import.meta.url),'utf8')),reference=base.results.find(r=>r.format===format),panel=base.panel.panel;
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles),original=builds.find(p=>p.id==='sudowoodomega');
 assert.equal(original.megaAbility,'Petrified Wood');assert.deepEqual(dex.species.get(original.label).baseStats,{hp:70,atk:130,def:155,spa:30,spd:95,spe:30});
 const set={...reference.set,moves:reference.set.moves.map(m=>['rock-blast','combined'].includes(variant)&&m==='Stone Edge'?'Rock Blast':['sucker-punch','combined'].includes(variant)&&m==='Stealth Rock'?'Sucker Punch':m)};
 if(['special-bulk','combined'].includes(variant)){set.nature='Careful';set.evs={hp:252,spd:252,atk:4};}
 requireValidTeam(Dex,dex,[set]);
 const p={...original,set},partner=variant==='cresselia'?cresseliaSet():null;
 const focusTeams=reference.focusTeamSets.map(t=>{
  const rest=t.slice(1);
  if(partner){const existing=rest.findIndex(x=>id(x.species)==='cresselia');if(existing>=0)rest.splice(existing,1);else rest.shift();rest.unshift(partner);}
  return requireValidTeam(Dex,dex,[set,...rest]);
 });
 const opponents=reference.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.deepEqual(opponents,reference.opponentTeamSets);
 if(!partner)assert.deepEqual(focusTeams.map(t=>t.slice(1)),reference.focusTeamSets.map(t=>t.slice(1)));
 const rows=[],errors=[];
 for(let i=0;i<100;i++){
  const index=i%panel.length,round=Math.floor(i/panel.length),lineup=(index+round*3)%focusTeams.length;
  const random=rng(527193+offset+i*1109),seed=Array.from({length:4},()=>Math.floor(random()*65536));
  assert.deepEqual(seed,reference.rows[i].seed);assert.equal(panel[index],reference.rows[i].opponent);assert.equal(lineup,reference.rows[i].lineup);
  const utility={petrifiedWood:0,rockBlastUses:0,stoneEdgeUses:0,suckerPunchUses:0,hornLeechUses:0,stealthRockUses:0};
  const room=format==='doubles'?createRoomMetrics(dex,'p1','sudowoodomega','cresselia'):null;
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),previewLeads1:['lead-control','cresselia'].includes(variant)?[1,2]:null,onEvent:line=>{
    room?.event(line);
    const [,kind,actor='',details='']=line.split('|');
    if(!/^p1[a-z]?: Sudowoodo(?:-Mega)?$/i.test(actor))return;
    if(kind==='-activate'&&/Petrified Wood/i.test(details))utility.petrifiedWood++;
    if(kind==='move'){const k={'Rock Blast':'rockBlastUses','Stone Edge':'stoneEdgeUses','Sucker Punch':'suckerPunchUses','Horn Leech':'hornLeechUses','Stealth Rock':'stealthRockUses'}[details];if(k)utility[k]++;}
   }});
   rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility,...(room?{room:room.totals}:{})});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const result={focus:'sudowoodomega',format,variant,set,partner,...summarize(rows),utility:Object.fromEntries(Object.keys(rows[0].utility).map(k=>[k,rows.reduce((s,r)=>s+r.utility[k],0)])),...(format==='doubles'?{roomPerformance:summarizeRoom(rows)}:{}),errors,matchups:panel.map(key=>({mega:key,...summarize(rows.filter(r=>r.opponent===key))})),focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 if(variant.endsWith('-control')&&variant!=='lead-control'){assert.equal(result.wins,reference.wins);assert.equal(result.losses,reference.losses);}
 mkdirSync('out',{recursive:true});writeFileSync('out/sudowoodo-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 console.log('SUDOWOODO_RESULT '+JSON.stringify({variant,wins:result.wins,losses:result.losses,limited:result.limited,transformed:result.transformed,utility:result.utility,roomPerformance:result.roomPerformance,rolePerformance:result.rolePerformance}));
});
