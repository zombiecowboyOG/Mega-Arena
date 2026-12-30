// Scope-specific cache: immutable hashed Vite build assets only.
// Never cache game HTML, saves, requests to external sprite hosts, or API data.
const scope=new URL(self.registration.scope);
const prefix='mega-arena-build:'+scope.href+':';
const cacheName=prefix+'v1';
const maximumAssets=8;
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  try{for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);}catch{}
  await self.clients.claim();
 })());
});
// No skipWaiting: updates activate naturally when the old clients are closed.
const offlinePage=()=>new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mega Arena — Offline</title><style>body{background:#090f1d;color:#f1f5fb;font:1rem system-ui;max-width:28rem;margin:12vh auto;padding:1.5rem}a{display:inline-block;color:#63e5ce;padding:1rem 0}</style><main><h1>You're offline</h1><p>Connect to the internet to open Mega Arena again. The app has not changed your saved progress.</p><a href="./">Try again</a></main></html>`,{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
 if(request.mode==='navigate'){
  event.respondWith(fetch(request,{cache:'no-store'}).catch(offlinePage));
  return;
 }
 if(url.search||!url.pathname.startsWith(scope.pathname+'assets/')||!/-[A-Za-z0-9_-]{8,}\.(?:js|css)$/.test(url.pathname))return;
 event.respondWith((async()=>{
  let cache;
  try{cache=await caches.open(cacheName);const cached=await cache.match(request);if(cached)return cached;}catch{}
  const response=await fetch(request);
  if(cache&&response.ok&&response.type==='basic'){
   event.waitUntil((async()=>{try{
    await cache.put(request,response.clone());
    const keys=await cache.keys();for(const key of keys.slice(0,Math.max(0,keys.length-maximumAssets)))await cache.delete(key);
   }catch{}})());
  }
  return response;
 })());
});
