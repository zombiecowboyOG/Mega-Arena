// Experimental only. Do not alter the released Lookout until the comparison is approved.
export function installLookoutTrial(mod,variant){
 const a=mod.Abilities.lookout={name:'Lookout',num:-1008,gen:9,desc:'On entry, reveals each active foe’s highest-power damaging move. Damage from that foe’s revealed move is reduced by 30% until the user switches out.',shortDesc:'Reveals each active foe’s strongest move and reduces its damage by 30%.',flags:{breakable:1},onStart(pokemon){
   this.effectState.revealed=[];
   for(const foe of pokemon.adjacentFoes()){
    const moves=foe.moveSlots.map(slot=>this.dex.moves.get(slot.id)).filter(m=>m.category!=='Status'&&m.exists);
    const power=m=>m.ohko?150:m.basePower||80;
    moves.sort((a,b)=>power(b)-power(a));
    if(moves.length){this.effectState.revealed.push({foe,move:moves[0].id});this.add('-activate',pokemon,'ability: Lookout',moves[0].name,'[of] '+foe);}
   }
  },onSourceModifyDamage(damage,source,target,move){if(move.category!=='Status'&&this.effectState.revealed?.some(r=>r.foe===source&&r.move===move.id))return this.chainModify(.7);}};
 if(variant==='control')return mod;
 a.desc=a.desc.replace('30%','50%');a.shortDesc=a.shortDesc.replace('30%','50%');
 a.onSourceModifyDamage=function(damage,source,target,move){if(move.category!=='Status'&&this.effectState.revealed?.some(r=>r.foe===source&&r.move===move.id))return this.chainModify(.5);};
 if(['expanded','offensive'].includes(variant)){
  a.desc='Reveals each active foe’s highest-power damaging move on entry and each new foe’s strongest damaging move as it enters. Damage from those moves is reduced by 50% until Watchog switches out.';
  a.shortDesc='Reveals incoming foes’ strongest moves and reduces their damage by 50%.';
  // SwitchIn field handlers do not necessarily receive the incoming Pokemon.
  // Scan the holder's active adjacent foes and deduplicate per stay.
  const revealIncoming=function(){
   const holder=this.effectState.target;
   if(!holder?.isActive||!this.effectState.revealed)return;
   for(const foe of holder.adjacentFoes()){
    if(this.effectState.revealed.some(r=>r.foe===foe))continue;
    const moves=foe.moveSlots.map(slot=>this.dex.moves.get(slot.id)).filter(m=>m.category!=='Status'&&m.exists);
    const power=m=>m.ohko?150:m.basePower||80;
    moves.sort((a,b)=>power(b)-power(a));
    if(moves.length){this.effectState.revealed.push({foe,move:moves[0].id});this.add('-activate',holder,'ability: Lookout',moves[0].name,'[of] '+foe);}
   }
  };
  a.onAnySwitchIn=revealIncoming;
  a.onUpdate=revealIncoming;
 }
 if(variant==='offensive'){
  a.desc+=' Watchog also deals 30% more damage with ordinary damaging attacks against revealed opponents.';
  a.shortDesc='Reveals incoming foes’ strongest moves, halves their damage, and boosts its own attacks against revealed foes by 30%.';
  a.onModifyDamage=function(damage,source,target,move){
   if(move.category!=='Status'&&this.effectState.revealed?.some(r=>r.foe===target))return this.chainModify(1.3);
  };
 }
 return mod;
}
