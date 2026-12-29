import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {spriteURL,spriteNeedsMegaMark} from './protocol.js';

test('Kantonian Mega Raticate resolves its four approved sprites',()=>{
 for(const name of ['Raticate-Mega','raticatemega','Raticate-Mega, L100']){
  for(const back of [false,true])for(const shiny of [false,true]){
   assert.equal(spriteURL(name,back,{shiny}),'./sprites/raticate-mega'+(back?'-back':'')+(shiny?'-shiny':'')+'.png');
   assert.equal(spriteNeedsMegaMark(name,back,{shiny}),false);
  }
 }
});
test('Mega Raticate assets retain native geometry and palette-only shiny changes',()=>{
 const read=(suffix)=>PNG.sync.read(readFileSync(new URL('../public/sprites/raticate-mega'+suffix+'.png',import.meta.url)));
 for(const suffix of ['', '-back']){
  const normal=read(suffix), shiny=read(suffix+'-shiny');
  assert.deepEqual([normal.width,normal.height,shiny.width,shiny.height],[96,96,96,96]);
  let changed=0, xmin=96,ymin=96,xmax=-1,ymax=-1;
  for(let i=0;i<normal.data.length;i+=4){
   assert.ok([0,255].includes(normal.data[i+3]));
   assert.equal(normal.data[i+3],shiny.data[i+3]);
   if(normal.data[i+3]){
    let x=(i/4)%96,y=Math.floor(i/4/96);
    xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);
    if(normal.data.slice(i,i+3).compare(shiny.data.slice(i,i+3)))changed++;
   }
  }
  assert.deepEqual([xmin,ymin,xmax,ymax],[9,19,86,78]);
  assert.ok(changed>0);
 }
 assert.notDeepEqual(read('').data,read('-back').data);
});
