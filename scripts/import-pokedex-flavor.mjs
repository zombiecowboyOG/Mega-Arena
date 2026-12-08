// Source: https://github.com/PokeAPI/pokeapi/tree/5787c890a4d0650e4c624bf1d17e5e7286b4500c/data/v2/csv
// The latest available English species entry is shared by alternate forms;
// custom and official Mega forms are explicitly labeled with Arena metadata.
import {writeFile} from 'node:fs/promises';
const revision='5787c890a4d0650e4c624bf1d17e5e7286b4500c';
const url='https://raw.githubusercontent.com/PokeAPI/pokeapi/'+revision+'/data/v2/csv/pokemon_species_flavor_text.csv';
let csv,last;
for(let i=0;i<3;i++){try{const r=await fetch(url,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('HTTP '+r.status);csv=await r.text();break;}catch(e){last=e;}}
if(!csv)throw Error('Pokédex species descriptions unavailable: '+last?.message);
function* parse(s){
 let row=[],cell='',quoted=false;
 for(let i=0;i<s.length;i++){
  const c=s[i];
  if(c==='"'){if(quoted&&s[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}
  else if(c===','&&!quoted){row.push(cell);cell='';}
  else if(c==='\n'&&!quoted){row.push(cell.replace(/\r$/,''));yield row;row=[];cell='';}
  else cell+=c;
 }
 if(quoted)throw Error('Invalid flavor CSV');
 if(cell||row.length)yield [...row,cell];
}
const rows=parse(csv),header=rows.next().value;
if(header.join(',')!=='species_id,version_id,language_id,flavor_text')throw Error('Unexpected flavor CSV schema: '+header.join(','));
const data={},versions={};
for(const [species,version,lang,entry] of rows){
 if(lang!=='9'||!entry||Number(version)<(versions[species]||0))continue;
 const text=entry.replace(/\s+/g,' ').trim();
 if(!text)continue;
 data[species]=text;versions[species]=Number(version);
}
if(Object.keys(data).length<1000||!data['1']||!data['25']||!data['1025'])throw Error('Incomplete Pokédex text coverage: '+Object.keys(data).length);
await writeFile(new URL('../src/pokedex-flavor.generated.js',import.meta.url),'// Generated from PokéAPI '+revision+'; do not edit.\nexport const pokemonFlavor='+JSON.stringify(data)+';\n');
console.log('POKEDEX_FLAVOR_COVERAGE '+Object.keys(data).length+' English species entries');
