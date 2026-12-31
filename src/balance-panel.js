import {aggregateBalance,contribution,readContribution,BALANCE_MODES,BALANCE_VERSION} from './balance-core.js';
import {modeLabel} from './expanded-records.js';
import './balance.css';
const $=id=>document.getElementById(id);
const el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
const pct=n=>n===null?'—':n.toFixed(1)+'%';
const name=id=>id.replace(/mega([xyz])?$/i,(_,x)=>' Mega'+(x?' '+x.toUpperCase():'')).replace(/primal$/i,' Primal').replace(/^./,c=>c.toUpperCase());
export function createBalancePanel({getUser,getApi,check}){
 let current=null,access=null,payloads=[],generation=0,last=null,pending=false,page=0,capped=false;
 const panel=$('balance-panel'),status=$('balance-status'),report=$('balance-report');
 const tell=s=>status.textContent=s;
 function clearReport(){payloads=[];page=0;capped=false;$('balance-results').replaceChildren();$('balance-report-status').textContent='Refresh to load the latest contributed statistics.';}
 function paintAccess(){
  panel.hidden=!current?.emailVerified;report.hidden=!access?.admin;
  $('balance-consent').disabled=pending||!access;
  $('balance-consent').textContent=access?.enabled?'Stop sharing and remove contribution':'Share balance statistics';
 }
 async function refreshAccess(user=getUser()){
  const ticket=++generation;
  if(current?.uid!==user?.uid){access=null;last=null;clearReport();}
  current=user;paintAccess();
  if(!user?.emailVerified)return;
  try{
   const next=await getApi().access(user.uid);
   if(ticket!==generation||getUser()?.uid!==user.uid)return;
   access=next;if(!next.admin)clearReport();
   tell(next.enabled?'Sharing enabled. Statistics update with your synced cloud save.':'Sharing is off. Your private save is unaffected.');
  }catch{if(ticket===generation){access=null;clearReport();tell('Balance service unavailable. Cloud saves are unaffected.');}}
  finally{paintAccess();}
 }
 async function publish(uid,local,head,force=false){
  if(!getUser()?.emailVerified||getUser().uid!==uid)return;
  if(!force&&last?.uid===uid&&last.revision===head.revision&&Date.now()-last.at<300000)return;
  try{
   const payload=contribution(local.data.data);
   const enabled=await getApi().publish(uid,head,payload);
   if(getUser()?.uid!==uid||enabled===null)return;
   last={uid,revision:head.revision,at:Date.now()};
   if(access){access.enabled=enabled;paintAccess();}
  }catch{if(getUser()?.uid===uid)tell('Balance statistics could not sync. Your cloud save is unaffected.');}
 }
 $('balance-consent').onclick=async()=>{
  if(!access||pending||!current?.emailVerified)return;
  const uid=current.uid,enable=!access.enabled;pending=true;paintAccess();
  try{
   await getApi().consent(uid,enable);
   if(getUser()?.uid!==uid)return;
   last=null;await refreshAccess();
   if(enable)await check(true);
   else tell('Sharing stopped and the previous contribution was removed.');
  }catch{if(getUser()?.uid===uid)tell('Could not update sharing. Try again.');}
  finally{pending=false;paintAccess();}
 };
 function fill(id,values,label=x=>x){
  const node=$(id),old=node.value;
  node.replaceChildren(...values.map(v=>{const option=el('option',label(v));option.value=v;return option;}));
  if(values.includes(old))node.value=old;
 }
 function render(){
  if(!access?.admin)return;
  const version=$('balance-version').value,mode=$('balance-mode').value,format=$('balance-format').value,difficulty=$('balance-difficulty').value;
  const {rows,battles,accounts}=aggregateBalance(payloads,{version,mode,format,difficulty});
  const search=$('balance-search').value.trim().toLowerCase().replace(/[^a-z0-9]/g,'');
  const sort=$('balance-sort').value,filtered=rows.filter(r=>r.species.includes(search));
  if(sort==='winRate')filtered.sort((a,b)=>(b.winRate??-1)-(a.winRate??-1)||b.battles-a.battles);
  else if(sort==='koAverage')filtered.sort((a,b)=>(b.koAverage??-1)-(a.koAverage??-1)||b.battles-a.battles);
  else if(sort==='name')filtered.sort((a,b)=>a.species.localeCompare(b.species));
  page=Math.min(page,Math.max(0,Math.ceil(filtered.length/25)-1));
  $('balance-report-status').textContent=accounts+' contributing account'+(accounts===1?'':'s')+' · '+battles+' recorded battles · '+filtered.length+' Mega forms'+(capped?' · Limited to the first 200 opted-in accounts; results are partial.':'');
  const showClears=version==='lifetime'&&['all','challenge'].includes(mode)&&difficulty==='all';
  $('balance-results').replaceChildren(...filtered.slice(page*25,page*25+25).map(r=>{
   const card=el('article');card.className='balance-card';
   const title=el('h4',name(r.species));card.append(title,el('p',r.battles+' appearances · '+r.accounts+' accounts'+(r.battles<30||r.accounts<3?' · Small sample':'')));
   const metrics=el('dl');metrics.className='balance-metrics';
   for(const [label,value] of [['Win rate',pct(r.winRate)],['Battle usage',pct(r.usage)],['Wins / losses',r.wins+' / '+r.losses],['Draws / forfeits',r.draws+' / '+r.forfeits],['KOs / appearance',r.koAverage===null?'—':r.koAverage.toFixed(2)],['Not recorded fainted',pct(r.notFainted)],['Mega activations',r.activations],...(showClears?[['League clears',r.clears]]:[])]){
    const item=el('div');item.append(el('dt',label),el('dd',String(value)));metrics.append(item);
   }
   card.append(metrics);return card;
  }));
  if(!filtered.length)$('balance-results').append(el('p','No matching Mega statistics yet.'));
  $('balance-prev').disabled=page===0;$('balance-next').disabled=(page+1)*25>=filtered.length;
  $('balance-page').textContent=filtered.length?(page+1)+' / '+Math.ceil(filtered.length/25):'0 / 0';
 }
 fill('balance-mode',['all',...BALANCE_MODES],v=>v==='all'?'All modes':modeLabel(v));
 fill('balance-version',['lifetime',BALANCE_VERSION],v=>v==='lifetime'?'Lifetime':v);
 $('balance-refresh').onclick=async()=>{
  if(!access?.admin||!current?.emailVerified)return;
  const uid=current.uid,ticket=generation;$('balance-refresh').disabled=true;
  try{
   const result=await getApi().report(uid);
   if(getUser()?.uid!==uid||ticket!==generation||!access?.admin)return;
   capped=result.capped;payloads=result.payloads.map(readContribution).filter(Boolean);page=0;
   const versions=['lifetime',...new Set([BALANCE_VERSION,...payloads.flatMap(p=>Object.keys(p.versions))])];
   fill('balance-version',versions,v=>v==='lifetime'?'Lifetime':v);
   const difficulties=[...new Set(payloads.flatMap(p=>p.lifetime.b.map(r=>r[2])))].sort();
   fill('balance-difficulty',['all',...difficulties],v=>v==='all'?'All difficulties':v);
   render();
  }catch{if(getUser()?.uid===uid){clearReport();$('balance-report-status').textContent='Could not load report. Check admin access and try again.';}}
  finally{$('balance-refresh').disabled=false;}
 };
 for(const id of ['balance-version','balance-mode','balance-format','balance-difficulty','balance-sort','balance-search'])$(id).addEventListener(id==='balance-search'?'input':'change',()=>{page=0;render();});
 $('balance-prev').onclick=()=>{page--;render();};$('balance-next').onclick=()=>{page++;render();};
 paintAccess();
 return {refreshAccess,publish};
}
