const CACHE = "sci3u1-v2";
const FILES = ["./", "index.html", "style.css", "app.js", "content.js", "lesson1.js", "lesson2.js", "lesson3.js", "manifest.json", "icon-192.png", "icon-512.png", "favicon.ico"];
self.addEventListener("install", e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).catch(()=>{}));
});
self.addEventListener("activate", e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch", e=>{
  if(e.request.method!=="GET") return;
  e.respondWith(
    caches.match(e.request, {ignoreSearch:true}).then(cached=>{
      const network = fetch(e.request).then(res=>{
        if(res && res.status===200){
          const copy = res.clone();
          caches.open(CACHE).then(c=>c.put(e.request, copy)).catch(()=>{});
        }
        return res;
      }).catch(()=> cached || caches.match("index.html"));
      return cached || network;
    })
  );
});
