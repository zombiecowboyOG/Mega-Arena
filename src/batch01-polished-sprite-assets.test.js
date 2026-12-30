import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
const expected = {
  "butterfree-mega.png": "18e88e52387af27f9d91a2dbce49b0ee947a36d869b74b4a7b3118d11bc81f36",
  "butterfree-mega-shiny.png": "488b82a2516105ab32db38b37baec34526d23da04bdaeb9c71690d9ace9052db",
  "butterfree-mega-back.png": "3020eb8fed3b781acdc77becd5e96e4495b004a0882c9519aaea5964fbbd7ac6",
  "butterfree-mega-back-shiny.png": "b4a1eabea0dbaf9d5ef4a4922c6e131232316e468e5c8d2bf02b4a5b5adb1488",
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
// Independently approved normal/shiny pairs may have exact recorded silhouette differences.
const legacyAlphaDifferences = {'butterfree-mega':140,'butterfree-mega-back':171,'fearow-mega':185,'fearow-mega-back':119};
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
    assert.equal(img.width,96);assert.equal(img.height,96);
    const alpha=Buffer.from(img.data.filter((_,i)=>i%4===3));
    assert.ok(alpha.every(v=>v===0||v===255)&&alpha.includes(0)&&alpha.includes(255));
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
