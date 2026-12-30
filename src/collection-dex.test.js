import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Dex} from '@pkmn/sim';
import {makeMod} from './roster.js';
import {buildCatalog} from './builds.js';
import {freshCollection,validCollection,loadCollection} from './collection.js';
import {dexRegion,dexEntries,dexTotals,dexPage,recordEncounter,encounterFromLine,createDexPresentationCache} from './collection-dex.js';
import {loadShinies} from './shinies.js';
const dex=Dex.mod('megaarena',makeMod(Dex)),catalog=buildCatalog(Dex,dex),find=k=>catalog.find(p=>p.id===k);
const sample=['jolteon','jolteonmega','charizard','charizardmegax','raichualola','mamoswine','ursaluna','ursalunabloodmoon'].map(find).filter(Boolean);
test('unseen entries have no identifying metadata; encounters reveal only name and sprite identity',()=>{
 const c=freshCollection(),shiny=loadShinies(null);
 const page=(c,query='',state='all')=>dexPage(dexEntries(dex,sample,c,shiny),{query,state}).rows;
 assert.deepEqual(page(c,'charizard'),[]);
 assert.ok(page(c,'','unseen').length>0);
 assert.ok(page(c,'','discovered').every(x=>x.state==='owned'));
 for(const x of page(c,'','unseen'))assert.deepEqual(x,{state:'unseen'});
 const next=recordEncounter(c,'charizard');
 assert.deepEqual(page(next,'charizard'),[{state:'encountered',name:'Charizard'}]);
 assert.ok(page(next,'','discovered').every(x=>x.state!=='unseen'));
 assert.ok(page(next,'','discovered').some(x=>x.state==='encountered'));
 assert.deepEqual(page(next,'charizardmegax'),[]);
 assert.equal(recordEncounter(next,'charizard'),next);
 assert.equal(recordEncounter(next,'jolteon'),next);
 const owned={...next,pokemon:[...next.pokemon,'charizard']};
 assert.deepEqual(page(owned,'charizard'),[{state:'owned',name:'Charizard',key:'charizard',shiny:false}]);
 assert.ok(validCollection(next));assert.deepEqual(loadCollection(JSON.stringify(next)),next);
 assert.equal(validCollection({...next,seen:['charizard','charizard']}),false);
 assert.equal(validCollection({...next,seen:['???']}),false);
});
test('only actual public switch and form-change events count as encounters',()=>{
 const event=line=>encounterFromLine(Dex,dex,catalog,line);
 for(const [line,key] of [['|switch|p2a: Charizard|Charizard, L100|100/100','charizard'],['|drag|p2b: Raichu|Raichu-Alola, L100|50/100','raichualola'],['|replace|p4a: Zoroark|Zoroark, L100|100/100','zoroark'],['|detailschange|p3a: Charizard|Charizard-Mega-X, L100','charizardmegax'],['|-formechange|p2a: Giratina|Giratina-Origin','giratinaorigin']]){
  assert.ok(find(key),key);assert.equal(event(line),key);
 }
 for(const line of ['|poke|p2|Charizard, L100|','|move|p1a: Jolteon|Thunderbolt|p2a: Charizard','|request|{}','|-mega|p2a: Charizard|Charizard|Charizardite X','|switch|p2a: Fake|Not A Pokemon|100/100'])assert.equal(event(line),null,line);
});
test('region completion denominators separate exact owned regular forms, Megas and shiny variants',()=>{
 for(const [k,region] of [['jolteon','Kanto'],['jolteonmega','Kanto'],['raichualola','Alola'],['mamoswine','Sinnoh'],['ursaluna','Hisui'],['ursalunabloodmoon','Paldea']])if(find(k))assert.equal(dexRegion(dex,find(k)),region,k);
 const c=recordEncounter(freshCollection(),'charizard'),s={version:1,unlocked:{jolteon:false,charizard:true}};
 const entries=dexEntries(dex,catalog,c,s),[total,...regions]=dexTotals(entries);
 assert.equal(total.pokemon.total,catalog.filter(p=>!p.mega).length);assert.equal(total.megas.total,catalog.filter(p=>p.mega).length);
 assert.equal(total.pokemon.owned,36);assert.equal(total.megas.owned,6);assert.equal(total.pokemon.encountered,1);assert.equal(total.shinies.owned,1);
 for(const k of ['pokemon','megas','shinies'])assert.equal(regions.reduce((sum,r)=>sum+r[k].total,0),total[k].total);
 const first=dexPage(entries,{page:0,size:12}),last=dexPage(entries,{page:999,size:12});assert.equal(first.rows.length,12);assert.equal(last.page,last.pages-1);
 assert.ok(dexPage(entries,{state:'shiny'}).rows.every(r=>r.state==='owned'&&r.shiny));
});

test('presentation cache reuses filter-independent data and invalidates for every ownership change',()=>{
 const read=createDexPresentationCache(),c=freshCollection(),s=loadShinies(null);
 const first=read(dex,sample,c,s);assert.equal(read(dex,sample,c,s),first);
 const encountered=recordEncounter(c,'charizard'),second=read(dex,sample,encountered,s);
 assert.notEqual(second,first);assert.deepEqual(dexPage(second.entries,{query:'charizard'}).rows,[{state:'encountered',name:'Charizard'}]);
 encountered.pokemon.push('charizard');const third=read(dex,sample,encountered,s);assert.notEqual(third,second);
 assert.equal(dexPage(third.entries,{query:'charizard'}).rows[0].state,'owned');
 s.unlocked.jolteon=true;const fourth=read(dex,sample,encountered,s);assert.notEqual(fourth,third);
 assert.equal(dexPage(fourth.entries,{query:'jolteon',state:'shiny'}).rows.length,2);
 s.unlocked.jolteon=false;assert.equal(read(dex,sample,encountered,s),fourth,'appearance preference does not change unlock state');
});
