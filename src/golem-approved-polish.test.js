import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
test('approved Golem polish retains all four exact native game exports',()=>{
 const hashes=['c72aa39904b16d44faeb9518fe7906a0a68cc80403f398558010e450ccba5ec3','2fd8ebc477e4e76e3e91f534d403f2337cc9aba2a94eb51049ceab93b4679bd7','563daa851cc2dbf3d29baa92b9b9c4ff337e50e5f9cfd71d189c57137eca420f','09033bb2d8cf8233cc194587dd7145152498a9529579fc27c9314f5cd863934f'];
 for(const back of [false,true])for(const shiny of [false,true]){
  const file='golem-mega'+(back?'-back':'')+(shiny?'-shiny':'')+'.png';
  assert.equal(spriteURL('Golem-Mega',back,{shiny}),'./sprites/'+file);
  assert.equal(spriteNeedsMegaMark('Golem-Mega',back,{shiny}),false);
  const bytes=readFileSync(new URL('../public/sprites/'+file,import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),hashes[Number(back)*2+Number(shiny)]);
  const png=PNG.sync.read(bytes);assert.equal(png.width,96);assert.equal(png.height,96);
  for(let i=3;i<png.data.length;i+=4)assert.ok(png.data[i]===0||png.data[i]===255);
 }
});
