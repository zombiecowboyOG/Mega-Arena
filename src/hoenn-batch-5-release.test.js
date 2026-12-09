import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod,id,customMegas} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
import {makeCustomAbilities} from './abilities.js';
import {johtoBatchPresets} from './preset-review.js';
import {requireValidTeam} from './validation.js';
const expected={"walreinmega":{"ability":"Snow Warning","types":["Ice","Water"],"stats":{"hp":110,"atk":120,"def":130,"spa":115,"spd":115,"spe":40},"added":[]},"huntailmega":{"ability":"Strong Jaw","types":["Water","Dark"],"stats":{"hp":55,"atk":164,"def":140,"spa":94,"spd":105,"spe":27},"added":["Fishious Rend"]},"gorebyssmega":{"ability":"Mesmerize","types":["Water","Psychic"],"stats":{"hp":55,"atk":74,"def":140,"spa":164,"spd":115,"spe":37},"added":["Psychic Noise"]},"relicanthmega":{"ability":"Rock Head","types":["Water","Rock"],"stats":{"hp":100,"atk":130,"def":160,"spa":45,"spd":95,"spe":55},"added":[]},"luvdiscmega":{"ability":"Soulmate","types":["Water","Fairy"],"stats":{"hp":43,"atk":20,"def":145,"spa":30,"spd":145,"spe":47},"added":[]},"regirockmega":{"ability":"Solid Rock","types":["Rock"],"stats":{"hp":80,"atk":140,"def":250,"spa":50,"spd":120,"spe":40},"added":[]},"regicemega":{"ability":"Permafrost","types":["Ice"],"stats":{"hp":80,"atk":50,"def":130,"spa":140,"spd":250,"spe":30},"added":[]},"registeelmega":{"ability":"Perfect Alloy","types":["Steel"],"stats":{"hp":80,"atk":100,"def":190,"spa":100,"spd":190,"spe":20},"added":[]},"jirachimega":{"ability":"Prankster","types":["Steel","Psychic"],"stats":{"hp":100,"atk":110,"def":110,"spa":140,"spd":110,"spe":130},"added":[]}};
test('Final Hoenn standard batch exact data, +100 BST, HP and legal presets',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),singles=buildCatalog(Dex,dex);
 for(const [format,catalog] of [['singles',singles],['doubles',doublesCatalog(Dex,dex,singles)]])for(const [key,m] of Object.entries(expected)){
 const p=catalog.find(p=>p.id===key);assert.ok(p,key);const s=dex.species.get(p.label),b=dex.species.get(p.set.species);
 assert.equal(p.megaAbility,m.ability);assert.deepEqual(s.baseStats,m.stats);assert.deepEqual(s.types,m.types);assert.equal(s.baseStats.hp,b.baseStats.hp);assert.equal(Object.values(s.baseStats).reduce((a,b)=>a+b,0)-Object.values(b.baseStats).reduce((a,b)=>a+b,0),100,key);
 assert.deepEqual(customMegas.find(m=>id(m.name)===key).addedMoves,m.added);assert.equal(p.set.moves.length,4);
 for(const [i,n] of johtoBatchPresets[key][format].entries())assert.ok([n].flat().includes(p.set.moves[i]),key+' '+format+' '+p.set.moves.join(', '));
 requireValidTeam(Dex,dex,[p.set]);
 }
});

test('Final Hoenn custom ability mechanics',()=>{const a=makeCustomAbilities(Dex),side={},foe={side:{},hp:100},p={side,hp:100,maxhp:120,baseMaxhp:120,boosts:{atk:0,def:0,spa:0,spd:0,spe:0,accuracy:0,evasion:0}},ally={side,hp:90,maxhp:100,baseMaxhp:100};side.active=[p,ally];const boosts=[],heals=[],ctx={add(){},boost:(b,t,s)=>boosts.push([b,t,s]),heal:(n,t)=>heals.push([n,t]),chainModify:n=>n};
 a.mesmerize.onSourceDamagingHit.call(ctx,20,foe,p,{type:'Psychic'});assert.deepEqual(boosts,[[{spd:-1},foe,p]]);a.mesmerize.onSourceDamagingHit.call(ctx,20,foe,p,{type:'Water'});assert.equal(boosts.length,1);
 p.isActive=true;p.isSkyDropped=()=>false;foe.runStatusImmunity=()=>true;ctx.effectState={target:p};ctx.validTarget=()=>true;ctx.debug=()=>{};
 const redirect=(target,move)=>a.soulmate.onFoeRedirectTarget.call(ctx,target,foe,null,move);
 assert.equal(redirect(ally,{target:'normal'}),p);assert.equal(redirect(p,{target:'normal'}),undefined);assert.equal(redirect(ally,{target:'allAdjacentFoes'}),undefined);
 foe.runStatusImmunity=()=>false;assert.equal(redirect(ally,{target:'normal',flags:{powder:1}}),p);assert.equal(redirect(ally,{target:'normal',tracksTarget:true}),undefined);assert.equal(redirect(ally,{target:'normal',smartTarget:true}),undefined);
 foe.hasAbility=x=>x==='stalwart';assert.equal(redirect(ally,{target:'normal'}),undefined);foe.hasAbility=x=>x==='propellertail';assert.equal(redirect(ally,{target:'normal'}),undefined);foe.hasAbility=()=>false;assert.equal(redirect(ally,{target:'normal'}),p);
 assert.equal(a.permafrost.onSetStatus.call(ctx,{id:'brn'},p),false);assert.equal(a.permafrost.onEffectiveness.call(ctx,1,p,'Ice',{type:'Fire'}),0);
 assert.equal(a.perfectalloy.onSourceModifyDamage.call(ctx,50,foe,p,{category:'Physical'}),.75);p.boosts.atk=1;assert.equal(a.perfectalloy.onSourceModifyDamage.call(ctx,50,foe,p,{category:'Physical'}),undefined);
});
