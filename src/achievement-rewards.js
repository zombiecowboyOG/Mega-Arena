// Rewards are derived from the already-earned achievement records. The
// collection's existing per-source claim ledger is the sole consumption store.
import {battleFeats} from './battle-feats.js';
import {specializedTiers} from './specialized-leagues.js';
export const achievementTiers=Object.freeze({
 common:Object.freeze({pokemon:1,megas:0}),uncommon:Object.freeze({pokemon:2,megas:0}),
 rare:Object.freeze({pokemon:0,megas:1}),exceptional:Object.freeze({pokemon:2,megas:1})
});
// Exclude direct league completion, difficulty and region-clear milestones,
// and Frontier Symbols: those already have clear/symbol reward sources.
// Cumulative milestones have their own once-only credit for sustained play.
const tiers=Object.freeze({
 'trainers-1':'common','trainers-10':'uncommon','trainers-25':'rare','trainers-50':'exceptional',
 'clears-10':'rare','clears-25':'exceptional','megas-5':'uncommon','megas-10':'rare',
 'crests-10':'uncommon','crests-25':'exceptional','dual-format':'uncommon','all-regions':'exceptional',
 'shinies-1':'common','shinies-5':'uncommon','shinies-10':'rare','shinies-25':'exceptional',
 'feat-sky-and-sea':'uncommon','feat-sibling-rivalry':'uncommon','feat-rain-dance':'uncommon','feat-sandstorm-duo':'uncommon',
 'feat-last-hp':'rare','feat-two-for-one':'rare','feat-hat-trick':'uncommon','feat-mega-vs-mega':'rare'
});
const feats=new Map(battleFeats.map(f=>[f.id,f]));
export function legacyAchievementReward(id){
 const milestone=/^specialized-all-(monotype|generation)-(singles|doubles)-(pokeball|greatball|ultraball|masterball)$/.exec(id);
 if(milestone){const n=specializedTiers.indexOf(milestone[3])+(milestone[1]==='monotype'?2:1);return {tier:'Collective milestone',pokemon:n,megas:n,team:[],mega:null};}
 const feat=feats.get(id),tier=tiers[id]||(feat?'common':null);
 if(!tier)return null;
 return {tier,...achievementTiers[tier],team:[...(feat?.pokemon||[])],mega:null};
}
export function legacyAchievementRewardSources(rows=[]){
 const out=[],seen=new Set();
 for(const row of rows||[]){
  if(!row.earned||seen.has(row.id))continue;
  const reward=legacyAchievementReward(row.id);if(!reward)continue;
  seen.add(row.id);out.push({key:'achievement:'+row.id,label:'Achievement · '+row.name,...reward});
 }
 return out;
}
export function achievementRewardLabel(reward){
 if(!reward)return 'No additional unlock reward';
 const parts=[];
 if(reward.pokemon)parts.push(reward.pokemon+' Pokémon unlock'+(reward.pokemon===1?'':'s'));
 if(reward.megas)parts.push(reward.megas+' Mega unlock'+(reward.megas===1?'':'s'));
 return parts.join(' + ');
}

// Standalone achievements are records only. Collective league milestones
// retain the mode reward they display, rather than paying an extra bonus.
export function achievementReward(id){return id.startsWith('specialized-all-')?legacyAchievementReward(id):null;}
export function achievementRewardSources(rows=[]){return legacyAchievementRewardSources(rows.filter(r=>r.id.startsWith('specialized-all-')));}
