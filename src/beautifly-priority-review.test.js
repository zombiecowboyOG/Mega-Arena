import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {simulateBattle,summarize} from './playtest.js';
import {chooseLeads} from './arena-ai.js';
import {requireValidTeam} from './validation.js';
const name=process.env.BEAUTIFLY_PRIORITY_FOCUS,format=process.env.BEAUTIFLY_PRIORITY_FORMAT,variant=process.env.BEAUTIFLY_PRIORITY_VARIANT;
const oldStats={hp:60,atk:60,def:60,spa:145,spd:70,spe:100},revisedStats={hp:60,atk:50,def:85,spa:110,spd:85,spe:105};
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Beautifly revised distribution retains HP and +100 BST',()=>{
 assert.equal(revisedStats.hp,oldStats.hp);
 assert.equal(Object.values(revisedStats).reduce((a,b)=>a+b,0),495);
 assert.equal(Object.values(oldStats).reduce((a,b)=>a+b,0),495);
});
test('Approved Linoone doubles preset and lead',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);
 const p=doubles.find(p=>p.id==='linoonemega');
 assert.deepEqual(p.set.moves,['Return','Shadow Claw','Extreme Speed','Protect']);requireValidTeam(Dex,dex,[p.set]);
});
test('Beautifly matched draining priority trial '+name+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const focus=name+'mega',offset=format==='doubles'?100000:0;
 const baseline=JSON.parse(readFileSync(new URL('../reports/league-v2-'+focus+'-role-v1.json',import.meta.url),'utf8'));
 assert.equal(baseline.sourceCommit,'fcdf39bfda841854dce571eb0eb6878451f514a2');
 const panel=baseline.panel.panel;
 const reference=JSON.parse(readFileSync(new URL('../reports/beautifly-fairy-review/beautifly-'+format+'-'+variant.split('-').slice(0,2).join('-')+'.json',import.meta.url),'utf8'));
 assert.equal(reference.sourceCommit,'f5467208b89ee644e7a377b22cf1efa94ce6b3f5');
 const m=customMegas.find(m=>id(m.name)===focus);assert.ok(m);
 assert.equal(name,'beautifly');assert.deepEqual(m.stats,oldStats);m.stats={...revisedStats};assert.equal(m.ability,'Bloodsucker');
 assert.deepEqual(m.types,['Bug','Flying']);
 const fairy=variant.startsWith('fairy-');m.types=['Bug',fairy?'Fairy':'Flying'];
 const multiplier=1+Number(variant.split('-')[1])/100;
 assert.ok([1,1.5].includes(multiplier));
 const drainPriority=variant.endsWith('-priority')?1:0;
 const mod=makeMod(Dex);
 assert.ok(mod.Abilities.bloodsucker);
 if(multiplier!==1){
  const effect=mod.Abilities.bloodsucker;
  effect.onBasePowerPriority=23;
  effect.onBasePower=function(bp,pokemon,target,move){if(move.drain&&move.category!=='Status')return this.chainModify(multiplier);};
  const ctx={chainModify:n=>n};
  assert.equal(effect.onBasePower.call(ctx,75,null,null,{category:'Special',drain:[1,2]}),multiplier);
  assert.equal(effect.onBasePower.call(ctx,90,null,null,{category:'Special'}),undefined);
 }
 if(drainPriority){
  const effect=mod.Abilities.bloodsucker;
  effect.onModifyPriority=function(priority,pokemon,target,move){if(move?.drain&&move.category!=='Status')return priority+1;};
  assert.equal(effect.onModifyPriority(0,null,null,{category:'Special',drain:[1,2]}),1);
  assert.equal(effect.onModifyPriority(0,null,null,{category:'Special'}),undefined);
  assert.equal(effect.onModifyPriority(0,null,null,{category:'Status',drain:[1,2]}),undefined);
  assert.equal(effect.onModifyPriority(1,null,null,{category:'Physical',drain:[1,2]}),2);
 }
 const dex=Dex.mod('megaarena',mod),singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles),original=builds.find(p=>p.id===focus);assert.ok(original,focus);
 assert.equal(original.megaAbility,m.ability);assert.deepEqual(dex.species.get(original.label).baseStats,m.stats);assert.deepEqual(dex.species.get(original.label).types,m.types);assert.deepEqual(dex.species.get('Beautifly').types,['Bug','Flying']);
 const set=structuredClone(reference.set),lead=null,partner=null;
 assert.ok(set.moves.includes('Draining Kiss')&&set.moves.includes('Giga Drain'));
 requireValidTeam(Dex,dex,[set]);
 const focusTeams=reference.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[set,...t.slice(1)]));
 assert.deepEqual(focusTeams,reference.focusTeamSets);
 const opponents=reference.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.deepEqual(opponents,reference.opponentTeamSets);
 if(!partner)assert.deepEqual(focusTeams.map(t=>t.slice(1)),reference.focusTeamSets.map(t=>t.slice(1)));
 const p={...original,set},rows=[],errors=[];
 for(let i=0;i<100;i++){
  const index=i%panel.length,round=Math.floor(i/panel.length),lineup=(index+round*3)%focusTeams.length;
  const random=rng(527193+offset+i*1109),seed=Array.from({length:4},()=>Math.floor(random()*65536));
  assert.deepEqual(seed,reference.rows[i].seed);assert.equal(panel[index],reference.rows[i].opponent);assert.equal(lineup,reference.rows[i].lineup);
  const utility={moves:{},drainHeals:0,recoilHits:0,straightaway:0,windMoves:0};
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),previewLeads1:lead,onEvent:line=>{
    const [,kind,actor='',details='']=line.split('|');
    if(!actor.startsWith('p1')||!id(actor.split(': ')[1]||'').startsWith(name))return;
    if(kind==='move'){utility.moves[details]=(utility.moves[details]||0)+1;if(dex.moves.get(details).flags?.wind)utility.windMoves++;}
    if(kind==='-heal'&&line.includes('[from] drain'))utility.drainHeals++;
    if(kind==='-damage'&&line.includes('[from] recoil'))utility.recoilHits++;
    if(kind==='-activate'&&line.includes('Straightaway'))utility.straightaway++;
   }});
   rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const utility={moves:{},drainHeals:0,recoilHits:0,straightaway:0,windMoves:0};
 for(const r of rows){for(const [k,v] of Object.entries(r.utility.moves))utility.moves[k]=(utility.moves[k]||0)+v;for(const k of ['drainHeals','recoilHits','straightaway','windMoves'])utility[k]+=r.utility[k];}
 const result={focus,format,variant,ability:m.ability,multiplier,drainPriority,megaTypes:m.types,megaStats:m.stats,set,lead,partner,panel,...summarize(rows),utility,errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 if(!drainPriority){assert.equal(result.wins,reference.wins);assert.equal(result.losses,reference.losses);assert.equal(result.limited,reference.limited);}
 mkdirSync('out',{recursive:true});writeFileSync('out/'+name+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 console.log('BEAUTIFLY_PRIORITY '+JSON.stringify({focus,format,variant,wins:result.wins,losses:result.losses,limited:result.limited,set,megaStats:result.megaStats,utility,rolePerformance:result.rolePerformance}));
});
