import {test} from 'node:test';
import assert from 'node:assert/strict';
import {canonical,checkpointDigest,decideSync,splitCheckpoint,validateHead,MAX_CLOUD_PARTS} from './cloud-save-core.js';
const uid='account-a',head=(revision,digest)=>({revision,digest}),link={uid,revision:3,digest:'original'};
test('first connection never uploads or downloads on its own',()=>{
 assert.equal(decideSync(null,uid,'local',null),'attach');
 assert.equal(decideSync(null,uid,'local',head(1,'cloud')),'attach');
 assert.equal(decideSync(link,'second-account','original',null),'attach');
});
test('fast forward a linked save only if the other copy is unchanged',()=>{
 assert.equal(decideSync(link,uid,'updated',head(3,'original')),'upload');
 assert.equal(decideSync(link,uid,'original',head(4,'updated')),'download');
 assert.equal(decideSync(link,uid,'updated',head(4,'updated')),'equal');
 assert.equal(decideSync(link,uid,'local',head(4,'other')),'conflict');
 assert.equal(decideSync(link,uid,'original',null),'conflict');
 assert.equal(decideSync(link,uid,'local',head(4,'original')),'conflict');
});
test('digest ignores object key order, preserves order of arrays and changed records',async()=>{
 assert.equal(canonical({a:[2,1],b:{x:1}}),canonical({b:{x:1},a:[2,1]}));
 assert.equal(await checkpointDigest({a:1,b:2}),await checkpointDigest({b:2,a:1}));
 assert.notEqual(await checkpointDigest({a:[1,2]}),await checkpointDigest({a:[2,1]}));
});
test('split and join Unicode safely below Firestore document limit',()=>{
 const text='a'.repeat(199999)+'🦋'+'é'.repeat(100000);
 const parts=splitCheckpoint(text);
 assert.equal(parts.join(''),text);
 assert.ok(parts.every(p=>new TextEncoder().encode(p).length<1048576));
 assert.throws(()=>splitCheckpoint('x'.repeat(200000*MAX_CLOUD_PARTS+1)),/limit/);
});
test('reject malformed revision, digest and chunk bounds',()=>{
 const valid={protocol:1,revision:1,digest:'a'.repeat(64),parts:3};
 assert.equal(validateHead(valid),valid);
 for(const patch of [{protocol:2},{revision:0},{parts:0},{parts:17},{digest:'invalid'}])assert.throws(()=>validateHead({...valid,...patch}));
});
