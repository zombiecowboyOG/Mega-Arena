import {test} from 'node:test';import assert from 'node:assert/strict';import {trainers} from './trainers.js';import {trainerSpriteCandidates} from './trainer-sprites.js';import {frontierBrains} from './frontier.js';
import {pwtPool,pwtNewTrainers} from './pwt.js';
import {PNG} from 'pngjs';
import {readFileSync} from 'node:fs';
import {canAISwitch} from './doubles.js';
test('each named trainer and alternate party has a credited sprite mapping',()=>{for(const t of trainers){assert.ok(trainerSpriteCandidates[t.key]?.length,t.key);for(const a of trainerSpriteCandidates[t.key])assert.match(a.file,/^[a-z0-9-]+\.png$/);}assert.equal(trainerSpriteCandidates['hoenn-tate-liza'][0].file,'tateandliza-gen6.png');assert.equal(trainerSpriteCandidates['sinnoh-wake'][0].file,'crasherwake.png');assert.equal(trainerSpriteCandidates.surge[0].file,'ltsurge-lgpe.png');assert.equal(trainerSpriteCandidates['unova-marshall'][0].file,'marshal.png');});

test('every Frontier Brain has a dedicated portrait mapping and only an explicitly labeled last-resort placeholder',()=>{
 for(const brain of frontierBrains){
  const candidates=trainerSpriteCandidates[brain.key];assert.ok(candidates?.length,brain.name);
  const real=candidates.filter(a=>!a.generated),fallbacks=candidates.filter(a=>a.generated);
  assert.ok(real.length,brain.name+' must retain dedicated source art');
  assert.ok(real.every(a=>a.file.startsWith(brain.name.toLowerCase())&&/^[a-z0-9-]+\.png$/.test(a.file)),brain.name);
  assert.equal(fallbacks.length,1,brain.name);
  const fallback=fallbacks[0];
  assert.equal(candidates.at(-1),fallback,'Generated fallback must be last');
  assert.equal(fallback.file,'arena-placeholder-'+brain.key+'.png');
  assert.equal(fallback.artist,'Mega Arena (generated placeholder)');
  assert.match(fallback.sourceLabel,/placeholder.*source portrait unavailable/i);
 }
});

test('all three previously missing Frontier portraits have credited Showdown assets and Platinum archive fallbacks',()=>{for(const [key,file,artist] of [['dahlia','dahlia.png','kyledove'],['darach','darach-caitlin.png','kyledove'],['argenta','argenta.png','Brumirage']]){const [primary,fallback]=trainerSpriteCandidates['frontier-'+key];assert.equal(primary.file,file);assert.equal(primary.artist,artist);assert.match(fallback.url,/^https:\/\/archives\.bulbagarden\.net\/media\/upload\//);assert.match(fallback.sourceLabel,/Bulbagarden Archives/);assert.notEqual(primary.file,fallback.file);}});

test('every named trainer in every mode has a visible locally cached source portrait',()=>{
 const all=[...trainers,...frontierBrains,...pwtPool('masters'),...pwtNewTrainers,{key:'arena-generic',name:'Generic trainer'}];
 const checked=new Map();
 function visible(file){if(!checked.has(file)){let ok=false;try{const p=PNG.sync.read(readFileSync(new URL('../public/trainer-sprites/'+file,import.meta.url)));ok=p.width>0&&p.height>0&&p.width<=512&&p.height<=512&&p.data.some((v,i)=>i%4===3&&v>0);}catch{}checked.set(file,ok);}return checked.get(file);}
 const failures=[];
 for(const t of all){const key=t.portraitKey||t.key;const candidates=trainerSpriteCandidates[key]||(key.startsWith('infinite-')&&t.name.startsWith('Ace of ')?trainerSpriteCandidates['arena-generic']:null);if(!candidates?.some(c=>!c.generated&&visible(c.file)))failures.push(t.name+' ('+key+')');}
 for(const [key,candidates] of Object.entries(trainerSpriteCandidates))if(!candidates.some(c=>!c.generated&&visible(c.file)))failures.push(key);
 assert.deepEqual([...new Set(failures)],[],'All trainer portraits must have visible local source art');
});

test('AI does not attempt voluntary switches during trapped, uncertain or locked move requests',()=>{
 const moves=[{id:'tackle',target:'normal'}];
 assert.equal(canAISwitch({moves}),true);
 assert.equal(canAISwitch({moves,trapped:true}),false);
 assert.equal(canAISwitch({moves,maybeTrapped:true}),false);
 assert.equal(canAISwitch({moves:[{id:'outrage'}]}),false);
});
