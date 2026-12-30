import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
const expected = {
  "butterfree-mega.png": "09fcfca1fbb398dd048b4914a4b360847b486480e0f5d3a08793c848399b4939",
  "butterfree-mega-shiny.png": "3a9054c8b7523531b5d72f5349991e3eb72a5ac9d1ce5a524e567d4036dd2961",
  "butterfree-mega-back.png": "f06d97a0992daf54ee7dc290c448ca34a59424619b1495c0850ff8c06f829bf6",
  "butterfree-mega-back-shiny.png": "5812aac680fb5b8cf566b283475efb7f142b9051e7e0d45f614ffe39fd2dd2eb",
  "raticate-mega.png": "78e6de272a4e5e27263059d8293887e0daec336ab12b32bb0b88aef04480a74c",
  "raticate-mega-shiny.png": "fada83782a0ea843447d72dec455cca7fb3e6bc057f7958ed43fa92e5df45baf",
  "raticate-mega-back.png": "23123152bb078b18c9220053bf87f3a061247fd922a52a3af8494e4399cb1baf",
  "raticate-mega-back-shiny.png": "9966e41baf11689dbce937ab801a2dc845e5b687abf67bc46cfc449a3845cf8e",
  "raticate-alola-mega.png": "d8b090e4aab53ef7060f009e073610f3e43aa22af8058a314dad6adb95513eb6",
  "raticate-alola-mega-shiny.png": "18e2c6cfb6305b245c07cc08bd9a51cea4794b2888d492461f3016e9cff51113",
  "raticate-alola-mega-back.png": "e4030b5661c07074366ff8aa470b8a9b504d6935806a119185dc860653b295d2",
  "raticate-alola-mega-back-shiny.png": "3d8b59fc170a4d978ac0998c52731f0e2e810e6f08b908b2a3d869c3862a4bcd",
  "fearow-mega.png": "23ce5cdf7d71b36afd2e7d1c8034bcb93d44b2c222b257081a3c2d6c84fe6711",
  "fearow-mega-shiny.png": "54e9c82c4bdad483838f57331121ba05649fa5913f1f9e4ac3f600cac65f2abb",
  "fearow-mega-back.png": "6bbf45c90b702c808cdecb1fb146a505e1b6dac3210e6a68ad47bdbc526e3c6c",
  "fearow-mega-back-shiny.png": "edef8d25134b044835dfdca5feee6aa2f5f72ef5bc30502df6dc7c01f6103e60",
  "arbok-mega.png": "074c8172bc8850acc7a6d58499d2d74f2490a6b5154702a40121dca2a9b6571b",
  "arbok-mega-shiny.png": "25a17d1805b1cf513b8f1f36ad5e4842f04fa05a36948831694098caa8e33c65",
  "arbok-mega-back.png": "322500c81759f85eb43a71e1799653a22b9bc8b2d5777427ca676cef278f55fe",
  "arbok-mega-back-shiny.png": "a1b9d837a8f9a2e6f51312ae73092e69560802286071c4469d5a7e66bb7039eb"
};
test('candidate batch 01 uses exact native repaired PNGs in all four views',()=>{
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
