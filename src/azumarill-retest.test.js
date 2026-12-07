import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog} from './builds.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
const variant=process.env.AZUMARILL_RETEST;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Azumarill matched singles retest '+variant,{timeout:300000,skip:!variant},async()=>{
 assert.ok(['control','knock-off'].includes(variant));
 const base=JSON.parse(readFileSync(new URL('../reports/league-v2-azumarillmega-role-v1.json',import.meta.url),'utf8'));
 const reference=base.results.find(r=>r.format==='singles'),panel=base.panel.panel;
 const dex=Dex.mod('megaarena',makeMod(Dex)),builds=buildCatalog(Dex,dex),original=builds.find(p=>p.id==='azumarillmega');
 assert.equal(original.megaAbility,'Huge Power');
 assert.deepEqual(dex.species.get(original.label).baseStats,{hp:100,atk:70,def:110,spa:70,spd:110,spe:60});
 const set={...reference.set,moves:reference.set.moves.map(m=>variant==='knock-off'&&m==='Belly Drum'?'Knock Off':m)};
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
  const utility={bellyDrumUses:0,knockOffUses:0,knockOffRemovals:0};let knock=false;
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format:'singles',turnLimit:150,seed,rng1:rng(76129+i*79),rng2:rng(82771+i*97),onEvent:line=>{
    const [,kind,actor='',details='']=line.split('|');
    const own=/^p1[a-z]?: Azumarill(?:-Mega)?$/i.test(actor);
    if(['turn','switch','drag','cant','move'].includes(kind))knock=false;
    if(kind==='move'&&own&&details==='Belly Drum')utility.bellyDrumUses++;
    if(kind==='move'&&own&&details==='Knock Off'){utility.knockOffUses++;knock=true;}
    if(knock&&kind==='-enditem'&&actor.startsWith('p2')&&/Knock Off/i.test(line))utility.knockOffRemovals++;
   }});
   rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const result={focus:'azumarillmega',format:'singles',variant,set,...summarize(rows),utility:Object.fromEntries(Object.keys(rows[0].utility).map(k=>[k,rows.reduce((s,r)=>s+r.utility[k],0)])),errors,matchups:panel.map(key=>({mega:key,...summarize(rows.filter(r=>r.opponent===key))})),focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 if(variant==='control'){assert.equal(result.wins,reference.wins);assert.equal(result.losses,reference.losses);}
 mkdirSync('out',{recursive:true});writeFileSync('out/azumarill-singles-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 console.log('AZUMARILL_RESULT '+JSON.stringify({variant,wins:result.wins,losses:result.losses,limited:result.limited,transformed:result.transformed,utility:result.utility,rolePerformance:result.rolePerformance}));
});
