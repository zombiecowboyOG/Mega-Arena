// Experimental only: not registered in the live Arena roster.
export const feedingGround={
 name:'Feeding Ground',num:-109,gen:9,desc:'This Pokémon and its allies deal 30% more attack damage to sleeping opponents while it is active.',shortDesc:'This Pokémon and its allies deal 30% more attack damage to sleeping foes.',flags:{},
 onAnyModifyDamage(damage,source,target,move){
  const holder=this.effectState.target;
  if(!holder||holder.fainted||!holder.isActive||!source||!target||!move||move.category==='Status'||target.status!=='slp'||!source.isAlly(holder)||target.isAlly(holder))return;
  this.add('-activate',holder,'ability: Feeding Ground','[of] '+source);
  return this.chainModify([5325,4096]);
 }
};
