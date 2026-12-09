import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
const name=process.env.SINNOH4_REVIEW_FOCUS,format=process.env.SINNOH4_REVIEW_FORMAT,variant=process.env.SINNOH4_REVIEW_VARIANT;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Sinnoh batch 4 matched balance retest '+name+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const focus=name,offset=format==='doubles'?100000:0,m=customMegas.find(m=>id(m.name)===focus);assert.ok(m);
 const lick=focus==='lickilickymega';
 if(lick&&variant.startsWith('triage'))m.ability='Triage';
 if(lick&&variant.startsWith('regenerator'))m.ability='Regenerator';
 if(!lick&&variant.startsWith('surge'))m.ability='Grassy Surge';
 const mod=makeMod(Dex);
 if(!lick&&variant.startsWith('combined')){
  m.ability='Verdant Mantle';
  mod.Pokedex[focus].abilities={0:m.ability};
  mod.Abilities.verdantmantle={...mod.Abilities.grassypelt,name:m.ability,num:-160,gen:9,desc:'Sets Grassy Terrain upon entry or Mega Evolution and increases Defense by 50% during Grassy Terrain.',shortDesc:'Grassy Surge plus Grassy Pelt.',onStart(pokemon){this.field.setTerrain('grassyterrain');}};
 }
 const dex=Dex.mod('megaarena',mod),singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles),original=builds.find(p=>p.id===focus);assert.ok(original);
 const baseline=JSON.parse(readFileSync(new URL('../reports/sinnoh-batch-4/league-v2-'+focus+'-'+format+'-initial.json',import.meta.url),'utf8'));
 assert.equal(baseline.sourceCommit,'4395c51ea395a23fcc8f3254fe01ff987e3b8ca6');
 const reference=baseline.results.find(r=>r.format===format),panel=baseline.panel.panel,set=structuredClone(reference.set),pool=poolFor(Dex,Dex.species.get(set.species));
 const choose=names=>{const n=names.find(n=>pool.has(id(n))&&dex.moves.get(n).exists);assert.ok(n,names.join(', '));return n;};
 const change=(moves,nature,evs)=>{set.moves=moves.map(n=>choose(Array.isArray(n)?n:[n]));if(nature)set.nature=nature;if(evs)set.evs=evs;set.ivs={...set.ivs,atk:set.moves.some(n=>dex.moves.get(n).category==='Physical')?31:0};};
 if(lick&&variant.includes('offense'))change(format==='singles'?[['Body Slam','Double-Edge'],'Knock Off',['Power Whip','Earthquake'],'Wish']:[['Body Slam','Double-Edge'],'Knock Off',['Power Whip','Ice Punch'],'Protect'],'Adamant',{hp:252,atk:252,spd:4});
 if(lick&&variant==='triage-offense')change(format==='singles'?[['Body Slam','Double-Edge'],['Drain Punch','Power Whip'],'Knock Off','Wish']:[['Body Slam','Double-Edge'],['Drain Punch','Power Whip'],'Knock Off','Protect'],'Adamant',{hp:252,atk:252,spd:4});
 if(!lick&&variant.includes('bulk'))change(format==='singles'?['Leaf Blade','Swords Dance','Knock Off','Synthesis']:['Leaf Blade','Grassy Glide',['Helping Hand','Swords Dance'],'Protect'],'Adamant',{hp:252,atk:252,spd:4});
 requireValidTeam(Dex,dex,[set]);
 const terrainTeam=!lick&&variant.startsWith('terrain-');
 const setter=builds.find(p=>p.id==='rillaboom'&&!p.mega);
 if(terrainTeam)assert.ok(setter,'Regular Rillaboom build');
 const replacements=[];
 const focusTeams=reference.focusTeamSets.map((t,i)=>{
  const team=[set,...t.slice(1)];
  if(terrainTeam){const existing=team.findIndex((p,j)=>j>0&&id(p.species)==='rillaboom'),index=existing>=0?existing:1;replacements.push({lineup:i,index,original:team[index].species,replacement:'Rillaboom'});team[index]={...structuredClone(setter.set),ability:'Grassy Surge'};}
  return requireValidTeam(Dex,dex,team);
 }),opponents=reference.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.deepEqual(opponents,reference.opponentTeamSets);if(!terrainTeam)assert.deepEqual(focusTeams.map(t=>t.slice(1)),reference.focusTeamSets.map(t=>t.slice(1)));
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
 console.log('SINNOH4_REVIEW '+JSON.stringify({focus,format,variant,wins:result.wins,losses:result.losses,limited:result.limited,set,utility,rolePerformance:result.rolePerformance}));
});
