
const CACHE_NAME = "agroguard-v1";

const ARQUIVOS = [
    "./",
    "./index.html",
    "./style.css",
    "./script.js",
    "./manifest.json"
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(ARQUIVOS))
    );

    self.skipWaiting();
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys().then((nomes) => {
            return Promise.all(
                nomes
                    .filter((nome) => nome !== CACHE_NAME)
                    .map((nome) => caches.delete(nome))
            );
        })
    );

    self.clients.claim();
});

self.addEventListener("fetch", (event) => {
    if (event.request.method !== "GET") return;

    const url = new URL(event.request.url);

    if (url.origin !== self.location.origin) return;

    event.respondWith(
        caches.match(event.request).then((resposta) => {
            return resposta ||
                fetch(event.request).then((respostaRede) => {
                    if (respostaRede.ok) {
                        const copia = respostaRede.clone();

                        caches.open(CACHE_NAME).then((cache) => {
                            cache.put(event.request, copia);
                        });
                    }

                    return respostaRede;
                });
        })
    );
});
