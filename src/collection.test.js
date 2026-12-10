import {test} from 'node:test';import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';import {makeMod,legendaryUnlockWeight} from './roster.js';import {buildCatalog,randomTeam} from './builds.js';import {draftOptions,draftMegas,finishDraft} from './team-modes.js';import {freshCollection,grandfatherRewards,STARTER_POKEMON,STARTER_MEGAS,loadCollection,ownedCatalog,requireOwnedTeam,clearReward,cumulativeClearReward,pendingRewards,redeemReward,rewardChoices,validCollection,acquisitionHistory} from './collection.js';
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
// Choose deterministic random draws without permitting targeted redemption.
function rollFor(c,reward,kind,key){
 const pool=rewardChoices(catalog,c,reward,kind).random;
 const index=pool.findIndex(p=>p.id===key);assert.ok(index>=0,key);
 const weights=pool.map(legendaryUnlockWeight);
 return ()=> (weights.slice(0,index).reduce((a,b)=>a+b,0)+weights[index]/2)/weights.reduce((a,b)=>a+b,0);
}
const randomClaim=(c,key,kind,target,p=progress,rows=[])=>{
 const reward=pendingRewards(c,p,null,rows).find(r=>r.key===key);
 return redeemReward(catalog,c,p,key,kind,'random',rollFor(c,reward,kind,target),null,rows).collection;
};
test('credits are random-only, duplicate-free, and Mega claims require owned base',()=>{
 let c=freshCollection();assert.deepEqual(clearReward('masterball'),{pokemon:4,megas:3});const r=pendingRewards(c,progress);assert.equal(r.length,1);assert.equal(r[0].pokemon,10);
 const choices=rewardChoices(catalog,c,r[0],'pokemon');assert.deepEqual(choices.drafted,[]);assert.ok(choices.random.some(p=>p.id==='charizard'));assert.ok(!choices.random.some(p=>p.id==='jolteon'));
 for(const key of ['jolteon','charizard'])assert.throws(()=>redeemReward(catalog,c,progress,'hall:clear-1','pokemon',key),/random/);
 assert.throws(()=>redeemReward(catalog,c,progress,'hall:clear-1','megas','charizardmegax'),/random/);
 assert.ok(!rewardChoices(catalog,c,r[0],'megas').random.some(p=>p.id==='charizardmegax'));
 const before=JSON.stringify(c);
 assert.throws(()=>redeemReward(catalog.filter(p=>p.id==='charizardmegax'),c,progress,'hall:clear-1','megas','random',()=>0),/No eligible locked/);
 assert.equal(JSON.stringify(c),before,'Unavailable Mega credits are retained');
 c=randomClaim(c,'hall:clear-1','pokemon','charizard');
 c=randomClaim(c,'hall:clear-1','megas','charizardmegax');
 assert.ok(c.pokemon.includes('charizard'));assert.ok(c.megas.includes('charizardmegax'));assert.ok(!c.megas.includes('charizardmegay'));assert.equal(pendingRewards(c,progress)[0].megas,6);
 const a=redeemReward(catalog,c,progress,'hall:clear-1','pokemon','random',()=>0);assert.ok(!c.pokemon.includes(a.selected.id));assert.equal(pendingRewards(a.collection,progress)[0].pokemon,8);
 assert.deepEqual(loadCollection(JSON.stringify(a.collection)),a.collection);assert.ok(validCollection(a.collection));
});
test('legacy clears count only once, incomplete runs grant no rewards, and locked forms cannot be imported for practice',()=>{
 const p={...progress,badges:{charizardmegax:{kanto:{clears:3,difficulty:'hard',flawless:true}}}};const c=freshCollection(),r=pendingRewards(c,p);assert.ok(!r.some(x=>x.key.startsWith('legacy:')));
 assert.equal(pendingRewards(c,{run:{status:'failed'},hall:[],badges:{}}).length,0);
 for(const k of ['charizard','charizardmegax','rayquazamega']){const build=catalog.find(x=>x.id===k);assert.ok(build,k);assert.throws(()=>requireOwnedTeam(dex,catalog,c,[build.set]),/locked/);}
 const base=randomClaim(c,'hall:clear-1','pokemon','charizard');
 const unlock=randomClaim(base,'hall:clear-1','megas','charizardmegax');
 requireOwnedTeam(dex,catalog,unlock,[catalog.find(p=>p.id==='charizardmegax').set]);
 assert.throws(()=>requireOwnedTeam(dex,catalog,unlock,[catalog.find(p=>p.id==='charizardmegay').set]),/locked/);
});

