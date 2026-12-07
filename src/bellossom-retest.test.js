import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
const variant=process.env.BELLOSSOM_RETEST;
const variants=['control','lead-control','volcarona','oricorio','volcarona-puff','oricorio-puff'];
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Bellossom paired doubles retest '+variant,{timeout:300000,skip:!variant},async()=>{
 assert.ok(variants.includes(variant));
 const base=JSON.parse(readFileSync(new URL('../reports/league-v2-bellossommega-role-v1.json',import.meta.url),'utf8'));
 const reference=base.results.find(r=>r.format==='doubles'),panel=base.panel.panel,offset=100000;
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),builds=doublesCatalog(Dex,dex,singles);
 const original=builds.find(p=>p.id==='bellossommega');
 assert.equal(original.megaAbility,'Dancer');
 assert.deepEqual(dex.species.get(original.label).baseStats,{hp:75,atk:70,def:115,spa:120,spd:125,spe:85});
 const set={...reference.set,moves:reference.set.moves.map(m=>variant.endsWith('-puff')&&m==='Quiver Dance'?'Pollen Puff':m)};
 const p={...original,set};
 requireValidTeam(Dex,dex,[set]);
 const partner=variant.startsWith('volcarona')?{species:'Volcarona',ability:'Flame Body',item:'Heavy-Duty Boots',nature:'Timid',evs:{spa:252,spe:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Quiver Dance','Fiery Dance','Rage Powder','Protect'],level:100}:variant.startsWith('oricorio')?{species:'Oricorio',ability:'Dancer',item:'Sitrus Berry',nature:'Timid',evs:{spa:252,spe:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Quiver Dance','Revelation Dance','Hurricane','Protect'],level:100}:null;
 if(partner)requireValidTeam(Dex,dex,[partner]);
 const focusTeams=reference.focusTeamSets.map(t=>{
  const rest=t.slice(1);
  if(partner){
   const existing=rest.findIndex(x=>id(x.species)===id(partner.species));
   if(existing>=0)rest.splice(existing,1);
   else rest.shift();
   rest.unshift(partner);
  }
  return requireValidTeam(Dex,dex,[set,...rest]);
 });
 const opponents=reference.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.equal(focusTeams.length,10);assert.equal(opponents.length,20);
 const rows=[],errors=[];
 for(let i=0;i<100;i++){
  const index=i%panel.length,round=Math.floor(i/panel.length),lineup=(index+round*3)%focusTeams.length;
  const random=rng(527193+offset+i*1109),seed=Array.from({length:4},()=>Math.floor(random()*65536));
  assert.deepEqual(seed,reference.rows[i].seed);assert.equal(panel[index],reference.rows[i].opponent);assert.equal(lineup,reference.rows[i].lineup);
  const leads=[],opponentLeads=[],dance={bellossomCopies:0,partnerCopies:0,partnerQuiverDance:0,partnerAttackDance:0,pollenPuffUses:0};let turn=0;
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format:'doubles',turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),previewLeads1:variant==='control'?null:[1,2],onEvent:line=>{
    const [,kind,actor='',details='']=line.split('|');
    const bell=/^p1[a-z]?: Bellossom(?:-Mega)?$/i.test(actor),ally=/^p1[a-z]?: (Volcarona|Oricorio)$/i.test(actor);
    if(kind==='turn')turn=Number(actor);
    if(!turn&&kind==='switch'){if(actor.startsWith('p1'))leads.push(details.split(',')[0]);if(actor.startsWith('p2'))opponentLeads.push(details.split(',')[0]);}
    if(kind==='move'&&/\[from\] ability: Dancer/i.test(line)){if(bell)dance.bellossomCopies++;if(ally)dance.partnerCopies++;}
    if(kind==='move'&&ally&&details==='Quiver Dance')dance.partnerQuiverDance++;
    if(kind==='move'&&ally&&['Fiery Dance','Revelation Dance'].includes(details))dance.partnerAttackDance++;
    if(kind==='move'&&bell&&details==='Pollen Puff')dance.pollenPuffUses++;
   }});
   rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,leads,opponentLeads,dance});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const result={focus:'bellossommega',format:'doubles',variant,set,partner,forcedLeads:variant!=='control',...summarize(rows),dancePerformance:Object.fromEntries(Object.keys(rows[0].dance).map(k=>[k,rows.reduce((s,r)=>s+r.dance[k],0)])),errors,matchups:panel.map(key=>({mega:key,...summarize(rows.filter(r=>r.opponent===key))})),focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 mkdirSync('out',{recursive:true});writeFileSync('out/bellossom-doubles-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 console.log('BELLOSSOM_RESULT '+JSON.stringify({variant,wins:result.wins,losses:result.losses,limited:result.limited,transformed:result.transformed,dancePerformance:result.dancePerformance,rolePerformance:result.rolePerformance}));
});
