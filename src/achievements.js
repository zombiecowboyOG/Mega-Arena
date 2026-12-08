// Achievements are projections of durable progression, not a second counter
// store. Older saves and restored backups receive credit automatically.
import {legendaryBosses} from './legendary-battles.js';
import {regions,getRegion,ballTier,defeatedTrainerCount} from './nuzlocke.js';
import {leagueTypes,leagueGenerations,leagueKey,leagueLabel,specializedRecords,specializedMilestones} from './specialized-leagues.js';
import {battleFeats,emptyFeats} from './battle-feats.js';
import {facilities,frontierFormatsFor,frontierRecordKey} from './frontier.js';
const positive=v=>Number.isFinite(Number(v))&&Number(v)>0;
const count=v=>Math.max(0,Math.floor(Number(v)||0));
const formats=['singles','doubles'];
export function achievementProgress(progress,stats,shinies){
 const crests=new Map(),megaClears=new Set(),regionFormats=new Set(),hardClears=new Set(),masterClears=new Set();
 let totalBadgeClears=0;
 const add=(mega,region,format,tier)=>{
  if(!mega||!getRegion(region)||!formats.includes(format))return;
  const key=mega+'|'+region+'|'+format;
  megaClears.add(mega);regionFormats.add(region+'|'+format);
  crests.set(key,true);
  if(tier==='ultraball'||tier==='masterball')hardClears.add(key);
  if(tier==='masterball')masterClears.add(key);
 };
 for(const [mega,records] of Object.entries(progress?.badges||{})){
  for(const [key,record] of Object.entries(records||{})){
   if(!positive(record?.clears))continue;
   const [region,f]=key.split(':');if(!getRegion(region))continue;
   totalBadgeClears+=count(record.clears);add(mega,region,f==='doubles'?'doubles':'singles',ballTier(record));
  }
 }
 const hall=Array.isArray(progress?.hall)?progress.hall:[];
 const validHall=new Set();
 for(const entry of hall){
  if(!entry?.id||!entry.mega||!getRegion(entry.region)||!formats.includes(entry.format))continue;
  validHall.add(entry.id);add(entry.mega,entry.region,entry.format,entry.tier);
 }
 // Badge totals and Hall entries overlap. Do not add them together.
 const clears=Math.max(totalBadgeClears,validHall.size);
 const completedRegions=regions.filter(r=>formats.some(f=>regionFormats.has(r.id+'|'+f))).length;
 const bothFormats=regions.filter(r=>formats.every(f=>regionFormats.has(r.id+'|'+f))).length;
 const shinyCount=Object.entries(shinies?.unlocked||{}).filter(([k,v])=>/^[a-z0-9]+$/.test(k)&&typeof v==='boolean').length;
 return {trainers:defeatedTrainerCount(progress,stats),clears,megas:megaClears.size,crests:crests.size,hard:hardClears.size,master:masterClears.size,completedRegions,bothFormats,shinies:shinyCount,regionFormats};
}
export function achievements(progress,stats,shinies,feats=emptyFeats(),frontier=null,royale=null,pwt=null){
 const p=achievementProgress(progress,stats,shinies),rows=[];
 const add=(id,category,name,description,current,target)=>rows.push({id,category,name,description,current:Math.min(current,target),target,earned:current>=target});
 for(const [target,name] of [[1,'First Victory'],[10,'Rising Challenger'],[25,'Seasoned Trainer'],[50,'League Veteran']])add('trainers-'+target,'Trainers',name,'Defeat '+target+' distinct trainer'+(target===1?'':'s')+' in regional Nuzlockes.',p.trainers,target);
 for(const [target,name] of [[1,'League Champion'],[10,'League Regular'],[25,'Champion of Champions']])add('clears-'+target,'League',name,'Complete '+target+' regional Nuzlocke'+(target===1?'':'s')+'.',p.clears,target);
 for(const [target,name] of [[5,'Mega Specialist'],[10,'Mega Connoisseur']])add('megas-'+target,'League',name,'Complete leagues with '+target+' distinct Mega or Primal forms.',p.megas,target);
 for(const [target,name] of [[10,'Crest Collector'],[25,'Crest Master']])add('crests-'+target,'League',name,'Earn '+target+' distinct Mega, region and format crests.',p.crests,target);
 add('hard-clear','League','Elite Challenger','Complete a regional Nuzlocke on Hard difficulty.',p.hard,1);
 add('master-clear','League','Nuzlocke Champion','Earn a Master Ball crest: clear a Hard league with permanent fainting enabled (previously earned Master Balls also count).',p.master,1);
 add('dual-format','League','Double Champion','Clear the same region in both Singles and Doubles.',p.bothFormats,1);
 add('all-regions','League','World Champion','Clear every region in at least one format.',p.completedRegions,regions.length);
 for(const r of regions)for(const f of formats){
  const label=f==='singles'?'Singles':'Doubles';
  add('region-'+r.id+'-'+f,'Regions',r.name+' '+label+' Champion','Complete the '+r.name+' regional Nuzlocke in '+label+'.',p.regionFormats.has(r.id+'|'+f)?1:0,1);
 }
 for(const [target,name] of [[1,'A Rare Discovery'],[5,'Shiny Hunter'],[10,'Shiny Collector'],[25,'Shiny Enthusiast']])add('shinies-'+target,'Shinies',name,'Unlock '+target+' distinct shiny Pokémon form'+(target===1?'':'s')+'.',p.shinies,target);
 const earned=new Set(feats.earned);
 for(const f of battleFeats)add(f.id,'Battle Feats',f.name,f.description,earned.has(f.id)?1:0,1);
 for(const f of facilities)for(const mode of frontierFormatsFor(f.id))for(const rank of ['silver','gold']){const label=mode==='doubles'?'Doubles':'Singles',symbol=rank==='silver'?'Silver':'Gold';add('frontier-'+f.id+'-'+mode+'-'+rank,'Frontier',f.name+' '+label+' '+symbol,'Earn the '+symbol+' Symbol in '+f.name+' '+label+'.',frontier?.records?.[frontierRecordKey(f.id,mode)]?.[rank]?1:0,1);}
 for(const league of [...leagueTypes.map(value=>({kind:'monotype',value})),...leagueGenerations.map(value=>({kind:'generation',value}))]){
  const key=leagueKey(league),earned=specializedRecords(progress).some(h=>leagueKey(h.league)===key);
  add('specialized-'+key,'Specialized Leagues',leagueLabel(league)+' Champion','Clear a regional league with this restriction in either format.',earned?1:0,1);
 }
 for(const m of specializedMilestones(progress))add(m.id,'Specialized Leagues',m.name,'Complete every '+(m.kind==='monotype'?'type':'generation')+' in this format at this Ball tier or higher, in any region.',m.current,m.target);
 for(const format of formats){
  const label=format==='singles'?'Singles':'Doubles';
  add('royale-'+format+'-a','Z-A Royale',label+' Rank A','Reach Rank A in '+label+' Royale.',count(royale?.[format]?.cleared),26);
  add('pwt-'+format,'World Masters',label+' World Master','Win World Masters in '+label+'.',count(pwt?.records?.['masters:'+format]?.wins),1);
 }
 for(const difficulty of ['normal','hard'])add('battle-royal-'+difficulty,'Battle Royal',difficulty==='hard'?'Royal Master':'Royal Victor','Win a Battle Royal on '+(difficulty==='hard'?'Hard':'Normal')+' difficulty.',count(pwt?.battleRoyal?.records?.[difficulty]?.win),1);
 for(const b of legendaryBosses)add('legendary-'+b.id,'Legendary Bosses',b.name+' Conqueror','Defeat '+b.name+' in Legendary Boss Battles.',count(pwt?.legendary?.records?.[b.id]?.win),1);
 return rows;
}
