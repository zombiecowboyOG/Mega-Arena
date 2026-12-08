import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex,Battle} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog} from './builds.js';
import {validateTeam} from './validation.js';
import {legendaryBosses,legendaryForms,legendaryGate,legendaryOwner,isLegendaryExclusive,freshLegendary,finishLegendary,legendaryEncounter,legendaryOpponentTeam,installLegendaryBattle} from './legendary-battles.js';
import {freshCollection,pendingRewards,rewardChoices,redeemReward,infiniteBudget,otherRewardBudget} from './collection.js';
import {freshPwt,loadPwt} from './pwt.js';
import {infinitePool} from './infinite-royale.js';
import {regionalBossGates,victoryBossGates,fusionBosses} from './legendary-progression.js';
import {summonLunarField,lunarResidual} from './legendary-mechanics.js';
const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);
test('all 32 approved encounters have unique identities',()=>{assert.equal(legendaryBosses.length,32);assert.equal(new Set(legendaryBosses.map(b=>b.id)).size,32);for(const k of ['lugia','hooh','dialga','palkia','giratina','reshiram','zekrom','kyurem','xerneas','yveltal','solgaleo','lunala','zacian','zamazenta','calyrex','koraidon','miraidon','terapagos'])assert.ok(legendaryBosses.some(b=>b.id===k),k);});
const gateContext={challenge:{hall:Object.values(regionalBossGates).map(region=>({region,difficulty:'normal'}))},collection:{pokemon:catalog.filter(p=>!p.mega).map(p=>p.id)}};
const unlockedState=()=>legendaryBosses.reduce((s,b)=>finishLegendary(s,b.id,'win'),freshLegendary());
const encounter=(b,wins=0)=>{const state=unlockedState();state.records[b.id].win=wins;return legendaryEncounter(catalog,state,b.id,[],gateContext);};
const get=(c,s)=>pendingRewards(c,null,null,[],null,{...freshPwt(),legendary:s},catalog);
const claim=(c,s,key,kind,choice)=>redeemReward(catalog,c,null,key,kind,choice,()=>0,null,[],null,{...freshPwt(),legendary:s}).collection;
test('all 32 signature bosses have legal released teams, and are excluded from generic rewards and Infinite encounters',()=>{
 const all={...freshCollection(),pokemon:catalog.filter(p=>!p.mega).map(p=>p.id),megas:[]};
 const generic={team:catalog.filter(p=>!p.mega).map(p=>p.id),mega:'mewtwomegax'};
 for(const b of legendaryBosses){
  const f=legendaryForms(catalog,b.id);assert.ok(f.base,b.id);
  let s=freshLegendary();
  for(let i=0;i<Math.max(2,f.megas.length+1);i++){
   const e=encounter(b,i),party=legendaryOpponentTeam(catalog,e);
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

test('standard Normal or Hard regional clear, prerequisite victories and exact fusion ownership are required',()=>{
 const state=freshLegendary(),easy={hall:[{region:'kanto',difficulty:'easy'}]},special={specializedHall:[{region:'kanto',difficulty:'hard'}]},legacy={badges:{jolteonmega:{'kanto:doubles':{difficulty:'hard',clears:1}}}};
 assert.equal(legendaryGate('mewtwo',{challenge:easy,legendary:state}).unlocked,false);
 assert.equal(legendaryGate('mewtwo',{challenge:special,legendary:state}).unlocked,false);
 assert.equal(legendaryGate('mewtwo',{challenge:legacy,legendary:state}).unlocked,true);
 assert.throws(()=>legendaryEncounter(catalog,state,'mewtwo',[],{challenge:easy}),/Normal or Hard/);
 for(const [key,parents] of Object.entries(victoryBossGates)){
  let s=freshLegendary();assert.equal(legendaryGate(key,{legendary:s}).unlocked,false);
  for(const parent of parents.slice(0,-1))s=finishLegendary(s,parent,'win');
  assert.equal(legendaryGate(key,{legendary:s}).unlocked,false,key);
  s=finishLegendary(s,parents.at(-1),'win');assert.equal(legendaryGate(key,{legendary:s}).unlocked,true,key);
 }
 for(const f of fusionBosses){
  assert.equal(legendaryGate(f.id,{collection:{pokemon:[f.requires[0]]}}).unlocked,false);
  assert.equal(legendaryGate(f.id,{collection:{pokemon:f.requires}}).unlocked,true);
  let s=finishLegendary(freshLegendary(),f.family,'win');
  for(let j=0;j<5;j++)s=finishLegendary(s,f.family,'win');
  assert.ok(!get(freshCollection(),s).some(r=>r.exclusive?.includes(f.id)),f.id);
  s=finishLegendary(s,f.id,'win');assert.ok(get(freshCollection(),s).some(r=>r.exclusive?.length===1&&r.exclusive.includes(f.id)),f.id);
 }
});
test('weather and sky bosses start in base form; rematches target their special form',()=>{
 for(const key of ['groudon','kyogre','rayquaza','mewtwo','lugia','hooh','dialga','palkia','giratina']){
  const b=legendaryBosses.find(x=>x.id===key),f=legendaryForms(catalog,key);assert.equal(encounter(b).bossPreset,f.base.id);
  if(f.megas.length||['dialga','palkia','giratina'].includes(key))assert.notEqual(encounter(b,1).bossPreset,f.base.id,key);
 }
 const z=legendaryBosses.find(x=>x.id==='zygarde');assert.equal(encounter(z).bossPreset,'zygarde10');
 const rows=get(freshCollection(),finishLegendary(freshLegendary(),'zygarde','win'));assert.ok(rows.some(r=>r.exclusive.includes('zygarde')));assert.ok(rows.some(r=>r.exclusive.includes('zygarde10')));
});
const set=(species,ability,moves=['Splash'])=>({species,ability,moves,level:100,nature:'Serious',evs:{},ivs:{hp:31,atk:31,def:31,spa:31,spd:31,spe:31},item:''});
const hp=(p,b,factor)=>Math.floor(b.statModify(p.species.baseStats,p.set,'hp')*factor);
const start=(key,moves=['Splash'],wins=0)=>{
 const boss=legendaryBosses.find(b=>b.id===key),e=encounter(boss,wins),party=legendaryOpponentTeam(catalog,e);
 const battle=new Battle({formatid:'gen9megaarena',send:()=>{}},dex);
 installLegendaryBattle(battle,key,e);
 battle.setPlayer('p1',{name:'Player',team:[set('Snorlax','Thick Fat')]});
 battle.setPlayer('p2',{name:boss.name,team:[{...party[0],moves}]});
 battle.choose('p1','team 1');battle.choose('p2','team 1');return battle;
};
test('real simulator starts all 32 bosses with exact scaled HP and correct first forms',()=>{
 for(const b of legendaryBosses){
  const battle=start(b.id),p=battle.p2.active[0];
  const factor=b.id==='zygarde'?1:b.hp;
  assert.equal(p.maxhp,hp(p,battle,factor),b.id);assert.equal(p.hp,p.maxhp,b.id);
  if(b.id==='terapagos')assert.equal(p.species.id,'terapagosterastal');
  if(b.id==='necrozma'){assert.equal(p.species.id,'necrozmaultra');for(const k of ['atk','def','spa','spd','spe'])assert.equal(p.boosts[k],1,k);}
  if(b.id==='eternatus')assert.equal(p.species.id,'eternatuseternamax');
  if(b.id==='zygarde')assert.equal(p.species.id,'zygarde10');
  if(b.id==='zacian')assert.equal(p.species.id,'zaciancrowned');
  if(b.id==='zamazenta')assert.equal(p.species.id,'zamazentacrowned');
  battle.choose('p1','move 1');battle.choose('p2','move 1');assert.ok(p.hp>0,b.id);
  battle.destroy();
 }
});
test('Terapagos preserves scaled HP and remaining percentage through Stellar Ascension',()=>{
 const battle=start('terapagos'),p=battle.p2.active[0];assert.equal(p.maxhp,hp(p,battle,1.5));
 p.hp=Math.floor(p.maxhp/2);const pct=p.hp/p.maxhp;
 battle.megaArenaLegendary.phases();assert.equal(p.species.id,'terapagosstellar');assert.equal(p.maxhp,hp(p,battle,1.5));assert.equal(p.hp,Math.floor(p.maxhp*pct));
 const h=p.hp;battle.megaArenaLegendary.phases();assert.equal(p.hp,h);
 battle.destroy();
});
test('Ho-Oh rebirth and Zygarde three phases are one-time and preserve victory gating',()=>{
 let battle=start('hooh'),p=battle.p2.active[0];const max=p.maxhp;
 p.faint();assert.equal(p.faintQueued,false);assert.equal(p.hp,Math.floor(max/4));
 p.faint();assert.equal(p.faintQueued,true);battle.destroy();
 battle=start('zygarde');p=battle.p2.active[0];assert.equal(p.species.id,'zygarde10');p.faint();assert.equal(p.faintQueued,false);assert.equal(p.species.id,'zygarde');assert.equal(p.hp,p.maxhp);assert.equal(p.maxhp,hp(p,battle,1.5));
 p.hp=Math.floor(p.maxhp/2);const missing=p.maxhp-p.hp;battle.p1.active[0].boosts.atk=4;battle.megaArenaLegendary.phases();
 assert.equal(p.species.id,'zygardecomplete');assert.equal(p.maxhp,hp(p,battle,1.5));assert.equal(p.hp,p.maxhp-missing);assert.equal(battle.p1.active[0].boosts.atk,0);
 p.faint();assert.equal(p.faintQueued,true);battle.destroy();
});
test('approved half-HP and quarter-HP changes are distinct and not generic boosts',()=>{
 const keys=['lugia','giratina','arceus','xerneas','kyuremblack','kyuremwhite','zacian','zamazenta','eternatus','calyrex','calyrexice','calyrexshadow','koraidon','miraidon'];
 for(const key of keys){
  const b=start(key),p=b.p2.active[0];p.hp=Math.floor(p.maxhp/2);
  const before={...p.boosts};b.megaArenaLegendary.phases();
  if(key==='arceus'){assert.deepEqual(p.getTypes(),['Ghost']);assert.equal(p.boosts.spe,before.spe+1);p.hp=Math.floor(p.maxhp/4);b.megaArenaLegendary.phases();assert.deepEqual(p.getTypes(),['Fairy']);}
  if(key==='giratina')assert.equal(p.species.id,'giratinaorigin');
  if(key==='kyuremblack')assert.equal(p.boosts.atk,before.atk+1);
  if(key==='kyuremwhite')assert.equal(p.boosts.spa,before.spa+1);
  if(key==='eternatus'){assert.equal(p.boosts.def,before.def-1);assert.equal(p.boosts.spa,before.spa+2);}
  if(key==='calyrexice')assert.ok(b.field.getPseudoWeather('trickroom'));
  if(key==='calyrexshadow')assert.equal(b.field.terrain,'psychicterrain');
  if(key==='koraidon')assert.equal(p.boosts.spe,before.spe+1);
  b.destroy();
 }
});
test('Arceus boss phases change actual type immunities without changing ordinary Multitype',()=>{
 const b=start('arceus'),p=b.p2.active[0];
 assert.deepEqual(p.getTypes(),['Normal']);assert.equal(p.runImmunity('Ghost'),false);
 p.hp=Math.floor(p.maxhp/2);b.megaArenaLegendary.phases();
 assert.deepEqual(p.getTypes(),['Ghost']);assert.equal(p.runImmunity('Normal'),false);assert.equal(p.runImmunity('Fighting'),false);
 p.hp=Math.floor(p.maxhp/4);b.megaArenaLegendary.phases();
 assert.deepEqual(p.getTypes(),['Fairy']);assert.equal(p.runImmunity('Dragon'),false);assert.equal(p.runImmunity('Normal'),true);b.destroy();
 const ordinary=new Battle({formatid:'gen9megaarena',send:()=>{}},dex);
 ordinary.setPlayer('p1',{name:'Player',team:[set('Snorlax','Thick Fat')]});
 ordinary.setPlayer('p2',{name:'Opponent',team:[set('Arceus','Multitype')]});
 ordinary.choose('p1','team 1');ordinary.choose('p2','team 1');
 const q=ordinary.p2.active[0];q.hp=Math.floor(q.maxhp/4);assert.deepEqual(q.getTypes(),['Normal']);assert.equal(q.runImmunity('Ghost'),false);ordinary.destroy();
});
test('ordinary battles have unchanged HP and Lunar Field heals both Ghost sides for five turns',()=>{
 const b=new Battle({formatid:'gen9megaarena',send:()=>{}},dex);
 b.setPlayer('p1',{name:'Player',team:[set('Gengar','Cursed Body')]});b.setPlayer('p2',{name:'Opponent',team:[set('Mismagius','Levitate')]});
 const normal=b.p2.pokemon[0].maxhp;b.choose('p1','team 1');b.choose('p2','team 1');assert.equal(b.p2.active[0].maxhp,normal);
 const p=b.p1.active[0],q=b.p2.active[0];p.hp=Math.floor(p.maxhp/2);q.hp=Math.floor(q.maxhp/2);
 const p0=p.hp,q0=q.hp;summonLunarField(b,p);lunarResidual(b);assert.equal(p.hp,p0+Math.floor(p.maxhp/16));assert.equal(q.hp,q0+Math.floor(q.maxhp/16));
 assert.equal(b.megaArenaLunarField.remaining,4);summonLunarField(b,p);assert.equal(b.megaArenaLunarField.remaining,5);
 for(let j=0;j<5;j++)lunarResidual(b);assert.equal(b.megaArenaLunarField,undefined);b.destroy();
});
