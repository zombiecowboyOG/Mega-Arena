// Original deterministic pixel portraits, not copies of external trainer artwork.
import {PNG} from 'pngjs';
export function placeholderPortrait(key,serial){
 const png=new PNG({width:80,height:80});
 const hue=(n)=>{const angle=(n%360)*Math.PI/180;return [Math.round(115+65*Math.cos(angle)),Math.round(115+65*Math.cos(angle-2.094)),Math.round(115+65*Math.cos(angle+2.094)),255];};
 let hash=2166136261;for(const ch of key)hash=Math.imul(hash^ch.charCodeAt(0),16777619)>>>0;
 const outline=[35,38,51,255],skin=[[231,181,139,255],[181,119,83,255],[248,211,178,255],[132,87,61,255]][hash%4],hair=hue(hash%360),coat=hue((hash>>>8)%360),accent=hue((hash>>>16)%360);
 const rect=(x,y,w,h,c)=>{for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){const i=(yy*80+xx)*4;png.data.set(c,i);}};
 // A small pixel-art trainer, with distinct wardrobe, hair, and a unique ID on the badge.
 rect(26,6,28,4,outline);rect(22,10,36,22,outline);rect(26,10,28,16,hair);
 rect(28,22,24,18,outline);rect(30,22,20,15,skin);rect(32,26,4,4,outline);rect(44,26,4,4,outline);
 if(hash&1)rect(26,16,28,5,accent);else rect(26,10,8,15,hair);
 rect(24,40,32,21,outline);rect(28,41,24,18,coat);rect(32,42,16,6,accent);
 rect(17,43,10,20,outline);rect(19,45,7,15,coat);rect(53,43,10,20,outline);rect(54,45,7,15,coat);
 rect(28,59,11,15,outline);rect(41,59,11,15,outline);rect(30,60,8,10,coat);rect(42,60,8,10,coat);
 rect(24,70,15,5,outline);rect(41,70,15,5,outline);
 rect(32,49,16,8,[245,245,245,255]);
 // Stable unique binary badge, enough bits for the entire roster.
 for(let bit=0;bit<12;bit++)if((serial>>>bit)&1)rect(33+(bit%6)*2,50+Math.floor(bit/6)*3,2,2,outline);
 return PNG.sync.write(png);
}
