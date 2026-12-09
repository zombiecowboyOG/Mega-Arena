import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {makeCustomAbilities} from './abilities.js';
import {johtoBatchPresets} from './preset-review.js';
import {requireValidTeam} from './validation.js';
const expected={"solrockmega":{"ability":"Solar Cycle","types":["Rock","Fire"],"stats":{"hp":90,"atk":155,"def":105,"spa":55,"spd":95,"spe":60},"added":[]},"whiscashmega":{"ability":"Tremor Sense","types":["Water","Ground"],"stats":{"hp":110,"atk":118,"def":103,"spa":96,"spd":101,"spe":40},"added":[]},"crawdauntmega":{"ability":"Tough Claws","types":["Water","Dark"],"stats":{"hp":63,"atk":160,"def":105,"spa":90,"spd":85,"spe":65},"added":[]},"claydolmega":{"ability":"Earth Eater","types":["Ground","Psychic"],"stats":{"hp":60,"atk":70,"def":150,"spa":135,"spd":145,"spe":40},"added":[]},"cradilymega":{"ability":"Holdfast","types":["Rock","Grass"],"stats":{"hp":86,"atk":81,"def":137,"spa":111,"spd":137,"spe":43},"added":[]},"armaldomega":{"ability":"Ancient Hunter","types":["Rock","Bug"],"stats":{"hp":75,"atk":155,"def":115,"spa":45,"spd":115,"spe":90},"added":[]},"miloticmega":{"ability":"Marvel Scale","types":["Water","Fairy"],"stats":{"hp":95,"atk":90,"def":99,"spa":115,"spd":140,"spe":101},"added":[]},"castformmega":{"ability":"Weatherlock","types":["Normal"],"stats":{"hp":70,"atk":40,"def":95,"spa":140,"spd":95,"spe":80},"added":[]},"kecleonmega":{"ability":"Chromatophore","types":["Normal"],"stats":{"hp":60,"atk":120,"def":90,"spa":70,"spd":140,"spe":60},"added":[]},"tropiusmega":{"ability":"Verdant Bounty","types":["Grass","Dragon"],"stats":{"hp":99,"atk":98,"def":113,"spa":92,"spd":117,"spe":41},"added":[]}};
test('Fourth Hoenn batch exact data, +100 BST, HP and legal presets',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const [format,catalog] of [['singles',singles],['doubles',doublesCatalog(Dex,dex,singles)]])for(const [key,m] of Object.entries(expected)){
 const p=catalog.find(p=>p.id===key);assert.ok(p,key);const s=dex.species.get(p.label),b=dex.species.get(p.set.species);
 assert.equal(p.megaAbility,m.ability);assert.deepEqual(s.baseStats,m.stats);assert.deepEqual(s.types,m.types);assert.equal(s.baseStats.hp,b.baseStats.hp);assert.equal(Object.values(s.baseStats).reduce((a,b)=>a+b,0)-Object.values(b.baseStats).reduce((a,b)=>a+b,0),100,key);
 assert.deepEqual(customMegas.find(m=>id(m.name)===key).addedMoves,m.added);assert.equal(p.set.moves.length,4);
 for(const [i,n] of johtoBatchPresets[key][format].entries())assert.ok([n].flat().includes(p.set.moves[i]),key+' '+format+' '+p.set.moves.join(', '));
 if(key==='claydolmega'&&format==='doubles'){assert.equal(p.set.nature,'Quiet');assert.equal(p.set.ivs.spe,0);}
 if(key==='armaldomega')assert.deepEqual(p.set.evs,{hp:4,atk:252,spe:252});
 requireValidTeam(Dex,dex,[p.set]);
 }
});
test('Fourth Hoenn abilities preserve phase stats and conditional effects',()=>{
 const a=makeCustomAbilities(Dex),p={hp:100,maxhp:100,baseMaxhp:100,storedStats:{},species:{baseStats:{atk:155,def:105}},set:{},boosts:{atk:2}},ctx={effectState:{},add(){},statModify:(stats,set,stat)=>stats[stat],chainModify:n=>n};
 a.solarcycle.onStart.call(ctx,p);assert.deepEqual(p.storedStats,{atk:155,def:105});a.solarcycle.onResidual.call(ctx,p);assert.deepEqual(p.storedStats,{atk:105,def:155});assert.equal(p.hp,100);assert.equal(p.boosts.atk,2);a.solarcycle.onStart.call(ctx,p);assert.deepEqual(p.storedStats,{atk:155,def:105});
 assert.equal(a.holdfast.onSourceModifyDamage.call(ctx,50,{},p,{category:'Physical'}),.75);p.hp=99;assert.equal(a.holdfast.onSourceModifyDamage.call(ctx,50,{},p,{category:'Physical'}),undefined);
 ctx.effectState.target=p;assert.equal(a.tremorsense.onAnyAccuracy.call(ctx,70,{isGrounded:()=>true},p,{}),true);assert.equal(a.tremorsense.onAnyAccuracy.call(ctx,70,{isGrounded:()=>false},p,{}),70);
 let heal=0;ctx.heal=n=>heal=n;a.verdantbounty.onResidual.call(ctx,p);assert.equal(heal,12.5);
});

test('Weatherlock sixth slot sets correct weather only when clear',()=>{const a=makeCustomAbilities(Dex).weatherlock;for(const [species,expected] of [['Charizard','sunnyday'],['Pikachu','raindance'],['Glaceon','snowscape'],['Steelix','sandstorm'],['Alakazam','raindance']]){let chosen=null;const p={side:{team:[null,null,null,null,null,{species}]}},ctx={dex:Dex,field:{weather:'',setWeather(w){chosen=w}},singleEvent(){},effect:a,effectState:{}};a.onStart.call(ctx,p);assert.equal(chosen,expected);ctx.field.weather='sunnyday';chosen=null;a.onStart.call(ctx,p);assert.equal(chosen,null);}});
