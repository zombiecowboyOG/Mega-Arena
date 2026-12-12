// Source-derived, idempotent bulk release. Never change an existing approved entry.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {Dex} from '@pkmn/sim';
import {customMegas,id,officialMegas} from '../src/roster.js';
import {makeCustomAbilities} from '../src/abilities.js';
import {makeLateAbilities,lateBattleStates} from '../src/late-mega-mechanics.js';
const source=JSON.parse(await readFile('data/remaining-mega-release-plan.json','utf8'));
const existing=new Set(customMegas.map(m=>id(m.base))),official=new Set(officialMegas(Dex,{includeDeferred:true}).map(s=>s.id));
const abilities={...makeCustomAbilities(Dex),...makeLateAbilities(Dex)};
const names=new Set(['Normal','Fire','Water','Electric','Grass','Ice','Fighting','Poison','Ground','Flying','Psychic','Bug','Rock','Ghost','Dragon','Dark','Steel','Fairy']);
const old=JSON.parse((await readFile('src/remaining-mega-entries.generated.js','utf8')).split('export const remainingMegaEntries=')[1].trim().replace(/;$/,''));
const entries=[...old],accepted=[],blocked=[],skipped=[];
for(const r of source){
 if(existing.has(id(r.base))){skipped.push({page:r.page,base:r.base,reason:'already introduced'});continue;}
 const base=Dex.species.get(r.base);
 const reasons=[];
 if(!base.exists||base.num!==r.num)reasons.push('Simulator species ID or national number mismatch');
 if(base.exists&&base.evos?.length)reasons.push('Not a final evolution');
 if(base.exists&&(r.stats[0]!==base.baseStats.hp||r.stats.reduce((a,b)=>a+b,0)!==Object.values(base.baseStats).reduce((a,b)=>a+b,0)+100))reasons.push('HP/BST mismatch against simulator '+JSON.stringify(base.baseStats));
 if(official.has(id(r.base)+'mega'))reasons.push('Official Mega exists; preserve official version');
 if(!Dex.abilities.get(r.ability).exists&&!abilities[id(r.ability)])reasons.push('Ability not implemented: '+r.ability);
 const type=r.type==='Variable'&&r.base==='Silvally'?'Normal':r.type;
 if(!type.split('/').every(t=>names.has(t)))reasons.push('Unresolved type configuration');
 const moves=s=>s?s.split(/[,;|]/).map(x=>x.trim()).filter(Boolean):[];
 const added=moves(r.addedMoves),removed=moves(r.removedMoves);
 if([...added,...removed].some(m=>!Dex.moves.get(m).exists))reasons.push('Unknown approved move');
 if(base.battleOnly&&!lateBattleStates.has(r.base))reasons.push('Battle-only form requires dedicated handling');
 if(reasons.length){blocked.push({page:r.page,base:r.base,reasons});continue;}
 entries.push([base.name,r.stone,type,r.ability,r.stats,r.page,added,removed]);existing.add(id(base.name));accepted.push({page:r.page,base:base.name,ability:r.ability,stats:r.stats,battleOnly:r.battleOnly,validation:'source and simulator checks passed; competitive playtest pending'});
}
// Never partially introduce a paired battle form.
for(const pair of [['Wishiwashi','Wishiwashi-School'],['Minior','Minior-Meteor'],['Eiscue','Eiscue-Noice'],['Palafin','Palafin-Hero'],['Terapagos','Terapagos-Terastal']]){
 const present=pair.filter(n=>entries.some(e=>e[0]===n));
 if(present.length===1){const index=entries.findIndex(e=>e[0]===present[0]);const [removed]=entries.splice(index,1);const idx=accepted.findIndex(e=>e.base===present[0]);if(idx>=0)accepted.splice(idx,1);blocked.push({page:removed[5],base:removed[0],reasons:['Paired battle form did not validate']});}
}
await writeFile('src/remaining-mega-entries.generated.js','// Generated from the approved source, never experimental variants.\nexport const remainingMegaEntries='+JSON.stringify(entries,null,2)+';\n');
await mkdir('reports/full-roster',{recursive:true});
await writeFile('reports/full-roster/source-audit.json',JSON.stringify({source:'Master Megas - Standardized Abilities.pdf',candidates:source.length,added:accepted.length,totalGenerated:entries.length,accepted,blocked,skipped},null,2)+'\n');
console.log('Remaining Mega source audit: '+accepted.length+' accepted, '+blocked.length+' blocked, '+skipped.length+' already introduced');if(blocked.length)console.log('BLOCKED '+JSON.stringify(blocked));
