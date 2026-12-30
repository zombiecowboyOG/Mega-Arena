import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
const expected={
  "butterfree-mega-back-shiny.png": "b4a1eabea0dbaf9d5ef4a4922c6e131232316e468e5c8d2bf02b4a5b5adb1488",
  "butterfree-mega-back.png": "3020eb8fed3b781acdc77becd5e96e4495b004a0882c9519aaea5964fbbd7ac6",
  "butterfree-mega-shiny.png": "488b82a2516105ab32db38b37baec34526d23da04bdaeb9c71690d9ace9052db",
  "butterfree-mega.png": "18e88e52387af27f9d91a2dbce49b0ee947a36d869b74b4a7b3118d11bc81f36",
  "carracosta-mega-back-shiny.png": "53ce9905c735023a65a1b4ef9ad5b26a4f994ea7ee6e38fb87b3c05a67a70ea9",
  "carracosta-mega-back.png": "faca5f8ebef47b03353add81a0564401799925f5faa37c217eaafa664441c0bb",
  "carracosta-mega-shiny.png": "c1b74e952e634da9fdc6777f6877f2d115e8ac0f531b1a3a17b74729b6800b0d",
  "carracosta-mega.png": "5125da5e56e6b4f408507f0202f957ec84c56d218e8d6a011eb9d1ac0a66faf4",
  "espeon-mega-back-shiny.png": "6a338a3f78588f8813717face3e4dcc358f9e1bea6a78418950d7631748eaec4",
  "espeon-mega-back.png": "3e78a1f636e8a4b88135f54fb898719addad8f31c6d590b71a5322739bfd2a90",
  "espeon-mega-shiny.png": "4ee7a4a7a055196ea059108f4f5e490e492aa27c877afddebeed19b08a5bd0b7",
  "espeon-mega.png": "3476e275adb0ef5832ea53052dce404256959df0a2c02ae8e067facbd233d4c7",
  "lapras-mega-back-shiny.png": "a4b560f96aba1a6058573c8d534d441f3a30e191b7e95d9a5e34361cb52d3dc4",
  "lapras-mega-back.png": "08ac87606c3ac7053c30857fb5eec2dcdf5f618b342b0d62cecbf5ee3b3929e3",
  "lapras-mega-shiny.png": "f1f3f145a2622e3d66bf9a29763a5b621716844742f3b122a3b3904a67f78371",
  "lapras-mega.png": "e7557b64d380f4871176d6da08996bed2b0e09118ab184d93badec4a272aee76",
  "weezing-galar-mega-back-shiny.png": "aa26cf73f9bdfd71a3e97f51abfc02c2578a4ef652e7e1d8fe952f0117cd74a1",
  "weezing-galar-mega-back.png": "39f9511f94ced3a01ffd62923bf346ae74954b29a79a20d14dbc81f75d90599a",
  "weezing-galar-mega-shiny.png": "54edf08e2a554c62ec35eaacbbbeb24974ca791cb1207e5e73af1074230c4299",
  "weezing-galar-mega.png": "8896d522c5f45ebead1f85007e30c76661f699e425c9cd05df8b3470fa348cfe"
};
const forms=[['Butterfree-Mega','butterfree',96,140,171],['Espeon-Mega','espeon',96,504,786],['Lapras-Mega','lapras',96,379,507],['Carracosta-Mega','carracosta',96,304,216],['Weezing-Galar-Mega','weezing-galar',112,191,509]];
test('approved December 30 sprite revisions retain native dimensions, explicit alpha differences and exact asset hashes',()=>{
 for(const [species,stem,size,frontDiff,backDiff] of forms)for(const back of [false,true]){
  const images=[];
  for(const shiny of [false,true]){
   const name=stem+'-mega'+(back?'-back':'')+(shiny?'-shiny':'')+'.png';
   assert.equal(spriteURL(species,back,{shiny}),'./sprites/'+name);
   assert.equal(spriteNeedsMegaMark(species,back,{shiny}),false);
   const bytes=readFileSync(new URL('../public/sprites/'+name,import.meta.url));
   assert.equal(createHash('sha256').update(bytes).digest('hex'),expected[name]);
   const img=PNG.sync.read(bytes); assert.equal(img.width,size);assert.equal(img.height,size);
   const alpha=img.data.filter((_,i)=>i%4===3);
   assert.ok(alpha.every(v=>v===0||v===255)&&alpha.includes(0)&&alpha.includes(255));
   images.push(img);
  }
  let differences=0;for(let i=3;i<images[0].data.length;i+=4) differences+=Number(images[0].data[i]!==images[1].data[i]);
  assert.equal(differences,back?backDiff:frontDiff);assert.notDeepEqual(images[0].data,images[1].data);
 }
});
