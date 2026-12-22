const CACHE='gym-tracker-cache-v26-coach-days';const ASSETS=['./themes.css?v=instagram-v3-20261209','./theme.js?v=instagram-minimal-v3','./','./index.html','./pwa-dock.js?v=pwa-dock-20261105','./style.css?v=soft-green-20261114','./app.js?v=coach-days-20261222','./assets/social/studio.jpg','./assets/social/training.jpg','./assets/social/movement.jpg','./coach.js','./manifest.webmanifest','./icon.png','./icon-512.png','./daily-content/ui.mjs','./daily-content/engine.mjs','./daily-content/catalog.mjs','./daily-content/client.mjs','./daily-content/style.css','./vendor/supabase-2.119.0.js','./auth-guard.js?v=coach-days-20261222','./quests/config.js?v=workout-rir-20261114'];
const staticUrls=new Set(ASSETS.map(path=>new URL(path,self.location.href).href));
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE)
  .then(cache=>cache.addAll(ASSETS.map(path=>new Request(new URL(path,self.location.href),{cache:'reload'}))))
  .then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys()
  .then(keys=>Promise.all(keys.filter(key=>key.startsWith('gym-tracker-cache-')&&key!==CACHE).map(key=>caches.delete(key))))
  .then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||!staticUrls.has(request.url))return;
 event.respondWith(fetch(request).catch(async()=>{
  const cached=await caches.match(request,{cacheName:CACHE});
  return cached||Response.error();
 }));
});
