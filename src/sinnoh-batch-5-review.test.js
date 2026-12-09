import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
const name=process.env.SINNOH5_REVIEW_FOCUS,format=process.env.SINNOH5_REVIEW_FORMAT,variant=process.env.SINNOH5_REVIEW_VARIANT;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Sinnoh batch 5 matched balance retest '+name+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const focus=name,offset=format==='doubles'?100000:0,m=customMegas.find(m=>id(m.name)===focus);assert.ok(m);
 const prob=focus==='probopassmega';
 if(!prob&&variant.startsWith('frisk'))m.ability='Frisk';
 if(!prob&&variant.startsWith('pressure'))m.ability='Pressure';
 const mod=makeMod(Dex);
 const dex=Dex.mod('megaarena',mod),singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles),original=builds.find(p=>p.id===focus);assert.ok(original);
 const baseline=JSON.parse(readFileSync(new URL('../reports/sinnoh-batch-5/league-v2-'+focus+'-'+format+'-initial.json',import.meta.url),'utf8'));
 assert.equal(baseline.sourceCommit,'31c13eab064a29410b1d86dd5497bb0c39c5005b');
 const reference=baseline.results.find(r=>r.format===format),panel=baseline.panel.panel,set=structuredClone(reference.set),pool=poolFor(Dex,Dex.species.get(set.species));
 const choose=names=>{const n=names.find(n=>pool.has(id(n))&&dex.moves.get(n).exists);assert.ok(n,names.join(', '));return n;};
 const change=(moves,nature,evs)=>{set.moves=moves.map(n=>choose(Array.isArray(n)?n:[n]));if(nature)set.nature=nature;if(evs)set.evs=evs;set.ivs={...set.ivs,atk:set.moves.some(n=>dex.moves.get(n).category==='Physical')?31:0};};
 if(prob&&variant.includes('bodypress'))change(format==='singles'?['Body Press','Iron Defense','Power Gem',['Rest','Stealth Rock']]:['Body Press','Iron Defense','Power Gem','Protect'],'Relaxed',{hp:252,def:252,spd:4});
 if(prob&&variant.includes('support'))change(format==='singles'?['Power Gem','Body Press','Thunder Wave','Stealth Rock']:['Power Gem','Body Press',['Wide Guard','Thunder Wave'],'Protect'],'Sassy',{hp:252,spd:252,def:4});
 if(!prob&&variant.includes('offense'))change(format==='singles'?[['Poltergeist','Shadow Punch'],'Shadow Sneak',['Earthquake','Ice Punch'],'Recover']:[['Poltergeist','Shadow Punch'],'Shadow Sneak',['Ice Punch','Fire Punch','Earthquake'],'Protect'],'Brave',{hp:252,atk:252,spd:4});
 const trickTeam=variant.startsWith('trickroom');
 if(trickTeam){set.nature=prob?(variant.includes('bodypress')?'Relaxed':'Quiet'):'Brave';set.ivs={...set.ivs,spe:0};}
 requireValidTeam(Dex,dex,[set]);
 const setter=builds.find(p=>p.id==='bronzong'&&!p.mega);
 if(trickTeam)assert.ok(setter,'Regular Bronzong build');
 const replacements=[];
 const focusTeams=reference.focusTeamSets.map((t,i)=>{
  const team=[set,...t.slice(1)];
  if(trickTeam){
   const existing=team.findIndex((p,j)=>j>0&&id(p.species)==='bronzong'),index=existing>=0?existing:1;
   const support={...structuredClone(setter.set),ability:'Levitate',nature:'Relaxed',evs:{hp:252,def:252,spd:4},ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:0},moves:['Trick Room','Gyro Ball','Body Press',format==='doubles'?'Protect':'Stealth Rock']};
   replacements.push({lineup:i,index,original:team[index].species,replacement:'Bronzong'});team[index]=support;
  }
  return requireValidTeam(Dex,dex,team);
 }),opponents=reference.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.deepEqual(opponents,reference.opponentTeamSets);if(!trickTeam)assert.deepEqual(focusTeams.map(t=>t.slice(1)),reference.focusTeamSets.map(t=>t.slice(1)));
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
 const result={focus,format,variant,megaStats:m.stats,megaAbility:m.ability,set,panel,...summarize(rows),utility,errors,replacements,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 if(variant==='control'){assert.equal(result.wins,reference.wins);assert.equal(result.losses,reference.losses);assert.equal(result.limited,reference.limited);}
 mkdirSync('out',{recursive:true});writeFileSync('out/'+name+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 console.log('SINNOH5_REVIEW '+JSON.stringify({focus,format,variant,wins:result.wins,losses:result.losses,limited:result.limited,set,utility,rolePerformance:result.rolePerformance}));
});
