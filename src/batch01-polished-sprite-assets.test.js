import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
const expected = {
  "arbok-mega-back-shiny.png": "07f68e8dac1c75706edb72b4cb04307521728330d5623c88224b0e9271e7687f",
  "arbok-mega-back.png": "661c6f92e6612c858907c38167da2997f09d0abadb09c8dd06c23ef373252c54",
  "arbok-mega-shiny.png": "6bd25f1aceaf2b290d17bae370d02481b388c92187d15bf207ddd67908957a12",
  "arbok-mega.png": "41e89644c1c100c5b2bab569db35021d1d46c7491789d33052c35840a7710967",
  "butterfree-mega-back-shiny.png": "edeb2f0a5044933afa36b603ebfef3811374bd58dfccddfc78b341ad5bb5688b",
  "butterfree-mega-back.png": "3808198eed81311722fd5516533962f18d9e1073354be59bee28f87c6224bdbd",
  "butterfree-mega-shiny.png": "d5f833ee45a4c3d376c3c0641f1ed610b0029c280fe90d0779d2b7bac3606294",
  "butterfree-mega.png": "0f952af1d6985ac792b65c72a9fbe768550c96962c4f281c044ac2d9c993e6de",
  "fearow-mega-back-shiny.png": "140fd152d8c7df5b4ea212bea4f7eaaa47ef0c5b6b3e1012c38b777a3ad6b5d9",
  "fearow-mega-back.png": "31d638a5f167d0327201f03bddf83d77da0dde7b39f1c00561305a40b7b6221a",
  "fearow-mega-shiny.png": "2a772c724fbb0c360ba7f83ab76890a51b3a1f5ddd0d4b412f04e98ede4882fa",
  "fearow-mega.png": "562c87f1660858fc6461a71492d1e62c95e2d17cdd3130f7ab59b275e6c4f7db",
  "hitmonchan-mega-back-shiny.png": "00744e29a17177039f559d4ab82e431d6def060e92a2e4da751bec53073c5c5b",
  "hitmonchan-mega-back.png": "6ab25f0e709c29e8d28b60493425d8c9d32e14ad555d0864e3d1cc82b6058fcf",
  "hitmonchan-mega-shiny.png": "692f02288de78232d72942bc860782b5b12f5d26f277503f515df1d9ab5e26d7",
  "hitmonchan-mega.png": "7f1439ecdddcfc847a0e03e470442928a58b77b1d779c953ff4d8134b77dc3a1",
  "hitmonlee-mega-back-shiny.png": "f2c7a83908eaa8e7c5972b7387c64e0079136852d74a47283f0edd238e1c2bfd",
  "hitmonlee-mega-back.png": "504eeb74c7d8f9b145eda3f7ddaab3b1713a5cb43f11b2098fddf90cedf55984",
  "hitmonlee-mega-shiny.png": "9d70a10c153baac6c79f66be0ecf38406175471b7d09d3bdc84bddd91ab71ccf",
  "hitmonlee-mega.png": "3b6cb450dcc84a9d7ad8bbd430e65cefe5b98396328110a5ed765234d53bec24",
  "raticate-alola-mega-back-shiny.png": "44cf47af902e03df3f6908143775d3670723b273acd3e64bace2c2428be75fff",
  "raticate-alola-mega-back.png": "289b8e90e6b82d173ef730eee65df74024386ce8a7f327022e11c6b227786d1e",
  "raticate-alola-mega-shiny.png": "47bc6bd6497780173768f268e49a1684d6c2e12000707f88908e1c03312f370f",
  "raticate-alola-mega.png": "3de3ac35535b1eb59aec85cc47c1f2af595ab3e7c7c738b49129df5d9da069e3",
  "raticate-mega-back-shiny.png": "69d19dff7f414374bc83321aaa62446ab7587a94313137aecf02b76509df09e5",
  "raticate-mega-back.png": "32af498cda0d0ba51fc41bd7a880a51750b5d613ff2338abc8b2887f38e31b9e",
  "raticate-mega-shiny.png": "8fc05153ede13fce605da3e866e4b7b4a7f3282ddfbef676f4a39522de1728cb",
  "raticate-mega.png": "eecca483da83acda7b495acf5ba99a502cf11d8d2146eeb4e7ef91fb1220ff4d",
  "seaking-mega-back-shiny.png": "15aff5562bf41b1a9650f34b55458ad8dda8741d094c9ea42411431897124d6d",
  "seaking-mega-back.png": "96f93ef543d45f6d54e37b9f9e226a7b9cd062061270b7373b115f1d8d2477b3",
  "seaking-mega-shiny.png": "25832b817684a2ce44a74d819781f206db6fd513e57df6fc935904c33864a2a4",
  "seaking-mega.png": "b9f2ee6a5d68e27b097900376c7812496f6e18dfa82f7b6780cd528983cd440c",
  "weezing-galar-mega-back-shiny.png": "ea3f6dc9412c6f4e50ef008acd42ddb1114000a081b83388266171618c1e726d",
  "weezing-galar-mega-back.png": "11d57bab78d1399034607b2f1f14dbc1457088190835e23f7ac1acecc87d824c",
  "weezing-galar-mega-shiny.png": "5e5a7a4d13fac7d06c94973e6a97b47d98c9530c7d7b9f73b04e3238ab034dac",
  "weezing-galar-mega.png": "ac5645ef86c1be9fa97bc72a30acec08a0adf14ea65f8338e34cf1654efe63d8",
  "weezing-mega-back-shiny.png": "94ebdde51d973f00923ad0aa3749b549c4bc11221d083bd2a970d61a645ab86b",
  "weezing-mega-back.png": "2bf9c05c4afdb11a4c3a066ffcc69c4bdd3582964b1d0e8ed297ecddad14d130",
  "weezing-mega-shiny.png": "349843c8314bb88cb47572faaa0971e730f28da5a203c11e68acff5df7b17657",
  "weezing-mega.png": "b61a7b63290dfccaf9224f9b6e524589b79e63e3494cbc9f352f807074ef5be9"
};
test('native sprite reconstruction candidates use exact PNGs in all four views',()=>{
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
