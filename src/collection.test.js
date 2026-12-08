import {test} from 'node:test';import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';import {makeMod} from './roster.js';import {buildCatalog,randomTeam} from './builds.js';import {draftOptions,draftMegas,finishDraft} from './team-modes.js';import {freshCollection,STARTER_POKEMON,STARTER_MEGAS,loadCollection,ownedCatalog,requireOwnedTeam,clearReward,cumulativeClearReward,pendingRewards,redeemReward,rewardChoices,validCollection} from './collection.js';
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
test('clear rewards are separate, duplicate-free, and Mega claims require owned base',()=>{
 let c=freshCollection();assert.deepEqual(clearReward('masterball'),{pokemon:4,megas:3});const r=pendingRewards(c,progress);assert.equal(r.length,1);assert.equal(r[0].pokemon,10);
 const choices=rewardChoices(catalog,c,r[0],'pokemon');assert.ok(choices.drafted.some(p=>p.id==='charizard'));assert.ok(!choices.drafted.some(p=>p.id==='jolteon'));
 assert.throws(()=>redeemReward(catalog,c,progress,'hall:clear-1','pokemon','jolteon'),/locked/);
 assert.throws(()=>redeemReward(catalog,c,progress,'hall:clear-1','megas','charizardmegax'),/eligible/);
 assert.ok(!rewardChoices(catalog,c,r[0],'megas').random.some(p=>p.id==='charizardmegax'));
 c=redeemReward(catalog,c,progress,'hall:clear-1','pokemon','charizard').collection;
 c=redeemReward(catalog,c,progress,'hall:clear-1','megas','charizardmegax').collection;
 assert.ok(c.pokemon.includes('charizard'));assert.ok(c.megas.includes('charizardmegax'));assert.ok(!c.megas.includes('charizardmegay'));assert.equal(pendingRewards(c,progress)[0].megas,6);
 const a=redeemReward(catalog,c,progress,'hall:clear-1','pokemon','random',()=>0);assert.ok(!c.pokemon.includes(a.selected.id));assert.equal(pendingRewards(a.collection,progress)[0].pokemon,8);
 assert.deepEqual(loadCollection(JSON.stringify(a.collection)),a.collection);assert.ok(validCollection(a.collection));
});
test('legacy clears count only once, incomplete runs grant no rewards, and locked forms cannot be imported for practice',()=>{
 const p={...progress,badges:{charizardmegax:{kanto:{clears:3,difficulty:'hard',flawless:true}}}};const c=freshCollection(),r=pendingRewards(c,p);assert.ok(!r.some(x=>x.key.startsWith('legacy:')));
 assert.equal(pendingRewards(c,{run:{status:'failed'},hall:[],badges:{}}).length,0);
 for(const k of ['charizard','charizardmegax','rayquazamega']){const build=catalog.find(x=>x.id===k);assert.ok(build,k);assert.throws(()=>requireOwnedTeam(dex,catalog,c,[build.set]),/locked/);}
 const base=redeemReward(catalog,c,progress,'hall:clear-1','pokemon','charizard').collection;
 const unlock=redeemReward(catalog,base,progress,'hall:clear-1','megas','charizardmegax').collection;
 requireOwnedTeam(dex,catalog,unlock,[catalog.find(p=>p.id==='charizardmegax').set]);
 assert.throws(()=>requireOwnedTeam(dex,catalog,unlock,[catalog.find(p=>p.id==='charizardmegay').set]),/locked/);
});

test('achievement reward claims support specific Pokémon, random weighted unlocks and no double claims',()=>{
 const rows=[{id:'feat-eternal-feud',name:'Eternal Feud',earned:true},{id:'feat-mega-vs-mega',name:'Mega Showdown',earned:true},{id:'feat-horn-to-horn',name:'Horn to Horn',earned:false},{id:'clears-1',name:'League Champion',earned:true}];
 const p={hall:[],badges:{}},c=freshCollection(),sources=pendingRewards(c,p,null,rows);
 assert.equal(sources.length,2);
 const source=sources.find(r=>r.key==='achievement:feat-eternal-feud');
 assert.deepEqual(rewardChoices(catalog,c,source,'pokemon').drafted.map(p=>p.id).sort(),['seviper','zangoose']);
 assert.throws(()=>redeemReward(catalog,c,p,source.key,'pokemon','charizard',Math.random,null,rows),/eligible/);
 const a=redeemReward(catalog,c,p,source.key,'pokemon','zangoose',Math.random,null,rows).collection;
 assert.ok(a.pokemon.includes('zangoose'));assert.ok(validCollection(a));assert.deepEqual(loadCollection(JSON.stringify(a)),a);
 assert.throws(()=>redeemReward(catalog,a,p,source.key,'pokemon','random',Math.random,null,rows),/No unclaimed/);
 assert.throws(()=>redeemReward(catalog,c,p,'achievement:feat-horn-to-horn','pokemon','random',Math.random,null,rows),/No unclaimed/);
 const b=redeemReward(catalog,a,p,'achievement:feat-mega-vs-mega','megas','random',()=>0,null,rows);
 assert.ok(b.collection.megas.includes(b.selected.id));assert.ok(b.collection.pokemon.includes(b.selected.set.species.toLowerCase().replace(/[^a-z0-9]/g,'')));assert.equal(pendingRewards(b.collection,p,null,rows).length,0);
});

