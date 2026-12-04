// Remove black frame/background connected directly to a canvas boundary.
// Never start a flood from transparent pixels (which would reach all outlines).
// Frame strips are removed first, to avoid following a frame into a sprite
// outline where the artwork happens to touch the sheet's border.
export function clearFrameBackground(png){
 const {width:w,height:h,data}=png;
 const black=i=>data[i*4+3]!==0&&data[i*4]===0&&data[i*4+1]===0&&data[i*4+2]===0;
 const remove=i=>{data[i*4+3]=0;};
 let count=0;
 const clear=i=>{if(black(i)){remove(i);count++;}};
 // Detect long, straight black sheet-frame runs on the four outer edges.
 // A narrow one- or two-pixel line remains a frame rather than sprite art.
 const scan=(length,index)=>{
  let start=0;
  while(start<length){
   if(!black(index(start))){start++;continue;}
   let end=start+1;while(end<length&&black(index(end)))end++;
   if(end-start>=Math.ceil(length*.6))for(let k=start;k<end;k++)clear(index(k));
   start=end;
  }
 };
 for(let inset=0;inset<2;inset++){
  scan(w,x=>inset*w+x);scan(w,x=>(h-1-inset)*w+x);
  scan(h,y=>y*w+inset);scan(h,y=>y*w+w-1-inset);
 }
 // Only remove remaining solid rectangular black background fragments that
 // touch the boundary (or the just-cleaned two-pixel frame strip).
 const seen=new Uint8Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if(x>2&&x<w-3&&y>2&&y<h-3)continue;
  const i=y*w+x;if(seen[i]||!black(i))continue;
  const q=[i];seen[i]=1;let x0=x,x1=x,y0=y,y1=y;
  for(let k=0;k<q.length;k++){
   const p=q[k],px=p%w,py=Math.floor(p/w);
   x0=Math.min(x0,px);x1=Math.max(x1,px);y0=Math.min(y0,py);y1=Math.max(y1,py);
   for(const n of [px>0?p-1:-1,px<w-1?p+1:-1,py>0?p-w:-1,py<h-1?p+w:-1]){
    if(n>=0&&!seen[n]&&black(n)){seen[n]=1;q.push(n);}
   }
  }
  const rw=x1-x0+1,rh=y1-y0+1;
  // Restrict to rectangular artifacts, not organic sprite contours.
  if(q.length>=8&&q.length===rw*rh&&(rw>=8||rh>=8))for(const p of q)clear(p);
 }
 return count;
}
