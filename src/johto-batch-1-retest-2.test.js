import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
import {counterattackScore,dynamicAttack,abilityFactor} from './arena-ai.js';
import {cresseliaSet,createRoomMetrics,summarizeRoom} from './poliwrath-room.js';
const variant=process.env.JOHTO_RETEST_2_VARIANT,name=process.env.JOHTO_RETEST_2_FOCUS,format=process.env.JOHTO_RETEST_2_FORMAT;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Wobbuffet prediction uses public categories and avoids immunities',()=>{
 const form={id:'wobbuffetmega',baseStats:{hp:190}},foe={types:['Normal'],baseStats:{hp:90,atk:110,spa:65},hp:1,moves:[],lastMoveCategory:'Physical'};
 const ctx={hp:.9,incoming:.3};
 assert.ok(counterattackScore(Dex,Dex.moves.get('Counter'),form,foe,ctx)>counterattackScore(Dex,Dex.moves.get('Mirror Coat'),form,foe,ctx));
 assert.ok(counterattackScore(Dex,Dex.moves.get('Counter'),form,{...foe,types:['Ghost']},ctx)<0);
});
test('Johto second matched retest '+name+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const focus=name+'mega',offset=format==='doubles'?100000:0;
 const base=JSON.parse(readFileSync(new URL('../reports/league-v2-'+focus+'-role-v1.json',import.meta.url),'utf8')),reference=base.results.find(r=>r.format===format),panel=base.panel.panel;
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles),original=builds.find(p=>p.id===focus);
 const set=structuredClone(reference.set);
 const pool=poolFor(Dex,Dex.species.get(set.species));
 const legalBodyPress=pool.has('bodypress');
 if(name==='unown'&&['speed','speed-lead'].includes(variant)){set.nature='Timid';set.evs={spa:252,spe:252,hp:4};}
 if(name==='wobbuffet'&&variant==='special-nature')set.nature='Calm';
 if(name==='wobbuffet'&&variant==='mixed-hp'){set.evs={hp:252,def:128,spd:128};}
 if(name==='sunflora'&&variant==='drought-coverage')set.moves=set.moves.map(m=>m==='Sunny Day'?'Earth Power':m);
 if(name==='qwilfish'&&variant==='defense-offense'){
  // No unapproved move additions: use a legal offensive alternative if necessary.
  set.moves=set.moves.map(m=>m==='Icy Wind'?(legalBodyPress?'Body Press':pool.has('Thunder Wave'.toLowerCase().replace(' ',''))?'Thunder Wave':'Haze'):m);
  if(legalBodyPress){set.nature='Impish';set.evs={hp:252,def:252,atk:4};}
 }
 if(name==='qwilfish'&&variant==='swords-dance')set.moves=set.moves.map(m=>m==='Icy Wind'?'Swords Dance':m);
 if(name==='forretress'&&variant==='base-form')set.item='Leftovers';
 const partnerSets=[];
 const pick=(species,ability)=>{const p=builds.find(p=>!p.mega&&id(p.set.species)===id(species));assert.ok(p,species);return {...structuredClone(p.set),...(ability?{ability}:{})};};
 if(['drought-ai','drought-coverage'].includes(variant))partnerSets.push({...pick('Torkoal','Drought'),nature:'Quiet',evs:{hp:252,spa:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:0},moves:['Heat Wave','Earth Power','Helping Hand','Protect']});
 if(variant==='sun-room-ai'){partnerSets.push(cresseliaSet());partnerSets.push({...pick('Torkoal','Drought'),nature:'Quiet',evs:{hp:252,spa:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:0},moves:['Heat Wave','Earth Power','Helping Hand','Protect']});}
 if(variant==='redirection')partnerSets.push({...pick('Indeedee-F','Psychic Surge'),nature:'Bold',evs:{hp:252,def:252,spd:4},moves:['Follow Me','Helping Hand','Psychic','Protect']});
 if(variant==='trick-room')partnerSets.push(cresseliaSet());
 if(name==='unown'&&variant==='trick-room'){set.nature='Quiet';set.ivs={hp:31,atk:0,def:31,spa:31,spd:31,spe:0};}
 // Remove any duplicates and replace only as many teammates as the trial requires.
 const focusTeams=reference.focusTeamSets.map(t=>{
  const rest=t.slice(1);for(const p of partnerSets){const i=rest.findIndex(x=>id(x.species)===id(p.species));if(i>=0)rest.splice(i,1);else rest.shift();}
  return requireValidTeam(Dex,dex,[set,...partnerSets,...rest]);
 });
 const opponents=reference.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.deepEqual(opponents,reference.opponentTeamSets);
 if(!partnerSets.length)assert.deepEqual(focusTeams.map(t=>t.slice(1)),reference.focusTeamSets.map(t=>t.slice(1)));
 const p=variant==='base-form'?{...original,id:'forretress',label:'Forretress',mega:false,megaAbility:null,set}:{...original,set};
 const rows=[],errors=[];
 const leads=['forced-mega','base-form'].includes(variant)?[1]:['lead-ai','drought-ai','drought-coverage','sun-room-ai','speed-lead'].includes(variant)?[1,2]:null;
 for(let i=0;i<100;i++){
  const index=i%panel.length,round=Math.floor(i/panel.length),lineup=(index+round*3)%focusTeams.length;
  const random=rng(527193+offset+i*1109),seed=Array.from({length:4},()=>Math.floor(random()*65536));
  assert.deepEqual(seed,reference.rows[i].seed);assert.equal(panel[index],reference.rows[i].opponent);assert.equal(lineup,reference.rows[i].lineup);
  const utility={counter:0,mirrorCoat:0,destinyBond:0,encore:0,bodyPress:0,swordsDance:0,weatherBall:0,sunnyDay:0,hiddenPower:0,inflatable:0,sunStarts:0};
  const room=format==='doubles'?createRoomMetrics(dex,'p1',focus,'cresselia'):null;
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),previewLeads1:leads,counterAware1:name==='wobbuffet',dynamicAware1:name!=='wobbuffet',onEvent:line=>{
    room?.event(line);
    const [,kind,actor='',details='']=line.split('|');
    if(kind==='-weather'&&actor==='SunnyDay'&&!line.includes('[upkeep]'))utility.sunStarts++;
    if(!actor.startsWith('p1')||!id(actor.split(': ')[1]||'').startsWith(name))return;
    if(kind==='move'){const k={'Counter':'counter','Mirror Coat':'mirrorCoat','Destiny Bond':'destinyBond','Encore':'encore','Body Press':'bodyPress','Swords Dance':'swordsDance','Weather Ball':'weatherBall','Sunny Day':'sunnyDay','Hidden Power':'hiddenPower'}[details];if(k)utility[k]++;}
    if(kind==='-activate'&&/Inflatable/i.test(details))utility.inflatable++;
   }});
   rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility,...(room?{room:room.totals}:{})});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const result={focus,format,variant,set,partnerSets,legalBodyPress,leads,...summarize(rows),utility:Object.fromEntries(Object.keys(rows[0].utility).map(k=>[k,rows.reduce((s,r)=>s+r.utility[k],0)])),...(format==='doubles'?{roomPerformance:summarizeRoom(rows)}:{}),errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 if(name==='wobbuffet'&&variant==='counter-ai'){const prior=JSON.parse(readFileSync(new URL('../reports/johto-batch-1-retests/wobbuffet-'+format+'-counter-ai.json',import.meta.url),'utf8'));assert.equal(result.wins,prior.wins);assert.equal(result.losses,prior.losses);}
 mkdirSync('out',{recursive:true});writeFileSync('out/'+name+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 console.log('JOHTO_RETEST '+JSON.stringify({focus,format,variant,wins:result.wins,losses:result.losses,limited:result.limited,legalBodyPress,set,utility:result.utility,rolePerformance:result.rolePerformance,roomPerformance:result.roomPerformance}));
});

test('dynamic scoring matches weather and Collective Mind mechanics',()=>{
 const ball=Dex.moves.get('Weather Ball'),hp=Dex.moves.get('Hidden Power');
 const ctx={dynamicAware:true,ability:'Solar Power',weather:'sunnyday'};
 assert.equal(dynamicAttack(Dex,ball,{types:['Steel']},ctx).type,'Fire');
 assert.equal(dynamicAttack(Dex,ball,{types:['Steel']},ctx).basePower,100);
 assert.equal(dynamicAttack(Dex,ball,{types:['Steel']},{...ctx,dynamicAware:false}),ball);
 const transformed=dynamicAttack(Dex,hp,{types:['Dark']},{dynamicAware:true,ability:'Collective Mind'});
 assert.equal(transformed.type,'Fighting');assert.equal(transformed.basePower,100);
 const m={...ball,type:'Grass',category:'Special',basePower:100};
 assert.equal(abilityFactor(m,{types:['Grass']},{hp:1,types:['Water']},ctx),1.5);
});
