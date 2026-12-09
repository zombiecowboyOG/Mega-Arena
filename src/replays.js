// Record displayed battle events, not engine state, private requests or teams.
import {strToU8,strFromU8,deflateSync,inflateSync} from 'fflate';
export const REPLAY_KEY='mega.replays.v1',REPLAY_LIMIT=5,MAX_REPLAY_CHARS=400000;
export const emptyReplays=()=>({version:1,replays:[]});
const positions=['p1','p1b','p2','p2b'];
const outcomes=['win','loss','draw','forfeit'];
const clone=x=>JSON.parse(JSON.stringify(x));
const str=(v,max)=>typeof v==='string'&&v.length<=max;
function validSlot(v){return v===null||Array.isArray(v)&&v.length===4&&str(v[0],100)&&v[0].length>0&&Number.isFinite(v[1])&&v[1]>=0&&v[1]<=100&&str(v[2],20)&&typeof v[3]==='boolean';}
export function validReplay(r){
 return !!r&&r.version===1&&str(r.id,100)&&r.id.length>0&&str(r.date,40)&&Number.isFinite(Date.parse(r.date))&&['singles','doubles','multi','battleroyal'].includes(r.format)&&['practice','spectate','challenge','frontier','royale','pwt','multi','battleroyal','legendary'].includes(r.mode)&&str(r.p1,150)&&str(r.p2,150)&&outcomes.includes(r.outcome)&&str(r.result,500)&&typeof r.truncated==='boolean'&&Array.isArray(r.frames)&&r.frames.length>0&&r.frames.length<=20000&&r.frames.every(f=>Array.isArray(f)&&f.length===3&&Number.isSafeInteger(f[0])&&f[0]>=0&&str(f[1],2000)&&f[2]&&typeof f[2]==='object'&&!Array.isArray(f[2])&&Object.entries(f[2]).every(([k,v])=>positions.includes(k)&&validSlot(v)))&&JSON.stringify(r).length<=MAX_REPLAY_CHARS+2048;
}
// Retain all five replays even alongside a large collection and statistics.
// Portable exports retain the original JSON schema.
const MAX_LIBRARY_CHARS=REPLAY_LIMIT*(MAX_REPLAY_CHARS+2048)+8192;
const toBase64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(s);};
export function serializeReplays(library){
 const plain=JSON.stringify(library);if(plain.length<256*1024)return plain;
 const bytes=strToU8(plain),packed=JSON.stringify({version:1,encoding:'deflate',length:bytes.length,data:toBase64(deflateSync(bytes))});
 return packed.length<plain.length?packed:plain;
}
function decodeLibrary(x){
 if(x?.encoding!=='deflate')return x;
 if(x.version!==1||!Number.isSafeInteger(x.length)||x.length<1||x.length>MAX_LIBRARY_CHARS*4||typeof x.data!=='string'||x.data.length>MAX_LIBRARY_CHARS*2)return null;
 const bytes=Uint8Array.from(atob(x.data),c=>c.charCodeAt(0)),out=inflateSync(bytes,{out:new Uint8Array(x.length)});
 if(out.length!==x.length)return null;
 const plain=strFromU8(out);if(plain.length>MAX_LIBRARY_CHARS)return null;return JSON.parse(plain);
}
export function loadReplays(raw){
 try{const x=decodeLibrary(JSON.parse(raw));if(x?.version===1&&Array.isArray(x.replays)){const seen=new Set();return {version:1,replays:x.replays.filter(r=>validReplay(r)&&!seen.has(r.id)&&seen.add(r.id)).slice(0,REPLAY_LIMIT)};}}catch{}
 return emptyReplays();
}
export function addReplay(library,replay){
 if(!validReplay(replay))return library;
 return {version:1,replays:[clone(replay),...library.replays.filter(r=>r.id!==replay.id)].slice(0,REPLAY_LIMIT)};
}
export function removeReplay(library,id){return {version:1,replays:library.replays.filter(r=>r.id!==id)};}
export function exportReplay(replay){if(!validReplay(replay))throw Error('Invalid replay.');return JSON.stringify({format:'mega-arena-replay',version:1,replay});}
export function parseReplay(text){
 if(typeof text!=='string'||text.length>MAX_REPLAY_CHARS+4096)throw Error('Replay file is too large.');
 let x;try{x=JSON.parse(text)}catch{throw Error('Invalid replay JSON.');}
 if(x?.format!=='mega-arena-replay'||x.version!==1||!validReplay(x.replay))throw Error('Invalid or unsupported Mega Arena replay.');
 return x.replay;
}
export function createReplayRecorder({format,mode,p1,p2,date=new Date().toISOString(),id=globalThis.crypto?.randomUUID?.()||'replay-'+Date.now()+'-'+Math.random()}){
 const frames=[],previous=Object.fromEntries(positions.map(k=>[k,null]));let length=0,truncated=false;
 function capture(turn,message,slots){
  if(truncated)return;
  const changes={};for(const key of positions){const v=slots[key]||null;if(JSON.stringify(v)!==JSON.stringify(previous[key])){changes[key]=clone(v);previous[key]=clone(v);}}
  const msg=String(message||'').slice(0,2000);
  if(!msg&&!Object.keys(changes).length)return;
  const f=[Math.max(0,Math.floor(Number(turn)||0)),msg,changes],size=JSON.stringify(f).length+1;
  if(length+size>MAX_REPLAY_CHARS-2048||frames.length>=19999){truncated=true;return;}
  frames.push(f);length+=size;
 }
 return {capture,finish(outcome,result,turn,slots){
  if(!outcomes.includes(outcome))return null;
  // A player can forfeit at team preview before any visible battle event.
  // Record the terminal message first so that this valid outcome is retained.
  capture(turn,result,slots);
  if(!frames.length)return null;
  return {version:1,id,date,format,mode,p1:String(p1).slice(0,150),p2:String(p2).slice(0,150),outcome,result:String(result).slice(0,500),truncated,frames:clone(frames)};
 }};
}
// Build immutable-in-use checkpoints only in memory; storage contains deltas.
export function replayTimeline(replay){
 let state=Object.fromEntries(positions.map(k=>[k,null]));
 return replay.frames.map(([turn,message,changes])=>{state={...state,...changes};return {turn,message,slots:state};});
}
