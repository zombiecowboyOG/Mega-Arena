// Daily tasks reward cosmetics only. UTC day boundaries, no client-side clock
// rollback resets; unspent credits persist in the existing shiny save.
export const dailyDay=(now=new Date())=>now.toISOString().slice(0,10);
const dayNumber=d=>Math.floor(Date.parse(d+'T00:00:00Z')/86400000);
const modes=[['practice','Practice'],['challenge','Nuzlocke'],['frontier','Battle Frontier'],['royale','Z-A Royale'],['pwt','World Masters']];
export function dailyTasks(day){
 const n=dayNumber(day),format=n%2===0?'singles':'doubles',mode=modes[((n%5)+5)%5];
 return [{id:'wins',label:'Win '+(2+n%2)+' player battles',target:2+n%2},{id:'format',label:'Win a '+(format==='singles'?'Singles':'Doubles')+' battle',target:1,format},{id:'mode',label:'Win a '+mode[1]+' battle',target:1,mode:mode[0]}];
}
export function validDaily(d){
 if(!d||typeof d.day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d.day)||!Number.isFinite(Date.parse(d.day))||dailyDay(new Date(d.day))!==d.day||!Number.isSafeInteger(d.credits)||d.credits<0||!Array.isArray(d.counts)||d.counts.length!==3)return false;
 return dailyTasks(d.day).every((t,i)=>Number.isSafeInteger(d.counts[i])&&d.counts[i]>=0&&d.counts[i]<=t.target);
}
export function currentDaily(d,now=new Date()){
 const day=dailyDay(now);if(!validDaily(d))return {day,counts:[0,0,0],credits:0};
 return day>d.day?{day,counts:[0,0,0],credits:d.credits}:d;
}
export function recordDailyWin(d,{format,mode,outcome,watch=false},now=new Date()){
 d=currentDaily(d,now);
 if(watch||outcome!=='win'||!['singles','doubles'].includes(format)||!modes.some(m=>m[0]===mode)||dailyDay(now)<d.day)return d;
 let credits=d.credits;
 const counts=dailyTasks(d.day).map((task,i)=>{
  const old=d.counts[i];if(old>=task.target||task.format&&task.format!==format||task.mode&&task.mode!==mode)return old;
  const next=old+1;if(next===task.target)credits++;return next;
 });
 return {...d,counts,credits};
}
export function dailyShinyChoices(catalog,collection,shinies){
 return catalog.filter(p=>!p.mega&&collection.pokemon.includes(p.id)&&!Object.hasOwn(shinies.unlocked,p.id));
}
export function redeemDailyShiny(shinies,catalog,collection,key,now=new Date()){
 const daily=currentDaily(shinies.daily,now);
 if(daily.credits<1)throw Error('Complete a daily challenge to earn a shiny unlock.');
 if(!dailyShinyChoices(catalog,collection,shinies).some(p=>p.id===key))throw Error('Choose an owned Pokémon whose shiny is not unlocked.');
 return {...shinies,unlocked:{...shinies.unlocked,[key]:true},daily:{...daily,credits:daily.credits-1}};
}
