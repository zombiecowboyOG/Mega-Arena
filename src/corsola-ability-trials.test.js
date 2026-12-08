import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
const variant=process.env.CORSOLA_ABILITY_VARIANT,format=process.env.CORSOLA_ABILITY_FORMAT;
const abilities={control:'Reef Growth','solid-rock':'Solid Rock',regenerator:'Regenerator','purifying-salt':'Purifying Salt','sap-sipper':'Sap Sipper'};
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Replacement candidates are established engine abilities',()=>{
 for(const [key,ability] of Object.entries(abilities))if(key!=='control')assert.ok(Dex.abilities.get(ability).exists,ability);
});
test('Corsola matched ability trial '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const focus='corsolamega',name='corsola',offset=format==='doubles'?100000:0;
 const base=JSON.parse(readFileSync(new URL('../reports/league-v2-corsolamega-role-v1.json',import.meta.url),'utf8')),reference=base.results.find(r=>r.format===format),panel=base.panel.panel;
 assert.equal(base.sourceCommit,'50df0aa17640a3cd27a9a508bf5b5f90b64caade');
 const ability=abilities[variant.replace(/-special$/,'')];assert.ok(ability);
 // Isolated process only: preserve the approved production roster.
 const m=customMegas.find(m=>id(m.base)==='corsola');m.ability=ability;
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles),original=builds.find(p=>p.id===focus);
 assert.equal(original.megaAbility,ability);assert.deepEqual(dex.species.get('Corsola-Mega').baseStats,{hp:65,atk:55,def:130,spa:85,spd:130,spe:45});
 const set=structuredClone(reference.set);
 if(variant.endsWith('-special')){set.nature='Calm';set.evs={hp:252,spd:252,def:4};}
 const focusTeams=reference.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[set,...t.slice(1)]));
 const opponents=reference.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.deepEqual(opponents,reference.opponentTeamSets);
 assert.deepEqual(focusTeams.map(t=>t.slice(1)),reference.focusTeamSets.map(t=>t.slice(1)));
 const p={...original,set},rows=[],errors=[];
 for(let i=0;i<100;i++){
  const index=i%panel.length,round=Math.floor(i/panel.length),lineup=(index+round*3)%focusTeams.length;
  const random=rng(527193+offset+i*1109),seed=Array.from({length:4},()=>Math.floor(random()*65536));
  assert.deepEqual(seed,reference.rows[i].seed);assert.equal(panel[index],reference.rows[i].opponent);assert.equal(lineup,reference.rows[i].lineup);
  const utility={recover:0,protect:0,scald:0,powerGem:0,toxic:0,abilityHealing:0,abilityMessages:0};
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),onEvent:line=>{
    const [,kind,actor='',details='']=line.split('|');
    if(!actor.startsWith('p1')||!id(actor.split(': ')[1]||'').startsWith(name))return;
    if(kind==='move'){const k={'Recover':'recover','Protect':'protect','Scald':'scald','Power Gem':'powerGem','Toxic':'toxic'}[details];if(k)utility[k]++;}
    if(kind==='-heal'&&line.includes('ability: '+ability))utility.abilityHealing++;
    if(['-activate','-immune','-ability','-boost'].includes(kind)&&line.includes(ability))utility.abilityMessages++;
   }});
   rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const result={focus,format,variant,ability,set,...summarize(rows),utility:Object.fromEntries(Object.keys(rows[0].utility).map(k=>[k,rows.reduce((s,r)=>s+r.utility[k],0)])),errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 if(variant==='control'){assert.equal(result.wins,reference.wins);assert.equal(result.losses,reference.losses);assert.equal(result.limited,reference.limited);}
 mkdirSync('out',{recursive:true});writeFileSync('out/'+name+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 console.log('CORSOLA_ABILITY '+JSON.stringify({format,variant,ability,wins:result.wins,losses:result.losses,limited:result.limited,set,utility:result.utility,rolePerformance:result.rolePerformance}));
});
