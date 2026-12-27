var C="deen-v18",BASE=["./","index.html","manifest.json","icon-192.png","icon-512.png","icon-1024.png"];
self.addEventListener("install",function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll(BASE)}));self.skipWaiting()});
self.addEventListener("activate",function(e){e.waitUntil(self.clients.claim())});
// الشبكة أولاً ثم النسخة المحفوظة، لملفات الموقع فقط
self.addEventListener("fetch",function(e){var u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
 e.respondWith(fetch(e.request,{cache:"no-cache"}).then(function(r){if(r.ok){var copy=r.clone();caches.open(C).then(function(c){c.put(e.request,copy)})}return r}).catch(function(){return caches.match(e.request,{ignoreSearch:true}).then(function(r){return r||(e.request.mode==="navigate"?caches.match("index.html"):Response.error())})}))});
self.addEventListener("notificationclick",function(e){e.notification.close();e.waitUntil(clients.matchAll({type:"window"}).then(function(l){return l.length?l[0].focus():clients.openWindow("./")}))});

// حفظ ملفات التحميل الخلفي في نفس مكان المصاحف داخل الموقع
function quranDB(){return new Promise(function(ok,no){var q=indexedDB.open("quran-audio",1);q.onupgradeneeded=function(){q.result.createObjectStore("a")};q.onsuccess=function(){ok(q.result)};q.onerror=no})}
function quranSave(e){if(e.registration.id.indexOf("quran|")!==0)return;
 e.waitUntil(e.registration.matchAll().then(function(list){return quranDB().then(function(d){
  return list.reduce(function(p,rec){return p.then(function(){return rec.responseReady.then(function(r){if(!r.ok)return;return r.blob().then(function(b){return new Promise(function(ok,no){var t=d.transaction("a","readwrite");t.objectStore("a").put(b,rec.request.url);t.oncomplete=ok;t.onabort=no})})})}).catch(function(){})},Promise.resolve())})})
 .then(function(){return clients.matchAll({type:"window"})}).then(function(l){l.forEach(function(c){c.postMessage("quran-saved")});if(e.updateUI)return e.updateUI({title:e.type==="backgroundfetchsuccess"?"تم تحميل المصحف":"التحميل لم يكتمل، افتح الموقع واضغط تحميل"}).catch(function(){})}))}
self.addEventListener("backgroundfetchsuccess",quranSave);
self.addEventListener("backgroundfetchfail",quranSave);
self.addEventListener("backgroundfetchclick",function(e){e.waitUntil(clients.openWindow("./"))});
