import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BATTLE_RESUME_KEY,readBattleResume,makeBattleJournal,matchesBattleResume,battleShinyRoll} from './battle-resume.js';
const storage=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};};
const config={kind:'standard',mode:'challenge',runId:'test',runStep:2,doubles:false,side1:[{species:'Jolteon'}],side2:[{species:'Onix'}]};
test('submitted actions persist before battle writes and replay exactly once without duplication',()=>{
 const s=storage(),j=makeBattleJournal(s,config,null,{rng:()=>.25});
 assert.equal(j.command('p2','team 1'),'team 1');assert.equal(j.command('p1','team 1'),'team 1');assert.equal(j.command('p2','move 2'),'move 2');
 const saved=readBattleResume(s.getItem(BATTLE_RESUME_KEY));assert.deepEqual(saved.config,config);assert.deepEqual(saved.seed,j.seed);assert.ok(matchesBattleResume(saved,'challenge',{id:'test',stage:2}));assert.ok(!matchesBattleResume(saved,'challenge',{id:'test',stage:3}));
 const resumed=makeBattleJournal(s,config,saved);
 assert.equal(resumed.peek('p1'),'team 1');assert.equal(resumed.command('p1','ignored'),'team 1');assert.equal(resumed.command('p2','different'),'team 1');assert.equal(resumed.command('p2','different'),'move 2');assert.equal(resumed.replaying,false);
 assert.deepEqual(readBattleResume(s.getItem(BATTLE_RESUME_KEY)),saved);
 assert.equal(resumed.command('p1','move 1'),'move 1');assert.deepEqual(readBattleResume(s.getItem(BATTLE_RESUME_KEY)).commands.p1,['team 1','move 1']);
 resumed.clear();assert.equal(s.getItem(BATTLE_RESUME_KEY),null);
});
test('four trainer snapshots remember all four decisions; shiny rolls are stable',()=>{
 const s=storage(),sets={p1:[{species:'Jolteon'}],p2:[{species:'Onix'}],p3:[{species:'Pikachu'}],p4:[{species:'Eevee'}]},j=makeBattleJournal(s,{kind:'four',teams:sets,names:{p1:'A',p2:'B',p3:'C',p4:'D'},royal:true});
 for(const side of Object.keys(sets))j.command(side,'team 1');
 const state=readBattleResume(s.getItem(BATTLE_RESUME_KEY));assert.ok(state);assert.deepEqual(Object.values(state.commands),Array(4).fill(['team 1']));assert.equal(battleShinyRoll(j.seed,'jolteon'),battleShinyRoll(state.seed,'jolteon'));
});
