// Bump this version for changes to the shell. Characters refresh independently.
const prefix='purrvana:'+self.registration.scope+':'
const version=prefix+'12'
const url=path=>new URL(path,self.registration.scope).href
const shell=['index.html','manifest.webmanifest','mobile.css','icon-192.png','icon-512.png',
 'apple-touch-icon.png','icon-maskable-432.png','sky.png','three.js','scene.js','tracks.js','audio.js','youtube.js',
 'library.js','avatarLoader.js','avatars.js','guide.js'].map(url)
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll(shell.map(path=>new Request(path,{cache:'reload'})))
 await self.skipWaiting()
 // A large optional download must not prevent offline breathing.
 await Promise.allSettled(['characters.json','loop.ogg'].map(path=>
  cache.add(new Request(url(path),{cache:'reload',signal:AbortSignal.timeout(15000)}))))
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())
  if(name.startsWith(prefix)&&name!==version)await caches.delete(name)
 await self.clients.claim()
})()))
async function fresh(request){
 const cache=await caches.open(version)
 try{
  const response=await fetch(request,{cache:'no-cache',signal:AbortSignal.timeout(30000)})
  if(response.status>=500)throw Error('Service unavailable')
  if(response.ok)await cache.put(request,response.clone()).catch(()=>{})
  else if(response.status===404)await cache.delete(request)
  return response
 }catch(error){
  return await cache.match(request)||Response.error()
 }
}
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
 const path=req.url.split('?')[0]
 if(path===url('characters.json')||path.startsWith(url('Characters/'))){
  event.respondWith(fresh(req))
  return
 }
 const key=path===url('./')?url('index.html'):path
 if(shell.includes(key)||key===url('loop.ogg'))
  event.respondWith(caches.open(version).then(async cache=>(await cache.match(key))||fresh(req)))
})
