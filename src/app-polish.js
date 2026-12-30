// Installation UI is independent of the simulator and save system.
const installButton=document.getElementById('install-open');
const dialog=document.getElementById('install-dialog');
const help=document.getElementById('install-help');
const status=document.getElementById('install-status');
const standalone=window.matchMedia('(display-mode: standalone)');
let installPrompt=null,installed=false;
const isStandalone=()=>installed||standalone.matches||navigator.standalone===true;
function refreshInstall(){
 installButton.hidden=isStandalone();
 document.getElementById('app-transfer').hidden=navigator.standalone!==true;
}
function manualHelp(){
 const apple=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/i.test(navigator.platform));
 if(apple)return 'In Safari, open the Share menu, then choose Add to Home Screen. Open the Mega Arena icon to launch the app.';
 if(/Android/i.test(navigator.userAgent))return 'Open your browser menu and look for Install app or Add to Home screen.';
 return 'Open your browser menu and look for Install Mega Arena, Install app, or Add to Home Screen. If your browser does not offer installation, you can continue playing in this tab.';
}
window.addEventListener('beforeinstallprompt',event=>{
 event.preventDefault();installPrompt=event;refreshInstall();
});
window.addEventListener('appinstalled',()=>{
 installed=true;installPrompt=null;if(dialog.open)dialog.close();refreshInstall();
});
standalone.addEventListener?.('change',refreshInstall);
installButton.addEventListener('click',async()=>{
 if(isStandalone())return;
 if(!installPrompt){help.textContent=manualHelp();status.textContent='';dialog.showModal();return;}
 const prompt=installPrompt;installPrompt=null;
 try{
  await prompt.prompt();
  const choice=await prompt.userChoice;
  if(choice?.outcome==='accepted'){installed=true;refreshInstall();}
 }catch{
  help.textContent=manualHelp();status.textContent='The browser could not open its installation prompt.';dialog.showModal();
 }
});
document.getElementById('install-close').addEventListener('click',()=>dialog.close());
refreshInstall();
// The skip link focuses the actual content landmark without adding a URL hash.
document.querySelector('.skip-link').addEventListener('click',event=>{
 event.preventDefault();document.getElementById('main-content').focus();
});
// Register only for builds. Do not request persistent storage, change storage
// keys, auto-refresh clients, or interrupt an active battle.
if(import.meta.env.PROD&&'serviceWorker' in navigator&&window.isSecureContext){
 navigator.serviceWorker.register(new URL('./sw.js',document.baseURI),{scope:'./'}).catch(err=>console.info('App installation service worker unavailable:',err.message));
}
