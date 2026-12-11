import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {requireValidTeam} from './validation.js';
import {simulateBattle,summarize} from './playtest.js';
const focus=process.env.KALOS_RETEST_FOCUS,variant=process.env.KALOS_RETEST_VARIANT,format=process.env.KALOS_RETEST_FORMAT,offset=format==='doubles'?100000:0;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Kalos targeted matched retest '+variant,{timeout:300000,skip:!variant},async()=>{
 const ref=JSON.parse(readFileSync('reports/kalos-batch-1/'+focus+'-'+format+'-control.json','utf8'));
 const m=customMegas.find(x=>id(x.name)===focus);assert.ok(m,focus);
 if(focus==='vivillonmega'&&variant==='compound-eyes')m.ability='Compound Eyes';
 const ability=m.ability,dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),catalog=format==='doubles'?doublesCatalog(Dex,dex,singles):singles,p=catalog.find(p=>p.id===focus);
 assert.equal(p.megaAbility,ability);assert.equal(dex.species.get(p.label).abilities[0],ability);
 const set=structuredClone(ref.set),pool=poolFor(Dex,dex.species.get(set.species));
 const legal=names=>{const move=names.find(n=>{const x=dex.moves.get(n);return x.exists&&pool.has(x.id)&&(!x.isNonstandard||['Past','Unobtainable'].includes(x.isNonstandard));});assert.ok(move,names.join(', '));return move;};
 if(focus==='diggersbymega'){
  assert.equal(format,'singles');assert.ok(['control','bulk','normal-stab','bulk-normal-stab'].includes(variant));
  if(variant.includes('bulk'))set.evs={hp:252,atk:252,spd:4};
  if(variant.includes('normal-stab'))set.moves[2]=legal(['Return','Double-Edge','Body Slam','Facade','Mega Kick']);
 }else if(focus==='vivillonmega'){
  assert.equal(format,'doubles');assert.ok(['control','compound-eyes'].includes(variant));
 }else if(focus==='furfroumega'){
  assert.ok(['control','stronger-stab','offensive','offensive-stab'].includes(variant));
  if(variant.includes('offensive')){set.nature='Adamant';set.evs={hp:252,atk:252,spd:4};}
  if(variant.includes('stab'))set.moves[0]=legal(['Return','Double-Edge','Facade','Retaliate']);
 }else throw Error('Unknown focus '+focus);
  for(const m of set.moves)assert.ok(pool.has(id(m)),'Natural move unavailable: '+m);
 requireValidTeam(Dex,dex,[set]);
 const focusTeams=ref.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[set,...t.slice(1)])),opponents=ref.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.deepEqual(focusTeams.map(t=>t.slice(1)),ref.focusTeamSets.map(t=>t.slice(1)));
 assert.deepEqual(opponents,ref.opponentTeamSets);
 const rows=[],errors=[];
 for(let i=0;i<ref.rows.length;i++){
  const {opponent,lineup,seed}=ref.rows[i],index=ref.panel.indexOf(opponent),moves={};
  assert.ok(index>=0);
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],{...p,set},{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),onEvent:line=>{const [,kind,actor='',detail='']=line.split('|');if(kind==='move'&&actor.startsWith('p1')&&id(actor.split(': ')[1]||'')===id(set.species))moves[detail]=(moves[detail]||0)+1;}});
   rows.push({...result,scenario:i,opponent,lineup,seed,movesUsed:moves});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const movesUsed={};for(const r of rows)for(const [m,n] of Object.entries(r.movesUsed))movesUsed[m]=(movesUsed[m]||0)+n;
 const result={focus,format,variant,set,stats:m.stats,megaAbility:p.megaAbility,...summarize(rows),movesUsed,errors,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 mkdirSync('out',{recursive:true});writeFileSync('out/'+focus+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 const {rows:_,...summary}=result;console.log('EXPERIMENT_RESULT '+JSON.stringify(summary));
});
