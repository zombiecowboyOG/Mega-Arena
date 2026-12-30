import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
const expected={
  "butterfree-mega-back-shiny.png": "6915beee7265015a3a8eed698809155096a0abab44d34c51480d1afc567448f6",
  "butterfree-mega-back.png": "abee138572eb139e300cdeb6e9ff7806a1bb538039d0a2acf77ea79439312c79",
  "butterfree-mega-shiny.png": "85245e9aad4a7dc1a16d129dc178ec11340791817b5dc1780d0527615d5c917e",
  "butterfree-mega.png": "22a021c8fa1bfa3888bf15f5e6e08f4db4e7f2a24111425711b886a6b147b0ed",
  "carracosta-mega-back-shiny.png": "16ff88bab68684eb01e49d189dbd13691a31f48306b00cd2f54f0b566ca0464e",
  "carracosta-mega-back.png": "95788e597655d4fcdaefebfe08b883f76763f8f300fe6a02ad7319189a6dab96",
  "carracosta-mega-shiny.png": "82316b626de1f40169a30f55924d67c3263362f02f581d9e15cc50d089faa3be",
  "carracosta-mega.png": "1dd76b3fcd7e60be264555893dbe0c0064f588235a2e3de6763e0751dfe0f084",
  "espeon-mega-back-shiny.png": "c527608720c1f9554924baa8dfc434a7f6242e70e049d5457521331754f97cc1",
  "espeon-mega-back.png": "d3e5958a0c5c985545f094ab98a58a61846035801fb6489b9f4dafb7b2e56d1b",
  "espeon-mega-shiny.png": "aedf7e3d225c3a688da3355f5ece46e95c3cc29c86368ac6fe09fef9187c2a2f",
  "espeon-mega.png": "5a81e9c1de5c9c4a2be3c405166fbf915ffb77f2b5b1b9c091c2f009ccf41541",
  "lapras-mega-back-shiny.png": "2101764483a28e8d5cd59dcee4ad87a82cddd5c0406ba38415dce209d4b97789",
  "lapras-mega-back.png": "f11a00f5382c445f2176a407f2eea637edbf921802c97955682c0a76e8737faf",
  "lapras-mega-shiny.png": "4ab755d5b0a9b6fe837738a1c0d816319d5b19bea2828bd3c7eebba39778f7e2",
  "lapras-mega.png": "3e2c96af59452e38b2ab423b607c51bb0f7dbe6b978831f5c7130679cc44cc2e",
  "weezing-galar-mega-back-shiny.png": "c772058289a1128e71f3126361071c5c9ea5a716cfb5570152207cd7e73fdff0",
  "weezing-galar-mega-back.png": "e1a8e26e5c8865911a1424fcdd982a0cdefe39604d3e90f0797135b487462a1e",
  "weezing-galar-mega-shiny.png": "db658a1caf5e0d36dfe1d34c8b92911027eb5a4fb96469e846639e28685f594d",
  "weezing-galar-mega.png": "57effa1ca459c9aea1f6469e4788e72954b391a007b44094107438b933ac560f"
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
   const colors=new Set();for(let i=0;i<img.data.length;i+=4)if(img.data[i+3]===255) colors.add((img.data[i]<<16)|(img.data[i+1]<<8)|img.data[i+2]);
   assert.ok(colors.size<=36,name+' must retain a disciplined native palette');
   images.push(img);
  }
  let differences=0;for(let i=3;i<images[0].data.length;i+=4) differences+=Number(images[0].data[i]!==images[1].data[i]);
  assert.equal(differences,back?backDiff:frontDiff);assert.notDeepEqual(images[0].data,images[1].data);
 }
});