test('grandfathered achievement claims preserve earlier entitlement, but no new achievement credits',()=>{
 const rows=[{id:'feat-eternal-feud',name:'Eternal Feud',earned:true},{id:'feat-mega-vs-mega',name:'Mega Showdown',earned:true},{id:'feat-horn-to-horn',name:'Horn to Horn',earned:false},{id:'clears-1',name:'League Champion',earned:true}];
 const p={hall:[],badges:{}},fresh=freshCollection();assert.equal(pendingRewards(fresh,p,null,rows).length,0);const c=grandfatherRewards(fresh,rows),sources=pendingRewards(c,p,null,rows);assert.deepEqual(grandfatherRewards(c,[...rows,{id:'feat-horn-to-horn',name:'Horn to Horn',earned:true}]),c);
 assert.equal(sources.length,2);
 const source=sources.find(r=>r.key==='achievement:feat-eternal-feud');
 assert.deepEqual(rewardChoices(catalog,c,source,'pokemon').drafted,[]);
 assert.throws(()=>redeemReward(catalog,c,p,source.key,'pokemon','charizard',Math.random,null,rows),/random/);
 const a=randomClaim(c,source.key,'pokemon','zangoose',p,rows);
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

test('standard cumulative tiers remain independent from individual specialized clears',()=>{
 for(const [tier,pokemon,megas] of [['pokeball',1,1],['greatball',3,2],['ultraball',6,4],['masterball',10,7]])assert.deepEqual(cumulativeClearReward(tier),{pokemon,megas});
 const h=progress.hall[0],p={hall:[{...h,id:'great',tier:'greatball',difficulty:'normal'},{...h,id:'master'}],badges:{},specializedHall:[{...h,id:'water-great',league:{kind:'monotype',value:'Water'},tier:'greatball',difficulty:'normal'},{...h,id:'water-master',league:{kind:'monotype',value:'Water'}},{...h,id:'gen-master',league:{kind:'generation',value:1}}]};
 const c=freshCollection(),rows=pendingRewards(c,p),sum=rs=>rs.reduce((a,r)=>[a[0]+r.pokemon,a[1]+r.megas],[0,0]);
 assert.deepEqual(sum(rows),[10,7]);assert.deepEqual(sum(rows.filter(r=>r.key==='hall:water-master')),[0,0]);
 const old={...c,claimed:{'hall:great':{pokemon:2,megas:1},'hall:master':{pokemon:0,megas:3}}};assert.deepEqual(sum(pendingRewards(old,p)),[8,3]);
 const legacy={hall:[],badges:{jolteonmega:{kanto:{clears:3,difficulty:'hard',permanentFainting:true}}}};assert.deepEqual(sum(pendingRewards(c,legacy)),[10,7]);
});

import {leagueTypes,leagueGenerations,specializedMilestones} from './specialized-leagues.js';
test('collective milestones count distinct restrictions across regions and grant 48 credits of each kind across both formats',()=>{
 const h=progress.hall[0],make=(kind,values,format)=>values.map((value,i)=>({...h,id:kind+'-'+format+'-'+i,region:i%2?'johto':'kanto',format,league:{kind,value}}));
 const mono=make('monotype',leagueTypes,'singles'),gen=make('generation',leagueGenerations,'singles'),all=[...mono,...gen,...make('monotype',leagueTypes,'doubles'),...make('generation',leagueGenerations,'doubles')];
 const p={hall:[],badges:{},specializedHall:all},c=freshCollection(),sum=rows=>rows.reduce((a,r)=>[a[0]+r.pokemon,a[1]+r.megas],[0,0]);
 assert.equal(specializedMilestones(p).filter(m=>m.earned).length,16);assert.deepEqual(sum(pendingRewards(c,p)),[48,48]);
 const partial={...p,specializedHall:[...mono.slice(0,-1),{...mono[0],id:'duplicate-region',region:'hoenn'},...gen]};assert.deepEqual(sum(pendingRewards(c,partial)),[10,10]);
 const mixed={...p,specializedHall:mono.map((h,i)=>i===0?{...h,tier:'greatball',difficulty:'normal'}:h)};assert.deepEqual(sum(pendingRewards(c,mixed)),[5,5]);
 const old={...c,claimed:{['hall:'+mono[0].id]:{pokemon:3,megas:1}}};assert.deepEqual(sum(pendingRewards(old,p)),[45,47]);
 const key='achievement:specialized-all-monotype-singles-pokeball';const next=redeemReward(catalog,c,p,key,'pokemon','random',()=>0).collection;assert.deepEqual(sum(pendingRewards(next,p)),[47,48]);assert.deepEqual(loadCollection(JSON.stringify(next)),next);
 assert.throws(()=>redeemReward(catalog,c,partial,key,'pokemon'),/No unclaimed/);
});

test('random collection rewards use Legendary and Mythical classification, not BST or Mega status',()=>{
 const find=k=>{const p=catalog.find(x=>x.id===k);assert.ok(p,k);return p;};
 for(const k of ['articuno','zapdos','moltres','mew','celebi','jirachi','heatran','heatranmega','mewtwo'])assert.equal(legendaryUnlockWeight(find(k)),1,k);
 for(const k of ['dragonite','dragonitemega','tyranitar','tyranitarmega','salamencemega','metagrossmega','garchompmega'])assert.equal(legendaryUnlockWeight(find(k)),4,k);
 assert.equal(legendaryUnlockWeight({bst:780}),4);assert.equal(legendaryUnlockWeight({bst:400,legendary:true}),1);assert.equal(legendaryUnlockWeight({bst:400,mythical:true}),1);
 const c=freshCollection(),pool=[find('mew'),find('dragonite')];
 assert.equal(redeemReward(pool,c,progress,'hall:clear-1','pokemon','random',()=>.19).selected.id,'mew');
 assert.equal(redeemReward(pool,c,progress,'hall:clear-1','pokemon','random',()=>.21).selected.id,'dragonite');
 assert.throws(()=>redeemReward([find('dragonitemega'),find('mewtwo')],c,progress,'hall:clear-1','pokemon','random',()=>0),/No eligible locked/);
});

test('acquisition timeline retains mixed unlock order, original numbering and reloads without inventing legacy history',()=>{
 const legacy=freshCollection();delete legacy.history;legacy.pokemon.push('venusaur');
 let c=loadCollection(JSON.stringify(legacy));assert.deepEqual(acquisitionHistory(c),[]);
 c=randomClaim(c,'hall:clear-1','pokemon','charizard');
 c=randomClaim(c,'hall:clear-1','megas','charizardmegax');
 const all=acquisitionHistory(c);assert.deepEqual(all.map(e=>[e.number,e.kind,e.id]),[[1,'pokemon','charizard'],[2,'megas','charizardmegax']]);
 assert.equal(all[0].source,'hall:clear-1');assert.ok(Number.isFinite(Date.parse(all[0].date)));
 assert.deepEqual(acquisitionHistory(c,'megas').map(e=>e.number),[2]);
 assert.deepEqual(acquisitionHistory(loadCollection(JSON.stringify(c))),all);
 assert.equal(validCollection({...c,history:[...c.history,c.history[0]]}),false);
 assert.equal(validCollection({...c,history:[{...c.history[0],id:'lockedmon'}]}),false);
 assert.deepEqual(acquisitionHistory(freshCollection()),[]);
});

test('One regular Sawsbuck unlock qualifies all four individually locked Mega forms',()=>{
 const c=freshCollection(),forms=['sawsbuckmega','sawsbucksummermega','sawsbuckautumnmega','sawsbuckwintermega'],reward={};
 assert.ok(!rewardChoices(catalog,c,reward,'megas').random.some(p=>forms.includes(p.id)));
 const base={...c,pokemon:[...c.pokemon,'sawsbuck']};
 assert.deepEqual(rewardChoices(catalog,base,reward,'megas').random.filter(p=>forms.includes(p.id)).map(p=>p.id).sort(),[...forms].sort());
 for(const key of forms){
  const p=catalog.find(p=>p.id===key);assert.throws(()=>requireOwnedTeam(dex,catalog,base,[p.set]),/locked/);
  const unlocked={...base,megas:[...base.megas,key]};
  assert.doesNotThrow(()=>requireOwnedTeam(dex,catalog,unlocked,[p.set]));
  assert.throws(()=>requireOwnedTeam(dex,catalog,{...c,megas:[...c.megas,key]},[p.set]),/locked/);
  assert.equal(rewardChoices(catalog,unlocked,reward,'megas').random.filter(p=>forms.includes(p.id)).length,3);
 }
});

test('Drafted Sawsbuck can select each independently unlocked seasonal Mega',()=>{
 const base=catalog.find(p=>p.id==='sawsbuck'),forms=['sawsbuckmega','sawsbucksummermega','sawsbuckautumnmega','sawsbuckwintermega'];
 const picks=[base,...['blastoise','nidoking','arcanine','clefable','dugtrio'].map(key=>catalog.find(p=>p.id===key))];
 for(const key of forms){
  const c=freshCollection(),owned=ownedCatalog({...c,pokemon:[...c.pokemon,'sawsbuck'],megas:[...c.megas,key]},catalog);
  const choices=draftMegas(owned,picks).filter(x=>x.index===0);assert.deepEqual(choices.map(x=>x.preset.id),[key]);
  const team=finishDraft(owned,picks,choices[0].key);assert.equal(team[0].species,choices[0].preset.set.species);requireOwnedTeam(dex,catalog,{...c,pokemon:[...c.pokemon,'sawsbuck'],megas:[...c.megas,key]},team);
 }
});
