// Run against the local emulator only. No production credentials or billing.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createBalanceStore} from '../src/balance-firebase.js';
import {createCheckpointStore} from '../src/cloud-firebase.js';
import {checkpointDigest} from '../src/cloud-save-core.js';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {doc,getDoc,collection,getDocs,writeBatch,serverTimestamp,setDoc,query,where,limit} from 'firebase/firestore';
if(!process.env.FIRESTORE_EMULATOR_HOST)throw Error('Refusing to test a live database.');
const env=await initializeTestEnvironment({projectId:'demo-mega-arena',firestore:{rules:await readFile('firestore.rules','utf8')}});
const owner=env.authenticatedContext('player-one',{email_verified:true}).firestore();
const other=env.authenticatedContext('player-two',{email_verified:true}).firestore();
const unverified=env.authenticatedContext('player-one',{email_verified:false}).firestore();
const guest=env.unauthenticatedContext().firestore();
const path=['players','player-one','saves','world-1'];
const head=db=>doc(db,...path);
const part=(db,i)=>doc(db,...path,'parts',String(i));
const metadata=revision=>({protocol:1,revision,digest:'a'.repeat(64),parts:2,updatedAt:serverTimestamp()});
const write=(db,revision)=>{
 const batch=writeBatch(db);batch.set(head(db),metadata(revision));
 for(let i=0;i<2;i++)batch.set(part(db,i),{revision,text:'test chunk '+i});
 return batch.commit();
};
try{
 await env.clearFirestore();
 await assertSucceeds(write(owner,1));
 const doc1=await assertSucceeds(getDoc(head(owner)));
 assert.equal(doc1.data().revision,1);
 await assertSucceeds(getDoc(part(owner,0)));
 for(const db of [other,unverified,guest]){
  await assertFails(getDoc(head(db)));
  await assertFails(getDoc(part(db,0)));
  await assertFails(write(db,2));
 }
 await assertFails(getDocs(collection(owner,'players','player-one','saves')));
 await assertFails(write(owner,1));
 await assertFails(write(owner,3));
 await assertSucceeds(write(owner,2));
 await assertFails(setDoc(part(owner,0),{revision:1,text:'stale'}));
 await assertFails(setDoc(part(owner,16),{revision:2,text:'invalid index'}));
 await assertFails(setDoc(head(owner),{...metadata(3),parts:17}));
 await assertFails(setDoc(head(owner),{...metadata(3),unexpected:true}));
 await assertFails(setDoc(doc(owner,'players','player-one','saves','old-era'),metadata(1)));
 // Two independently authenticated clients use the real transaction adapter.
 const account='sync-player',a=env.authenticatedContext(account,{email_verified:true}).firestore();
 const b=env.authenticatedContext(account,{email_verified:true}).firestore();
 const guard=uid=>assert.equal(uid,account);
 const safari=createCheckpointStore(a,'world-1',guard),home=createCheckpointStore(b,'world-1',guard);
 assert.equal(await safari.head(account),null);
 const save={achievements:['feat-horn-to-horn'],crests:['kanto'],pokemon:['charizard'],journal:'é'.repeat(210000)};
 const digest=await checkpointDigest(save);
 const first=await safari.write(account,null,digest,JSON.stringify(save));
 assert.ok(first.parts>1);
 const downloaded=await home.read(account);
 assert.deepEqual(JSON.parse(downloaded.content),save);
 assert.equal(downloaded.head.digest,digest);
 const changed={...save,achievements:[...save.achievements,'trainers-1'],journal:''};
 const updated=await home.write(account,downloaded.head,await checkpointDigest(changed),JSON.stringify(changed));
 assert.equal(updated.revision,2);
 assert.deepEqual(JSON.parse((await safari.read(account)).content),changed);
 await assert.rejects(safari.write(account,first,digest,JSON.stringify(save)),/Cloud save changed/);
 assert.equal((await home.head(account)).revision,2);

 // Balance participation is independent of private checkpoints. Only the project owner can grant admin access.
 const balanceA=createBalanceStore(a,'world-1',guard),balanceB=createBalanceStore(b,'world-1',guard);
 const contributionRef=db=>doc(db,'balanceContributions',account);
 assert.deepEqual(await balanceA.access(account),{enabled:false,admin:false});
 assert.equal(await balanceA.publish(account,updated,'{}'),false);
 await balanceA.consent(account,true);
 assert.equal((await balanceB.access(account)).enabled,true);
 assert.equal(await balanceA.publish(account,first,'{}'),null);
 assert.equal(await balanceA.publish(account,updated,'{"schema":1}'),true);
 assert.equal((await getDoc(contributionRef(b))).data().payload,'{"schema":1}');
 for(const db of [other,guest,unverified]){
  await assertFails(getDoc(contributionRef(db)));
  await assertFails(setDoc(contributionRef(db),{schema:1,enabled:false,revision:0,digest:'',payload:'',updatedAt:serverTimestamp()}));
 }
 await assertFails(setDoc(doc(a,'balanceAdmins',account),{enabled:true}));
 await assertFails(getDocs(query(collection(a,'balanceContributions'),where('enabled','==',true),limit(200))));
 await assertFails(setDoc(contributionRef(a),{schema:1,enabled:true,revision:updated.revision,digest:updated.digest,payload:'x'.repeat(200001),updatedAt:serverTimestamp()}));
 const admin=env.authenticatedContext('balance-admin',{email_verified:true}).firestore();
 await env.withSecurityRulesDisabled(async ctx=>setDoc(doc(ctx.firestore(),'balanceAdmins','balance-admin'),{enabled:true}));
 const adminStore=createBalanceStore(admin,'world-1',uid=>assert.equal(uid,'balance-admin'));
 assert.equal((await adminStore.access('balance-admin')).admin,true);
 assert.deepEqual((await adminStore.report('balance-admin')).payloads,['{"schema":1}']);
 await assertFails(getDoc(head(admin)));
 await assertFails(getDoc(doc(admin,'players',account,'saves','world-1')));
 await assertFails(getDoc(contributionRef(admin)));
 await assertFails(getDocs(collection(admin,'balanceContributions')));
 await assertFails(getDocs(query(collection(admin,'balanceContributions'),where('enabled','==',true),limit(201))));
 await balanceB.consent(account,false);
 assert.equal(await balanceA.publish(account,updated,'{}'),false);
 assert.equal((await getDoc(contributionRef(a))).data().payload,'');
 assert.deepEqual((await adminStore.report('balance-admin')).payloads,[]);
 console.log('Balance rules passed: opt-in, cross-device consent, revocation, stale checkpoint, bounds, admin-only aggregate source and private save isolation.');
 console.log('Two isolated clients passed checkpoint upload, download, update and stale-write rejection.');
 console.log('Firestore checkpoint rules passed: ownership, verification, revisions, bounds, and save era.');
}finally{await env.cleanup();}
