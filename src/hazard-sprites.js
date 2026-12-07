// Original pixel-style battlefield graphics. The effect tracker is the only
// source of truth; sprites never mutate battle state or reveal private data.
const caps=Object.freeze({stickyweb:1,stealthrock:1,spikes:3,toxicspikes:2});
export function hazardSpriteLayers(effects={}){
 return Object.keys(caps).flatMap(key=>{
  const effect=effects[key];
  if(!effect?.hazard)return [];
  const count=Math.max(0,Math.min(caps[key],Math.floor(Number(effect.layers)||0)));
  return Array.from({length:count},(_,i)=>({key,layer:i+1}));
 });
}
// 24 x 20 pixel-art silhouettes with hand-authored highlights and shadows.
const art={
 spikes:[
  ['#31414c','M1 17h22v2H1z M3 15h1V9h1V5h2v4h1v4h1v3H3z M10 16v-5h1V5h1V1h2v4h1v5h1v6z M17 16v-4h1V7h2v3h1v5h1v1z'],
  ['#8faab6','M4 15v-5h1V7h2v5h1v3z M11 15v-4h1V6h1V3h1v7h1v5z M18 15v-3h1V9h1v4h1v2z'],
  ['#effaff','M5 7h1v6H5z M12 6h1v8h-1z M19 9h1v4h-1z'],
  ['#536775','M7 13h1v2H7z M14 10h1v5h-2v-2h1z M20 13h1v2h-1z']
 ],
 toxicspikes:[
  ['#442848','M1 17h22v2H1z M3 15h1V9h1V5h2v4h1v4h1v3H3z M10 16v-5h1V5h1V1h2v4h1v5h1v6z M17 16v-4h1V7h2v3h1v5h1v1z'],
  ['#9b50ba','M4 15v-5h1V7h2v5h1v3z M11 15v-4h1V6h1V3h1v7h1v5z M18 15v-3h1V9h1v4h1v2z'],
  ['#e6a1fa','M5 7h1v6H5z M12 6h1v8h-1z M19 9h1v4h-1z'],
  ['#663779','M7 13h1v2H7z M14 10h1v5h-2v-2h1z M20 13h1v2h-1z'],
  ['#e6a1fa','M2 4h2v2H2z M20 3h2v2h-2z M8 1h1v1H8z']
 ],
 stealthrock:[
  ['#567568','M3 18h7v1H3z M14 18h7v1h-7z'],
  ['#403b3b','M1 9h2V6h3V4h3v2h2v5H9v3H5v-2H1z M11 4h2V1h4v2h3v4h-2v3h-4V8h-3z M15 13h2v-2h4v2h2v4h-3v1h-3v-2h-2z'],
  ['#a6a096','M3 9V7h3V5h2v2h2v3H8v3H6v-2H3z M12 4h2V2h2v2h3v2h-2v3h-2V7h-3z M16 14h2v-2h2v2h2v2h-3v1h-1v-2h-2z'],
  ['#e0d9c9','M4 7h4v1H4z M6 6h2v1H6z M14 3h2v2h-2z M18 13h2v1h-2z'],
  ['#72665b','M8 9h2v1H8v3H6v-2h2z M17 5h2v1h-2v3h-2V7h2z M20 15h2v1h-3v1h-1v-2z']
 ],
 stickyweb:[
  ['#556d77','M1 11 5 6 12 4 19 6 23 11 19 16 12 18 5 16Z'],
  ['#e0edf2','M2 11 6 7 12 5 18 7 22 11 18 15 12 17 6 15Z'],
  ['#72949d','M4 11 7 8 12 7 17 8 20 11 17 14 12 15 7 14Z'],
  ['#ecf6f7','M6 11 8 9 12 8 16 9 18 11 16 13 12 14 8 13Z'],
  ['#77959d','M9 10h6v2H9z M11 5h2v12h-2z M2 10h20v2H2z M5 7h2v2H5z M7 9h2v1H7z M15 12h2v1h-2z M17 13h2v2h-2z M17 7h2v2h-2z M15 9h2v1h-2z M7 12h2v1H7z M5 13h2v2H5z'],
  ['#f5ffff','M11 10h2v2h-2z']
 ]
};
export function renderHazardSprites(container,effects){
 const sprites=hazardSpriteLayers(effects);
 // Keep the DOM stable across unrelated battle events.
 const signature=sprites.map(s=>s.key+':'+s.layer).join(',');
 if(container.dataset.signature===signature)return;
 container.dataset.signature=signature;
 const ns='http://www.w3.org/2000/svg';
 const nodes=sprites.map(({key,layer})=>{
  const svg=container.ownerDocument.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 24 20');
  svg.setAttribute('shape-rendering','crispEdges');
  svg.setAttribute('class','hazard-sprite');
  svg.setAttribute('data-hazard',key);
  svg.setAttribute('data-layer',String(layer));
  svg.setAttribute('focusable','false');
  for(const [fill,d] of art[key]){
   const path=container.ownerDocument.createElementNS(ns,'path');path.setAttribute('fill',fill);path.setAttribute('d',d);svg.append(path);
  }
  return svg;
 });
 container.replaceChildren(...nodes);
}
