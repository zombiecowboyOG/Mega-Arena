import {test} from 'node:test';
import assert from 'node:assert/strict';
import {clearFrameBackground} from '../scripts/sprite-transparency.mjs';
const make=()=>({width:96,height:96,data:new Uint8Array(96*96*4)});
const put=(p,x,y,r=0,g=0,b=0)=>p.data.set([r,g,b,255],(y*96+x)*4);
const alpha=(p,x,y)=>p.data[(y*96+x)*4+3];
test('Butterfree cleanup removes sheet frame but preserves black outlines and colored pixels',()=>{
 const p=make();
 for(let x=0;x<96;x++){put(p,x,0);put(p,x,95);}
 for(let y=0;y<96;y++){put(p,0,y);put(p,95,y);}
 for(let y=30;y<=50;y++)for(let x=30;x<=50;x++)put(p,x,y,x===30||x===50||y===30||y===50?0:120,0,0);
 // A real black outline adjacent to a transparent canvas is not background.
 put(p,2,40);put(p,3,40);put(p,3,41);
 assert.equal(clearFrameBackground(p),380);
 assert.equal(alpha(p,0,0),0);assert.equal(alpha(p,95,50),0);
 assert.equal(alpha(p,30,40),255);assert.equal(alpha(p,40,40),255);assert.equal(alpha(p,2,40),255);
 assert.equal(clearFrameBackground(p),0);
});
test('rectangular black edge fragment is removed without changing interior details',()=>{
 const p=make();for(let y=3;y<21;y++)for(let x=0;x<3;x++)put(p,x,y);
 put(p,45,45);put(p,46,45,160,80,200);
 assert.equal(clearFrameBackground(p),54);assert.equal(alpha(p,1,12),0);assert.equal(alpha(p,45,45),255);assert.equal(alpha(p,46,45),255);
});
