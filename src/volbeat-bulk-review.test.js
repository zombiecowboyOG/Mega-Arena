import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,occupiesMegaSlot,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {complementaryTeam} from './team-modes.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
const name=process.env.VOLBEAT_BULK_FOCUS,format=process.env.VOLBEAT_BULK_FORMAT,variant=process.env.VOLBEAT_BULK_VARIANT;
const restrictedPanel=['mewtwomegax','mewtwomegay','rayquazamega','groudonprimal','kyogreprimal'];
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Volbeat matched defensive redistribution trial '+name+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const restricted=variant==='restricted-mega',regular=['base-guts','base-sash'].includes(variant),focus=restrictedPanel.includes(name)?name:name+'mega',offset=format==='doubles'?100000:0;
 const distributions={
  control:{hp:65,atk:73,def:95,spa:97,spd:95,spe:105},
  balanced:{hp:65,atk:53,def:120,spa:97,spd:120,spe:75},
  physical:{hp:65,atk:53,def:135,spa:97,spd:105,spe:75},
  special:{hp:65,atk:53,def:105,spa:97,spd:135,spe:75},
  'max-bulk':{hp:65,atk:43,def:135,spa:87,spd:135,spe:65}
 };
 const key=variant.replace(/-(bulk|partner)$/,'')==='max'?'max-bulk':variant.replace(/-(bulk|partner)$/,'');
 const m=customMegas.find(m=>id(m.name)===focus);assert.equal(m.ability,'Prankster');assert.deepEqual(m.stats,distributions.control);
 m.stats={...distributions[key]};assert.equal(m.stats.hp,65);assert.equal(Object.values(m.stats).reduce((a,b)=>a+b,0),530);
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles),original=builds.find(p=>p.id===focus);assert.ok(original,focus);assert.deepEqual(dex.species.get(original.label).baseStats,m.stats);
 const baseline=restrictedPanel.includes(name)?null:JSON.parse(readFileSync(new URL('../reports/league-v2-'+focus+'-role-v1.json',import.meta.url),'utf8'));
 if(baseline)assert.equal(baseline.sourceCommit,'535f59ae2c3e069c3f43f72a84ceb6ba20669fdd');
 const reference=baseline?.results.find(r=>r.format===format),panel=restricted?restrictedPanel:baseline.panel.panel;
 const set=structuredClone(reference?.set||original.set),pool=poolFor(Dex,Dex.species.get(set.species));
 const choose=names=>{const n=names.find(n=>pool.has(id(n))&&dex.moves.get(n).exists);assert.ok(n,names.join(', '));return n;};
 const change=(moves,nature,evs)=>{set.moves=moves.map(n=>Array.isArray(n)?choose(n):n);if(nature)set.nature=nature;if(evs)set.evs=evs;set.ivs={...set.ivs,atk:set.moves.some(n=>dex.moves.get(n).category==='Physical')?31:0};};
 const mk=(species,ability,item,nature,evs,moves,atk=31)=>({species,ability,item,nature,evs,moves,level:100,ivs:{hp:31,atk,def:31,spa:31,spd:31,spe:31}});
 const partnerSets={
  rain:mk('Pelipper','Drizzle','Damp Rock','Bold',{hp:252,def:252,spd:4},['Hurricane','Weather Ball','Tailwind','Protect'],0),
  redirect:mk('Amoonguss','Regenerator','Rocky Helmet','Calm',{hp:252,spd:252,def:4},['Rage Powder','Spore','Pollen Puff','Protect'],0),
  hazards:mk('Corviknight','Pressure','Leftovers','Impish',{hp:252,def:252,spd:4},['Defog','Roost','Body Press','Brave Bird']),
  offense:mk('Garchomp','Rough Skin','Life Orb','Jolly',{atk:252,spe:252,hp:4},['Dragon Claw','Stomping Tantrum','Rock Slide','Protect']),
 };
 let partners=[],lead=null;
 assert.equal(name,'volbeat');
 if(format==='doubles'&&variant.endsWith('-bulk')&&variant!=='max-bulk')change(set.moves,'Bold',{hp:252,def:128,spd:128});
 if(format==='doubles'&&variant.endsWith('-partner')){partners=[partnerSets.offense];lead=[1,2];}
 if(regular)assert.ok(!occupiesMegaSlot(dex,set));
 requireValidTeam(Dex,dex,[set]);
 const make=(key,seed)=>requireValidTeam(Dex,dex,complementaryTeam(dex,builds,key,6,rng(seed+offset),format));
 const baseTeams=reference?.focusTeamSets||Array.from({length:10},(_,i)=>make(focus,714339+i*193));
 const focusTeams=baseTeams.map(t=>{
  const rest=t.slice(1);
  for(const partner of partners){const index=rest.findIndex(x=>id(x.species)===id(partner.species));if(index>=0)rest.splice(index,1);}
  while(rest.length>5-partners.length)rest.shift();
  return requireValidTeam(Dex,dex,[set,...partners,...rest]);
 });
 const opponents=restricted?panel.map((key,i)=>make(key,418927+i*293)):reference.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 if(!restricted)assert.deepEqual(opponents,reference.opponentTeamSets);
 if(!partners.length)assert.deepEqual(focusTeams.map(t=>t.slice(1)),baseTeams.map(t=>t.slice(1)));
 const p=regular?{...original,id:name,label:set.species,mega:false,megaAbility:null,set}:{...original,set};
 const rows=[],errors=[];
 for(let i=0;i<100;i++){
  const index=i%panel.length,round=Math.floor(i/panel.length),lineup=(index+round*3)%focusTeams.length;
  const random=rng(527193+offset+i*1109),seed=Array.from({length:4},()=>Math.floor(random()*65536));
  if(!restricted){assert.deepEqual(seed,reference.rows[i].seed);assert.equal(panel[index],reference.rows[i].opponent);assert.equal(lineup,reference.rows[i].lineup);}
  const utility={moves:{},defeatistTurns:0,focusFaints:0,weatherDamage:0,hazardDamage:0};
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),previewLeads1:lead,onEvent:line=>{
    const [,kind,actor='',details='']=line.split('|');
    if(!actor.startsWith('p1')||!id(actor.split(': ')[1]||'').startsWith(id(set.species)))return;
    if(kind==='move')utility.moves[details]=(utility.moves[details]||0)+1;
    if(kind==='faint')utility.focusFaints++;
    if(kind==='-damage'&&/\[from\] (Sandstorm|Hail)/i.test(line))utility.weatherDamage++;
    if(kind==='-damage'&&/\[from\] (Stealth Rock|Spikes)/i.test(line))utility.hazardDamage++;
   }});
   rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const utility={moves:{},focusFaints:0,weatherDamage:0,hazardDamage:0};
 for(const r of rows){for(const [k,v] of Object.entries(r.utility.moves))utility.moves[k]=(utility.moves[k]||0)+v;for(const k of ['focusFaints','weatherDamage','hazardDamage'])utility[k]+=r.utility[k];}
 const result={focus,format,variant,megaStats:m.stats,restricted,regular,set,lead,partners,panel,...summarize(rows),utility,errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 if(variant==='control'){assert.equal(result.wins,reference.wins);assert.equal(result.losses,reference.losses);assert.equal(result.limited,reference.limited);}
 mkdirSync('out',{recursive:true});writeFileSync('out/'+name+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 console.log('VOLBEAT_BULK '+JSON.stringify({focus,format,variant,wins:result.wins,losses:result.losses,limited:result.limited,set,utility,rolePerformance:result.rolePerformance}));
});
