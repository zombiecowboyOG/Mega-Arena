import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
const expected = {
  "butterfree-mega.png": "2cb7529b87e5afa590fc2af045da8048a1057a46e4b1a7b77d69d426414cceb6",
  "butterfree-mega-shiny.png": "ac1416e551b8af80775c9bd203c3cf40025b854963d22cdb476d4fff974b8733",
  "butterfree-mega-back.png": "f21df3620a75b9ea2f353cc59f62fb037b18f1f3f3c505c3592da910d595b681",
  "butterfree-mega-back-shiny.png": "bd6bcecc07f85295b65864ea9c36caf2f619a6faf076b31323041cb1d4ce9fa8",
  "raticate-mega.png": "020eccba3fe8f79aed9363b0b5c0ad6360d8241184525c5762c2d0d1e85d72aa",
  "raticate-mega-shiny.png": "77b2de99c14662b7c0371c8a316d385e4655bad4c7ba71815b08c56aa0a34540",
  "raticate-mega-back.png": "86dda803dfc3f8d9c1113fbcee8a3377b0eccea091d071d79c3303c5b151e873",
  "raticate-mega-back-shiny.png": "9df66fb1a96e3f1b650ac4568c14fd5684d5e45d12caa741f85289cb2bce316b",
  "raticate-alola-mega.png": "0150022d6c9f537c26a1c00b0450af971fe9168e7242c5370a83f388601b6ed4",
  "raticate-alola-mega-shiny.png": "2809abd52dcc5520356968598947b221ce4e701e0646185a66da566f203c7425",
  "raticate-alola-mega-back.png": "5f44d4a19beb853dac6840384e0800202f68f8f9a3ad3f236a40574957d35ed1",
  "raticate-alola-mega-back-shiny.png": "7ef394da9c99e01a6aa94c00f147fcd60277c606392f700928be5b7c0fd26f53",
  "fearow-mega.png": "4f16e851b6087bb4cdba9ff461fe575610de479ed6f533c15afa041429c93a9f",
  "fearow-mega-shiny.png": "e22cae1677e968e4ee88ed490c9105fc7fdfff9dd0c4080a2a5761ad269e02b6",
  "fearow-mega-back.png": "e4472ad5d6d9e74d219e4d62143076e6c466937da6c94dc9aa12fea88c2f2cc0",
  "fearow-mega-back-shiny.png": "4daec17695cb848d9d66af5dfb2a72bf77f3d29d58170557aa00e62f065adadf",
  "arbok-mega.png": "797a65f4f1eb3a63e3db95ddbf98d72ce18b0acc7f7a974ba1fcb75ed0a2e517",
  "arbok-mega-shiny.png": "a2cff71f953fcc0a36d4145cde48e4d43b7ddae502ece1a678446e8322892acb",
  "arbok-mega-back.png": "59a93dfead0d9a4759d7ede654c2a16a9e59a908fa2402778c706a08d7e82b75",
  "arbok-mega-back-shiny.png": "c5dde4bb83245e00a38672eda7b195135bea3b799e895c6940aca8fae30d3722"
};
const sizes = {
 "butterfree-mega": [
  1341,
  1173
 ],
 "butterfree-mega-back": [
  1254,
  1254
 ],
 "raticate-mega": [
  1254,
  1254
 ],
 "raticate-mega-back": [
  1459,
  1078
 ],
 "raticate-alola-mega": [
  1323,
  1189
 ],
 "raticate-alola-mega-back": [
  1319,
  1192
 ],
 "fearow-mega": [
  1470,
  1070
 ],
 "fearow-mega-back": [
  1470,
  1070
 ],
 "arbok-mega": [
  1254,
  1254
 ],
 "arbok-mega-back": [
  1254,
  1254
 ]
};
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
    assert.deepEqual([img.width,img.height],sizes[key+(back?'-back':'')]);
    const alpha=Buffer.from(img.data.filter((_,i)=>i%4===3));
    assert.ok(alpha.includes(0)&&alpha.includes(255));
    assert.ok(alpha.every(v=>v===0||v===255));
    pair.push({alpha,data:img.data});
   }
   assert.deepEqual(pair[0].alpha,pair[1].alpha);
   assert.notDeepEqual(pair[0].data,pair[1].data);
  }
 }
 assert.notEqual(spriteURL('Raticate-Mega'),spriteURL('Raticate-Alola-Mega'));
});
