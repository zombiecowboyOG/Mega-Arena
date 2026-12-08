import {test} from 'node:test';import assert from 'node:assert/strict';
import {achievements} from './achievements.js';import {achievementReward,achievementRewardSources,legacyAchievementRewardSources} from './achievement-rewards.js';import {freshProgress} from './nuzlocke.js';import {battleFeats} from './battle-feats.js';
test('standalone achievements are completion records only',()=>{
 const rows=achievements(freshProgress(),{rows:{a:{mode:'challenge',opponentKey:'brock',wins:1}}},{unlocked:{}},{version:1,earned:['feat-eternal-feud']});
 for(const f of battleFeats)assert.equal(achievementReward(f.id),null,f.id);
 assert.deepEqual(achievementRewardSources(rows),[]);
 assert.deepEqual(legacyAchievementRewardSources(rows).map(r=>r.key),['achievement:trainers-1','achievement:feat-eternal-feud']);
});
test('collective specialized milestones still show their separate mode reward',()=>{
 assert.equal(achievementReward('specialized-all-monotype-singles-masterball').pokemon,5);
 assert.equal(achievementReward('specialized-all-generation-doubles-pokeball').megas,1);
});
