import { isMockMode } from "@/lib/env";

/** Cache scritta da `public/share-sw.js` quando Android condivide file con l'app. */
const SHARE_CACHE = "pitock-share-target";

/** Registra il worker del Web Share Target. In mock mode lo scope "/" è di MSW. */
export function registerShareWorker() {
  if (isMockMode || typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("/share-sw.js").catch(() => {});
}

/** Legge e svuota i file condivisi in attesa. */
export async function takeSharedFiles(): Promise<File[]> {
  if (typeof caches === "undefined") return [];
  const cache = await caches.open(SHARE_CACHE);
  const requests = await cache.keys();
  const files = await Promise.all(
    requests.map(async (request) => {
      const response = await cache.match(request);
      if (!response) return null;
      const name = decodeURIComponent(response.headers.get("x-file-name") ?? "condiviso");
      return new File([await response.blob()], name, {
        type: response.headers.get("content-type") ?? "",
      });
    }),
  );
  await caches.delete(SHARE_CACHE);
  return files.filter((file): file is File => file !== null);
}
