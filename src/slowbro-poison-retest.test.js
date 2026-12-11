import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {requireValidTeam} from './validation.js';
import {simulateBattle,summarize} from './playtest.js';
import {cresseliaSet,createRoomMetrics,summarizeRoom} from './poliwrath-room.js';

// Track actual public battle events, not an assumed poison activation count.
function createPoisonMetrics(dex){
 const totals={toxicUses:0,toxicSpikesUses:0,toxicSpikesPlaced:0,foesPoisoned:0,megaAttacks:0,poisonedTargetHits:0,poisonedTargetCriticalHits:0,unpoisonedTargetHits:0,unpoisonedTargetCriticalHits:0};
 const slots=new Map();let attack=null,crits=new Set();
 const key=actor=>String(actor).split(':')[0],isPoison=p=>['psn','tox'].includes(p?.status);
 function event(line){const [,kind,a='',b='',c='',...rest]=line.split('|'),k=key(a);
 if(['switch','drag','replace'].includes(kind)){slots.set(k,{species:id(b.split(',')[0]),status:c.split(' ').find(x=>['psn','tox','brn','par','slp','frz'].includes(x))||''});attack=null;crits.clear();return;}
 if(['detailschange','-formechange'].includes(kind)){const p=slots.get(k);if(p)p.species=id(b.split(',')[0]);return;}
 if(kind==='-mega'&&k.startsWith('p1')){const p=slots.get(k);if(p&&p.species==='slowbrogalar')p.species='slowbrogalarmega';return;}
 if(kind==='-status'){const p=slots.get(k);if(p)p.status=b;if(k.startsWith('p2')&&['psn','tox'].includes(b))totals.foesPoisoned++;return;}
 if(kind==='-curestatus'){const p=slots.get(k);if(p)p.status='';return;}
 if(kind==='-sidestart'&&a.startsWith('p2')&&id(b.replace(/^move: /,''))==='toxicspikes')totals.toxicSpikesPlaced++;
 if(kind==='move'){attack=null;crits.clear();if(k.startsWith('p1')){const m=dex.moves.get(b);if(m.id==='toxic')totals.toxicUses++;if(m.id==='toxicspikes')totals.toxicSpikesUses++;if(slots.get(k)?.species==='slowbrogalarmega'&&m.category!=='Status'){attack=k;totals.megaAttacks++;}}return;}
 if(kind==='-crit'&&attack&&k.startsWith('p2'))crits.add(k);
 if(kind==='-damage'&&attack&&k.startsWith('p2')&&![c,...rest].some(s=>s.startsWith('[from]'))){const poisoned=isPoison(slots.get(k));totals[poisoned?'poisonedTargetHits':'unpoisonedTargetHits']++;if(crits.has(k)){totals[poisoned?'poisonedTargetCriticalHits':'unpoisonedTargetCriticalHits']++;crits.delete(k);}}
 if(['turn','cant','faint'].includes(kind)){attack=null;crits.clear();}
 }return {totals,event};
}

