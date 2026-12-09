import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
const name=process.env.DRAPION_REVIEW_FOCUS,format=process.env.DRAPION_REVIEW_FORMAT,variant=process.env.DRAPION_REVIEW_VARIANT;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Mega Drapion critical-hit retest '+name+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const focus=name,offset=format==='doubles'?100000:0,m=customMegas.find(m=>id(m.name)===focus);assert.ok(m);
 const revised=variant.includes('revised')?[70,145,120,50,95,120]:null;
 if(revised){const old=m.stats;m.stats=Object.fromEntries(['hp','atk','def','spa','spd','spe'].map((k,i)=>[k,revised[i]]));assert.equal(m.stats.hp,old.hp);assert.equal(Object.values(m.stats).reduce((a,b)=>a+b,0),Object.values(old).reduce((a,b)=>a+b,0));}
 if(variant.includes('perfectluck'))m.ability='Perfect Luck';
 const mod=makeMod(Dex);
 if(variant.includes('combined')){
  m.ability='Precision Strike';
  mod.Pokedex[focus].abilities={0:m.ability};
  mod.Abilities.precisionstrike={...Dex.data.Abilities.sniper,name:m.ability,num:-159,gen:9,desc:'Increases critical-hit ratio by one stage and increases critical-hit damage to 2.25x.',shortDesc:'Sniper plus one critical-hit stage.',onModifyCritRatio(ratio){return ratio+1;}};
 }
 const dex=Dex.mod('megaarena',mod),singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles),original=builds.find(p=>p.id===focus);assert.ok(original);
 const baseline=JSON.parse(readFileSync(new URL('../reports/sinnoh-batch-3/league-v2-'+focus+'-'+format+'-initial.json',import.meta.url),'utf8'));
 assert.equal(baseline.sourceCommit,'2fa78332459a779fd52646b62f128b731f4d5600');
 const reference=baseline.results.find(r=>r.format===format),panel=baseline.panel.panel,set=structuredClone(reference.set),pool=poolFor(Dex,Dex.species.get(set.species));
 const choose=names=>{const n=names.find(n=>pool.has(id(n))&&dex.moves.get(n).exists);assert.ok(n,names.join(', '));return n;};
 const change=(moves,nature,evs)=>{set.moves=moves.map(n=>choose(Array.isArray(n)?n:[n]));if(nature)set.nature=nature;if(evs)set.evs=evs;set.ivs={...set.ivs,atk:set.moves.some(n=>dex.moves.get(n).category==='Physical')?31:0};};
 if(variant.includes('immediate')||variant.includes('perfectluck')||variant.includes('combined'))change(format==='singles'?['Cross Poison','Night Slash','Earthquake',['Ice Fang','Knock Off','Aqua Tail']]:['Cross Poison','Night Slash',['High Horsepower','Ice Fang','Knock Off'],'Protect']);
 requireValidTeam(Dex,dex,[set]);
 const focusTeams=reference.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[set,...t.slice(1)])),opponents=reference.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.deepEqual(opponents,reference.opponentTeamSets);assert.deepEqual(focusTeams.map(t=>t.slice(1)),reference.focusTeamSets.map(t=>t.slice(1)));
 const p={...original,set},rows=[],errors=[];
 for(let i=0;i<100;i++){
  const row=reference.rows[i],index=i%panel.length,lineup=row.lineup,seed=row.seed;assert.equal(panel[index],row.opponent);
  const utility={moves:{},activations:0,abilityEvents:{}};
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),previewLeads1:null,dnaTrial1:'active',onEvent:line=>{
    const [,kind,actor='',details='',target='']=line.split('|');
    if(kind==='move'&&actor.startsWith('p1')&&id(actor.split(': ')[1]||'').startsWith(id(set.species)))utility.moves[details]=(utility.moves[details]||0)+1;
    if(kind==='-activate'&&actor.startsWith('p1')&&details.startsWith('ability: ')){utility.activations++;utility.abilityEvents[details]=(utility.abilityEvents[details]||0)+1;}
   }});
   rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const utility={moves:{},activations:0,abilityEvents:{}};for(const r of rows){utility.activations+=r.utility.activations;for(const k of ['moves','abilityEvents'])for(const [n,v] of Object.entries(r.utility[k]))utility[k][n]=(utility[k][n]||0)+v;}
 const result={focus,format,variant,megaStats:m.stats,megaAbility:m.ability,set,panel,...summarize(rows),utility,errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 if(variant==='control'){assert.equal(result.wins,reference.wins);assert.equal(result.losses,reference.losses);assert.equal(result.limited,reference.limited);}
 mkdirSync('out',{recursive:true});writeFileSync('out/'+name+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 console.log('DRAPION_REVIEW '+JSON.stringify({focus,format,variant,wins:result.wins,losses:result.losses,limited:result.limited,set,utility,rolePerformance:result.rolePerformance}));
});
