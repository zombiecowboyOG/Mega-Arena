import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
const name=process.env.DEOXYS_REVIEW_FOCUS,format=process.env.DEOXYS_REVIEW_FORMAT,variant=process.env.DEOXYS_REVIEW_VARIANT;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Deoxys matched AI and set trial '+name+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const focus=name,offset=format==='doubles'?100000:0,m=customMegas.find(m=>id(m.name)===focus);assert.ok(m);
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles),original=builds.find(p=>p.id===focus);assert.ok(original);
 const baseline=JSON.parse(readFileSync(new URL('../reports/deoxys/league-v2-'+focus+'-'+format+'-initial.json',import.meta.url),'utf8'));
 assert.equal(baseline.sourceCommit,'fd6f223c4af4c8651f4e5320b1f23dcc59297870');
 const reference=baseline.results.find(r=>r.format===format),panel=baseline.panel.panel,set=structuredClone(reference.set),pool=poolFor(Dex,Dex.species.get(set.species));
 const choose=names=>{const n=names.find(n=>pool.has(id(n))&&dex.moves.get(n).exists);assert.ok(n,names.join(', '));return n;};
 if(variant==='active-flex'){
  set.moves=(format==='singles'? [['Psychic','Psycho Boost'],['Ice Beam','Shadow Ball'],['Recover','Protect'],['Nasty Plot','Calm Mind','Taunt']]:[['Psychic','Psycho Boost'],['Ice Beam','Shadow Ball'],['Recover','Protect'],'Protect']).map((v,i)=>typeof v==='string'?v:choose(v));
  if(new Set(set.moves).size<4)set.moves[2]=choose(['Thunderbolt','Shadow Ball','Ice Beam'].filter(n=>!set.moves.includes(n)));
  set.nature='Timid';set.evs={hp:252,spa:252,spe:4};set.ivs={...set.ivs,atk:0};
 }
 requireValidTeam(Dex,dex,[set]);
 const focusTeams=reference.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[set,...t.slice(1)])),opponents=reference.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.deepEqual(opponents,reference.opponentTeamSets);assert.deepEqual(focusTeams.map(t=>t.slice(1)),reference.focusTeamSets.map(t=>t.slice(1)));
 const p={...original,set},rows=[],errors=[];
 for(let i=0;i<100;i++){
  const row=reference.rows[i],index=i%panel.length,lineup=row.lineup,seed=row.seed;assert.equal(panel[index],row.opponent);
  const utility={moves:{},shifts:0,forms:{}};
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),previewLeads1:null,dnaTrial1:variant==='active-flex'?'active':variant,onEvent:line=>{
    const [,kind,actor='',details='',target='']=line.split('|');
    if(kind==='move'&&actor.startsWith('p1')&&id(actor.split(': ')[1]||'').startsWith('deoxys'))utility.moves[details]=(utility.moves[details]||0)+1;
    if(kind==='-activate'&&actor.startsWith('p1')&&details==='ability: DNA Shift'){utility.shifts++;utility.forms[target]=(utility.forms[target]||0)+1;}
   }});
   rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const utility={moves:{},shifts:0,forms:{}};for(const r of rows){utility.shifts+=r.utility.shifts;for(const k of ['moves','forms'])for(const [n,v] of Object.entries(r.utility[k]))utility[k][n]=(utility[k][n]||0)+v;}
 const result={focus,format,variant,megaStats:m.stats,megaAbility:m.ability,set,panel,...summarize(rows),utility,errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 if(variant==='control'){assert.equal(result.wins,reference.wins);assert.equal(result.losses,reference.losses);assert.equal(result.limited,reference.limited);}
 mkdirSync('out',{recursive:true});writeFileSync('out/'+name+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 console.log('DEOXYS_REVIEW '+JSON.stringify({focus,format,variant,wins:result.wins,losses:result.losses,limited:result.limited,set,utility,rolePerformance:result.rolePerformance}));
});
