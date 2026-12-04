// Download only missing credited assets from the pinned PokéAPI sprite revision.
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {PNG} from 'pngjs';
import {zaSprites,zaSpriteSource} from '../src/za-sprites.js';
const dir=new URL('../public/sprites/',import.meta.url);
await mkdir(dir,{recursive:true});
const gitHash=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
function validate(bytes,file){
 const image=PNG.sync.read(bytes);
 if(image.width!==96||image.height!==96)throw Error('Invalid dimensions '+file);
 let visible=false,transparent=false;
 for(let i=3;i<image.data.length;i+=4){if(image.data[i])visible=true;else transparent=true}
 if(!visible||!transparent)throw Error('Invalid transparency '+file);
}
const jobs=zaSprites.flatMap(s=>[false,true].map(back=>({file:s.key+(back?'-back':'')+'.png',path:'sprites/pokemon/'+(back?'back/':'')+s.id+'.png',hash:back?s.back:s.front,keep:!back&&s.keepFront})));
async function install(job){
 const target=new URL(job.file,dir);
 try{const bytes=await readFile(target);validate(bytes,job.file);if(job.keep||gitHash(bytes)===job.hash)return;}catch{}
 if(job.keep)throw Error('Previously approved Raichu front missing or invalid: '+job.file);
 const url='https://raw.githubusercontent.com/PokeAPI/sprites/'+zaSpriteSource+'/'+job.path;
 let last;
 for(let i=0;i<3;i++){
  try{
   const r=await fetch(url,{signal:AbortSignal.timeout(20000)});
   if(!r.ok)throw Error('HTTP '+r.status);
   const bytes=Buffer.from(await r.arrayBuffer());
   if(gitHash(bytes)!==job.hash)throw Error('Source hash mismatch');
   validate(bytes,job.file);
   await writeFile(target,bytes);return;
  }catch(error){last=error;}
 }
 throw Error('Unable to install '+job.file+': '+last?.message);
}
for(let i=0;i<jobs.length;i+=8)await Promise.all(jobs.slice(i,i+8).map(install));
console.log('Verified '+jobs.length+' credited Z-A sprite assets.');
