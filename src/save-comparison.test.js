import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compareTransfer} from './save-comparison.js';
import {freshProgress} from './nuzlocke.js';

const save=()=>({
 nuzlocke:freshProgress(),stats:{version:1,rows:{}},shinies:{version:1,unlocked:{}},
 feats:{version:1,earned:[]},collection:{pokemon:['butterfree'],megas:['butterfreemega']}
});
const crest={difficulty:'hard',permanentFainting:true,clears:2};
test('Safari progress can be previewed against a separate Home Screen save without mutation',()=>{
 const app=save(),safari=save();
 safari.nuzlocke.badges.jolteonmega={kanto:crest};
 safari.feats.earned.push('feat-horn-to-horn');
 const before=structuredClone([app,safari]);
 const [earned,crests]=compareTransfer(app,safari);
 assert.equal(earned.here,0);
 assert.ok(earned.backup>=4);
 assert.deepEqual(crests,{label:'Regional crests',here:0,backup:1,missing:0,reduced:0});
 assert.deepEqual([app,safari],before);
 assert.ok(compareTransfer(safari,safari).every(r=>!r.missing&&!r.reduced));
});
test('equal totals still warn about distinct achievements, crests, Pokémon, Megas and shinies',()=>{
 const here=save(),file=save();
 here.nuzlocke.badges.jolteonmega={kanto:crest};
 file.nuzlocke.badges.butterfreemega={kanto:crest};
 here.feats.earned.push('feat-horn-to-horn');file.feats.earned.push('feat-pincer-victory');
 here.collection.pokemon.push('pikachu');file.collection.pokemon.push('charizard');
 here.collection.megas.push('venusaurmega');file.collection.megas.push('pinsirmega');
 here.shinies.unlocked.butterfree=false;file.shinies.unlocked.jolteon=true;
 for(const row of compareTransfer(here,file)){
  assert.equal(row.here,row.backup,row.label);
  assert.equal(row.missing,1,row.label);
 }
});
test('a weaker tier or lower clear count warns even with the same crest identity',()=>{
 const here=save(),file=save();
 here.nuzlocke.badges.jolteonmega={kanto:crest,'kanto:doubles':crest};
 file.nuzlocke.badges.jolteonmega={kanto:{...crest,difficulty:'easy'},'kanto:doubles':{...crest,clears:1}};
 const [,crests]=compareTransfer(here,file);
 assert.equal(crests.missing,0);assert.equal(crests.reduced,2);
 assert.equal(compareTransfer(file,here)[1].reduced,0);
});
