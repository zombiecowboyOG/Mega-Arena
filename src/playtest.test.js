import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,Teams} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog,randomTeam,doublesCatalog} from './builds.js';
import {trainers,makeTrainerTeam} from './trainers.js';
import {validateTeam} from './validation.js';
import {createMetrics,simulateBattle,summarize,runPlaytest} from './playtest.js';
const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);
const focus=catalog.find(p=>p.id==='jolteonmega');
test('all selectable presets and trainer teams pass Arena validation',()=>{
 for(const p of catalog){const errors=validateTeam(Dex,dex,[p.set]);assert.deepEqual(errors,[],p.label+': '+errors.join('; '));}
 for(const trainer of trainers){const team=makeTrainerTeam(Dex,dex,catalog,trainer);assert.deepEqual(validateTeam(Dex,dex,team),[],trainer.name);}
 for(let i=0;i<10;i++){const team=randomTeam(catalog);assert.deepEqual(validateTeam(Dex,dex,Teams.import(Teams.export(team))),[]);}
});
test('validation rejects mismatched stones, second Megas, impossible moves and stats',()=>{
 const set=focus.set;
 assert.match(validateTeam(Dex,dex,[{...set,ability:'Electromorphosis'}]).join(' '),/starting form/);
 assert.match(validateTeam(Dex,dex,[{...set,moves:['Spore']}]).join(' '),/learnset/);
 assert.match(validateTeam(Dex,dex,[{...set,evs:{hp:253,atk:252,spe:252},ivs:{hp:32}}]).join(' '),/510/);
 assert.match(validateTeam(Dex,dex,[{...set,item:'Charizardite X'}]).join(' '),/does not match/);
 assert.match(validateTeam(Dex,dex,[set,catalog.find(p=>p.id==='charizardmegax').set]).join(' '),/Only one Mega/);
 assert.match(validateTeam(Dex,dex,[set,set]).join(' '),/Duplicate species/);
 assert.deepEqual(validateTeam(Dex,dex,[catalog.find(p=>p.id==='golemmega').set]),[]);
});
test('playtest telemetry distinguishes direct move damage from residual damage',()=>{
 const m=createMetrics(focus);
 for(const line of ['|switch|p1a: Jolteon|Jolteon|271/271','|switch|p2a: Blastoise|Blastoise|100/100','|turn|1','|detailschange|p1a: Jolteon|Jolteon-Mega','|move|p1a: Jolteon|Thunderbolt|p2a: Blastoise','|-damage|p2a: Blastoise|50/100','|-damage|p2a: Blastoise|40/100|[from] psn','|-activate|p1a: Jolteon|ability: Electromorphosis','|faint|p1a: Jolteon'])m.event(line);
 assert.ok(m.tracked.transformed);assert.equal(m.tracked.damage,50);assert.equal(m.tracked.activations,1);assert.equal(m.tracked.fainted,true);
 const r=summarize([{...m.tracked,outcome:'win'},{...m.tracked,outcome:'turn-limit'}]);assert.equal(r.winRate,100);assert.equal(r.limited,1);
});
test('headless AI battles complete or stop at turn cap',{timeout:15000},async()=>{
 const a={...focus.set,moves:['Thunderbolt']},b={...catalog.find(p=>p.id==='blastoise').set,moves:['Surf']};
 const result=await simulateBattle(dex,[a],[b],focus,{difficulty:'normal',turnLimit:20});
 assert.ok(['win','loss','draw','turn-limit'].includes(result.outcome));
 assert.ok(result.transformed);
 const batch=await runPlaytest(dex,catalog,{focus,count:2,size:1,difficulty:'easy'});
 assert.equal(batch.summary.games,2);
});

