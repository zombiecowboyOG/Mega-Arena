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
const candidates={"empoleonmega":{"ability":"Lightning Rod","stats":[84,96,108,141,121,80]},"bibarelmega":{"types":["Water","Ground"],"stats":[79,105,95,65,95,71]},"roserademega":{"ability":"Poison Puppeteer","stats":[60,70,85,155,125,120]},"mothimmega":{"ability":"Dancer","stats":[70,104,65,129,60,96]},"ambipommega":{"types":["Normal","Fighting"],"stats":[75,130,86,60,91,140]}};
test('Matched creativity comparison '+focus+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const m=customMegas.find(x=>id(x.name)===focus),c=candidates[focus];assert.ok(m&&c);
 assert.deepEqual(Object.values(m.stats),c.stats,'Document stats must match live baseline');
 const offset=format==='doubles'?100000:0;
 const panel=['pidgeotmega','blazikenmega','garchompmegaz','manectricmega','ampharosmega','gardevoirmega','charizardmegax','dragalgemega','slowbromega','salamencemega','greninjamega','emboarmega','scraftymega','venusaurmega','absolmegaz','venomothmega','dugtriomega','machampmega','golemmega','tentacruelmega'].map(x=>x===focus?'charizardmegay':x);
 assert.equal(new Set(panel).size,20);assert.ok(!panel.includes(focus));
 const reference=variant==='partner-experimental'?'partner-control':variant==='toxic-experimental'?'toxic-control':'control';
 const path='out/'+focus+'-'+format+'-'+reference+'.json';
 const ref=['control','partner-control'].includes(variant)?null:JSON.parse(readFileSync(path,'utf8'));
 if(ref)assert.deepEqual(ref.panel,panel);
 if(['experimental','ground-stab','toxic-experimental','partner-experimental'].includes(variant)){if(c.ability)m.ability=c.ability;if(c.types)m.types=c.types;}
 assert.ok(Dex.abilities.get(m.ability).exists,'Candidate ability is missing: '+m.ability);
 const dex=Dex.mod('megaarena',makeMod(Dex));let set,focusTeams,opponents,p;
 if(!ref){
  const singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles);
  const base=builds.find(x=>x.id===focus);assert.ok(base);
  const make=(key,seed)=>requireValidTeam(Dex,dex,complementaryTeam(dex,builds,key,6,rng(seed+offset),format));
  focusTeams=Array.from({length:10},(_,i)=>make(focus,714339+i*193));opponents=panel.map((key,i)=>make(key,418927+i*293));
  if(variant==='partner-control')focusTeams=focusTeams.map(team=>{const partner={species:'Volcarona',ability:'Flame Body',item:'Heavy-Duty Boots',nature:'Timid',evs:{spa:252,spe:252,spd:4},ivs:{hp:31,atk:0,def:31,spa:31,spd:31,spe:31},moves:['Quiver Dance','Fiery Dance','Rage Powder','Protect'],level:100};const existing=team.findIndex((x,i)=>i>0&&id(x.species)==='volcarona');const rest=team.slice();rest.splice(existing<0?1:existing,1);rest.splice(1,0,partner);return requireValidTeam(Dex,dex,rest);});
  set=structuredClone(focusTeams[0][0]);assert.ok(focusTeams.every(t=>JSON.stringify(t[0])===JSON.stringify(set)));
  p={...base,set};
 }else{
  set=structuredClone(ref.set);const pool=poolFor(Dex,Dex.species.get(set.species));const choose=names=>{const n=names.find(n=>pool.has(id(n))&&dex.moves.get(n).exists);assert.ok(n,names.join(', '));return n;};
  if(variant==='ground-stab'){set.moves=format==='singles'?['Swords Dance',choose(['Liquidation','Waterfall']),'Aqua Jet',choose(['Bulldoze'])]:['Swords Dance',choose(['Liquidation','Waterfall']),choose(['Bulldoze']),'Protect'];}
  if(variant==='toxic-control'||variant==='toxic-experimental'){set.moves=format==='singles'?['Magical Leaf','Sludge Bomb',choose(['Toxic']),'Sleep Powder']:['Magical Leaf','Sludge Bomb',choose(['Toxic']),'Protect'];}
  requireValidTeam(Dex,dex,[set]);
  focusTeams=ref.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[set,...t.slice(1)]));opponents=ref.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
  assert.deepEqual(opponents,ref.opponentTeamSets);assert.deepEqual(focusTeams.map(t=>t.slice(1)),ref.focusTeamSets.map(t=>t.slice(1)));
  p={id:focus,label:m.name,base:m.base,mega:true,megaAbility:m.ability,set,types:m.types};
 }
 assert.equal(dex.species.get(m.name).abilities[0],m.ability);assert.deepEqual(dex.species.get(m.name).types,m.types);
 const rows=[],errors=[];for(let i=0;i<100;i++){
  const index=i%panel.length,round=Math.floor(i/panel.length),lineup=(index+round*3)%focusTeams.length,random=rng(527193+offset+i*1109),seed=Array.from({length:4},()=>Math.floor(random()*65536));
  if(ref){assert.equal(ref.rows[i].opponent,panel[index]);assert.equal(ref.rows[i].lineup,lineup);assert.deepEqual(ref.rows[i].seed,seed);}
  const utility={moves:{},abilityEvents:{},poisonEvents:0};try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),onEvent:line=>{
    const [,kind,actor='',detail='']=line.split('|');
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
