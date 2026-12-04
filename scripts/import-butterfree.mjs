// Extract the normal and shiny front/back battlers from Dracoyan's CC BY-SA 3.0 sheet.
// Source and full attribution: public/sprites/butterfree-license.txt.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { PNG } from 'pngjs';
const directory = new URL('../public/sprites/', import.meta.url);
const files = ['butterfree-mega.png','butterfree-mega-back.png','butterfree-mega-shiny.png','butterfree-mega-back-shiny.png'];
// Clear exact-black pixels connected to the outside of the extracted sheet cell.
// Transparent pixels are traversable, but colored pixels and enclosed black
// details are never modified. Preserve interior outline pixels by limiting
// cleanup to the edge-connected black component(s) that touch the actual frame.
import { clearFrameBackground } from './sprite-transparency.mjs';
function clean(png,file){
 const removed=clearFrameBackground(png);
 if(removed)console.log('Cleaned '+removed+' stray background pixels from '+file+'.');
 validate(png);
 return PNG.sync.write(png,{colorType:6});
}
function validate(png) {
 if (png.width !== 96 || png.height !== 96) throw Error('Unexpected sprite dimensions');
 let opaque=0, transparent=0;
 for(let i=3;i<png.data.length;i+=4) { if(png.data[i])opaque++; else transparent++; }
 if(opaque<100 || transparent<100) throw Error('Invalid or nontransparent sprite');
}
try {
 const existing=await Promise.all(files.map(f=>readFile(new URL(f,directory))));
 existing.forEach(b=>validate(PNG.sync.read(b)));
 if(existing[0].equals(existing[1])||existing[2].equals(existing[3])||existing[0].equals(existing[2])||existing[1].equals(existing[3])) throw Error('Front and back sprites are identical');
 await Promise.all(files.map((f,i)=>writeFile(new URL(f,directory),clean(PNG.sync.read(existing[i]),f))));
 console.log('Using cleaned licensed Mega Butterfree PNGs.');
} catch {
 const url="https://images-wixmp-ed30a86b8c4ca887773594c2.wixmp.com/f/5d593771-5eab-464a-91a2-1e4af6b88b2f/dg2gbsd-86f9fe96-e284-4dfa-9bf3-fcdea772321d.png?token=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1cm46YXBwOjdlMGQxODg5ODIyNjQzNzNhNWYwZDQxNWVhMGQyNmUwIiwiaXNzIjoidXJuOmFwcDo3ZTBkMTg4OTgyMjY0MzczYTVmMGQ0MTVlYTBkMjZlMCIsIm9iaiI6W1t7InBhdGgiOiIvZi81ZDU5Mzc3MS01ZWFiLTQ2NGEtOTFhMi0xZTRhZjZiODhiMmYvZGcyZ2JzZC04NmY5ZmU5Ni1lMjg0LTRkZmEtOWJmMy1mY2RlYTc3MjMyMWQucG5nIn1dXSwiYXVkIjpbInVybjpzZXJ2aWNlOmZpbGUuZG93bmxvYWQiXX0.49mRUvjciwAOyM7IjzjWjBAqaAdSCXPUZHz0xj85g-g";
 let image;
 for(const candidate of [url,url.split('?')[0]]) {
  try {
   const response=await fetch(candidate,{headers:{'User-Agent':'Mozilla/5.0','Referer':'https://www.deviantart.com/'},signal:AbortSignal.timeout(30000)});
   if(!response.ok) throw Error('HTTP '+response.status);
   const bytes=Buffer.from(await response.arrayBuffer());
   if(bytes.length>500000)throw Error('Unexpected sheet size');
   const png=PNG.sync.read(bytes);
   if(png.width!==260 || png.height!==324)throw Error('Unexpected sheet dimensions '+png.width+'x'+png.height);
   image=png; break;
  } catch(error){ console.warn('Sprite import attempt failed:',error.message); }
 }
 if(!image)throw Error('Could not retrieve the original licensed sprite sheet.');
 await mkdir(directory,{recursive:true});
 const output=[[0,0],[0,100],[100,0],[100,100]].map(([x,y],i)=>{
  const cropped=new PNG({width:96,height:96});
  PNG.bitblt(image,cropped,x,y,96,96,0,0);
  return clean(cropped,files[i]);
 });
 if(output[0].equals(output[1])||output[2].equals(output[3])||output[0].equals(output[2])||output[1].equals(output[3]))throw Error('Front and back sprites are identical');
 await Promise.all(files.map((f,i)=>writeFile(new URL(f,directory),output[i])));
 console.log('Imported licensed normal and shiny Mega Butterfree front and rear sprites.');
}
