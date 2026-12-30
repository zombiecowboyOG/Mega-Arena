import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {parseSpriteCatalog,parseDisplayScales,inspectPixels,alphaDifference,reviewFor,views,snapSpriteSize} from './sprite-lab-data.js';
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

test('cluster audit measures isolated interior pixels and physical-pixel snapping',()=>{
 const pixels=new Uint8ClampedArray(3*3*4);for(let i=0;i<pixels.length;i+=4){pixels[i]=255;pixels[i+3]=255;}
 let a=inspectPixels(pixels,3,3);assert.equal(a.interior,1);assert.equal(a.isolatedRate,0);assert.equal(a.transitionRate,0);
 pixels[16]=0;a=inspectPixels(pixels,3,3);assert.equal(a.isolatedRate,1);assert.equal(a.transitionRate,1);
 assert.deepEqual(snapSpriteSize(108,.8,96,3),{css:96,multiplier:3});
 assert.deepEqual(snapSpriteSize(160,1,96,1),{css:192,multiplier:2});
 assert.deepEqual(snapSpriteSize(160,1,96,1,160),{css:96,multiplier:1});
 assert.equal(snapSpriteSize(160,1,96,1,80),null);
});
