import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dailyTasks,currentDaily,recordDailyWin,redeemDailyShiny,validDaily,dailyEligibility,selectDaily,dailyObjectivePool} from './daily-challenges.js';
import {loadShinies} from './shinies.js';
const today=new Date('2026-12-08T12:00:00Z'),tomorrow=new Date('2026-12-09T00:00:00Z');
test('three daily objectives award one credit each; wins only, no double awards, midnight resets tasks not credits',()=>{
 let d=currentDaily(null,today);const tasks=dailyTasks(d.day);assert.equal(tasks.length,3);
 const win={format:tasks[1].format,mode:tasks[2].mode,outcome:'win'};
 assert.deepEqual(recordDailyWin(d,{...win,watch:true},today),d);
 assert.deepEqual(recordDailyWin(d,{...win,outcome:'loss'},today),d);
 for(let i=0;i<10;i++)d=recordDailyWin(d,win,today);
 assert.equal(d.credits,3);assert.deepEqual(d.counts,tasks.map(t=>t.target));assert.ok(validDaily(d));
 assert.deepEqual(currentDaily(d,tomorrow).counts,[0,0,0]);assert.equal(currentDaily(d,tomorrow).credits,3);
 assert.deepEqual(recordDailyWin(currentDaily(d,tomorrow),win,today),currentDaily(d,tomorrow));
});
test('shiny credits can be banked, require an owned base and never duplicate a shiny',()=>{
 const shinies={version:1,unlocked:{},daily:{...currentDaily(null,today),credits:2}};
 const catalog=[{id:'jolteon',mega:false},{id:'jolteonmega',mega:true},{id:'charizard',mega:false}],collection={pokemon:['jolteon']};
 assert.throws(()=>redeemDailyShiny(shinies,catalog,collection,'charizard',today),/owned/);
 assert.throws(()=>redeemDailyShiny(shinies,catalog,collection,'jolteonmega',today),/owned/);
 const next=redeemDailyShiny(shinies,catalog,collection,'jolteon',today);
 assert.equal(next.daily.credits,1);assert.equal(next.unlocked.jolteon,true);
 assert.throws(()=>redeemDailyShiny(next,catalog,collection,'jolteon',today),/owned/);
 assert.deepEqual(JSON.parse(JSON.stringify(loadShinies(JSON.stringify(next)))),next);
});

