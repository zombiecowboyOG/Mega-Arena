import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
const expected = {
  "butterfree-mega.png": "101b0848e8c0a0c29de7d86cd64c6f043591f88dd91434008346d9b027cc9407",
  "butterfree-mega-shiny.png": "d3b7b9a3e93df6ab5115e7a643ccca8af0408609d4cf4b032a6327776b9700b8",
  "butterfree-mega-back.png": "1448ad852daea7f0717f3d7c1d3cb05e4334feb315ebdd3240fb3764d6d7411e",
  "butterfree-mega-back-shiny.png": "95eca8f37da8d78211b162f9dd4c87627aba4499e5d9c6f5a184fd3a46f59c06",
  "raticate-mega.png": "21df43eb110f76b99813718bc7a2d18eb47707285ba6a1ed094d14a0467f2953",
  "raticate-mega-shiny.png": "fffcdb1ad3327a8c5901f961590d63864029740790655bbeb78245096c95f31b",
  "raticate-mega-back.png": "39a5d17ab35b68f51fba892f4d78c777a7a6bf3174c2f75a9250b0caaecb801d",
  "raticate-mega-back-shiny.png": "37ff4b6b12153c25c5bcf133aaac75ae1a138eee1655bfd6568cb2d17bdffd85",
  "raticate-alola-mega.png": "e011c20009d2341c17c44c7de2912fcedc415b795d63fba051c3b62338bcd10e",
  "raticate-alola-mega-shiny.png": "5dced4ceada39cfc876f9b0d58667e5fdf0b47e3f9112912b1711839c69442f8",
  "raticate-alola-mega-back.png": "517db6af696b7b3506fef54891ad948a3a3afe344be5639c67a77dc7a7d3832d",
  "raticate-alola-mega-back-shiny.png": "ef167975593940edfb62c9ea2914c655c46cb738675f91e7d6e27b0990dce018",
  "fearow-mega.png": "670b881ae9fea5a4cd9f48de2ffb52695c358c276c49f469e24d133f8cba4306",
  "fearow-mega-shiny.png": "e9688e4ccaf93bead3729107a456ecb6e0b6950a03fd439ff73309dc6b6f6cde",
  "fearow-mega-back.png": "b04c7228fb639492ee41a72b3924d2ba568b00c4f57f4420a76b837a2d84f6e6",
  "fearow-mega-back-shiny.png": "ce1b7d73ce1be74c551791c3ad67e7b3e904a3a55cf06b80f03281d9cdce9c8e",
  "arbok-mega.png": "5794dd36e299d5acec72e31ec97117f13e8989ce939519d60a4709eb43d792b8",
  "arbok-mega-shiny.png": "81446f4587cdd1d666cfb9f9a9189d72fb4603bca2b1917b7dfadce3bdac0ba7",
  "arbok-mega-back.png": "d18a97fb1dbe215e06785a46bff447f8785faabb93e607dc7860f784dbc316d9",
  "arbok-mega-back-shiny.png": "85e8dc3e57644122bb04bf3dbab793b179e326f273e66193be53019fdaa1e140"
};
test('approved batch 01 uses exact native polished PNGs in all four views',()=>{
 for(const [species,key] of [['Butterfree-Mega','butterfree-mega'],['Raticate-Mega','raticate-mega'],['Raticate-Alola-Mega','raticate-alola-mega'],['Fearow-Mega','fearow-mega'],['Arbok-Mega','arbok-mega']]){
  for(const back of [false,true]){
   const pair=[];
   for(const shiny of [false,true]){
    const file=key+(back?'-back':'')+(shiny?'-shiny':'')+'.png';
    for(const name of [species,species.toLowerCase().replace(/-/g,''),species+', L100']){
     assert.equal(spriteURL(name,back,{shiny}),'./sprites/'+file);
     assert.equal(spriteNeedsMegaMark(name,back,{shiny}),false);
     assert.equal(spriteNeedsMegaMark(name,back,{shiny,fallback:true}),true);
    }
    const bytes=readFileSync(new URL('../public/sprites/'+file,import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),expected[file]);
    const img=PNG.sync.read(bytes);
    assert.equal(img.width,96);assert.equal(img.height,96);
    const alpha=Buffer.from(img.data.filter((_,i)=>i%4===3));
    assert.ok(alpha.every(v=>v===0||v===255)&&alpha.includes(0)&&alpha.includes(255));
    pair.push({alpha,data:img.data});
   }
   assert.deepEqual(pair[0].alpha,pair[1].alpha);
   assert.notDeepEqual(pair[0].data,pair[1].data);
  }
 }
 assert.notEqual(spriteURL('Raticate-Mega'),spriteURL('Raticate-Alola-Mega'));
});
