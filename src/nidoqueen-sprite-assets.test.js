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
 'nidoqueen-mega.png':'2e9fda66ce58eaf0eb541bd245a8c12bff630a42eeb16103ce379abf33e7277a',
 'nidoqueen-mega-back.png':'134be341a67ee5fd583ed3cea227c07fd35f8f0993249ce11bc8df2d19b33f3b',
 'nidoqueen-mega-shiny.png':'e578586ab3206b5f2a7d30c2b92bbf24a64b91ac91e94cb1e17419bb35670bda',
 'nidoqueen-mega-back-shiny.png':'7e381cbe600e5f88469b139a3efcb7bc29ab8c200f42aeae476ec594db2aacd1',
};

test('Mega Nidoqueen routes to exact approved HD normal and shiny front and rear assets',()=>{
 for(const back of [false,true]){
  const imgs=[];
  for(const shiny of [false,true]){
   const file='nidoqueen-mega'+(back?'-back':'')+(shiny?'-shiny':'')+'.png';
   for(const name of ['Nidoqueen-Mega','nidoqueenmega','Nidoqueen-Mega, L100']){
    assert.equal(spriteURL(name,back,{shiny}),'./sprites/'+file);
    assert.equal(spriteNeedsMegaMark(name,back,{shiny}),false);
    assert.equal(spriteURL(name,back,{shiny,fallback:true}),spriteURL('Nidoqueen',back,{shiny}));
    assert.equal(spriteNeedsMegaMark(name,back,{shiny,fallback:true}),true);
   }
   const bytes=readFileSync(new URL('../public/sprites/'+file,import.meta.url));
   assert.equal(createHash('sha256').update(bytes).digest('hex'),hashes[file]);
   assert.equal(bytes[24],8);assert.equal(bytes[25],6);
   const img=PNG.sync.read(bytes);assert.deepEqual([img.width,img.height],back?[1306,1205]:[1305,1205]);
   imgs.push(img);
   const scale=measuredSpriteScales['./sprites/'+file];assert.ok(scale>0&&scale<=1);
  }
  const [normal,shiny]=imgs;
  let opaque=0,transparent=0,changed=0;
  for(let i=0;i<normal.data.length;i+=4){
   const a=normal.data[i+3];assert.equal(a,shiny.data[i+3]);assert.ok(a===0||a===255);
   if(a===0)transparent++;else{opaque++;if(normal.data[i]!==shiny.data[i]||normal.data[i+1]!==shiny.data[i+1]||normal.data[i+2]!==shiny.data[i+2])changed++;}
  }
  assert.ok(opaque&&transparent&&changed);
 }
 const base=Dex.species.get('Nidoqueen');
 assert.deepEqual([base.heightm,base.weightkg],[1.3,60]);
 assert.deepEqual(customMegaMeasurements.Nidoqueen,{heightm:1.6,weightkg:91.5});
});
