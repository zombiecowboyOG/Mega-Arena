import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
const name=process.env.SINNOH2_REVIEW_FOCUS,format=process.env.SINNOH2_REVIEW_FORMAT,variant=process.env.SINNOH2_REVIEW_VARIANT;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Sinnoh batch 2 matched balance review '+name+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const focus=name,offset=format==='doubles'?100000:0,m=customMegas.find(m=>id(m.name)===focus);assert.ok(m);
 const pach=focus==='pachirisumega',revised=pach&&variant.includes('bulk')?[60,45,125,45,145,85]:null;
 if(revised){const old=m.stats;m.stats=Object.fromEntries(['hp','atk','def','spa','spd','spe'].map((k,i)=>[k,revised[i]]));assert.equal(m.stats.hp,old.hp);assert.equal(Object.values(m.stats).reduce((a,b)=>a+b,0),Object.values(old).reduce((a,b)=>a+b,0));}
 const abilities={lightningrod:'Lightning Rod',friendguard:'Friend Guard',furcoat:'Fur Coat',prankster:'Prankster',hospitality:'Hospitality'};
 if(pach&&variant!=='control'){m.ability=abilities[variant.split('-')[0]];assert.ok(m.ability);}
 const mod=makeMod(Dex);
 if(!pach&&variant.includes('combined')){
  m.ability='Solar Bloom';
  mod.Pokedex[focus].abilities={0:m.ability};
  mod.Abilities.solarbloom={...mod.Abilities.flowergift,name:m.ability,num:-157,gen:9,desc:'Sets harsh sunlight on entry and Mega Evolution; in sunlight, raises its and its allies’ Attack and Special Defense by 50%.',shortDesc:'Drought plus Flower Gift.',onStart(pokemon){this.field.setWeather('sunnyday');}};
 }
 const dex=Dex.mod('megaarena',mod),singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles),original=builds.find(p=>p.id===focus);assert.ok(original);
 const baseline=JSON.parse(readFileSync(new URL('../reports/sinnoh-batch-2/league-v2-'+focus+'-'+format+'-initial.json',import.meta.url),'utf8'));
 assert.equal(baseline.sourceCommit,'4e562b9ac23247fb42d6b737d2c5567c44e8909c');
 const reference=baseline.results.find(r=>r.format===format),panel=baseline.panel.panel,set=structuredClone(reference.set),pool=poolFor(Dex,Dex.species.get(set.species));
 const choose=names=>{const n=names.find(n=>pool.has(id(n))&&dex.moves.get(n).exists);assert.ok(n,names.join(', '));return n;};
 const change=(moves,nature,evs)=>{set.moves=moves.map(n=>choose(Array.isArray(n)?n:[n]));if(nature)set.nature=nature;if(evs)set.evs=evs;set.ivs={...set.ivs,atk:set.moves.some(n=>dex.moves.get(n).category==='Physical')?31:0};};
 if(pach&&variant.includes('utility')){
  change(format==='singles'?['Super Fang','Nuzzle',['Encore','Charm','Toxic'],['U-turn','Volt Switch']]:['Follow Me',['Charm','Encore','Eerie Impulse'],['Helping Hand','Super Fang'],'Protect']);
 }
 if(pach&&variant.includes('bulk')){
  set.nature='Impish';set.evs={hp:252,def:252,spd:4};
  if(m.ability==='Fur Coat'){set.nature='Careful';set.evs={hp:252,spd:252,def:4};}
 }
 if(!pach&&variant.includes('support'))change(format==='singles'?['Seed Bomb','Play Rough','Synthesis',['Helping Hand','Sunny Day']]:['Seed Bomb','Play Rough',['Helping Hand','Heal Pulse','Sunny Day'],'Protect'],'Careful',{hp:252,spd:252,atk:4});
 requireValidTeam(Dex,dex,[set]);
 const sunTeam=!pach&&variant.startsWith('sun-');
 const sun=builds.find(p=>p.id==='torkoal'&&!p.mega);
 if(sunTeam)assert.ok(sun,'Regular Torkoal build');
 const replacements=[];
 const focusTeams=reference.focusTeamSets.map((t,i)=>{
  let team=[set,...t.slice(1)];
  if(sunTeam){
   const existing=team.findIndex((p,j)=>j>0&&id(p.species)==='torkoal');
   const index=existing>=0?existing:1;
   const setter={...structuredClone(sun.set),ability:'Drought'};
   assert.notEqual(id(setter.species),id(set.species));replacements.push({lineup:i,index,original:team[index].species,replacement:setter.species});
   team[index]=setter;
  }
  return requireValidTeam(Dex,dex,team);
 }),opponents=reference.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.deepEqual(opponents,reference.opponentTeamSets);if(!sunTeam)assert.deepEqual(focusTeams.map(t=>t.slice(1)),reference.focusTeamSets.map(t=>t.slice(1)));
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
 console.log('SINNOH2_REVIEW '+JSON.stringify({focus,format,variant,wins:result.wins,losses:result.losses,limited:result.limited,set,utility,rolePerformance:result.rolePerformance}));
});
