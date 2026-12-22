// Network first, cached copy when offline. Activity data is never cached here.
const CACHE='bloom-v2';
const SHELL=['./','style.css','core.js','flower.js','app.js','vendor/three.min.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png',
  'caveat-latin-500-normal','caveat-latin-700-normal','cormorant-garamond-latin-500-normal','cormorant-garamond-latin-600-normal','cormorant-garamond-latin-500-italic','jost-latin-300-normal','jost-latin-400-normal','jost-latin-500-normal'].map(f=>/-(normal|italic)$/.test(f)?'fonts/'+f+'.woff2':f);
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('bloom-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||r.url.indexOf('.enc.json')!==-1||new URL(r.url).origin!==location.origin)return;
  const fixed=/\/(vendor|fonts|icons)\//.test(r.url),mine=()=>caches.open(CACHE);
  const net=()=>fetch(r,r.mode==='navigate'?{}:{cache:'no-cache'}).then(res=>{if(res.ok){const cp=res.clone();e.waitUntil(mine().then(c=>c.put(r,cp)));}return res;});
  e.respondWith(fixed?mine().then(c=>c.match(r)).then(m=>m||net()):net().catch(()=>mine().then(c=>c.match(r,{ignoreSearch:true})).then(m=>m||Response.error())));
});
