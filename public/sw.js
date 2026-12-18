self.oninstall = (e) => {
  self.skipWaiting();
};
self.onactivate = (e) => e.waitUntil(self.clients.claim());
self.onfetch = (e) => {
  let r = e.request,
    u = new URL(r.url);
  if (
    r.method != "GET" ||
    u.origin !== location.origin ||
    u.pathname.startsWith("/api")
  )
    return;
  e.respondWith(
    caches.open("lens1").then(async (c) => {
      try {
        let res = await fetch(r);
        if (res.ok) await c.put(r, res.clone());
        return res;
      } catch {
        return (await c.match(r)) || Response.error();
      }
    }),
  );
};
