import {test} from 'node:test';import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {createFieldTracker} from './field.js';
import {battleFeats,emptyFeats,loadFeats,earnFeats,validFeats,createBattleFeatTracker} from './battle-feats.js';
const dex=Dex.mod('megaarena',makeMod(Dex));
function harness(doubles=false,enabled=true){const f=createFieldTracker(dex),t=createBattleFeatTracker(dex,{doubles,enabled});const earned=[];return {earned,send(line,weather=''){earned.push(...t.event(line,f.state,weather));f.event(line);}};}
function sendAll(h,lines,weather=''){for(const l of lines)h.send(l,weather);}
test('Heracross versus Pinsir requires a direct player knockout, including Mega forms',()=>{
 const h=harness();sendAll(h,['|switch|p1a: Horn|Heracross-Mega|200/200','|switch|p2a: Pincer|Pinsir-Mega|100/100','|move|p1a: Horn|Rock Slide|p2a: Pincer','|-damage|p2a: Pincer|0 fnt','|faint|p2a: Pincer']);
 assert.ok(h.earned.includes('feat-horn-to-horn'));assert.ok(h.earned.includes('feat-mega-vs-mega'));assert.ok(!h.earned.includes('feat-pincer-victory'));
});
test('no rivalry credit for residual damage, opponent attacks, or spectator mode',()=>{
 for(const enabled of [true,false]){
  const h=harness(false,enabled);sendAll(h,['|switch|p1a: Horn|Heracross|200/200','|switch|p2a: Pincer|Pinsir|100/100','|move|p1a: Horn|Rock Slide|p2a: Pincer','|-damage|p2a: Pincer|1/100','|-damage|p2a: Pincer|0 fnt|[from] psn','|faint|p2a: Pincer']);assert.deepEqual(h.earned,[]);
 }
 const h=harness(false,false);sendAll(h,['|switch|p1a: Horn|Heracross|200/200','|switch|p2a: Pincer|Pinsir|100/100','|move|p1a: Horn|Rock Slide|p2a: Pincer','|-damage|p2a: Pincer|0 fnt','|faint|p2a: Pincer']);assert.deepEqual(h.earned,[]);
});
test('Plusle and Minun must both be alive and active, not merely on the team',()=>{
 for(const fainted of [false,true]){
  const h=harness(true);sendAll(h,['|switch|p1a: Plusle|Plusle|200/200','|switch|p1b: Minun|Minun|200/200','|switch|p2a: Foe|Blastoise|100/100']);
  if(fainted)sendAll(h,['|-damage|p1b: Minun|0 fnt','|faint|p1b: Minun']);
  sendAll(h,['|move|p1a: Plusle|Thunderbolt|p2a: Foe','|-damage|p2a: Foe|0 fnt','|faint|p2a: Foe']);assert.equal(h.earned.includes('feat-positive-negative'),!fainted);
 }
});
test('spread double knockout, one HP and three direct KOs are independently recorded',()=>{
 const h=harness(true);sendAll(h,['|switch|p1a: Bird|Pelipper|1/200','|switch|p1b: Dragon|Kingdra|200/200','|switch|p2a: Foe1|Blastoise|100/100','|switch|p2b: Foe2|Charizard|100/100','|move|p1a: Bird|Surf|p2a: Foe1','|-damage|p2a: Foe1|0 fnt','|-damage|p2b: Foe2|0 fnt','|faint|p2a: Foe1','|faint|p2b: Foe2'],'raindance');
 for(const id of ['feat-rain-dance','feat-two-for-one','feat-last-hp'])assert.ok(h.earned.includes(id),id);
 sendAll(h,['|switch|p2a: Foe3|Golem|100/100','|move|p1a: Bird|Surf|p2a: Foe3','|-damage|p2a: Foe3|0 fnt','|faint|p2a: Foe3']);assert.ok(h.earned.includes('feat-hat-trick'));
});
test('feat storage is bounded, idempotent and filters invalid identifiers',()=>{
 assert.equal(battleFeats.length,25);const a=earnFeats(emptyFeats(),['feat-horn-to-horn','feat-positive-negative','invalid']);assert.ok(validFeats(a));assert.deepEqual(loadFeats(JSON.stringify(a)),a);assert.equal(earnFeats(a,a.earned),a);assert.equal(validFeats({version:1,earned:['invalid']}),false);
});
