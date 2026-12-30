// Cloud data is a versioned checkpoint. Never merge counters, reward ledgers,
// active runs or conflicting snapshots independently.
export const CLOUD_PROTOCOL=1;
export const MAX_CLOUD_PARTS=16;
const PART_BYTES=200000;
export function splitCheckpoint(text){
 if(typeof text!=='string'||!text.length)throw Error('Empty checkpoint.');
 const bytes=new TextEncoder().encode(text);
 if(bytes.length>PART_BYTES*MAX_CLOUD_PARTS)throw Error('Save exceeds the cloud checkpoint limit. Export a local backup.');
 // Split by UTF-16 positions with a generous margin below Firestore's 1 MiB
 // document limit. Joining before encoding preserves surrogate pairs.
 const parts=[];
 for(let start=0;start<text.length;){
  let end=Math.min(start+PART_BYTES,text.length);
  if(end<text.length&&/[\uD800-\uDBFF]/.test(text[end-1]))end--;
  parts.push(text.slice(start,end));start=end;
 }
 return parts;
}
export function canonical(value){
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
 if(value&&typeof value==='object')return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
 return JSON.stringify(value);
}
export async function checkpointDigest(data){
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(JSON.parse(JSON.stringify(data)))));
 return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
}
export function decideSync(link,uid,local,remote){
 if(!link||link.uid!==uid)return 'attach';
 if(!remote)return 'conflict';
 if(local===remote.digest)return 'equal';
 const localChanged=local!==link.digest;
 const remoteChanged=remote.revision!==link.revision||remote.digest!==link.digest;
 if(localChanged&&remoteChanged)return 'conflict';
 if(remoteChanged)return 'download';
 if(localChanged)return 'upload';
 return 'equal';
}
export function validateHead(head){
 if(!head||head.protocol!==CLOUD_PROTOCOL||!Number.isSafeInteger(head.revision)||head.revision<1||!Number.isSafeInteger(head.parts)||head.parts<1||head.parts>MAX_CLOUD_PARTS||typeof head.digest!=='string'||!/^[a-f0-9]{64}$/.test(head.digest))throw Error('Invalid cloud checkpoint metadata.');
 return head;
}