test('repeat regional clears award no credits across different aces and preserve claimed ownership',()=>{
 const original=progress.hall[0],repeat={...original,id:'clear-2',mega:'venusaurmega'},doubles={...original,id:'clear-3',format:'doubles'};
 const p={hall:[original,repeat,doubles],badges:{charizardmegax:{kanto:{clears:1},'kanto:doubles':{clears:1}},venusaurmega:{kanto:{clears:1}}}};
 const c=freshCollection(),r=pendingRewards(c,p),get=id=>r.find(x=>x.key==='hall:'+id);
 assert.deepEqual([get('clear-1').pokemon,get('clear-1').megas],[10,7]);
 assert.equal(get('clear-2'),undefined);
 assert.deepEqual([get('clear-3').pokemon,get('clear-3').megas],[10,7]);
 const saved={...c,pokemon:[...c.pokemon,'venusaur'],claimed:{'hall:clear-2':{pokemon:4,megas:1}}};
 assert.deepEqual(loadCollection(JSON.stringify(saved)).pokemon,[...saved.pokemon].sort());
 assert.ok(!pendingRewards(saved,p).some(x=>x.key==='hall:clear-2'));const offset=pendingRewards(saved,p).find(x=>x.key==='hall:clear-1');assert.deepEqual([offset.pokemon,offset.megas],[6,6]);
 assert.throws(()=>redeemReward(catalog,c,p,'hall:clear-2','pokemon','random'),/No unclaimed/);
 const legacy={hall:[],badges:{jolteonmega:{kanto:{clears:3}},venusaurmega:{kanto:{clears:2},'kanto:doubles':{clears:1}}}};
 const l=pendingRewards(c,legacy);assert.equal(l.reduce((n,x)=>n+x.pokemon,0),2);assert.equal(l.reduce((n,x)=>n+x.megas,0),2);
});

test('Nuzlocke tier rewards accumulate once per region and format, regardless of clear order',()=>{
 const base=progress.hall[0],entry=(id,difficulty,tier,format='singles')=>({...base,id,difficulty,tier,format});
 const p={hall:[entry('easy-first','easy','pokeball'),entry('easy-repeat','easy','pokeball'),entry('normal-repeat','normal','greatball'),entry('hard-repeat','hard','ultraball'),entry('perma-repeat','hard','masterball'),entry('easy-doubles','easy','pokeball','doubles')],badges:{}};
 const c=freshCollection(),r=pendingRewards(c,p),get=id=>r.find(x=>x.key==='hall:'+id);
 assert.deepEqual([get('easy-first').pokemon,get('easy-first').megas],[1,1]);
 assert.equal(get('easy-repeat'),undefined);
 assert.throws(()=>redeemReward(catalog,c,p,'hall:easy-repeat','megas'),/No unclaimed/);
 for(const [key,expected] of [['normal-repeat',[2,1]],['hard-repeat',[3,2]],['perma-repeat',[4,3]]])assert.deepEqual([get(key).pokemon,get(key).megas],expected);
 assert.deepEqual([get('easy-doubles').pokemon,get('easy-doubles').megas],[1,1]);
 const legacy={hall:[],badges:{jolteonmega:{kanto:{difficulty:'easy',clears:5}},venusaurmega:{kanto:{difficulty:'easy',clears:3}}}};
 assert.equal(pendingRewards(c,legacy).reduce((n,x)=>n+x.megas,0),1);
});

test('cumulative tier totals, legacy highest crests and specialized tracks remain independent',()=>{
 for(const [tier,pokemon,megas] of [['pokeball',1,1],['greatball',3,2],['ultraball',6,4],['masterball',10,7]])assert.deepEqual(cumulativeClearReward(tier),{pokemon,megas});
 const h=progress.hall[0],p={hall:[{...h,id:'great',tier:'greatball',difficulty:'normal'},{...h,id:'master'}],badges:{},specializedHall:[{...h,id:'water-great',league:{kind:'monotype',value:'Water'},tier:'greatball',difficulty:'normal'},{...h,id:'water-master',league:{kind:'monotype',value:'Water'}},{...h,id:'gen-master',league:{kind:'generation',value:1}}]};
 const c=freshCollection(),rows=pendingRewards(c,p),sum=rs=>rs.reduce((a,r)=>[a[0]+r.pokemon,a[1]+r.megas],[0,0]);
 assert.deepEqual(sum(rows),[30,21]);assert.deepEqual(sum(rows.filter(r=>r.key==='hall:water-master')),[7,5]);
 const old={...c,claimed:{'hall:great':{pokemon:2,megas:1},'hall:master':{pokemon:0,megas:3}}};assert.deepEqual(sum(pendingRewards(old,p)),[28,17]);
 const legacy={hall:[],badges:{jolteonmega:{kanto:{clears:3,difficulty:'hard',permanentFainting:true}}}};assert.deepEqual(sum(pendingRewards(c,legacy)),[10,7]);
});
