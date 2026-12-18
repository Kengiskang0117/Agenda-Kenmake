// SW.JS · Permite instalar el panel. Siempre busca la versión nueva; si no hay internet, lo dice.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  if (e.request.mode !== "navigate") return;
  e.respondWith(fetch(e.request).catch(() => new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="font:18px system-ui;text-align:center;padding:80px 20px"><h2>No hay internet</h2><p>Conéctate para ver tu agenda.</p><button onclick="location.reload()" style="font:inherit;padding:12px 24px">Intentar otra vez</button>', { headers: { "Content-Type": "text/html; charset=utf-8" } })));
});
