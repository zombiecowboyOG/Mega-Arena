import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {Dex} from '@pkmn/sim';
import {customMegaMeasurements} from './roster.js';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';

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
  assert.equal(spriteNeedsMegaMark('Sandslash-Alola-Mega',back,{shiny}),true);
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
