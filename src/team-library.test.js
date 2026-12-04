import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadLibrary,emptyLibrary,teamsFor,getTeam,selectTeam,saveNamedTeam,duplicateTeam,deleteTeam,exportLibrary,importLibrary} from './team-library.js';
const text='Jolteon @ Jolteonite\nAbility: Volt Absorb\n- Thunderbolt';
const doubleText=text+'\n\nBlastoise @ Leftovers\nAbility: Torrent\n- Protect';
test('old saved team migrates without changing the original Showdown text',()=>{
 const lib=loadLibrary(null,text);assert.equal(lib.teams.length,1);assert.equal(lib.teams[0].text,text);assert.equal(lib.teams[0].format,'singles');
 assert.equal(lib.selected.singles,'legacy');assert.deepEqual(loadLibrary(JSON.stringify(lib),text),lib);
});
test('named teams are independently stored, edited and selected by format',()=>{
 let lib=saveNamedTeam(emptyLibrary(),{name:'Rain',format:'singles',text});const first=lib.selected.singles;
 lib=saveNamedTeam(lib,{name:'Rain',format:'doubles',text:doubleText});const second=lib.selected.doubles;
 assert.notEqual(first,second);assert.equal(teamsFor(lib,'singles').length,1);assert.equal(teamsFor(lib,'doubles').length,1);
 lib=saveNamedTeam(lib,{id:first,name:'Sun',format:'singles',text:text+'\n- Shadow Ball'});assert.equal(getTeam(lib,first).name,'Sun');assert.equal(getTeam(lib,second).text,doubleText);
 assert.throws(()=>selectTeam(lib,'doubles',first),/collection/);assert.deepEqual(loadLibrary(JSON.stringify(lib)),lib);
});
test('duplicate, save as new, and delete leave other copies intact',()=>{
 let lib=saveNamedTeam(emptyLibrary(),{name:'Rain',format:'singles',text});const original=lib.selected.singles;
 lib=duplicateTeam(lib,original);const duplicate=lib.selected.singles;assert.equal(getTeam(lib,duplicate).name,'Rain copy');
 lib=saveNamedTeam(lib,{name:'Rain',format:'singles',text});assert.equal(getTeam(lib,lib.selected.singles).name,'Rain (2)');
 lib=deleteTeam(lib,original);assert.equal(getTeam(lib,original),null);assert.equal(getTeam(lib,duplicate).text,text);assert.equal(lib.teams.length,2);
});
test('backup round-trip merges teams and skips identical entries without overwriting conflicts',()=>{
 let lib=saveNamedTeam(emptyLibrary(),{name:'Rain',format:'singles',text});
 const saved=lib.selected.singles;let backup=saveNamedTeam(emptyLibrary(),{name:'Rain',format:'singles',text:doubleText});
 backup=saveNamedTeam(backup,{name:'Rain',format:'doubles',text:doubleText});
 const result=importLibrary(lib,exportLibrary(backup));assert.equal(result.teams.length,3);
 assert.equal(result.selected.singles,saved);assert.equal(getTeam(result,saved).text,text);
 assert.ok(result.teams.some(t=>t.name==='Rain (2)'&&t.format==='singles'));
 const repeat=importLibrary(result,exportLibrary(result));assert.equal(repeat.teams.length,3);
 assert.throws(()=>importLibrary(lib,'{}'),/Invalid/);assert.throws(()=>saveNamedTeam(lib,{name:' ',format:'singles',text}),/name/);
});
