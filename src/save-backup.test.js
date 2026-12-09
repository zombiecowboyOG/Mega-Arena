import {test} from 'node:test';import assert from 'node:assert/strict';
import {makeBackup,parseBackup,restoreBackup,backupSummary} from './save-backup.js';
import {emptyLibrary,saveNamedTeam} from './team-library.js';
import {freshProgress} from './nuzlocke.js';
const set={species:'Jolteon',item:'Leftovers',moves:['Thunderbolt','Protect'],nature:'Timid'};
const data=()=>({teams:saveNamedTeam(emptyLibrary(),{name:'Jolteon team',format:'singles',text:'Jolteon @ Leftovers\n- Thunderbolt'}),presets:{version:1,singles:{jolteon:set},doubles:{}},shinies:{version:1,unlocked:{jolteon:false,blastoise:true}},nuzlocke:{...freshProgress(),badges:{jolteonmega:{kanto:{difficulty:'hard',flawless:true,clears:1}}}},stats:{version:1,rows:{a:{mode:'challenge',mega:'jolteonmega',format:'singles',difficulty:'hard',opponentKey:'brock',opponent:'Brock',battles:3,wins:3},b:{mode:'playtest',battles:100}}},preferences:{difficulty:'hard',difficulty1:'normal','battle-speed':'fast'}});
function store(initial={}){const map=new Map(Object.entries(initial));return {map,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};}
test('full save round trip preserves progression and preferences; excludes historical playtests',()=>{
 const original=makeBackup(data()),copy=parseBackup(JSON.stringify(original));assert.deepEqual(copy,original);assert.equal(backupSummary(copy).teams,1);assert.equal(backupSummary(copy).crests,1);assert.equal(backupSummary(copy).shinies,2);assert.equal(backupSummary(copy).battles,3);assert.ok(copy.data.nuzlocke.defeatedTrainers.includes('brock'));
 const storage=store({'other.app':'unchanged','mega.team1':'old legacy team'});restoreBackup(storage,copy);
 assert.equal(storage.getItem('other.app'),'unchanged');assert.equal(storage.getItem('mega.team1'),null);
 assert.deepEqual(JSON.parse(storage.getItem('mega.nuzlocke.v1')),copy.data.nuzlocke);assert.equal(JSON.parse(storage.getItem('mega.shinies.v1')).unlocked.jolteon,false);assert.equal(storage.getItem('mega.difficulty'),'hard');
 const snapshot=[...storage.map];restoreBackup(storage,copy);assert.deepEqual([...storage.map],snapshot);
});
test('reject missing sections, bad versions and live battle saves without modifying storage',()=>{
 const d=makeBackup(data());const storage=store({'mega.stats.v1':'original'});const snapshot=[...storage.map];
 assert.throws(()=>restoreBackup(storage,{...d,version:2}),/unsupported/);
 assert.throws(()=>restoreBackup(storage,{...d,data:{...d.data,shinies:null}}),/shiny/);
 assert.throws(()=>parseBackup('not JSON'),/JSON/);
 assert.throws(()=>restoreBackup(storage,{...d,data:{...d.data,nuzlocke:{...d.data.nuzlocke,run:{status:'battle'}}}}),/regional run/);
 assert.deepEqual([...storage.map],snapshot);
});
test('restore rolls back existing values on storage failure',()=>{
 const d=makeBackup(data()),storage=store({'mega.teams.v1':'old teams','mega.shinies.v1':'old shinies','mega.stats.v1':'old stats','other.app':'keep'});
 const before=Object.fromEntries(storage.map),write=storage.setItem;let failed=false;
 storage.setItem=(k,v)=>{if(k==='mega.stats.v1'&&!failed){failed=true;throw Error('quota');}write(k,v);};
 assert.throws(()=>restoreBackup(storage,d),/preserved/);assert.deepEqual(Object.fromEntries(storage.map),before);
});

test('niche battle feats survive full save transfer; old backups default to no feats',()=>{const raw=data();const old=makeBackup(raw);assert.deepEqual(old.data.feats,{version:1,earned:[]});const doc=makeBackup({...raw,feats:{version:1,earned:['feat-horn-to-horn','feat-positive-negative']}});const storage=store();restoreBackup(storage,doc);assert.deepEqual(JSON.parse(storage.getItem('mega.feats.v1')),doc.data.feats);assert.equal(backupSummary(doc).feats,2);assert.throws(()=>makeBackup({...raw,feats:{version:1,earned:['invalid']}}),/battle feats/);});

test('collection and claimed league rewards survive backup restoration',()=>{const old=makeBackup(data());assert.equal(old.data.collection.pokemon.length,36);assert.equal(old.data.collection.megas.length,6);const collection={...old.data.collection,pokemon:[...old.data.collection.pokemon,'charizard'],claimed:{'hall:clear-1':{pokemon:1,megas:0}}};const doc=makeBackup({...data(),collection});const storage=store();restoreBackup(storage,doc);assert.deepEqual(JSON.parse(storage.getItem('mega.collection.v1')),doc.data.collection);assert.equal(backupSummary(doc).pokemon,37);assert.throws(()=>makeBackup({...data(),collection:{...collection,claimed:{'hall:clear-1':{pokemon:-1,megas:0}}}}),/collection/);});

