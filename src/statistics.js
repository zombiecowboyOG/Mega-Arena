// Compact, persistent battle aggregates. One row per Mega / format / mode /
 // opponent / difficulty combination. No unbounded raw battle log storage.
import {id,primalTarget,rayquazaMegaSet} from './roster.js';
import {blankRole,roleFields,roleSummary} from './role-metrics.js';
export const emptyStats=()=>({version:1,rows:{}});
export function loadStats(raw){
 try{const s=JSON.parse(raw);if(s?.version===1&&s.rows&&typeof s.rows==='object'&&!Array.isArray(s.rows))return s;}catch{}
 return emptyStats();
}
export function identifyMega(dex,catalog,sets){
 for(const s of sets){
  const item=dex.items.get(s.item||''),primal=primalTarget(item);
  const targets=primal?[primal]:rayquazaMegaSet(s)?['Rayquaza-Mega']:typeof item.megaStone==='string'?[item.megaStone]:Object.values(item.megaStone||{});
  const p=catalog.find(p=>p.mega&&id(p.set.species)===id(s.species)&&targets.some(n=>id(n)===p.id));
  if(p)return p;
 }
 return null;
}
const numbers=['battles','wins','losses','draws','forfeits','limited','transformed','transformedCompleted','survived','damage','activations','moves','turns'];
const blank=()=>Object.fromEntries(numbers.map(k=>[k,0]));
export const isRecordedMode=mode=>mode==='challenge'||mode==='playtest';
// Historical practice rows remain in local storage, but never contribute to active records or exports.
export function competitiveStats(stats){return {...stats,rows:Object.fromEntries(Object.entries(stats.rows).filter(([,row])=>isRecordedMode(row.mode)))};}
export function recordBattle(stats,meta,result){
 if(!isRecordedMode(meta.mode))return stats;
 const outcome=result.outcome;
 if(!['win','loss','draw','forfeit','turn-limit','incomplete'].includes(outcome))return stats;
 if(['turn-limit','incomplete'].includes(outcome)&&meta.mode!=='playtest')return stats;
 const key=JSON.stringify([meta.mega||'none',meta.format,meta.mode,meta.difficulty,meta.opponentKey||'random',meta.size||0,meta.selfDifficulty||'']);
 const row={...blank(),...stats.rows[key],...meta,updatedAt:new Date().toISOString()};
 row.battles++;row.turns+=Number(result.turns)||0;
 if(outcome==='win')row.wins++;else if(outcome==='loss')row.losses++;else if(outcome==='draw')row.draws++;else if(outcome==='forfeit')row.forfeits++;else row.limited++;
 if(result.transformed&&result.roleMetricsVersion===1&&result.roleMetrics){row.roleSamples=(row.roleSamples||0)+1;row.roleTotals={...blankRole(),...row.roleTotals};for(const k of roleFields)row.roleTotals[k]+=Number(result.roleMetrics[k])||0;}
 if(result.transformed){row.transformed++;row.damage+=Number(result.damage)||0;row.activations+=Number(result.activations)||0;row.moves+=Number(result.moves)||0;
  if(['win','loss','draw','forfeit'].includes(outcome)){row.transformedCompleted++;if(!result.fainted)row.survived++;}
 }
 return {...stats,rows:{...stats.rows,[key]:row}};
}
export function selectStats(stats,filters={}){
 return Object.values(stats.rows).filter(r=>Object.entries(filters).every(([k,v])=>!v||v==='all'||String(r[k])===String(v)));
}
export function aggregateStats(rows){
 const sum=blank();for(const row of rows)for(const k of numbers)sum[k]+=Number(row[k])||0;
 const roleTotals=blankRole();let roleSamples=0;for(const row of rows){roleSamples+=Number(row.roleSamples)||0;for(const k of roleFields)roleTotals[k]+=Number(row.roleTotals?.[k])||0;}
 const decided=sum.wins+sum.losses+sum.forfeits;
 return {...sum,rolePerformance:roleSummary(roleTotals,roleSamples),winRate:decided?100*sum.wins/decided:null,activationRate:sum.battles?100*sum.transformed/sum.battles:null,survivalRate:sum.transformedCompleted?100*sum.survived/sum.transformedCompleted:null,averageDamage:sum.transformed?sum.damage/sum.transformed:null,averageActivations:sum.transformed?sum.activations/sum.transformed:null,averageTurns:sum.battles?sum.turns/sum.battles:null};
}
export function groupStats(rows,field){
 const groups=new Map();for(const r of rows){const key=r[field]||'none',list=groups.get(key)||[];list.push(r);groups.set(key,list);}
 return [...groups.entries()].map(([key,rows])=>({key,...aggregateStats(rows)})).sort((a,b)=>b.battles-a.battles||String(a.key).localeCompare(String(b.key)));
}
