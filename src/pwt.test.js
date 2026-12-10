import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,id,occupiesMegaSlot,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {validateTeam} from './validation.js';
import {trainers,trainerAceMega} from './trainers.js';
import {frontierBrains,facilities,frontierFormatsFor} from './frontier.js';
import {royaleTrainers} from './royale.js';
import {freshCollection,pendingRewards,redeemReward,validCollection} from './collection.js';
import {pwtNewTrainers,pwtDivisions,pwtPool,pwtEligiblePool,pwtSize,pwtAceAudit,pwtUnlocked,freshPwt,beginPwt,pwtBracket,pwtEncounter,pwtOpponentTeam,enterPwt,finishPwt,validPwt,loadPwt,pwtRewardSources,abandonPwt,pwtEndgameStatus} from './pwt.js';
const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);
const buildsByFormat={singles:catalog,doubles:doublesCatalog(Dex,dex,catalog)};
const playerTeam=f=>['jolteonmega','blastoise','nidoking','arcanine'].slice(0,pwtSize(f)).map(k=>buildsByFormat[f].find(p=>p.id===k).set);
const completeFrontier={records:Object.fromEntries(facilities.flatMap(f=>frontierFormatsFor(f.id).map(format=>[f.id+':'+format,{gold:{}}])))},completeRoyale={singles:{cleared:26},doubles:{cleared:26}};
const begin=(p,division,format)=>beginPwt(p,dex,buildsByFormat[format],{division,format,team:playerTeam(format),frontierProgress:completeFrontier,royale:completeRoyale,rng:()=>.41});
test('PWT has 62 new unique national-species aces and 234 Mega reservations',t=>{
 assert.equal(pwtNewTrainers.length,62);const existing=new Set([...trainers,...frontierBrains,...royaleTrainers].map(t=>Dex.species.get(t.ace).num)),newAces=new Set();
 for(const trainer of pwtNewTrainers){const s=Dex.species.get(trainer.ace);assert.ok(s.exists,trainer.ace);assert.ok(!existing.has(s.num)&&!newAces.has(s.num),trainer.name+' duplicates '+trainer.ace);newAces.add(s.num);}
 const audit=pwtAceAudit(catalog);assert.equal(audit.reserved,234);
 const assigned=new Set([...trainers,...frontierBrains,...royaleTrainers,...pwtNewTrainers].map(t=>trainerAceMega(t,catalog).split(':').at(-1)));
 t.diagnostic('PWT_ACE_AUDIT '+JSON.stringify({...audit,customTotal:customMegas.length,customAssigned:customMegas.filter(m=>assigned.has(id(m.name))).length}));
});
test('all entrants can field a legal team, with only their assigned released Mega',()=>{
 for(const format of ['singles','doubles']){
  const builds=buildsByFormat[format],unique=new Map(pwtDivisions.flatMap(d=>pwtPool(d.id)).map(t=>[t.key,t]));
  for(const t of unique.values()){
   const party=[...t.party.filter(s=>id(s)!==id(t.ace)).slice(0,pwtSize(format)-1),t.ace];
   const trainer={...t,party},team=pwtOpponentTeam(Dex,dex,builds,{trainer});
   assert.equal(team.length,pwtSize(format),t.name);
   assert.deepEqual(validateTeam(Dex,dex,team),[],t.key+' '+format);
   if(t.seasonalAce)assert.match(id(team.at(-1).species),/^sawsbuck(?:summer|autumn|winter)?$/);else assert.equal(id(team.at(-1).species),id(t.ace));
   assert.equal(team.filter(s=>occupiesMegaSlot(dex,s)).length,trainerAceMega(trainer,builds)==='none'?0:1,t.name);
  }
 }
});
test('World Masters in both formats advances through three seeded battles; retries, trophies, claims and saves',()=>{
 let p=freshPwt();
 assert.deepEqual(pwtDivisions,[{id:'masters',label:'World Masters'}]);assert.equal(pwtUnlocked(p,'leaders','singles',null,null),false);assert.equal(pwtUnlocked(p,'masters','singles',null,null),false);
 for(const f of ['singles','doubles'])for(const d of pwtDivisions){
  assert.ok(pwtUnlocked(p,d.id,f,completeFrontier,completeRoyale),d.id);
  p=begin(p,d.id,f);assert.ok(validPwt(p));assert.equal(pwtBracket(p.run).rounds[0].length,4);
  for(let i=0;i<3;i++){
   const encounter=pwtEncounter(p);assert.equal(encounter.difficulty,i===0?'normal':'hard');assert.ok(encounter.trainer);assert.deepEqual(loadPwt(JSON.stringify(p)),p);
   const playing=enterPwt(p,encounter);assert.equal(loadPwt(JSON.stringify(playing)).run.status,'failed');
   assert.deepEqual(pwtEncounter(finishPwt(playing,encounter,'error')),encounter);
   p=finishPwt(playing,encounter,'win');assert.ok(validPwt(p));assert.equal(finishPwt(p,encounter,'win'),p);
  }
  assert.equal(p.run.status,'complete');assert.equal(pwtBracket(p.run).champion,'player');
 }
 assert.equal(pwtRewardSources(p).length,pwtDivisions.length*2);
 assert.equal(Object.values(p.battles).reduce((n,r)=>n+r.win,0),pwtDivisions.length*2*3);
 let c=freshCollection();const source='pwt:masters:singles';
 const result=redeemReward(catalog,c,null,source,'megas','random',()=>0,null,[],null,p);c=result.collection;assert.ok(validCollection(c));assert.equal(pendingRewards(c,null,null,[],null,p).find(r=>r.key===source).megas,0);
 p=begin(p,'masters','singles');assert.equal(abandonPwt(p).run.status,'failed');
 p=begin(abandonPwt(p),'masters','singles');let e=pwtEncounter(p);p=finishPwt(enterPwt(p,e),e,'loss');assert.equal(p.run.status,'failed');
 assert.equal(pwtRewardSources(p).length,pwtDivisions.length*2);
});

