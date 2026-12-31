import protocolText from './protocol.js?raw';
import mainText from './main.js?raw';
import {pokeapiRows} from './pokeapi-sprite-index.js';
import {cachedPokeapiFiles} from './pokeapi-sprite-cache.generated.js';
import {zaSprites} from './za-sprites.js';
import {views,parseSpriteCatalog,parseDisplayScales,displayName,reviewFor,reviewLabels,inspectPixels,alphaDifference,snapSpriteSize} from './sprite-lab-data.js';

const $=id=>document.getElementById(id);
const catalog=parseSpriteCatalog(protocolText).sort((a,b)=>a.name.localeCompare(b.name));
const scales=parseDisplayScales(mainText);
const cached=new Set(cachedPokeapiFiles);
const rows=new Map(pokeapiRows.map(r=>[r[1],r[0]]));
const normalized=s=>s.replace(/[^a-z0-9]/g,'');
const za=new Map(zaSprites.map(r=>[normalized(r.key),r.key]));
const customByStem=new Map(catalog.map(r=>[r.stem,r]));
const candidates=new Map();
const pilotFronts=new Map([
 ['butterfree-mega',new URL('./sprite-lab-candidates/butterfree-mega.png',import.meta.url).href],
 ['espeon-mega',new URL('./sprite-lab-candidates/espeon-mega.png',import.meta.url).href],
 ['carracosta-mega',new URL('./sprite-lab-candidates/carracosta-mega.png',import.meta.url).href],
]);
const pilotRears=new Map([
 ['butterfree-mega',new URL('./sprite-lab-candidates/butterfree-mega-back.png',import.meta.url).href],
 ['espeon-mega',new URL('./sprite-lab-candidates/espeon-mega-back.png',import.meta.url).href],
 ['carracosta-mega',new URL('./sprite-lab-candidates/carracosta-mega-back.png',import.meta.url).href],
]);
const pilotShinyFronts=new Map([
 ['butterfree-mega',new URL('./sprite-lab-candidates/butterfree-mega-shiny.png',import.meta.url).href],
 ['espeon-mega',new URL('./sprite-lab-candidates/espeon-mega-shiny.png',import.meta.url).href],
 ['carracosta-mega',new URL('./sprite-lab-candidates/carracosta-mega-shiny.png',import.meta.url).href],
]);
const pilotShinyRears=new Map([
 ['butterfree-mega',new URL('./sprite-lab-candidates/butterfree-mega-back-shiny.png',import.meta.url).href],
 ['espeon-mega',new URL('./sprite-lab-candidates/espeon-mega-back-shiny.png',import.meta.url).href],
 ['carracosta-mega',new URL('./sprite-lab-candidates/carracosta-mega-back-shiny.png',import.meta.url).href],
]);
const cachePath=(id,suffix)=>cached.has(id+suffix+'.png')?'./pokeapi-sprites/'+id+suffix+'.png':null;
const customPath=(stem,suffix)=>'./sprites/'+stem+suffix+'.png';
const officialRows=pokeapiRows.filter(r=>/-mega(?:-|$)/.test(r[1])&&views.every(v=>cached.has(r[0]+v.suffix+'.png'))).map(r=>({stem:r[1],id:r[0],name:'Official design · '+r[1].replace(/-/g,' ')}));
const officialByStem=new Map(officialRows.map(r=>[r.stem,r]));
const preferred=['sirfetchd-mega','ariados-mega','slurpuff-mega','roserade-mega'];
const setOptions=(sel,items)=>{sel.replaceChildren(...items.map(({value,label})=>new Option(label,value)));};
function populate(){
 const filtered=catalog.filter(r=>$('filter').value==='all'||reviewFor(r.stem)[0]===$('filter').value);
 const old=$('custom').value;setOptions($('custom'),filtered.map(r=>({value:r.stem,label:r.name})));if(filtered.some(r=>r.stem===old))$('custom').value=old;
}
setOptions($('benchmark'),[
 ...preferred.filter(n=>customByStem.has(n)).map(n=>({value:'custom:'+n,label:displayName(n)+' · custom benchmark'})),
 ...officialRows.map(r=>({value:'official:'+r.stem,label:r.name})),
]);
populate();$('custom').value=customByStem.has('clawitzer-mega')?'clawitzer-mega':catalog[0].stem;
if(officialByStem.has('blastoise-mega'))$('benchmark').value='official:blastoise-mega';
for(const v of views){
 const el=document.createElement('label');el.textContent=v.label;
 const input=document.createElement('input');input.type='file';input.accept='image/png,image/webp,image/jpeg';input.setAttribute('aria-label',v.label+' candidate');
 input.addEventListener('change',()=>{
  const old=candidates.get(v.suffix);if(old)URL.revokeObjectURL(old);
  const file=input.files[0];if(file)candidates.set(v.suffix,URL.createObjectURL(file));else candidates.delete(v.suffix);
  render();
 });el.append(input);$('uploads').append(el);
}
$('clear').onclick=()=>{for(const url of candidates.values())URL.revokeObjectURL(url);candidates.clear();for(const input of $('uploads').querySelectorAll('input'))input.value='';render();};
$('filter').onchange=()=>{populate();render();};
for(const id of ['custom','benchmark','mode','sampling'])$(id).onchange=render;
function benchmarkAsset(v){
 const [type,stem]=$('benchmark').value.split(':');
 if(type==='custom'){const r=customByStem.get(stem);return {label:r.name+' (benchmark)',url:customPath(stem,v.suffix),scale:scales[r.base]||1};}
 const r=officialByStem.get(stem);
 return {label:r?.name??'Official benchmark',url:r?(za.has(normalized(stem))&&!v.suffix.includes('shiny')?customPath(za.get(normalized(stem)),v.suffix):cachePath(r.id,v.suffix)):null,scale:1};
}
function makeTile(spec,v,box,integer,results,key){
 const card=document.createElement('article');card.className='sprite-tile';
 const title=document.createElement('div');title.className='tile-name';title.textContent=spec.label;
 const field=document.createElement('div');field.className='field'+(integer?' integer':'');field.style.setProperty('--sprite-box',box+'px');field.style.setProperty('--sprite-scale',spec.scale||1);
 const details=document.createElement('div');details.className='details';details.textContent='Loading…';
 card.append(title,field,details);
 if(!spec.url){field.textContent='Not available';field.classList.add('empty');details.textContent='No exact asset for this view';return card;}
 const image=new Image();image.alt=spec.label+' — '+v.label;
 image.onload=()=>{if($('sampling').value==='snap'&&!integer){
   const snapped=snapSpriteSize(box,spec.scale||1,image.naturalWidth,window.devicePixelRatio,field.clientWidth);
   if(snapped){image.style.width=snapped.css+'px';image.style.height=(snapped.css*image.naturalHeight/image.naturalWidth)+'px';image.style.scale='1';image.style.filter='none';}
 }if(integer&&image.naturalWidth<=192&&image.naturalWidth===image.naturalHeight)field.style.setProperty('--sprite-box',(image.naturalWidth*(box===192?2:1))+'px');try{const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);const stats=inspectPixels(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height);results[key]=stats;details.textContent=stats.width+'×'+stats.height+' · '+stats.colors.toLocaleString()+' colors · '+(stats.partialAlpha?stats.partialAlpha+' partial-alpha pixels':'hard alpha')+(stats.bounds?' · bounds '+(stats.bounds[2]-stats.bounds[0])+'×'+(stats.bounds[3]-stats.bounds[1]):' · no foreground');if(stats.isolatedRate!==null)details.textContent+=' · '+(100*stats.isolatedRate).toFixed(1)+'% isolated interior colors';if(stats.transitionRate!==null)details.textContent+=' · '+(100*stats.transitionRate).toFixed(1)+'% interior transitions';if(stats.colors>41||stats.partialAlpha)details.classList.add('warn');refreshMetrics(results);}catch(e){details.textContent='Metrics unavailable: '+e.message;}};
 image.onerror=()=>{field.textContent='Asset unavailable';details.textContent='Exact sprite did not load';details.classList.add('warn');};
 field.append(image);image.src=spec.url;return card;
}
let generation=0;
function refreshMetrics(r){
 if(r.generation!==generation)return;const chunks=[];
 for(const [prefix,label] of [['custom','Current'],['candidate','Candidate']]){
 const f=alphaDifference(r[prefix+'0'],r[prefix+'2']),b=alphaDifference(r[prefix+'1'],r[prefix+'3']);
 if(f!==null&&b!==null)chunks.push(label+' normal/shiny alpha differences: front '+f.toLocaleString()+', rear '+b.toLocaleString()+' pixels.');
 }
 $('metrics').textContent=chunks.join(' ')||'Loading quartet geometry metrics…';
}
function render(){
 const r=customByStem.get($('custom').value);if(!r)return;
 const [tier,note]=reviewFor(r.stem);$('tier').className=tier;$('tier').textContent=reviewLabels[tier];$('note').textContent=note;$('metrics').textContent='';
 const results={generation:++generation};const box=Number($('mode').value),integer=box===96||box===192;const comparison=$('comparisons');comparison.replaceChildren();
 for(const [i,v] of views.entries()){
 const section=document.createElement('section');section.className='view';
 const heading=document.createElement('h2');heading.textContent=v.label;section.append(heading);
 const grid=document.createElement('div');grid.className='comparison';
 const specs=[
 ['base',{label:'Base · '+r.base.replace(/-/g,' '),url:cachePath(rows.get(r.base),v.suffix),scale:1}],
 ['custom',{label:r.name+' (current)',url:customPath(r.stem,v.suffix),scale:scales[r.base]||1}],
 ['benchmark',benchmarkAsset(v)],
 ];
 const pilot=!v.suffix?pilotFronts.get(r.stem):v.suffix==='-back'?pilotRears.get(r.stem):v.suffix==='-shiny'?pilotShinyFronts.get(r.stem):pilotShinyRears.get(r.stem);
 if(candidates.size||pilot)specs.push(['candidate',{label:candidates.has(v.suffix)?'Local candidate':pilot?(v.suffix==='-back'?'Pilot rear · approved':v.suffix==='-shiny'?'Pilot shiny front · pending approval':v.suffix==='-back-shiny'?'Pilot shiny rear · pending approval':'Pilot front · approved'):'Local candidate',url:candidates.get(v.suffix)||pilot,scale:scales[r.base]||1}]);
 for(const [key,spec] of specs)grid.append(makeTile(spec,v,box,integer,results,key+i));section.append(grid);comparison.append(section);
 }
}
render();
