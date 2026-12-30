// Read-only QC: report actual PNG geometry, alpha, palette and isolated visible pixels.
// A disconnected 4-neighbour color pixel is a review signal, not a defect by itself.
import {readFile,readdir} from 'node:fs/promises';
import {PNG} from 'pngjs';
const dir=new URL('../public/sprites/',import.meta.url);
const report=[];
for(const name of (await readdir(dir)).filter(f=>f.endsWith('.png')).sort()){
 const {width,height,data}=PNG.sync.read(await readFile(new URL(name,dir)));
 const color=i=>data.readUInt32BE(i*4);
 const palette=new Set();let visible=0,partial=0,isolated=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=y*width+x,alpha=data[i*4+3];
  if(!alpha)continue;
  visible++;palette.add(color(i));if(alpha!==255)partial++;
  const neighbors=[x>0?i-1:-1,x<width-1?i+1:-1,y>0?i-width:-1,y<height-1?i+width:-1];
  if(!neighbors.some(n=>n>=0&&color(n)===color(i)))isolated++;
 }
 report.push({name,width,height,visible,partial,palette:palette.size,isolatedPercent:visible?+(100*isolated/visible).toFixed(1):0});
}
console.log(JSON.stringify(report,null,2));
