import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PNG} from 'pngjs';
import {placeholderPortrait} from '../scripts/trainer-placeholder.mjs';
test('offline trainer portraits are valid, reproducible and distinct',()=>{
 const images=Array.from({length:512},(_,i)=>placeholderPortrait('arena-placeholder-test'+i+'.png',i+1));
 assert.equal(new Set(images.map(b=>b.toString('base64'))).size,images.length);
 const p=PNG.sync.read(images[0]);assert.equal(p.width,80);assert.equal(p.height,80);
 assert.ok(p.data.some((n,i)=>i%4===3&&n===255));
 assert.deepEqual(images[0],placeholderPortrait('arena-placeholder-test0.png',1));
});
