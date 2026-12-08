import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
const name=process.env.LUVDISC_FINAL_FOCUS,format=process.env.LUVDISC_FINAL_FORMAT,variant=process.env.LUVDISC_FINAL_VARIANT;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Luvdisc offensive and damage-transfer matched review '+name+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const focus=name+'mega',offset=format==='doubles'?100000:0;
 const m=customMegas.find(m=>id(m.name)===focus);assert.ok(m);
 const spreads={tank:[43,20,145,30,145,47],offense:[43,20,55,130,60,122]};
 const [spread,kind]=variant==='control'?['original','control']:variant.split('-');
 const stats=spreads[spread];if(stats){const old=m.stats;m.stats=Object.fromEntries(['hp','atk','def','spa','spd','spe'].map((k,i)=>[k,stats[i]]));assert.equal(m.stats.hp,old.hp);assert.equal(Object.values(m.stats).reduce((a,b)=>a+b,0),Object.values(old).reduce((a,b)=>a+b,0));}
 if(kind==='triage')m.ability='Triage';
 const mod=makeMod(Dex);
 if(['drain','redirect','guarded','toxic'].includes(kind)){
  const a=mod.Abilities.soulmate;delete a.onResidual;delete a.onResidualOrder;
  if(kind==='drain'){
   a.desc='Luvdisc and its active ally recover 25% of damage they individually deal to opponents.';a.shortDesc=a.desc;
   a.onAnyDamagingHit=function(damage,target,source,move){const holder=this.effectState.target;if(!holder.hp||!holder.isActive||!source?.hp||source.side!==holder.side||target.side===source.side||!source.isActive||damage<=0)return;this.add('-activate',holder,'ability: Soulmate');this.heal(damage/4,source,holder);};
  }else if(kind==='toxic'){
   m.ability='Toxic Love';
   mod.Pokedex[focus].abilities={0:'Toxic Love'};
   mod.Abilities.toxiclove={name:'Toxic Love',num:-148,gen:9,desc:'An active ally takes the direct damage from opposing attacks that would hit Luvdisc, calculated using Luvdisc’s defenses. No effect without an active ally.',shortDesc:'Transfers incoming attack damage to an ally.',flags:{breakable:1},
    onDamagePriority:-100,
    onDamage(damage,target,source,effect){if(!damage||!source||source.side===target.side||effect?.effectType!=='Move'||effect.category==='Status')return;const ally=target.side.active.find(p=>p&&p!==target&&p.hp&&!p.fainted);if(!ally)return;this.add('-activate',target,'ability: Toxic Love');this.directDamage(damage,ally,source,this.effect);return 0;}
   };
  }else{
   a.desc='Constant Rage Powder: redirects eligible opposing single-target moves aimed at its ally to Luvdisc, with standard Rage Powder immunities.'+(kind==='guarded'?' Redirected attacks deal 25% less damage.':'');a.shortDesc=a.desc;
   a.onFoeRedirectTargetPriority=1;
   a.onFoeRedirectTarget=function(target,source,source2,move){const holder=this.effectState.target;if(!holder.hp||!holder.isActive||target===holder||target.side!==holder.side||source.side===holder.side||!['normal','adjacentFoe','any','randomNormal'].includes(move.target))return;const result=Dex.data.Moves.ragepowder.condition.onFoeRedirectTarget.call(this,target,source,source2,move);if(result===holder){this.add('-activate',holder,'ability: Soulmate');this.effectState.redirectTurn=this.turn;this.effectState.redirectSource=source;this.effectState.redirectMove=move.id;return holder;}};
   if(kind==='guarded'){
    a.onSourceModifyDamage=function(damage,source,target,move){if(this.effectState.redirectTurn===this.turn&&this.effectState.redirectSource===source&&this.effectState.redirectMove===move.id){this.add('-activate',target,'ability: Soulmate Guard');return this.chainModify(.75);}};
    a.onAnyAfterMove=function(pokemon){if(this.effectState.redirectSource===pokemon){delete this.effectState.redirectSource;delete this.effectState.redirectMove;}};
   }
  }
 }
 const dex=Dex.mod('megaarena',mod),singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles),original=builds.find(p=>p.id===focus);assert.ok(original);
 assert.deepEqual(dex.species.get(original.label).baseStats,m.stats);
 const baseline=JSON.parse(readFileSync(new URL('../reports/hoenn-batch-5/league-v2-'+focus+'-'+format+'-initial.json',import.meta.url),'utf8'));
 assert.equal(baseline.sourceCommit,'9ed784b6a4bd0f1a6981a7541b4d06678df5cd2b');
 const reference=baseline.results.find(r=>r.format===format),panel=baseline.panel.panel;
 const set=structuredClone(reference.set),pool=poolFor(Dex,Dex.species.get(set.species));
 const choose=names=>{const n=names.find(n=>pool.has(id(n))&&dex.moves.get(n).exists);assert.ok(n,names.join(', '));return n;};
 const change=(moves,nature,evs)=>{set.moves=moves.map(n=>choose(Array.isArray(n)?n:[n]));if(nature)set.nature=nature;if(evs)set.evs=evs;set.ivs={...set.ivs,atk:set.moves.some(n=>dex.moves.get(n).category==='Physical')?31:0};};
 if(spread==='tank'){set.nature='Bold';set.evs={hp:252,def:252,spd:4};}
 if(spread==='offense')change(format==='singles'?[[ 'Hydro Pump','Surf','Scald'],'Draining Kiss','Ice Beam','Wish']:['Scald','Draining Kiss','Ice Beam','Protect'],'Modest',{spa:252,spe:252,hp:4});
 if(kind==='triage'&&format==='doubles'&&spread!=='offense')change(['Draining Kiss','Charm','Heal Pulse','Protect'],set.nature,set.evs);
 requireValidTeam(Dex,dex,[set]);
 const focusTeams=reference.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[set,...t.slice(1)]));
 const opponents=reference.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));
 assert.deepEqual(opponents,reference.opponentTeamSets);
 assert.deepEqual(focusTeams.map(t=>t.slice(1)),reference.focusTeamSets.map(t=>t.slice(1)));
 const p={...original,set},rows=[],errors=[];
 for(let i=0;i<100;i++){
  const index=i%panel.length,round=Math.floor(i/panel.length),lineup=(index+round*3)%focusTeams.length;
  const random=rng(527193+offset+i*1109),seed=Array.from({length:4},()=>Math.floor(random()*65536));
  assert.deepEqual(seed,reference.rows[i].seed);assert.equal(panel[index],reference.rows[i].opponent);assert.equal(lineup,reference.rows[i].lineup);
  const utility={moves:{},soulmateActivations:0,toxicLoveActivations:0,guardActivations:0};
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),previewLeads1:null,onEvent:line=>{
    const [,kind,actor='',details='']=line.split('|');
    if(kind==='move'&&actor.startsWith('p1')&&id(actor.split(': ')[1]||'').startsWith(id(set.species)))utility.moves[details]=(utility.moves[details]||0)+1;
    if(kind==='-activate'&&actor.startsWith('p1')&&details==='ability: Soulmate')utility.soulmateActivations++;
    if(kind==='-activate'&&actor.startsWith('p1')&&details==='ability: Toxic Love')utility.toxicLoveActivations++;
    if(kind==='-activate'&&actor.startsWith('p1')&&details==='ability: Soulmate Guard')utility.guardActivations++;
   }});
   rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const utility={moves:{},soulmateActivations:0,toxicLoveActivations:0,guardActivations:0};for(const r of rows){for(const [k,v] of Object.entries(r.utility.moves))utility.moves[k]=(utility.moves[k]||0)+v;utility.soulmateActivations+=r.utility.soulmateActivations;utility.toxicLoveActivations+=r.utility.toxicLoveActivations;utility.guardActivations+=r.utility.guardActivations;}
 const result={focus,format,variant,megaStats:m.stats,megaAbility:m.ability,abilityTrial:variant,set,partners:[],panel,...summarize(rows),utility,errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 if(variant==='control'){assert.equal(result.wins,reference.wins);assert.equal(result.losses,reference.losses);assert.equal(result.limited,reference.limited);}
 mkdirSync('out',{recursive:true});writeFileSync('out/'+name+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 console.log('LUVDISC_FINAL '+JSON.stringify({focus,format,variant,wins:result.wins,losses:result.losses,limited:result.limited,set,utility,rolePerformance:result.rolePerformance}));
});