test('Frontier records and symbol claims survive full backup restoration',()=>{const frontier={version:1,run:null,records:{'factory:singles':{best:7,silver:{date:'2026-12-07T00:00:00Z',team:['charizard','venusaur','blastoise'],mega:'charizardmegax'}}}};const doc=makeBackup({...data(),frontier});const storage=store();restoreBackup(storage,doc);assert.deepEqual(JSON.parse(storage.getItem('mega.frontier.v1')),frontier);assert.equal(backupSummary(doc).frontierSymbols,1);assert.deepEqual(makeBackup(data()).data.frontier,{version:1,run:null,records:{}});});

test('achievement claim ledger survives backup without duplicating unlocks',()=>{const raw=data(),collection=makeBackup(raw).data.collection;collection.claimed['achievement:trainers-1']={pokemon:1,megas:0};collection.pokemon.push('zangoose');const doc=makeBackup({...raw,collection});const storage=store();restoreBackup(storage,doc);assert.deepEqual(JSON.parse(storage.getItem('mega.collection.v1')),doc.data.collection);assert.equal(doc.data.collection.claimed['achievement:trainers-1'].pokemon,1);});

test('pending Factory exchange survives full backup without losing the offered opponent sets',()=>{const team=[{species:'Jolteon',moves:['Thunderbolt']},{species:'Blastoise',moves:['Surf']},{species:'Arcanine',moves:['Flamethrower']}],opponent=[{species:'Articuno',item:'Articunite',moves:['Ice Beam']},{species:'Swampert',moves:['Earthquake']},{species:'Infernape',moves:['Flare Blitz']}];const frontier={version:1,records:{'factory:singles':{best:1}},run:{id:'rental-1',facility:'factory',format:'singles',wins:1,mega:'jolteonmega',status:'exchange',reason:'',offers:[],team,exchange:{opponent}}};const doc=makeBackup({...data(),frontier}),storage=store();restoreBackup(storage,doc);assert.deepEqual(JSON.parse(storage.getItem('mega.frontier.v1')),frontier);});

import {freshRoyale,royaleEncounter,finishRoyale} from './royale.js';
test('Royale progress and claimed rewards survive backup and old backups default to rank Z',()=>{
 let royale=freshRoyale();for(let i=0;i<5;i++)royale=finishRoyale(royale,royaleEncounter(royale,'singles'),'win');const old=makeBackup(data());assert.deepEqual(old.data.royale,freshRoyale());const collection=old.data.collection;collection.claimed['royale:singles:V']={pokemon:1,megas:0};const doc=makeBackup({...data(),royale,collection}),storage=store();restoreBackup(storage,doc);assert.deepEqual(JSON.parse(storage.getItem('mega.royale.v1')),royale);assert.equal(backupSummary(doc).royaleClears,5);assert.deepEqual(JSON.parse(storage.getItem('mega.collection.v1')).claimed,collection.claimed);assert.throws(()=>makeBackup({...data(),royale:{...royale,singles:{...royale.singles,cleared:27}}}),/Royale progression/);
});

import {freshPwt} from './pwt.js';
test('PWT trophies, trainer outcomes and reward ledger survive old and new save backups',()=>{const pwt={...freshPwt(),records:{'masters:singles':{wins:1,date:'2026-12-08T00:00:00Z',team:['jolteon','blastoise','nidoking'],mega:'jolteonmega'}},battles:{'singles:brock':{win:1,loss:0,draw:0,forfeit:0}}};const old=makeBackup(data());assert.deepEqual(old.data.pwt,freshPwt());const collection=old.data.collection;collection.claimed['pwt:masters:singles']={pokemon:1,megas:0};const doc=makeBackup({...data(),pwt,collection}),storage=store();restoreBackup(storage,doc);assert.deepEqual(JSON.parse(storage.getItem('mega.pwt.v1')),pwt);assert.equal(backupSummary(doc).pwtWins,1);assert.deepEqual(JSON.parse(storage.getItem('mega.collection.v1')).claimed,collection.claimed);});

test('Pokédex encounters are preserved in full saves and old saves remain compatible',()=>{
 const raw=data(),old=makeBackup(raw);assert.equal(old.data.collection.seen,undefined);
 const collection={...old.data.collection,seen:['charizard','charizardmegax']};
 const doc=makeBackup({...raw,collection}),storage=store();restoreBackup(storage,doc);
 assert.deepEqual(JSON.parse(storage.getItem('mega.collection.v1')).seen,collection.seen);
 assert.deepEqual(parseBackup(JSON.stringify(doc)).data.collection.seen,collection.seen);
 assert.throws(()=>makeBackup({...raw,collection:{...collection,seen:['bad id']}}),/collection/);
});

test('acquisition history is preserved in a full backup and restore',()=>{
 const collection=makeBackup(data()).data.collection;collection.pokemon.push('charizard');
 collection.history=[{kind:'pokemon',id:'charizard',date:'2026-12-08T00:00:00Z',source:'hall:clear-1',label:'Kanto clear'}];
 const doc=parseBackup(JSON.stringify(makeBackup({...data(),collection}))),storage=store();restoreBackup(storage,doc);
 assert.deepEqual(JSON.parse(storage.getItem('mega.collection.v1')).history,collection.history);
});


