// Presentation-only pacing; the simulator remains responsible for event order.
export const speeds={fast:{move:300,effect:90,major:250},normal:{move:950,effect:350,major:650},slow:{move:1600,effect:550,major:1000}};
export function eventDelay(line,message,speed='normal'){
 if(!message)return 0;
 const pace=speeds[speed]||speeds.normal,kind=line.split('|')[1];
 if(kind==='move')return pace.move;
 if(['switch','drag','faint','detailschange','-formechange','-mega','win','tie'].includes(kind))return pace.major;
 if(kind==='turn')return Math.min(pace.effect,180);
 return pace.effect;
}
// Keep requests pending until all preceding AND already buffered battle messages
// have been played. Requests can arrive before the simulator's update chunk.
export function createPlayback({present,request,alive=()=>true,getSpeed=()=> 'normal',wait=ms=>new Promise(r=>setTimeout(r,ms)),onError=()=>{},onEnd=()=>{}}){
 let queue=[],pending=null,running=false;
 async function drain(){
  if(running)return;running=true;
  try{
   while(alive()){
    while(queue.length&&alive()){
     const line=queue.shift();
     if(line.startsWith('|request|')){const data=line.slice(9);if(data)pending=JSON.parse(data);continue;}
     if(!line.startsWith('|'))continue;
     const message=present(line);
     const delay=eventDelay(line,message,getSpeed());
     if(delay)await wait(delay);
     if(!alive())return;
     if(line.startsWith('|win|')||line.startsWith('|tie|')){pending=null;queue=[];onEnd(message,line);return;}
    }
    if(!pending)return;
    await wait(40);
    if(!alive())return;
    if(queue.length)continue;
    const next=pending;pending=null;request(next);
    if(!queue.length&&!pending)return;
   }
  }catch(e){if(alive())onError(e);}
  finally{running=false;if(alive()&&(queue.length||pending))void drain();}
 }
 return {push(chunk){if(!alive())return;queue.push(...String(chunk).split('\n'));void drain();}};
}
