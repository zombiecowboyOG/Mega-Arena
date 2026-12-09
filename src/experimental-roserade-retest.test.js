import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {customMegas,id,makeMod} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {complementaryTeam} from './team-modes.js';
import {requireValidTeam} from './validation.js';
import {simulateBattle,summarize} from './playtest.js';
const focus='roserademega',format=process.env.EXPERIMENT_FORMAT,variant=process.env.EXPERIMENT_VARIANT;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
const candidates={roserademega:{stats:[60,70,85,155,125,120]}};
test('Matched creativity comparison '+focus+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const m=customMegas.find(x=>id(x.name)===focus),c=candidates[focus];assert.ok(m&&c);
 assert.deepEqual(Object.values(m.stats),c.stats,'Document stats must match live baseline');
 const offset=format==='doubles'?100000:0;
 const panel=['pidgeotmega','blazikenmega','garchompmegaz','manectricmega','ampharosmega','gardevoirmega','charizardmegax','dragalgemega','slowbromega','salamencemega','greninjamega','emboarmega','scraftymega','venusaurmega','absolmegaz','venomothmega','dugtriomega','machampmega','golemmega','tentacruelmega'].map(x=>x===focus?'charizardmegay':x);
 assert.equal(new Set(panel).size,20);assert.ok(!panel.includes(focus));
 const toxic=variant.startsWith('toxic-'),which=variant.replace(/^toxic-/,'');
 const ref=JSON.parse(readFileSync('reports/experimental-batch-6/'+focus+'-'+format+'-'+(toxic?'toxic-control':'control')+'.json','utf8'));
 assert.deepEqual(ref.panel,panel);
 const abilities={control:'Technician',puppeteer:'Poison Puppeteer',revised:'Toxic Puppeteer'};
 assert.ok(abilities[which]);
 // Construct the validated canonical mod before registering the experimental ability.
 const mod=makeMod(Dex);
 m.ability=abilities[which];
 mod.Pokedex[focus].abilities={0:m.ability};
 mod.Abilities.toxicpuppeteer={...Dex.data.Abilities.poisonpuppeteer,name:'Toxic Puppeteer',num:-990,gen:9,desc:'Opponents poisoned by this Pokemon’s moves become confused. Damaging Poison moves have twice their usual chance to poison.',shortDesc:'Poison Puppeteer; doubles poison chance on damaging Poison moves.',
 onModifyMove(move){if(move.category==='Status'||move.type!=='Poison')return;for(const secondary of move.secondaries||[]){if(['psn','tox'].includes(secondary.status)&&typeof secondary.chance==='number')secondary.chance=Math.min(100,secondary.chance*2);}},
 };
 const dex=Dex.mod('megaarena',mod);
 assert.ok(dex.abilities.get(m.ability).exists);
 const set=structuredClone(ref.set),focusTeams=ref.focusTeamSets.map(t=>requireValidTeam(Dex,dex,t)),opponents=ref.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 const p={id:focus,label:m.name,base:m.base,mega:true,megaAbility:m.ability,set,types:m.types};
 assert.equal(dex.species.get(m.name).abilities[0],m.ability);assert.deepEqual(dex.species.get(m.name).types,m.types);
 const rows=[],errors=[];for(let i=0;i<100;i++){
  const index=i%panel.length,round=Math.floor(i/panel.length),lineup=(index+round*3)%focusTeams.length,random=rng(527193+offset+i*1109),seed=Array.from({length:4},()=>Math.floor(random()*65536));
  if(ref){assert.equal(ref.rows[i].opponent,panel[index]);assert.equal(ref.rows[i].lineup,lineup);assert.deepEqual(ref.rows[i].seed,seed);}
  const utility={moves:{},abilityEvents:{},poisonEvents:0,confusionEvents:0};try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),onEvent:line=>{
    const [,kind,actor='',detail='']=line.split('|');
    if(kind==='move'&&actor.startsWith('p1')&&id(actor.split(': ')[1]||'')===id(set.species))utility.moves[detail]=(utility.moves[detail]||0)+1;
    if(kind==='-activate'&&actor.startsWith('p1')&&detail.startsWith('ability: '))utility.abilityEvents[detail]=(utility.abilityEvents[detail]||0)+1;
    if(kind==='-status'&&actor.startsWith('p2')&&['psn','tox'].includes(detail))utility.poisonEvents++;
    if(kind==='-start'&&actor.startsWith('p2')&&detail==='confusion')utility.confusionEvents++;
   }});rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const result={focus,format,variant,megaStats:m.stats,megaAbility:m.ability,megaTypes:m.types,addedMoves:m.addedMoves,set,panel,...summarize(rows),errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 mkdirSync('out',{recursive:true});writeFileSync('out/'+focus+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 const {rows:_,focusTeamSets:__,opponentTeamSets:___,...summary}=result;console.log('EXPERIMENT_RESULT '+JSON.stringify(summary));
});
