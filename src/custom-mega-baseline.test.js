// Reusable baseline for the currently released custom Megas. Identical seeded
// scenario sequence per format; official Mega opponents, full six-Pokémon teams.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {customMegas,makeMod,id} from './roster.js';
import {buildCatalog,doublesCatalog,randomTeam} from './builds.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
function seeded(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};}
const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
const custom=new Set(customMegas.map(m=>id(m.name)));
const count=Number(process.env.MEGA_BASELINE_GAMES||10);
// Focused retest by default; set MEGA_BASELINE_FOCUS=all to repeat all 21.
const selected=process.env.MEGA_BASELINE_FOCUS||'parasectmega,persianmega';
const focusIds=new Set(selected==='all'?[...custom]:selected.split(',').map(id));
assert.ok(focusIds.size&&[...focusIds].every(k=>custom.has(k)),'Unknown custom Mega focus');
for(const [format,builds] of [['singles',singles],['doubles',doublesCatalog(Dex,dex,singles)]]){
 test('Custom Mega baseline '+format,{timeout:240000},async()=>{
  const official=builds.filter(p=>!p.mega||!custom.has(p.id));
  const opponents=Array.from({length:count},(_,i)=>randomTeam(official,6,seeded(918733+i*19+(format==='doubles'?1000:0))));
  let total=0,errors=0;
  for(const focus of builds.filter(p=>focusIds.has(p.id))){
   const rows=[],failures=[];
   if(focus.id==='parasectmega')assert.ok(focus.set.moves.includes('Spore'));
   if(focus.id==='persianmega')assert.ok(focus.set.moves.includes('Fake Out'));
   if(format==='doubles'&&['parasectmega','persianmega'].includes(focus.id))assert.ok(focus.set.moves.includes('Protect'));
   for(let i=0;i<count;i++){
    try{
     const team1=randomTeam(builds,6,seeded(482719+i*73+(format==='doubles'?1000:0)),focus.id);
     requireValidTeam(Dex,dex,team1);requireValidTeam(Dex,dex,opponents[i]);
     rows.push(await simulateBattle(dex,team1,opponents[i],focus,{difficulty:'normal',format,turnLimit:150}));total++;
    }catch(e){failures.push({scenario:i,message:String(e.message||e)});errors++;}
   }
   console.log('MEGA_BASELINE '+JSON.stringify({format,mega:focus.label,ability:focus.megaAbility,moves:focus.set.moves,nature:focus.set.nature,evs:focus.set.evs,requested:count,...summarize(rows),errors:failures}));
  }
  console.log('MEGA_BASELINE_TOTAL '+JSON.stringify({format,total,errors,requested:focusIds.size*count}));
  assert.equal(total+errors,focusIds.size*count);
 });
}
