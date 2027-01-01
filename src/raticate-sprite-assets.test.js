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
  assert.deepEqual([normal.width,normal.height,shiny.width,shiny.height],suffix?[1459,1078,1459,1078]:[1254,1254,1254,1254]);
  let changed=0, xmin=normal.width,ymin=normal.height,xmax=-1,ymax=-1;
  let transparent=0,opaque=0;
  for(let i=0;i<normal.data.length;i+=4){
   const alpha=normal.data[i+3];
   assert.equal(alpha,shiny.data[i+3]);
   if(alpha===0)transparent++;
   if(alpha===255)opaque++;
   assert.ok(alpha===0||alpha===255);
   if(alpha>=128){
    let x=(i/4)%normal.width,y=Math.floor(i/4/normal.width);
    xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);
    if(normal.data[i]!==shiny.data[i]||normal.data[i+1]!==shiny.data[i+1]||normal.data[i+2]!==shiny.data[i+2])changed++;
   }
  }
  assert.deepEqual([xmin,ymin,xmax,ymax],suffix==='-back'?[169,91,1304,970]:[27,211,1186,1106]);
  assert.ok(transparent>0&&opaque>0);
  assert.ok(changed>0);
 }
 assert.notDeepEqual(read('').data,read('-back').data);
});
