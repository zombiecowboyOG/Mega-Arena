import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {customMegas,id,makeMod} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {complementaryTeam} from './team-modes.js';
import {requireValidTeam} from './validation.js';
import {simulateBattle,summarize} from './playtest.js';
const focus=process.env.EXPERIMENT_FOCUS,format=process.env.EXPERIMENT_FORMAT,variant=process.env.EXPERIMENT_VARIANT;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
const candidates={"watchogmega":{"stats":[60,95,90,95,90,90]},"stoutlandmega":{"stats":[85,140,110,45,120,100]}};
test('Matched creativity comparison '+focus+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const m=customMegas.find(x=>id(x.name)===focus),c=candidates[focus];assert.ok(m&&c);
 assert.deepEqual(Object.values(m.stats),c.stats,'Document stats must match live baseline');
 const offset=format==='doubles'?100000:0;
 const panel=['pidgeotmega','blazikenmega','garchompmegaz','manectricmega','ampharosmega','gardevoirmega','charizardmegax','dragalgemega','slowbromega','salamencemega','greninjamega','emboarmega','scraftymega','venusaurmega','absolmegaz','venomothmega','dugtriomega','machampmega','golemmega','tentacruelmega'].map(x=>x===focus?'charizardmegay':x);
 assert.equal(new Set(panel).size,20);assert.ok(!panel.includes(focus));
 const ref=JSON.parse(readFileSync('reports/unova-batch-1/'+focus+'-'+format+'-control.json','utf8'));
 assert.deepEqual(ref.panel,panel);
 const mod=makeMod(Dex);
 if(focus==='watchogmega'&&variant==='experimental'){
  mod.Abilities.lookout.onSourceModifyDamage=function(damage,source,target,move){if(move.category!=='Status'&&this.effectState.revealed?.some(r=>r.foe===source&&r.move===move.id))return this.chainModify(.5);};
  mod.Abilities.lookout.desc=mod.Abilities.lookout.desc.replace('30%','50%');
  mod.Abilities.lookout.shortDesc=mod.Abilities.lookout.shortDesc.replace('30%','50%');
 }
 const dex=Dex.mod('megaarena',mod),set=structuredClone(ref.set),opponents=ref.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 let focusTeams=structuredClone(ref.focusTeamSets);
 if(focus==='stoutlandmega'&&variant==='experimental'){
  const setter={species:'Ninetales-Alola',ability:'Snow Warning',item:'Light Clay',nature:'Timid',evs:{hp:252,spe:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Blizzard','Moonblast','Aurora Veil',format==='doubles'?'Protect':'Encore'],level:100};
  focusTeams=focusTeams.map(team=>{
   const i=team.findIndex((s,j)=>j>0&&id(dex.species.get(s.species).baseSpecies)==='ninetales');
   const next=team.slice();next.splice(i>0?i:1,1);next.splice(1,0,structuredClone(setter));return next;
  });
 }
 focusTeams=focusTeams.map(t=>requireValidTeam(Dex,dex,t));
 const p={id:focus,label:m.name,base:m.base,mega:true,megaAbility:m.ability,set,types:m.types};
 assert.deepEqual(opponents,ref.opponentTeamSets);
 assert.equal(dex.species.get(m.name).abilities[0],m.ability);assert.deepEqual(dex.species.get(m.name).types,m.types);
 const rows=[],errors=[];for(let i=0;i<100;i++){
  const index=i%panel.length,round=Math.floor(i/panel.length),lineup=(index+round*3)%focusTeams.length,random=rng(527193+offset+i*1109),seed=Array.from({length:4},()=>Math.floor(random()*65536));
  if(ref){assert.equal(ref.rows[i].opponent,panel[index]);assert.equal(ref.rows[i].lineup,lineup);assert.deepEqual(ref.rows[i].seed,seed);}
  const utility={moves:{},abilityEvents:{},poisonEvents:0,snowEvents:0};try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,...(focus==='stoutlandmega'&&variant==='experimental'?{previewLeads1:format==='doubles'?[1,2]:[2]}:{}),rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),onEvent:line=>{
    const [,kind,actor='',detail='']=line.split('|');if(kind==='-weather'&&['Snow','Snowscape'].includes(actor)&&!detail.includes('upkeep'))utility.snowEvents++;
    if(kind==='move'&&actor.startsWith('p1')&&id(actor.split(': ')[1]||'')===id(set.species))utility.moves[detail]=(utility.moves[detail]||0)+1;
    if(kind==='-activate'&&actor.startsWith('p1')&&detail.startsWith('ability: '))utility.abilityEvents[detail]=(utility.abilityEvents[detail]||0)+1;
    if(kind==='-status'&&actor.startsWith('p2')&&detail==='tox'&&line.includes('Toxic Chain'))utility.poisonEvents++;
   }});rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const result={focus,format,variant,megaStats:m.stats,megaAbility:m.ability,megaTypes:m.types,addedMoves:m.addedMoves,set,panel,...summarize(rows),errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 mkdirSync('out',{recursive:true});writeFileSync('out/'+focus+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 const {rows:_,focusTeamSets:__,opponentTeamSets:___,...summary}=result;console.log('EXPERIMENT_RESULT '+JSON.stringify(summary));
});
