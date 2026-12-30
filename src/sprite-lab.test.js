import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {parseSpriteCatalog,parseDisplayScales,inspectPixels,alphaDifference,reviewFor,views} from './sprite-lab-data.js';
import {pokeapiRows} from './pokeapi-sprite-index.js';
import {cachedPokeapiFiles} from './pokeapi-sprite-cache.generated.js';
test('development sprite lab follows exact dedicated registry and base cache',()=>{
 const catalog=parseSpriteCatalog(readFileSync(new URL('./protocol.js',import.meta.url),'utf8'));
 const scales=parseDisplayScales(readFileSync(new URL('./main.js',import.meta.url),'utf8'));
 assert.ok(catalog.length>=37);assert.equal(new Set(catalog.map(r=>r.stem)).size,catalog.length);
 const rows=new Map(pokeapiRows.map(r=>[r[1],r[0]]));const cached=new Set(cachedPokeapiFiles);
 for(const r of catalog){assert.ok(rows.has(r.base),r.base);for(const v of views){assert.ok(existsSync(new URL('../public/sprites/'+r.stem+v.suffix+'.png',import.meta.url)),r.stem+v.suffix);assert.ok(cached.has(rows.get(r.base)+v.suffix+'.png'),r.base+v.suffix);}}
 assert.equal(scales['weezing-galar'],112/96);assert.equal(scales.ariados,.9);
 assert.equal(reviewFor('clawitzer-mega')[0],'urgent');assert.equal(reviewFor('golem-mega')[0],'urgent');
});
test('pixel metrics distinguish alpha, unique foreground colors and bounds',()=>{
 const a=inspectPixels(Uint8ClampedArray.of(255,0,0,255,2,3,4,0,255,0,0,128,0,255,0,255),2,2);
 assert.equal(a.colors,2);assert.equal(a.partialAlpha,1);assert.equal(a.opaque,2);assert.deepEqual(a.bounds,[0,0,2,2]);
 const b=inspectPixels(Uint8ClampedArray.of(0,0,0,255,2,3,4,0,255,0,0,255,0,255,0,255),2,2);
 assert.equal(alphaDifference(a,b),1);assert.equal(alphaDifference(a,null),null);
});
