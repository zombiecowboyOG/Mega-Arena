import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {makeCustomAbilities} from './abilities.js';
import {johtoBatchPresets} from './preset-review.js';
import {requireValidTeam} from './validation.js';
const expected={"swalotmega":{"ability":"Bottomless Stomach","types":["Poison"],"stats":{"hp":100,"atk":103,"def":113,"spa":103,"spd":113,"spe":35},"added":["Jaw Lock"]},"wailordmega":{"ability":"Water Bubble","types":["Water"],"stats":{"hp":170,"atk":100,"def":85,"spa":100,"spd":85,"spe":60},"added":[]},"torkoalmega":{"ability":"White Smoke","types":["Fire","Steel"],"stats":{"hp":70,"atk":95,"def":180,"spa":110,"spd":95,"spe":20},"added":[]},"grumpigmega":{"ability":"Psychic Surge","types":["Psychic","Dark"],"stats":{"hp":80,"atk":45,"def":85,"spa":125,"spd":140,"spe":95},"added":[]},"spindamega":{"ability":"Contrary","types":["Normal","Fighting"],"stats":{"hp":60,"atk":110,"def":75,"spa":60,"spd":75,"spe":80},"added":["Superpower"]},"flygonmega":{"ability":"Sand Song","types":["Ground","Dragon"],"stats":{"hp":80,"atk":130,"def":90,"spa":100,"spd":90,"spe":130},"added":[]},"cacturnemega":{"ability":"Stakeout","types":["Grass","Ghost"],"stats":{"hp":70,"atk":155,"def":110,"spa":60,"spd":130,"spe":50},"added":[]},"zangoosemega":{"ability":"Tough Claws","types":["Normal","Fighting"],"stats":{"hp":73,"atk":155,"def":80,"spa":60,"spd":70,"spe":120},"added":[]},"sevipermega":{"ability":"Toxic Chain","types":["Poison"],"stats":{"hp":73,"atk":60,"def":95,"spa":140,"spd":95,"spe":95},"added":[]},"lunatonemega":{"ability":"Lunar Phase","types":["Rock","Psychic"],"stats":{"hp":90,"atk":35,"def":125,"spa":145,"spd":105,"spe":60},"added":[]}};
test('Third Hoenn batch exact data, +100 BST, HP and legal presets',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const [format,catalog] of [['singles',singles],['doubles',doublesCatalog(Dex,dex,singles)]])for(const [key,m] of Object.entries(expected)){
 const p=catalog.find(p=>p.id===key);assert.ok(p,key);const s=dex.species.get(p.label),b=dex.species.get(p.set.species);
 assert.equal(p.megaAbility,m.ability);assert.deepEqual(s.baseStats,m.stats);assert.deepEqual(s.types,m.types);assert.equal(s.baseStats.hp,b.baseStats.hp);assert.equal(Object.values(s.baseStats).reduce((a,b)=>a+b,0)-Object.values(b.baseStats).reduce((a,b)=>a+b,0),100,key);
 assert.deepEqual(customMegas.find(m=>id(m.name)===key).addedMoves,m.added);assert.equal(p.set.moves.length,4);
 for(const [i,n] of johtoBatchPresets[key][format].entries())assert.ok([n].flat().includes(p.set.moves[i]),key+' '+format+' '+p.set.moves.join(', '));
 requireValidTeam(Dex,dex,[p.set]);
 }
});
test('Custom abilities: feeding once per attack, sound type, and lunar phase stats/reset',()=>{
 const a=makeCustomAbilities(Dex),heals=[],ctx={effectState:{},add(){},heal(n){heals.push(n)},statModify:(stats,set,stat)=>stats[stat]},p={side:1,hp:100,baseMaxhp:100,storedStats:{},species:{baseStats:{spa:145,spd:105}},set:{},boosts:{spa:2}},foe={side:2};
 const bite={flags:{bite:1},category:'Physical'};a.bottomlessstomach.onSourceDamagingHit.call(ctx,25,foe,p,bite);a.bottomlessstomach.onSourceDamagingHit.call(ctx,25,foe,p,bite);a.bottomlessstomach.onAfterMove.call(ctx,p);assert.deepEqual(heals,[25]);a.bottomlessstomach.onAfterMove.call(ctx,p);assert.deepEqual(heals,[25]);
 const sound={type:'Normal',basePower:140,flags:{sound:1}};a.sandsong.onModifyType(sound);assert.equal(sound.type,'Ground');assert.equal(sound.basePower,140);
 a.lunarphase.onStart.call(ctx,p);assert.deepEqual(p.storedStats,{spa:145,spd:105});a.lunarphase.onResidual.call(ctx,p);assert.deepEqual(p.storedStats,{spa:105,spd:145});assert.equal(p.hp,100);assert.equal(p.boosts.spa,2);a.lunarphase.onResidual.call(ctx,p);assert.deepEqual(p.storedStats,{spa:145,spd:105});a.lunarphase.onResidual.call(ctx,p);a.lunarphase.onStart.call(ctx,p);assert.deepEqual(p.storedStats,{spa:145,spd:105});
});
