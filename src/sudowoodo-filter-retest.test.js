import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
import {cresseliaSet,createRoomMetrics,summarizeRoom} from './poliwrath-room.js';
const variant=process.env.SUDOWOODO_FILTER_RETEST;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Sudowoodo matched Filter-style ability retest '+variant,{timeout:300000,skip:!variant},async()=>{
 const variants=['singles-control','singles-filter','doubles-control','doubles-filter'];
 assert.ok(variants.includes(variant));
 const format=variant.startsWith('doubles')?'doubles':'singles',offset=format==='doubles'?100000:0;
 const base=JSON.parse(readFileSync(new URL('../reports/league-v2-sudowoodomega-role-v1.json',import.meta.url),'utf8')),reference=format==='singles'?JSON.parse(readFileSync(new URL('../reports/sudowoodo-retests/sudowoodo-sucker-punch.json',import.meta.url),'utf8')):base.results.find(r=>r.format===format),panel=base.panel.panel;
 const mod=makeMod(Dex),filter=variant.endsWith('-filter');
 if(filter){
  const a=mod.Abilities.petrifiedwood;
  a.desc='Halves damage received from Fire- and Water-type moves. Reduces super-effective damage by 25%.';
  a.shortDesc=a.desc;
  a.onSourceModifyDamage=function(damage,source,target,move){
   if(move.category==='Status')return;
   const elemental=['Fire','Water'].includes(move.type),superEffective=target.getMoveHitData(move).typeMod>0;
   if(elemental||superEffective){
    this.add('-activate',target,'ability: Petrified Wood');
    return this.chainModify((elemental?0.5:1)*(superEffective?0.75:1));
   }
  };
  const ctx={chainModify:n=>n,add(){}};
  for(const [type,typeMod,expected] of [['Fire',0,0.5],['Water',0,0.5],['Ice',1,0.75],['Fighting',1,0.75],['Steel',1,0.75],['Bug',1,0.75],['Normal',0,undefined],['Water',1,0.375],['Ice',-1,undefined]]){
   assert.equal(a.onSourceModifyDamage.call(ctx,100,{}, {getMoveHitData:()=>({typeMod})},{type,category:'Physical'}),expected);
  }
  assert.equal(a.onSourceModifyDamage.call(ctx,100,{}, {getMoveHitData:()=>({typeMod:1})},{type:'Fire',category:'Status'}),undefined);
 }
 const dex=Dex.mod('megaarena',mod),singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles),original=builds.find(p=>p.id==='sudowoodomega');
 assert.equal(original.megaAbility,'Petrified Wood');assert.deepEqual(dex.species.get(original.label).baseStats,{hp:70,atk:130,def:155,spa:30,spd:95,spe:30});
 const set=reference.set;
 requireValidTeam(Dex,dex,[set]);
 const p={...original,set},partner=null;
 const focusTeams=reference.focusTeamSets.map(t=>{
  const rest=t.slice(1);
  if(partner){const existing=rest.findIndex(x=>id(x.species)==='cresselia');if(existing>=0)rest.splice(existing,1);else rest.shift();rest.unshift(partner);}
  return requireValidTeam(Dex,dex,[set,...rest]);
 });
 const opponents=reference.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.deepEqual(opponents,reference.opponentTeamSets);
 if(!partner)assert.deepEqual(focusTeams.map(t=>t.slice(1)),reference.focusTeamSets.map(t=>t.slice(1)));
 const rows=[],errors=[];
 for(let i=0;i<100;i++){
  const index=i%panel.length,round=Math.floor(i/panel.length),lineup=(index+round*3)%focusTeams.length;
  const random=rng(527193+offset+i*1109),seed=Array.from({length:4},()=>Math.floor(random()*65536));
  assert.deepEqual(seed,reference.rows[i].seed);assert.equal(panel[index],reference.rows[i].opponent);assert.equal(lineup,reference.rows[i].lineup);
  const utility={petrifiedWood:0,rockBlastUses:0,stoneEdgeUses:0,suckerPunchUses:0,hornLeechUses:0,stealthRockUses:0};
  const room=format==='doubles'?createRoomMetrics(dex,'p1','sudowoodomega','cresselia'):null;
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),previewLeads1:null,onEvent:line=>{
    room?.event(line);
    const [,kind,actor='',details='']=line.split('|');
    if(!/^p1[a-z]?: Sudowoodo(?:-Mega)?$/i.test(actor))return;
    if(kind==='-activate'&&/Petrified Wood/i.test(details))utility.petrifiedWood++;
    if(kind==='move'){const k={'Rock Blast':'rockBlastUses','Stone Edge':'stoneEdgeUses','Sucker Punch':'suckerPunchUses','Horn Leech':'hornLeechUses','Stealth Rock':'stealthRockUses'}[details];if(k)utility[k]++;}
   }});
   rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility,...(room?{room:room.totals}:{})});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const result={focus:'sudowoodomega',format,variant,set,partner,abilityTypes:['Fire','Water'],superEffectiveDamageMultiplier:filter?0.75:1,...summarize(rows),utility:Object.fromEntries(Object.keys(rows[0].utility).map(k=>[k,rows.reduce((s,r)=>s+r.utility[k],0)])),...(format==='doubles'?{roomPerformance:summarizeRoom(rows)}:{}),errors,matchups:panel.map(key=>({mega:key,...summarize(rows.filter(r=>r.opponent===key))})),focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 if(variant.endsWith('-control')&&variant!=='lead-control'){assert.equal(result.wins,reference.wins);assert.equal(result.losses,reference.losses);}
 mkdirSync('out',{recursive:true});writeFileSync('out/sudowoodo-filter-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 console.log('SUDOWOODO_RESULT '+JSON.stringify({variant,wins:result.wins,losses:result.losses,limited:result.limited,transformed:result.transformed,utility:result.utility,roomPerformance:result.roomPerformance,rolePerformance:result.rolePerformance}));
});
