// Scale visible artwork to the base sprite's occupied height and the approved height ratio.
// The PNGs remain unchanged; front/rear factors compensate for their different transparent margins.
// Each view records occupied base height, occupied Mega height and longest Mega canvas edge.
const measurements = {
 // Wigglytuff: 1.0 m / 12 kg → 1.3 m / 17.6 kg; the approved Angora coat conveys the added volume.
 wigglytuff: {baseHeight:1.0, megaHeight:1.3, front:[57,1170,1312], back:[54,1115,1312]},
 // Alolan Ninetales: 1.1 m / 19.9 kg → 1.4 m / 16.8 kg; spectral tails convey volume, not mass.
 'ninetales-alola': {baseHeight:1.1, megaHeight:1.4, front:[65,1180,1312], back:[62,1175,1312]},
 // Kantonian Ninetales: 1.1 m / 19.9 kg → 1.3 m / 21.2 kg. The tails and flames convey the approved silhouette.
 ninetales: {baseHeight:1.1, megaHeight:1.3, front:[69,1095,1424], back:[64,1060,1424]},
 // Nidoking: 1.4 m / 62 kg → 2.0 m / 120 kg. Height governs scale; armor conveys bulk.
 nidoking: {baseHeight:1.4, megaHeight:2.0, front:[67,1050,1374], back:[63,1030,1374]},
 // Nidoqueen: 1.3 m / 60 kg → 1.6 m / 91.5 kg. Retain approved HD pixels; silhouette conveys mass.
 nidoqueen: {baseHeight:1.3, megaHeight:1.6, front:[69,1165,1305], back:[68,1175,1306]},
 butterfree: {baseHeight:1.1, megaHeight:1.3, front:[51,1075,1341], back:[51,990,1254]},
 'carracosta': {baseHeight:1.2, megaHeight:1.5, front:[59,990,1536], back:[61,880,1536]},
 'clawitzer': {baseHeight:1.3, megaHeight:1.7, front:[78,1120,1265], back:[70,992,1268]},
 'espeon': {baseHeight:0.9, megaHeight:1.1, front:[53,1088,1254], back:[50,1064,1254]},
 'golem': {baseHeight:1.4, megaHeight:1.6, front:[57,1036,1312], back:[55,1008,1312]},
 'hitmonchan': {baseHeight:1.4, megaHeight:1.6, front:[59,1015,1254], back:[56,1022,1254]},
 'hitmonlee': {baseHeight:1.5, megaHeight:1.9, front:[69,880,1254], back:[66,896,1254]},
 'lapras': {baseHeight:2.5, megaHeight:3.2, front:[66,1184,1254], back:[71,1152,1254]},
 'raticate': {baseHeight:0.7, megaHeight:0.9, front:[51,896,1254], back:[52,880,1459]},
 'seaking': {baseHeight:1.3, megaHeight:1.7, front:[50,744,1254], back:[56,880,1448]},
 'weezing-galar': {baseHeight:3, megaHeight:3.4, front:[93,1192,1254], back:[92,1192,1254]},
 'weezing': {baseHeight:1.2, megaHeight:1.5, front:[64,1096,1254], back:[63,1048,1254]},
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
