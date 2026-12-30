import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
test('approved Hitmonchan polish preserves exact native exports and shiny silhouettes',()=>{
 const hashes=["4cbd1e58fab9406560e44ad88007c77db9455b9abe0d9bd1101b94ee562cedb0","14b980b1c287efd91341f88a06bf7d5ed54ae37127b56cdffc12d088eacbf40a","d9807576966fbeb9c9fba84580689d0d8df4a610d5b09ea9e820fb5aa8a686ac","d9893ff7cceb2c3c616d0a974d00e37c51f93310de46db7edaa8726b02c23e07"];
 for(const back of [false,true]){
  let geometry;
  for(const shiny of [false,true]){
   const file='hitmonchan-mega'+(back?'-back':'')+(shiny?'-shiny':'')+'.png';
   assert.equal(spriteURL('Hitmonchan-Mega',back,{shiny}),'./sprites/'+file);
   assert.equal(spriteNeedsMegaMark('Hitmonchan-Mega',back,{shiny}),false);
   const bytes=readFileSync(new URL('../public/sprites/'+file,import.meta.url));
   assert.equal(createHash('sha256').update(bytes).digest('hex'),hashes[Number(back)*2+Number(shiny)]);
   const png=PNG.sync.read(bytes);assert.equal(png.width,96);assert.equal(png.height,96);
   const alpha=Buffer.from(png.data.filter((_,i)=>i%4===3));
   for(const a of alpha)assert.ok(a===0||a===255);
   if(shiny)assert.deepEqual(alpha,geometry);else geometry=alpha;
  }
 }
});