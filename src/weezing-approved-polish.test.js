import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
test('approved Kantonian Weezing polish preserves exact native exports and shiny silhouettes',()=>{
 const hashes=["4931b5e77d2824d47c77cb1060237b43f2a454bc44c1f74c3b88f1b60fb3016f","7e084bee446bafe9516b9fb3afe17054b3f5669469f4be533821cb47aae2b971","fd897fdd4a9ababea2958661378100ab23509e714a50746d518c3f474ecf73dc","0e6f1e2bc30ceec46346358ce5ba548df973b6c74c6e0177c04423321f314a6c"];
 for(const back of [false,true]){
  let geometry;
  for(const shiny of [false,true]){
   const file='weezing-mega'+(back?'-back':'')+(shiny?'-shiny':'')+'.png';
   assert.equal(spriteURL('Weezing-Mega',back,{shiny}),'./sprites/'+file);
   assert.equal(spriteNeedsMegaMark('Weezing-Mega',back,{shiny}),false);
   const bytes=readFileSync(new URL('../public/sprites/'+file,import.meta.url));
   assert.equal(createHash('sha256').update(bytes).digest('hex'),hashes[Number(back)*2+Number(shiny)]);
   const png=PNG.sync.read(bytes);assert.equal(png.width,96);assert.equal(png.height,96);
   const alpha=Buffer.from(png.data.filter((_,i)=>i%4===3));
   for(const a of alpha)assert.ok(a===0||a===255);
   if(shiny)assert.deepEqual(alpha,geometry);else geometry=alpha;
  }
 }
});