import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {Dex,BattleStreams,Teams} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {simulateBattle,summarize} from './playtest.js';
import {requireValidTeam} from './validation.js';
const variant=process.env.JOHTO2_FINAL_VARIANT,name=process.env.JOHTO2_FINAL_FOCUS,format=process.env.JOHTO2_FINAL_FORMAT;
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
const guards=new Set(['protect','detect','kingsshield','spikyshield','banefulbunker','obstruct','silktrap','burningbulwark','maxguard','endure','wideguard','quickguard','craftyshield','matblock','substitute']);
function revisedReef(original){
 return {...original,desc:'Restores 20% of maximum HP at the end of a turn without direct attack damage. Cannot recover on turns it uses a protection move or Substitute, or has a Substitute at any point.',shortDesc:'Heals 20% without direct attack damage; no recovery through protection or Substitute.',
  onStart(pokemon){this.effectState.attacked=false;this.effectState.guarded=!!pokemon?.volatiles?.substitute;},
  onBeforeTurn(pokemon){if(pokemon?.volatiles?.substitute)this.effectState.guarded=true;},
  onBeforeMovePriority:100,
  onBeforeMove(pokemon,target,move){if(guards.has(move.id)||pokemon.volatiles?.substitute)this.effectState.guarded=true;},
  onTryHitPriority:100,
  onTryHit(target){if(target.volatiles?.substitute)this.effectState.guarded=true;},
  onDamagePriority:-100,
  onDamage(damage,target,source,effect){if(damage>0&&source&&source!==target&&effect?.effectType==='Move'&&effect.category!=='Status')this.effectState.attacked=true;},
  onResidualOrder:28,
  onResidual(pokemon){if(!this.effectState.attacked&&!this.effectState.guarded&&!pokemon.volatiles?.substitute&&pokemon.hp<pokemon.maxhp)this.heal(pokemon.baseMaxhp/5,pokemon,pokemon);this.effectState.attacked=false;this.effectState.guarded=!!pokemon.volatiles?.substitute;}
 };
}
const reefMod=()=>{const m=makeMod(Dex);m.Abilities.reefgrowth=revisedReef(m.Abilities.reefgrowth);return m;};
test('Reef Growth blocks defensive stalling and permits residual-only damage',()=>{
 const a=revisedReef({}),p={hp:40,maxhp:100,baseMaxhp:100,volatiles:{}},foe={},heals=[],ctx={effectState:{},heal:n=>heals.push(n)};
 a.onStart.call(ctx,p);
 a.onDamage.call(ctx,10,p,foe,{effectType:'Status',id:'tox'});a.onResidual.call(ctx,p);assert.deepEqual(heals,[20]);
 a.onDamage.call(ctx,10,p,foe,{effectType:'Move',category:'Physical'});a.onResidual.call(ctx,p);assert.deepEqual(heals,[20]);
 for(const move of guards){a.onBeforeMove.call(ctx,p,foe,{id:move});a.onResidual.call(ctx,p);assert.deepEqual(heals,[20],move);}
 p.volatiles.substitute={};a.onBeforeTurn.call(ctx,p);a.onTryHit.call(ctx,p);delete p.volatiles.substitute;a.onResidual.call(ctx,p);assert.deepEqual(heals,[20]);
 p.volatiles.substitute={};a.onStart.call(ctx,p);a.onResidual.call(ctx,p);assert.deepEqual(heals,[20]);
 delete p.volatiles.substitute;a.onResidual.call(ctx,p);assert.deepEqual(heals,[20]);a.onResidual.call(ctx,p);assert.deepEqual(heals,[20,20]);
});
test('live Reef Growth cannot heal on Protect or Substitute turns',{timeout:20000,skip:!variant},async()=>{
 const dex=Dex.mod('megaarena',reefMod()),stream=new BattleStreams.BattleStream({},dex),s=BattleStreams.getPlayerStreams(stream);
 const req=async player=>{for await(const chunk of player){for(const line of chunk.split('\n')){if(line.startsWith('|error|'))throw Error(line);if(line.startsWith('|request|')&&line.length>9){const r=JSON.parse(line.slice(9));if(r&&!r.wait)return r;}}}throw Error('No request; battle log: '+JSON.stringify(stream.battle?.log?.slice(-30)||[]));};
 const write=async(a,b)=>Promise.all([s.p1.write(a),s.p2.write(b)]);
 const one={species:'Corsola',item:'Corsolite',ability:'Regenerator',moves:['Protect','Substitute','Harden','Recover'],level:100,evs:{hp:252}},two={species:'Magikarp',item:'Leftovers',ability:'Swift Swim',moves:['Splash','Tackle'],level:100};
 try{
  await s.omniscient.write('>start '+JSON.stringify({formatid:'gen9megaarena',seed:[12,34,56,78]})+'\n>player p1 '+JSON.stringify({name:'Focus',team:Teams.pack([one])})+'\n>player p2 '+JSON.stringify({name:'Target',team:Teams.pack([two])}));
  let [a,b]=await Promise.all([req(s.p1),req(s.p2)]);if(a.teamPreview&&b.teamPreview){await write('team 1','team 1');[a,b]=await Promise.all([req(s.p1),req(s.p2)]);}
  const turn=async(a,b='move 1')=>{await write(a,b);await Promise.all([req(s.p1),req(s.p2)]);};
  await turn('move 3 mega','move 2');
  const p=stream.battle.p1.active[0];assert.equal(p.ability,'reefgrowth');assert.ok(p.hp<p.maxhp);
  let hp=p.hp;await turn('move 1');assert.equal(p.hp,hp,'Protect must not restore HP');
  hp=p.hp;await turn('move 2');assert.equal(p.hp,hp-Math.floor(p.maxhp/4),'Substitute must not restore HP');assert.ok(p.volatiles.substitute);
  hp=p.hp;await turn('move 3');assert.equal(p.hp,hp,'Existing Substitute must block recovery');
  p.removeVolatile('substitute');hp=p.hp;await turn('move 3');assert.ok(p.hp>hp,'Unprotected, undamaged turn must restore HP');
 }finally{await s.omniscient.writeEnd();}
});
test('Johto batch 2 second matched retest '+name+' '+format+' '+variant,{timeout:300000,skip:!variant},async()=>{
 const focus=name+'mega',offset=format==='doubles'?100000:0;
 const base=JSON.parse(readFileSync(new URL('../reports/league-v2-'+focus+'-role-v1.json',import.meta.url),'utf8')),reference=base.results.find(r=>r.format===format),panel=base.panel.panel;
 assert.equal(base.sourceCommit,'50df0aa17640a3cd27a9a508bf5b5f90b64caade');
 const press=name==='shuckle'&&variant!=='control',reef=name==='corsola'&&variant!=='control';
 // Mutate only this test process's roster, never the checked-in production roster.
 if(press){const m=customMegas.find(m=>id(m.base)==='shuckle');if(!m.addedMoves.includes('Body Press'))m.addedMoves.push('Body Press');}
 const dex=Dex.mod('megaarena',reef?reefMod():makeMod(Dex)),singles=buildCatalog(Dex,dex),builds=format==='singles'?singles:doublesCatalog(Dex,dex,singles),original=builds.find(p=>p.id===focus);
 const set=structuredClone(reference.set);
 if(press){
  set.moves=format==='singles'?['Sticky Web','Stealth Rock','Body Press','Toxic']:variant==='body-press-toxic'?['Body Press','Toxic','Helping Hand','Protect']:['Body Press','Encore','Helping Hand','Protect'];
  if(variant==='body-press-defense'){set.nature='Bold';set.evs={hp:252,def:252,spd:4};}
 }
 if(reef&&variant==='guarded-reef-special'){set.nature='Calm';set.evs={hp:252,spd:252,def:4};}
 if(reef&&variant==='guarded-reef-no-protect')set.moves=['Scald','Power Gem','Recover','Toxic'];
 const focusTeams=reference.focusTeamSets.map(t=>requireValidTeam(Dex,dex,[set,...t.slice(1)]));
 const opponents=reference.opponentTeamSets.map(t=>requireValidTeam(Dex,dex,t));assert.deepEqual(opponents,reference.opponentTeamSets);
 assert.deepEqual(focusTeams.map(t=>t.slice(1)),reference.focusTeamSets.map(t=>t.slice(1)));
 const p={...original,set},rows=[],errors=[];
 for(let i=0;i<100;i++){
  const index=i%panel.length,round=Math.floor(i/panel.length),lineup=(index+round*3)%focusTeams.length;
  const random=rng(527193+offset+i*1109),seed=Array.from({length:4},()=>Math.floor(random()*65536));
  assert.deepEqual(seed,reference.rows[i].seed);assert.equal(panel[index],reference.rows[i].opponent);assert.equal(lineup,reference.rows[i].lineup);
  const utility={bodyPress:0,protect:0,substitute:0,abilityHealing:0,encore:0,helpingHand:0,toxic:0,recover:0};
  try{
   const result=await simulateBattle(dex,focusTeams[lineup],opponents[index],p,{difficulty:'hard',format,turnLimit:150,seed,rng1:rng(76129+i*79+offset),rng2:rng(82771+i*97+offset),onEvent:line=>{
    const [,kind,actor='',details='']=line.split('|');
    if(!actor.startsWith('p1')||!id(actor.split(': ')[1]||'').startsWith(name))return;
    if(kind==='move'){const k={'Body Press':'bodyPress','Protect':'protect','Substitute':'substitute','Encore':'encore','Helping Hand':'helpingHand','Toxic':'toxic','Recover':'recover'}[details];if(k)utility[k]++;}
    if(kind==='-heal'&&/ability: (Fermentation|Reef Growth)/i.test(line))utility.abilityHealing++;
   }});
   rows.push({...result,scenario:i,opponent:panel[index],lineup,seed,utility});
  }catch(e){errors.push({scenario:i,message:String(e.message||e)});}
 }
 assert.deepEqual(errors,[]);assert.equal(rows.length,100);
 const result={focus,format,variant,set,trialBodyPress:press,trialReefGrowth:reef,...summarize(rows),utility:Object.fromEntries(Object.keys(rows[0].utility).map(k=>[k,rows.reduce((s,r)=>s+r.utility[k],0)])),errors,focusTeamSets:focusTeams,opponentTeamSets:opponents,rows,sourceCommit:process.env.GITHUB_SHA,workflowRun:process.env.GITHUB_RUN_ID};
 if(variant==='control'){assert.equal(result.wins,reference.wins);assert.equal(result.losses,reference.losses);assert.equal(result.limited,reference.limited);}
 mkdirSync('out',{recursive:true});writeFileSync('out/'+name+'-'+format+'-'+variant+'.json',JSON.stringify(result,null,2)+'\n');
 console.log('JOHTO2_FINAL '+JSON.stringify({focus,format,variant,wins:result.wins,losses:result.losses,limited:result.limited,set,utility:result.utility,rolePerformance:result.rolePerformance}));
});
