import {fixedGender} from './gender.js';
import {id,checkReleaseSet,isMegaEquivalentItem,occupiesMegaSlot,megaBase} from './roster.js';
import {poolFor,moveId} from './builds.js';
const stats=['hp','atk','def','spa','spd','spe'];
export function validateTeam(Dex,dex,sets){
 if(!Array.isArray(sets)||sets.length<1||sets.length>6)return ['Each side needs 1–6 Pokémon.'];
 const issues=[],used=new Set();let megaCount=0;
 for(const [i,s] of sets.entries()){
  const fail=message=>issues.push('Slot '+(i+1)+' ('+(s.species||'unknown')+'): '+message);
  const base=dex.species.get(s.species||''),item=dex.items.get(s.item||'');
  if(!base.exists){fail('Unknown Pokémon.');continue;}
  const family=id(base.baseSpecies||base.name);
  if(used.has(family))fail('Duplicate species, including alternate forms.');used.add(family);
  // The two Let's Go partner forms are assigned PWT aces. Keep every other nonstandard form restricted.
  const partnerForm=['pikachustarter','eeveestarter'].includes(base.id);
  if(base.num<=0||base.battleOnly||base.isNonstandard&&!['Past','Unobtainable'].includes(base.isNonstandard)&&!partnerForm)fail('Not an eligible starting Pokémon.');
  try{checkReleaseSet(Dex,dex,s)}catch(e){fail(e.message)}
  if(s.item&&!item.exists)fail('Unknown held item: '+s.item);
  if(item.exists&&item.isNonstandard&&!['Past','Unobtainable'].includes(item.isNonstandard)&&!isMegaEquivalentItem(item))fail('Unavailable held item.');
  if(occupiesMegaSlot(dex,s))megaCount++;
  if(isMegaEquivalentItem(item)){
   const targets=typeof item.megaStone==='string'?[item.megaStone]:Object.values(item.megaStone||{});
   if(targets.length&&!targets.some(n=>id(megaBase(dex.species.get(n)))===base.id||Array.isArray(dex.species.get(n).battleOnly)&&dex.species.get(n).battleOnly.some(x=>id(x)===base.id)))fail(item.name+' does not match this Pokémon.');
  }
  // The Creation Trio's matching Mega Stone replaces only its Origin-form item requirement.
  const originMega=['dialgaorigin','palkiaorigin','giratinaorigin'].includes(base.id)&&typeof item.megaStone==='object'&&id(item.megaStone[base.name]||'')===base.id+'mega';
  if(!originMega){
   if(base.requiredItems?.length&&!base.requiredItems.some(n=>id(n)===id(s.item)))fail('Requires '+base.requiredItems.join(' or ')+'.');
   else if(base.requiredItem&&id(base.requiredItem)!==id(s.item))fail('Requires '+base.requiredItem+'.');
  }
  const fixed=fixedGender(base);
  if(s.gender&&(!['M','F','N'].includes(s.gender)||(fixed?s.gender!==fixed:s.gender==='N')))fail('Gender must match the selected Pokémon or form.');
  if(!s.ability||!Object.values(base.abilities||{}).some(a=>id(a)===id(s.ability)))fail('Ability must belong to the starting form: '+Object.values(base.abilities||{}).join(', ')+'.');
  if(s.nature&&!dex.natures.get(s.nature).exists)fail('Unknown nature.');
  if(s.level!==undefined&&(!Number.isInteger(s.level)||s.level<1||s.level>100))fail('Level must be an integer from 1 to 100.');
  for(const [key,limit] of [['evs',252],['ivs',31]]){
   const values=s[key]||{};
   for(const [stat,n] of Object.entries(values))if(!stats.includes(stat)||!Number.isInteger(n)||n<0||n>limit)fail(key.toUpperCase()+' '+stat+' must be 0–'+limit+'.');
   if(key==='evs'&&Object.values(values).reduce((a,b)=>a+b,0)>510)fail('Total EVs cannot exceed 510.');
  }
  if(!s.moves?.length||s.moves.length>4){fail('Choose 1–4 moves.');continue;}
  const pool=poolFor(Dex,Dex.species.get(base.name)),seen=new Set();
  for(const name of s.moves){
   const m=dex.moves.get(name),key=moveId(name);
   if(seen.has(key))fail('Duplicate move: '+name);seen.add(key);
   if(!m.exists){fail('Unknown move: '+name);continue;}
   if(!pool.has(key)&&!(base.id==='smeargle'&&!m.flags?.nosketch&&!m.isZ&&!m.isMax&&m.id!=='struggle'))fail(name+' is outside this species’ National Dex learnset.');
   if(item.id==='assaultvest'&&m.category==='Status')fail('Assault Vest prevents '+name+'.');
  }
 }
 if(megaCount>1)issues.push('Only one Mega Stone, Primal Orb, or Mega-capable Rayquaza per team.');
 return issues;
}
export function requireValidTeam(Dex,dex,sets){
 const errors=validateTeam(Dex,dex,sets);if(errors.length)throw Error(errors.join('\n'));return sets;
}
