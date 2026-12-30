import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
test('approved Hitmonlee polish retains all four exact native game exports',()=>{
 const hashes=["73e2be91c33322cd4603467068c5cc71b844dbd3f9d43b051657eb4e2c6c51d1","36757119d12f995c298fcd3014b8ef55fc0a474d32a47beb993ae296f038b392","fbd1f0a48c67935bb10df1d3b70a2f0a301d4d190f725d2330b31f3b9c17d500","b74543f58d1308f669d7fbfd60a7ceb76e08cf3f4f6bd4dfd575f637e9e71135"];
 for(const back of [false,true])for(const shiny of [false,true]){
  const file='hitmonlee-mega'+(back?'-back':'')+(shiny?'-shiny':'')+'.png';
  assert.equal(spriteURL('Hitmonlee-Mega',back,{shiny}),'./sprites/'+file);
  assert.equal(spriteNeedsMegaMark('Hitmonlee-Mega',back,{shiny}),false);
  const bytes=readFileSync(new URL('../public/sprites/'+file,import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),hashes[Number(back)*2+Number(shiny)]);
  const png=PNG.sync.read(bytes);assert.equal(png.width,96);assert.equal(png.height,96);
  for(let i=3;i<png.data.length;i+=4)assert.ok(png.data[i]===0||png.data[i]===255);
 }
});