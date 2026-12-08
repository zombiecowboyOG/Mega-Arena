import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,id,occupiesMegaSlot,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog,poolFor} from './builds.js';
import {complementaryTeam} from './team-modes.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
const name=process.env.HOENN3_REVIEW_FOCUS,format=process.env.HOENN3_REVIEW_FORMAT,variant=process.env.HOENN3_REVIEW_VARIANT;
const restrictedPanel=['mewtwomegax','mewtwomegay','rayquazamega','groudonprimal','kyogreprimal'];
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
test('Third Hoenn batch matched balance review '+name+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const restricted=variant==='restricted-mega',regular=variant.startsWith('base-'),focus=restrictedPanel.includes(name)?name:name+'mega',offset=format==='doubles'?100000:0;
 const m=customMegas.find(m=>id(m.name)===focus);assert.ok(m);
 const trialStats={
  zangoose:{balanced:[73,140,90,60,75,125],bulk:[73,140,95,60,85,110]},
  cacturne:{'mixed-bulk':[70,145,105,100,105,50],'physical-bulk':[70,145,110,80,120,50],'max-physical':[70,155,110,60,130,50]},
  seviper:{'fast-mixed':[73,120,80,120,75,90],'physical-bulk':[73,150,115,65,110,45],'special-bulk':[73,65,115,150,110,45],'fast-physical':[73,140,95,60,95,95],'fast-special':[73,60,95,140,95,95]},
  lunatone:{'physical-bulk':[90,35,125,145,105,60],'slow-bulk':[90,35,135,145,105,50]}
 };
 const statKey=variant.replace(/-(toxic-chain|venom|coverage)$/,'');
 const stats=trialStats[name]?.[statKey];
 if(stats){const old=m.stats;m.stats=Object.fromEntries(['hp','atk','def','spa','spd','spe'].map((k,i)=>[k,stats[i]]));assert.equal(m.stats.hp,old.hp);assert.equal(Object.values(m.stats).reduce((a,b)=>a+b,0),Object.values(old).reduce((a,b)=>a+b,0));}
 if(name==='wailord'&&variant==='adaptability')m.ability='Adaptability';
 if(name==='seviper'&&variant.endsWith('-toxic-chain'))m.ability='Toxic Chain';
 const mod=makeMod(Dex);
 if(name==='seviper'&&variant.endsWith('-venom')){
  // Trial only: retain Merciless critical hits; damaging Poison attacks also attempt ordinary poison on surviving foes.
  const originalAbility=Dex.abilities.get('Merciless');
  mod.Abilities.merciless={inherit:true,onSourceDamagingHit(damage,target,source,move){if(source.species.id==='sevipermega'&&damage>0&&target.hp&&target.side!==source.side&&move.type==='Poison'&&move.category!=='Status')target.trySetStatus('psn',source);}};
 }
 if(name==='lunatone'&&stats){
  mod.Abilities.lunarphase.onResidual=function(pokemon){if(!pokemon.hp)return;this.effectState.newMoon=!this.effectState.newMoon;const base=pokemon.species.baseStats,stats={...base,spa:this.effectState.newMoon?base.spd:base.spa,spd:this.effectState.newMoon?base.spa:base.spd};for(const stat of ['spa','spd'])pokemon.storedStats[stat]=this.statModify(stats,pokemon.set,stat);this.add('-activate',pokemon,'ability: Lunar Phase',this.effectState.newMoon?'New Moon':'Full Moon');};
 }
 const dex=Dex.mod('megaarena',mod),singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles),original=builds.find(p=>p.id===focus);assert.ok(original,focus);assert.deepEqual(dex.species.get(original.label).baseStats,m.stats);
 const baseline=restrictedPanel.includes(name)?null:JSON.parse(readFileSync(new URL('../reports/league-v2-'+focus+'-role-v1.json',import.meta.url),'utf8'));
 if(baseline)assert.equal(baseline.sourceCommit,'7c148bd1a87d82e9c0ee3da06c871f50adcd6225');
 const reference=baseline?.results.find(r=>r.format===format),panel=restricted?restrictedPanel:baseline.panel.panel;
 const set=structuredClone(reference?.set||original.set),pool=poolFor(Dex,Dex.species.get(set.species));
 const choose=names=>{const n=names.find(n=>pool.has(id(n))&&dex.moves.get(n).exists);assert.ok(n,names.join(', '));return n;};
 const change=(moves,nature,evs)=>{set.moves=moves.map(n=>Array.isArray(n)?choose(n):n);if(nature)set.nature=nature;if(evs)set.evs=evs;set.ivs={...set.ivs,atk:set.moves.some(n=>dex.moves.get(n).category==='Physical')?31:0};};
 const partners=[],lead=null;
 if(name==='wailord'){
  if(variant==='base-specs'){set.item='Choice Specs';change(['Water Spout','Surf','Ice Beam','Hydro Pump'],'Modest',{hp:252,spa:252,spd:4});}
  if(variant==='bubble-physical')change(['Liquidation','Heavy Slam','Body Slam','Protect'],'Adamant',{hp:252,atk:252,spd:4});
 }
 if(name==='zangoose'&&regular){
  set.item='Toxic Orb';set.ability='Toxic Boost';
  change(format==='singles'?['Facade','Close Combat','Knock Off','Quick Attack']:['Facade','Close Combat','Knock Off','Protect'],'Jolly',{atk:252,spe:252,hp:4});
 }
 if(name==='cacturne'&&variant!=='control'){
  if(variant==='mixed-bulk')change(format==='singles'?['Seed Bomb','Sucker Punch','Drain Punch','Shadow Ball']:['Seed Bomb','Shadow Ball','Sucker Punch','Spiky Shield']);
  else change(format==='singles'?['Seed Bomb','Sucker Punch','Drain Punch','Knock Off']:['Seed Bomb','Drain Punch','Sucker Punch','Spiky Shield'],'Adamant',{hp:252,atk:252,spd:4});
 }
 if(name==='seviper'&&variant!=='control'){
  if(statKey==='fast-mixed')change(format==='singles'?['Sludge Bomb','Flamethrower','Earthquake','Glare']:['Sludge Bomb','Earthquake','Glare','Protect'],'Naive',{spa:252,spe:252,atk:4});
  if(statKey.includes('physical'))change(format==='singles'?['Poison Jab','Earthquake','Sucker Punch','Coil']:['Poison Jab','Earthquake','Sucker Punch','Protect'],statKey.startsWith('fast')?'Jolly':'Adamant',statKey.startsWith('fast')?{atk:252,spe:252,hp:4}:{hp:252,atk:252,spd:4});
  if(statKey.includes('special'))change(format==='singles'?['Sludge Bomb','Flamethrower','Giga Drain','Glare']:['Sludge Bomb','Flamethrower','Giga Drain','Protect'],statKey.startsWith('fast')?'Timid':'Modest',statKey.startsWith('fast')?{spa:252,spe:252,hp:4}:{hp:252,spa:252,spd:4});
  if(statKey.includes('special')){set.moves=set.moves.map(x=>x==='Giga Drain'?choose(['Giga Drain','Dark Pulse','Venoshock','Acid Spray']):x);}
  set.ivs.spe=31;
 }
 if(name==='lunatone'&&variant.endsWith('coverage'))change(format==='singles'?['Power Gem','Psychic','Earth Power','Moonlight']:['Power Gem','Psychic','Earth Power','Protect']);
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
 const result={focus,format,variant,megaStats:m.stats,megaAbility:m.ability,restricted,regular,set,lead,partners,panel,...summarize(rows),utility,errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 if(variant==='control'){assert.equal(result.wins,reference.wins);assert.equal(result.losses,reference.losses);assert.equal(result.limited,reference.limited);}
 mkdirSync('out',{recursive:true});writeFileSync('out/'+name+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 console.log('HOENN3_REVIEW '+JSON.stringify({focus,format,variant,wins:result.wins,losses:result.losses,limited:result.limited,set,utility,rolePerformance:result.rolePerformance}));
});
