import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog} from './builds.js';
import {emptyStats,loadStats,recordBattle,selectStats,aggregateStats,groupStats,identifyMega,competitiveStats} from './statistics.js';
import {createMetrics} from './playtest.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
const meta={mega:'jolteonmega',format:'singles',mode:'challenge',difficulty:'hard',opponentKey:'blue',opponent:'Blue',size:6};
test('records separate formats, opponent, difficulty, source and selected Mega',()=>{
 let s=emptyStats();
 for(const [m,r] of [[meta,{outcome:'win',transformed:true,damage:150,activations:2,turns:12}],[meta,{outcome:'loss',transformed:false,turns:4}],[meta,{outcome:'forfeit',transformed:true,fainted:true,damage:25,turns:7}],[{...meta,format:'doubles'},{outcome:'win'}],[{...meta,mode:'playtest'},{outcome:'turn-limit',transformed:true,damage:200,turns:150}],[{...meta,difficulty:'easy'},{outcome:'win'}],[{...meta,opponentKey:'red',opponent:'Red'},{outcome:'draw'}]])s=recordBattle(s,m,r);
 const selected=selectStats(s,{mega:'jolteonmega',format:'singles',difficulty:'hard',mode:'challenge',opponentKey:'blue'}),a=aggregateStats(selected);
 assert.equal(selected.length,1);assert.equal(a.battles,3);assert.equal(a.wins,1);assert.equal(a.losses,1);assert.equal(a.forfeits,1);assert.ok(Math.abs(a.winRate-100/3)<1e-9);assert.equal(a.averageDamage,87.5);assert.equal(a.survivalRate,50);assert.equal(a.transformed,2);
 const testStats=aggregateStats(selectStats(s,{mode:'playtest'}));assert.equal(testStats.battles,0);assert.equal(testStats.limited,0);assert.equal(testStats.winRate,null);
 assert.equal(groupStats(selectStats(s,{mode:'challenge'}),'format').length,2);
 assert.deepEqual(loadStats(JSON.stringify(s)),s);
});
test('technical errors, aborted tests and ended spectator sessions do not affect records',()=>{
 let s=emptyStats();
 for(const outcome of ['error','cancelled','incomplete','turn-limit'])assert.equal(recordBattle(s,meta,{outcome}),s);
 assert.equal(recordBattle(s,{...meta,mode:'spectate'},{outcome:'forfeit'}),s);
});
test('selected Mega identification respects stone, variant and Primal or Rayquaza requirements',()=>{
 const catalog=buildCatalog(Dex,dex);
 for(const key of ['jolteonmega','charizardmegax','charizardmegay','groudonprimal','kyogreprimal','rayquazamega']){
  const p=catalog.find(p=>p.id===key);assert.ok(p,key);assert.equal(identifyMega(dex,catalog,[p.set])?.id,key);
 }
 assert.equal(identifyMega(dex,catalog,[{species:'Jolteon',item:'Leftovers',moves:['Thunderbolt']}]),null);
});
test('side two metrics track its own Mega, not its opposing Mega or allied damage',()=>{
 const focus={base:'Jolteon',label:'Jolteon-Mega',megaAbility:'Electromorphosis'};
 const m=createMetrics(focus,dex,'p2');
 for(const line of ['|switch|p1a: Blastoise|Blastoise|100/100','|switch|p1b: Golem|Golem|100/100','|switch|p2a: Persian|Persian|100/100','|switch|p2b: Jolteon|Jolteon|100/100','|turn|1','|detailschange|p2b: Jolteon|Jolteon-Mega','|move|p2b: Jolteon|Discharge|p1a: Blastoise','|-damage|p1a: Blastoise|50/100','|-damage|p1b: Golem|75/100','|-damage|p2a: Persian|50/100','|move|p2a: Persian|Scratch|p1a: Blastoise','|-damage|p1a: Blastoise|25/100','|-activate|p2b: Jolteon|ability: Electromorphosis','|faint|p2a: Persian'])m.event(line);
 assert.equal(m.tracked.transformed,true);assert.equal(m.tracked.damage,75);assert.equal(m.tracked.moves,1);assert.equal(m.tracked.activations,1);assert.equal(m.tracked.fainted,false);
 m.event('|faint|p2b: Jolteon');assert.equal(m.tracked.fainted,true);
});

test('expanded role telemetry excludes historical records from new metric denominators',()=>{
 let s=recordBattle(emptyStats(),meta,{outcome:'win',transformed:true,damage:100});
 s=recordBattle(s,meta,{outcome:'loss',transformed:true,roleMetricsVersion:1,roleMetrics:{directKOs:2,attackAttempts:4,damage:200,multiKOBattles:1}});
 const a=aggregateStats(Object.values(loadStats(JSON.stringify(s)).rows));assert.equal(a.transformed,2);assert.equal(a.rolePerformance.samples,1);assert.equal(a.rolePerformance.averages.directKOs,2);assert.equal(a.rolePerformance.damagePerAttack,50);
});

test('practice, spectator and automated playtests never alter Nuzlocke records',()=>{
 const legacy={version:1,rows:{oldHuman:{...meta,mode:'human',battles:5,wins:4},oldAI:{...meta,mode:'spectate',battles:8,wins:2},oldTest:{...meta,mode:'playtest',battles:100,wins:60},oldChallenge:{...meta,battles:3,wins:2,losses:1}}};
 let s=loadStats(JSON.stringify(legacy));assert.deepEqual(s.rows,{oldChallenge:legacy.rows.oldChallenge});const snapshot=JSON.stringify(s);
 for(const mode of ['human','spectate','practice','playtest'])for(const outcome of ['win','loss','draw','forfeit','error','turn-limit','incomplete'])assert.equal(recordBattle(s,{...meta,mode},{outcome,transformed:true,damage:500}),s);
 assert.equal(JSON.stringify(s),snapshot);
 assert.equal(aggregateStats(selectStats(competitiveStats(s))).battles,3);
 s=recordBattle(s,meta,{outcome:'win',transformed:true,damage:100});
 s=recordBattle(s,{...meta,mode:'playtest'},{outcome:'loss'});
 const active=competitiveStats(s);assert.equal(aggregateStats(selectStats(active)).battles,4);
 assert.equal(s.rows.oldHuman,undefined);assert.equal(s.rows.oldAI,undefined);assert.equal(s.rows.oldTest,undefined);assert.deepEqual(s.rows.oldChallenge,legacy.rows.oldChallenge);assert.deepEqual(loadStats(JSON.stringify(s)),s);
});
