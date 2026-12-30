import {id,arceusMegaSet,arceusAttunement} from './roster.js';
import {statKeys,statNames,cloneSet,sampleForSet,megaFormForSet,legalItems,legalMoves,calculatedStats} from './team-builder.js';
const el=(tag,text)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;return x};
const btn=(label,action)=>{const x=el('button',label);x.type='button';x.onclick=action;return x};
function field(label,control){const x=el('label');x.className='set-editor-field';control.setAttribute('aria-label',label);x.append(el('span',label),control);return x}
function option(value,label){const x=el('option',label);x.value=value;return x}
function selectField(values,current,onChange){const x=el('select');for(const v of values)x.append(option(v.value,v.label));if(!values.some(v=>v.value===current))x.append(option(current,current||'None'));x.value=current;x.onchange=()=>onChange(x.value);return x}
function textInput(value,onChange,type='text'){const x=el('input');x.type=type;x.value=value??'';x.autocomplete='off';x.oninput=()=>onChange(x.value);return x}
function numberInput(value,min,max,onChange){const x=textInput(value,v=>onChange(v===''?NaN:Number(v)),'number');x.min=min;x.max=max;x.step=1;return x}
function searchable(label,values,current,onChange){
 const box=el('div');box.className='set-editor-field searchable-field';
 const title=el('span',label),search=el('input'),list=el('select'),count=el('small');count.className='search-match-count';count.setAttribute('aria-live','polite');
 search.type='search';search.placeholder='Filter '+label.toLowerCase()+'…';search.autocomplete='off';search.setAttribute('aria-label','Search '+label);
 list.setAttribute('aria-label',label);
 const index=values.map(item=>({item,label:item.label.toLowerCase(),key:id(item.label)}));
 let selected=current;
 function render(){const q=search.value.toLowerCase().trim();list.replaceChildren();
  const key=id(q);
  const matched=q?index.filter(v=>v.label.includes(q)||key&&v.key.includes(key)).map(v=>v.item):values;
  if(!matched.some(v=>v.value===selected))list.append(option(selected,values.find(v=>v.value===selected)?.label||selected||'None'));
  list.append(...matched.map(v=>option(v.value,v.label)));
  list.value=selected;count.textContent=matched.length+' matching option'+(matched.length===1?'':'s');
 }
 search.oninput=render;list.onchange=()=>{selected=list.value;onChange(selected);};render();
 box.append(title,search,list,count);return box;
}
export function openSetEditor({Dex,dex,catalog,set,index,onApply,fixedSample=null,allowItem=()=>true,defaultLabel='',onClearDefault=null,hasDefault=()=>false}){
 const dialog=document.getElementById('set-editor'),body=document.getElementById('set-editor-body'),error=document.getElementById('set-editor-error');
 let draft=cloneSet(set);
 const defaultBox=document.getElementById('set-editor-default'),defaultCheck=document.getElementById('set-editor-save-default'),defaultText=document.getElementById('set-editor-default-label');
 defaultBox.hidden=!defaultLabel;defaultCheck.checked=false;defaultText.textContent='Save as '+defaultLabel+' default';
 const redraw=()=>{
  body.replaceChildren();error.textContent='';const nav=el('nav');nav.className='set-editor-nav';nav.setAttribute('aria-label','Moveset sections');body.append(nav);
  const base=dex.species.get(draft.species),sample=sampleForSet(catalog,draft);
  const section=el('div');section.className='set-editor-section';section.id='set-editor-pokemon';
  section.append(el('h3','Pokémon & sample set'));
  let picked=sample?.id||catalog.find(p=>id(p.set.species)===base.id)?.id||'';
  const speciesOptions=catalog.map(p=>({value:p.id,label:p.label}));
  const sampleActions=el('div');sampleActions.className='toolbar';
  if(fixedSample){
   section.append(el('strong',fixedSample.label));
   sampleActions.append(btn('Restore sample set',()=>{draft=cloneSet(fixedSample.set);redraw()}));
   section.append(sampleActions,el('p','Your drafted Pokémon and selected Mega are fixed. Customize its set, then select Apply set.'));
  }else{
   section.append(searchable('Pokémon or Mega form',speciesOptions,picked,v=>picked=v));
   sampleActions.append(btn('Load selected sample',()=>{const p=catalog.find(x=>x.id===picked);if(p){draft=cloneSet(p.set);redraw()}}),btn('Reset current sample',()=>{const p=sampleForSet(catalog,draft);if(p){draft=cloneSet(p.set);redraw()}}));
   section.append(sampleActions,el('p','Selecting a sample replaces only this slot. Your edits are not saved until Apply set.'));
  }
  const fields=el('div');fields.className='set-editor-grid';
  const nickname=textInput(draft.name&&draft.name!==draft.species?draft.name:'',v=>{if(v.trim())draft.name=v.trim();else delete draft.name});nickname.maxLength=24;
  fields.append(field('Nickname (optional)',nickname));
  const abilities=Object.values(base.abilities||{}).filter(Boolean).map(a=>({value:a,label:a}));
  fields.append(field('Starting ability',selectField(abilities,draft.ability||abilities[0]?.value||'',v=>draft.ability=v)));
  const natures=Dex.natures.all().map(n=>({value:n.name,label:n.name+(n.plus&&n.minus?' (+'+statNames[n.plus]+', −'+statNames[n.minus]+')':'')})).sort((a,b)=>a.value.localeCompare(b.value));
  fields.append(field('Nature',selectField(natures,draft.nature||'Serious',v=>{draft.nature=v;refreshStats()})));
  fields.append(field('Level',numberInput(draft.level??100,1,100,v=>{draft.level=v;refreshStats()})));
  const genders=base.gender?[{value:base.gender,label:base.gender==='M'?'Male':base.gender==='F'?'Female':'Genderless'}]:[{value:'',label:'Automatic'},{value:'M',label:'Male'},{value:'F',label:'Female'}];
  fields.append(field('Gender',selectField(genders,draft.gender||base.gender||'',v=>{if(v)draft.gender=v;else delete draft.gender})));
  fields.append(field('Happiness',numberInput(draft.happiness??255,0,255,v=>draft.happiness=v)));
  if(onClearDefault){const clear=btn('Restore original default',()=>{try{if(!confirm('Remove this Pokémon’s saved '+defaultLabel+' default for future drafts and teams?'))return;const removed=onClearDefault(draft);error.textContent=removed?'Original sample restored as the default for future teams. Current set is unchanged.':'No personal default saved for this form.';}catch(e){error.textContent=e.message;}});section.append(clear);}
  section.append(fields);
  const items=legalItems(Dex,dex,catalog,draft).filter(allowItem).map(x=>({value:x.value??x.name,label:x.name}));
  section.append(searchable('Held item',items,draft.item||'',v=>{draft.item=v;refreshStats();refreshMoveInfo()}));
  if(base.id==='arceus')section.append(el('p','Select an Arceusite attunement to choose its type and Judgment type. All attunements share one Mega unlock.'));
  const megaInfo=el('p');megaInfo.className='set-editor-mega';section.append(megaInfo);
  body.append(section);
  const moves=el('div');moves.className='set-editor-section';moves.id='set-editor-moves';moves.append(el('h3','Moves'));
  const pool=legalMoves(Dex,dex,draft.species);
  const moveOptions=[{value:'',label:'Empty move slot'},...pool.map(m=>({value:m.name,label:m.name+' · '+m.type+' · '+m.category+(m.basePower?' · '+m.basePower+' BP':'')}))];
  const moveGrid=el('div');moveGrid.className='set-editor-grid';
  const slots=Array.from({length:4},(_,i)=>draft.moves[i]||'');
  const moveInfos=[];
  for(let i=0;i<4;i++){const cell=el('div'),info=el('small');moveInfos.push(info);cell.append(searchable('Move '+(i+1),moveOptions,slots[i],v=>{slots[i]=v;draft.moves=slots.filter(Boolean);refreshMoveInfo();refreshStats()}),info);moveGrid.append(cell)}
  moves.append(moveGrid);body.append(moves);
  function refreshMoveInfo(){for(let i=0;i<4;i++){const m=dex.moves.get(slots[i]);moveInfos[i].textContent=m.exists?[m.id==='judgment'&&arceusMegaSet(draft)?arceusAttunement(draft.item):m.type,m.category,m.basePower?m.basePower+' BP':'',m.accuracy===true?'Always hits':m.accuracy?m.accuracy+'% accuracy':'',m.pp?m.pp+' PP':'',m.shortDesc||m.desc||''].filter(Boolean).join(' · '):''}}
  const statsSection=el('div');statsSection.className='set-editor-section';statsSection.id='set-editor-stats';statsSection.append(el('h3','EVs, IVs & stats'));
  const budget=el('p');budget.className='ev-budget';budget.setAttribute('aria-live','polite');statsSection.append(budget);const budgetTrack=el('progress');budgetTrack.className='ev-budget-track';budgetTrack.max=510;budgetTrack.setAttribute('aria-label','Allocated effort values');statsSection.append(budgetTrack);
  const stats=el('div');stats.className='set-stat-grid';
  for(const h of ['Stat','EV (0–252)','IV (0–31)','Base form','Mega form'])stats.append(el('strong',h));
  const display={};
  for(const k of statKeys){
   const label=el('span',statNames[k]),ev=numberInput(draft.evs?.[k]??0,0,252,v=>{draft.evs[k]=v;refreshStats()}),iv=numberInput(draft.ivs?.[k]??31,0,31,v=>{draft.ivs[k]=v;refreshStats()}),a=el('span'),b=el('span');
   ev.setAttribute('aria-label',statNames[k]+' EV');iv.setAttribute('aria-label',statNames[k]+' IV');display[k]=[a,b];stats.append(label,ev,iv,a,b);
  }
  statsSection.append(stats);
  const tools=el('div');tools.className='toolbar';
  tools.append(btn('Clear EVs',()=>{draft.evs={};redraw()}),btn('Max IVs',()=>{draft.ivs=Object.fromEntries(statKeys.map(k=>[k,31]));redraw()}));
  statsSection.append(tools);body.append(statsSection);for(const [label,target] of [['Pokémon',section],['Moves',moves],['Stats',statsSection]])nav.append(btn(label,()=>target.scrollIntoView({block:'start'})));
  function refreshStats(){
   const total=statKeys.reduce((n,k)=>n+Number(draft.evs?.[k]??0),0),level=draft.level??100;
   const invalid=!Number.isInteger(total)||total>510||statKeys.some(k=>!Number.isInteger(draft.evs?.[k]??0)||(draft.evs?.[k]??0)<0||(draft.evs?.[k]??0)>252||!Number.isInteger(draft.ivs?.[k]??31)||(draft.ivs?.[k]??31)<0||(draft.ivs?.[k]??31)>31)||!Number.isInteger(level)||level<1||level>100;
   budget.textContent=(Number.isFinite(total)?total:'Invalid')+' / 510 EVs'+(Number.isFinite(total)&&total<=510?' · '+(510-total)+' remaining':'');budget.classList.toggle('invalid',invalid);budgetTrack.value=Number.isFinite(total)?Math.max(0,Math.min(510,total)):0;
   const mega=megaFormForSet(dex,catalog,draft);
   megaInfo.textContent=mega?'Mega form: '+mega.name+' · '+mega.types.join('/')+' · '+mega.abilities[0]:'No Mega Evolution selected.';
   const normal=calculatedStats(dex,base,draft),evolved=mega?calculatedStats(dex,mega,draft):null;
   for(const k of statKeys){display[k][0].textContent=invalid?'—':normal[k];display[k][1].textContent=invalid||!evolved?'—':evolved[k];}
  }
  refreshMoveInfo();refreshStats();
 };
 document.getElementById('set-editor-title').textContent='Edit Pokémon '+(index+1);
 document.getElementById('set-editor-cancel').onclick=()=>dialog.close();
 document.getElementById('set-editor-apply').onclick=()=>{try{
  if(draft.happiness!==undefined&&(!Number.isInteger(draft.happiness)||draft.happiness<0||draft.happiness>255))throw Error('Happiness must be an integer from 0 to 255.');
  onApply(cloneSet(draft),!!defaultLabel&&defaultCheck.checked);dialog.close();
 }catch(e){error.textContent=e.message;error.scrollIntoView({block:'nearest'});}};
 redraw();dialog.showModal();
}
