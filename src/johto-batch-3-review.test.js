import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,occupiesMegaSlot} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {complementaryTeam} from './team-modes.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
const name=process.env.JOHTO3_REVIEW_FOCUS,format=process.env.JOHTO3_REVIEW_FORMAT,variant=process.env.JOHTO3_REVIEW_VARIANT;
const restrictedPanel=["mewtwomegax","mewtwomegay","rayquazamega","groudonprimal","kyogreprimal"];
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Final Johto matched and restricted review '+name+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const focus=restrictedPanel.includes(name)?name:name+'mega',offset=format==='doubles'?100000:0;
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles),original=builds.find(p=>p.id===focus);assert.ok(original,focus);
 const restricted=variant.startsWith('restricted-'),regular=variant==='base-boots'||variant==='restricted-base';
 const baseline=['miltank','lugia','hooh'].includes(name)?JSON.parse(readFileSync(new URL('../reports/league-v2-'+focus+'-role-v1.json',import.meta.url),'utf8')):null;
 if(baseline)assert.equal(baseline.sourceCommit,'be3162e2f33a9e26f746fd7bf42e4d49d7f2f704');
 const reference=baseline?.results.find(r=>r.format===format);
 const panel=restricted?restrictedPanel:baseline.panel.panel;
 const set=structuredClone(reference?.set||original.set);
 if(regular){set.item='Heavy-Duty Boots';assert.ok(!occupiesMegaSlot(dex,set));}
 if(name==='miltank'){
  const pool=poolFor(Dex,Dex.species.get(set.species));
  const choose=names=>{const n=names.find(n=>pool.has(id(n))&&dex.moves.get(n).exists);assert.ok(n,names.join(', '));return n;};
  if(variant==='milk-drink')set.moves=['Body Slam','Milk Drink','Helping Hand','Protect'];
  if(variant==='thunder-wave')set.moves=['Body Slam','High Horsepower','Thunder Wave','Protect'];
  if(variant==='support-bulk'){set.nature='Careful';set.evs={hp:252,spd:252,def:4};set.moves=['Body Slam','Milk Drink','Helping Hand','Protect'];}
  if(variant==='healing-support'){set.nature='Careful';set.evs={hp:252,spd:252,def:4};set.moves=['Body Slam','Milk Drink',choose(['Heal Bell','Thunder Wave']),'Protect'];}
 }
 const make=(key,seed)=>requireValidTeam(Dex,dex,complementaryTeam(dex,builds,key,6,rng(seed+offset),format));
 const baseTeams=reference?.focusTeamSets||Array.from({length:10},(_,i)=>make(focus,714339+i*193));
 const focusTeams=baseTeams.map(t=>requireValidTeam(Dex,dex,[set,...t.slice(1)]));
 const opponents=restricted?panel.map((key,i)=>make(key,418927+i*293)):reference.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 if(!restricted)assert.deepEqual(opponents,reference.opponentTeamSets);
 assert.deepEqual(focusTeams.map(t=>t.slice(1)),baseTeams.map(t=>t.slice(1)));
 const p=regular?{...original,id:name,label:set.species,mega:false,megaAbility:null,set}:{...original,set};
 const rows=[],errors=[];
 for(let i=0;i<100;i++){
  const index=i%panel.length,round=Math.floor(i/panel.length),lineup=(index+round*3)%focusTeams.length;
  const random=rng(527193+offset+i*1109),seed=Array.from({length:4},()=>Math.floor(random()*65536));
  if(!restricted){assert.deepEqual(seed,reference.rows[i].seed);assert.equal(panel[index],reference.rows[i].opponent);assert.equal(lineup,reference.rows[i].lineup);}
  const utility={milkDrink:0,helpingHand:0,thunderWave:0,healBell:0,protect:0,calmMind:0,roost:0,recover:0,sacredFire:0,braveBird:0,tailwind:0};
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),onEvent:line=>{
    const [,kind,actor='',details='']=line.split('|');
    if(kind==='move'&&actor.startsWith('p1')&&id(actor.split(': ')[1]||'').startsWith(id(set.species))){const k={'Milk Drink':'milkDrink','Helping Hand':'helpingHand','Thunder Wave':'thunderWave','Heal Bell':'healBell','Protect':'protect','Calm Mind':'calmMind','Roost':'roost','Recover':'recover','Sacred Fire':'sacredFire','Brave Bird':'braveBird','Tailwind':'tailwind'}[details];if(k)utility[k]++;}
   }});
   rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const result={focus,format,variant,set,regular,restricted,panel,...summarize(rows),utility:Object.fromEntries(Object.keys(rows[0].utility).map(k=>[k,rows.reduce((s,r)=>s+r.utility[k],0)])),errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 if(variant==='control'){assert.equal(result.wins,reference.wins);assert.equal(result.losses,reference.losses);assert.equal(result.limited,reference.limited);}
 mkdirSync('out',{recursive:true});writeFileSync('out/'+name+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 console.log('JOHTO3_REVIEW '+JSON.stringify({focus,format,variant,wins:result.wins,losses:result.losses,limited:result.limited,set,utility:result.utility,rolePerformance:result.rolePerformance}));
});