const focus=process.env.SLOWBRO_POISON_RETEST_FOCUS,variant=process.env.SLOWBRO_POISON_RETEST_VARIANT,format=process.env.SLOWBRO_POISON_RETEST_FORMAT,offset=format==='doubles'?100000:0;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Galarian Slowbro poison-focused retest '+variant,{timeout:300000,skip:!variant},async()=>{
 const ref=JSON.parse(readFileSync('reports/galar-regional/'+focus+'-'+format+'-control.json','utf8'));
 const m=customMegas.find(x=>id(x.name)===focus);assert.ok(m,focus);
 const expected={slowbrogalarmega:{ability:"Merciless",stats:[95,130,120,125,90,30]}}[focus];
 assert.ok(expected);assert.equal(m.ability,expected.ability);assert.deepEqual(Object.values(m.stats),expected.stats);
 const focused=variant.endsWith('-focused'),candidate=variant.split('-')[0];assert.ok(['merciless','regenerator'].includes(candidate));if(candidate==='regenerator')m.ability='Regenerator';
 const ability=m.ability,dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),catalog=format==='doubles'?doublesCatalog(Dex,dex,singles):singles,p=catalog.find(p=>p.id===focus);
 assert.equal(p.megaAbility,ability);assert.equal(dex.species.get(p.label).abilities[0],ability);
 const set=structuredClone(ref.set),pool=poolFor(Dex,dex.species.get(set.species));
 const room=format==='doubles',poison=true,mixed=format==='singles';
 const choose=options=>{const move=options.find(m=>pool.has(id(m))&&dex.moves.get(m).exists);assert.ok(move,options.join('/'));return move;};
 if(focus==='slowbrogalarmega'&&mixed){
  set.nature='Quiet';set.evs={hp:252,atk:124,spa:132};set.ivs={...set.ivs,atk:31,spe:0};
  set.moves=format==='singles'?['Shell Side Arm',choose(['Zen Headbutt','Psychic']),'Slack Off',choose(['Toxic','Flamethrower'])]:['Shell Side Arm',choose(['Zen Headbutt','Psychic']),choose(['Earthquake','Drain Punch','Flamethrower']),'Protect'];
 }
 for(const m of set.moves)assert.ok(pool.has(id(m)),'Natural move unavailable: '+m);
 requireValidTeam(Dex,dex,[set]);
 const slow=(species,item,ability,nature,evs,moves,atk=31)=>({species,item,ability,nature,evs,moves,level:100,ivs:{hp:31,atk,def:31,spa:31,spd:31,spe:0}});
 const partners=()=>[cresseliaSet(),
 slow('Hariyama','Flame Orb','Guts','Brave',{hp:252,atk:252,spd:4},['Fake Out','Close Combat','Facade','Wide Guard']),
 slow('Torkoal','Charcoal','Drought','Quiet',{hp:252,spa:252,spd:4},['Eruption','Heat Wave','Earth Power','Protect'],0),
 slow('Rhyperior','Weakness Policy','Solid Rock','Brave',{hp:252,atk:252,spd:4},['Rock Slide','High Horsepower','Ice Punch','Protect']),
 slow('Amoonguss','Rocky Helmet','Regenerator','Sassy',{hp:252,spd:252,def:4},['Rage Powder','Spore','Pollen Puff','Protect'],0)];
 const toxicSpikes={species:'Toxapex',item:'Black Sludge',ability:'Regenerator',nature:'Bold',evs:{hp:252,def:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Toxic Spikes','Toxic','Recover','Scald'],level:100};
 const poisonPartner=slow('Amoonguss','Rocky Helmet','Regenerator','Sassy',{hp:252,spd:252,def:4},['Rage Powder','Pollen Puff','Sludge Bomb','Toxic'],0);
 const withPoison=t=>{const rest=t.slice(1);const i=rest.findIndex(s=>id(dex.species.get(s.species).baseSpecies)==='toxapex');rest.splice(i<0?0:i,1);return [toxicSpikes,...rest];};
 const roomTeam=()=>{const p=partners();if(poison){p[4]=poisonPartner;p[2]=slow('Toxapex','Black Sludge','Regenerator','Sassy',{hp:252,def:252,spd:4},['Toxic Spikes','Toxic','Recover','Scald'],0);}return p;};
 const focusTeams=ref.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[set,...(room?roomTeam():poison?withPoison(t):t.slice(1))])),opponents=ref.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.ok(focusTeams.every(t=>t.some(q=>q.species==='Toxapex'&&q.moves.includes('Toxic Spikes')&&q.moves.includes('Toxic'))));
 assert.deepEqual(opponents,ref.opponentTeamSets);
 const rows=[],errors=[];
 for(let i=0;i<ref.rows.length;i++){
  const {opponent,lineup,seed}=ref.rows[i],index=ref.panel.indexOf(opponent),moves={},poisonMetrics=createPoisonMetrics(dex);
  assert.ok(index>=0);const metrics=createRoomMetrics(dex,'p1',focus,'cresselia');
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],{...p,set},{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),previewLeads1:format==='singles'?[2]:[1,4],poisonTrial1:focused,onEvent:line=>{poisonMetrics.event(line);metrics.event(line);const [,kind,actor='',detail='']=line.split('|');if(kind==='move'&&actor.startsWith('p1')&&[id(set.species),focus].includes(id(actor.split(': ')[1]||'')))moves[detail]=(moves[detail]||0)+1;}});
   rows.push({...result,scenario:i,opponent,lineup,seed,movesUsed:moves,room:metrics.totals,poison:poisonMetrics.totals});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const movesUsed={};for(const r of rows)for(const [m,n] of Object.entries(r.movesUsed))movesUsed[m]=(movesUsed[m]||0)+n;
 const poisonTotals={};for(const row of rows)for(const [key,value] of Object.entries(row.poison))poisonTotals[key]=(poisonTotals[key]||0)+value;
 const result={focus,format,variant,set,poisonTotals,stats:m.stats,focusTeamSets:focusTeams,opponentTeamSets:opponents,panel:ref.panel,megaTypes:m.types,megaAbility:p.megaAbility,...summarize(rows),roomMetrics:summarizeRoom(rows),movesUsed,errors,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 mkdirSync('out',{recursive:true});writeFileSync('out/'+focus+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 const {rows:_,focusTeamSets:__,opponentTeamSets:___,...summary}=result;console.log('EXPERIMENT_RESULT '+JSON.stringify(summary));
});
