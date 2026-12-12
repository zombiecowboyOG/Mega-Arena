import {speciesOf} from './protocol.js';
export const activePosition=ident=>Math.max(0,(String(ident||'')[2]||'a').charCodeAt(0)-97)||0;
export const alivePokemon=p=>!!p&&!p.fainted&&p.hp!==0&&!String(p.condition||'').includes('fnt')&&!/^0(?:\/|$)/.test(p.condition||'');
export const availableSwitches=(party,chosen=[])=>party.map((p,i)=>({p,index:i+1})).filter(({p,index})=>!p.active&&alivePokemon(p)&&!chosen.includes(index));
// Requests may conceal trapping abilities or contain a locked continuation move. AI must not probe hidden information with a switch.
export const canAISwitch=a=>!!a&&!a.trapped&&!a.maybeTrapped&&!(a.moves?.length===1&&a.moves[0].target==null);
export const megaSuffix=a=>a?.canMegaEvo?' mega':a?.canMegaEvoX?' megax':a?.canMegaEvoY?' megay':'';
export function moveTargets(target,position,own,foes){
 const ally=own.map((p,i)=>({p,loc:-(i+1),position:i,side:'ally'})).filter(x=>alivePokemon(x.p));
 const enemy=foes.map((p,i)=>({p,loc:i+1,position:i,side:'foe'})).filter(x=>alivePokemon(x.p));
 if(['normal','any'].includes(target))return [...enemy,...ally.filter(x=>x.position!==position)];
 if(target==='adjacentFoe')return enemy;
 if(target==='adjacentAlly')return ally.filter(x=>x.position!==position);
 if(target==='adjacentAllyOrSelf')return ally;
 return null;
}
// The request's target is authoritative. A locked move (Meteor Beam,
// Fly, Outrage, recharge, etc.) intentionally has no target field.
// Supplying the ordinary Dex target here creates an invalid choice.
export function requestedTargets(slot,position,own,foes){
 const target=slot?.target,targets=moveTargets(target,position,own,foes);
 if(targets===null||targets.length)return targets;
 // A required positional target may be empty or fainted. The engine will
 // decide whether the attack retargets or fails; zero is not a legal choice.
 const loc=target==='adjacentAlly'?-(position^1)-1:target==='adjacentAllyOrSelf'?-(position+1):1;
 const side=loc<0?'ally':'foe',index=Math.abs(loc)-1;
 return [{loc,position:index,side,p:(loc<0?own:foes)[index]||null,empty:true}];
}
export function moveChoice(index,target,suffix=''){return 'move '+index+(target?' '+target:'')+suffix;}
export function leadChoice(picks,partyLength){return 'team '+[...picks,...Array.from({length:partyLength},(_,i)=>i+1).filter(i=>!picks.includes(i))].join('');}
export function switchChoices(force,party,choose=(xs)=>xs[0]){
 const used=[];return force.map(must=>{if(!must)return 'pass';const xs=availableSwitches(party,used),pick=choose(xs);if(!pick)return 'pass';used.push(pick.index);return 'switch '+pick.index;}).join(', ');
}
export function targetName(x){return speciesOf(x.p?.details||x.p?.species?.name||x.p?.species||'Pokémon');}
