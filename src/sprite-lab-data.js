// Standalone dev-only QA helpers. No imports from gameplay or storage.
export const views = [
  {suffix:'',label:'Normal front'},
  {suffix:'-back',label:'Normal rear'},
  {suffix:'-shiny',label:'Shiny front'},
  {suffix:'-back-shiny',label:'Shiny rear'},
];
export function parseSpriteCatalog(source) {
  const match = source.match(/const customBattleSprites\s*=\s*new Map\((\[[\s\S]*?\])\);/);
  if (!match) throw new Error('Dedicated sprite registry format changed; update the lab parser.');
  const rows=JSON.parse(match[1].replaceAll("'",'"'));
  if(!Array.isArray(rows)||rows.some(r=>!Array.isArray(r)||r.length!==2||r.some(x=>typeof x!=='string')))throw new Error('Invalid sprite registry');
  return rows.map(([id,stem])=>({id,stem,base:stem.replace(/-mega$/,''),name:displayName(stem)}));
}
export function parseDisplayScales(source) {
  const match=source.match(/const dedicatedMegaDisplayScales\s*=\s*\{([^}]+)\};/);
  if(!match)throw new Error('Sprite scale registry format changed; update the lab parser.');
  const rows=match[1].split(',').filter(s=>s.trim()).map(pair=>{
    const m=pair.trim().match(/^['"]?([a-z0-9-]+)['"]?\s*:\s*(\d+(?:\.\d+)?|\.\d+)(?:\s*\/\s*(\d+(?:\.\d+)?))?$/);
    if(!m)throw new Error('Unrecognized display scale: '+pair);
    const scale=Number(m[2])/(m[3]?Number(m[3]):1);
    if(!Number.isFinite(scale)||scale<=0)throw new Error('Invalid display scale');
    return [m[1],scale];
  });
  return Object.fromEntries(rows);
}
export function displayName(stem) {
  const clean=stem.replace(/sirfetchd/g,"sirfetch’d").replace(/-mega$/,'').replace(/-/g,' ');
  return 'Mega '+clean.split(' ').map(word=>word[0].toUpperCase()+word.slice(1)).join(' ');
}
export const reviewNotes={
  'clawitzer-mega':['urgent','Thousands of near-duplicate colors per view; rebuild the export from the approved master, retaining design and anatomy.'],
  'golem-mega':['urgent','Thousands of colors in all four views. Preserve the approved rocky design and crisp crystal shapes; repair native palette and pixel clusters.'],
  'butterfree-mega':['deploy','Palette corrected on main; verify live result and wing-line readability at the 80% battle scale.'],
  'carracosta-mega':['deploy','Palette corrected on main; verify shell plates read as solid clusters and not noisy texture.'],
  'espeon-mega':['deploy','Palette corrected on main; verify fine tendrils and fur clusters at 80% scale.'],
  'hitmonchan-mega':['deploy','Palette corrected on main; verify gloves, feet and intentional flat shading.'],
  'hitmonlee-mega':['deploy','Palette corrected on main; verify limbs and face at battle size.'],
  'lapras-mega':['deploy','Palette corrected on main; verify ice plates and clean outline.'],
  'weezing-mega':['deploy','Palette corrected on main; verify gas and face edges.'],
  'weezing-galar-mega':['deploy','Palette corrected on main; verify 112px canvas at the existing 112/96 scale.'],
  'raticate-mega':['polish','Recently approved; preserve anatomy, pose and palette. Review crowded fur pixels only if they lose readability at battle size.'],
  'raticate-alola-mega':['polish','Recently approved; preserve design. Review dark fur contrast and isolated hairs, especially on the rear.'],
  'beautifly-mega':['polish','Thin dark wing borders and threadlike antennae can disappear on the dark arena. Review contrast and clustering.'],
  'emolga-mega':['polish','Review fine lightning and front/rear/shiny consistency; large native silhouette differences merit inspection.'],
  'bouffalant-mega':['polish','Review dark mane and leg separation against the dark field; maintain the approved silhouette.'],
};
export const reviewLabels={urgent:'Export repair',deploy:'Verify corrected deployment',polish:'Visual polish review',keep:'Keep / monitor'};
export function reviewFor(stem){return reviewNotes[stem]||['keep','No urgent normal-art defect identified in this audit. Preserve the design; inspect shiny geometry in future revisions.'];}
export function inspectPixels(data,width,height){
  const colors=new Set();let partialAlpha=0,opaque=0,minX=width,minY=height,maxX=-1,maxY=-1;
  const alpha=new Uint8Array(width*height);
  for(let i=0;i<data.length;i+=4){const a=data[i+3];alpha[i/4]=a;if(!a)continue;if(a!==255)partialAlpha++;else opaque++;
    colors.add((data[i]<<16)|(data[i+1]<<8)|data[i+2]);const p=i/4,x=p%width,y=Math.floor(p/width);
    minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
  }
  // Restrict to fully surrounded foreground pixels so thin outlines and wing veins
  // are not mistaken for texture noise simply because they form a silhouette.
  let interior=0,isolatedInterior=0,interiorTransitions=0;
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
    const p=y*width+x,near=[p-1,p+1,p-width,p+width];
    if(alpha[p]!==255||near.some(q=>alpha[q]!==255))continue;
    interior++;const i=p*4;let same=0;
    for(const q of near){const j=q*4;if(data[i]===data[j]&&data[i+1]===data[j+1]&&data[i+2]===data[j+2])same++;}
    if(!same)isolatedInterior++;interiorTransitions+=4-same;
  }
  return {width,height,colors:colors.size,partialAlpha,opaque,bounds:maxX<0?null:[minX,minY,maxX+1,maxY+1],alpha,interior,isolatedInterior,interiorTransitions,
    isolatedRate:interior?isolatedInterior/interior:null,
    transitionRate:interior?interiorTransitions/(interior*4):null};
}
// Snap the effective displayed sprite width to an integer number of physical
// display pixels per native pixel. This is an A/B diagnostic, not a new default.
export function snapSpriteSize(box,scale,nativeWidth,dpr,available=Infinity){
  if(![box,scale,nativeWidth,dpr].every(n=>Number.isFinite(n)&&n>0))return null;
  const maxMultiplier=Math.floor(available*dpr/nativeWidth);
  if(maxMultiplier<1)return null;
  const multiplier=Math.min(maxMultiplier,Math.max(1,Math.round(box*scale*dpr/nativeWidth)));
  return {css:multiplier*nativeWidth/dpr,multiplier};
}
export function alphaDifference(a,b){
  if(!a||!b||a.width!==b.width||a.height!==b.height)return null;
  let n=0;for(let i=0;i<a.alpha.length;i++)if(a.alpha[i]!==b.alpha[i])n++;return n;
}
