import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
const expected = {
  "arbok-mega-back-shiny.png": "8400073d6c232f6245b9ccf8d6b0f0587f4f25bab09258f52dc1652268bf5d26",
  "arbok-mega-back.png": "8cd6638c702e28cf2fecf708b3f762576835bfe81a8be8a725473939c092d6be",
  "arbok-mega-shiny.png": "bf56d19169410f49cce51b652904c28b2a1740fd03d969061c9bef6efade25ff",
  "arbok-mega.png": "f47f7d4f220564cc5f109fe4b48a9855d062dc6c0f8cd7f41dc8c99f8288a415",
  "butterfree-mega-back-shiny.png": "86abb1ab1a5ad53acd6dfbb11e5a60adf25b265c00ca3b5a086fb71569ea47b1",
  "butterfree-mega-back.png": "71606acd30ad254d92066b8417a6d0288b174da2436d0ea3768fdaba0e5a0c47",
  "butterfree-mega-shiny.png": "c87426703def6f40f1509c5f3ffb5b706e226851ebaf1bad7c5b5d2a78fa039a",
  "butterfree-mega.png": "17430c88ce77c5f47d5fabddab89becc3c9da64695f76b2657e9ea77527316e6",
  "fearow-mega-back-shiny.png": "2b3829e394e58e9b35053a66c7c2e1bebd96057ee4c847fffc5327ebfcb40dc1",
  "fearow-mega-back.png": "89e7097fabf84e9195a2a38c8efa902be63f3b50e55e0f154af469c7970a4999",
  "fearow-mega-shiny.png": "ec9bcbba9d54c21be448e3a9ab1b497884ac9fb1158c72f05a2ea431dad237d9",
  "fearow-mega.png": "f841c77fd03516f4c03b3fe3aad2a4f1863e69b2d2fd932251e37e6179503459",
  "hitmonchan-mega-back-shiny.png": "7a6e4eb22cfcdce2c8fff623ff839b2e1e72b1488c51fc61695c87d91cd95ff6",
  "hitmonchan-mega-back.png": "8f375921c55da933860fa0c114df87cd0fec0eea5b903e104426855c1655f403",
  "hitmonchan-mega-shiny.png": "4ed3e6489f7ca6b0c4e3a709107845ccec8471f4296c9a99122136d5dc4cda0d",
  "hitmonchan-mega.png": "de69bb339c210b344afc91052477fe941d00fff981b188aeedb85349b71c42fa",
  "hitmonlee-mega-back-shiny.png": "9b9c0b38c14fea14f5e50089c0672e685d0707c2e81a73c5d312746cd1891f6d",
  "hitmonlee-mega-back.png": "c4abd72f841f419d50beb2659862a4812b7f048b08f98318bd3b09c2c905f5b5",
  "hitmonlee-mega-shiny.png": "84df4e1be37d40a446cc05a35e97b2a02e9d0f4aac48eb58c674e14983fafab6",
  "hitmonlee-mega.png": "22428d6699c4190020ac59a4e22fd01d15c9e25d47fce31002baf7eefd7d14da",
  "raticate-alola-mega-back-shiny.png": "3e64acf98c4404a9b52ea92a6ff3206585ae93ef595127e71218ac9f776b3d88",
  "raticate-alola-mega-back.png": "6ccc254192283ef15390fd41e60132573ee0b10711a15c95b2d190eb9b320e7c",
  "raticate-alola-mega-shiny.png": "bcdc0b003db0c2f89f4f4ac81d1c713b6b822e0b6528761506fed22e9931f725",
  "raticate-alola-mega.png": "05f08077406d1819c68f37e490b6382ddd64b63c7e1e8eeaa0f0078b863b79b9",
  "raticate-mega-back-shiny.png": "54c746b811b1f49056dc5bddd5df635d970e7a2ffd0958870165e69f11610e87",
  "raticate-mega-back.png": "7373840780e88401b9927d514d5dd0fadbc6cdbea76b980627c4c902073301d2",
  "raticate-mega-shiny.png": "3f49d98ee5caf386f71a0c7b439a257780b10c0120336926c56042fabce34f6b",
  "raticate-mega.png": "159ca27ed2d1fcbd0b221507676046e14e10bc11890196c3b1a3851e431666b9",
  "seaking-mega-back-shiny.png": "9f622751df57ccca1c723d4e048230f9174c3a874366b15202eb3e0e0d97bf50",
  "seaking-mega-back.png": "892792d834a74a33fb3c96646e17428e8f8aa0da4b0835290f162f2b813c8583",
  "seaking-mega-shiny.png": "f3a33c0849f473288486e6de3726d4537a08a5a2b3c9ac084cff5ce0a8850b94",
  "seaking-mega.png": "70e58272450b4b76083364738c215d8c089e2dfe1d0d2940919b10299ea57a36",
  "weezing-galar-mega-back-shiny.png": "01b042150bae469ac86e050fa675f06725692292eb25529984c4a3953831ab02",
  "weezing-galar-mega-back.png": "6436f546d7c36f762b78b2cc9a358692e5097d86ddd7cdc211195656365b6199",
  "weezing-galar-mega-shiny.png": "277f61b14da356c30f17c66d01fac05f44ae6f6a15be7fceed5065b5f91d8d61",
  "weezing-galar-mega.png": "116ce6b5003ae6b2c3788b8470c8cdf5a0ae5831201db83291fa234811489422",
  "weezing-mega-back-shiny.png": "f7478b69affc22781ad29d4085fae1412800a5a35a09e726d9fe3b551301786d",
  "weezing-mega-back.png": "13d3609ddfc93fa4c12523a3e18bfe84ba3b24e3d377405e1bf2a41ffc5e6c91",
  "weezing-mega-shiny.png": "dddb70e2dcede198eb833f021f0c8590710f1a0a1aad160e2f238c330073f345",
  "weezing-mega.png": "d5def592bad737d771739c87c69e17a953c484845b93a6bdbdeb58c192fb5267"
};
test('direct-source candidates use exact native PNGs in all four views',()=>{
 for(const [species,key] of [['Butterfree-Mega','butterfree-mega'],['Raticate-Mega','raticate-mega'],['Raticate-Alola-Mega','raticate-alola-mega'],['Fearow-Mega','fearow-mega'],['Arbok-Mega','arbok-mega'],['Hitmonlee-Mega','hitmonlee-mega'],['Hitmonchan-Mega','hitmonchan-mega'],['Weezing-Mega','weezing-mega'],['Weezing-Galar-Mega','weezing-galar-mega'],['Seaking-Mega','seaking-mega']]){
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
    const canvas=key==='weezing-galar-mega'?112:96;
    assert.equal(img.width,canvas);assert.equal(img.height,canvas);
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

