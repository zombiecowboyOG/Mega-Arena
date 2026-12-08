import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dailyTasks,currentDaily,recordDailyWin,redeemDailyShiny,validDaily} from './daily-challenges.js';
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
