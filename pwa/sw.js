const VERSION = "1.1.11";
const CACHE = "daily-todo-shell-v" + VERSION;
const SHELL = [
  "./index.html",
  "./manifest.webmanifest",
  "./icon-180.png",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", function(event){
  event.waitUntil(
    caches.open(CACHE).then(function(cache){
      return cache.addAll(SHELL);
    }).catch(function(){})
  );
});

self.addEventListener("message", function(event){
  const data = event.data || {};
  if (data.type === "SKIP_WAITING") self.skipWaiting();
  if (data.type === "GET_VERSION" && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ type: "VERSION", version: VERSION });
  }
});

self.addEventListener("activate", function(event){
  event.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(key){ return key !== CACHE; }).map(function(key){
        return caches.delete(key);
      }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function(event){
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then(function(response){
        const copy = response.clone();
        caches.open(CACHE).then(function(cache){ cache.put("./index.html", copy); });
        return response;
      }).catch(function(){
        return caches.match("./index.html");
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(function(hit){
      if (hit) return hit;
      return fetch(request).then(function(response){
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(function(cache){ cache.put(request, copy); });
        }
        return response;
      });
    })
  );
});
