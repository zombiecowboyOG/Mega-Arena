import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SAVE_ERA,LEGACY_SAVE_KEYS,eraKey,openArenaStorage} from './save-era.js';
function fakeStorage(initial={}){
 const map=new Map(Object.entries(initial));
 return {map,getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,String(value)),removeItem:key=>map.delete(key)};
}
test('world reset removes every legacy Arena key, never unrelated origin data',()=>{
 const raw=fakeStorage({...Object.fromEntries(LEGACY_SAVE_KEYS.map(key=>[key,'pre-reset data'])),'other.app':'keep','mega.another-project':'keep'});
 const {storage,reset}=openArenaStorage(()=>raw);
 assert.equal(reset,true);
 for(const key of LEGACY_SAVE_KEYS){assert.equal(raw.getItem(key),null);assert.equal(storage.getItem(key),null);}
 assert.equal(raw.getItem('other.app'),'keep');assert.equal(raw.getItem('mega.another-project'),'keep');
});
test('new progress survives reload and writes from an old open tab',()=>{
 const raw=fakeStorage(),first=openArenaStorage(()=>raw);
 assert.equal(first.reset,false);
 for(const key of LEGACY_SAVE_KEYS)first.storage.setItem(key,'fresh '+key);
 assert.equal(raw.getItem('mega.'+SAVE_ERA+'.stats.v1'),'fresh mega.stats.v1');
 raw.setItem('mega.stats.v1','stale tab overwrite');
 const second=openArenaStorage(()=>raw);
 assert.equal(second.reset,false);
 for(const key of LEGACY_SAVE_KEYS)assert.equal(second.storage.getItem(key),'fresh '+key);
 assert.equal(raw.getItem('mega.stats.v1'),null);
 assert.equal(openArenaStorage(()=>raw).reset,false);
 second.storage.removeItem('mega.team1');assert.equal(raw.getItem(eraKey('mega.team1')),null);
});
test('blocked storage does not expose or reuse legacy data',()=>{
 const raw=fakeStorage({'mega.stats.v1':'legacy'});
 raw.removeItem=()=>{throw Error('blocked')};
 const {storage}=openArenaStorage(()=>raw);
 assert.equal(storage.getItem('mega.stats.v1'),null);
 assert.equal(raw.getItem('mega.stats.v1'),'legacy');
 const inaccessible=openArenaStorage(()=>{throw Error('blocked')});
 assert.equal(inaccessible.reset,false);
 assert.throws(()=>inaccessible.storage.getItem('mega.stats.v1'),/blocked/);
 assert.throws(()=>storage.setItem('other.app','bad'),/Unknown Arena/);
});
