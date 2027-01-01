// Scale visible artwork to the base sprite's occupied height and the approved height ratio.
// The PNGs remain unchanged; front/rear factors compensate for their different transparent margins.
// Each view records occupied base height, occupied Mega height and longest Mega canvas edge.
const measurements = {
 butterfree: {baseHeight:1.1, megaHeight:1.3, front:[51,1075,1341], back:[51,990,1254]},
 raticate: {baseHeight:0.7, megaHeight:0.9, front:[51,900,1254], back:[52,876,1459]},
 'raticate-alola': {baseHeight:0.7, megaHeight:0.9, front:[48,1032,1323], back:[52,1032,1319]},
 fearow: {baseHeight:1.2, megaHeight:1.4, front:[72,924,1470], back:[77,906,1470]},
 arbok: {baseHeight:3.5, megaHeight:4.3, front:[65,1140,1254], back:[66,1140,1254]},
 // Kantonian Sandslash: 1.0 m / 29.5 kg → 1.2 m / 49.8 kg.
 // Height controls display scale; the approved armor silhouette conveys the extra mass.
 sandslash: {baseHeight:1.0, megaHeight:1.2, front:[49,805,1312], back:[48,772,1312]},
 // Alolan Sandslash: 1.2 m / 55 kg → 1.4 m / 71.3 kg.
 // Use each approved full-resolution canvas and alpha bounds; bulk is already in the artwork.
 'sandslash-alola': {baseHeight:1.2, megaHeight:1.4, front:[57,1143,1304], back:[55,1118,1306]},
};
export const measuredSpriteScales = Object.fromEntries(Object.entries(measurements).flatMap(([name,m]) =>
 [false,true].flatMap(back => [false,true].map(shiny => {
   const [basePixels,megaPixels,canvas]=back?m.back:m.front;
   const scale=(basePixels/96)*(m.megaHeight/m.baseHeight)/(megaPixels/canvas);
   return ['./sprites/'+name+'-mega'+(back?'-back':'')+(shiny?'-shiny':'')+'.png',scale];
 }))));
