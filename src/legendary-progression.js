// Approved legendary boss progression, revision 30 (2026-12-08).
// Save records continue to use original family IDs for base encounters.
// Fusion encounters have independent records and rewards.
export const regionalBossGates=Object.freeze({
 mewtwo:'kanto',lugia:'johto',hooh:'johto',groudon:'hoenn',kyogre:'hoenn',
 dialga:'sinnoh',palkia:'sinnoh',reshiram:'unova',zekrom:'unova',
 xerneas:'kalos',yveltal:'kalos',necrozma:'alola',zacian:'galar',zamazenta:'galar',
 koraidon:'paldea',miraidon:'paldea'
});
export const victoryBossGates=Object.freeze({
 rayquaza:['groudon','kyogre'],giratina:['dialga','palkia'],
 arceus:['dialga','palkia','giratina'],kyurem:['reshiram','zekrom'],
 zygarde:['xerneas','yveltal'],solgaleo:['necrozma'],lunala:['necrozma'],
 eternatus:['zacian','zamazenta'],calyrex:['zacian','zamazenta'],
 terapagos:['koraidon','miraidon']
});
export const fusionBosses=Object.freeze([
 {id:'kyuremblack',name:'Black Kyurem',species:'Kyurem-Black',family:'kyurem',requires:['kyurem','zekrom'],hp:2},
 {id:'kyuremwhite',name:'White Kyurem',species:'Kyurem-White',family:'kyurem',requires:['kyurem','reshiram'],hp:2},
 {id:'necrozmaduskmane',name:'Dusk Mane Necrozma',species:'Necrozma-Dusk-Mane',family:'necrozma',requires:['necrozma','solgaleo'],hp:1.5},
 {id:'necrozmadawnwings',name:'Dawn Wings Necrozma',species:'Necrozma-Dawn-Wings',family:'necrozma',requires:['necrozma','lunala'],hp:1.5},
 {id:'calyrexice',name:'Ice Rider Calyrex',species:'Calyrex-Ice',family:'calyrex',requires:['calyrex','glastrier'],hp:1.5},
 {id:'calyrexshadow',name:'Shadow Rider Calyrex',species:'Calyrex-Shadow',family:'calyrex',requires:['calyrex','spectrier'],hp:1.5}
]);
export const fusionBossIds=new Set(fusionBosses.map(x=>x.id));
export const bossHP=Object.freeze({
 mewtwo:1.5,lugia:2,hooh:1.5,groudon:2,kyogre:2,rayquaza:2,
 dialga:2,palkia:2,giratina:2,arceus:2,reshiram:2,zekrom:2,kyurem:2,
 kyuremblack:2,kyuremwhite:2,xerneas:1.5,yveltal:1.5,zygarde:1.5,necrozma:1.5,
 solgaleo:2,lunala:2,necrozmaduskmane:1.5,necrozmadawnwings:1.5,
 zacian:1.5,zamazenta:2,eternatus:1,calyrex:2,calyrexice:1.5,calyrexshadow:1.5,
 koraidon:1.5,miraidon:1.5,terapagos:1.5
});
const qualifying=r=>r?.difficulty==='normal'||r?.difficulty==='hard';
// Standard badges and Hall are separate from specializedHall in the existing save schema.
export function hasRegionalBossClear(progress,region){
 if((progress?.hall||[]).some(r=>r.region===region&&!r.league&&qualifying(r)))return true;
 return Object.values(progress?.badges||{}).some(rows=>[region,region+':doubles'].some(k=>qualifying(rows?.[k])&&Number(rows[k].clears)>0));
}
const names={necrozma:'Ultra Necrozma',hooh:'Ho-Oh',kyurem:'Kyurem'};
const label=k=>names[k]||k.charAt(0).toUpperCase()+k.slice(1);
export function legendaryGate(key,{challenge,legendary,collection}={}){
 const region=regionalBossGates[key];
 if(region)return {unlocked:hasRegionalBossClear(challenge,region),reason:'Complete the '+label(region)+' Standard Nuzlocke on Normal or Hard (Singles or Doubles).'};
 const prerequisites=victoryBossGates[key];
 if(prerequisites)return {unlocked:prerequisites.every(k=>(legendary?.records?.[k]?.win||0)>0),reason:'Defeat '+prerequisites.map(label).join(', ')+' at least once.'};
 const fusion=fusionBosses.find(f=>f.id===key);
 if(fusion)return {unlocked:fusion.requires.every(k=>collection?.pokemon?.includes(k)),reason:'Own '+fusion.requires.map(label).join(' and ')+'.'};
 return {unlocked:false,reason:'Unknown legendary encounter.'};
}
export function requireLegendaryGate(key,context){
 const gate=legendaryGate(key,context);
 if(!gate.unlocked)throw Error(gate.reason);
}
