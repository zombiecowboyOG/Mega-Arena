import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
const name=process.env.HOENN4_REVIEW_FOCUS,format=process.env.HOENN4_REVIEW_FORMAT,variant=process.env.HOENN4_REVIEW_VARIANT;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Hoenn batch 4 matched independent review '+name+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const focus=name+'mega',offset=format==='doubles'?100000:0;
 const m=customMegas.find(m=>id(m.name)===focus);assert.ok(m);
 const trials={
  claydol:{'slow-bulk':[60,70,150,135,145,40]},
  armaldo:{'special-bulk':[75,155,115,70,115,65],'fast-bulk':[75,155,115,45,115,90]},
  milotic:{'moderate-nerf':[95,90,99,115,140,101],'strong-nerf':[95,105,99,110,140,91]},
  castform:{offense:[70,40,95,140,95,80],sun:[70,40,95,140,95,80],'rain-start':[70,40,95,140,95,80]}
 };
 const stats=trials[name]?.[variant];
 if(stats){const old=m.stats;m.stats=Object.fromEntries(['hp','atk','def','spa','spd','spe'].map((k,i)=>[k,stats[i]]));assert.equal(m.stats.hp,old.hp);assert.equal(Object.values(m.stats).reduce((a,b)=>a+b,0),Object.values(old).reduce((a,b)=>a+b,0));}
 const mod=makeMod(Dex);
 if(name==='castform'&&variant==='rain-start'){
  const original=mod.Abilities.weatherlock.onStart;
  mod.Abilities.weatherlock.onStart=function(pokemon){if(!this.field.weather)this.field.setWeather('raindance',pokemon);original.call(this,pokemon);};
 }
 const dex=Dex.mod('megaarena',mod),singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles),original=builds.find(p=>p.id===focus);assert.ok(original);
 assert.deepEqual(dex.species.get(original.label).baseStats,m.stats);
 const baseline=JSON.parse(readFileSync(new URL('../reports/hoenn-batch-4/league-v2-'+focus+'-'+format+'-initial.json',import.meta.url),'utf8'));
 assert.equal(baseline.sourceCommit,'d676272f819f46e3692ce616612556daaea2849b');
 const reference=baseline.results.find(r=>r.format===format),panel=baseline.panel.panel;
 const set=structuredClone(reference.set),pool=poolFor(Dex,Dex.species.get(set.species));
 const choose=names=>{const n=names.find(n=>pool.has(id(n))&&dex.moves.get(n).exists);assert.ok(n,names.join(', '));return n;};
 const change=(moves,nature,evs)=>{set.moves=moves.map(n=>choose(Array.isArray(n)?n:[n]));if(nature)set.nature=nature;if(evs)set.evs=evs;set.ivs={...set.ivs,atk:set.moves.some(n=>dex.moves.get(n).category==='Physical')?31:0};};
 if(name==='claydol'&&variant==='coverage')change(format==='singles'?['Earth Power','Psychic','Ice Beam','Rapid Spin']:['Earth Power','Psychic','Ice Beam','Protect']);
 if(name==='claydol'&&['room','slow-bulk'].includes(variant)){
  if(format==='doubles'){change(['Earth Power','Psychic','Trick Room','Protect'],'Quiet',{hp:252,spa:252,spd:4});set.ivs.spe=0;}
  else if(variant==='slow-bulk')change(['Earth Power','Psychic','Ice Beam','Rapid Spin']);
 }
 if(name==='armaldo'&&variant==='fast-bulk'){change(set.moves,'Adamant',{atk:252,spe:252,hp:4});}
 if(name==='castform'&&variant==='offense')change(format==='singles'?['Rain Dance','Weather Ball','Thunder','Ice Beam']:['Rain Dance','Weather Ball','Thunder','Protect'],'Modest',{spa:252,spe:252,hp:4});
 if(name==='castform'&&variant==='sun')change(format==='singles'?['Sunny Day','Weather Ball','Solar Beam',['Flamethrower','Fire Blast']]:['Sunny Day','Weather Ball','Solar Beam','Protect'],'Modest',{spa:252,spe:252,hp:4});
 if(name==='castform'&&variant==='rain-start')change(format==='singles'?['Rain Dance','Weather Ball','Thunder','Ice Beam']:['Rain Dance','Weather Ball','Thunder','Protect'],'Modest',{spa:252,spe:252,hp:4});
 requireValidTeam(Dex,dex,[set]);
 const focusTeams=reference.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[set,...t.slice(1)]));
 const opponents=reference.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.deepEqual(opponents,reference.opponentTeamSets);
 assert.deepEqual(focusTeams.map(t=>t.slice(1)),reference.focusTeamSets.map(t=>t.slice(1)));
 const p={...original,set},rows=[],errors=[];
 for(let i=0;i<100;i++){
  const index=i%panel.length,round=Math.floor(i/panel.length),lineup=(index+round*3)%focusTeams.length;
  const random=rng(527193+offset+i*1109),seed=Array.from({length:4},()=>Math.floor(random()*65536));
  assert.deepEqual(seed,reference.rows[i].seed);assert.equal(panel[index],reference.rows[i].opponent);assert.equal(lineup,reference.rows[i].lineup);
  const utility={moves:{},weatherStarts:0,roomStarts:0};
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),previewLeads1:null,onEvent:line=>{
    const [,kind,actor='',details='']=line.split('|');
    if(kind==='move'&&actor.startsWith('p1')&&id(actor.split(': ')[1]||'').startsWith(id(set.species)))utility.moves[details]=(utility.moves[details]||0)+1;
    if(kind==='-weather'&&line.includes('[of] p1')&&line.toLowerCase().includes(name))utility.weatherStarts++;
    if(kind==='-fieldstart'&&/Trick Room/i.test(actor)&&line.includes('[of] p1')&&line.toLowerCase().includes(name))utility.roomStarts++;
   }});
   rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const utility={moves:{},weatherStarts:0,roomStarts:0};
 for(const r of rows){for(const [k,v] of Object.entries(r.utility.moves))utility.moves[k]=(utility.moves[k]||0)+v;for(const k of ['weatherStarts','roomStarts'])utility[k]+=r.utility[k];}
 const result={focus,format,variant,megaStats:m.stats,megaAbility:m.ability,abilityTrial:variant==='rain-start'?'Weatherlock starts rain only when no weather is active':null,set,partners:[],panel,...summarize(rows),utility,errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 if(variant==='control'){assert.equal(result.wins,reference.wins);assert.equal(result.losses,reference.losses);assert.equal(result.limited,reference.limited);}
 mkdirSync('out',{recursive:true});writeFileSync('out/'+name+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 console.log('HOENN4_REVIEW '+JSON.stringify({focus,format,variant,wins:result.wins,losses:result.losses,limited:result.limited,set,utility,rolePerformance:result.rolePerformance}));
});
