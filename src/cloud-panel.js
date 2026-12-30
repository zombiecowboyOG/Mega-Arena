import {createBalancePanel} from './balance-panel.js';
import {firebaseConfig} from './cloud-config.js';
import {decideSync,checkpointDigest} from './cloud-save-core.js';

const LINK_KEY='mega.cloud-link.v1';
const CHECK_MS=45000;
const $=id=>document.getElementById(id);
function readLink(){
 try{return JSON.parse(localStorage.getItem(LINK_KEY));}catch{return null;}
}
function equalLink(a,b){return JSON.stringify(a)===JSON.stringify(b);}
export async function initCloudPanel({era,snapshot,validate,canSync,apply,compare,exportRemote}){
 if(!firebaseConfig)return; // no network access, UI or authentication for guest-only builds
 const panel=$('cloud-save'),status=$('cloud-status');
 panel.hidden=false;
 for(const button of document.querySelectorAll('[data-cloud-link]'))button.hidden=false;
 let api,user=null,busy=false,link=readLink(),preview=null,interval,timer,paused=false;
 const balance=createBalancePanel({getUser:()=>user,getApi:()=>api.balance,check:()=>check(true)});
 const notify=message=>{status.textContent=message;};
 const resetPreview=()=>{preview=null;$('cloud-review').hidden=true;$('cloud-summary').replaceChildren();};
 function view(){
  $('cloud-auth').hidden=!!user;$('cloud-account').hidden=!user;
  $('cloud-verified').hidden=!user||user.emailVerified;
  $('cloud-sync-controls').hidden=!user?.emailVerified;
  $('cloud-user').textContent=user?.email||'';
  for(const button of panel.querySelectorAll('button'))if(!$('balance-panel').contains(button))button.disabled=busy;
 }
 function capture(){
  if(!canSync())throw Error('Finish your current battle or save your team edits before syncing. Progress is still saved here.');
  return snapshot();
 }
 async function localCheckpoint(){
  const data=capture();
  return {data,digest:await checkpointDigest(data.data)};
 }
 function mark(uid,head,digest=head.digest){
  const next={uid,era,revision:head.revision,digest};
  localStorage.setItem(LINK_KEY,JSON.stringify(next));link=next;
 }
 function stable(uid){
  if(user?.uid!==uid||!equalLink(readLink(),link))throw Error('Account or local save changed in another tab. Reopen Mega Arena before syncing.');
 }
 async function checkedLocal(uid,expected){
  stable(uid);
  const current=await localCheckpoint();
  if(current.digest!==expected)throw Error('Progress changed while syncing. Try again when ready.');
  stable(uid);
  return current;
 }
 async function loadRemote(uid,head){
  const full=await api.read(uid);
  if(!full||full.head.revision!==head.revision||full.head.digest!==head.digest)throw Error('Cloud checkpoint changed. Check again.');
  const backup=validate(full.content);
  if(await checkpointDigest(backup.data)!==head.digest)throw Error('Cloud checkpoint failed validation. Local save retained.');
  return backup;
 }
 async function review(uid,local,head){
  const remote=head?await loadRemote(uid,head):null;
  await checkedLocal(uid,local.digest);
  preview={uid,local,head,remote};
  const root=$('cloud-summary');
  root.replaceChildren();
  if(remote)compare(root,remote.data);
  else root.textContent='This account has no cloud save yet. You can upload the current local save.';
  $('cloud-use-remote').hidden=!remote;$('cloud-export-remote').hidden=!remote;
  $('cloud-review').hidden=false;
  notify(head?'Review both saves. Choosing one replaces the other; progress is never combined.':'Confirm the first upload to link this save to your account.');
 }
 async function pull(uid,local,head,remote){
  await checkedLocal(uid,local.digest);
  // Apply the already validated snapshot synchronously. If the write fails,
  // the existing backup restore rolls local data back.
  apply(remote);
  mark(uid,head);
  location.reload();
 }
 async function push(uid,local,head){
  await checkedLocal(uid,local.digest);
  const saved=await api.write(uid,head,local.digest,JSON.stringify(local.data));
  stable(uid);
  mark(uid,saved,local.digest);
  paused=false;resetPreview();
  notify('Cloud save synchronized. '+new Date().toLocaleTimeString());
  void balance.publish(uid,local,saved);
 }
 async function check(manual=false){
  if(!user?.emailVerified||busy||document.hidden||(!manual&&(paused||!link||link.uid!==user.uid||preview)))return;
  if(manual)paused=false;
  if(!canSync()){if(manual)notify('Finish the battle or save team edits before syncing.');return;}
  await operation(async()=>{
   const uid=user.uid;stable(uid);
   const local=await localCheckpoint(),head=await api.head(uid);
   await checkedLocal(uid,local.digest);
   const decision=decideSync(link?.era===era?link:null,uid,local.digest,head);
   if(decision==='equal'){mark(uid,head);paused=false;resetPreview();notify('Cloud save synchronized.');void balance.publish(uid,local,head);}
   else if(decision==='upload')await push(uid,local,head);
   else if(decision==='download')await pull(uid,local,head,await loadRemote(uid,head));
   else await review(uid,local,head);
  });
 }
 async function operation(fn){
  if(busy)return;
  busy=true;view();
  try{await fn();}catch(e){notify('Cloud save unavailable: '+(e?.message||'Try again later.')+' Local progress is retained.');}
  finally{busy=false;view();}
 }
 const email=()=>$('cloud-email').value.trim();
 const password=()=>$('cloud-password').value;
 function bind(id,fn){$(id).onclick=()=>operation(fn);}
 try{
  const {connectCloud}=await import('./cloud-firebase.js');
  api=connectCloud(firebaseConfig,era);
  bind('cloud-signin',async()=>{await api.signIn(email(),password());$('cloud-password').value='';});
  bind('cloud-register',async()=>{await api.register(email(),password());$('cloud-password').value='';notify('Check your email to verify your account.');});
  bind('cloud-reset',async()=>{await api.reset(email());notify('If this address is registered, check its inbox for a password reset.');});
  bind('cloud-resend',async()=>{await api.resend();notify('Check your inbox for verification.');});
  bind('cloud-refresh-auth',async()=>{user=await api.verify();view();void balance.refreshAccess(user);notify(user?.emailVerified?'Email verified. Select Check cloud save.':'Email is still unverified.');});
  bind('cloud-signout',async()=>{await api.signOut();localStorage.removeItem(LINK_KEY);link=null;paused=true;resetPreview();notify('Signed out. Local progress remains here.');});
  $('cloud-check').onclick=()=>check(true);
  bind('cloud-use-local',async()=>{
   const p=preview;if(!p)return;
   if(!confirm(p.head?'Replace the existing cloud checkpoint with this local save? Export any progress you need to keep first.':'Upload this local save and link this device?'))return;
   await push(p.uid,p.local,p.head);
  });
  bind('cloud-use-remote',async()=>{
   const p=preview;if(!p?.remote)return;
   if(!confirm('Replace this local save with the cloud checkpoint? Export your current game save first if you need to keep it.'))return;
   const latest=await api.head(p.uid);
   if(latest?.revision!==p.head.revision||latest?.digest!==p.head.digest)throw Error('Cloud checkpoint changed. Check again.');
   await pull(p.uid,p.local,p.head,p.remote);
  });
  bind('cloud-export-remote',async()=>{if(preview?.remote)exportRemote(preview.remote);});
  bind('cloud-cancel',async()=>{paused=true;resetPreview();notify('Sync paused pending review. Local progress remains available.');});
  api.observe(next=>{
   user=next;paused=false;resetPreview();view();void balance.refreshAccess(next);
   if(!next){notify('Local play. Sign in to enable cloud saves.');return;}
   notify(next.emailVerified?'Select Check cloud save to connect this account.':'Verify your email to enable cloud saves.');
   // Automatic sync only for explicitly linked accounts on this browser.
   if(next.emailVerified&&link?.uid===next.uid)setTimeout(()=>check(),0);
  });
  interval=setInterval(()=>check(),CHECK_MS);
  window.addEventListener('arena-save-changed',()=>{
   clearTimeout(timer);timer=setTimeout(()=>check(),2500);
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});
  window.addEventListener('focus',()=>check());
 }catch(e){notify('Cloud saves could not initialize. Local progress remains available.');if(interval)clearInterval(interval);}
}

