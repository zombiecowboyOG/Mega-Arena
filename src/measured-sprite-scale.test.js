import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {measuredSpriteScales} from './measured-sprite-scale.js';
const visibleHeight=img=>{let min=img.height,max=-1;for(let y=0;y<img.height;y++)for(let x=0;x<img.width;x++)if(img.data[(y*img.width+x)*4+3]>=128){min=Math.min(min,y);max=Math.max(max,y)}return (max-min+1)/Math.max(img.width,img.height)};
test('measured Mega artwork height follows its base-to-Mega height ratio in both views and palettes',()=>{
 for(const [name,id,ratio] of [['wigglytuff',40,1.3/1.0],['ninetales-alola',10104,1.4/1.1],['ninetales',38,1.3/1.1],['nidoking',34,2.0/1.4],['nidoqueen',31,1.6/1.3],['butterfree',12,1.3/1.1],['carracosta',565,1.5/1.2],['clawitzer',693,1.7/1.3],['espeon',196,1.1/0.9],['golem',76,1.6/1.4],['hitmonchan',107,1.6/1.4],['hitmonlee',106,1.9/1.5],['lapras',131,3.2/2.5],['raticate',20,0.9/0.7],['seaking',119,1.7/1.3],['weezing-galar',10167,3.4/3],['weezing',110,1.5/1.2],['raticate-alola',10092,0.9/0.7],['fearow',22,1.4/1.2],['arbok',24,4.3/3.5],['sandslash',28,1.2/1.0],['sandslash-alola',10102,1.4/1.2]])for(const back of [false,true]){
  const suffix=back?'-back':'';
  const base=PNG.sync.read(readFileSync(new URL('../public/pokeapi-sprites/'+id+suffix+'.png',import.meta.url)));
  for(const shiny of [false,true]){
   const file=name+'-mega'+suffix+(shiny?'-shiny':'')+'.png';
   const img=PNG.sync.read(readFileSync(new URL('../public/sprites/'+file,import.meta.url)));
   const scale=measuredSpriteScales['./sprites/'+file];
   assert.ok(Math.abs(visibleHeight(img)*scale/visibleHeight(base)-ratio)<0.005,file);
  }
 }
});
