// Source: Master Megas - Kanto Layout 07.pdf, Mega Jolteon entry.
// Stone name is provisional; no added moves. Do not infer unpublished custom entries.
export const customMegas = [{base:'Jolteon',name:'Jolteon-Mega',stone:'Jolteonite',types:['Electric'],ability:'Electromorphosis',stats:{hp:65,atk:70,def:85,spa:140,spd:110,spe:155},source:'Kanto Layout 07, printed page 56'}];
export const id = s => String(s).toLowerCase().replace(/[^a-z0-9]/g,'');
export function makeMod(Dex){
 const Pokedex={},Items={};
 const stoneUsesMap=typeof Dex.items?.get('Charizardite X').megaStone==='object';
 for(const m of customMegas){
  const base=Dex.species.get(m.base), key=id(m.name);
  if(!base.exists||m.stats.hp!==base.baseStats.hp||Object.values(m.stats).reduce((a,b)=>a+b,0)!==Object.values(base.baseStats).reduce((a,b)=>a+b,0)+100)throw Error('Roster stat validation failed: '+m.name);
  Pokedex[id(m.base)]={inherit:true,otherFormes:[...new Set([...(base.otherFormes||[]),m.name])],formeOrder:[...new Set([m.base,...(base.formeOrder||[]),m.name])]};
  Pokedex[key]={num:base.num,name:m.name,baseSpecies:m.base,forme:'Mega',types:m.types,baseStats:m.stats,abilities:{0:m.ability},heightm:base.heightm,weightkg:base.weightkg,color:base.color,eggGroups:base.eggGroups,requiredItem:m.stone,battleOnly:m.base,changesFrom:m.base};
  Items[id(m.stone)]={name:m.stone,num:-1001,gen:9,megaStone:stoneUsesMap?{[m.base]:m.name}:m.name,megaEvolves:m.base,desc:'Allows '+m.base+' to Mega Evolve.',onTakeItem(item,pokemon,source){if(item.megaEvolves===pokemon.baseSpecies.baseSpecies||source&&item.megaEvolves===source.baseSpecies.baseSpecies)return false;return true;}};
 }
 return {Scripts:{inherit:'gen9'},Pokedex,Items,Formats:[{name:'[Gen 9] Mega Arena',mod:'megaarena',gameType:'singles',ruleset:['NatDex Mod','Team Preview','Cancel Mod','Max Team Size = 6','Max Level = 100'],debug:true}]};
}