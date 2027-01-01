import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {Dex} from '@pkmn/sim';
import {customMegaMeasurements} from './roster.js';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';
import {measuredSpriteScales} from './measured-sprite-scale.js';

const hashes={
 'wigglytuff-mega.png':'bfc94260e4f1dcec9f0bb35ed0b28526f1efdf392c9b99ad14c7ef4f441ef7eb',
 'wigglytuff-mega-back.png':'1dd781bb656d64289783962d4f1d0ee416bf84f099b65be96d743727477a86cc',
 'wigglytuff-mega-shiny.png':'e161e9c7cbaa9f8a951e434cd71ac2b8116284cb015070b2beb0ee70b938ce57',
 'wigglytuff-mega-back-shiny.png':'a70d1510f94de675d5c4a77b4ab2f34e00df187eb24ab06cf78f9b708af6c8c5',
};
test('Mega Wigglytuff resolves all four exact approved original-resolution sprites',()=>{
 for(const back of [false,true]){
  const images=[];
  for(const shiny of [false,true]){
   const file='wigglytuff-mega'+(back?'-back':'')+(shiny?'-shiny':'')+'.png';
   const url='./sprites/'+file;
   for(const name of ['Wigglytuff-Mega','wigglytuffmega','Wigglytuff-Mega, L100']){
    assert.equal(spriteURL(name,back,{shiny}),url);
    assert.equal(spriteNeedsMegaMark(name,back,{shiny}),false);
    assert.equal(spriteURL(name,back,{shiny,fallback:true}),spriteURL('Wigglytuff',back,{shiny}));
    assert.equal(spriteNeedsMegaMark(name,back,{shiny,fallback:true}),true);
   }
   const bytes=readFileSync(new URL('../public/sprites/'+file,import.meta.url));
   assert.equal(createHash('sha256').update(bytes).digest('hex'),hashes[file]);
   assert.equal(bytes[24],8);assert.equal(bytes[25],6);
   const image=PNG.sync.read(bytes);assert.deepEqual([image.width,image.height],[1312,1199]);images.push(image);
   const expected=(back?54:57)/96*(1.3/1.0)/((back?1115:1170)/1312);
   assert.equal(measuredSpriteScales[url],expected);
  }
  const [normal,shiny]=images;const palette=new Map();
  const eyes=new Map([['0d3843','1c4022'],['185d69','316a32'],['268b93','4aa431'],['44c5c3','73ca53'],['7ae4d2','a1e588'],['f4fcff','f4fff6']]);let eyePixels=0,opaque=0,changed=0;
  for(let i=0;i<normal.data.length;i+=4){
   const alpha=normal.data[i+3];
   assert.equal(alpha,shiny.data[i+3]);assert.ok(alpha===0||alpha===255);
   if(!alpha)continue;
   opaque++;
   const source=normal.data.subarray(i,i+3).toString('hex'),target=shiny.data.subarray(i,i+3).toString('hex');
   if(palette.has(source))assert.equal(palette.get(source),target);else palette.set(source,target);
   if(eyes.has(source)){assert.equal(target,eyes.get(source));eyePixels++}
   if(source!==target)changed++;
  }
  assert.ok(opaque&&changed);
  if(!back)assert.ok(eyePixels>0);else assert.equal(eyePixels,0);
 }
 const base=Dex.species.get('Wigglytuff');
 assert.deepEqual([base.heightm,base.weightkg],[1,12]);
 assert.deepEqual(customMegaMeasurements['Wigglytuff'],{heightm:1.3,weightkg:17.6});
});
