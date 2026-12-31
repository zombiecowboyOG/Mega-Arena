import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
const expected = {
  "butterfree-mega.png": "89d7ac2d68ac7bd06fe0e62ddd08598932061a8a16430ec3b5cbf3439cf185df",
  "butterfree-mega-shiny.png": "55b33e79be32d94b9b61d2465cbfbbc134d690907c7c2266d77f3e216ecc4c67",
  "butterfree-mega-back.png": "a3be0eca7d99e52ce0ba5f14f85925f7e1d9ad49b511920f2f16c5e5dcb16023",
  "butterfree-mega-back-shiny.png": "95a5851814f97086f225ae95c5e2a94a805a34cfde58bf5cde734fa0bc266a07",
  "raticate-mega.png": "21df43eb110f76b99813718bc7a2d18eb47707285ba6a1ed094d14a0467f2953",
  "raticate-mega-shiny.png": "fffcdb1ad3327a8c5901f961590d63864029740790655bbeb78245096c95f31b",
  "raticate-mega-back.png": "39a5d17ab35b68f51fba892f4d78c777a7a6bf3174c2f75a9250b0caaecb801d",
  "raticate-mega-back-shiny.png": "37ff4b6b12153c25c5bcf133aaac75ae1a138eee1655bfd6568cb2d17bdffd85",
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
const legacyAlphaDifferences = {'butterfree-mega-back':232,'fearow-mega':185,'fearow-mega-back':119};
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
    const master=file==='butterfree-mega.png';
    assert.equal(img.width,master?1254:96);assert.equal(img.height,master?1254:96);
    const alpha=Buffer.from(img.data.filter((_,i)=>i%4===3));
    assert.ok(alpha.includes(0)&&alpha.includes(255));
    if(!master)assert.ok(alpha.every(v=>v===0||v===255));
    pair.push({alpha,data:img.data});
   }
   const stem=key+(back?'-back':'');
   if(stem==='butterfree-mega'){
    // Normal front uses the exact original artwork; the 96px legacy shiny remains until approved.
    assert.notEqual(pair[0].alpha.length,pair[1].alpha.length);
   }else if(Object.hasOwn(legacyAlphaDifferences,stem)){
    const different=pair[0].alpha.reduce((sum,v,i)=>sum+Number(v!==pair[1].alpha[i]),0);
    assert.equal(different,legacyAlphaDifferences[stem],stem+' exact legacy alpha-difference count');
   }else assert.deepEqual(pair[0].alpha,pair[1].alpha);
   assert.notDeepEqual(pair[0].data,pair[1].data);
  }
 }
 assert.notEqual(spriteURL('Raticate-Mega'),spriteURL('Raticate-Alola-Mega'));
});
