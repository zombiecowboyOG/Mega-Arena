import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
test('approved Hitmonlee polish retains all four exact native game exports',()=>{
 const hashes=["86a7f4836dd27def44a099a003f7e91ea712a115b82a8bd55b30d06e5f059f0c","3f39f0a5e7b84b34d0e8c096fa7f455d77a650b412f0be5d33850c621154b645","2c4a32c08dfe26d9ce6f673ea17431ee3c8353e7812fff1440791a68dde66118","53fa77267ec10cc79b60f798ff7656981106c1ad25a9e87560be98f66b036b37"];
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