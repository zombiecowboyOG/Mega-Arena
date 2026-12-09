// Experimental only. Do not alter the released Lookout until the comparison is approved.
export function installLookoutTrial(mod,variant){
 const a=mod.Abilities.lookout;
 if(variant==='control')return mod;
 a.desc=a.desc.replace('30%','50%');a.shortDesc=a.shortDesc.replace('30%','50%');
 a.onSourceModifyDamage=function(damage,source,target,move){if(move.category!=='Status'&&this.effectState.revealed?.some(r=>r.foe===source&&r.move===move.id))return this.chainModify(.5);};
 if(variant==='expanded'){
  a.desc='Reveals each active foe’s highest-power damaging move on entry and each new foe’s strongest damaging move as it enters. Damage from those moves is reduced by 50% until Watchog switches out.';
  a.shortDesc='Reveals incoming foes’ strongest moves and reduces their damage by 50%.';
  a.onAnySwitchIn=function(foe){
   const holder=this.effectState.target;
   if(!holder?.isActive||!holder.adjacentFoes().includes(foe)||!this.effectState.revealed||this.effectState.revealed.some(r=>r.foe===foe))return;
   const moves=foe.moveSlots.map(slot=>this.dex.moves.get(slot.id)).filter(m=>m.category!=='Status'&&m.exists);
   const power=m=>m.ohko?150:m.basePower||80;
   moves.sort((a,b)=>power(b)-power(a));
   if(moves.length){this.effectState.revealed.push({foe,move:moves[0].id});this.add('-activate',holder,'ability: Lookout',moves[0].name,'[of] '+foe);}
  };
 }
 return mod;
}
