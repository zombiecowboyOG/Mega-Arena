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
const cases=[{"focus":"salazzlemega","format":"doubles","variant":"utility"},{"focus":"bewearmega","format":"doubles","variant":"bulky"},{"focus":"bewearmega","format":"doubles","variant":"room"},{"focus":"tsareenamega","format":"doubles","variant":"reliable"},{"focus":"tsareenamega","format":"doubles","variant":"tailwind"},{"focus":"comfeymega","format":"singles","variant":"triage"},{"focus":"comfeymega","format":"doubles","variant":"triage"},{"focus":"orangurumega","format":"singles","variant":"calm-mind"},{"focus":"orangurumega","format":"doubles","variant":"instruct-room"}];
test('Alola batch 4 matched targeted retest '+focus+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 assert.ok(cases.some(c=>c.focus===focus&&c.format===format&&c.variant===variant));
 const ref=JSON.parse(readFileSync('reports/alola-batch-4/'+focus+'-'+format+'-control.json','utf8'));
 const m=customMegas.find(x=>id(x.name)===focus);assert.deepEqual(m.stats,ref.megaStats);assert.equal(m.ability,ref.megaAbility);assert.deepEqual(m.types,ref.megaTypes);
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),catalog=format==='doubles'?doublesCatalog(Dex,dex,singles):singles,p=catalog.find(p=>p.id===focus);assert.ok(p);
 const set=structuredClone(ref.set);
 const replace=(from,to)=>{const i=set.moves.indexOf(from);assert.ok(i>=0,from);set.moves[i]=to;};
 const slow=(species,item,ability,nature,evs,moves,atk=31)=>({species,item,ability,nature,evs,moves,level:100,ivs:{hp:31,atk,def:31,spa:31,spd:31,spe:0}});
 const roomTeam=()=>[cresseliaSet(),slow('Hariyama','Flame Orb','Guts','Brave',{hp:252,atk:252,spd:4},['Fake Out','Close Combat','Facade','Wide Guard']),slow('Torkoal','Charcoal','Drought','Quiet',{hp:252,spa:252,spd:4},['Eruption','Heat Wave','Earth Power','Protect'],0),slow('Rhyperior','Weakness Policy','Solid Rock','Brave',{hp:252,atk:252,spd:4},['Rock Slide','High Horsepower','Ice Punch','Protect']),slow('Amoonguss','Rocky Helmet','Regenerator','Sassy',{hp:252,spd:252,def:4},['Rage Powder','Spore','Pollen Puff','Protect'],0)];
 const partner=(species,item,ability,nature,evs,moves)=>({species,item,ability,nature,evs,moves,level:100,ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31}});
 const wind=partner('Whimsicott','Focus Sash','Prankster','Timid',{hp:252,spe:252,spd:4},['Tailwind','Moonblast','Encore','Protect']);
 const pool=poolFor(Dex,Dex.species.get(set.species));
 const pick=(...options)=>{const move=options.find(m=>pool.has(id(m)));assert.ok(move,'No legal option: '+options.join(', '));return move;};
 if(focus==='salazzlemega')set.moves=['Heat Wave','Sludge Bomb','Toxic','Protect'];
 if(focus==='bewearmega'){set.nature=variant==='room'?'Brave':'Adamant';set.evs={hp:252,atk:252,spd:4};if(variant==='room')set.ivs.spe=0;set.moves=[pick('Double-Edge','Body Slam','Return'),'Close Combat',pick('Ice Punch','Rock Slide','High Horsepower'),'Protect'];}
 if(focus==='tsareenamega')set.moves=['Power Whip',pick('Low Kick','Brick Break'),pick('Triple Axel','Ice Spinner','U-turn'),'Protect'];
 if(focus==='comfeymega'){set.moves=format==='singles'?['Draining Kiss','Giga Drain','Calm Mind',pick('Synthesis','Floral Healing','Protect')]:['Draining Kiss','Giga Drain','Floral Healing','Protect'];}
 if(focus==='orangurumega'){
   if(format==='singles'){set.nature='Modest';set.evs={hp:252,spa:252,spd:4};set.ivs.atk=0;set.moves=['Psychic','Hyper Voice','Calm Mind',pick('Slack Off','Rest','Encore')];}
   else {set.nature='Sassy';set.ivs.spe=0;set.moves=['Trick Room','Instruct','Psychic','Protect'];}
 }
 const withPartner=(t,partner)=>{const rest=t.slice(1);const family=s=>id(dex.species.get(s.species).baseSpecies);const index=rest.findIndex(s=>family(s)===family(partner));rest.splice(index<0?0:index,1);return [partner,...rest];};
 requireValidTeam(Dex,dex,[set]);
 const focusTeams=ref.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[set,...(['room','instruct-room'].includes(variant)?roomTeam():variant==='tailwind'?withPartner(t,wind):t.slice(1))]));
 const opponents=ref.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.deepEqual(opponents,ref.opponentTeamSets);
 const rows=[],errors=[];
 for(const [i,scenario] of ref.rows.entries()){
  const {opponent,lineup,seed}=scenario,index=ref.panel.indexOf(opponent);assert.ok(index>=0);
  const utility={moves:{},poisoned:0,asleep:0,tailwind:0,trickRoom:0,focusCrits:0,focusAbilityEvents:0};let lastFocus=false;
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],{...p,set},{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),onEvent:line=>{
    const [,kind,a='',detail='']=line.split('|'),own=a.startsWith('p1'),foe=a.startsWith('p2'),isFocus=own&&[id(set.species),focus].includes(id(a.split(': ')[1]||''));
    if(kind==='move'){lastFocus=isFocus;if(isFocus)utility.moves[detail]=(utility.moves[detail]||0)+1;}
    if(kind==='-status'&&foe&&['psn','tox'].includes(detail))utility.poisoned++;
    if(kind==='-status'&&foe&&detail==='slp')utility.asleep++;
    if(kind==='-sidestart'&&own&&/tailwind/i.test(detail))utility.tailwind++;
    if(kind==='-fieldstart'&&/trick room/i.test(a)&&line.includes('[of] p1'))utility.trickRoom++;
    if(kind==='-crit'&&foe&&lastFocus)utility.focusCrits++;
    if(kind==='-activate'&&isFocus&&detail.startsWith('ability: '))utility.focusAbilityEvents++;
   }});rows.push({...result,scenario:i,opponent,lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const utility={moves:{},poisoned:0,asleep:0,tailwind:0,trickRoom:0,focusCrits:0,focusAbilityEvents:0};
 for(const r of rows){for(const k of Object.keys(utility))if(k!=='moves')utility[k]+=r.utility[k];for(const [m,n] of Object.entries(r.utility.moves))utility.moves[m]=(utility.moves[m]||0)+n;}
 const result={focus,format,variant,set,megaStats:m.stats,megaAbility:m.ability,megaTypes:m.types,panel:ref.panel,...summarize(rows),utility,errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 mkdirSync('out',{recursive:true});writeFileSync('out/'+focus+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 const {rows:_,focusTeamSets:__,opponentTeamSets:___,...report}=result;console.log('EXPERIMENT_RESULT '+JSON.stringify(report));
});
