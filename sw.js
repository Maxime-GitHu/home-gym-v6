'use strict';
const scope=encodeURIComponent(self.registration.scope);
const prefix='home-gym-app-';
const cacheName=prefix+'8-e2dc0c582063-'+scope;
const assets={
  "exercises/bandcrunch-b.mp4": "35ecbd7ef105bf43",
  "exercises/bandcrunch-m.mp4": "cf36b6b02551c4d4",
  "exercises/calves-d.mp4": "183a9bf291ef0ad4",
  "exercises/calves-p.mp4": "5b9ce99916da50c7",
  "exercises/chest-m.mp4": "7b2c650e9429fac3",
  "exercises/curl-b.mp4": "b73ee92d004cabdc",
  "exercises/curl-d.mp4": "72866c1a7b71e955",
  "exercises/curl-m.mp4": "484a9c959c776e0b",
  "exercises/kickback-b.mp4": "255329faa61dd621",
  "exercises/kickback-m.mp4": "06a32705de6f3061",
  "exercises/lateral-b.mp4": "8ca4539db39ad420",
  "exercises/lateral-d.mp4": "47fb631d28f8e253",
  "exercises/legcurl-b.mp4": "16651bc44f03ff5d",
  "exercises/legcurl-m.mp4": "d708d34ba0d2c4d7",
  "exercises/legext-b.mp4": "356ebfed953959bc",
  "exercises/legext-m.mp4": "9a30851cce9defbc",
  "exercises/pallof-b.mp4": "77f6da04446e6005",
  "exercises/pallof-m.mp4": "f3080e73946a1652",
  "exercises/press-b.mp4": "d9eb2904be3cf73f",
  "exercises/press-d.mp4": "1560c1809bab5df2",
  "exercises/pulldown-b.mp4": "f9709c90fd4130b3",
  "exercises/pulldown-m.mp4": "7a30bcb085bf70f9",
  "exercises/row-b.mp4": "aec8ea1c091d6555",
  "exercises/row-m.mp4": "50c0a62dce28fe3c",
  "exercises/squat-d.mp4": "90b675db2d07f6d9",
  "exercises/squat-p.mp4": "0aa2a262cc5b1d11",
  "exercises/triceps-b.mp4": "b5216545e28b71e9",
  "exercises/triceps-m.mp4": "b52f20b3671d571d"
};
const url=path=>new URL(path,self.registration.scope).href;
const index=url('index.html');
const videos=Object.fromEntries(Object.entries(assets).map(([path,hash])=>[url(path),url(path)+'?v='+hash]));
const shell=['index.html','app.js','style.css','program.js','model.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png'].map(url);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 try{
  await cache.addAll(shell.map(x=>new Request(x,{cache:'reload'})));
  const queue=Object.entries(videos);
  async function fill(){
   while(queue.length){
    const [src,key]=queue.shift();
    const response=await caches.match(key)||await fetch(src,{cache:'reload'});
    if(response.status!==200||!response.headers.get('Content-Type')?.startsWith('video/mp4'))throw Error(src);
    const bytes=await response.arrayBuffer();
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('');
    if(!key.endsWith('='+hash))throw Error('Vidéo incomplète');
    await cache.put(key,new Response(bytes,{headers:{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':String(bytes.byteLength)}}));
   }
  }
  const results=await Promise.allSettled([fill(),fill(),fill()]);
  if(results.some(x=>x.status==='rejected'))throw Error('Installation incomplète');
 }catch(error){await caches.delete(cacheName);throw error}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key!==cacheName&&key.startsWith(prefix)&&key.endsWith('-'+scope))await caches.delete(key);
 await self.clients.claim();
})()));
// Les lecteurs vidéo de Safari demandent des portions du fichier, même hors ligne.
async function serve(req,key){
 const response=await (await caches.open(cacheName)).match(key);
 if(!response)return fetch(req);
 const range=req.headers.get('Range');
 if(!range||!videos[req.url])return response;
 const match=/^bytes=(\d*)-(\d*)$/i.exec(range);
 if(!match||!(match[1]||match[2]))return response;
 const blob=await response.blob(),size=blob.size;
 const start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
 const end=match[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1;
 if(start>end||start>=size)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
 return new Response(blob.slice(start,end+1,'video/mp4'),{status:206,headers:{
  'Content-Range':'bytes '+start+'-'+end+'/'+size,'Content-Length':String(end-start+1),
  'Content-Type':'video/mp4','Accept-Ranges':'bytes'
 }});
}
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
 const path=new URL(req.url).pathname;
 const key=req.mode==='navigate'&&[url(''),index].some(x=>new URL(x).pathname===path)?index:videos[req.url]||(shell.includes(req.url)&&req.url);
 if(key)event.respondWith(serve(req,key));
});
