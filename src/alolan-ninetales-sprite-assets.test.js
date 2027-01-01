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
 'ninetales-alola-mega.png':'001de5ccf270cd59bc3a424cc91ceebc996c48cc9606b469d790cf44b1c00882',
 'ninetales-alola-mega-back.png':'b7e99e9254340fd7592f9790f73940ca9ee42c7882c0075227b5f448514beea5',
 'ninetales-alola-mega-shiny.png':'e69f4d7158200234c8ee499ee0e499612618befe27488961cbf34a521369b4d5',
 'ninetales-alola-mega-back-shiny.png':'e840102405998a7de9d216453653c311cd09d2e0f5cd0f5bc3177744c14541a3',
};
test('Mega Alolan Ninetales resolves all four exact approved original-resolution sprites',()=>{
 for(const back of [false,true]){
  const images=[];
  for(const shiny of [false,true]){
   const file='ninetales-alola-mega'+(back?'-back':'')+(shiny?'-shiny':'')+'.png';
   const url='./sprites/'+file;
   for(const name of ['Ninetales-Alola-Mega','ninetalesalolamega','Ninetales-Alola-Mega, L100']){
    assert.equal(spriteURL(name,back,{shiny}),url);
    assert.equal(spriteNeedsMegaMark(name,back,{shiny}),false);
    assert.equal(spriteURL(name,back,{shiny,fallback:true}),spriteURL('Ninetales-Alola',back,{shiny}));
    assert.equal(spriteNeedsMegaMark(name,back,{shiny,fallback:true}),true);
   }
   const bytes=readFileSync(new URL('../public/sprites/'+file,import.meta.url));
   assert.equal(createHash('sha256').update(bytes).digest('hex'),hashes[file]);
   assert.equal(bytes[24],8);assert.equal(bytes[25],6);
   const image=PNG.sync.read(bytes);assert.deepEqual([image.width,image.height],[1312,1199]);images.push(image);
   const expected=(back?62:65)/96*(1.4/1.1)/((back?1175:1180)/1312);
   assert.equal(measuredSpriteScales[url],expected);
  }
  const [normal,shiny]=images;const palette=new Map();
  const eyes=new Set(['50366e','60458c','9875cc','c3a2ed']);let eyePixels=0,opaque=0,changed=0;
  for(let i=0;i<normal.data.length;i+=4){
   const alpha=normal.data[i+3];
   assert.equal(alpha,shiny.data[i+3]);assert.ok(alpha===0||alpha===255);
   if(!alpha)continue;
   opaque++;
   const source=normal.data.subarray(i,i+3).toString('hex'),target=shiny.data.subarray(i,i+3).toString('hex');
   if(palette.has(source))assert.equal(palette.get(source),target);else palette.set(source,target);
   if(eyes.has(source)){assert.equal(source,target);eyePixels++}
   if(source!==target)changed++;
  }
  assert.ok(opaque&&changed);
  if(!back)assert.ok(eyePixels>0);
 }
 const base=Dex.species.get('Ninetales-Alola');
 assert.deepEqual([base.heightm,base.weightkg],[1.1,19.9]);
 assert.deepEqual(customMegaMeasurements['Ninetales-Alola'],{heightm:1.4,weightkg:16.8});
});
