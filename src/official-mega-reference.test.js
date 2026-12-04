import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Dex} from '@pkmn/sim';
import {makeMod,officialMegas,releasedMegas,customMegas,id,officialAbilityUpdates,deferredOfficialMegas} from './roster.js';
import {buildCatalog,doublesCatalog} from './builds.js';
const ref=JSON.parse(readFileSync(new URL('./official-mega-reference.json',import.meta.url),'utf8'));
const keys=['hp','atk','def','spa','spd','spe'];
const stats=s=>Object.fromEntries(keys.map(k=>[k,s?.[k]]));
test('all released official Mega and Primal stats match the ability-enabled reference in the actual simulator',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex)),official=officialMegas(Dex),expected=new Map(ref.rows.filter(r=>!deferredOfficialMegas.has(r.id)).map(r=>[r.id,r])),roster=new Map(releasedMegas(Dex,dex).map(r=>[id(r.name),r]));
 const mismatches=[];
 const compare=(source,key,field,actual,wanted)=>{if(JSON.stringify(actual)!==JSON.stringify(wanted))mismatches.push({source,id:key,field,actual,expected:wanted});};
 for(const s of official){
  const r=expected.get(s.id);if(!r){mismatches.push({source:'reference',id:s.id,field:'missing'});continue;}
  compare('installed Dex',s.id,'stats',stats(s.baseStats),r.stats);
  // The pinned upstream Dex predates the December release; audit explicit overrides against the official reference.
  compare('installed Dex + confirmed updates',s.id,'ability',officialAbilityUpdates[s.id]||s.abilities[0],r.ability);
  const m=dex.species.get(s.id);
  compare('battle engine',s.id,'stats',stats(m.baseStats),r.stats);
  compare('battle engine',s.id,'ability',m.abilities[0],r.ability);
  compare('roster display',s.id,'stats',stats(roster.get(s.id)?.stats),r.stats);
  compare('roster display',s.id,'ability',roster.get(s.id)?.ability,r.ability);
 }
 for(const r of expected.values())if(!official.some(s=>s.id===r.id))mismatches.push({source:'installed Dex',id:r.id,field:'missing'});
 const singles=buildCatalog(Dex,dex),doubles=doublesCatalog(Dex,dex,singles);
 for(const r of expected.values())for(const [source,catalog] of [['singles',singles],['doubles',doubles]]){
  const p=catalog.find(p=>p.id===r.id);if(!p)mismatches.push({source,id:r.id,field:'missing'});else compare(source,r.id,'ability',p.megaAbility,r.ability);
 }
 console.log('OFFICIAL_MEGA_AUDIT '+JSON.stringify({checked:official.length,championsVerified:ref.rows.filter(r=>r.championsVerified).length,mismatches,starmie:{stats:dex.species.get('starmiemega').baseStats,ability:dex.species.get('starmiemega').abilities[0]}}));
 assert.deepEqual(mismatches,[]);
});
test('approved custom Megas retain their exact stats and abilities',()=>{
 const dex=Dex.mod('megaarena',makeMod(Dex));
 for(const m of customMegas){const s=dex.species.get(m.name),base=dex.species.get(m.base);
  assert.deepEqual(stats(s.baseStats),stats(m.stats),m.name);assert.equal(s.abilities[0],m.ability,m.name);
  assert.equal(s.baseStats.hp,base.baseStats.hp,m.name);assert.equal(s.bst,base.bst+100,m.name);
 }
});
