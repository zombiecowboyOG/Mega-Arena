import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {requireValidTeam} from './validation.js';
import {simulateBattle,summarize} from './playtest.js';
import {cresseliaSet,createRoomMetrics,summarizeRoom} from './poliwrath-room.js';
const focus=process.env.ALOLA2_FINAL_RETEST_FOCUS,variant=process.env.ALOLA2_FINAL_RETEST_VARIANT,format=process.env.ALOLA2_FINAL_RETEST_FORMAT,offset=format==='doubles'?100000:0;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Alola batch 2 final dance retest '+variant,{timeout:300000,skip:!variant},async()=>{
 const ref=JSON.parse(readFileSync('reports/alola-batch-2/'+focus+'-'+format+'-control.json','utf8'));
 const m=customMegas.find(x=>id(x.name)===focus);assert.ok(m,focus);
 const expected={"oricoriomega":{"ability":"Dancer","stats":[75,85,90,128,90,108]},"oricoriopompommega":{"ability":"Dancer","stats":[75,85,90,128,90,108]},"oricoriopaumega":{"ability":"Dancer","stats":[75,85,90,128,90,108]},"oricoriosensumega":{"ability":"Dancer","stats":[75,85,90,128,90,108]},"ribombeemega":{"ability":"Tinted Lens","stats":[60,65,80,125,90,144]}}[focus];
 assert.ok(expected);assert.equal(m.ability,expected.ability);assert.deepEqual(Object.values(m.stats),expected.stats);
 assert.ok(['control','volcarona-offense','lilligant','lilligant-lead','lilligant-aware','lilligant-offense','bellossom-offense'].includes(variant));

 const ability=m.ability,dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),catalog=format==='doubles'?doublesCatalog(Dex,dex,singles):singles,p=catalog.find(p=>p.id===focus);
 assert.equal(p.megaAbility,ability);assert.equal(dex.species.get(p.label).abilities[0],ability);
 const set=structuredClone(ref.set),pool=poolFor(Dex,dex.species.get(set.species));
 const dance=variant!=='control',lead=dance&&variant!=='lilligant',aware=['volcarona-offense','lilligant-aware','lilligant-offense','bellossom-offense'].includes(variant);
 const choose=options=>{const move=options.find(m=>pool.has(id(m))&&dex.moves.get(m).exists);assert.ok(move,options.join('/'));return move;};
 if(variant.endsWith('-offense'))set.moves=['Revelation Dance','Air Slash',choose(['Icy Wind','Tailwind','Roost']),'Protect'];
 if(focus==='ribombeemega'){
  if(variant==='offense')set.moves=['Moonblast','Bug Buzz',choose(['Pollen Puff','Quiver Dance']),'Protect'];
  if(variant.startsWith('support'))set.moves=['Moonblast',choose(['Pollen Puff','Bug Buzz']),choose(['Tailwind','Speed Swap','Sticky Web']),'Protect'];
 }
 for(const m of set.moves)assert.ok(pool.has(id(m)),'Natural move unavailable: '+m);
 requireValidTeam(Dex,dex,[set]);
 const volcarona={species:'Volcarona',ability:'Flame Body',item:'Heavy-Duty Boots',nature:'Timid',evs:{spa:252,spe:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Quiver Dance','Fiery Dance','Rage Powder','Protect'],level:100};
 const lilligant={species:'Lilligant',ability:'Chlorophyll',item:'Focus Sash',nature:'Timid',evs:{spa:252,spe:252,hp:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Quiver Dance','Petal Dance','Sleep Powder','Protect'],level:100};
 const bellossom={species:'Bellossom',ability:'Chlorophyll',item:'Leftovers',nature:'Modest',evs:{hp:252,spa:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Quiver Dance','Petal Dance','Strength Sap','Protect'],level:100};
 const partner=variant.startsWith('lilligant')?lilligant:variant.startsWith('bellossom')?bellossom:volcarona;
 const withPartner=(t,partner)=>{const rest=t.slice(1),i=rest.findIndex(s=>id(dex.species.get(s.species).baseSpecies)===id(partner.species));rest.splice(i<0?0:i,1);return [partner,...rest];};
 const focusTeams=ref.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[set,...(dance?withPartner(t,partner):t.slice(1))])),opponents=ref.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 if(!dance)assert.deepEqual(focusTeams.map(t=>t.slice(1)),ref.focusTeamSets.map(t=>t.slice(1)));
 assert.deepEqual(opponents,ref.opponentTeamSets);
 const rows=[],errors=[];
 for(let i=0;i<ref.rows.length;i++){
  const {opponent,lineup,seed}=ref.rows[i],index=ref.panel.indexOf(opponent),moves={};
  assert.ok(index>=0);const metrics=createRoomMetrics(dex,'p1',focus,'cresselia');const danceMetrics={partnerDanceMoves:0,copiedDanceMoves:0,partnerQuiverDance:0,copiedQuiverDance:0};
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],{...p,set},{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),previewLeads1:lead?[1,2]:null,danceTrial1:aware,onEvent:line=>{metrics.event(line);const [,kind,actor='',detail='',...args]=line.split('|');if(kind==='move'&&actor.startsWith('p1')&&dex.moves.get(detail).flags?.dance){if(id(actor.split(': ')[1]||'')===id(partner.species)){danceMetrics.partnerDanceMoves++;if(id(detail)==='quiverdance')danceMetrics.partnerQuiverDance++;}if(args.some(a=>a.includes('ability: Dancer'))){danceMetrics.copiedDanceMoves++;if(id(detail)==='quiverdance')danceMetrics.copiedQuiverDance++;}}if(kind==='move'&&actor.startsWith('p1')&&[id(set.species),focus].includes(id(actor.split(': ')[1]||'')))moves[detail]=(moves[detail]||0)+1;}});
   rows.push({...result,scenario:i,opponent,lineup,seed,movesUsed:moves,room:metrics.totals,dance:danceMetrics});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const movesUsed={};for(const r of rows)for(const [m,n] of Object.entries(r.movesUsed))movesUsed[m]=(movesUsed[m]||0)+n;
 const danceTotals={};for(const row of rows)for(const [k,v] of Object.entries(row.dance))danceTotals[k]=(danceTotals[k]||0)+v;
 const result={focus,format,variant,set,danceTotals,focusTeamSets:focusTeams,opponentTeamSets:opponents,panel:ref.panel,stats:m.stats,megaTypes:m.types,megaAbility:p.megaAbility,...summarize(rows),roomMetrics:summarizeRoom(rows),movesUsed,errors,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 mkdirSync('out',{recursive:true});writeFileSync('out/'+focus+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 const {rows:_,focusTeamSets:__,opponentTeamSets:___,...summary}=result;console.log('EXPERIMENT_RESULT '+JSON.stringify(summary));
});
