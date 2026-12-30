// Optional separate inspection export. Native gameplay sprites remain the source of truth.
// Usage: node scripts/export-custom-pixel-previews.mjs [output-directory]
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {PNG} from 'pngjs';
const root=new URL('../',import.meta.url);
const text=await readFile(new URL('src/protocol.js',root),'utf8');
const declaration=text.split('\n').find(l=>l.startsWith('const customBattleSprites=new Map('));
if(!declaration)throw Error('Custom sprite registry not found; update preview exporter.');
const keys=[...declaration.matchAll(/\['[^']+','([^']+)'\]/g)].map(m=>m[1]);
if(!keys.length||new Set(keys).size!==keys.length)throw Error('Invalid registry');
const target=resolve(process.argv[2]||'sprite-previews-3x');
await mkdir(target,{recursive:true});
let count=0;
for(const key of keys)for(const suffix of ['','-back','-shiny','-back-shiny']){
 const name=key+suffix+'.png';
 const input=PNG.sync.read(await readFile(new URL('public/sprites/'+name,root)));
 const out=new PNG({width:input.width*3,height:input.height*3});
 for(let y=0;y<out.height;y++)for(let x=0;x<out.width;x++){
  const i=(Math.floor(y/3)*input.width+Math.floor(x/3))*4;
  input.data.copy(out.data,(y*out.width+x)*4,i,i+4);
 }
 const bytes=PNG.sync.write(out,{colorType:6});
 const check=PNG.sync.read(bytes);
 if(!check.data.equals(out.data))throw Error('PNG round-trip changed '+name);
 await writeFile(resolve(target,name),bytes);count++;
}
console.log('Exported '+count+' exact 3× previews for '+keys.length+' custom Mega forms. No source PNGs changed.');
