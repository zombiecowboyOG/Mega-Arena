import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,Battle} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog} from './builds.js';
import {validateTeam} from './validation.js';
import {legendaryBosses,legendaryForms,legendaryOwner,isLegendaryExclusive,freshLegendary,finishLegendary,legendaryEncounter,legendaryOpponentTeam,installLegendaryBattle} from './legendary-battles.js';
import {freshCollection,pendingRewards,rewardChoices,redeemReward,infiniteBudget,otherRewardBudget} from './collection.js';
import {freshPwt,loadPwt} from './pwt.js';
import {infinitePool} from './infinite-royale.js';
const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);
test('expanded legendary roster retains all original bosses and includes the 18 additional species',()=>{assert.equal(legendaryBosses.length,26);assert.equal(new Set(legendaryBosses.map(b=>b.id)).size,26);for(const k of ['lugia','hooh','dialga','palkia','giratina','reshiram','zekrom','kyurem','xerneas','yveltal','solgaleo','lunala','zacian','zamazenta','calyrex','koraidon','miraidon','terapagos'])assert.ok(legendaryBosses.some(b=>b.id===k),k);});
const get=(c,s)=>pendingRewards(c,null,null,[],null,{...freshPwt(),legendary:s},catalog);
const claim=(c,s,key,kind,choice)=>redeemReward(catalog,c,null,key,kind,choice,()=>0,null,[],null,{...freshPwt(),legendary:s}).collection;
test('all 26 signature bosses have legal released teams, and are excluded from generic rewards and Infinite encounters',()=>{
 const all={...freshCollection(),pokemon:catalog.filter(p=>!p.mega).map(p=>p.id),megas:[]};
 const generic={team:catalog.filter(p=>!p.mega).map(p=>p.id),mega:'mewtwomegax'};
 for(const b of legendaryBosses){
  const f=legendaryForms(catalog,b.id);assert.ok(f.base,b.id);
  let s=freshLegendary();
  for(let i=0;i<Math.max(2,f.megas.length+1);i++){
   const e=legendaryEncounter(catalog,s,b.id,[]),party=legendaryOpponentTeam(catalog,e);
   assert.deepEqual(validateTeam(Dex,dex,party),[],b.id+' '+e.bossPreset);s=finishLegendary(s,b.id,'win');
  }
  assert.ok(!infinitePool().some(t=>f.megas.some(p=>p.id===t.preferredMega)));
 }
 assert.ok(!rewardChoices(catalog,freshCollection(),generic,'pokemon').random.some(isLegendaryExclusive));
 assert.ok(!rewardChoices(catalog,all,generic,'megas').random.some(isLegendaryExclusive));
 assert.equal(rewardChoices(catalog,all,generic,'megas').drafted.length,0);
});
test('first Mewtwo win unlocks only Mewtwo; second and third unlock chosen stones, losses and repeats grant no extra forms',()=>{
 let s=freshLegendary(),c=freshCollection();const base='pwt:legendary:mewtwo:base',mega='pwt:legendary:mewtwo:mega';
 for(const o of ['loss','draw','forfeit','error'])s=finishLegendary(s,'mewtwo',o);
 assert.deepEqual(get(c,s),[]);s=finishLegendary(s,'mewtwo','win');
 assert.deepEqual(get(c,s).map(r=>[r.key,r.pokemon,r.megas]),[[base,1,0]]);
 assert.deepEqual(rewardChoices(catalog,c,get(c,s)[0],'pokemon').drafted.map(p=>p.id),['mewtwo']);
 assert.throws(()=>claim(c,s,base,'pokemon','charizard'),/eligible/);
 c=claim(c,s,base,'pokemon','mewtwo');assert.deepEqual(get(c,s),[]);
 s=finishLegendary(s,'mewtwo','win');const row=get(c,s).find(r=>r.key===mega);
 assert.equal(row.megas,1);assert.deepEqual(rewardChoices(catalog,c,row,'megas').drafted.map(p=>p.id).sort(),['mewtwomegax','mewtwomegay']);
 c=claim(c,s,mega,'megas','mewtwomegay');assert.deepEqual(get(c,s),[]);
 s=finishLegendary(s,'mewtwo','win');c=claim(c,s,mega,'megas','mewtwomegax');
 for(let i=0;i<3;i++)s=finishLegendary(s,'mewtwo','win');assert.deepEqual(get(c,s),[]);
 const saved={...freshPwt(),legendary:s};assert.deepEqual(loadPwt(JSON.stringify(saved)),saved);
});
test('all exclusive forms can be obtained by boss victories; existing ownership is preserved; budget excludes dedicated forms',t=>{
 let c=freshCollection(),s=freshLegendary();
 for(const b of legendaryBosses){
  const f=legendaryForms(catalog,b.id);
  for(let i=0;i<1+f.megas.length+f.alternates.length;i++)s=finishLegendary(s,b.id,'win');
 }
 // Redeem all regular forms first so every Mega's exact starting form is owned.
 for(const kind of ['pokemon','megas']){
  for(let i=0;i<catalog.length;i++){
   const row=get(c,s).find(r=>r[kind]);if(!row)break;
   const choices=rewardChoices(catalog,c,row,kind).drafted;assert.ok(choices.length,row.key);
   c=claim(c,s,row.key,kind,choices[0].id);
  }
 }
 assert.ok(catalog.filter(isLegendaryExclusive).every(p=>c[p.mega?'megas':'pokemon'].includes(p.id)));
 assert.deepEqual(get(c,s),[]);
 const budget=infiniteBudget(catalog),other=otherRewardBudget(),starter=freshCollection();
 for(const kind of ['pokemon','megas'])assert.equal(budget[kind],Math.max(0,catalog.filter(p=>p.mega===(kind==='megas')&&!isLegendaryExclusive(p)&&!starter[kind].includes(p.id)).length-other[kind]));
 t.diagnostic('LEGENDARY_BUDGET '+JSON.stringify({bosses:legendaryBosses.length,exclusivePokemon:catalog.filter(p=>!p.mega&&isLegendaryExclusive(p)).length,exclusiveMegas:catalog.filter(p=>p.mega&&isLegendaryExclusive(p)).length,infinite:budget,challengers:infinitePool().length}));
});
test('real simulator applies boss HP and phases without changing regular battles',()=>{
 const set=(species,ability)=>({species,ability,moves:['Splash'],level:100,nature:'Serious',evs:{},ivs:{},item:''});
 for(const b of legendaryBosses){
  const battle=new Battle({formatid:'gen9megaarena',send:()=>{}},dex);
  installLegendaryBattle(battle,b.id);
  battle.setPlayer('p1',{name:'Player',team:[set('Snorlax','Thick Fat')]});
  const f=legendaryForms(catalog,b.id).base;
  battle.setPlayer('p2',{name:b.name,team:[{...f.set,moves:['Splash']}]});
  const normal=battle.p2.pokemon[0].maxhp;
  battle.choose('p1','team 1');battle.choose('p2','team 1');
  const mon=battle.p2.active[0];assert.equal(mon.maxhp,normal*b.hp,b.id);assert.equal(mon.hp,mon.maxhp,b.id);
  mon.hp=Math.floor(mon.maxhp/5);battle.choose('p1','move 1');battle.choose('p2','move 1');
  assert.ok(Object.values(mon.boosts).some(n=>n>0),b.id);assert.ok(battle.log.some(l=>l.includes('enters phase')),b.id);
  battle.destroy();
 }
 const ordinary=new Battle({formatid:'gen9megaarena',send:()=>{}},dex);ordinary.setPlayer('p1',{name:'Player',team:[set('Snorlax','Thick Fat')]});ordinary.setPlayer('p2',{name:'Mewtwo',team:[set('Mewtwo','Pressure')]});const hp=ordinary.p2.pokemon[0].maxhp;ordinary.choose('p1','team 1');ordinary.choose('p2','team 1');assert.equal(ordinary.p2.active[0].maxhp,hp);ordinary.destroy();
});
