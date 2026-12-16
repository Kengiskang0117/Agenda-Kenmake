// SW.JS · Hace que el panel se pueda instalar y que abra aunque falle el internet.
// Primero busca la versión nueva en internet; si no hay, usa la copia guardada.
const COPIA = "barberia-v1";
const ARCHIVOS = ["index.html", "reservar.html", "panel.html", "estilo.css", "config.js", "comun.js", "datos.js", "manifest.json", "icono-192.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(COPIA).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("barberia-") && x !== COPIA).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(COPIA).then(c => c.put(e.request, copia))); }
    return r;
  }).catch(() => caches.match(e.request).then(r => r || Response.error())));
});