test('PWT pool derives permanent boss eligibility from either format without granting collection rewards',()=>{
 const initial=pwtEligiblePool(null,null,null);
 assert.equal(initial.length,0);
 assert.ok(!initial.some(t=>t.key==='brock'||t.key==='frontier-anabel-silver'||t.key==='za-zach'));
 const progress={defeatedTrainers:['brock']},frontier={records:{'tower:doubles':{silver:{}}}},royale={singles:{cleared:1},doubles:{cleared:0}};
 const eligible=pwtEligiblePool(progress,frontier,royale);
 for(const k of ['brock','frontier-anabel-silver','za-zach'])assert.ok(eligible.some(t=>t.key===k),k);
 assert.ok(!eligible.some(t=>t.key==='frontier-palmer-gold'||t.key==='za-yvon'));
 assert.equal(pwtRewardSources(freshPwt()).length,0);
 assert.throws(()=>beginPwt(freshPwt(),dex,catalog,{division:'masters',format:'singles',team:playerTeam('singles'),rng:()=>.4}),/seven distinct trainers/);
 const six={singles:{cleared:6},doubles:{cleared:0}},seven={singles:{cleared:7},doubles:{cleared:0}};
 assert.equal(pwtUnlocked(freshPwt(),'masters','singles',null,six),false);
 assert.equal(pwtUnlocked(freshPwt(),'masters','doubles',null,seven),true);
 const unlocked=pwtEligiblePool(null,null,seven);
 const fresh=beginPwt(freshPwt(),dex,catalog,{division:'masters',format:'singles',team:playerTeam('singles'),royale:seven,rng:()=>.4});
 assert.ok(fresh.run.entrants.every(k=>unlocked.some(t=>t.key===k)));
 assert.equal(new Set(fresh.run.entrants).size,7);
 const prior={...freshPwt(),battles:{'singles:pwt-chase':{win:1,loss:0,draw:0,forfeit:0},'singles:pwt-elaine':{win:0,loss:1,draw:0,forfeit:0}}};
 assert.deepEqual(pwtEligiblePool(null,null,null,prior).map(t=>t.key),['pwt-chase']);
 const both=pwtEligiblePool(null,null,{singles:{cleared:26},doubles:{cleared:26}});
 assert.ok(both.some(t=>t.key==='za-taunie')&&both.some(t=>t.key==='za-urbain'));
});

test('repeat titles award no collection credits even after completing every mode',()=>{
 const challenge={badges:{jolteonmega:Object.fromEntries(['kanto','johto','hoenn','sinnoh','unova','kalos','alola','galar','paldea'].flatMap(r=>[[r,{clears:1}],[r+':doubles',{clears:1}]]))}};
 const frontier={records:Object.fromEntries(facilities.flatMap(f=>frontierFormatsFor(f.id).map(format=>[f.id+':'+format,{silver:{},gold:{}}])))};
 const royale={singles:{cleared:26},doubles:{cleared:26}},progression={challenge,frontier,royale};
 let p=freshPwt();
 const win=(state,format,pr={})=>{
  state=begin(state,'masters',format);
  for(let i=0;i<3;i++){const e=pwtEncounter(state);state=finishPwt(enterPwt(state,e),e,'win',undefined,pr);}
  return state;
 };
 p=win(p,'singles',progression);p=win(p,'singles',progression);
 assert.equal(pwtEndgameStatus(challenge,frontier,royale,p).unlocked,false);
 assert.equal(pwtRewardSources(p)[0].pokemon,3);
 p=win(p,'doubles',progression);
 assert.equal(pwtEndgameStatus(challenge,frontier,royale,p).unlocked,true);
 assert.equal(pwtEndgameStatus(challenge,frontier,{...royale,doubles:{cleared:25}},p).unlocked,false);
 assert.equal(pwtEndgameStatus({badges:{}},frontier,royale,p).unlocked,false);
 assert.equal(pwtEndgameStatus(challenge,{records:{}},royale,p).unlocked,false);
 assert.equal(pwtRewardSources(p).reduce((n,r)=>n+r.pokemon,0),6);
 p=win(p,'singles',progression);p=win(p,'doubles',progression);
 assert.equal(pwtRewardSources(p).reduce((n,r)=>n+r.pokemon,0),6);
 assert.equal(pwtRewardSources(p).reduce((n,r)=>n+r.megas,0),2);
 assert.ok(validPwt(p));assert.deepEqual(loadPwt(JSON.stringify(p)),p);
 const claimed={...freshCollection(),claimed:{'pwt:masters:singles':{pokemon:3,megas:1}}};
 assert.ok(!pendingRewards(claimed,challenge,null,[],null,p).some(r=>r.key==='pwt:masters:singles'));
 assert.equal(validPwt({...p,records:{...p.records,'masters:singles':{...p.records['masters:singles'],endgameWins:99}}}),false);
});

test('Royale opponents follow PWT round difficulty, including quarterfinals',()=>{
 const p=begin(freshPwt(),'masters','singles');
 const others=pwtNewTrainers.slice(0,6).map(t=>t.key);
 const staged={...p,run:{...p.run,entrants:['za-zach',...others]}};
 const e=pwtEncounter(staged);assert.equal(e.trainer.key,'za-zach');assert.equal(e.difficulty,'normal');
});
