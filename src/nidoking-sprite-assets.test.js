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
 'nidoking-mega.png':'72ba905cbe54c67bf648dfac441a41dc6d55e6015ef67d7e44a0d7d51c788c9a',
 'nidoking-mega-back.png':'7d9a34c7e0839a59add93018901050c4d9d53a3e08fb665ead09e6f2377268b1',
 'nidoking-mega-shiny.png':'aa1cd9a3ad5853b7b8d7a57666d23eabdc0be44318d6852b88ceda6d4a617ee7',
 'nidoking-mega-back-shiny.png':'b4061f5163545a727f607f709a1f1edff95d2fbfc0bca5be64b97502a5a4ab1f',
};
test('Mega Nidoking uses the exact approved HD normal and shiny front/rear PNGs',()=>{
 for(const back of [false,true]){
  const imgs=[];
  for(const shiny of [false,true]){
   const file='nidoking-mega'+(back?'-back':'')+(shiny?'-shiny':'')+'.png';
   for(const name of ['Nidoking-Mega','nidokingmega','Nidoking-Mega, L100']){
    assert.equal(spriteURL(name,back,{shiny}),'./sprites/'+file);
    assert.equal(spriteNeedsMegaMark(name,back,{shiny}),false);
    assert.equal(spriteURL(name,back,{shiny,fallback:true}),spriteURL('Nidoking',back,{shiny}));
    assert.equal(spriteNeedsMegaMark(name,back,{shiny,fallback:true}),true);
   }
   const bytes=readFileSync(new URL('../public/sprites/'+file,import.meta.url));
   assert.equal(createHash('sha256').update(bytes).digest('hex'),hashes[file]);
   assert.equal(bytes[24],8);assert.equal(bytes[25],6);
   const img=PNG.sync.read(bytes);
   assert.deepEqual([img.width,img.height],[1374,1145]);
   imgs.push(img);
   const scale=measuredSpriteScales['./sprites/'+file];
   assert.ok(scale>1&&scale<1.4);
  }
  const [normal,shiny]=imgs;
  let opaque=0,transparent=0,changed=0;
  for(let i=0;i<normal.data.length;i+=4){
   const alpha=normal.data[i+3];
   assert.equal(alpha,shiny.data[i+3]);assert.ok(alpha===0||alpha===255);
   if(alpha===0)transparent++;else{opaque++;if(normal.data[i]!==shiny.data[i]||normal.data[i+1]!==shiny.data[i+1]||normal.data[i+2]!==shiny.data[i+2])changed++;}
  }
  assert.ok(opaque&&transparent&&changed);
 }
 const base=Dex.species.get('Nidoking');
 assert.deepEqual([base.heightm,base.weightkg],[1.4,62]);
 assert.deepEqual(customMegaMeasurements.Nidoking,{heightm:2,weightkg:120});
});
