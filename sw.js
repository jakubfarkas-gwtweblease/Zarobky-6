const prefix='zarobky-six-v'
const version=prefix+'610'
const assetUrl=path=>new URL(path+(['app.js','style.css'].includes(path)?'?v=610':''),root)
const root=self.registration.scope
const assets=['./','index.html','app.js','style.css','storage.js','core.js','mesto.jpg','hory.jpg','more.jpg','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png']
self.addEventListener('install',e=>e.waitUntil(
  caches.open(version).then(c=>c.addAll(assets.map(path=>new Request(assetUrl(path),{cache:'reload'}))))
))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==version)await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener('message',e=>{if(e.data==='update')self.skipWaiting()})
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(root))return
  const path=e.request.url.slice(root.length).split('?')[0]||'./'
  if(!assets.includes(path))return
  e.respondWith(caches.open(version).then(c=>c.match(assetUrl(path).href)).then(r=>r||fetch(e.request)))
})
