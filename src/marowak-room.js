function partner(species,ability,item,nature,evs,moves,physical=false){
 return {species,ability,item,nature,evs,moves,level:100,ivs:{hp:31,atk:physical?31:0,def:31,spa:31,spd:31,spe:0}};
}

// The approved six-Pokémon roster uses regular AI lead selection.
export function marowakRoomTeam(marowak){
 return [
  {...marowak,nature:'Brave',moves:[...marowak.moves],evs:{...marowak.evs},ivs:{...marowak.ivs,spe:0}},
  partner('Farigiraf','Armor Tail','Sitrus Berry','Sassy',{hp:252,def:156,spd:100},['Trick Room','Psychic','Hyper Voice','Protect']),
  partner('Incineroar','Intimidate','Safety Goggles','Careful',{hp:252,spd:252,atk:4},['Fake Out','Flare Blitz','Knock Off','Parting Shot'],true),
  partner('Amoonguss','Regenerator','Rocky Helmet','Relaxed',{hp:252,def:252,spd:4},['Rage Powder','Spore','Pollen Puff','Protect']),
  partner('Primarina','Liquid Voice','Throat Spray','Quiet',{hp:252,spa:252,spd:4},['Hyper Voice','Moonblast','Ice Beam','Protect']),
  partner('Iron Hands','Quark Drive','Sitrus Berry','Brave',{hp:252,atk:252,spd:4},['Fake Out','Drain Punch','Wild Charge','Protect'],true)
 ];
}
