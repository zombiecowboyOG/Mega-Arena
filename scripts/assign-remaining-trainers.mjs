// Assign missing, non-exclusive Megas to stable, unique, credited trainer portraits.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {Dex} from '@pkmn/sim';
import {makeMod,customMegas,id} from '../src/roster.js';
import {buildCatalog,doublesCatalog} from '../src/builds.js';
import {validateTeam} from '../src/validation.js';
import {infinitePool} from '../src/infinite-royale.js';
import {namedInfiniteRows} from '../src/named-infinite-trainers.js';
import {trainerSpriteCandidates} from '../src/trainer-sprites.js';
import {makeTrainerTeam,trainers} from '../src/trainers.js';
import {royaleTrainers,royaleRival} from '../src/royale.js';
import {frontierBrains} from '../src/frontier.js';
import {pwtNewTrainers} from '../src/pwt-trainers.js';
import {lateBattleStates} from '../src/late-mega-mechanics.js';
import {remainingMegaEntries} from '../src/remaining-mega-entries.generated.js';
const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,catalog);
const blocked=[],verified=[];
for(const [base,stone,type,ability,stats,page] of remainingMegaEntries){
 const form=dex.species.get(base+'-Mega'),raw=dex.species.get(base);
 if(!form.exists||form.abilities[0]!==ability||Object.values(form.baseStats).join('/')!==stats.join('/')){blocked.push({base,page,reason:'Imported Mega data mismatch'});continue;}
 if(lateBattleStates.has(base)){verified.push({base,page,state:'battle-only'});continue;}
 const p=catalog.find(p=>p.id===form.id),q=doubles.find(p=>p.id===form.id);
 if(!p||!q){blocked.push({base,page,reason:'No legal preset'});continue;}
 const issues=[...validateTeam(Dex,dex,[p.set]),...validateTeam(Dex,dex,[q.set])];
 if(issues.length)blocked.push({base,page,reason:issues.join('; ')});else verified.push({base,page,state:'singles and doubles presets legal'});
}
await writeFile('reports/full-roster/preset-audit.json',JSON.stringify({verified,blocked},null,2)+'\n');
if(blocked.length)throw Error('Invalid new presets: '+JSON.stringify(blocked));
const pool=infinitePool().filter(t=>t.key.startsWith('infinite-'));
const assigned=new Set(namedInfiniteRows.map(r=>r[0]));
const unused=JSON.parse(await readFile('data/showdown-trainer-index.json','utf8')).portraits;
const usedFiles=new Set(Object.values(trainerSpriteCandidates).flatMap(cs=>cs.map(c=>c.file)));
const usedNames=new Set([...trainers,...royaleTrainers,royaleRival,...frontierBrains,...pwtNewTrainers,...namedInfiniteRows.map(r=>({name:r[1]}))].map(t=>id(t.name)));
const region=n=>n<=151?'kanto':n<=251?'johto':n<=386?'hoenn':n<=493?'sinnoh':n<=649?'unova':n<=721?'kalos':n<=809?'alola':n<=898?'galar':n<=905?'hisui':'paldea';
const generations={kanto:3,johto:4,hoenn:3,sinnoh:4,unova:5,kalos:6,alola:7,galar:8,hisui:8,paldea:9};
const roleFor={Water:'Swimmer',Fire:'Firebreather',Grass:'Gardener',Electric:'Engineer',Fighting:'Black Belt',Psychic:'Psychic',Ghost:'Hex Maniac',Flying:'Bird Keeper',Bug:'Bug Catcher',Rock:'Hiker',Ground:'Hiker',Steel:'Worker',Poison:'Roughneck',Ice:'Skier',Dark:'Punk',Fairy:'Beauty',Dragon:'Dragon Tamer',Normal:'Ace Trainer'};
const classPattern={Swimmer:/swimmer/i,Firebreather:/firebreather|kindler/i,Gardener:/gardener|aroma|florist|breeder/i,Engineer:/engineer|scientist|worker|technician/i,'Black Belt':/blackbelt|battle(?:girl|guy)|fighter|martial/i,Psychic:/psychic|channeler|medium/i,'Hex Maniac':/hexmaniac|channeler|medium/i,'Bird Keeper':/birdkeeper|skytrainer|pilot/i,'Bug Catcher':/bugcatcher|bugmaniac/i,Hiker:/hiker|backpacker|mountaineer/i,Worker:/worker|engineer|miner/i,Roughneck:/roughneck|punk|biker/i,Skier:/skier|skater|snow/i,Punk:/punk|roughneck|biker/i,Beauty:/beauty|lass|model|socialite/i,'Dragon Tamer':/dragontamer|ace|veteran/i,'Ace Trainer':/ace|cooltrainer|veteran|risingstar/i};
const generic=/^(ace|aroma|artist|backpacker|battle|beauty|biker|birdkeeper|blackbelt|bugcatcher|channeler|clerk|collector|cooltrainer|cowgirl|cyclist|doctor|engineer|firebreather|fisher|gardener|gentleman|guitarist|hiker|hexmaniac|idol|janitor|lass|maid|medium|model|musician|ninja|nurse|officeworker|pokefan|pokemonbreeder|pokemaniac|psychic|punk|ranger|reporter|researcher|risingstar|roughneck|sailor|schoolkid|scientist|sightseer|skater|skier|socialite|swimmer|teacher|tourist|trainer|veteran|waiter|waitress|worker|youngster|dragontamer)/i;
const current=JSON.parse((await readFile('src/remaining-trainers.generated.js','utf8')).split('export const remainingTrainerRows=')[1].trim().replace(/;$/,''));
const rows=[...current],assignments=[];
let serial=0;
const syllables=['Ari','Bel','Cor','Dara','El','Fenn','Galen','Hale','Ira','Jori','Kalen','Lumi','Mara','Neri','Oren','Pella','Quin','Rhea','Soren','Talia','Una','Vela','Wren','Xan','Yara','Zev'];
const endings=['den','lyn','ric','wen','an','elle','is','on','a','or','eth','ine','us','ra','in','el','io','en','as','ael'];
for(const t of pool.filter(t=>!assigned.has(t.preferredMega)).sort((a,b)=>a.preferredMega.localeCompare(b.preferredMega))){
 const p=catalog.find(p=>p.id===t.preferredMega);if(!p)throw Error('No ace build '+t.preferredMega);
 const reg=region(p.num),role=roleFor[p.types[0]]||'Ace Trainer',re=classPattern[role];
 const hash=[...t.preferredMega].reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,0);
 const options=unused.filter(([file,artist])=>artist&&!usedFiles.has(file)).map(([file,artist])=>({file,artist,score:(re?.test(file)?100:0)+(generic.test(file)?45:0)+(file.includes('-gen'+generations[reg])?20:0)-(file.includes('-masters')?10:0)+([...file].reduce((n,c)=>(Math.imul(n,33)+c.charCodeAt(0))>>>0,hash)%13)})).sort((a,b)=>b.score-a.score||a.file.localeCompare(b.file));
 if(!options.length)throw Error('Not enough unique source portraits for '+t.preferredMega);
 const {file,artist}=options[0];usedFiles.add(file);
 let name;do{const n=hash+serial++;name=syllables[n%syllables.length]+endings[Math.floor(n/syllables.length)%endings.length];}while(usedNames.has(id(name)));usedNames.add(id(name));
 rows.push([t.preferredMega,name,role,reg,file,artist]);assignments.push({mega:t.preferredMega,trainer:name,role,region:reg,portrait:file,artist});
}
await writeFile('src/remaining-trainers.generated.js','// Generated stable trainer identities; original Arena adaptations with unmodified credited portraits.\nexport const remainingTrainerRows='+JSON.stringify(rows,null,2)+';\n');
await writeFile('reports/full-roster/trainer-assignments.json',JSON.stringify({totalNew:assignments.length,assignments},null,2)+'\n');
console.log('Assigned '+assignments.length+' additional unique Mega trainers');
