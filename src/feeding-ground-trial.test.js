import {test} from 'node:test';
import assert from 'node:assert/strict';
import {feedingGround} from './feeding-ground-trial.js';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
test('Feeding Ground boosts own and ally hits against sleeping foes only',()=>{
 const mon=(side,status='')=>({side,status,isActive:true,fainted:false,isAlly(other){return this.side===other.side;}});
 const holder=mon(1),ally=mon(1),sleeping=mon(2,'slp'),awake=mon(2),logs=[];
 const ctx={effectState:{target:holder},add(...args){logs.push(args)},chainModify(x){return x}};
 const hit=(source,target,category='Physical')=>feedingGround.onAnyModifyDamage.call(ctx,100,source,target,{category});
 assert.deepEqual(hit(holder,sleeping),[6144,4096]);assert.deepEqual(hit(ally,sleeping),[6144,4096]);
 assert.equal(hit(holder,awake),undefined);assert.equal(hit(sleeping,holder),undefined);assert.equal(hit(holder,mon(1,'slp')),undefined);assert.equal(hit(holder,sleeping,'Status'),undefined);
 holder.isActive=false;assert.equal(hit(ally,sleeping),undefined);holder.isActive=true;holder.fainted=true;assert.equal(hit(ally,sleeping),undefined);
 assert.equal(logs.length,2);
 assert.equal(feedingGround.onSetStatus,undefined);assert.equal(feedingGround.onTryAddVolatile,undefined);assert.equal(feedingGround.onUpdate,undefined);
 const mod=makeMod(Dex);assert.equal(mod.Pokedex.parasectmega.abilities[0],'Dead Host');assert.equal(mod.Abilities.feedingground,undefined);
});
