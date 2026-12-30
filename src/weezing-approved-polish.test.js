import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
test('approved Kantonian Weezing polish preserves exact native exports and shiny silhouettes',()=>{
 const hashes=["8d056cbf3d44db80818f4499740014ae55fd4b0436fcc75a07b8509b8ad3e2f0","bb66cba3893f83708d3c05318f57a771e283787f1be48d45733e79eaa7d07818","279a8eb7f2e20d63e78071ff58fcf234df1e39110fa610d5b40004edec7d7242","b58be89659e73939cc55044d625d66fead7fcf256da2cc3b7d2bacf6dbc1fb98"];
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