import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {id,makeMod,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {requireValidTeam} from './validation.js';
import {simulateBattle,summarize} from './playtest.js';
import {complementaryTeam} from './team-modes.js';
const focus=process.env.EXPERIMENT_FOCUS,format=process.env.EXPERIMENT_FORMAT,variant=process.env.EXPERIMENT_VARIANT,offset=format==='doubles'?100000:0;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
const cases=[{"focus":"tapukokomega","format":"singles","variant":"special"},{"focus":"tapukokomega","format":"singles","variant":"mixed"},{"focus":"tapukokomega","format":"doubles","variant":"special"},{"focus":"tapukokomega","format":"doubles","variant":"mixed"},{"focus":"tapulelemega","format":"singles","variant":"immediate"},{"focus":"tapulelemega","format":"doubles","variant":"immediate"},{"focus":"solgaleomega","format":"singles","variant":"standard"},{"focus":"solgaleomega","format":"singles","variant":"legendary"},{"focus":"solgaleomega","format":"doubles","variant":"standard"},{"focus":"solgaleomega","format":"doubles","variant":"legendary"},{"focus":"lunalamega","format":"singles","variant":"standard"},{"focus":"lunalamega","format":"singles","variant":"legendary"},{"focus":"lunalamega","format":"doubles","variant":"standard"},{"focus":"lunalamega","format":"doubles","variant":"legendary"}];
const restrictedPanel=["lugiamega","hoohmega","dialgamega","palkiamega","giratinamega","reshirammega","zekrommega","xerneasmega","yveltalmega","mewtwomegay"];
test('Alola batch 7 targeted matched retest '+focus+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 assert.ok(cases.some(c=>c.focus===focus&&c.format===format&&c.variant===variant));
 const ref=JSON.parse(readFileSync('reports/alola-batch-7/'+focus+'-'+format+'-control.json','utf8'));
 const m=customMegas.find(x=>id(x.name)===focus);assert.deepEqual(m.stats,ref.megaStats);assert.equal(m.ability,ref.megaAbility);assert.deepEqual(m.types,ref.megaTypes);
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),catalog=format==='doubles'?doublesCatalog(Dex,dex,singles):singles,p=catalog.find(p=>p.id===focus);assert.ok(p);
 const set=structuredClone(ref.set);
 const pool=poolFor(Dex,Dex.species.get(set.species));
 const pick=(...options)=>{const move=options.find(m=>pool.has(id(m))&&dex.moves.get(m).exists);assert.ok(move,'No legal option: '+options.join(', '));return move;};
 if(focus==='tapukokomega'){
  if(variant==='special'){set.nature='Timid';set.evs={spa:252,spe:252,spd:4};set.ivs.atk=0;set.moves=format==='singles'?['Thunderbolt','Dazzling Gleam','Volt Switch',pick('Grass Knot','Calm Mind','Roost')]:['Thunderbolt','Dazzling Gleam','Electroweb','Protect'];}
  else {set.nature='Naive';set.evs={atk:252,spe:252,spa:4};set.ivs.atk=31;set.moves=format==='singles'?['Wild Charge','Dazzling Gleam','U-turn',pick('Roost','Grass Knot','Brave Bird')]:['Wild Charge','Dazzling Gleam',pick('Electroweb','U-turn'),'Protect'];}
 }
 if(focus==='tapulelemega')set.moves=format==='singles'?['Psychic','Moonblast',pick('Focus Blast','Shadow Ball'),'Calm Mind']:[pick('Expanding Force','Psychic'),'Moonblast',pick('Focus Blast','Shadow Ball'),'Protect'];
 if(focus==='solgaleomega')set.moves=format==='singles'?['Sunsteel Strike','Psychic Fangs','Close Combat',pick('Morning Sun','Earthquake')]:['Sunsteel Strike','Psychic Fangs','Close Combat','Protect'];
 if(focus==='lunalamega')set.moves=format==='singles'?['Psychic','Moongeist Beam','Moonblast','Calm Mind']:['Psychic','Moongeist Beam','Moonblast','Protect'];
 requireValidTeam(Dex,dex,[set]);
 const focusTeams=ref.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[set,...t.slice(1)]));
 assert.deepEqual(focusTeams.map(t=>t.slice(1)),ref.focusTeamSets.map(t=>t.slice(1)));
 const panel=variant==='legendary'?restrictedPanel:ref.panel;
 const opponents=variant==='legendary'?panel.map((key,i)=>{assert.ok(catalog.some(p=>p.id===key),'Missing legendary benchmark '+key);return requireValidTeam(Dex,dex,complementaryTeam(dex,catalog,key,6,rng(418927+i*293+offset),format));}):ref.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 if(variant!=='legendary')assert.deepEqual(opponents,ref.opponentTeamSets);
 const rows=[],errors=[];
 for(const [i,scenario] of ref.rows.entries()){
  const {lineup,seed}=scenario,opponent=variant==='legendary'?panel[i%panel.length]:scenario.opponent,index=panel.indexOf(opponent);assert.ok(index>=0);
  const utility={moves:{},poisoned:0,asleep:0,tailwind:0,trickRoom:0,focusCrits:0,focusAbilityEvents:0,solarTerrainEvents:0,lunarTerrainEvents:0};let lastFocus=false;
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],{...p,set},{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),onEvent:line=>{
    const [,kind,a='',detail='']=line.split('|'),own=a.startsWith('p1'),foe=a.startsWith('p2'),isFocus=own&&[id(set.species),focus].includes(id(a.split(': ')[1]||''));
    if(kind==='move'){lastFocus=isFocus;if(isFocus)utility.moves[detail]=(utility.moves[detail]||0)+1;}
    if(kind==='-status'&&foe&&['psn','tox'].includes(detail))utility.poisoned++;
    if(kind==='-status'&&foe&&detail==='slp')utility.asleep++;
    if(kind==='-sidestart'&&own&&/tailwind/i.test(detail))utility.tailwind++;
    if(kind==='-fieldstart'&&/trick room/i.test(a)&&line.includes('[of] p1'))utility.trickRoom++;
    if(kind==='-fieldstart'&&/solar terrain/i.test(a))utility.solarTerrainEvents++;
    if(kind==='-fieldstart'&&/lunar terrain/i.test(a))utility.lunarTerrainEvents++;
    if(kind==='-crit'&&foe&&lastFocus)utility.focusCrits++;
    if(kind==='-activate'&&isFocus&&detail.startsWith('ability: '))utility.focusAbilityEvents++;
   }});rows.push({...result,scenario:i,opponent,lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const utility={moves:{},poisoned:0,asleep:0,tailwind:0,trickRoom:0,focusCrits:0,focusAbilityEvents:0,solarTerrainEvents:0,lunarTerrainEvents:0};
 for(const r of rows){for(const k of Object.keys(utility))if(k!=='moves')utility[k]+=r.utility[k];for(const [m,n] of Object.entries(r.utility.moves))utility.moves[m]=(utility.moves[m]||0)+n;}
 const result={focus,format,variant,set,megaStats:m.stats,megaAbility:m.ability,megaTypes:m.types,panel,...summarize(rows),utility,errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 mkdirSync('out',{recursive:true});writeFileSync('out/'+focus+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 const {rows:_,focusTeamSets:__,opponentTeamSets:___,...report}=result;console.log('EXPERIMENT_RESULT '+JSON.stringify(report));
});
