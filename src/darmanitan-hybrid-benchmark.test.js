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
const candidates={"darmanitanmega":{"stats":[105,170,85,40,75,105]}};
test('Matched creativity comparison '+focus+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const m=customMegas.find(x=>id(x.name)===focus),c=candidates[focus];assert.ok(m&&c);
 assert.deepEqual(Object.values(m.stats),c.stats,'Document stats must match live baseline');
 const offset=format==='doubles'?100000:0;
 const panel=['pidgeotmega','blazikenmega','garchompmegaz','manectricmega','ampharosmega','gardevoirmega','charizardmegax','dragalgemega','slowbromega','salamencemega','greninjamega','emboarmega','scraftymega','venusaurmega','absolmegaz','venomothmega','dugtriomega','machampmega','golemmega','tentacruelmega'].map(x=>x===focus?'charizardmegay':x);
 assert.equal(new Set(panel).size,20);assert.ok(!panel.includes(focus));
 const ref=JSON.parse(readFileSync('reports/darmanitan/'+focus+'-'+format+'-physical.json','utf8'));
 assert.equal(ref.workflowRun,'48652892595');
 assert.deepEqual(ref.panel,panel);
 assert.ok(['physical','hybrid'].includes(variant));
 const dex=Dex.mod('megaarena',makeMod(Dex)),set=structuredClone(ref.set);
 if(variant==='hybrid'){
  set.nature='Naive';set.evs={atk:252,spe:252,spa:4};
  const slot=set.moves.indexOf('Rock Slide');assert.ok(slot>=0);
  set.moves[slot]=format==='singles'?'Fire Blast':'Heat Wave';
 }
 requireValidTeam(Dex,dex,[set]);
 const focusTeams=ref.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[structuredClone(set),...t.slice(1)]));
 const opponents=ref.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.deepEqual(opponents,ref.opponentTeamSets);assert.deepEqual(focusTeams.map(t=>t.slice(1)),ref.focusTeamSets.map(t=>t.slice(1)));
 const p={id:focus,label:m.name,base:m.base,mega:true,megaAbility:m.ability,set,types:m.types};
 assert.equal(dex.species.get(m.name).abilities[0],m.ability);assert.deepEqual(dex.species.get(m.name).types,m.types);
 const rows=[],errors=[];for(let i=0;i<100;i++){
  const index=i%panel.length,round=Math.floor(i/panel.length),lineup=(index+round*3)%focusTeams.length,random=rng(527193+offset+i*1109),seed=Array.from({length:4},()=>Math.floor(random()*65536));
  if(ref){assert.equal(ref.rows[i].opponent,panel[index]);assert.equal(ref.rows[i].lineup,lineup);assert.deepEqual(ref.rows[i].seed,seed);}
  const utility={moves:{},abilityEvents:{},poisonEvents:0,zenEntries:0,standardReturns:0,zenMoves:{},zenSpecialMoves:0};let inZen=false;try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),onEvent:line=>{
    const [,kind,actor='',detail='']=line.split('|');
    const focusActor=actor.startsWith('p1')&&id(actor.split(': ')[1]||'')===id(set.species);
    if(focusActor&&['switch','drag','detailschange','-formechange'].includes(kind)){
     inZen=detail.split(',')[0]==='Darmanitan-Zen-Mega';
     if(kind==='-formechange'&&inZen)utility.zenEntries++;
     if(kind==='-formechange'&&detail==='Darmanitan-Mega')utility.standardReturns++;
    }
    if(focusActor&&kind==='move'&&inZen){utility.zenMoves[detail]=(utility.zenMoves[detail]||0)+1;if(dex.moves.get(detail).category==='Special')utility.zenSpecialMoves++;}
    if(kind==='move'&&actor.startsWith('p1')&&id(actor.split(': ')[1]||'')===id(set.species))utility.moves[detail]=(utility.moves[detail]||0)+1;
    if(kind==='-activate'&&actor.startsWith('p1')&&detail.startsWith('ability: '))utility.abilityEvents[detail]=(utility.abilityEvents[detail]||0)+1;
    if(kind==='-status'&&actor.startsWith('p2')&&detail==='tox'&&line.includes('Toxic Chain'))utility.poisonEvents++;
   }});rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const result={focus,format,variant,megaStats:m.stats,megaAbility:m.ability,megaTypes:m.types,addedMoves:m.addedMoves,set,panel,zenEntries:rows.reduce((a,r)=>a+r.utility.zenEntries,0),zenBattles:rows.filter(r=>r.utility.zenEntries>0).length,standardReturns:rows.reduce((a,r)=>a+r.utility.standardReturns,0),zenSpecialMoves:rows.reduce((a,r)=>a+r.utility.zenSpecialMoves,0),zenSpecialBattles:rows.filter(r=>r.utility.zenSpecialMoves>0).length,...summarize(rows),errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 mkdirSync('out',{recursive:true});writeFileSync('out/'+focus+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 const {rows:_,focusTeamSets:__,opponentTeamSets:___,...summary}=result;console.log('EXPERIMENT_RESULT '+JSON.stringify(summary));
});
