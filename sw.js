var C="deen-v17",BASE=["./","index.html","manifest.json","icon-192.png","icon-512.png","icon-1024.png"];
self.addEventListener("install",function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll(BASE)}));self.skipWaiting()});
self.addEventListener("activate",function(e){e.waitUntil(self.clients.claim())});
// الشبكة أولاً ثم النسخة المحفوظة، لملفات الموقع فقط
self.addEventListener("fetch",function(e){var u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
 e.respondWith(fetch(e.request,{cache:"no-cache"}).then(function(r){if(r.ok){var copy=r.clone();caches.open(C).then(function(c){c.put(e.request,copy)})}return r}).catch(function(){return caches.match(e.request,{ignoreSearch:true}).then(function(r){return r||(e.request.mode==="navigate"?caches.match("index.html"):Response.error())})}))});
self.addEventListener("notificationclick",function(e){e.notification.close();e.waitUntil(clients.matchAll({type:"window"}).then(function(l){return l.length?l[0].focus():clients.openWindow("./")}))});
