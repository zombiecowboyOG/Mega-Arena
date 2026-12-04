// Reusable baseline for the currently released custom Megas. Identical seeded
// scenario sequence per format; official Mega opponents, full six-Pokémon teams.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {customMegas,makeMod,id} from './roster.js';
import {buildCatalog,doublesCatalog,randomTeam,focusedTestTeam} from './builds.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
function seeded(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};}
const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
const custom=new Set(customMegas.map(m=>id(m.name)));
const count=Number(process.env.MEGA_BASELINE_GAMES||10);
// Focused retest by default; set MEGA_BASELINE_FOCUS=all to repeat all 21.
const selected=process.env.MEGA_BASELINE_FOCUS||'butterfreemega';
const focusIds=new Set(selected==='all'?[...custom]:selected.split(',').map(id));
assert.ok(focusIds.size&&[...focusIds].every(k=>custom.has(k)),'Unknown custom Mega focus');
for(const [format,builds] of [['singles',singles],['doubles',doublesCatalog(Dex,dex,singles)]]){
 test('Custom Mega baseline '+format,{timeout:240000},async()=>{
  const official=builds.filter(p=>!p.mega||!custom.has(p.id));
  const opponents=Array.from({length:count},(_,i)=>randomTeam(official,6,seeded(918733+i*19+(format==='doubles'?1000:0))));
  let total=0,errors=0;
  for(const focus of builds.filter(p=>focusIds.has(p.id))){
   const rows=[],failures=[];let quiverDance=0,ragePowder=0,setupGames=0,redirectGames=0,comboTurns=0;
   if(focus.id==='parasectmega')assert.ok(focus.set.moves.includes('Spore'));
   if(focus.id==='persianmega')assert.ok(format==='doubles'?focus.set.moves.includes('Fake Out'):!focus.set.moves.includes('Fake Out'));
   if(format==='doubles'&&['parasectmega','persianmega'].includes(focus.id))assert.ok(focus.set.moves.includes('Protect'));
   for(let i=0;i<count;i++){
    try{
     const team1=focusedTestTeam(builds,6,seeded(482719+i*73+(format==='doubles'?1000:0)),focus.id,format);
     if(focus.id==='butterfreemega'&&format==='doubles'){assert.deepEqual(focus.set.moves,['Quiver Dance','Bug Buzz','Psychic','Protect']);assert.equal(team1[1].species,'Amoonguss');assert.ok(team1[1].moves.includes('Rage Powder'));}
     requireValidTeam(Dex,dex,team1);requireValidTeam(Dex,dex,opponents[i]);
     let q=0,r=0,turn=0;const qTurns=new Set(),rTurns=new Set();
     rows.push(await simulateBattle(dex,team1,opponents[i],focus,{difficulty:'normal',format,turnLimit:150,onEvent:line=>{const [,kind,actor,move]=line.split('|');if(kind==='turn')turn=Number(actor);if(kind==='move'&&/^p1[ab]?: Butterfree$/.test(actor)&&move==='Quiver Dance'){q++;qTurns.add(turn);}if(kind==='move'&&/^p1[ab]?: Amoonguss$/.test(actor)&&move==='Rage Powder'){r++;rTurns.add(turn);}}}));total++;quiverDance+=q;ragePowder+=r;setupGames+=Number(q>0);redirectGames+=Number(r>0);comboTurns+=[...qTurns].filter(t=>rTurns.has(t)).length;
    }catch(e){failures.push({scenario:i,message:String(e.message||e)});errors++;}
   }
   console.log('MEGA_BASELINE '+JSON.stringify({format,mega:focus.label,ability:focus.megaAbility,moves:focus.set.moves,nature:focus.set.nature,evs:focus.set.evs,requested:count,...summarize(rows),quiverDance,ragePowder,setupGames,redirectGames,comboTurns,errors:failures}));
  }
  console.log('MEGA_BASELINE_TOTAL '+JSON.stringify({format,total,errors,requested:focusIds.size*count}));
  assert.equal(total+errors,focusIds.size*count);
 });
}
