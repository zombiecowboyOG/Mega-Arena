// Fetch a pinned Git tree, bulk-checkout only the static Gen V-style PNGs, validate and commit the original bytes.
import {execFileSync} from 'node:child_process';
import {mkdir,readFile,writeFile,mkdtemp,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import {Dex} from '@pkmn/sim';
import {pokeapiRows} from '../src/pokeapi-sprite-index.js';
import {pokeapiSpriteRevision,pokeapiFile,pokeapiSpriteTarget} from '../src/pokeapi-sprites.js';
import {customMegas,makeMod} from '../src/roster.js';
import {buildCatalog} from '../src/builds.js';
import {spriteURL} from '../src/protocol.js';
const output=resolve('public/pokeapi-sprites'),reportDir=resolve('reports/sprite-migration');
await mkdir(output,{recursive:true});await mkdir(reportDir,{recursive:true});
const temp=await mkdtemp(join(tmpdir(),'arena-pokeapi-'));
const git=(args,opts={})=>execFileSync('git',['-C',temp,...args],{encoding:'utf8',maxBuffer:64*1024*1024,...opts});
const root='sprites/pokemon/',bw=root+'versions/generation-v/black-white/';
const gitBlob=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
function decode(bytes){
 const p=PNG.sync.read(bytes);
 if(p.width!==96||p.height!==96)throw Error('Not a 96x96 Gen V-style canvas: '+p.width+'x'+p.height);
 let visible=false,transparent=false;
 for(let i=3;i<p.data.length;i+=4){if(p.data[i])visible=true;else transparent=true}
 if(!visible||!transparent)throw Error('Blank or opaque sprite');
 return p;
}
function visiblePixels(p){
 let x0=p.width,y0=p.height,x1=-1,y1=-1;
 for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++)if(p.data[(y*p.width+x)*4+3]){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
 if(x1<0)return '';
 const w=x1-x0+1,h=y1-y0+1,b=Buffer.alloc(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const src=((y+y0)*p.width+x+x0)*4,dst=(y*w+x)*4;if(p.data[src+3])p.data.copy(b,dst,src,src+4);}
 return w+'x'+h+':'+digest(b);
}
try{
 git(['init','-q']);git(['remote','add','origin','https://github.com/PokeAPI/sprites.git']);git(['config','remote.origin.promisor','true']);git(['config','remote.origin.partialclonefilter','blob:none']);
 git(['-c','protocol.version=2','fetch','--depth=1','--filter=blob:none','origin',pokeapiSpriteRevision],{stdio:['ignore','inherit','inherit']});
 const tree=new Map(git(['ls-tree','-r',pokeapiSpriteRevision,'--','sprites/pokemon']).trim().split('\n').map(l=>{const [meta,path]=l.split('\t');return [path,meta?.split(' ')[2]];}));
 const jobs=[];
 for(const [num,name] of pokeapiRows)for(const back of [false,true])for(const shiny of [false,true]){
  const relative=(back?'back/':'')+(shiny?'shiny/':'')+num+'.png';
  const options=[...(num<=649?[bw+relative,root+relative]:[root+relative,bw+relative])].filter(p=>tree.has(p));
  jobs.push({num,name,back,shiny,file:pokeapiFile(num,back,shiny),options:[...new Map(options.map(p=>[tree.get(p),p])).values()]});
  // Keep official Black & White PNG preference when both paths refer to the same blob.
  jobs[jobs.length-1].options=options.filter((p,i)=>options.findIndex(q=>tree.get(q)===tree.get(p))===i);
 }
 const wanted=new Set(jobs.flatMap(j=>j.options));
 if(wanted.size<3000)throw Error('Unexpected source coverage: '+wanted.size);
 await writeFile(join(temp,'paths.txt'),[...wanted].join('\n')+'\n');
 git(['checkout',pokeapiSpriteRevision,'--pathspec-from-file='+join(temp,'paths.txt')],{stdio:['ignore','inherit','inherit']});
 const installed=[],missing=[],invalid=[],metadata={};
 for(const job of jobs){
  let accepted=false;
  for(const path of job.options){
   try{const bytes=await readFile(join(temp,path));if(gitBlob(bytes)!==tree.get(path))throw Error('Blob hash mismatch');decode(bytes);await writeFile(join(output,job.file),bytes);installed.push(job.file);metadata[job.file]={id:job.num,form:job.name,source:path,gitBlob:tree.get(path),sha256:digest(bytes)};accepted=true;break;}
   catch(error){invalid.push({file:job.file,path,reason:String(error.message||error)});}
  }
  if(!accepted)missing.push({id:job.num,form:job.name,file:job.file,reason:job.options.length?'invalid PNG':'not present in pinned source'});
 }
 if(installed.length<3000)throw Error('Unexpected valid asset coverage: '+installed.length);
 installed.sort();
 // Never remove or rewrite approved assets in public/sprites. Only replace this separate cache.
 for(const file of await readdir(output))if(file.endsWith('.png')&&!metadata[file])await rm(join(output,file));
 await writeFile(resolve('src/pokeapi-sprite-cache.generated.js'),'// Generated from audited pinned PokéAPI PNGs.\nexport const cachedPokeapiFiles='+JSON.stringify(installed)+';\n');
 await writeFile(join(output,'credits.json'),JSON.stringify({source:'https://github.com/PokeAPI/sprites/tree/'+pokeapiSpriteRevision+'/sprites/pokemon',attribution:['Game Freak / The Pokémon Company: official Gen V artwork','Smogon community sprite projects and individual contributors: later Gen V-style pixel art','PokéAPI sprite repository: distribution and maintenance'],artistCredits:['https://www.smogon.com/forums/threads/sword-shield-sprite-project.3647722/','https://docs.google.com/spreadsheets/d/1acgzAjh0dnFRQnjZu8kSjS177rKCzpFfEHRLtwuuXRU/edit#gid=0','https://github.com/PokeAPI/sprites/blob/'+pokeapiSpriteRevision+'/README.md'],files:metadata},null,2)+'\n');
 const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);
 const coverage=[];
 for(const p of catalog){
  const s=dex.species.get(p.label||p.set.species),target=pokeapiSpriteTarget(dex,s);
  const variants={};
  for(const back of [false,true])for(const shiny of [false,true]){
   const key=(back?'back':'front')+(shiny?'Shiny':'');
   const existing=spriteURL(s.name,back,{shiny,dexSpecies:s});
   const approved=existing.startsWith('./sprites/')&&(await readFile(resolve('public',existing.slice(2))).then(()=>true).catch(()=>false));
   variants[key]=approved?'approved artwork':target.id&&metadata[pokeapiFile(target.id,back,shiny)]?'cached':'unavailable';
  }
  coverage.push({species:s.name,id:target.id,marked:target.marked,variants});
 }
 // Actual old-source pixel comparison, not a claim of identical art. Test diverse families and form orientations.
 const samples=['Pikachu','Blastoise','Tyranitar','Gardevoir','Garchomp','Volcarona','Sylveon','Decidueye','Incineroar','Lycanroc-Dusk','Oricorio-Sensu','Raichu-Alola','Goodra-Hisui','Tauros-Paldea-Aqua','Dragapult','Tinkaton','Ting-Lu','Porygon-Z','Charizard-Mega-X','Gardevoir-Mega'];
 const comparisons=[];
 for(const species of samples)for(const back of [false,true]){
  const s=dex.species.get(species),target=pokeapiSpriteTarget(dex,s),file=target.id?pokeapiFile(target.id,back,false):null;
  if(!file||!metadata[file]){comparisons.push({species,back,status:'no mapped cached art'});continue;}
  const old=spriteURL(species,back,{dexSpecies:s});
  if(!old.startsWith('https://play.pokemonshowdown.com/')){comparisons.push({species,back,status:'existing protected artwork'});continue;}
  try{const response=await fetch(old,{signal:AbortSignal.timeout(5000)});if(!response.ok)throw Error('HTTP '+response.status);const prev=PNG.sync.read(Buffer.from(await response.arrayBuffer())),next=PNG.sync.read(await readFile(join(output,file)));comparisons.push({species,back,status:visiblePixels(prev)===visiblePixels(next)?'pixel-identical':'pixels differ',old,source:metadata[file].source,oldDimensions:[prev.width,prev.height],newDimensions:[next.width,next.height]});}catch(error){comparisons.push({species,back,status:'old source unavailable',reason:String(error.message||error)});}
 }
 const summary={revision:pokeapiSpriteRevision,expected:jobs.length,cached:installed.length,missing,invalid,coverage,comparisons,approvedSpritePolicy:'Preserve existing locally approved Butterfree, Raichu X/Y and Z-A sprites; use exact-form cached art for others; custom Megas keep base sprites and Mega markers; no animations or 3D renders.',comparisonNote:'Pixel comparison is a representative sample; unavailable old files or pixel differences require visual review. No claim of full visual equivalence.'};
 await writeFile(join(reportDir,'summary.json'),JSON.stringify(summary,null,2)+'\n');
 console.log('PokéAPI static cache: '+installed.length+'/'+jobs.length+'; '+missing.length+' missing; '+coverage.length+' Arena catalog forms audited. Comparison '+JSON.stringify(Object.fromEntries([...new Set(comparisons.map(x=>x.status))].map(s=>[s,comparisons.filter(x=>x.status===s).length]))));
}finally{await rm(temp,{recursive:true,force:true});}
