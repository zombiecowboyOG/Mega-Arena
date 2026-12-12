import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {id,makeMod,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {requireValidTeam} from './validation.js';
import {simulateBattle,summarize} from './playtest.js';
import {cresseliaSet} from './poliwrath-room.js';
const focus=process.env.EXPERIMENT_FOCUS,format=process.env.EXPERIMENT_FORMAT,variant=process.env.EXPERIMENT_VARIANT,offset=format==='doubles'?100000:0;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
const cases=[{"focus":"miniormega","format":"doubles","variant":"direct"},{"focus":"komalamega","format":"singles","variant":"wish"},{"focus":"turtonatormega","format":"doubles","variant":"room-no-sun"},{"focus":"turtonatormega","format":"doubles","variant":"room-sun-control"}];
test('Alola batch 5 final matched verification '+focus+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 assert.ok(cases.some(c=>c.focus===focus&&c.format===format&&c.variant===variant));
 const ref=JSON.parse(readFileSync('reports/alola-batch-5/'+focus+'-'+format+'-control.json','utf8'));
 const m=customMegas.find(x=>id(x.name)===focus);assert.deepEqual(m.stats,ref.megaStats);assert.equal(m.ability,ref.megaAbility);assert.deepEqual(m.types,ref.megaTypes);
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),catalog=format==='doubles'?doublesCatalog(Dex,dex,singles):singles,p=catalog.find(p=>p.id===focus);assert.ok(p);
 const set=structuredClone(ref.set);
 const pool=poolFor(Dex,Dex.species.get(set.species));
 const pick=(...options)=>{const move=options.find(m=>pool.has(id(m))&&dex.moves.get(m).exists);assert.ok(move,'No legal option: '+options.join(', '));return move;};
 let prior=null;
 if(focus==='miniormega'){set.nature='Naive';set.evs={spa:252,spe:252,spd:4};set.ivs.atk=31;set.moves=[pick('Rock Slide'), 'Power Gem','Earth Power','Protect'];}
 if(focus==='komalamega'){set.nature='Adamant';set.evs={hp:252,atk:252,spd:4};set.moves=[pick('Body Slam','Return','Double-Edge'),'Wood Hammer',pick('Wish'),'Protect'];}
 if(focus==='turtonatormega'){prior=JSON.parse(readFileSync('reports/alola-batch-5-retest/turtonatormega-doubles-room.json','utf8'));Object.assign(set,structuredClone(prior.set));assert.deepEqual(prior.opponentTeamSets,ref.opponentTeamSets);assert.deepEqual(prior.rows.map(({opponent,lineup,seed})=>({opponent,lineup,seed})),ref.rows.map(({opponent,lineup,seed})=>({opponent,lineup,seed}))); }
 requireValidTeam(Dex,dex,[set]);
 const focusTeams=(prior?prior.focusTeamSets:ref.focusTeamSets).map(t=>requireValidTeam(Dex,dex,[set,...t.slice(1).map(s=>variant==='room-no-sun'&&s.species==='Torkoal'?{...s,ability:'White Smoke'}:s)]));
 if(prior){assert.ok(prior.focusTeamSets.every(t=>t.some(s=>s.species==='Torkoal'&&s.ability==='Drought')));if(variant==='room-sun-control')assert.deepEqual(focusTeams,prior.focusTeamSets);else assert.ok(focusTeams.every(t=>t.some(s=>s.species==='Torkoal'&&s.ability==='White Smoke')));}
 const opponents=ref.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.deepEqual(opponents,ref.opponentTeamSets);
 const rows=[],errors=[];
 for(const [i,scenario] of ref.rows.entries()){
  const {opponent,lineup,seed}=scenario,index=ref.panel.indexOf(opponent);assert.ok(index>=0);
  const utility={moves:{},poisoned:0,asleep:0,tailwind:0,trickRoom:0,focusCrits:0,focusAbilityEvents:0,sunWeatherEvents:0};let lastFocus=false;
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],{...p,set},{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),onEvent:line=>{
    const [,kind,a='',detail='']=line.split('|'),own=a.startsWith('p1'),foe=a.startsWith('p2'),isFocus=own&&[id(set.species),focus].includes(id(a.split(': ')[1]||''));
    if(kind==='move'){lastFocus=isFocus;if(isFocus)utility.moves[detail]=(utility.moves[detail]||0)+1;}
    if(kind==='-status'&&foe&&['psn','tox'].includes(detail))utility.poisoned++;
    if(kind==='-status'&&foe&&detail==='slp')utility.asleep++;
    if(kind==='-sidestart'&&own&&/tailwind/i.test(detail))utility.tailwind++;
    if(kind==='-fieldstart'&&/trick room/i.test(a)&&line.includes('[of] p1'))utility.trickRoom++;
    if(kind==='-weather'&&/sunnyday/i.test(a)&&!line.includes('[upkeep]'))utility.sunWeatherEvents++;
    if(kind==='-crit'&&foe&&lastFocus)utility.focusCrits++;
    if(kind==='-activate'&&isFocus&&detail.startsWith('ability: '))utility.focusAbilityEvents++;
   }});rows.push({...result,scenario:i,opponent,lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const utility={moves:{},poisoned:0,asleep:0,tailwind:0,trickRoom:0,focusCrits:0,focusAbilityEvents:0,sunWeatherEvents:0};
 for(const r of rows){for(const k of Object.keys(utility))if(k!=='moves')utility[k]+=r.utility[k];for(const [m,n] of Object.entries(r.utility.moves))utility.moves[m]=(utility.moves[m]||0)+n;}
 const result={focus,format,variant,set,megaStats:m.stats,megaAbility:m.ability,megaTypes:m.types,panel:ref.panel,...summarize(rows),utility,errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 mkdirSync('out',{recursive:true});writeFileSync('out/'+focus+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 const {rows:_,focusTeamSets:__,opponentTeamSets:___,...report}=result;console.log('EXPERIMENT_RESULT '+JSON.stringify(report));
});
