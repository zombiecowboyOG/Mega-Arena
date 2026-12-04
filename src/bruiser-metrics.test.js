import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {validateTeam} from './validation.js';
import {createBruiserMetrics} from './bruiser-metrics.js';
import {trickRoomPair,createRoomMetrics} from './poliwrath-room.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('approved Persian and Golduck format-specific presets remain legal',()=>{
 const s=buildCatalog(Dex,dex),d=doublesCatalog(Dex,dex,s),find=(a,id)=>a.find(p=>p.id===id);
 const persian=find(s,'persianmega'),golduck=find(d,'golduckmega');
 const pool=poolFor(Dex,Dex.species.get('Persian'));
 if(pool.has('playrough'))assert.ok(persian.set.moves.includes('Play Rough'));
 assert.ok(!persian.set.moves.includes('Fake Out'));assert.deepEqual(find(d,'persianmega').set.moves,['Double-Edge','Knock Off','Fake Out','Protect']);
 assert.deepEqual(golduck.set.moves,['Muddy Water','Psychic','Ice Beam','Protect']);
 assert.deepEqual(find(s,'golduckmega').set.moves,['Surf','Psychic','Ice Beam','Calm Mind']);
 for(const p of [persian,golduck,find(d,'persianmega'),find(s,'golduckmega')])assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);
 console.log('APPROVED_PRESETS '+JSON.stringify({persian:persian.set.moves,golduck:golduck.set.moves,expandingForce:poolFor(Dex,Dex.species.get('Golduck')).has('expandingforce')}));
 assert.equal(find(s,'arcaninemega').megaAbility,'Guard Dog');assert.equal(find(s,'poliwrathmega').megaAbility,'Pure Power');
});
test('bruiser telemetry tracks observed boost, priority KO and draining damage',()=>{
 const m=createBruiserMetrics(dex,'arcaninemega');
 for(const l of ['|switch|p1a: Arcanine|Arcanine|100/100','|switch|p2a: Snorlax|Snorlax|100/100','|detailschange|p1a: Arcanine|Arcanine-Mega','|-boost|p1a: Arcanine|atk|1|[from] ability: Guard Dog','|move|p1a: Arcanine|Extreme Speed|p2a: Snorlax','|-damage|p2a: Snorlax|0 fnt'])m.event(l);
 assert.equal(m.totals.attackBoostStages,1);assert.equal(m.totals.guardDogEvents,1);assert.equal(m.totals.extremeSpeedKOs,1);assert.equal(m.totals.physicalDamage,100);
 const p=createBruiserMetrics(dex,'poliwrathmega');
 for(const l of ['|switch|p1a: Poliwrath|Poliwrath|50/100','|switch|p2a: Snorlax|Snorlax|100/100','|detailschange|p1a: Poliwrath|Poliwrath-Mega','|move|p1a: Poliwrath|Drain Punch|p2a: Snorlax','|-damage|p2a: Snorlax|50/100','|-heal|p1a: Poliwrath|75/100|[from] drain'])p.event(l);
 assert.equal(p.totals.drainPunchUses,1);assert.equal(p.totals.physicalDamage,50);assert.equal(p.totals.drainPunchHealing,25);
});

test('approved Arcanine and Poliwrath builds and dedicated Trick Room pair are legal',()=>{
 const s=buildCatalog(Dex,dex),d=doublesCatalog(Dex,dex,s),find=(a,key)=>a.find(p=>p.id===key);
 assert.deepEqual(find(s,'arcaninemega').set.moves,['Flare Blitz','Extreme Speed','Crunch','Morning Sun']);
 assert.deepEqual(find(d,'arcaninemega').set.moves,['Flare Blitz','Extreme Speed','Crunch','Protect']);
 assert.deepEqual(find(s,'poliwrathmega').set.moves,['Drain Punch','Liquidation','Bulk Up','Ice Punch']);
 assert.deepEqual(find(d,'poliwrathmega').set.moves,['Drain Punch','Liquidation','Protect','Encore']);
 const pair=trickRoomPair([find(d,'poliwrathmega').set,find(d,'arcanine').set]);
 assert.equal(pair[0].ivs.spe,0);assert.equal(pair[1].species,'Cresselia');
 assert.deepEqual(validateTeam(Dex,dex,pair),[]);
 for(const p of [find(s,'arcaninemega'),find(d,'arcaninemega'),find(s,'poliwrathmega'),find(d,'poliwrathmega')])assert.deepEqual(validateTeam(Dex,dex,[p.set]),[]);
});
test('Trick Room tracks actual field time and Poliwrath damage',()=>{
 const m=createRoomMetrics(dex);
 for(const l of ['|switch|p1a: Poliwrath|Poliwrath|100/100','|switch|p1b: Cresselia|Cresselia|100/100','|switch|p2a: Snorlax|Snorlax|100/100','|detailschange|p1a: Poliwrath|Poliwrath-Mega','|move|p1b: Cresselia|Trick Room|p1b: Cresselia','|-fieldstart|move: Trick Room|[of] p1b: Cresselia','|turn|2','|move|p1a: Poliwrath|Drain Punch|p2a: Snorlax','|-damage|p2a: Snorlax|0 fnt'])m.event(l);
 assert.equal(m.totals.ownSetterStarts,1);assert.equal(m.totals.activeTurns,1);assert.equal(m.totals.damage,100);assert.equal(m.totals.kos,1);
});
