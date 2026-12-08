import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
const name=process.env.HOENN1_RETEST_FOCUS,format=process.env.HOENN1_RETEST_FORMAT,variant=process.env.HOENN1_RETEST_VARIANT;
const oldStats={hp:60,atk:60,def:60,spa:145,spd:70,spe:100},revisedStats={hp:60,atk:50,def:85,spa:110,spd:85,spe:105};
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Beautifly revised distribution retains HP and +100 BST',()=>{
 assert.equal(revisedStats.hp,oldStats.hp);
 assert.equal(Object.values(revisedStats).reduce((a,b)=>a+b,0),495);
 assert.equal(Object.values(oldStats).reduce((a,b)=>a+b,0),495);
});
test('Hoenn matched retest '+name+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const focus=name+'mega',offset=format==='doubles'?100000:0;
 const baseline=JSON.parse(readFileSync(new URL('../reports/league-v2-'+focus+'-role-v1.json',import.meta.url),'utf8'));
 assert.equal(baseline.sourceCommit,'fcdf39bfda841854dce571eb0eb6878451f514a2');
 const reference=baseline.results.find(r=>r.format===format),panel=baseline.panel.panel;
 const m=customMegas.find(m=>id(m.name)===focus);assert.ok(m);
 if(name==='beautifly'){assert.deepEqual(m.stats,oldStats);if(variant!=='control')m.stats={...revisedStats};}
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles),original=builds.find(p=>p.id===focus);assert.ok(original,focus);
 assert.equal(original.megaAbility,m.ability);assert.deepEqual(dex.species.get(original.label).baseStats,m.stats);
 const set=structuredClone(reference.set),pool=poolFor(Dex,Dex.species.get(set.species));
 const choose=names=>{const n=names.find(n=>pool.has(id(n))&&dex.moves.get(n).exists);assert.ok(n,'No legal move in '+names.join(', '));return n;};
 const change=(moves,nature,evs)=>{set.moves=moves.map(n=>Array.isArray(n)?choose(n):n);if(nature)set.nature=nature;if(evs)set.evs=evs;set.ivs={...set.ivs,atk:set.moves.some(n=>dex.moves.get(n).category==='Physical')?31:0};};
 let lead=null,partner=null;
 if(name==='linoone'&&variant!=='control'){
  const normal=choose(['Return','Body Slam','Headbutt']);
  change([normal,'Shadow Claw','Extreme Speed','Protect']);
  if(variant==='coverage')change([normal,'Shadow Claw',choose(['Stomping Tantrum','Seed Bomb','Dig','Throat Chop']),'Protect']);
  if(variant==='recoil-free-lead')lead=[1,2];
 }
 if(name==='beautifly'&&variant!=='control'){
  if(format==='singles'){
   if(variant==='revised-bulky')change(set.moves,'Modest',{hp:252,spa:252,spd:4});
   if(variant==='revised-fast-bulk')change(set.moves,'Timid',{hp:252,spe:252,spa:4});
   if(variant==='revised-coverage')change(['Quiver Dance','Giga Drain','Bug Buzz',choose(['Air Slash','Air Cutter','Psychic'])],'Timid',{spa:252,spe:252,hp:4});
  }else{
   if(variant==='revised-bulky')change(set.moves,'Modest',{hp:252,spa:252,spd:4});
   if(['revised-setup','revised-redirection'].includes(variant))change(['Quiver Dance','Giga Drain','Bug Buzz','Protect'],'Timid',{hp:252,spe:252,spa:4});
   if(variant==='revised-redirection'){lead=[1,2];partner='amoonguss';}
  }
 }
 if(name==='shiftry'&&variant!=='control'){
  if(variant==='physical')change(['Leaf Blade','Knock Off','Tailwind','Protect'],'Adamant',{atk:252,spe:252,hp:4});
  if(variant==='special')change(['Leaf Storm','Dark Pulse','Tailwind','Protect'],'Modest',{spa:252,spe:252,hp:4});
  if(variant==='mixed-bulk')change(['Leaf Storm','Knock Off','Tailwind','Protect'],'Mild',{hp:252,spa:252,atk:4});
 }
 if(name==='masquerain'&&variant!=='control'){
  if(variant==='tailwind')change(['Tailwind','Bug Buzz','Air Slash','Protect']);
  if(variant==='struggle-bug')change(['Tailwind','Struggle Bug','Air Slash','Protect']);
  if(variant==='bulky-support')change(['Tailwind','Struggle Bug','Air Slash','Protect'],'Modest',{hp:252,spa:252,def:4});
  if(variant==='setup-redirection'){lead=[1,2];partner='amoonguss';}
 }
 requireValidTeam(Dex,dex,[set]);
 const partnerSet={species:'Amoonguss',ability:'Regenerator',item:'Rocky Helmet',nature:'Calm',evs:{hp:252,spd:252,def:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Rage Powder','Spore','Pollen Puff','Protect'],level:100};
 const focusTeams=reference.focusTeamSets.map(t=>{
  if(!partner)return requireValidTeam(Dex,dex,[set,...t.slice(1)]);
  const rest=t.slice(1),index=rest.findIndex(x=>id(x.species)===partner);
  rest.splice(index<0?0:index,1);return requireValidTeam(Dex,dex,[set,partnerSet,...rest]);
 });
 const opponents=reference.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.deepEqual(opponents,reference.opponentTeamSets);
 if(!partner)assert.deepEqual(focusTeams.map(t=>t.slice(1)),reference.focusTeamSets.map(t=>t.slice(1)));
 const p={...original,set},rows=[],errors=[];
 for(let i=0;i<100;i++){
  const index=i%panel.length,round=Math.floor(i/panel.length),lineup=(index+round*3)%focusTeams.length;
  const random=rng(527193+offset+i*1109),seed=Array.from({length:4},()=>Math.floor(random()*65536));
  assert.deepEqual(seed,reference.rows[i].seed);assert.equal(panel[index],reference.rows[i].opponent);assert.equal(lineup,reference.rows[i].lineup);
  const utility={moves:{},drainHeals:0,recoilHits:0,straightaway:0,windMoves:0};
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),previewLeads1:lead,onEvent:line=>{
    const [,kind,actor='',details='']=line.split('|');
    if(!actor.startsWith('p1')||!id(actor.split(': ')[1]||'').startsWith(name))return;
    if(kind==='move'){utility.moves[details]=(utility.moves[details]||0)+1;if(dex.moves.get(details).flags?.wind)utility.windMoves++;}
    if(kind==='-heal'&&line.includes('[from] drain'))utility.drainHeals++;
    if(kind==='-damage'&&line.includes('[from] recoil'))utility.recoilHits++;
    if(kind==='-activate'&&line.includes('Straightaway'))utility.straightaway++;
   }});
   rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const utility={moves:{},drainHeals:0,recoilHits:0,straightaway:0,windMoves:0};
 for(const r of rows){for(const [k,v] of Object.entries(r.utility.moves))utility.moves[k]=(utility.moves[k]||0)+v;for(const k of ['drainHeals','recoilHits','straightaway','windMoves'])utility[k]+=r.utility[k];}
 const result={focus,format,variant,ability:m.ability,megaStats:m.stats,set,lead,partner,panel,...summarize(rows),utility,errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 if(variant==='control'){assert.equal(result.wins,reference.wins);assert.equal(result.losses,reference.losses);assert.equal(result.limited,reference.limited);}
 mkdirSync('out',{recursive:true});writeFileSync('out/'+name+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 console.log('HOENN1_RETEST '+JSON.stringify({focus,format,variant,wins:result.wins,losses:result.losses,limited:result.limited,set,megaStats:result.megaStats,utility,rolePerformance:result.rolePerformance}));
});
