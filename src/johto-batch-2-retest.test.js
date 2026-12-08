import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
import {supportTrialScore} from './arena-ai.js';
const variant=process.env.JOHTO2_RETEST_VARIANT,name=process.env.JOHTO2_RETEST_FOCUS,format=process.env.JOHTO2_RETEST_FORMAT;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('experimental support scoring recognizes Power Split and Reef Growth',()=>{
 const split=Dex.moves.get('Power Split'),protect=Dex.moves.get('Protect'),foe={baseStats:{atk:140,spa:80},ability:'Blaze'};
 assert.ok(supportTrialScore(split,{id:'shucklemega'},foe,{})>100);
 assert.ok(supportTrialScore(split,{id:'shucklemega'},{...foe,powerSplit:true},{})<0);
 assert.ok(supportTrialScore(protect,{id:'corsolamega'},foe,{ability:'Reef Growth',hp:.6,residualBenefit:true})>90);
 assert.ok(supportTrialScore(protect,{id:'corsolamega'},foe,{ability:'Reef Growth',hp:.6,protectLast:true})<0);
});
test('Johto batch 2 matched retest '+name+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const focus=name+'mega',offset=format==='doubles'?100000:0;
 const base=JSON.parse(readFileSync(new URL('../reports/league-v2-'+focus+'-role-v1.json',import.meta.url),'utf8')),reference=base.results.find(r=>r.format===format),panel=base.panel.panel;
 assert.equal(base.sourceCommit,'50df0aa17640a3cd27a9a508bf5b5f90b64caade');
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles),original=builds.find(p=>p.id===focus);
 const set=structuredClone(reference.set),pool=poolFor(Dex,Dex.species.get(set.species));
 const chooseLegal=(names)=>{const n=names.find(n=>pool.has(id(n))&&dex.moves.get(n).exists);assert.ok(n,'No legal move among '+names.join(', '));return n;};
 const partnerSets=[];
 const supportAware=['power-split','power-split-partner','protect-ai','special-bulk'].includes(variant);
 if(name==='shuckle'){
  if(['power-split','power-split-partner'].includes(variant))set.moves=['Power Split','Encore','Helping Hand','Protect'];
  if(variant==='speed-control')set.moves=[chooseLegal(['Rock Tomb','Bulldoze','String Shot']),'Encore','Helping Hand','Protect'];
  if(['offensive-partner','power-split-partner'].includes(variant)){
   const p=builds.find(p=>!p.mega&&id(p.set.species)==='gholdengo');assert.ok(p);
   partnerSets.push({...structuredClone(p.set),ability:'Good as Gold',item:'Life Orb',nature:'Modest',evs:{hp:252,spa:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Make It Rain','Shadow Ball','Nasty Plot','Protect']});
  }
 }
 if(name==='corsola'){
  if(['protect','protect-ai','special-bulk'].includes(variant))set.moves=['Scald','Toxic','Recover','Protect'];
  if(variant==='dual-stab-protect')set.moves=['Scald','Power Gem','Recover','Protect'];
  if(variant==='special-bulk'){set.nature='Calm';set.evs={hp:252,spd:252,def:4};}
 }
 if(name==='delibird'){
  if(['adamant','adamant-lead'].includes(variant))set.nature='Adamant';
  if(variant==='coverage')set.moves=['Present',chooseLegal(['Brick Break','Low Kick','Seed Bomb','Gunk Shot','Drill Peck']),'Ice Shard','U-turn'];
 }
 const regular=name==='hitmontop'&&variant.startsWith('base-');
 if(regular){set.item='Life Orb';set.ability=variant==='base-technician'?'Technician':'Intimidate';}
 const focusTeams=reference.focusTeamSets.map(t=>{
  const rest=t.slice(1);
  for(const p of partnerSets){const i=rest.findIndex(x=>id(x.species)===id(p.species));if(i>=0)rest.splice(i,1);else rest.shift();}
  return requireValidTeam(Dex,dex,[set,...partnerSets,...rest]);
 });
 const opponents=reference.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.deepEqual(opponents,reference.opponentTeamSets);
 if(!partnerSets.length)assert.deepEqual(focusTeams.map(t=>t.slice(1)),reference.focusTeamSets.map(t=>t.slice(1)));
 const p=regular?{...original,id:'hitmontop',label:'Hitmontop',mega:false,megaAbility:null,set}:{...original,set};
 const leads=['forced-mega','base-intimidate','base-technician','forced-lead','adamant-lead'].includes(variant)?[1]:['lead-control','offensive-partner','power-split-partner'].includes(variant)?[1,2]:null;
 const rows=[],errors=[];
 for(let i=0;i<100;i++){
  const index=i%panel.length,round=Math.floor(i/panel.length),lineup=(index+round*3)%focusTeams.length;
  const random=rng(527193+offset+i*1109),seed=Array.from({length:4},()=>Math.floor(random()*65536));
  assert.deepEqual(seed,reference.rows[i].seed);assert.equal(panel[index],reference.rows[i].opponent);assert.equal(lineup,reference.rows[i].lineup);
  const utility={powerSplit:0,helpingHand:0,encore:0,protect:0,rockTomb:0,knockOff:0,present:0,iceShard:0,uTurn:0,coverage:0,recover:0,toxic:0,scald:0,closeCombat:0,tripleAxel:0,fakeOut:0,rapidSpin:0,abilityHealing:0};
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),previewLeads1:leads,supportAware1:supportAware,onEvent:line=>{
    const [,kind,actor='',details='']=line.split('|');
    if(!actor.startsWith('p1')||!id(actor.split(': ')[1]||'').startsWith(name))return;
    if(kind==='move'){const k={'Power Split':'powerSplit','Helping Hand':'helpingHand','Encore':'encore','Protect':'protect','Rock Tomb':'rockTomb','Knock Off':'knockOff','Present':'present','Ice Shard':'iceShard','U-turn':'uTurn','Recover':'recover','Toxic':'toxic','Scald':'scald','Close Combat':'closeCombat','Triple Axel':'tripleAxel','Fake Out':'fakeOut','Rapid Spin':'rapidSpin'}[details];if(k)utility[k]++;if(name==='delibird'&&details===set.moves[1])utility.coverage++;}
    if(kind==='-heal'&&/ability: (Fermentation|Reef Growth)/i.test(line))utility.abilityHealing++;
   }});
   rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const result={focus,format,variant,set,partnerSets,leads,supportAware,regular,...summarize(rows),utility:Object.fromEntries(Object.keys(rows[0].utility).map(k=>[k,rows.reduce((s,r)=>s+r.utility[k],0)])),errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 if(variant==='control'){assert.equal(result.wins,reference.wins);assert.equal(result.losses,reference.losses);assert.equal(result.limited,reference.limited);}
 mkdirSync('out',{recursive:true});writeFileSync('out/'+name+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 console.log('JOHTO2_RETEST '+JSON.stringify({focus,format,variant,wins:result.wins,losses:result.losses,limited:result.limited,set,utility:result.utility,rolePerformance:result.rolePerformance}));
});
