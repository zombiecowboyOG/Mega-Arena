import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {makeCustomAbilities} from './abilities.js';
import {johtoBatchPresets} from './preset-review.js';
import {requireValidTeam} from './validation.js';
const expected={"slakingmega":{"ability":"Defeatist","types":["Normal"],"stats":{"hp":150,"atk":200,"def":125,"spa":125,"spd":100,"spe":70},"added":[]},"ninjaskmega":{"ability":"Tinted Lens","types":["Bug","Flying"],"stats":{"hp":61,"atk":120,"def":65,"spa":50,"spd":70,"spe":190},"added":[]},"shedinjamega":{"ability":"Wonder Guard","types":["Bug","Ghost"],"stats":{"hp":1,"atk":140,"def":45,"spa":30,"spd":30,"spe":90},"added":[]},"exploudmega":{"ability":"Punk Rock","types":["Normal"],"stats":{"hp":104,"atk":91,"def":83,"spa":131,"spd":83,"spe":98},"added":[]},"hariyamamega":{"ability":"Stamina","types":["Fighting"],"stats":{"hp":144,"atk":160,"def":100,"spa":40,"spd":100,"spe":30},"added":[]},"delcattymega":{"ability":"Normalize","types":["Normal"],"stats":{"hp":70,"atk":65,"def":65,"spa":125,"spd":65,"spe":110},"added":["Boomburst"]},"pluslemega":{"ability":"Positive Charge","types":["Electric"],"stats":{"hp":60,"atk":50,"def":80,"spa":125,"spd":95,"spe":95},"added":[]},"minunmega":{"ability":"Negative Charge","types":["Electric"],"stats":{"hp":60,"atk":40,"def":90,"spa":105,"spd":115,"spe":95},"added":[]},"volbeatmega":{"ability":"Prankster","types":["Bug","Electric"],"stats":{"hp":65,"atk":53,"def":135,"spa":97,"spd":105,"spe":75},"added":[]},"illumisemega":{"ability":"Dance Master","types":["Bug"],"stats":{"hp":65,"atk":47,"def":95,"spa":103,"spd":115,"spe":105},"added":["Quiver Dance"]}};
test('Second Hoenn batch exact approved data, +100 BST, HP and legal presets',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const [format,catalog] of [['singles',singles],['doubles',doublesCatalog(Dex,dex,singles)]])for(const [key,m] of Object.entries(expected)){
  const p=catalog.find(p=>p.id===key);assert.ok(p,key);const s=dex.species.get(p.label),b=dex.species.get(p.set.species);
  assert.equal(p.megaAbility,m.ability);assert.deepEqual(s.baseStats,m.stats);assert.deepEqual(s.types,m.types);assert.equal(s.baseStats.hp,b.baseStats.hp);assert.equal(Object.values(s.baseStats).reduce((a,b)=>a+b,0)-Object.values(b.baseStats).reduce((a,b)=>a+b,0),100,key);
  assert.deepEqual(customMegas.find(m=>id(m.name)===key).addedMoves,m.added);assert.equal(p.set.moves.length,4);
  for(const [i,n] of johtoBatchPresets[key][format].entries())assert.ok([n].flat().includes(p.set.moves[i]),key+' '+format+' '+p.set.moves.join(', '));
  requireValidTeam(Dex,dex,[p.set]);
 }
 const b=singles.find(p=>p.id==='beautiflymega');assert.deepEqual(dex.species.get(b.label).types,['Bug','Fairy']);assert.deepEqual(dex.species.get(b.label).baseStats,{hp:60,atk:50,def:85,spa:110,spd:85,spe:105});
});
test('Charge abilities affect own side only and Dance Master affects dance moves only',()=>{
 const a=makeCustomAbilities(Dex),self={},ally={isAlly:x=>x===self},foe={isAlly:()=>false},ctx={effectState:{target:self},chainModify:n=>n},move={category:'Special'};
 assert.deepEqual(a.positivecharge.onBasePower.call(ctx,80,self,foe,move),[5325,4096]);
 assert.deepEqual(a.positivecharge.onAllyBasePower.call(ctx,80,ally,foe,move),[5325,4096]);assert.equal(a.positivecharge.onAllyBasePower.call(ctx,80,self,foe,move),undefined);
 assert.equal(a.negativecharge.onAnyModifyDamage.call(ctx,100,foe,self,move),0.75);
 assert.equal(a.negativecharge.onAnyModifyDamage.call(ctx,100,foe,ally,move),0.75);assert.equal(a.negativecharge.onAnyModifyDamage.call(ctx,100,self,foe,move),undefined);
 assert.equal(a.dancemaster.onModifyPriority(0,self,foe,{flags:{dance:1}}),1);assert.equal(a.dancemaster.onModifyPriority(0,self,foe,{flags:{}}),undefined);
});
