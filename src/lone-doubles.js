// The simulator uses two concrete active objects in Doubles, even when a
// position is vacant. Reuse one actual eliminated teammate as its permanent
// zero-HP placeholder. It is never switched in, revived, or counted alive.
export function loneDoublesTeam(team,survivingSlots){
 if(survivingSlots.length!==1)throw Error('A lone-survivor battle requires exactly one living Pokémon.');
 const live=survivingSlots[0],dead=team.findIndex((_,i)=>i!==live);
 if(dead<0)throw Error('No eliminated teammate is available for the vacant position.');
 return [team[live],team[dead]];
}
export function initLoneDoubles(battle){
 const side=battle.p1;
 if(battle.gameType!=='doubles'||side.pokemon.length!==2)throw Error('Invalid lone-survivor Doubles setup.');
 const vacant=side.pokemon[1];
 vacant.hp=0;vacant.fainted=true;vacant.status='fnt';vacant.isActive=false;vacant.isStarted=false;
 vacant.switchFlag=false;vacant.getMoveRequestData=()=>null;
 side.pokemonLeft=1; battle.megaArenaVacantSlot=vacant;
 const switchIn=battle.actions.switchIn;
 battle.actions.switchIn=function(mon,pos,...args){
  if(mon===vacant){
   // The engine recounts the team immediately before starting turn one.
   // Restore the actual living count and initialize the empty position
   // without emitting a switch, faint, or ability activation event.
   if(!side.active[pos])side.active[pos]=vacant;
   side.pokemonLeft=side.pokemon.filter(p=>!p.fainted).length;
   return false;
  }
  return switchIn.call(this,mon,pos,...args);
 };
 return vacant;
}
