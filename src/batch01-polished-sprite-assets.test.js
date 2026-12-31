import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
const expected = {
  "butterfree-mega.png": "e3e46f8e59d1cf0fa1b75ca549b29ff9b9b06e91b5131cf99fe9e91520a15d8d",
  "butterfree-mega-shiny.png": "7400544fb7b75e5571fe47512501a2aca76fbfc3edc7099a7563d4fbbff64fd8",
  "butterfree-mega-back.png": "1e297eeb7b6d1f46a3906d4e7cc76ab012dd331b5d8194db3bb5099367213489",
  "butterfree-mega-back-shiny.png": "ad0a78ae3fc693ab7f512a0b2f224e8817471f11baf01310995554d24b129abe",
  "raticate-mega.png": "533c4d7fe0ea07e481fad79955855e1bb86bdb7c3ac23a99968f86d7a5483a5f",
  "raticate-mega-shiny.png": "379e5d018384c58c705d2914a4e014a29196bad7b35478783d6047cb1f02363e",
  "raticate-mega-back.png": "0c5015669bb31e00dabde611ac6938cee758289258f9f94f1c2132a269148dac",
  "raticate-mega-back-shiny.png": "6e47501255bf9eca0a80a8fd720192f8ff8869697fd68adcccb2f736c602f490",
  "raticate-alola-mega.png": "e011c20009d2341c17c44c7de2912fcedc415b795d63fba051c3b62338bcd10e",
  "raticate-alola-mega-shiny.png": "5dced4ceada39cfc876f9b0d58667e5fdf0b47e3f9112912b1711839c69442f8",
  "raticate-alola-mega-back.png": "517db6af696b7b3506fef54891ad948a3a3afe344be5639c67a77dc7a7d3832d",
  "raticate-alola-mega-back-shiny.png": "ef167975593940edfb62c9ea2914c655c46cb738675f91e7d6e27b0990dce018",
  "fearow-mega.png": "6f764a3108c8103763e26eb7139c7e2277507afb4df7a19847d426a3b0ae6712",
  "fearow-mega-shiny.png": "528ed22fe0313c7b5ed2298ea51cbb44a2f8e6b5107559848e008be88be76a8f",
  "fearow-mega-back.png": "defad063dc1dd11f148720324695297814c02f41666bedf636163d2dcb837114",
  "fearow-mega-back-shiny.png": "560bb1651b053efde8dc38456c76da78ee0ba88d0e89ebb2c394b07504d9eb33",
  "arbok-mega.png": "5794dd36e299d5acec72e31ec97117f13e8989ce939519d60a4709eb43d792b8",
  "arbok-mega-shiny.png": "81446f4587cdd1d666cfb9f9a9189d72fb4603bca2b1917b7dfadce3bdac0ba7",
  "arbok-mega-back.png": "d18a97fb1dbe215e06785a46bff447f8785faabb93e607dc7860f784dbc316d9",
  "arbok-mega-back-shiny.png": "85e8dc3e57644122bb04bf3dbab793b179e326f273e66193be53019fdaa1e140"
};
// Exact archived approved legacy assets remain in use until the new remake quartet is approved.
// Only these legacy pairs have different alpha masks; retain the exact known differences.
const legacyAlphaDifferences = {'fearow-mega':185,'fearow-mega-back':119};
test('approved custom batch uses exact native PNGs in all four views',()=>{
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
    const master=key==='butterfree-mega'||key==='raticate-mega';
    assert.equal(img.width,master?1312:96);assert.equal(img.height,master?1199:96);
    const alpha=Buffer.from(img.data.filter((_,i)=>i%4===3));
    assert.ok(alpha.includes(0)&&alpha.includes(255));
    if(!master)assert.ok(alpha.every(v=>v===0||v===255));
    pair.push({alpha,data:img.data});
   }
   const stem=key+(back?'-back':'');
   if(Object.hasOwn(legacyAlphaDifferences,stem)){
    const different=pair[0].alpha.reduce((sum,v,i)=>sum+Number(v!==pair[1].alpha[i]),0);
    assert.equal(different,legacyAlphaDifferences[stem],stem+' exact legacy alpha-difference count');
   }else assert.deepEqual(pair[0].alpha,pair[1].alpha);
   assert.notDeepEqual(pair[0].data,pair[1].data);
  }
 }
 assert.notEqual(spriteURL('Raticate-Mega'),spriteURL('Raticate-Alola-Mega'));
});
