// Scale visible artwork to the base sprite's occupied height and the approved height ratio.
// The PNGs remain unchanged; front/rear factors compensate for their different transparent margins.
// Source measurements: base 96px canvas, approved masters 1312×1199, alpha >= 128.
const measurements = {
 butterfree: {baseHeight:1.1, megaHeight:1.3, front:[51,938], back:[51,890]},
 raticate: {baseHeight:0.7, megaHeight:0.9, front:[51,910], back:[52,897]},
 // Kantonian Sandslash: 1.0 m / 29.5 kg → 1.2 m / 49.8 kg.
 // Height controls display scale; the approved armor silhouette conveys the extra mass.
 sandslash: {baseHeight:1.0, megaHeight:1.2, front:[49,805], back:[48,772]},
};
export const measuredSpriteScales = Object.fromEntries(Object.entries(measurements).flatMap(([name,m]) =>
 [false,true].flatMap(back => [false,true].map(shiny => {
   const [basePixels,megaPixels]=back?m.back:m.front;
   const scale=(basePixels/96)*(m.megaHeight/m.baseHeight)/(megaPixels/1312);
   return ['./sprites/'+name+'-mega'+(back?'-back':'')+(shiny?'-shiny':'')+'.png',scale];
 }))));
