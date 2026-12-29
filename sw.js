// Garde le roadbook disponible sans réseau.
// Réseau d'abord (pour recevoir les mises à jour), copie locale si absent ou trop lent.
const CACHE = "roadbook-page-v1";

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const pages = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    await Promise.all(pages.map((p) => cache.add(new Request(p.url.split("#")[0], { cache: "reload" }))));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (e) => {
  const req = e.request;
  // Seules les pages sont gérées ici : cartes, météo et itinéraires ont leur propre cache.
  if (req.mode !== "navigate") return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req, { ignoreSearch: true });
    const network = fetch(req).then(async (res) => {
      if (res.ok) await cache.put(req, res.clone());
      return res;
    });
    if (!cached) return network;
    const timeout = new Promise((r) => setTimeout(() => r(cached), 3000));
    return Promise.race([network.then((res) => (res.ok ? res : cached)), timeout]).catch(() => cached);
  })());
});
