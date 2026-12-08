import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
const name=process.env.HOENN4_FINAL_FOCUS,format=process.env.HOENN4_FINAL_FORMAT,variant=process.env.HOENN4_FINAL_VARIANT;
const weatherByType={Fire:'sunnyday',Grass:'sunnyday',Water:'raindance',Electric:'raindance',Ice:'snowscape',Rock:'sandstorm',Ground:'sandstorm',Steel:'sandstorm'};
function slotWeather(dex,slot,fallback=false){
 const types=slot?dex.species.get(slot.species||slot.name).types||[]:[];
 return types.map(t=>weatherByType[t]).find(Boolean)||(fallback?'raindance':null);
}
test('Sixth-slot type mapping, dual-type priority and neutral fallback',()=>{
 for(const [types,expected] of [[['Fire'],'sunnyday'],[['Grass'],'sunnyday'],[['Water'],'raindance'],[['Electric'],'raindance'],[['Ice'],'snowscape'],[['Rock'],'sandstorm'],[['Ground'],'sandstorm'],[['Steel'],'sandstorm'],[['Flying','Water'],'raindance'],[['Fire','Water'],'sunnyday'],[['Psychic'],null]]){
  const dex={species:{get:()=>({types})}};assert.equal(slotWeather(dex,{species:'test'}),expected);
 }
 assert.equal(slotWeather({},undefined),null);assert.equal(slotWeather({},undefined,true),'raindance');
});
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Hoenn batch 4 final matched independent review '+name+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const focus=name+'mega',offset=format==='doubles'?100000:0;
 const m=customMegas.find(m=>id(m.name)===focus);assert.ok(m);
 // Keep the original benchmark environment even after approved live changes.
 for(const [key,stats] of Object.entries({claydolmega:[60,70,135,120,145,70],armaldomega:[75,155,130,70,100,65]})){
  const entry=customMegas.find(x=>id(x.name)===key);entry.stats=Object.fromEntries(['hp','atk','def','spa','spd','spe'].map((k,i)=>[k,stats[i]]));
 }
 const moderate=[95,90,99,115,140,101],offense=[70,40,95,140,95,80];
 const trials={milotic:{'marvel-moderate':moderate,'veil-moderate':moderate,'competitive-deep':[95,125,99,100,130,91]},castform:{'rain-start':offense,'slot-weather':offense,'slot-coverage':offense,'slot-rain-fallback':offense}};
 const stats=trials[name]?.[variant];
 if(stats){const old=m.stats;m.stats=Object.fromEntries(['hp','atk','def','spa','spd','spe'].map((k,i)=>[k,stats[i]]));assert.equal(m.stats.hp,old.hp);assert.equal(Object.values(m.stats).reduce((a,b)=>a+b,0),Object.values(old).reduce((a,b)=>a+b,0));}
 if(name==='milotic'&&variant.startsWith('marvel'))m.ability='Marvel Scale';
 if(name==='milotic'&&variant.startsWith('veil'))m.ability='Water Veil';
 const mod=makeMod(Dex);
 const slotTrial=name==='castform'&&variant.startsWith('slot-');
 if(name==='castform'&&(slotTrial||variant==='rain-start')){
  const original=mod.Abilities.weatherlock.onStart;
  mod.Abilities.weatherlock.onStart=function(pokemon){
   if(!this.field.weather){
    const weather=slotTrial?slotWeather(this.dex,pokemon.side.team?.[5],variant==='slot-rain-fallback'): 'raindance';
    if(weather)this.field.setWeather(weather,pokemon);
   }
   original.call(this,pokemon);
  };
 }
 const dex=Dex.mod('megaarena',mod),singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles),original=builds.find(p=>p.id===focus);assert.ok(original);
 assert.deepEqual(dex.species.get(original.label).baseStats,m.stats);
 const baseline=JSON.parse(readFileSync(new URL('../reports/hoenn-batch-4/league-v2-'+focus+'-'+format+'-initial.json',import.meta.url),'utf8'));
 assert.equal(baseline.sourceCommit,'d676272f819f46e3692ce616612556daaea2849b');
 const reference=baseline.results.find(r=>r.format===format),panel=baseline.panel.panel;
 const set=structuredClone(reference.set),pool=poolFor(Dex,Dex.species.get(set.species));
 const choose=names=>{const n=names.find(n=>pool.has(id(n))&&dex.moves.get(n).exists);assert.ok(n,names.join(', '));return n;};
 const change=(moves,nature,evs)=>{set.moves=moves.map(n=>choose(Array.isArray(n)?n:[n]));if(nature)set.nature=nature;if(evs)set.evs=evs;set.ivs={...set.ivs,atk:set.moves.some(n=>dex.moves.get(n).category==='Physical')?31:0};};
 if(name==='castform'&&variant!=='control'){
  if(variant==='slot-coverage')change(format==='singles'?['Weather Ball','Thunderbolt','Ice Beam',['Flamethrower','Fire Blast']]:['Weather Ball','Thunderbolt','Ice Beam','Protect'],'Modest',{spa:252,spe:252,hp:4});
  else change(format==='singles'?['Rain Dance','Weather Ball','Thunder','Ice Beam']:['Rain Dance','Weather Ball','Thunder','Protect'],'Modest',{spa:252,spe:252,hp:4});
 }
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
  const utility={moves:{},weatherStarts:0,roomStarts:0,weatherTypes:{},expectedWeather:slotTrial?slotWeather(dex,focusTeams[lineup][5],variant==='slot-rain-fallback'):null};
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),previewLeads1:null,onEvent:line=>{
    const [,kind,actor='',details='']=line.split('|');
    if(kind==='move'&&actor.startsWith('p1')&&id(actor.split(': ')[1]||'').startsWith(id(set.species)))utility.moves[details]=(utility.moves[details]||0)+1;
    if(kind==='-weather'&&line.includes('[of] p1')&&line.toLowerCase().includes(name)){utility.weatherStarts++;utility.weatherTypes[actor]=(utility.weatherTypes[actor]||0)+1;}
    if(kind==='-fieldstart'&&/Trick Room/i.test(actor)&&line.includes('[of] p1')&&line.toLowerCase().includes(name))utility.roomStarts++;
   }});
   rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const utility={moves:{},weatherStarts:0,roomStarts:0,weatherTypes:{},slotChoices:{}};
 for(const r of rows){for(const [k,v] of Object.entries(r.utility.moves))utility.moves[k]=(utility.moves[k]||0)+v;for(const k of ['weatherStarts','roomStarts'])utility[k]+=r.utility[k];for(const [k,v] of Object.entries(r.utility.weatherTypes))utility.weatherTypes[k]=(utility.weatherTypes[k]||0)+v;if(slotTrial){const k=r.utility.expectedWeather||'none';utility.slotChoices[k]=(utility.slotChoices[k]||0)+1;}}
 const result={focus,format,variant,megaStats:m.stats,megaAbility:m.ability,abilityTrial:slotTrial?'Weatherlock selects weather from original sixth team slot; first eligible type wins; only in clear weather':variant==='rain-start'?'Weatherlock starts rain only when no weather is active':null,set,partners:[],panel,...summarize(rows),utility,errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 if(variant==='control'){assert.equal(result.wins,reference.wins);assert.equal(result.losses,reference.losses);assert.equal(result.limited,reference.limited);}
 mkdirSync('out',{recursive:true});writeFileSync('out/'+name+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 console.log('HOENN4_FINAL '+JSON.stringify({focus,format,variant,wins:result.wins,losses:result.losses,limited:result.limited,set,utility,rolePerformance:result.rolePerformance}));
});
