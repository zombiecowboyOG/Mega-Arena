import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createEffectTracker,activeEffects} from './effects.js';
import {hazardSpriteLayers} from './hazard-sprites.js';
const labels=(t,key)=>activeEffects(t.state,key).map(e=>e.label);
test('global and per-side effects track hazard layers, screens, terrain replacement and clearing',()=>{
 const t=createEffectTracker();
 for(const line of ['|turn|1','|-weather|RainDance','|-weather|RainDance|[upkeep]','|-fieldstart|move: Electric Terrain','|-fieldstart|move: Trick Room','|-fieldstart|move: Grassy Terrain','|-sidestart|p2: Computer|move: Spikes','|-sidestart|p2: Computer|Spikes','|-sidestart|p2: Computer|Spikes','|-sidestart|p2: Computer|Spikes','|-sidestart|p1: Player|move: Toxic Spikes','|-sidestart|p1: Player|Reflect'])t.event(line);
 assert.equal(t.state.weather.label,'Rain');assert.equal(t.state.fields.electricterrain,undefined);assert.ok(t.state.fields.grassyterrain);assert.ok(t.state.fields.trickroom);
 assert.equal(t.state.sides.p2.spikes.layers,3);assert.equal(t.state.sides.p1.toxicspikes.layers,1);
 t.event('|-swapsideconditions');assert.equal(t.state.sides.p1.spikes.layers,3);assert.ok(t.state.sides.p2.reflect);
 t.event('|-sideend|p1: Player|Spikes');assert.equal(t.state.sides.p1.spikes,undefined);
 t.event('|-weather|none');t.event('|-fieldend|move: Trick Room');assert.equal(t.state.weather,null);assert.equal(t.state.fields.trickroom,undefined);
 t.reset();assert.deepEqual(t.state.sides,{p1:{},p2:{}});assert.deepEqual(t.state.fields,{});assert.equal(t.state.turn,0);
});
test('boosts track four individual slots, cap stages, copy, swap and clear correctly',()=>{
 const t=createEffectTracker();
 for(const line of ['|switch|p1a: Persian|Persian|100/100','|switch|p1b: Cyclizar|Cyclizar|100/100','|switch|p2a: Golem|Golem|100/100','|switch|p2b: Blastoise|Blastoise|100/100','|-boost|p1a: Persian|atk|2','|-boost|p1a: Persian|atk|5','|-unboost|p1b: Cyclizar|spe|2','|-setboost|p2a: Golem|def|4','|-copyboost|p2b: Blastoise|p2a: Golem|def','|-swapboost|p1a: Persian|p1b: Cyclizar|atk'])t.event(line);
 assert.deepEqual(t.state.positions.p1.boosts,{});
 assert.deepEqual(t.state.positions.p1b.boosts,{spe:-2,atk:6});
 assert.deepEqual(t.state.positions.p2b.boosts,{def:4});
 t.event('|-invertboost|p1b: Cyclizar');assert.deepEqual(t.state.positions.p1b.boosts,{spe:2,atk:-6});
 t.event('|-clearnegativeboost|p1b: Cyclizar');assert.deepEqual(labels(t,'p1b'),['Spe +2']);
 t.event('|-clearallboost');assert.deepEqual(labels(t,'p1b'),[]);assert.deepEqual(labels(t,'p2b'),[]);
});
test('volatile effects persist on Mega changes, clear on switching, and follow Ally Switch',()=>{
 const t=createEffectTracker();
 for(const line of ['|switch|p1a: Persian|Persian|100/100','|switch|p1b: Cyclizar|Cyclizar|100/100','|-start|p1a: Persian|Substitute','|-start|p1a: Persian|confusion','|-boost|p1a: Persian|atk|2','|detailschange|p1a: Persian|Persian-Mega','|-singleturn|p1a: Persian|Protect','|-start|p1b: Cyclizar|perish3','|-start|p1b: Cyclizar|perish2'])t.event(line);
 assert.ok(labels(t,'p1').includes('Atk +2'));assert.ok(labels(t,'p1').includes('Substitute'));assert.ok(labels(t,'p1').includes('Protect'));assert.deepEqual(labels(t,'p1b'),['Perish 2']);
 t.event('|turn|2');assert.ok(!labels(t,'p1').includes('Protect'));assert.ok(labels(t,'p1').includes('Confused'));
 t.event('|swap|p1a: Persian|1|[from] move: Ally Switch');assert.ok(labels(t,'p1b').includes('Atk +2'));assert.deepEqual(labels(t,'p1'),['Perish 2']);
 t.event('|faint|p1b: Persian');t.event('|detailschange|p1: Persian|Persian|[silent]');assert.deepEqual(labels(t,'p1b'),[]);assert.deepEqual(labels(t,'p1'),['Perish 2']);
 t.event('|switch|p1a: Blastoise|Blastoise|100/100');assert.deepEqual(labels(t,'p1'),[]);
});
test('charging, recharge and ordinary volatile effects follow start/end events',()=>{
 const t=createEffectTracker();
 t.event('|switch|p2a: Glimmora|Glimmora|100/100');
 t.event('|-prepare|p2a: Glimmora|Meteor Beam|p1a: Jolteon');assert.deepEqual(labels(t,'p2'),['Charging: Meteor Beam']);
 t.event('|turn|2');assert.deepEqual(labels(t,'p2'),['Charging: Meteor Beam']);
 t.event('|move|p2a: Glimmora|Meteor Beam|p1a: Jolteon');assert.deepEqual(labels(t,'p2'),[]);
 t.event('|-mustrecharge|p2a: Glimmora');assert.deepEqual(labels(t,'p2'),['Recharge']);
 t.event('|cant|p2a: Glimmora|recharge');assert.deepEqual(labels(t,'p2'),[]);
 t.event('|-start|p2a: Glimmora|move: Taunt');assert.deepEqual(labels(t,'p2'),['Taunt']);
 t.event('|-end|p2a: Glimmora|move: Taunt');assert.deepEqual(labels(t,'p2'),[]);
});
test('illusion reveal retains active effects, normal switch resets them',()=>{
 const t=createEffectTracker();t.event('|switch|p2a: Zoroark|Pikachu|100/100');t.event('|-boost|p2a: Zoroark|spa|2');t.event('|replace|p2a: Zoroark|Zoroark|100/100');assert.deepEqual(labels(t,'p2'),['SpA +2']);
 t.event('|switch|p2a: Golem|Golem|100/100');assert.deepEqual(labels(t,'p2'),[]);
});

