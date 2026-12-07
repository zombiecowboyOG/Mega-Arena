import {test} from 'node:test';import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';import {makeMod} from './roster.js';import {buildCatalog,randomTeam} from './builds.js';import {draftOptions,draftMegas,finishDraft} from './team-modes.js';import {freshCollection,STARTER_POKEMON,STARTER_MEGAS,loadCollection,ownedCatalog,requireOwnedTeam,clearReward,pendingRewards,redeemReward,rewardChoices,validCollection} from './collection.js';
const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex);
test('36 starters and six distinct Mega forms exist, cover all 18 types and form legal practice drafts',()=>{
 const c=freshCollection(),owned=ownedCatalog(c,catalog);assert.equal(STARTER_POKEMON.length,36);assert.equal(STARTER_MEGAS.length,6);
 for(const k of [...STARTER_POKEMON,...STARTER_MEGAS])assert.ok(owned.some(p=>p.id===k),'Missing starter '+k);
 assert.equal(owned.filter(p=>!p.mega).length,36);assert.equal(owned.filter(p=>p.mega).length,6);
 const covered=new Set(owned.filter(p=>!p.mega).flatMap(p=>p.types));
 const missing=['Normal','Fire','Water','Electric','Grass','Ice','Fighting','Poison','Ground','Flying','Psychic','Bug','Rock','Ghost','Dragon','Dark','Steel','Fairy'].filter(t=>!covered.has(t));assert.deepEqual(missing,[],'Starter roster missing: '+missing.join(', '));
 for(const p of owned.filter(p=>p.mega))assert.ok(c.pokemon.includes(dex.species.get(p.set.species).id),p.id);
 requireOwnedTeam(dex,catalog,c,randomTeam(owned,6,()=>.5));
 for(let n=0;n<12;n++){const picks=[];for(let i=0;i<6;i++){const options=draftOptions(dex,owned,picks,()=>n/12);assert.equal(options.length,3);picks.push(options[0]);}const mega=draftMegas(owned,picks)[0];assert.ok(mega);requireOwnedTeam(dex,catalog,c,finishDraft(owned,picks,mega.key));}
});
const hall={id:'clear-1',mega:'charizardmegax',region:'kanto',format:'singles',difficulty:'hard',tier:'masterball',team:['Charizard','Venusaur','Gengar','Lapras','Machamp','Golem'].map(species=>({species}))};
const progress={hall:[hall],badges:{charizardmegax:{kanto:{clears:1,difficulty:'hard',flawless:true}}}};
test('clear rewards are separate, duplicate-free, and drafted Mega also grants its regular form',()=>{
 let c=freshCollection();assert.deepEqual(clearReward('masterball'),{pokemon:4,megas:3});const r=pendingRewards(c,progress);assert.equal(r.length,1);assert.equal(r[0].pokemon,4);
 const choices=rewardChoices(catalog,c,r[0],'pokemon');assert.ok(choices.drafted.some(p=>p.id==='charizard'));assert.ok(!choices.drafted.some(p=>p.id==='jolteon'));
 assert.throws(()=>redeemReward(catalog,c,progress,'hall:clear-1','pokemon','jolteon'),/locked/);
 c=redeemReward(catalog,c,progress,'hall:clear-1','megas','charizardmegax').collection;
 assert.ok(c.pokemon.includes('charizard'));assert.ok(c.megas.includes('charizardmegax'));assert.ok(!c.megas.includes('charizardmegay'));assert.equal(pendingRewards(c,progress)[0].megas,2);
 const a=redeemReward(catalog,c,progress,'hall:clear-1','pokemon','random',()=>0);assert.ok(!c.pokemon.includes(a.selected.id));assert.equal(pendingRewards(a.collection,progress)[0].pokemon,3);
 assert.deepEqual(loadCollection(JSON.stringify(a.collection)),a.collection);assert.ok(validCollection(a.collection));
});
test('legacy clears count only once, incomplete runs grant no rewards, and locked forms cannot be imported for practice',()=>{
 const p={...progress,badges:{charizardmegax:{kanto:{clears:3,difficulty:'hard',flawless:true}}}};const c=freshCollection(),r=pendingRewards(c,p);assert.equal(r.find(x=>x.key.startsWith('legacy:')).pokemon,2);assert.equal(r.find(x=>x.key.startsWith('legacy:')).team.length,0);
 assert.equal(pendingRewards(c,{run:{status:'failed'},hall:[],badges:{}}).length,0);
 for(const k of ['charizard','charizardmegax','rayquazamega']){const build=catalog.find(x=>x.id===k);assert.ok(build,k);assert.throws(()=>requireOwnedTeam(dex,catalog,c,[build.set]),/locked/);}
 const unlock=redeemReward(catalog,c,progress,'hall:clear-1','megas','charizardmegax').collection;
 requireOwnedTeam(dex,catalog,unlock,[catalog.find(p=>p.id==='charizardmegax').set]);
 assert.throws(()=>requireOwnedTeam(dex,catalog,unlock,[catalog.find(p=>p.id==='charizardmegay').set]),/locked/);
});
