// Cache all PNGs listed by the live Showdown directory plus all assigned candidates.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {trainerSpriteCandidates,trainerSpriteSource} from '../src/trainer-sprites.js';
const directory='public/trainer-sprites';await mkdir(directory,{recursive:true});await mkdir('reports/full-roster',{recursive:true});
const index=JSON.parse(await readFile('data/showdown-trainer-index.json','utf8'));
const candidates=new Map(index.portraits.map(([file,artist])=>[file,{file,artist,url:trainerSpriteSource+file}]));
let directoryError=null;
try{
 const response=await fetch(trainerSpriteSource,{signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error('HTTP '+response.status);
 const html=await response.text();
 for(const match of html.matchAll(/(?:href|src)\s*=\s*["']([^"']+\.png)(?:\?[^"']*)?["']/gi)){
  const url=new URL(match[1],trainerSpriteSource);
  if(!url.href.startsWith(trainerSpriteSource))continue;
  const file=decodeURIComponent(url.pathname.split('/').at(-1));if(!/^[a-zA-Z0-9_.-]+\.png$/.test(file))continue;
  if(!candidates.has(file))candidates.set(file,{file,artist:null,url:trainerSpriteSource+file});
 }
}catch(e){directoryError=String(e.message||e);}
for(const [key,cs] of Object.entries(trainerSpriteCandidates))for(const c of cs)if(!c.generated){const old=candidates.get(c.file);candidates.set(c.file,{file:c.file,artist:c.artist||old?.artist||null,url:c.url||trainerSpriteSource+c.file,sourceLabel:c.sourceLabel});}
const assigned=new Set(Object.values(trainerSpriteCandidates).flatMap(cs=>cs.filter(c=>!c.generated).map(c=>c.file)));
const files=[...candidates.values()].sort((a,b)=>Number(assigned.has(b.file))-Number(assigned.has(a.file))||a.file.localeCompare(b.file));
const saved=[],failed=[];
function validate(bytes){const p=PNG.sync.read(bytes);if(!p.width||!p.height||p.width>512||p.height>512)throw Error('Invalid portrait dimensions');return bytes;}
async function download(c){
 let bytes,error;
 try{bytes=validate(await readFile(directory+'/'+c.file));}catch{}
 if(!bytes)for(let i=0;i<3;i++){
  try{const r=await fetch(c.url,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('HTTP '+r.status);bytes=validate(Buffer.from(await r.arrayBuffer()));await writeFile(directory+'/'+c.file,bytes);break;}
  catch(e){error=String(e.message||e);if(error==='HTTP 404')break;if(i<2)await new Promise(resolve=>setTimeout(resolve,200*(i+1)));}
 }
 if(bytes)saved.push({...c,sha256:createHash('sha256').update(bytes).digest('hex')});else failed.push({...c,error});
}
for(let i=0;i<files.length;i+=10){await Promise.all(files.slice(i,i+10).map(download));if(i%100===0)console.log('Trainer cache '+saved.length+' saved, '+failed.length+' unavailable of '+files.length);}
const present=new Set(saved.map(c=>c.file)),missingAssignments=Object.entries(trainerSpriteCandidates).filter(([k,cs])=>!cs.some(c=>!c.generated&&present.has(c.file))).map(([key,cs])=>({key,candidates:cs.filter(c=>!c.generated).map(c=>c.file)}));
saved.sort((a,b)=>a.file.localeCompare(b.file));failed.sort((a,b)=>a.file.localeCompare(b.file));
await writeFile(directory+'/source-catalog.json',JSON.stringify({source:trainerSpriteSource,creditIndex:index.source,sourceDirectoryError:directoryError,assets:saved},null,2)+'\n');
await writeFile('reports/full-roster/trainer-sprite-cache.json',JSON.stringify({source:trainerSpriteSource,requested:files.length,downloaded:saved.length,failed,missingAssignments,sourceDirectoryError:directoryError},null,2)+'\n');
console.log('Trainer sprite cache '+saved.length+'/'+files.length+', '+missingAssignments.length+' trainers lack real art.');
