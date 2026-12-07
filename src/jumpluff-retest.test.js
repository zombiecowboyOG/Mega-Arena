import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog} from './builds.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
const variant=process.env.JUMPLUFF_RETEST;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Jumpluff matched singles retest '+variant,{timeout:300000,skip:!variant},async()=>{
 assert.ok(['control','tailwind','u-turn'].includes(variant));
 const base=JSON.parse(readFileSync(new URL('../reports/league-v2-jumpluffmega-role-v1.json',import.meta.url),'utf8'));
 const reference=base.results.find(r=>r.format==='singles'),panel=base.panel.panel;
 const dex=Dex.mod('megaarena',makeMod(Dex)),builds=buildCatalog(Dex,dex),original=builds.find(p=>p.id==='jumpluffmega');
 assert.equal(original.megaAbility,'Wind Rider');
 assert.deepEqual(dex.species.get(original.label).baseStats,{hp:75,atk:95,def:80,spa:55,spd:105,spe:150});
 const set={...reference.set,moves:reference.set.moves.map(m=>m==='Swords Dance'&&variant!=='control'?(variant==='tailwind'?'Tailwind':'U-turn'):m)};
 requireValidTeam(Dex,dex,[set]);
 const p={...original,set};
 const focusTeams=reference.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[set,...t.slice(1)]));
 const opponents=reference.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.equal(focusTeams.length,10);assert.equal(opponents.length,20);
 assert.deepEqual(focusTeams.map(t=>t.slice(1)),reference.focusTeamSets.map(t=>t.slice(1)));
 assert.deepEqual(opponents,reference.opponentTeamSets);
 const rows=[],errors=[];
 for(let i=0;i<100;i++){
  const index=i%panel.length,round=Math.floor(i/panel.length),lineup=(index+round*3)%focusTeams.length;
  const random=rng(527193+i*1109),seed=Array.from({length:4},()=>Math.floor(random()*65536));
  assert.deepEqual(seed,reference.rows[i].seed);assert.equal(panel[index],reference.rows[i].opponent);assert.equal(lineup,reference.rows[i].lineup);
  const utility={swordsDanceUses:0,tailwindUses:0,uTurnUses:0,strengthSapUses:0,windRiderActivations:0,windRiderAttackBoosts:0};
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format:'singles',turnLimit:150,seed,rng1:rng(76129+i*79),rng2:rng(82771+i*97),onEvent:line=>{
    const [,kind,actor='',details='']=line.split('|');
    const own=/^p1[a-z]?: Jumpluff(?:-Mega)?$/i.test(actor);
    if(own&&kind==='move'){
     const k={'Swords Dance':'swordsDanceUses','Tailwind':'tailwindUses','U-turn':'uTurnUses','Strength Sap':'strengthSapUses'}[details];if(k)utility[k]++;
    }
    if(own&&['-activate','-immune','-ability'].includes(kind)&&/Wind Rider/i.test(line))utility.windRiderActivations++;
    if(own&&kind==='-boost'&&details==='atk'&&/Wind Rider/i.test(line))utility.windRiderAttackBoosts+=Number(line.split('|')[4])||0;
   }});
   rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const result={focus:'jumpluffmega',format:'singles',variant,set,...summarize(rows),utility:Object.fromEntries(Object.keys(rows[0].utility).map(k=>[k,rows.reduce((s,r)=>s+r.utility[k],0)])),errors,matchups:panel.map(key=>({mega:key,...summarize(rows.filter(r=>r.opponent===key))})),focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 if(variant==='control'){assert.equal(result.wins,reference.wins);assert.equal(result.losses,reference.losses);}
 mkdirSync('out',{recursive:true});writeFileSync('out/jumpluff-singles-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 console.log('JUMPLUFF_RESULT '+JSON.stringify({variant,wins:result.wins,losses:result.losses,limited:result.limited,transformed:result.transformed,utility:result.utility,rolePerformance:result.rolePerformance}));
});
