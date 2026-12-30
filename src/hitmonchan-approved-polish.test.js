import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
test('approved Hitmonchan polish preserves exact native exports and shiny silhouettes',()=>{
 const hashes=["fd9b9d57dc09eb1306fcb4f34eb4d944b3c6dc9d578ed5b99adf55824fd6dd1c","da2f10b884aa8367776b2459adc7a9be583b937716355b01669352f6288601a9","2cc9c990a3d045fb1c349a85bf57696b53f18ebc1a293a813e82b2d5120c35bb","b3fc61a78b0ad36fac21a22d577b80852b375531b065e8ca1d1596bf5cd4f4c6"];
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