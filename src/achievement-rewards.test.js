import {test} from 'node:test';import assert from 'node:assert/strict';
import {achievements} from './achievements.js';import {achievementReward,achievementRewardSources,achievementTiers} from './achievement-rewards.js';import {freshProgress} from './nuzlocke.js';import {battleFeats} from './battle-feats.js';
test('every feat has a one-time reward and only specific species feats allow species choice',()=>{
 for(const f of battleFeats){const r=achievementReward(f.id);assert.ok(r,f.id);assert.deepEqual(r.team,f.pokemon);}
 assert.deepEqual(achievementReward('feat-horn-to-horn').team,['heracross','pinsir']);
 assert.equal(achievementReward('feat-sibling-rivalry').pokemon,2);
 assert.deepEqual(achievementReward('feat-mega-vs-mega').team,[]);
 assert.equal(achievementReward('feat-mega-vs-mega').megas,1);
});
test('direct clear achievements never duplicate Nuzlocke or Frontier rewards',()=>{
 const rows=achievements(freshProgress(),{rows:{}},{unlocked:{}});
 for(const r of rows.filter(r=>['Regions','Frontier'].includes(r.category)||['clears-1','hard-clear','master-clear'].includes(r.id)))assert.equal(achievementReward(r.id),null,r.id);
 assert.equal(achievementRewardSources(rows).length,0);
 assert.deepEqual(achievementTiers.exceptional,{pokemon:2,megas:1});
});
test('earned legacy achievements are retroactive; locked achievements and duplicate IDs are excluded',()=>{
 const rows=achievements(freshProgress(),{rows:{a:{mode:'challenge',opponentKey:'brock',wins:1}}},{unlocked:{}},{version:1,earned:['feat-eternal-feud']});
 const sources=achievementRewardSources([...rows,...rows]);
 assert.deepEqual(sources.map(s=>s.key),['achievement:trainers-1','achievement:feat-eternal-feud']);
 assert.deepEqual(sources[1].team,['zangoose','seviper']);
});
