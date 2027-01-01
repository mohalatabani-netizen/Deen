var C="deen-v24",BASE=["./","index.html","manifest.json","icon-192.png","icon-512.png","icon-1024.png"];
self.addEventListener("install",function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll(BASE.map(function(u){return new Request(u,{cache:"reload"})}))}));self.skipWaiting()});
// حذف نسخ الواجهة القديمة (المصاحف المحملة محفوظة في مكان آخر ولا تتأثر)
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(n){return n.indexOf("deen-")===0&&n!==C}).map(function(n){return caches.delete(n)}))}).then(function(){return self.clients.claim()}))});
// الشبكة أولاً ثم آخر نسخة محفوظة
self.addEventListener("fetch",function(e){var u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
 var nav=e.request.mode==="navigate",key=nav?"index.html":e.request;
 e.respondWith(fetch(e.request,{cache:"no-cache"}).then(function(r){if(r.status===200){var copy=r.clone();e.waitUntil(caches.open(C).then(function(c){return c.put(key,copy)}))}return r}).catch(function(){return caches.open(C).then(function(c){return c.match(key,{ignoreSearch:true})}).then(function(r){return r||Response.error()})}))});
self.addEventListener("notificationclick",function(e){e.notification.close();var v=e.notification.data&&e.notification.data.v;
 e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(function(l){l=l.filter(function(c){return c.url.indexOf(self.registration.scope)===0});
  if(!l.length)return clients.openWindow(v?"./?v="+v:"./");if(v)l[0].postMessage({video:v});return l[0].focus()}))});

// حفظ ملفات التحميل الخلفي في نفس مكان المصاحف داخل الموقع
function quranDB(){return new Promise(function(ok,no){var q=indexedDB.open("quran-audio",1);q.onupgradeneeded=function(){q.result.createObjectStore("a")};q.onsuccess=function(){ok(q.result)};q.onerror=no})}
function quranSave(e){if(e.registration.id.indexOf("quran|")!==0)return;
 e.waitUntil(e.registration.matchAll().then(function(list){return quranDB().then(function(d){
  return list.reduce(function(p,rec){return p.then(function(){return rec.responseReady.then(function(r){if(!r.ok)return;return r.blob().then(function(b){return new Promise(function(ok,no){var t=d.transaction("a","readwrite");t.objectStore("a").put(b,rec.request.url);t.oncomplete=ok;t.onabort=no})})})}).catch(function(){})},Promise.resolve())})})
 .then(function(){return clients.matchAll({type:"window"})}).then(function(l){l.forEach(function(c){c.postMessage("quran-saved")});if(e.updateUI)return e.updateUI({title:e.type==="backgroundfetchsuccess"?"تم تحميل المصحف":"التحميل لم يكتمل، افتح الموقع واضغط تحميل"}).catch(function(){})}))}
self.addEventListener("backgroundfetchsuccess",quranSave);
self.addEventListener("backgroundfetchfail",quranSave);
self.addEventListener("backgroundfetchclick",function(e){e.waitUntil(clients.openWindow("./"))});
