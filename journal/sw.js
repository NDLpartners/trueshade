/* Hors connexion : réseau d'abord (3 s), copie locale sinon. */
const C='journal-v3',F=['./','index.html','store.js','manifest.webmanifest','icon-192.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('journal-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  e.respondWith((async()=>{const c=await caches.open(C),ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),3000);
    try{const r=await fetch(e.request.url,{signal:ctl.signal,cache:'no-cache'});if(r.ok)c.put(e.request.url,r.clone());return r}
    catch{return await c.match(e.request.url,{ignoreSearch:true})||(e.request.mode==='navigate'?c.match('./'):Response.error())}
    finally{clearTimeout(t)}})());
});
