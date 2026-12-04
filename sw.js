const CACHE_NAME = 'koran-osmanov-v27';
const QPC_FONT_CACHE = 'qpc2-page-fonts-v1';
const APP_BASE = new URL('./', self.registration.scope);
const STATIC_ASSETS = ['', 'index.html', 'manifest.json', 'icon.svg', 'mushaf-pages.json', 'mushaf-juz.json']
    .map((path) => new URL(path, APP_BASE).toString());

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(STATIC_ASSETS))
            .catch(() => {})
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((key) => key.startsWith('koran-osmanov-') && key !== CACHE_NAME)
                .map((key) => caches.delete(key)))
        )
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);
    const isPinnedQpcFont = url.hostname === 'cdn.jsdelivr.net' &&
        url.pathname.includes('/mushaf-layout@3006b52dda1e8be4272c59b3b4174b415d5c5943/') &&
        ((url.pathname.includes('/fonts/QPC2/') &&
            (url.pathname.endsWith('.woff2') || url.pathname.endsWith('QPC2BSML.ttf'))) ||
            url.pathname.endsWith('/fonts/Surahs.ttf'));
    if (isPinnedQpcFont) {
        event.respondWith(
            caches.open(QPC_FONT_CACHE).then(async (cache) => {
                const cached = await cache.match(req);
                const network = fetch(req).then((response) => {
                    if (response && (response.ok || response.type === 'opaque')) {
                        cache.put(req, response.clone()).catch(() => {});
                    }
                    return response;
                }).catch(() => cached);
                return cached || network;
            })
        );
        return;
    }
    if (url.origin !== self.location.origin) return;

    const appPath = new URL('./', self.registration.scope).pathname;
    if (!url.pathname.startsWith(appPath)) return;

    event.respondWith(
        caches.match(req).then((cached) => {
            const networkFetch = fetch(req).then((response) => {
                if (response && response.status === 200) {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
                }
                return response;
            }).catch(() => cached || (req.mode === 'navigate' ? caches.match(new URL('index.html', APP_BASE).toString()) : undefined));
            return cached || networkFetch;
        })
    );
});