import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog} from './builds.js';
import {freshCollection} from './collection.js';
import {createDailyBattle} from './daily-battle.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
test('expanded objectives freeze for the day, use eligible owned forms and rotate one of each tier',()=>{
 const catalog=buildCatalog(Dex,dex),e=dailyEligibility(dex,catalog,freshCollection(),['practice','frontier','royale','pwt']);
 let d=currentDaily(null,today,e);assert.equal(d.tasks.length,3);assert.equal(dailyObjectivePool.length,80);
 assert.deepEqual(dailyTasks(d.day,d.tasks).map(t=>t.tier),['Easy','Intermediate','Advanced']);
 assert.deepEqual(currentDaily(d,today,{...e,types:[]}),d);
 assert.equal(dailyTasks(d.day,d.tasks).some(t=>t.mode==='challenge'),false);
 for(let i=0;i<365;i++){const day=new Date(Date.UTC(2027,0,1+i)).toISOString().slice(0,10);for(const t of dailyTasks(day,selectDaily(day,e))){if(t.mode)assert.ok(e.modes.includes(t.mode));if(t.value!==undefined)assert.ok(e[t.metric].includes(t.value));}}
 const legacy=currentDaily(null,today);assert.deepEqual(currentDaily(legacy,today,e),legacy);
 assert.ok(currentDaily(legacy,tomorrow,e).tasks);
 const restored=loadShinies(JSON.stringify({version:1,unlocked:{},daily:d}));assert.deepEqual(restored.daily,d);
 assert.equal(validDaily({...d,tasks:['wins-2','wins-3','hard']}),false);
});
test('daily metric progress is cumulative only for qualifying wins, never spectators or losses',()=>{
 let d={day:'2026-12-08',counts:[0,0,0],credits:0,tasks:['wins-2','status','super-ko']};
 const result={format:'doubles',mode:'practice',outcome:'win',metrics:{statuses:2,superKOs:2}};
 assert.deepEqual(recordDailyWin(d,{...result,outcome:'loss'},today),d);
 assert.deepEqual(recordDailyWin(d,{...result,watch:true},today),d);
 d=recordDailyWin(d,result,today);assert.deepEqual(d.counts,[1,2,2]);assert.equal(d.credits,0);
 d=recordDailyWin(d,result,today);assert.deepEqual(d.counts,[2,3,3]);assert.equal(d.credits,3);
 assert.deepEqual(recordDailyWin(d,result,today),d);
});
test('daily tracker requires actual switches, actual entry and attributable effects',()=>{
 const t=createDailyBattle(dex,[{species:'Jolteon'},{species:'Pikachu'},{species:'Raichu'}],{difficulty:'hard',named:true});
 t.enter('Pikachu');assert.ok(t.summary().types.includes('Electric'));assert.ok(t.summary().underdog);
 assert.deepEqual(t.summary().monotype,['Electric']);assert.deepEqual(t.summary().teamGenerations,[1]);assert.equal(t.summary().teamUse,false);
 t.enter('Jolteon');assert.equal(t.summary().teamUse,true);
 const request={active:[{}],side:{pokemon:[{ident:'p1: Pikachu',active:true},{ident:'p1: Jolteon',active:false}]}};
 t.choice('switch 2',{...request,forceSwitch:[true]});t.event('|switch|p1a: Jolteon|Jolteon|100/100');assert.equal(t.summary().switches,0);
 t.choice('switch 2',request);t.event('|switch|p1a: Jolteon|Jolteon|100/100');assert.equal(t.summary().switches,1);
 t.event('|-weather|RainDance');t.event('|move|p1a: Jolteon|Thunderbolt|p2a: Blastoise');t.event('|-status|p2a: Blastoise|par');
 t.event('|-supereffective|p2a: Blastoise');t.event('|-damage|p2a: Blastoise|0 fnt');t.event('|faint|p2a: Blastoise');
 t.event('|-damage|p2b: Charizard|0 fnt|[from] psn');t.event('|faint|p2b: Charizard');
 assert.equal(t.summary().superKOs,1);assert.equal(t.summary().doubleKO,false);assert.equal(t.summary().statuses,1);assert.deepEqual(t.summary().weather,['rain']);
 t.event('|move|p2a: Blastoise|Toxic|p1a: Jolteon');t.event('|-status|p2a: Blastoise|psn|[from] item: Toxic Orb');assert.equal(t.summary().statuses,1);
 t.event('|-heal|p1a: Jolteon|100/100|[from] item: Leftovers');assert.equal(t.summary().recovery,false);
 t.event('|move|p1a: Jolteon|Recover|p1a: Jolteon');t.event('|-heal|p1a: Jolteon|100/100');assert.equal(t.summary().recovery,true);
 t.event('|move|p1a: Jolteon|Discharge|p2a: Blastoise');for(const p of ['p2a: Blastoise','p2b: Charizard']){t.event('|-supereffective|'+p);t.event('|-damage|'+p+'|0 fnt');t.event('|faint|'+p);}
 assert.equal(t.summary().doubleKO,true);assert.equal(t.summary().superKOs,3);assert.equal(t.summary().hardNoFaint,true);
 t.event('|faint|p1a: Jolteon');assert.equal(t.summary().noFaint,false);assert.equal(t.summary().hardNoFaint,false);
});
test('Mega typing changes invalidate a monotype objective without erasing starting-form eligibility',()=>{
 const t=createDailyBattle(dex,[{species:'Gyarados'},{species:'Pelipper'},{species:'Swanna'}]);
 assert.ok(t.summary().monotype.includes('Flying'));t.enter('Gyarados');t.event('|detailschange|p1a: Gyarados|Gyarados-Mega, L100');
 assert.equal(t.summary().mega,true);assert.equal(t.summary().monotype.includes('Flying'),false);assert.ok(t.summary().monotype.includes('Water'));assert.ok(t.summary().types.includes('Flying'));
});
