'use strict';
const scope=encodeURIComponent(self.registration.scope);
const prefix='home-gym-app-';
const cacheName=prefix+'8-a0cd58ab68ca-'+scope;
const assets={
  "exercises/bandcrunch-b.webp": "9b5df54948133614",
  "exercises/bandcrunch-m.webp": "3084c01f09ec3f5f",
  "exercises/calves-d.webp": "4393c54e8fd2ae75",
  "exercises/calves-p.webp": "46d4c566d68e445d",
  "exercises/chest-m.webp": "8562547b9cf00511",
  "exercises/curl-b.webp": "faf4617b0a3f6fbe",
  "exercises/curl-d.webp": "fb7a5d2d6a34448a",
  "exercises/curl-m.webp": "1aae7a893f216b8a",
  "exercises/kickback-b.webp": "81f5d1c5b9f4ecf0",
  "exercises/kickback-m.webp": "aafb9d8c222eee20",
  "exercises/lateral-b.webp": "a16ccc6bf0a1313a",
  "exercises/lateral-d.webp": "d4e0a98475a91f66",
  "exercises/legcurl-b.webp": "cda2e59e16070f0d",
  "exercises/legcurl-m.webp": "23dc3d0117cdae27",
  "exercises/legext-b.webp": "791f96b36be1828c",
  "exercises/legext-m.webp": "4dae1831cc746fad",
  "exercises/pallof-b.webp": "11660bc709f28d8d",
  "exercises/pallof-m.webp": "6082dbe523c0cab1",
  "exercises/press-b.webp": "9e94fa7daa507d58",
  "exercises/press-d.webp": "b0fe3448ed94b571",
  "exercises/pulldown-b.webp": "8993656fa3d597f2",
  "exercises/pulldown-m.webp": "8756aadf3877ecad",
  "exercises/row-b.webp": "bdc2ee695d6f465e",
  "exercises/row-m.webp": "2a3872921bf7190b",
  "exercises/squat-d.webp": "63ed69f230aea5a6",
  "exercises/squat-p.webp": "6efae25adb513dfd",
  "exercises/triceps-b.webp": "da44a08ef615149b",
  "exercises/triceps-m.webp": "db677bba742be1e5"
};
const url=path=>new URL(path,self.registration.scope).href;
const index=url('index.html');
const images=Object.fromEntries(Object.entries(assets).map(([path,hash])=>[url(path),url(path)+'?v='+hash]));
const shell=['index.html','app.js','style.css','program.js','model.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png'].map(url);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 try{
  await cache.addAll(shell.map(x=>new Request(x,{cache:'reload'})));
  for(const [src,key] of Object.entries(images)){
   const response=await caches.match(key)||await fetch(src,{cache:'reload'});
   if(!response.ok||!response.headers.get('Content-Type')?.startsWith('image/'))throw Error(src);
   await cache.put(key,response);
  }
 }catch(error){await caches.delete(cacheName);throw error}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key!==cacheName&&key.startsWith(prefix)&&key.endsWith('-'+scope))await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
 const path=new URL(req.url).pathname;
 const key=req.mode==='navigate'&&[url(''),index].some(x=>new URL(x).pathname===path)?index:images[req.url]||(shell.includes(req.url)&&req.url);
 if(key)event.respondWith(caches.open(cacheName).then(cache=>cache.match(key)).then(r=>r||fetch(req)));
});
