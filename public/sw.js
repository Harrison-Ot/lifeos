const CACHE = "lifeos-public-v1";
const PUBLIC_FILES = [
    "/offline.html",
    "/icons/lifeos-192.png",
    "/icons/lifeos-512.png",
    "/icons/lifeos-maskable-512.png",
    "/icons/apple-touch-icon.png",
];
self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE).then((cache) => cache.addAll(PUBLIC_FILES)),
    );
});
self.addEventListener("activate", (event) => {
    event.waitUntil(
        (async () => {
            const keys = await caches.keys();
            await Promise.all(
                keys
                    .filter(
                        (key) =>
                            key.startsWith("lifeos-public-") && key !== CACHE,
                    )
                    .map((key) => caches.delete(key)),
            );
            await self.clients.claim();
        })(),
    );
});
self.addEventListener("fetch", (event) => {
    const request = event.request;
    const url = new URL(request.url);
    if (request.method !== "GET" || url.origin !== self.location.origin) return;
    if (request.mode === "navigate") {
        event.respondWith(
            fetch(request).catch(
                async () =>
                    (await (await caches.open(CACHE)).match("/offline.html")) ||
                    new Response(
                        "LifeOS is offline. Reconnect to load your workspace.",
                        {
                            status: 503,
                            headers: {
                                "Content-Type": "text/plain; charset=utf-8",
                            },
                        },
                    ),
            ),
        );
    } else if (PUBLIC_FILES.includes(url.pathname) && !url.search) {
        event.respondWith(
            caches
                .open(CACHE)
                .then(
                    async (cache) =>
                        (await cache.match(request)) || fetch(request),
                ),
        );
    }
    // Authenticated pages, Inertia responses, exports and mutations stay on the network.
});
