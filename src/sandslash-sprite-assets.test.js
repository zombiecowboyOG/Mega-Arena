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
 'sandslash-mega.png':'a551e03d194ed2b9b6d18b05b2a4d02b305d10e118cd8bb7224c3b6c28a5125f',
 'sandslash-mega-shiny.png':'33fca1733797a20d6666c3ca521a241629bba69baae5b91f6637d4aee37380ee',
 'sandslash-mega-back.png':'32f86629e5a8b28e621c1bff14b682682863df90ac538aa71316f54fe21d2b58',
 'sandslash-mega-back-shiny.png':'da034b78d60c11a9ef5b317ead57751b488a889af439715a6a0a1b74f2db3f91',
};

test('Kantonian Mega Sandslash routes to the four exact approved HD files',()=>{
 for(const back of [false,true]) for(const shiny of [false,true]){
  const file='sandslash-mega'+(back?'-back':'')+(shiny?'-shiny':'')+'.png';
  for(const species of ['Sandslash-Mega','sandslashmega','Sandslash-Mega, L100']){
   assert.equal(spriteURL(species,back,{shiny}),'./sprites/'+file);
   assert.equal(spriteNeedsMegaMark(species,back,{shiny}),false);
   assert.equal(spriteNeedsMegaMark(species,back,{shiny,fallback:true}),true);
  }
  assert.notEqual(spriteURL('Sandslash-Alola-Mega',back,{shiny}),'./sprites/'+file);
  assert.equal(spriteURL('Sandslash-Alola-Mega',back,{shiny}),'./sprites/sandslash-alola-mega'+(back?'-back':'')+(shiny?'-shiny':'')+'.png');
  assert.equal(spriteNeedsMegaMark('Sandslash-Alola-Mega',back,{shiny}),false);
  const bytes=readFileSync(new URL('../public/sprites/'+file,import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),hashes[file]);
  const img=PNG.sync.read(bytes);
  assert.deepEqual([img.width,img.height],[1312,1199]);
  assert.equal(bytes[24],8); assert.equal(bytes[25],6);
 }
});

test('approved normal and shiny Sandslash geometry is exactly identical',()=>{
 for(const back of [false,true]){
  const suffix=back?'-back':'';
  const load=s=>PNG.sync.read(readFileSync(new URL('../public/sprites/sandslash-mega'+s+'.png',import.meta.url)));
  const normal=load(suffix),shiny=load(suffix+'-shiny');
  let changed=0,opaque=0,transparent=0;
  for(let i=0;i<normal.data.length;i+=4){
   const a=normal.data[i+3];assert.equal(a,shiny.data[i+3]);
   assert.ok(a===0||a===255);
   if(a===0)transparent++; else {opaque++;if(normal.data[i]!==shiny.data[i]||normal.data[i+1]!==shiny.data[i+1]||normal.data[i+2]!==shiny.data[i+2])changed++}
  }
  assert.ok(opaque&&transparent&&changed);
 }
 const base=Dex.species.get('Sandslash');
 assert.deepEqual([base.heightm,base.weightkg],[1,29.5]);
 assert.deepEqual(customMegaMeasurements.Sandslash,{heightm:1.2,weightkg:49.8});
});

const alolaHashes={
 'sandslash-alola-mega.png':'eeb86dfb15db0d0730260069b5718085e2bef4da57bb6864dbc01f22033557e2',
 'sandslash-alola-mega-back.png':'cbf1f91d1994cf9f1549a828e85f47df8ed3eccb4376feedfa6e584f268a5c61',
 'sandslash-alola-mega-shiny.png':'d08dbfe8c38ad11eb70962d23ddfb37412277e4ba6d54ef6e707447cb6110405',
 'sandslash-alola-mega-back-shiny.png':'c686975005fbc1dc46107f87b4bb63cfd79e2a3a882f60af7ec704d7e18e5662',
};
test('Alolan Mega Sandslash uses exact approved polished HD front and rear artwork in both palettes',()=>{
 for(const back of [false,true]){
  const sprites=[];
  for(const shiny of [false,true]){
   const file='sandslash-alola-mega'+(back?'-back':'')+(shiny?'-shiny':'')+'.png';
   for(const name of ['Sandslash-Alola-Mega','sandslashalolamega','Sandslash-Alola-Mega, L100']){
    assert.equal(spriteURL(name,back,{shiny}),'./sprites/'+file);
    assert.equal(spriteNeedsMegaMark(name,back,{shiny}),false);
    assert.equal(spriteURL(name,back,{shiny,fallback:true}),spriteURL('Sandslash-Alola',back,{shiny}));
    assert.equal(spriteNeedsMegaMark(name,back,{shiny,fallback:true}),true);
   }
   const bytes=readFileSync(new URL('../public/sprites/'+file,import.meta.url));
   assert.equal(createHash('sha256').update(bytes).digest('hex'),alolaHashes[file]);
   assert.equal(bytes[24],8); assert.equal(bytes[25],6);
   const img=PNG.sync.read(bytes);
   assert.deepEqual([img.width,img.height],back?[1306,1205]:[1304,1206]);
   sprites.push(img);
  }
  const [normal,shiny]=sprites;
  let visible=0,transparent=0,changed=0;
  for(let i=0;i<normal.data.length;i+=4){
   const a=normal.data[i+3];assert.equal(a,shiny.data[i+3]);assert.ok(a===0||a===255);
   if(a===0)transparent++;else {visible++;if(normal.data[i]!==shiny.data[i]||normal.data[i+1]!==shiny.data[i+1]||normal.data[i+2]!==shiny.data[i+2])changed++;}
  }
  assert.ok(visible&&transparent&&changed);
 }
 const base=Dex.species.get('Sandslash-Alola');
 assert.deepEqual([base.heightm,base.weightkg],[1.2,55]);
 assert.deepEqual(customMegaMeasurements['Sandslash-Alola'],{heightm:1.4,weightkg:71.3});
});


test('Alolan Sandslash display height follows the 1.4m / 1.2m ratio and fits the existing cap',()=>{
 const height=img=>{let top=img.height,bottom=-1;for(let y=0;y<img.height;y++)for(let x=0;x<img.width;x++)if(img.data[(y*img.width+x)*4+3]>=128){top=Math.min(top,y);bottom=Math.max(bottom,y)}return (bottom-top+1)/Math.max(img.width,img.height)};
 for(const back of [false,true])for(const shiny of [false,true]){
  const suffix=(back?'-back':'')+(shiny?'-shiny':'');
  const base=PNG.sync.read(readFileSync(new URL('../public/pokeapi-sprites/10102'+suffix+'.png',import.meta.url)));
  const file='sandslash-alola-mega'+suffix+'.png', mega=PNG.sync.read(readFileSync(new URL('../public/sprites/'+file,import.meta.url)));
  const scale=measuredSpriteScales['./sprites/'+file];
  assert.ok(scale>0&&scale<1,file);
  assert.ok(Math.abs(height(mega)*scale/height(base)-(1.4/1.2))<0.005,file);
 }
});
