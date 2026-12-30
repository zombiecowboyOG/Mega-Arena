import {collection,doc,getDocFromServer,getDocsFromServer,limit,query,where,runTransaction,serverTimestamp} from 'firebase/firestore';
import {MAX_PAYLOAD} from './balance-core.js';

export function createBalanceStore(db,era,ensureUser){
 const ref=uid=>doc(db,'balanceContributions',uid);
 const blank=enabled=>({schema:1,enabled,revision:0,digest:'',payload:'',updatedAt:serverTimestamp()});
 return {
  access:async uid=>{
   ensureUser(uid);
   const [pref,admin]=await Promise.all([getDocFromServer(ref(uid)),getDocFromServer(doc(db,'balanceAdmins',uid))]);
   return {enabled:pref.data()?.enabled===true,admin:admin.data()?.enabled===true};
  },
  consent:async(uid,enabled)=>{
   ensureUser(uid);
   return runTransaction(db,async tx=>{
    const current=await tx.get(ref(uid));
    if(current.data()?.enabled===enabled)return;
    tx.set(ref(uid),blank(enabled));
   });
  },
  publish:async(uid,head,payload)=>{
   ensureUser(uid);
   if(!payload||payload.length>MAX_PAYLOAD)throw Error('Invalid balance summary.');
   return runTransaction(db,async tx=>{
    const pref=await tx.get(ref(uid));
    if(pref.data()?.enabled!==true)return false;
    const remote=await tx.get(doc(db,'players',uid,'saves',era));
    if(remote.data()?.revision!==head.revision||remote.data()?.digest!==head.digest)return null;
    if(pref.data().payload===payload&&pref.data().revision===head.revision)return true;
    tx.set(ref(uid),{schema:1,enabled:true,revision:head.revision,digest:head.digest,payload,updatedAt:serverTimestamp()});
    return true;
   });
  },
  report:async uid=>{
   ensureUser(uid);
   const snap=await getDocsFromServer(query(collection(db,'balanceContributions'),where('enabled','==',true),limit(200)));
   // Never return account identifiers to the reporting UI.
   return {payloads:snap.docs.map(d=>d.data().payload),capped:snap.size===200};
  }
 };
}
