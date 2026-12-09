// Web Share Target: Android "Condividi" invia i file in POST a /add/share.
// Il worker li salva nella Cache e apre /add?shared=1, dove la dropzone li mette in coda.
const CACHE = "pitock-share-target";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "POST" || url.pathname !== "/add/share") return;
  event.respondWith(
    (async () => {
      const form = await event.request.formData();
      const files = form.getAll("files").filter((entry) => entry instanceof File);
      await caches.delete(CACHE);
      const cache = await caches.open(CACHE);
      await Promise.all(
        files.map((file, index) =>
          cache.put(
            `/shared/${index}`,
            new Response(file, {
              headers: {
                "content-type": file.type,
                "x-file-name": encodeURIComponent(file.name),
              },
            }),
          ),
        ),
      );
      return Response.redirect("/add?shared=1", 303);
    })(),
  );
});
