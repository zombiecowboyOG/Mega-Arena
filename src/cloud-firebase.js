import {createBalanceStore} from './balance-firebase.js';
import {initializeApp} from 'firebase/app';
import {getAuth,onAuthStateChanged,createUserWithEmailAndPassword,signInWithEmailAndPassword,sendEmailVerification,sendPasswordResetEmail,signOut,reload,getIdToken} from 'firebase/auth';
import {getFirestore,doc,getDocFromServer,runTransaction,serverTimestamp} from 'firebase/firestore';
import {CLOUD_PROTOCOL,splitCheckpoint,validateHead} from './cloud-save-core.js';
export function connectCloud(config,era){
 const app=initializeApp(config,'mega-arena-cloud'),auth=getAuth(app),db=getFirestore(app);
 function ensureUser(uid){
  if(auth.currentUser?.uid!==uid||!auth.currentUser.emailVerified)throw Error('Sign in with a verified email to sync saves.');
 }
 return {
  observe:callback=>onAuthStateChanged(auth,callback),
  signIn:(email,password)=>signInWithEmailAndPassword(auth,email,password),
  register:async(email,password)=>{const result=await createUserWithEmailAndPassword(auth,email,password);await sendEmailVerification(result.user);},
  verify:async()=>{const user=auth.currentUser;if(user){await reload(user);await getIdToken(user,true);}return user;},
  resend:()=>sendEmailVerification(auth.currentUser),
  reset:email=>sendPasswordResetEmail(auth,email),
  signOut:()=>signOut(auth),
  balance:createBalanceStore(db,era,ensureUser),
  ...createCheckpointStore(db,era,ensureUser)
 };
}
export function createCheckpointStore(db,era,ensureUser){
 const path=uid=>['players',uid,'saves',era];
 const headRef=uid=>doc(db,...path(uid));
 const partRef=(uid,index)=>doc(db,...path(uid),'parts',String(index));
 return {
  head:async uid=>{ensureUser(uid);const snap=await getDocFromServer(headRef(uid));return snap.exists()?validateHead(snap.data()):null;},
  read:uid=>{ensureUser(uid);return runTransaction(db,async tx=>{
   const snap=await tx.get(headRef(uid));if(!snap.exists())return null;
   const head=validateHead(snap.data());
   const parts=await Promise.all(Array.from({length:head.parts},(_,i)=>tx.get(partRef(uid,i))));
   const content=parts.map(p=>{const data=p.data();if(!data||data.revision!==head.revision||typeof data.text!=='string')throw Error('Incomplete checkpoint. Local save retained.');return data.text;}).join('');
   return {head,content};
  });},
  write:(uid,expected,digest,text)=>{ensureUser(uid);const parts=splitCheckpoint(text);
   return runTransaction(db,async tx=>{
    const ref=headRef(uid),snap=await tx.get(ref),old=snap.exists()?validateHead(snap.data()):null;
    if((old?.revision??0)!==(expected?.revision??0)||(old?.digest??null)!==(expected?.digest??null))throw Error('Cloud save changed. Review both copies before continuing.');
    const revision=(old?.revision??0)+1;
    const head={protocol:CLOUD_PROTOCOL,revision,digest,parts:parts.length};
    tx.set(ref,{...head,updatedAt:serverTimestamp()});
    parts.forEach((text,i)=>tx.set(partRef(uid,i),{revision,text}));
    for(let i=parts.length;i<(old?.parts??0);i++)tx.delete(partRef(uid,i));
    return head;
   });
  }
 };
}

