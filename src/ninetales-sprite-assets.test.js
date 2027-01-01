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
 'ninetales-mega.png':'b8cb149f56b98a235070098290db977addfad323434a7de177a51d32aaf8f330',
 'ninetales-mega-back.png':'24dcfbcae8c14488ac174d27c13d716236511d7454233c01e3624f058f3232ee',
 'ninetales-mega-shiny.png':'57529d392a9a3c8ee7a3fd894ab5321314c133a552cdc72be453381f3e0b6cf4',
 'ninetales-mega-back-shiny.png':'88c67c883e3b7826dfefdd84d57227edb54b1c280266a4a291fb933d4a21c2f1',
};
test('Mega Kantonian Ninetales uses the exact approved HD normal and shiny front/rear PNGs',()=>{
 for(const back of [false,true]){
  const imgs=[];
  for(const shiny of [false,true]){
   const file='ninetales-mega'+(back?'-back':'')+(shiny?'-shiny':'')+'.png';
   for(const name of ['Ninetales-Mega','ninetalesmega','Ninetales-Mega, L100']){
    assert.equal(spriteURL(name,back,{shiny}),'./sprites/'+file);
    assert.equal(spriteNeedsMegaMark(name,back,{shiny}),false);
    assert.equal(spriteURL(name,back,{shiny,fallback:true}),spriteURL('Ninetales',back,{shiny}));
    assert.equal(spriteNeedsMegaMark(name,back,{shiny,fallback:true}),true);
   }
   assert.equal(spriteNeedsMegaMark('Ninetales-Alola-Mega',back,{shiny}),false);
   const bytes=readFileSync(new URL('../public/sprites/'+file,import.meta.url));
   assert.equal(createHash('sha256').update(bytes).digest('hex'),hashes[file]);
   assert.equal(bytes[24],8);assert.equal(bytes[25],6);
   const img=PNG.sync.read(bytes);assert.deepEqual([img.width,img.height],[1424,1105]);
   imgs.push(img);
   const scale=measuredSpriteScales['./sprites/'+file];
   assert.ok(scale>1&&scale<1.2);
  }
  const [normal,shiny]=imgs;
  let opaque=0,transparent=0,changed=0,redEyePixels=0;
  for(let i=0;i<normal.data.length;i+=4){
   const alpha=normal.data[i+3];
   assert.equal(alpha,shiny.data[i+3]);assert.ok(alpha===0||alpha===255);
   if(alpha===0){transparent++;continue;}
   opaque++;
   if(normal.data[i]!==shiny.data[i]||normal.data[i+1]!==shiny.data[i+1]||normal.data[i+2]!==shiny.data[i+2])changed++;
   if(normal.data[i]===0xa4&&normal.data[i+1]===0x3c&&normal.data[i+2]===0x3f){assert.deepEqual([...shiny.data.subarray(i,i+4)],[0xa4,0x3c,0x3f,255]);redEyePixels++}
  }
  assert.ok(opaque&&transparent&&changed);
  if(!back)assert.equal(redEyePixels,675);
 }
 const base=Dex.species.get('Ninetales');
 assert.deepEqual([base.heightm,base.weightkg],[1.1,19.9]);
 assert.deepEqual(customMegaMeasurements.Ninetales,{heightm:1.3,weightkg:21.2});
});