test('battlefield sprites mirror all hazard layers on the affected side, including Court Change and removal',()=>{
 const t=createEffectTracker(),sprites=side=>hazardSpriteLayers(t.state.sides[side]);
 for(const line of ['|-sidestart|p1: Player|Spikes','|-sidestart|p1: Player|Spikes','|-sidestart|p1: Player|Spikes','|-sidestart|p1: Player|Spikes','|-sidestart|p1: Player|move: Toxic Spikes','|-sidestart|p1: Player|Toxic Spikes','|-sidestart|p1: Player|Toxic Spikes','|-sidestart|p1: Player|Stealth Rock','|-sidestart|p1: Player|Sticky Web','|-sidestart|p1: Player|Reflect','|-sidestart|p2: Computer|Stealth Rock'])t.event(line);
 assert.deepEqual(sprites('p1').map(s=>s.key+':'+s.layer),['stickyweb:1','stealthrock:1','spikes:1','spikes:2','spikes:3','toxicspikes:1','toxicspikes:2']);
 assert.deepEqual(sprites('p2'),[{key:'stealthrock',layer:1}]);
 t.event('|-swapsideconditions');assert.equal(sprites('p2').length,7);
 t.event('|-sideend|p2: Computer|Toxic Spikes');assert.equal(sprites('p2').length,5);assert.ok(!sprites('p2').some(s=>s.key==='toxicspikes'));
 t.event('|-sideend|p2: Computer|Spikes');assert.equal(sprites('p2').length,2);
 t.event('|-sideend|p2: Computer|Sticky Web');t.event('|-sideend|p2: Computer|Stealth Rock');assert.deepEqual(sprites('p2'),[]);
 t.reset();assert.deepEqual(sprites('p1'),[]);assert.deepEqual(sprites('p2'),[]);
});
