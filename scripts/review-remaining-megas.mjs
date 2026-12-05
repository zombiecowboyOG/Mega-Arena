import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {Dex} from '@pkmn/sim';
import {makeMod} from '../src/roster.js';
import {buildCatalog,doublesCatalog} from '../src/builds.js';
import {simulateBattle,summarize} from '../src/playtest.js';
import {requireValidTeam,validateTeam} from '../src/validation.js';

const baselineRun='47543266470';
const roster=JSON.parse(readFileSync(new URL('../src/official-mega-reference.json',import.meta.url))).rows;
const dex=Dex.mod('megaarena',makeMod(Dex));
const singles=buildCatalog(Dex,dex);
const catalogs={singles,doubles:doublesCatalog(Dex,dex,singles)};
const approved=new Set(['froslassmega','emboarmega','meowsticmmega','dragalgemega','drampamega']);
const candidates={
 latiosmega:[['Draco Meteor','Dragon Pulse'],['Roost','Protect']],
 kyogreprimal:[['Scald','Origin Pulse'],['Calm Mind','Protect']],
 groudonprimal:[['Thunder Wave','Stone Edge'],['Swords Dance','Rock Slide']],
 rayquazamega:[['V-create','Dragon Dance'],['Draco Meteor','Extreme Speed']],
 staraptormega:[['Double-Edge','Quick Attack'],['Double-Edge','Tailwind']],
 lopunnymega:[['High Jump Kick','Close Combat'],['High Jump Kick','Close Combat']],
 garchompmega:[['Outrage','Scale Shot'],['Outrage','Dragon Claw'],['Earthquake','Stomping Tantrum']],
 garchompmegaz:[['Outrage','Dragon Claw'],['Outrage','Dragon Claw'],['Earthquake','Stomping Tantrum']],
 lucariomega:[['Extreme Speed','Bullet Punch'],['Extreme Speed','Bullet Punch']],
 lucariomegaz:[['Focus Blast','Dark Pulse'],['Focus Blast','Aura Sphere']],
 abomasnowmega:[['Earthquake','Earth Power'],['Wood Hammer','Aurora Veil']],
 gallademega:[['Zen Headbutt','Psycho Cut'],['Zen Headbutt','Psycho Cut']],
 heatranmega:[['Flash Cannon','Magma Storm'],['Flash Cannon','Substitute']],
 excadrillmega:[['Rapid Spin','Rock Slide'],['Swords Dance','Rock Slide']],
 audinomega:[['Toxic','Knock Off'],['Wish','Helping Hand']],
 scolipedemega:[['Megahorn','X-Scissor'],['Swords Dance','Rock Slide']],
 scraftymega:[['Poison Jab','Ice Punch'],['Dragon Dance','Protect']],
 eelektrossmega:[['Supercell Slam','Wild Charge'],['Close Combat','Protect']],
 chandeluremega:[['Fire Blast','Flamethrower'],['Energy Ball','Trick Room']],
 golurkmega:[['Stone Edge','Ice Punch'],['Stone Edge','Dynamic Punch']],
 chesnaughtmega:[['Trailblaze','Seed Bomb'],['Trailblaze','Wide Guard']],
 delphoxmega:[['Fire Blast','Flamethrower'],['Nasty Plot','Dazzling Gleam']],
 greninjamega:[['Hydro Pump','Surf'],['Hydro Pump','Scald']],
 pyroarmega:[['Work Up','Will-O-Wisp'],['Dark Pulse','Snarl']],
 floettemega:[['Moonblast','Calm Mind'],['Moonblast','Helping Hand']],
 meowsticfmega:[['Psychic','Psyshock'],['Thunderbolt','Helping Hand']],
 malamarmega:[['Sleep Talk','Psycho Cut'],['Trick Room','Superpower']],
 barbaraclemega:[['Stone Edge','Rock Slide'],['Shell Smash','Protect']],
 hawluchamega:[['Stone Edge','Encore'],['Swords Dance','Tailwind']],
 dianciemega:[['Calm Mind','Protect'],['Earth Power','Trick Room']],
 crabominablemega:[['Close Combat','Drain Punch'],['Close Combat','Drain Punch']],
 golisopodmega:[['Liquidation','Aqua Jet'],['Liquidation','Aqua Jet']],
 falinksmega:[['Iron Head','Poison Jab'],['Rock Slide','Knock Off']],
 scovillainmega:[['Leaf Storm','Giga Drain'],['Leaf Storm','Flamethrower']],
 glimmoramega:[['Spikes','Earth Power'],['Mortal Spin','Sludge Bomb']],
 tatsugiricurlymega:[['Hydro Pump','Dragon Pulse'],['Nasty Plot','Icy Wind']],
 tatsugiridroopymega:[['Hydro Pump','Dragon Pulse'],['Taunt','Protect']],
 tatsugiristretchymega:[['Hydro Pump','Dragon Pulse'],['Taunt','Protect']],
 baxcaliburmega:[['Icicle Crash','Icicle Spear'],['Dragon Dance','Ice Shard']]
};
function rng(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};}
function outcomes(rows){
 const {wins,losses,draws,limited,transformed,rolePerformance}=summarize(rows);
 return {wins,losses,draws,limited,transformed,directKOs:rolePerformance.totals.directKOs};
}
function alternative(dex,base,replacement){
 const [oldMove,newMove]=replacement;
 if(!base.moves.includes(oldMove)||base.moves.includes(newMove)||!dex.moves.get(newMove).exists)return null;
 const set={...base,moves:base.moves.map(move=>move===oldMove?newMove:move)};
 return validateTeam(Dex,dex,[set]).length?null:set;
}
async function play(ref,focus,set,from,to){
 const teams=ref.focusTeamSets.map(team=>requireValidTeam(Dex,dex,[set,...team.slice(1)]));
 const rows=[];
 const offset=ref.format==='doubles'?100000:0;
 for(let i=from;i<to;i++){
  const {seed,lineup}=ref.rows[i];
  const result=await simulateBattle(dex,teams[lineup],ref.opponentTeamSets[i%ref.opponentTeamSets.length],{...focus,set},{
   format:ref.format,difficulty:'hard',turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset)
  });
  assert.ok(['win','loss','draw','turn-limit'].includes(result.outcome));
  rows.push(result);
 }
 return rows;
}
const ids=roster.slice(roster.findIndex(row=>row.id==='latiosmega')).map(row=>row.id);
const [output,workerText='0',totalText='1']=process.argv.slice(2);
const selected=new Set((process.env.MEGA_REVIEW_ONLY||'').split(',').filter(Boolean));
const worker=Number(workerText),total=Number(totalText);
mkdirSync(output,{recursive:true});
for(const [index,id] of ids.entries()){
 if(index%total!==worker||selected.size&&!selected.has(id))continue;
 const path=join(output,id+'.json');
 const finish=result=>{writeFileSync(path,JSON.stringify({id,...result},null,2)+'\n');console.log(id,result.status,result.formats?.map(f=>[f.format,f.decision,f.full?.candidate.wins,f.full?.control.wins]));};
 if(approved.has(id)){finish({status:'previously-approved'});continue;}
 if(!singles.some(p=>p.id===id)){finish({status:'unreleased'});continue;}
 const results=JSON.parse(readFileSync(new URL('../reports/official-baseline-v2/'+baselineRun+'/'+id+'.json',import.meta.url))).results;
 const formats=[];
 for(const [formatIndex,ref] of results.entries()){
  const focus=catalogs[ref.format].find(p=>p.id===id);
  assert.equal(focus.megaAbility,ref.megaAbility);
  assert.deepEqual(dex.species.get(focus.label).baseStats,ref.megaStats);
  const replacements=candidates[id].filter((_,i)=>i===formatIndex||(formatIndex===1&&i===2));
  const candidate=replacements.map(pair=>alternative(dex,focus.set,pair)).find(Boolean);
  if(!candidate){formats.push({format:ref.format,decision:'retain',reason:'Candidate unavailable for current preset',set:focus.set,replacements});continue;}
  const screenCount=40;
  if(process.env.MEGA_REVIEW_DRY_RUN){formats.push({format:ref.format,decision:'check',set:focus.set,candidate});continue;}
  const archivedControl=isDeepStrictEqual(focus.set,ref.set);
  const control=archivedControl?ref.rows.slice(0,screenCount):await play(ref,focus,focus.set,0,screenCount);
  const challenger=await play(ref,focus,candidate,0,screenCount);
  const screen={control:outcomes(control),candidate:outcomes(challenger)};
  const result={format:ref.format,set:focus.set,candidate,archivedControl,screen,decision:'retain'};
  if(screen.candidate.wins>=screen.control.wins+3){
   const controlRest=archivedControl?ref.rows.slice(screenCount):await play(ref,focus,focus.set,screenCount,100);
   const challengerRest=await play(ref,focus,candidate,screenCount,100);
   const heldOut={control:outcomes(controlRest),candidate:outcomes(challengerRest)};
   const full={control:outcomes([...control,...controlRest]),candidate:outcomes([...challenger,...challengerRest])};
   result.heldOut=heldOut;result.full=full;
   if(full.candidate.wins>=full.control.wins+5&&heldOut.candidate.wins>heldOut.control.wins)result.decision='adopt';
  }
  formats.push(result);
 }
 finish({status:'reviewed',formats});
}