test('expanded records are validated, counted once and preserved through full backups',async()=>{
 const {recordExpanded,createRecordTelemetry}=await import('./expanded-records.js');
 const raw=data(),t=createRecordTelemetry();t.event('|switch|p1a: Jolteon|Jolteon|100/100');
 raw.stats=recordExpanded(raw.stats,{mode:'practice',format:'singles',difficulty:'normal'},'win',t.data);
 const doc=makeBackup(raw);assert.equal(backupSummary(doc).battles,4);
 assert.deepEqual(parseBackup(JSON.stringify(doc)).data.stats,doc.data.stats);
 const bad=structuredClone(doc);Object.values(bad.data.stats.expanded.pokemon)[0].dealt=-1;
 assert.throws(()=>parseBackup(JSON.stringify(bad)),/expanded battle records/);
 const malformed=structuredClone(doc);malformed.data.stats.expanded.battles=[];assert.throws(()=>parseBackup(JSON.stringify(malformed)),/expanded battle records/);
});
test('large future collection and extensive records survive compact browser storage and quota-safe restore',async t=>{
 const {freshCollection}=await import('./collection.js'),{serializeStats,loadStats}=await import('./statistics.js');
 const {validExpandedRecords}=await import('./expanded-records.js');
 const {createReplayRecorder,emptyReplays,addReplay,loadReplays,MAX_REPLAY_CHARS}=await import('./replays.js');
 const raw=data(),collection=freshCollection(),date='2026-12-08T00:00:00Z';
 for(let i=0;i<1000;i++)for(const [kind,id] of [['pokemon','futurebase'+i],['megas','futuremega'+i]]){
  collection[kind].push(id);collection.history.push({kind,id,date,source:'royale:infinite:collection',label:'Infinite Royale'});
 }
 collection.seen=[...collection.pokemon,...collection.megas];raw.collection=collection;
 const expanded={version:1,battles:{},pokemon:{},streaks:{}};
 const contexts=[['practice','singles',''],['practice','doubles',''],['challenge','singles',''],['challenge','doubles',''],['frontier','singles','tower'],['frontier','doubles','factory'],['royale','singles',''],['royale','doubles',''],['pwt','singles',''],['multi','multi',''],['battleroyal','battleroyal',''],['legendary','singles','']];
 for(const [mode,format,facility] of contexts){
  const meta={mode,format,facility,difficulty:'hard'},key=JSON.stringify([mode,format,'hard',facility]),counts={battles:4000,wins:3000,losses:1000,draws:0,forfeits:0};
  expanded.battles[key]={...meta,...counts};
  for(const species of [...collection.pokemon,...collection.megas])expanded.pokemon[JSON.stringify([key,species])]={...meta,species,battles:4,wins:3,losses:1,draws:0,forfeits:0,kos:2,fainted:1,dealt:180,received:100,megaUses:0};
 }
 raw.stats={...raw.stats,expanded};assert.ok(validExpandedRecords(expanded));
 let replays=emptyReplays();for(let i=0;i<5;i++){const r=createReplayRecorder({id:'stress-'+i,date,format:'doubles',mode:'practice',p1:'Player',p2:'Opponent'});for(let n=0;n<2500;n++)r.capture(n,'Turn '+n+' · Jolteon used Thunderbolt! Blastoise lost health. '.repeat(5),{p1:['Jolteon',100-n%100,'',false],p2:['Blastoise',n%100,'',false]});const replay=r.finish('win','Victory!',2501,{});assert.ok(JSON.stringify(replay).length>MAX_REPLAY_CHARS*.9);replays=addReplay(replays,replay);}raw.replays=replays;
 const packed=serializeStats(raw.stats);assert.ok(packed.length<1500000,'Compact record size: '+packed.length);
 const doc=makeBackup(raw),restored=store(),write=restored.setItem;
 // Conservative 5 MiB per-origin budget, counting UTF-16 bytes.
 restored.setItem=(k,v)=>{const next=new Map(restored.map);next.set(k,v);const bytes=[...next].reduce((n,[key,value])=>n+2*(key.length+value.length),0);if(bytes>5*1024*1024)throw Error('quota');write(k,v);};
 assert.ok(JSON.stringify(doc).length<16*1024*1024);restoreBackup(restored,doc);assert.deepEqual(loadReplays(restored.getItem('mega.replays.v1')),replays);assert.deepEqual(loadStats(restored.getItem('mega.stats.v1')).expanded,expanded);assert.deepEqual(JSON.parse(restored.getItem('mega.collection.v1')),doc.data.collection);
 t.diagnostic('LARGE_SAVE_AUDIT '+JSON.stringify({forms:collection.pokemon.length+collection.megas.length,recordRows:Object.keys(expanded.pokemon).length,packedCharacters:packed.length,storageBytes:[...restored.map].reduce((n,[k,v])=>n+2*(k.length+v.length),0)}));
});