test('doubles metrics attribute spread damage to the tested Mega, not its ally',()=>{
 const m=createMetrics(focus,dex);
 for(const line of ['|switch|p1a: Cyclizar|Cyclizar|100/100','|switch|p1b: Jolteon|Jolteon|100/100','|switch|p2a: Blastoise|Blastoise|100/100','|switch|p2b: Golem|Golem|100/100','|turn|1','|detailschange|p1b: Jolteon|Jolteon-Mega','|move|p1b: Jolteon|Discharge|p2a: Blastoise','|-damage|p2a: Blastoise|50/100','|-damage|p1a: Cyclizar|50/100','|-damage|p2b: Golem|75/100','|move|p1a: Cyclizar|Dragon Claw|p2a: Blastoise','|-damage|p2a: Blastoise|25/100','|-damage|p2b: Golem|60/100|[from] psn','|faint|p1a: Cyclizar','|-activate|p1b: Jolteon|ability: Electromorphosis'])m.event(line);
 assert.equal(m.tracked.transformed,true);assert.equal(m.tracked.damage,75);assert.equal(m.tracked.moves,1);assert.equal(m.tracked.fainted,false);assert.equal(m.tracked.activations,1);
 m.event('|faint|p1b: Jolteon');assert.equal(m.tracked.fainted,true);
});
test('headless doubles playtests support real two-member and full trainer teams',{timeout:15000},async()=>{
 const builds=doublesCatalog(Dex,dex,catalog),mega=builds.find(p=>p.id===focus.id);
 const report=await runPlaytest(dex,builds,{focus:mega,count:2,size:2,difficulty:'easy',format:'doubles'});
 assert.equal(report.format,'doubles');assert.equal(report.summary.games,2);assert.ok(report.rows.every(r=>r.team1.length===2&&r.team2.length===2));
 const trainer=makeTrainerTeam(Dex,dex,builds,trainers.find(t=>t.key==='blue'));
 assert.deepEqual(validateTeam(Dex,dex,trainer),[]);
 await assert.rejects(runPlaytest(dex,builds,{focus:mega,count:1,size:1,format:'doubles'}),/at least two/);
});

test('role telemetry credits direct KOs, damage per attack, boosts and allied healing without crediting residual or partner damage',()=>{
 const m=createMetrics(focus,dex);
 for(const line of ['|switch|p1a: Jolteon|Jolteon|100/100','|switch|p1b: Persian|Persian|60/100','|switch|p2a: Blastoise|Blastoise|100/100','|switch|p2b: Golem|Golem|100/100','|detailschange|p1a: Jolteon|Jolteon-Mega','|turn|1','|move|p1a: Jolteon|Calm Mind|p1a: Jolteon','|-boost|p1a: Jolteon|spa|1','|-boost|p1a: Jolteon|spd|1','|move|p2a: Blastoise|Surf|p1a: Jolteon','|-damage|p1a: Jolteon|70/100','|turn|2','|move|p1a: Jolteon|Discharge|p2a: Blastoise','|-damage|p2a: Blastoise|0 fnt','|faint|p2a: Blastoise','|-damage|p2b: Golem|75/100','|-damage|p1b: Persian|40/100','|move|p1b: Persian|Scratch|p2b: Golem','|-damage|p2b: Golem|0 fnt','|faint|p2b: Golem','|move|p1a: Jolteon|Pollen Puff|p1b: Persian','|-heal|p1b: Persian|70/100','|-heal|p1a: Jolteon|90/100'])m.event(line);
 const r=m.tracked.roleMetrics;assert.equal(r.directKOs,1);assert.equal(r.setupKOs,1);assert.equal(r.damage,125);assert.equal(r.damagingActions,1);assert.equal(r.attackAttempts,2);assert.equal(r.selfBoostStages,2);assert.ok(Math.abs(r.specialTaken-30)<1e-8);assert.equal(r.allyHealing,30);assert.equal(r.healing,20);assert.equal(r.friendlyDamage,20);assert.equal(r.activeTurns,2);
 const s=summarize([{...m.tracked,outcome:'win'},{transformed:true,outcome:'loss',damage:10,turns:1,activations:0}]);assert.equal(s.rolePerformance.samples,1);assert.equal(s.rolePerformance.damagePerAttack,62.5);
});
