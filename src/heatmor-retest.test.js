import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {requireValidTeam} from './validation.js';
import {simulateBattle,summarize} from './playtest.js';
const variant=process.env.HEATMOR_VARIANT,format=process.env.HEATMOR_FORMAT,offset=format==='doubles'?100000:0;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Heatmor matched ability and preset retest '+variant,{timeout:300000,skip:!variant},async()=>{
 const ref=JSON.parse(readFileSync('reports/unova-batch-7/heatmormega-'+format+'-control.json','utf8'));
 const m=customMegas.find(x=>id(x.name)==='heatmormega');
 const ability=variant.startsWith('sheer-force')?'Sheer Force':variant.startsWith('contrary')?'Contrary':'White Smoke';
 m.ability=ability;
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),catalog=format==='doubles'?doublesCatalog(Dex,dex,singles):singles,p=catalog.find(p=>p.id==='heatmormega');
 assert.equal(p.megaAbility,ability);assert.equal(dex.species.get(p.label).abilities[0],ability);assert.deepEqual(Object.values(m.stats),[85,132,96,125,86,60]);
 const set=structuredClone(ref.set),pool=poolFor(Dex,dex.species.get(set.species));
 const legal=names=>{const move=names.find(n=>{const x=dex.moves.get(n);return x.exists&&pool.has(x.id)&&(!x.isNonstandard||['Past','Unobtainable'].includes(x.isNonstandard));});assert.ok(move,names.join(', '));return move;};
 // The same physical and special sets are reused across abilities; no new move is granted.
 const hasSuperpower=pool.has('superpower')&&dex.moves.get('Superpower').exists;
 if(variant.endsWith('-physical')){
  set.nature='Brave';set.evs={hp:252,atk:252,spa:4};
  set.moves=['Fire Lash','Earth Power',legal(['Superpower','Thunder Punch','Knock Off','Sucker Punch']),format==='doubles'?'Protect':'Giga Drain'];
 }else if(variant.endsWith('-special')){
  set.nature='Quiet';set.evs={hp:252,spa:252,spd:4};
  set.moves=['Flamethrower','Earth Power','Giga Drain',format==='doubles'?'Protect':legal(['Focus Blast','Knock Off','Sucker Punch'])];
 }else assert.equal(variant,'control');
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
 const result={focus:'heatmormega',format,variant,set,hasSuperpower,megaAbility:p.megaAbility,...summarize(rows),movesUsed,errors,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 mkdirSync('out',{recursive:true});writeFileSync('out/heatmor-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 const {rows:_,...summary}=result;console.log('EXPERIMENT_RESULT '+JSON.stringify(summary));
});
